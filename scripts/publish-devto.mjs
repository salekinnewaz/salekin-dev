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
 */
function normaliseTags(rawTags) {
  if (!rawTags) return [];
  const list = rawTags
    .split(',')
    .map((t) => t.trim())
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
 * dev.to rejects a description longer than 300 characters.
 */
function normaliseDescription(description) {
  return description.slice(0, 300);
}

async function devtoFetch(path, { method = 'GET', body, apiKey } = {}) {
  const res = await fetch(`${DEVTO_API}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/vnd.forem.api-v1',
      'api-key': apiKey,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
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
      series: data.series || undefined,
      canonical,
      body: body.trim(),
    });
  }

  console.log(`Found ${posts.length} post(s) to publish.\n`);

  // Existing articles — the source of truth for "update vs create".
  let existing = [];
  if (!dryRun) {
    const res = await devtoFetch('/articles/me/all?per_page=1000', { apiKey });
    if (res.status !== 200) {
      console.error(
        `Failed to list existing articles (HTTP ${res.status}): ${JSON.stringify(res.body)}`,
      );
      process.exit(1);
    }
    existing = res.body;
    console.log(`dev.to currently has ${existing.length} existing article(s).\n`);
  }

  const results = [];

  for (const post of posts) {
    // Match on title first (most stable), then fall back to canonical URL
    // so a retitled post still updates rather than duplicating.
    const match =
      existing.find((a) => a.title === post.title) ??
      existing.find((a) => a.canonical_url === post.canonical);

    const payload = {
      title: post.title,
      description: post.description,
      body_markdown: post.body,
      tags: post.tags,
      published: publish,
      canonical_url: post.canonical,
    };
    if (post.series) payload.series = post.series;

    if (dryRun) {
      console.log(`--- DRY RUN: ${post.file}`);
      console.log(`    title:     ${post.title}`);
      console.log(`    canonical: ${post.canonical}`);
      console.log(`    tags:      ${post.tags.join(', ')}`);
      console.log(`    body:      ${post.body.length} chars`);
      console.log(`    action:    ${match ? `UPDATE id=${match.id}` : 'CREATE'}`);
      console.log(`    published: ${publish}`);
      results.push({ ...post, action: match ? 'update' : 'create', id: match?.id });
      continue;
    }

    let res;
    if (match) {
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
      existing.push({ id: res.body.id, title: post.title, canonical_url: post.canonical });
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

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
