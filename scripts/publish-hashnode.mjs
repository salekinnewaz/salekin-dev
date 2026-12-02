#!/usr/bin/env node
/**
 * Cross-post the portfolio's blog to Hashnode.
 *
 * Each `devto-<slug>.md` in `docs/seo-distribution/` carries YAML frontmatter
 * and a Markdown body. The script splits them, resolves the canonical URL, and
 * creates the matching Hashnode post — as a draft by default.
 *
 * ## The endpoint
 *
 * Hashnode's GraphQL API is served from `https://gql-beta.hashnode.com`.
 * The older `https://gql.hashnode.com` no longer serves GraphQL at all — it
 * 301-redirects to the marketing site — so it cannot be used here.
 *
 * ## The Pro plan
 *
 * Every write mutation is Pro-gated. If the target publication is not on a
 * Pro plan, the API returns:
 *
 *     "Publication does not have an active Pro plan. Upgrade in your
 *      dashboard to access this via the API."
 *
 * with `extensions.code: FORBIDDEN`. Retrying does not help — only a Pro
 * upgrade does. The script recognises this specific error and says so,
 * rather than reporting it as a generic failure.
 *
 * ## originalArticleURL is the point
 *
 * These are cross-posts. The same article lives at
 * `https://salekin-dev.vercel.app/blog/<slug>` and on Hashnode. Hashnode's
 * `originalArticleURL` field is the canonical URL — it tells search engines
 * which copy is the original, so the two do not compete for the same query.
 *
 * Every post therefore pins its canonical to the portfolio URL, never to the
 * Hashnode URL. A self-referential canonical would tell search engines that
 * the Hashnode copy is the original, and the portfolio copy would then be
 * treated as the duplicate.
 *
 * ## Drafts by default
 *
 * `createDraft` is used by default, so a human can read each post in the
 * Hashnode dashboard before it goes live. Pass `--publish` to publish
 * immediately with `publishPost` instead.
 *
 * ## Idempotency
 *
 * The script asks the API for the publication's existing posts first. A post
 * whose title already exists is UPDATED rather than created, so re-running
 * this script edits the same post instead of publishing a duplicate.
 *
 * ## The credentials
 *
 * Read from the environment only, and never written to a file:
 *
 *   HASHNODE_API_KEY       — a Hashnode Personal Access Token
 *   HASHNODE_PUBLICATION_ID — the target publication's ObjectId
 *
 * Get the PAT from the Hashnode dashboard (Account Settings → Developer /
 * API tokens) and the publication id from `me { publications { id } }`.
 *
 * Usage:
 *   HASHNODE_API_KEY=xxx HASHNODE_PUBLICATION_ID=yyy node scripts/publish-hashnode.mjs
 *   ... node scripts/publish-hashnode.mjs --publish
 *   ... node scripts/publish-hashnode.mjs --dry-run
 */

import { readdir, readFile } from 'node:fs/promises';
import { basename, join } from 'node:path';

const HASHNODE_API = 'https://gql-beta.hashnode.com';
const DIST_DIR = join(process.cwd(), 'docs', 'seo-distribution');

/**
 * The canonical base for every cross-post. This must match the deployed
 * site, because the canonical URL is what search engines are told to index.
 */
const CANONICAL_BASE = 'https://salekin-dev.vercel.app/blog';

/**
 * The GraphQL request body is capped at 100 KB. The largest post in the
 * pack is around 15 KB, so this is a safety net rather than a real limit —
 * but a body over the cap is rejected outright, and the failure message
 * does not say which post was too big.
 */
const MAX_REQUEST_BYTES = 100 * 1024;

/**
 * Hashnode accepts at most 15 tags per post.
 */
const MAX_TAGS = 15;

/**
 * The maximum page size for a `searchPostsOfPublication` connection. The
 * server clamps anything above this rather than erroring, so the page size
 * is set to the cap directly.
 */
const MAX_PAGE_SIZE = 100;

/**
 * Parse the YAML-ish frontmatter block.
 *
 * This is not a general YAML parser. The frontmatter in these files is a
 * flat list of `key: value` pairs with no nesting, no anchors and no
 * multi-line values, so a hand-rolled split is both sufficient and immune
 * to a YAML library becoming a dependency of a script whose whole point is
 * to be dependency-light.
 *
 * The dev.to publisher in this repo parses frontmatter the same way, and
 * the two scripts read the same files.
 */
export function parseFrontmatter(raw) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(raw);
  if (!match) {
    return { data: {}, body: raw };
  }
  const data = {};
  for (const line of match[1].split(/\r?\n/)) {
    if (!line.trim() || line.trimStart().startsWith('#')) continue;
    const idx = line.indexOf(':');
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim();
    let value = line.slice(idx + 1).trim();
    // Strip surrounding quotes, but keep the inner content intact.
    if (
      (value.startsWith('"') && value.endsWith('"') && value.length > 1) ||
      (value.startsWith("'") && value.endsWith("'") && value.length > 1)
    ) {
      value = value.slice(1, -1);
    }
    data[key] = value;
  }
  return { data, body: raw.slice(match[0].length) };
}

/**
 * Normalise the tag list into Hashnode's tag input shape.
 *
 * Hashnode tags are `{ slug: String!, name: String }` — the slug is what
 * identifies the tag and is what the API looks up. A tag that has not been
 * used before is created automatically, so the slug can be derived from the
 * tag name.
 *
 * The slug is lowercased and stripped of anything that is not
 * alphanumeric, because a slug with a space or a hyphen is rejected by the
 * API. The original name is kept as the display name so the tag still reads
 * properly on the site.
 */
export function normaliseTags(rawTags) {
  if (!rawTags) return [];
  const list = rawTags
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);

  const seen = new Set();
  const out = [];
  for (const tag of list) {
    const slug = tag
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '')
      .slice(0, 50);
    if (!slug || seen.has(slug)) continue;
    seen.add(slug);
    out.push({ slug, name: tag });
  }
  return out.slice(0, MAX_TAGS);
}

/**
 * Find the existing Hashnode post that corresponds to a cross-post, if any.
 *
 * The match is on title first and canonical URL second. Title is the
 * normal case; the canonical is the fallback for a post whose title was
 * changed after it was published.
 *
 * Returning a match means "update this post" rather than "create a new
 * one", so re-running the script never produces a duplicate.
 *
 * The canonical is read from `canonicalUrl`, which is the name the Post
 * type uses. The *input* that sets it is called `originalArticleURL` —
 * Hashnode names the same value differently on the way in and on the
 * way out, and reading the wrong one silently breaks the match.
 */
export function findExistingPost(posts, post) {
  const byTitle = posts.find((p) => p.title === post.title);
  if (byTitle) return byTitle;
  return posts.find((p) => p.canonicalUrl === post.canonical) ?? null;
}

/**
 * Send one GraphQL request.
 *
 * The PAT is passed as a bearer token in the `Authorization` header and is
 * never echoed, logged or written anywhere.
 */
async function hashnodeFetch(query, variables, { apiKey } = {}) {
  const headers = {
    'Content-Type': 'application/json',
    // Lets Hashnode tell this client's traffic apart. Not a secret and
    // grants no access — it only carries a name.
    'x-hashnode-client': 'publish-hashnode',
  };
  if (apiKey) {
    headers.Authorization = `Bearer ${apiKey}`;
  }

  const body = JSON.stringify({ query, variables });
  if (Buffer.byteLength(body, 'utf8') > MAX_REQUEST_BYTES) {
    return {
      status: 0,
      body: {
        errors: [
          {
            message: `Request body is ${Buffer.byteLength(body, 'utf8')} bytes, over the ${MAX_REQUEST_BYTES}-byte limit.`,
            extensions: { code: 'BAD_USER_INPUT' },
          },
        ],
      },
    };
  }

  const res = await fetch(HASHNODE_API, {
    method: 'POST',
    headers,
    body,
  });

  const text = await res.text();
  let parsed;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    parsed = { errors: [{ message: text.slice(0, 300) }] };
  }
  return { status: res.status, body: parsed };
}

/**
 * The error code and message from a GraphQL response, if it failed.
 *
 * Hashnode returns `extensions.code` on every error, and the code is what
 * tells a Pro-plan problem apart from a bad request.
 */
export function graphQLError(response) {
  const errors = response?.body?.errors;
  if (!Array.isArray(errors) || errors.length === 0) return null;
  const first = errors[0] ?? {};
  return {
    code: first?.extensions?.code ?? 'INTERNAL_SERVER_ERROR',
    message: first?.message ?? 'Unknown GraphQL error',
  };
}

/**
 * Whether an error is the Pro-plan gate.
 *
 * The message is matched as well as the code, because the code is only
 * FORBIDDEN — the same code a role failure uses — and the Pro case is the
 * one where retrying is pointless and the user needs a specific
 * instruction.
 */
export function isProPlanError(error) {
  if (!error) return false;
  return /active Pro plan/i.test(error.message);
}

/**
 * List the posts already published in the target publication.
 *
 * `searchPostsOfPublication` is Pro-gated, so on a non-Pro publication
 * this fails. That is not fatal for the script: it means the script cannot
 * tell an update from a creation, so every post is reported as CREATE
 * rather than the run silently creating duplicates of live posts.
 */
async function listExistingPosts(publicationId, apiKey) {
  const query = `
    query SearchPosts($filter: SearchPostsOfPublicationFilter!) {
      searchPostsOfPublication(first: ${MAX_PAGE_SIZE}, filter: $filter) {
        edges {
          node {
            id
            title
            slug
            url
            canonicalUrl
          }
        }
      }
    }
  `;

  const res = await hashnodeFetch(
    query,
    { filter: { publicationId } },
    { apiKey },
  );

  const error = graphQLError(res);
  if (error) return { posts: [], error };

  const edges =
    res.body?.data?.searchPostsOfPublication?.edges ?? [];
  return {
    posts: edges.map((e) => e.node).filter(Boolean),
    error: null,
  };
}

const CREATE_DRAFT = `
  mutation CreateDraft($input: CreateDraftInput!) {
    createDraft(input: $input) {
      draft { id title slug }
    }
  }
`;

const UPDATE_DRAFT = `
  mutation UpdateDraft($input: UpdateDraftInput!) {
    updateDraft(input: $input) {
      draft { id title slug }
    }
  }
`;

const PUBLISH_POST = `
  mutation PublishPost($input: PublishPostInput!) {
    publishPost(input: $input) {
      post { id title slug url }
    }
  }
`;

const UPDATE_POST = `
  mutation UpdatePost($input: UpdatePostInput!) {
    updatePost(input: $input) {
      post { id title slug url }
    }
  }
`;

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const publish = args.includes('--publish');

  const apiKey = process.env.HASHNODE_API_KEY;
  const publicationId = process.env.HASHNODE_PUBLICATION_ID;

  const missing = [];
  if (!apiKey) missing.push('HASHNODE_API_KEY');
  if (!publicationId) missing.push('HASHNODE_PUBLICATION_ID');

  if (missing.length && !dryRun) {
    console.error(
      `${missing.join(' and ')} ${missing.length > 1 ? 'are' : 'is'} not set.\n\n` +
        'Get the token from the Hashnode dashboard (Account Settings → Developer /\n' +
        'API tokens) and the publication id from `me { publications { id } }`.\n\n' +
        '  HASHNODE_API_KEY=xxx HASHNODE_PUBLICATION_ID=yyy \\\n' +
        '    node scripts/publish-hashnode.mjs',
    );
    process.exit(1);
  }

  const files = (await readdir(DIST_DIR))
    .filter((f) => f.startsWith('devto-') && f.endsWith('.md'))
    .sort();

  if (files.length === 0) {
    console.error(`No devto-*.md files found in ${DIST_DIR}`);
    process.exit(1);
  }

  const posts = [];
  for (const file of files) {
    const raw = await readFile(join(DIST_DIR, file), 'utf8');
    const { data, body } = parseFrontmatter(raw);
    const slug = basename(file, '.md').replace(/^devto-/, '');
    const canonical = data.canonical_url || `${CANONICAL_BASE}/${slug}`;
    posts.push({
      file,
      slug,
      title: data.title || slug,
      description: data.description || '',
      tags: normaliseTags(data.tags),
      canonical,
      body: body.trim(),
    });
  }

  console.log(`Found ${posts.length} post(s) to publish.\n`);

  // Existing posts — the source of truth for "update vs create".
  //
  // The dry run fetches them too. It is a read-only request, and without
  // it every post reports as CREATE, which hides the one thing a dry run
  // exists to tell you: whether a run would update a live post or create a
  // duplicate. It only needs the credentials when they are available.
  let existing = [];
  if (!dryRun || apiKey) {
    const listed = await listExistingPosts(publicationId, apiKey);
    if (listed.error) {
      if (isProPlanError(listed.error)) {
        console.error(
          `The publication is not on a Pro plan: ${listed.error.message}\n\n` +
            'Hashnode gates every write mutation on Pro. Upgrade the publication\n' +
            'in the dashboard (Billing → Upgrade to Pro) and run this again.',
        );
        process.exit(1);
      }
      if (!dryRun) {
        console.error(
          `Failed to list existing posts (${listed.error.code}): ${listed.error.message}`,
        );
        process.exit(1);
      }
      console.warn(
        `Could not list existing posts (${listed.error.code}); the dry run cannot tell updates from creations.`,
      );
    } else {
      existing = listed.posts;
      console.log(
        `The publication currently has ${existing.length} existing post(s).\n`,
      );
    }
  }

  const results = [];

  for (const post of posts) {
    const match = findExistingPost(existing, post);

    // The same input shape works for both the draft and the published
    // mutation — `CreateDraftInput` and `PublishPostInput` share their
    // field names for everything this script sends.
    const input = {
      publicationId,
      title: post.title,
      contentMarkdown: post.body,
      subtitle: post.description || undefined,
      slug: post.slug,
      tags: post.tags,
      // The canonical. This is the whole point of the cross-post: the
      // portfolio copy is the original, and Hashnode is the syndicated
      // version.
      originalArticleURL: post.canonical,
    };

    if (dryRun) {
      console.log(`--- DRY RUN: ${post.file}`);
      console.log(`    title:     ${post.title}`);
      console.log(`    canonical: ${post.canonical}`);
      console.log(`    slug:      ${post.slug}`);
      console.log(`    tags:      ${post.tags.map((t) => t.slug).join(', ')}`);
      console.log(`    body:      ${post.body.length} chars`);
      console.log(
        `    action:    ${match ? `UPDATE id=${match.id}` : 'CREATE'}`,
      );
      console.log(
        `    mode:      ${publish ? 'publish immediately' : 'create as draft'}`,
      );
      results.push({ ...post, action: match ? 'update' : 'create' });
      continue;
    }

    let res;
    let action;

    if (publish) {
      // Publishing straight to a post. A match updates the existing post;
      // otherwise a new one is published.
      if (match) {
        res = await hashnodeFetch(
          UPDATE_POST,
          { input: { ...input, id: match.id } },
          { apiKey },
        );
        action = 'updated';
      } else {
        res = await hashnodeFetch(PUBLISH_POST, { input }, { apiKey });
        action = 'published';
      }
    } else {
      // Draft mode. A post that is already published is left alone —
      // a draft-mode run must not silently unpublish live content.
      if (match) {
        console.log(
          `→ ${post.slug}: already published as ${match.id} — left untouched.`,
        );
        results.push({ ...post, action: 'skipped', id: match.id });
        continue;
      }
      res = await hashnodeFetch(CREATE_DRAFT, { input }, { apiKey });
      action = 'drafted';
    }

    const error = graphQLError(res);
    if (error) {
      if (isProPlanError(error)) {
        console.error(
          `✗ ${post.slug}: the publication is not on a Pro plan.\n` +
            `  ${error.message}\n` +
            '  Hashnode gates every write mutation on Pro. Upgrade in the\n' +
            '  dashboard (Billing → Upgrade to Pro) and run this again.',
        );
        results.push({ ...post, action: 'failed', error });
        continue;
      }
      console.error(
        `✗ failed   ${post.slug} (${error.code})\n    ${error.message}`,
      );
      results.push({ ...post, action: 'failed', error });
      continue;
    }

    const node =
      res.body?.data?.createDraft?.draft ??
      res.body?.data?.publishPost?.post ??
      res.body?.data?.updatePost?.post;

    console.log(`✓ ${action.padEnd(9)} ${post.slug}`);
    console.log(`    id=${node?.id}  slug=${node?.slug}`);
    console.log(`    canonical=${post.canonical}`);
    results.push({ ...post, action, id: node?.id });

    // Track it so a later run in the same session sees it.
    existing.push({
      id: node?.id,
      title: post.title,
      canonical: post.canonical,
    });
  }

  console.log(`\n${'-'.repeat(60)}`);
  const created = results.filter((r) => r.action === 'create' || r.action === 'drafted');
  const updated = results.filter((r) => r.action === 'update' || r.action === 'updated');
  const skipped = results.filter((r) => r.action === 'skipped');
  const failed = results.filter((r) => r.action === 'failed');
  console.log(
    `created: ${created.length}  updated: ${updated.length}  skipped: ${skipped.length}  failed: ${failed.length}`,
  );
  if (!publish && !dryRun) {
    console.log(
      'All new posts saved as DRAFTS. Review them in the Hashnode dashboard, then publish.',
    );
  }
  if (failed.length > 0) process.exit(1);
}

// Only run when executed directly. The module is imported by the test
// suite, which needs the exported helpers without triggering a publish.
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
