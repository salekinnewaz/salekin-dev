#!/usr/bin/env node
// scripts/verify-seo.mjs
//
// Verifies the LIVE deployment's SEO and GEO surface. The point of
// checking the live site rather than the source is that most of what
// can go wrong here only goes wrong in production: a middleware
// rewrite that swallows a route, a metadata object that a page
// overrides, a header that never made it into the Vercel config.
//
// Usage:
//   npm run verify:seo
//   SITE_URL=https://staging.example.com npm run verify:seo
//
// Exit code is 0 when every hard check passes, 1 when one fails.
// Warnings do not fail the run — they report something a human
// decides on.

import { setTimeout as delay } from 'node:timers/promises';

const BASE_URL = (process.env.SITE_URL ?? 'https://salekin-dev.vercel.app').replace(
  /\/+$/,
  '',
);

/** The window a `<title>` must fit in. */
const MAX_TITLE = 60;
const MIN_TITLE = 45;

/** The window a meta description must fit in. */
const MIN_DESC = 135;
const MAX_DESC = 158;

const results = [];

function pass(name, detail = '') {
  results.push({ ok: true, name, detail });
  console.log(`✓ ${name}${detail ? ` — ${detail}` : ''}`);
}

function fail(name, detail) {
  results.push({ ok: false, name, detail });
  console.error(`✗ FAIL ${name} — ${detail}`);
}

function warn(name, detail) {
  results.push({ ok: true, warn: true, name, detail });
  console.warn(`⚠ WARN ${name}${detail ? ` — ${detail}` : ''}`);
}

/**
 * The number of characters a search engine displays.
 *
 * The strings we measure have already been entity-decoded, so this is
 * simply the character count. It matches the *displayed* length that
 * the SERP window is defined against, which is what the source-side
 * `escapedLength` in lib/seo/metadata.ts conservatively bounds.
 */
function escapedLength(text) {
  return [...text].length;
}

/**
 * Decode the HTML entities a search engine would render as a single
 * character.
 *
 * The `<title>` we scrape out of the HTML carries `&amp;` where the
 * browser shows `&`. A search engine counts what it *displays*, so
 * measuring the raw scraped string counts an ampersand as five
 * characters and reports titles that fit as over the limit.
 *
 * Only the entities that appear in titles and descriptions are
 * handled — there is no need for a general-purpose decoder here.
 */
function decodeEntities(text) {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

/**
 * Fetch with a couple of retries.
 *
 * A cold Vercel function can take a moment to boot, and a transient
 * 5xx during a deployment should not read as an SEO regression.
 */
async function fetchWithRetry(url, options = {}, attempts = 3) {
  let lastError;

  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const res = await fetch(url, options);
      // Retry on server errors only — a 404 is a real answer.
      if (res.status >= 500 && attempt < attempts) {
        await delay(1000 * attempt);
        continue;
      }
      return res;
    } catch (err) {
      lastError = err;
      if (attempt < attempts) {
        await delay(1000 * attempt);
        continue;
      }
    }
  }

  throw lastError ?? new Error(`Failed to fetch ${url}`);
}

async function checkSitemapUrls() {
  const res = await fetchWithRetry(`${BASE_URL}/sitemap.xml`);
  if (!res.ok) {
    fail('sitemap.xml reachable', `HTTP ${res.status} ${res.statusText}`);
    return [];
  }

  const xml = await res.text();
  const urls = [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1]);

  if (urls.length === 0) {
    fail('sitemap.xml has entries', 'no <loc> elements found');
    return [];
  }

  const failures = [];

  for (const url of urls) {
    try {
      const pageRes = await fetchWithRetry(url, { redirect: 'follow' });
      if (pageRes.status !== 200) {
        failures.push(`${url} → HTTP ${pageRes.status}`);
      }
    } catch (err) {
      failures.push(`${url} → ${err.message}`);
    }
  }

  if (failures.length > 0) {
    fail(
      'every sitemap URL returns 200',
      `${failures.length} of ${urls.length} failed: ${failures.slice(0, 5).join('; ')}`,
    );
  } else {
    pass('every sitemap URL returns 200', `${urls.length} URLs checked`);
  }

  return urls;
}

async function checkIndexRedirect() {
  const res = await fetchWithRetry(`${BASE_URL}/index`, { redirect: 'manual' });

  if (res.status !== 308) {
    fail('/index redirects permanently', `expected HTTP 308, got ${res.status}`);
    return;
  }

  const location = res.headers.get('location');
  if (location !== '/') {
    fail('/index redirects permanently', `redirects to "${location}", expected "/"`);
    return;
  }

  pass('/index redirects permanently', '308 → /');
}

async function checkTextEndpoint(path, label) {
  const res = await fetchWithRetry(`${BASE_URL}${path}`);

  if (!res.ok) {
    fail(`${label} reachable`, `HTTP ${res.status} ${res.statusText}`);
    return;
  }

  const body = await res.text();
  if (body.trim().length === 0) {
    fail(`${label} reachable`, 'response body is empty');
    return;
  }

  pass(`${label} reachable`, `HTTP 200, ${body.length} bytes`);
}

async function checkJsonLd() {
  const res = await fetchWithRetry(`${BASE_URL}/`);
  if (!res.ok) {
    fail('home page reachable for JSON-LD', `HTTP ${res.status}`);
    return;
  }

  const html = await res.text();
  const blocks = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)];

  if (blocks.length === 0) {
    fail('JSON-LD present', 'no <script type="application/ld+json"> found');
    return;
  }

  const problems = [];
  let nodeCount = 0;
  let personFound = false;

  for (const block of blocks) {
    let parsed;
    try {
      parsed = JSON.parse(block[1]);
    } catch (err) {
      problems.push(`invalid JSON: ${err.message}`);
      continue;
    }

    const graph = parsed['@graph'] ?? [parsed];
    for (const node of graph) {
      nodeCount += 1;

      if (node['@type'] === 'Person') {
        personFound = true;
        const sameAs = node.sameAs ?? [];
        if (!sameAs.includes('https://dev.to/md_salekin_newaz')) {
          problems.push('Person.sameAs is missing the dev.to profile');
        }
        if (!sameAs.includes('https://github.com/salekinnewaz')) {
          problems.push(
            'Person.sameAs is missing github.com/salekinnewaz ' +
              `(found: ${sameAs.filter((u) => u.includes('github.com')).join(', ') || 'none'})`,
          );
        }
      }
    }
  }

  if (problems.length > 0) {
    fail('JSON-LD valid', problems.join('; '));
    return;
  }

  pass(
    'JSON-LD valid',
    `${blocks.length} script block(s), ${nodeCount} nodes, Person.sameAs includes dev.to`,
  );
  if (!personFound) {
    warn('JSON-LD Person node', 'no Person node found in the graph');
  }
}

/**
 * Check that a page's title and description fit the SERP windows and
 * read as complete thoughts.
 *
 * The truncation check is the one that matters most: a description
 * cut mid-clause ("...and what it looks like.") reads as broken and
 * wastes the most valuable on-page slot there is.
 */
async function checkMeta(pagePath, label) {
  const res = await fetchWithRetry(`${BASE_URL}${pagePath}`, { redirect: 'follow' });

  if (!res.ok) {
    fail(`${label} page reachable`, `HTTP ${res.status}`);
    return;
  }

  const html = await res.text();

  const title = decodeEntities(
    html.match(/<title>([\s\S]*?)<\/title>/)?.[1]?.trim() ?? '',
  );
  const description = decodeEntities(
    html.match(/<meta name="description" content="([^"]*)"/)?.[1]?.trim() ?? '',
  );

  const problems = [];

  if (!title) {
    problems.push('no <title>');
  } else {
    const len = escapedLength(title);
    if (len > MAX_TITLE) {
      problems.push(`title is ${len} chars (max ${MAX_TITLE}): "${title}"`);
    } else if (len < MIN_TITLE) {
      problems.push(`title is ${len} chars (min ${MIN_TITLE}): "${title}"`);
    }
  }

  if (!description) {
    problems.push('no meta description');
  } else {
    const len = escapedLength(description);
    if (len > MAX_DESC) {
      problems.push(`description is ${len} chars (max ${MAX_DESC}): "${description}"`);
    } else if (len < MIN_DESC) {
      problems.push(`description is ${len} chars (min ${MIN_DESC}): "${description}"`);
    } else if (!/[.!?]$/.test(description)) {
      // A description that does not end on a terminator was cut
      // mid-sentence. This is the truncation this check exists for.
      problems.push(`description ends mid-sentence: "${description.slice(-40)}"`);
    }
  }

  if (problems.length > 0) {
    fail(`${label} meta`, problems.join('; '));
    return;
  }

  pass(
    `${label} meta`,
    `title ${escapedLength(title)} chars, description ${escapedLength(description)} chars`,
  );
}

async function checkSiteVerification() {
  const res = await fetchWithRetry(`${BASE_URL}/`);
  const html = await res.text();

  const token = html.match(/<meta name="google-site-verification" content="([^"]*)"/)?.[1];

  if (!token) {
    warn(
      'google-site-verification meta tag',
      'absent — set it with: vercel env add GOOGLE_SITE_VERIFICATION production',
    );
    return;
  }

  pass('google-site-verification meta tag', token);
}

async function main() {
  console.log(`→ verify-seo: checking ${BASE_URL}\n`);

  await checkSitemapUrls();
  await checkIndexRedirect();
  await checkTextEndpoint('/llms.txt', 'llms.txt');
  await checkTextEndpoint('/llms-full.txt', 'llms-full.txt');
  await checkTextEndpoint('/rss.xml', 'rss.xml');
  await checkJsonLd();

  for (const [path, label] of [
    ['/', 'home'],
    ['/projects', 'projects'],
    ['/resume', 'resume'],
    ['/blog', 'blog'],
  ]) {
    await checkMeta(path, label);
  }

  await checkSiteVerification();

  const failures = results.filter((r) => !r.ok);
  const warnings = results.filter((r) => r.warn);

  console.log(
    `\n→ verify-seo: ${results.length - failures.length - warnings.length} passed, ` +
      `${warnings.length} warning(s), ${failures.length} failed`,
  );

  if (failures.length > 0) {
    console.error('\n✗ verify-seo: FAILED');
    for (const f of failures) {
      console.error(`  - ${f.name}: ${f.detail}`);
    }
    return 1;
  }

  console.log('✓ verify-seo: all checks passed');
  return 0;
}

process.exit(await main());
