// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { POSTS, PUBLISHED_POSTS } from '@/src/data/posts';
import { GET } from './route';

/**
 * The RSS feed.
 *
 * Two audiences read this document: real subscribers, and AI crawlers
 * that treat a feed as the machine-readable version of a site's
 * publishing history. Both are harmed by a broken item.
 *
 * The failures these tests prevent:
 *
 *   - A malformed document. An unescaped `&` — the site's own copy
 *     contains "QA & Playwright" — is the most common reason a
 *     generated feed fails to parse, and a feed that does not parse
 *     is worse than no feed: a crawler records it as broken and moves
 *     on.
 *
 *   - A draft in the feed. A subscriber receives an item whose link
 *     404s. That is the one failure a reader notices personally,
 *     and feed readers penalise the source for it.
 */
describe('/rss.xml', async () => {
  const xml = await GET().text();

  it('is a well-formed RSS 2.0 document', () => {
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(xml).toContain('<rss version="2.0"');
    expect(xml).toContain('<channel>');
    expect(xml).toContain('</channel>');
    expect(xml.trimEnd().endsWith('</rss>')).toBe(true);
  });

  it('declares the atom:link self-reference', () => {
    // Feeds without it are valid RSS 2.0, but many readers and
    // validators expect it.
    expect(xml).toContain(
      '<atom:link href="https://salekin-dev.vercel.app/rss.xml" rel="self"',
    );
  });

  it('escapes every XML predefined entity', () => {
    // A bare `&` anywhere outside an entity reference breaks the
    // document. `&amp;` and friends are the only legal forms.
    const bareAmpersand = /&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/;
    expect(bareAmpersand.test(xml)).toBe(false);
  });

  it('gives every item a title, link, guid, description and pubDate', () => {
    const items = xml.match(/<item>[\s\S]*?<\/item>/g) ?? [];
    expect(items.length).toBeGreaterThan(0);
    for (const item of items) {
      expect(item).toMatch(/<title>[^<]+<\/title>/);
      expect(item).toMatch(/<link>https:\/\/salekin-dev\.vercel\.app\/.+<\/link>/);
      expect(item).toMatch(/<guid isPermaLink="true">https:\/\//);
      expect(item).toMatch(/<description>.+<\/description>/);
      expect(item).toMatch(/<pubDate>[A-Z][a-z]{2}, \d{2} [A-Z][a-z]{2} \d{4} [\d:]+ GMT<\/pubDate>/);
    }
  });

  it('lists every published note', () => {
    for (const post of PUBLISHED_POSTS) {
      expect(xml).toContain(`<link>https://salekin-dev.vercel.app/blog/${post.slug}</link>`);
    }
  });

  it('omits every draft note', () => {
    for (const post of POSTS.filter((p) => p.draft)) {
      expect(xml).not.toContain(`/blog/${post.slug}`);
    }
  });

  it('lists the case studies too', () => {
    // The feed is the machine-readable index of the site's published
    // work. Leaving the case studies out would make it a strictly
    // worse index than the sitemap.
    expect(xml).toContain('/projects/');
  });

  it('sorts items newest first', () => {
    const dates = [...xml.matchAll(/<pubDate>([^<]+)<\/pubDate>/g)].map(
      (m) => new Date(m[1]!).getTime(),
    );
    expect(dates.length).toBeGreaterThan(1);
    for (let i = 1; i < dates.length; i++) {
      expect(dates[i - 1]!).toBeGreaterThanOrEqual(dates[i]!);
    }
  });
});
