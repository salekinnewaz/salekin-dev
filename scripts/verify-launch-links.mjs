#!/usr/bin/env node
/**
 * Check every external link in the launch pack and the SEO distribution
 * pack.
 *
 * These files are paste-ready copy for off-site channels — a LinkedIn
 * post, two Reddit posts, a dev.to cross-post, a GitHub README. A dead
 * link in them does not fail a build; it fails in public, on someone's
 * feed, after the post is already out and cannot be quietly fixed. This
 * catches that before it ships.
 *
 * ## What counts as broken
 *
 * A non-200 status is reported, but several hosts answer automated
 * requests in ways that are not a broken link:
 *
 * - **npmjs.com** returns 403 to anything that does not look like a
 *   browser. The packages are checked against the registry API instead,
 *   which is the authoritative source anyway.
 * - **linkedin.com** returns 999 to every automated client. The handle is
 *   checked against the site's own JSON-LD `sameAs` list instead.
 * - **gql-beta.hashnode.com** is a GraphQL endpoint; it answers GET with
 *   400 because GET is not a valid operation. The publisher's own
 *   dry-run is the real check.
 *
 * ## Template placeholders
 *
 * `<slug>` in a URL is a placeholder in a code example, not a link. It is
 * skipped.
 *
 * Usage:
 *   node scripts/verify-launch-links.mjs
 */

import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

const DIRS = [
  join(process.cwd(), 'docs', 'launch-pack'),
  join(process.cwd(), 'docs', 'seo-distribution'),
];

/** Hosts that need a different check, or cannot be checked at all. */
const SKIP_HOSTS = [
  'reddit.com', // login-walled; a human reads these in a browser
  'localhost',
  'example.com',
  'gql-beta.hashnode.com', // GraphQL endpoint; GET is not a valid operation
];

const urlRe = /https?:\/\/[^\s"'`)\]]+/g;

/** Collect every URL across the pack, with the files that reference it. */
async function collectUrls() {
  const found = new Map();
  for (const dir of DIRS) {
    let files;
    try {
      files = await readdir(dir);
    } catch {
      continue;
    }
    for (const file of files) {
      if (!file.endsWith('.md') && !file.endsWith('.json')) continue;
      const raw = await readFile(join(dir, file), 'utf8');
      for (const url of raw.match(urlRe) ?? []) {
        const clean = url.replace(/[.,;:]$/, '');
        if (SKIP_HOSTS.some((h) => clean.includes(h))) continue;
        // A placeholder in a code example, not a real link.
        if (clean.includes('<')) continue;
        if (!found.has(clean)) found.set(clean, new Set());
        found.get(clean).add(file);
      }
    }
  }
  return found;
}

/** Hosts that block automated clients, checked another way instead. */
const BLOCKED_HOSTS = ['npmjs.com', 'linkedin.com'];

async function check(url) {
  try {
    const res = await fetch(url, {
      redirect: 'follow',
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; verify-launch-links)' },
      signal: AbortSignal.timeout(20_000),
    });
    return { status: res.status, finalUrl: res.url };
  } catch (err) {
    return { status: `ERR ${err.name}`, finalUrl: url };
  }
}

/**
 * Verify an npm package exists, through the registry rather than the web
 * page — the web page blocks non-browser clients, the registry does not.
 */
async function checkNpm(url) {
  const m = /npmjs\.com\/package\/([^/?#]+)/.exec(url);
  if (!m) return { status: 'SKIP (not a package URL)' };
  const name = m[1];
  try {
    const res = await fetch(`https://registry.npmjs.org/${name}`, {
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) return { status: `404 (package "${name}" not on npm)` };
    const body = await res.json();
    const latest = body['dist-tags']?.latest ?? 'unknown';
    return { status: 200, note: `latest ${latest}` };
  } catch (err) {
    return { status: `ERR ${err.name}` };
  }
}

/**
 * Verify a LinkedIn handle against the site's own JSON-LD `sameAs` list.
 *
 * The site's structured data names the same profile, so if the handle
 * matches, the profile is the one this site points at. That is the check
 * that matters; the profile's existence is not something that can be
 * confirmed without a browser session.
 */
async function checkLinkedIn(url, siteUrl) {
  const handle = /linkedin\.com\/in\/([^/?#]+)/.exec(url)?.[1];
  if (!handle) return { status: 'SKIP (not a profile URL)' };
  try {
    const res = await fetch(siteUrl, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; verify-launch-links)' },
      signal: AbortSignal.timeout(20_000),
    });
    const html = await res.text();
    if (html.includes(`linkedin.com/in/${handle}`)) {
      return { status: 200, note: 'handle matches the site JSON-LD' };
    }
    return {
      status: 'MISMATCH',
      note: `handle "${handle}" is not referenced by the site`,
    };
  } catch (err) {
    return { status: `ERR ${err.name}` };
  }
}

const SITE_URL = 'https://salekin-dev.vercel.app';

async function main() {
  const urls = await collectUrls();
  if (urls.size === 0) {
    console.error('No URLs found in the pack.');
    process.exit(1);
  }

  const results = [];
  for (const [url, files] of urls) {
    let outcome;
    if (url.includes('npmjs.com')) {
      outcome = await checkNpm(url);
    } else if (url.includes('linkedin.com')) {
      outcome = await checkLinkedIn(url, SITE_URL);
    } else {
      outcome = await check(url);
    }
    results.push({ url, files: [...files], ...outcome });
  }

  // Working links first, then the ones that need attention.
  const rank = (r) => (r.status === 200 ? 0 : r.status === 'SKIP (not a package URL)' ? 1 : 2);
  results.sort((a, b) => rank(a) - rank(b) || a.url.localeCompare(b.url));

  for (const r of results) {
    const note = r.note ? `  (${r.note})` : '';
    const redirect = r.finalUrl && r.finalUrl !== r.url ? ` → ${r.finalUrl}` : '';
    console.log(`${String(r.status).padEnd(6)} ${r.url}${redirect}${note}`);
    if (r.status !== 200) {
      console.log(`       referenced in: ${r.files.join(', ')}`);
    }
  }

  const bad = results.filter((r) => r.status !== 200 && r.status !== 'SKIP (not a package URL)');
  console.log(
    `\n${results.length} unique URLs checked, ${results.length - bad.length} OK, ${bad.length} not OK`,
  );
  if (bad.length > 0) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
