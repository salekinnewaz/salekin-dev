import { describe, it, expect } from 'vitest';
import { routeAlternates, RSS_FEED } from './alternates';

/**
 * The route alternate-link builder.
 *
 * Next.js replaces `metadata.alternates` rather than merging it
 * across the layout and a page. That is a silent failure: the layout
 * declares the RSS feed under `alternates.types`, a page declares its
 * own canonical, and the feed declaration disappears — with no error
 * and no warning. Every route that declared its own canonical was
 * rendering without the `<link rel="alternate">` tag.
 *
 * These tests pin the shape so a route cannot accidentally declare a
 * canonical on its own and drop the feed.
 */

describe('routeAlternates', () => {
  it('gives the root route the bare origin as its canonical', () => {
    // No trailing slash — this is the exact string Next.js emits and
    // the exact string the sitemap lists. See lib/seo/alternates.ts.
    const alternates = routeAlternates('/');
    expect(alternates.canonical).toBe('https://salekin-dev.vercel.app');
  });

  it('gives a sub-route a clean self-referencing canonical', () => {
    expect(routeAlternates('/about').canonical).toBe(
      'https://salekin-dev.vercel.app/about',
    );
    expect(routeAlternates('/blog').canonical).toBe(
      'https://salekin-dev.vercel.app/blog',
    );
    expect(routeAlternates('/projects/rs-sjoliv').canonical).toBe(
      'https://salekin-dev.vercel.app/projects/rs-sjoliv',
    );
  });

  it('never produces a canonical containing /index', () => {
    for (const path of ['/', '/about', '/blog', '/projects']) {
      expect(routeAlternates(path).canonical).not.toContain('/index');
    }
  });

  it('always includes the RSS feed declaration', () => {
    // This is the part that was being dropped. Every route that
    // declares its own canonical must still carry the feed.
    const alternates = routeAlternates('/about');
    expect(alternates.types).toBeDefined();
    expect(alternates.types).toHaveProperty(RSS_FEED.type);
    const entries = (alternates.types as Record<string, unknown[]>)[
      RSS_FEED.type
    ] as { url: string; title: string }[];
    expect(entries).toHaveLength(1);
    expect(entries[0]!.url).toBe('https://salekin-dev.vercel.app/rss.xml');
    expect(entries[0]!.title).toBe('Md Salekin Newaz — QA & Playwright Notes');
  });

  it('includes the feed declaration for every route shape', () => {
    for (const path of [
      '/',
      '/about',
      '/resume',
      '/projects',
      '/projects/rs-sjoliv',
      '/blog',
      '/blog/playwright-fixtures-that-scale',
    ]) {
      expect(routeAlternates(path).types).toHaveProperty(RSS_FEED.type);
    }
  });
});
