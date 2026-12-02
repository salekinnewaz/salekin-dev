// @vitest-environment node
import { describe, it, expect, beforeEach } from 'vitest';
import { getContentDates } from '@/lib/queries/content-dates';
import { routeAlternates } from '@/lib/seo/alternates';
import sitemap from './sitemap';
import { PUBLISHED_POSTS, POSTS } from '@/src/data/posts';
import { getTestDb } from '../tests/helpers/db';

/**
 * The sitemap's `lastModified` values.
 *
 * The failure this prevents: `lastModified: new Date()` stamps every
 * URL with the moment the sitemap was generated. That tells a crawler
 * every page changed on every deploy, which reads as "this page is
 * volatile, re-fetch it constantly" — and on a site whose copy changes
 * a few times a year that is simply a lie.
 *
 * The rule the sitemap follows: a URL's `<lastmod>` is the date of the
 * data that page is built from, and it must agree with the
 * `dateModified` the page itself publishes as JSON-LD. A crawler that
 * reads both and sees two different dates for one URL has no way to
 * tell which is right, and the conservative reading — "always
 * re-crawl" — is the expensive one.
 *
 * This file seeds its own `Setting` rows rather than relying on the
 * rows `prisma/seed.ts` wrote. Another test file in this suite wipes
 * the whole `Setting` table, so a file that reads seeded settings
 * only passes when it happens to run first — an order dependency that
 * breaks whenever an import elsewhere reshuffles the execution order.
 */

describe('content dates', () => {
  beforeEach(async () => {
    await getTestDb().setting.upsert({
      where: { key: 'site_title' },
      update: {},
      create: { key: 'site_title', value: 'Md Salekin Newaz' },
    });

    // A published project, so the sitemap's project-derived date has
    // something to read. The sibling `lib/queries/projects.test.ts`
    // wipes the `Project` table for the same reason the settings wipe
    // above needs re-seeding.
    await getTestDb().project.upsert({
      where: { slug: 'sitemap-test-project' },
      update: {},
      create: {
        slug: 'sitemap-test-project',
        title: 'Sitemap Test Project',
        description: 'A project row so the sitemap has a date to report.',
        techStack: '[]',
        publishedAt: new Date('2026-01-01T00:00:00.000Z'),
      },
    });
  });

  it('reports the site settings change date', async () => {
    const dates = await getContentDates();
    expect(dates.settings).toBeInstanceOf(Date);
    expect(dates.settings!.getTime()).toBeGreaterThan(0);
  });

  it('reports a project change date', async () => {
    const dates = await getContentDates();
    expect(dates.projects).toBeInstanceOf(Date);
    expect(dates.projects!.getTime()).toBeGreaterThan(0);
  });

  it('reports the newest post date', async () => {
    const dates = await getContentDates();
    expect(dates.posts).toBeInstanceOf(Date);
    expect(dates.posts!.getTime()).toBeGreaterThan(0);
  });

  it('never reports a date in the future', async () => {
    const dates = await getContentDates();
    const now = Date.now();
    for (const value of [dates.settings, dates.experience, dates.projects, dates.posts]) {
      if (value) {
        expect(value.getTime()).toBeLessThanOrEqual(now + 1000);
      }
    }
  });

  it('reports the post date, not the build time', async () => {
    // The newest post's date comes from `src/data/posts.ts`. If this
    // ever returns the build time instead, the sitemap has regressed
    // to `new Date()`.
    //
    // The expected value is derived from the post list rather than
    // hardcoded, so publishing a new post does not fail this test for
    // a reason that has nothing to do with what it guards.
    const newest = PUBLISHED_POSTS.reduce(
      (latest, post) => (post.date > latest ? post.date : latest),
      '0000-00-00',
    );
    const dates = await getContentDates();
    expect(dates.posts!.toISOString().slice(0, 10)).toBe(newest);
  });
});

describe('the sitemap', () => {
  /**
   * The `lastModified` of a sitemap entry, as a Date.
   *
   * Next's `MetadataRoute.Sitemap` type allows `string | Date`, so the
   * assertions normalise first. Normalising also means a test fails if
   * an entry's date is neither — which is the case worth catching.
   */
  function dateOf(entry: { lastModified?: string | Date }): Date {
    const value = entry.lastModified;
    expect(value).toBeDefined();
    const date = value instanceof Date ? value : new Date(String(value));
    expect(Number.isNaN(date.getTime())).toBe(false);
    return date;
  }

  it('lists every indexable route exactly once', async () => {
    const entries = await sitemap();
    const urls = entries.map((e) => e.url);

    // The home URL is the bare origin — no trailing slash. See the
    // dedicated test below for why.
    for (const path of ['', '/about', '/resume', '/projects', '/blog']) {
      const url = `https://salekin-dev.vercel.app${path}`;
      expect(urls).toContain(url);
    }

    // Every post is listed.
    for (const post of PUBLISHED_POSTS) {
      expect(urls).toContain(
        `https://salekin-dev.vercel.app/blog/${post.slug}`,
      );
    }

    // No duplicates.
    expect(new Set(urls).size).toBe(urls.length);
  });

  it('lists the home URL as the bare origin, matching the canonical', async () => {
    // The sitemap and the canonical tag must be the SAME string for
    // the home URL. Next.js normalises a trailing slash away when it
    // resolves `metadataBase`, so the canonical carries
    // `https://salekin-dev.vercel.app` — and the sitemap, which Next
    // does not normalise, has to carry it too. A trailing slash on
    // either one alone means the site advertises two home URLs.
    const entries = await sitemap();
    const home = entries.find((e) => e.url.startsWith('https://salekin-dev.vercel.app'));
    expect(home).toBeDefined();
    expect(home!.url).toBe('https://salekin-dev.vercel.app');
    expect(routeAlternates('/').canonical).toBe(home!.url);
  });

  it('lists every URL with the canonical the page itself declares', async () => {
    // The general form of the rule above: for each route in the
    // sitemap, the canonical its page emits is the same string.
    const entries = await sitemap();
    for (const entry of entries) {
      const path = new URL(entry.url).pathname;
      const route = path === '/' ? '/' : path.replace(/\/$/, '');
      expect(routeAlternates(route).canonical).toBe(entry.url);
    }
  });

  it('omits the /contact redirect stub and the admin panel', async () => {
    const urls = (await sitemap()).map((e) => e.url);
    expect(urls.some((u) => u.endsWith('/contact'))).toBe(false);
    expect(urls.some((u) => u.includes('/admin'))).toBe(false);
  });

  it('gives every entry a real date', async () => {
    const entries = await sitemap();
    for (const entry of entries) {
      expect(entry.lastModified).toBeInstanceOf(Date);
      expect(Number.isNaN(dateOf(entry).getTime())).toBe(false);
    }
  });

  it('dates each blog entry with its publication date', async () => {
    const entries = await sitemap();
    for (const post of PUBLISHED_POSTS) {
      const entry = entries.find(
        (e) => e.url === `https://salekin-dev.vercel.app/blog/${post.slug}`,
      );
      expect(entry).toBeDefined();
      expect(dateOf(entry!).toISOString().slice(0, 10)).toBe(post.date);
    }
  });

  it('does not date the static pages with the build time', async () => {
    // The blog index is dated by the newest post. If the sitemap had
    // regressed to `new Date()` for every route, this would be
    // today's date instead.
    const newest = PUBLISHED_POSTS.reduce(
      (latest, post) => (post.date > latest ? post.date : latest),
      '0000-00-00',
    );
    const entries = await sitemap();
    const blog = entries.find(
      (e) => e.url === 'https://salekin-dev.vercel.app/blog',
    );
    expect(dateOf(blog!).toISOString().slice(0, 10)).toBe(newest);
  });

  it('omits every draft post', async () => {
    // A draft in the sitemap is a soft 404 to a search engine: the
    // crawler fetches the URL, gets a 404, and learns that the site's
    // URLs are unreliable. An unpublished page belongs nowhere a
    // crawler can find it.
    const urls = (await sitemap()).map((e) => e.url);
    for (const post of POSTS.filter((p) => p.draft)) {
      expect(urls).not.toContain(
        `https://salekin-dev.vercel.app/blog/${post.slug}`,
      );
    }
  });
});
