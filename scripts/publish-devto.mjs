#!/usr/bin/env node
/**
 * Publish (or update) the dev.to cross-posts in docs/seo-distribution/.
 *
 * Each `devto-<slug>.md` carries YAML frontmatter and a Markdown body. The
 * script splits them, resolves the canonical URL, and creates or updates the
 * matching dev.to article.
 *
 * ## Why canonical_url matters
 *
 * These are cross-posts. The same article lives at
 * `https://salekin-dev.vercel.app/blog/<slug>` and on dev.to. dev.to's
 * `canonical_url` field tells search engines which copy is the original, so
 * the two do not compete against each other in the index. Every post therefore
 * pins its canonical to the portfolio URL — never to the dev.to URL.
 *
 * ## Idempotency
 *
 * The script asks dev.to for the authenticated user's existing articles
 * first. A post whose title already exists is UPDATED via
 * `PUT /api/articles/:id` rather than posted again, so re-running this script
 * edits the same article instead of creating a duplicate.
 *
 * ## Canonical repair
 *
 * dev.to defaults `canonical_url` to the article's own dev.to URL. For a
 * cross-post that is wrong — a self-referential canonical tells search
 * engines the dev.to copy is the original, so the portfolio copy is
 * treated as a duplicate and the two compete for the same query.
 *
 * Before publishing, the script looks for existing articles whose
 * canonical still points at dev.to and repoints them at the portfolio
 * URL, matching articles to posts by title and then by slug.
 *
 * ## Drafts by default
 *
 * `published` defaults to `false` — the articles are created as drafts so a
 * human can read them on dev.to before they go live. Pass `--publish` to
 * publish immediately.
 *
 * ## The API key
 *
 * Read from the DEVTO_API_KEY environment variable only. It is never read
 * from a file and never written to one. Get one at
 * https://dev.to/settings/extensions ("dev.to API key").
 *
 * Usage:
 *   DEVTO_API_KEY=xxx node scripts/publish-devto.mjs             # drafts
 *   DEVTO_API_KEY=xxx node scripts/publish-devto.mjs --publish   # live
 *   DEVTO_API_KEY=xxx node scripts/publish-devto.mjs --dry-run   # no writes
 */

import { readdir, readFile } from 'node:fs/promises';
import { basename, join } from 'node:path';

const DEVTO_API = 'https://dev.to/api';
const DIST_DIR = join(process.cwd(), 'docs', 'seo-distribution');

/**
 * The canonical base for every cross-post. This must match the deployed
 * site, because the canonical URL is what search engines are told to
 * index.
 */
const CANONICAL_BASE = 'https://salekin-dev.vercel.app/blog';

/**
 * Older dev.to articles were published under different titles than the
 * portfolio posts they correspond to. Without an alias, the canonical
 * repair below cannot match them and leaves the self-referential
 * canonical in place.
 *
 * Keys are the dev.to article titles; values are the portfolio post
 * slug. Add an entry here whenever an article is retitled on the
 * portfolio — it is what keeps the canonical pointing at the right
 * post.
 */
const TITLE_ALIASES = {
  'How to Add Clean Markdown Test Summaries to Playwright & GitHub Actions in 60 Seconds':
    'playwright-summary-reporter',
};

/**
 * Extract the slug from a dev.to article URL.
 *
 * dev.to appends a short random id to the slug — `...-8kh`, `...-4efo`.
 * Stripping that id by pattern alone is ambiguous: a slug like `my-post`
 * ends in 4 lowercase alphanumerics and would lose "post" to the
 * pattern.
 *
 * So rather than guessing, the candidate slugs are tried against the
 * known post slugs: a URL matches a post when the URL's last segment
 * starts with that post's slug and has a short id after it.
 *
 * @param {string} url the dev.to article URL
 * @param {string[]} knownSlugs the portfolio post slugs to match against
 */
export function slugFromDevtoUrl(url, knownSlugs = []) {
  if (!url) return null;
  const last = url.split('/').pop();
  if (!last) return null;

  const match = knownSlugs
    .filter((slug) => last === slug || last.startsWith(`${slug}-`))
    // Prefer the longest matching slug, so `playwright-summary-reporter`
    // wins over `playwright` if both were ever post slugs.
    .sort((a, b) => b.length - a.length)[0];

  if (match) return match;

  // No known slug matches — fall back to stripping a trailing id so the
  // caller can still attempt a match against a slug we do not know.
  return last.replace(/-[a-z0-9]{3,6}$/, '');
}

/**
 * Find the existing dev.to article that corresponds to a post, if any.
 *
 * The order matters:
 *   1. exact title — the normal case
 *   2. matching canonical URL — a post whose title was changed
 *   3. alias table — an article published under an older title
 *
 * Returning a match means "update this article" rather than "create a
 * new one", so a near-duplicate never appears on dev.to.
 */
export function findExistingArticle(posts, existing, post) {
  const byTitle = existing.find((a) => a.title === post.title);
  if (byTitle) return byTitle;

  const byCanonical = existing.find((a) => a.canonical_url === post.canonical);
  if (byCanonical) return byCanonical;

  const aliasTitles = Object.entries(TITLE_ALIASES)
    .filter(([, slug]) => slug === post.slug)
    .map(([title]) => title);
  return existing.find((a) => aliasTitles.includes(a.title)) ?? null;
}

/**
 * Find the portfolio post that an existing dev.to article corresponds to.
 *
 * Used by the canonical repair. Articles with no portfolio counterpart
 * (dev.to-originals) return null and are left alone — a
 * self-referential canonical is correct for those.
 */
export function findPostForArticle(posts, article) {
  const byTitle = posts.find((p) => p.title === article.title);
  if (byTitle) return byTitle;

  const slugFromUrl = slugFromDevtoUrl(
    article.url,
    posts.map((p) => p.slug),
  );
  const bySlug = posts.find((p) => p.slug === slugFromUrl);
  if (bySlug) return bySlug;

  const aliasSlug = TITLE_ALIASES[article.title];
  if (aliasSlug) return posts.find((p) => p.slug === aliasSlug) ?? null;

  return null;
}

/**
 * dev.to defaults `canonical_url` to the article's own dev.to URL. For a
 * cross-post that is wrong — it tells search engines the dev.to copy is
 * the original, so the portfolio copy is treated as a duplicate and the
 * two compete for the same query.
 */
export function hasSelfReferentialCanonical(article) {
  return Boolean(article.canonical_url && /^https:\/\/dev\.to\//.test(article.canonical_url));
}

/**
 * Parse the YAML-ish frontmatter block.
 *
 * This is not a general YAML parser. The frontmatter in these files is a
 * flat list of `key: value` pairs with no nesting, no anchors and no
 * multi-line values, so a hand-rolled split is both sufficient and immune
 * to a YAML library becoming a dependency of a script whose whole point is
 * to be dependency-light.
 */
function parseFrontmatter(raw) {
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
 * dev.to caps tags at 4 per article and each tag at 30 characters. Extra
 * tags are dropped rather than failing the request, because the API
 * rejects the whole payload for an over-long tag.
 *
 * dev.to also allows only alphanumeric tags — a hyphen or an underscore
 * comes back as 422 "Tag X contains non-alphanumeric or prohibited
 * unicode characters", and one bad tag fails the whole article. So
 * `ci-cd` becomes `cicd` and `github-actions` becomes `githubactions`,
 * which is the spelling dev.to's own articles use.
 */
export function normaliseTags(rawTags) {
  if (!rawTags) return [];
  const list = rawTags
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean)
    .map((t) => t.toLowerCase().replace(/[^a-z0-9]+/g, ''))
    .filter(Boolean)
    .map((t) => t.slice(0, 30));
  return [...new Set(list)].slice(0, 4);
}

/**
 * dev.to rejects a title longer than 128 characters.
 */
function normaliseTitle(title) {
  return title.slice(0, 128);
}

/**
 * Report the code fences in a markdown body that do not pair up.
 *
 * A fenced block whose *closing* fence carries an info string is not a
 * closing fence under CommonMark — the info string is only allowed on
 * the opening fence. GitHub's renderer applies that rule, and so does
 * dev.to's, so a stray ```` ```mermaid ```` inside a block closes the
 * block early and the rest of the sample report renders as loose text.
 *
 * The first defect this caught was the mermaid pie chart nested inside
 * the "here is the report" markdown block: the chart's opening fence
 * closed the outer block, and the outer block's real closing fence then
 * opened a new one. The rendered article showed the chart as plain
 * paragraph text and swallowed the rest of the report into a code block.
 *
 * @param {string} body the markdown body
 * @returns {{ line: number; opensAt: number; opensWith: string; closesWith: string }[]}
 */
export function findUnbalancedFences(body) {
  if (!body) return [];

  const problems = [];
  const lines = body.split('\n');
  let open = null;

  for (const [index, line] of lines.entries()) {
    const match = /^(\s*)(`{3,})([^`]*)$/.exec(line);
    if (!match) continue;

    const [, indent, ticks, info] = match;
    const hint = info.trim();

    if (open === null) {
      open = { line: index + 1, ticks: ticks.length, hint, indent: indent.length };
      continue;
    }

    if (ticks.length < open.ticks) continue; // not long enough to close

    // A closing fence may be indented up to three spaces. A fence
    // indented further is content inside the block, so it neither opens
    // nor closes anything.
    if (indent.length > 3) continue;

    if (hint !== '') {
      // A closing fence with an info string. Under CommonMark this does
      // not close the block, so the block stays open and the pairing is
      // wrong either way.
      problems.push({
        line: index + 1,
        opensAt: open.line,
        opensWith: open.hint,
        closesWith: hint,
      });
    }

    open = null;
  }

  return problems;
}

/**
 * dev.to rejects a description longer than 300 characters.
 */
function normaliseDescription(description) {
  return description.slice(0, 300);
}

/**
 * The number of times a rate-limited request is retried.
 *
 * dev.to throttles article writes aggressively — five posts in quick
 * succession reliably trip a 429. The retries are what make a full
 * publish run complete instead of leaving half the posts behind.
 */
const MAX_RETRIES = 5;

/**
 * How long to wait before the first retry. Each subsequent attempt
 * doubles it: 1s, 2s, 4s, 8s, 16s.
 */
const RETRY_BASE_MS = 1000;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function devtoFetch(path, { method = 'GET', body, apiKey } = {}) {
  // dev.to's write endpoints take the fields nested under an `article`
  // key. A flat body comes back as
  // 422 "article param must be a JSON object. You provided article as a
  // NilClass" — on POST as well as PUT.
  //
  // GET takes no body, so it is left alone.
  const payload =
    body && method !== 'GET' ? { article: body } : body;

  let res;
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    res = await fetch(`${DEVTO_API}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/vnd.forem.api-v1',
        'api-key': apiKey,
      },
      body: payload ? JSON.stringify(payload) : undefined,
    });

    // 429 means the throttle, not a bad request — retrying after a
    // backoff is the right response. Any other status is the API's
    // final answer.
    if (res.status !== 429 || attempt === MAX_RETRIES) break;

    const wait = RETRY_BASE_MS * 2 ** attempt;
    console.log(`  … rate limited (429), retrying in ${wait / 1000}s…`);
    await sleep(wait);
  }

  const text = await res.text();
  let parsed;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    parsed = { error: text };
  }
  return { status: res.status, body: parsed };
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const publish = args.includes('--publish');

  const apiKey = process.env.DEVTO_API_KEY;
  if (!apiKey && !dryRun) {
    console.error(
      'DEVTO_API_KEY is not set.\n' +
        'Get a key at https://dev.to/settings/extensions and run:\n' +
        '  DEVTO_API_KEY=xxx node scripts/publish-devto.mjs',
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
      title: normaliseTitle(data.title || slug),
      description: normaliseDescription(data.description || ''),
      tags: normaliseTags(data.tags),
      canonical,
      coverImage: data.cover_image || null,
      body: body.trim(),
    });
  }

  console.log(`Found ${posts.length} post(s) to publish.\n`);

  // Unbalanced code fences.
  //
  // dev.to renders with CommonMark, where a closing fence may not carry
  // an info string. A fence that does silently re-opens the block, and
  // the article renders as loose prose — no error, just a broken post.
  // The check runs before any write so the defect is caught here rather
  // than on the published page.
  let unbalanced = 0;
  for (const post of posts) {
    const problems = findUnbalancedFences(post.body);
    for (const p of problems) {
      console.error(
        `✗ ${post.file}: unbalanced code fence at line ${p.line} ` +
          `(closes the block opened at line ${p.opensAt} with \`\`\`${p.closesWith}; ` +
          'a closing fence must not carry an info string)',
      );
    }
    unbalanced += problems.length;
  }
  if (unbalanced > 0) {
    console.error(
      `\n${unbalanced} unbalanced code fence(s) found. Fix the source files and re-run.`,
    );
    process.exit(1);
  }

  // Existing articles — the source of truth for "update vs create".
  //
  // The dry run fetches them too. It is a read-only request, and without
  // it every post reports as CREATE, which hides the one thing a dry run
  // exists to tell you: whether a run would update a live article or
  // create a duplicate. It only needs the key when one is available —
  // without a key the dry run still works, it just cannot see what is
  // already published.
  let existing = [];
  if (!dryRun || apiKey) {
    const res = await devtoFetch('/articles/me/all?per_page=1000', { apiKey });
    if (res.status !== 200) {
      if (!dryRun) {
        console.error(
          `Failed to list existing articles (HTTP ${res.status}): ${JSON.stringify(res.body)}`,
        );
        process.exit(1);
      }
      console.warn(
        `Could not list existing articles (HTTP ${res.status}); the dry run cannot tell updates from creations.`,
      );
    } else {
      existing = res.body;
      console.log(`dev.to currently has ${existing.length} existing article(s).\n`);
    }
  }

  // ---------------------------------------------------------------------
  // Canonical repair.
  //
  // dev.to sets `canonical_url` to the article's own dev.to URL by
  // default. For a cross-post that is exactly wrong: a self-referential
  // canonical tells search engines the dev.to copy is the original, so
  // the portfolio copy is treated as a duplicate and the two compete
  // for the same query.
  //
  // The fix is to point the canonical at the portfolio URL — the copy the
  // publisher wants indexed — and leave dev.to as the syndicated version.
  //
  // This runs before publishing because it is independent of the new
  // posts: it repairs articles that already exist.
  // ---------------------------------------------------------------------
  const selfCanonicals = existing.filter(hasSelfReferentialCanonical);

  if (selfCanonicals.length > 0) {
    console.log(
      `${selfCanonicals.length} article(s) have a self-referential canonical (pointing at dev.to).`,
    );
    for (const a of selfCanonicals) {
      console.log(`  ${a.id}  ${a.title}`);
    }

    // Map the dev.to article onto a portfolio post by title, then by
    // slug taken from the dev.to URL, then by the alias table.
    for (const a of selfCanonicals) {
      const post = findPostForArticle(posts, a);

      if (!post) {
        console.log(
          `  → ${a.id}: no matching post in docs/seo-distribution/ — skipped.`,
        );
        console.log(
          `      "${a.title}" has no portfolio counterpart; add a TITLE_ALIASES entry if one exists.`,
        );
        continue;
      }

      if (dryRun) {
        console.log(
          `  → ${a.id}: would set canonical to ${post.canonical} (dry run).`,
        );
        continue;
      }

      // The `article` wrapper is applied by devtoFetch.
      const res = await devtoFetch(`/articles/${a.id}`, {
        method: 'PUT',
        body: { canonical_url: post.canonical },
        apiKey,
      });
      if (res.status >= 200 && res.status < 300) {
        console.log(`  ✓ ${a.id}: canonical set to ${post.canonical}`);
      } else {
        console.error(
          `  ✗ ${a.id}: HTTP ${res.status} ${JSON.stringify(res.body)}`,
        );
      }
    }
    console.log('');
  }

  const results = [];

  for (const post of posts) {
    // Match on title first (most stable), then canonical URL, then the
    // alias table — so a retitled post updates its article rather than
    // publishing a near-duplicate.
    const match = findExistingArticle(posts, existing, post);

    const payload = {
      title: post.title,
      description: post.description,
      body_markdown: post.body,
      tags: post.tags,
      published: publish,
      canonical_url: post.canonical,
    };
    // The cover image, when the source file names one.
    //
    // dev.to accepts `cover_image` as a URL. Sending it keeps the social
    // card on the syndicated copy the same as the portfolio's, which is
    // the point of a cross-post — the two should look like the same
    // article wherever it is shared.
    //
    // Note that the API returns `cover_image: null` even on a 200 — it
    // re-hosts the image and exposes the result as `social_image`, so
    // the publisher cannot tell from the response whether the cover
    // took. It is a write-only hint, which is why the article's own
    // page is the only place to confirm it.
    if (post.coverImage) {
      payload.cover_image = post.coverImage;
    }
    // No `series` field. dev.to's API v1 accepts the key and then drops
    // it — the article comes back with `series: undefined` whether the
    // value is a plain string or a nested object. Grouping the posts
    // into a dev.to series has to be done in the editor, so sending the
    // field here would only look like it works.

    // On an update, keep the article's current published state unless
    // `--publish` was explicitly passed.
    //
    // Without this, a draft-mode run would flip an article that is
    // already live back to a draft — silently unpublishing published
    // content just because the script was re-run without a flag. An
    // existing article that is already published stays published; one
    // that is already a draft stays a draft.
    if (match) {
      payload.published = publish || Boolean(match.published);
    }

    if (dryRun) {
      console.log(`--- DRY RUN: ${post.file}`);
      console.log(`    title:     ${post.title}`);
      console.log(`    canonical: ${post.canonical}`);
      console.log(`    tags:      ${post.tags.join(', ')}`);
      console.log(`    cover:     ${post.coverImage ?? 'none'}`);
      console.log(`    body:      ${post.body.length} chars`);
      console.log(`    action:    ${match ? `UPDATE id=${match.id}` : 'CREATE'}`);
      console.log(`    published: ${payload.published}`);
      results.push({ ...post, action: match ? 'update' : 'create', id: match?.id });
      continue;
    }

    let res;
    if (match) {
      // The `article` wrapper is applied by devtoFetch.
      res = await devtoFetch(`/articles/${match.id}`, {
        method: 'PUT',
        body: payload,
        apiKey,
      });
    } else {
      res = await devtoFetch('/articles', { method: 'POST', body: payload, apiKey });
    }

    if (res.status >= 200 && res.status < 300) {
      const action = match ? 'updated' : 'created';
      console.log(
        `✓ ${action.padEnd(7)} ${post.slug}\n    id=${res.body.id}  url=${res.body.url}\n    canonical=${res.body.canonical_url}`,
      );
      results.push({ ...post, action, id: res.body.id, url: res.body.url });
      // Track it so a later run in the same session sees it.
      existing.push({
        id: res.body.id,
        title: post.title,
        canonical_url: post.canonical,
        published: payload.published,
      });
    } else {
      console.error(
        `✗ failed   ${post.slug} (HTTP ${res.status})\n    ${JSON.stringify(res.body)}`,
      );
      results.push({ ...post, action: 'failed', error: res.body });
    }
  }

  console.log(`\n${'-'.repeat(60)}`);
  const created = results.filter((r) => r.action === 'create' || r.action === 'created');
  const updated = results.filter((r) => r.action === 'update' || r.action === 'updated');
  const failed = results.filter((r) => r.action === 'failed');
  console.log(`created: ${created.length}  updated: ${updated.length}  failed: ${failed.length}`);
  if (!publish && !dryRun) {
    console.log('All posts saved as DRAFTS. Review them on dev.to, then publish.');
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
