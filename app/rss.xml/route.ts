import { PUBLISHED_POSTS } from '@/src/data/posts';
import { CASE_STUDIES, OSS_SPOTLIGHT } from '@/src/data/projects';
import { resolveProjectSlug } from '@/src/data/case-studies';
import { SITE_URL, SITE_NAME } from '@/src/lib/site';

/**
 * `/rss.xml` — the RSS 2.0 feed.
 *
 * Two audiences read this. Real subscribers, who want the notes as
 * they are published; and AI crawlers, which treat a feed as the
 * machine-readable version of a site's publishing history. Both are
 * served by the same document.
 *
 * The feed lists the engineering notes *and* the featured case
 * studies, because a case study is published content too — leaving
 * them out would make the feed a strictly worse index of the site
 * than the sitemap is.
 *
 * Every item carries a `pubDate`, a `description` and its full
 * canonical URL, which is what a feed consumer needs to render and
 * link the item correctly.
 */

/**
 * Escape the five XML predefined entities.
 *
 * Feed content comes from the same data modules as the page, and it
 * contains `&` ("QA & Playwright"), em-dashes and typographic
 * characters. Unescaped `&` is the single most common reason a
 * generated feed fails to parse, and a feed that does not parse is
 * worse than no feed: a crawler records it as broken and moves on.
 */
function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Format a date as an RFC 822 timestamp, which is what RSS 2.0's
 * `pubDate` requires.
 *
 * `toUTCString()` produces exactly that format — `Tue, 18 Feb 2026
 * 00:00:00 GMT` — and normalises to UTC, which sidesteps the
 * timezone-offset bug that makes feeds list items out of order.
 */
function toRfc822(date: Date): string {
  return date.toUTCString();
}

/** One entry in the feed. */
type FeedItem = {
  title: string;
  link: string;
  description: string;
  pubDate: Date;
  /** `article` for the notes, `case-study` for the engagements. */
  category: string;
};

/**
 * The publication date of a case study.
 *
 * The static `CASE_STUDIES` array carries no date — the dates live on
 * the database rows. Rather than reach into the database (which would
 * make this route dynamic and defeat the static generation), the
 * dates are pinned here to the verified CV dates for each engagement.
 *
 * TODO(salekin): if the admin panel starts exposing a publish date
 * per case study, read it from the database instead and delete this
 * map.
 */
const CASE_STUDY_DATES: Record<string, string> = {
  'rs-sjoliv': '2023-12-01',
  'client-norway-release': '2025-09-15',
  'client-international': '2025-08-01',
};

/**
 * Build the feed body.
 *
 * The items are sorted newest-first, which is the order every feed
 * reader expects and the order `pubDate` ordering would produce
 * anyway — sorting explicitly means the order does not depend on the
 * order the source arrays happen to be in.
 */
function buildFeed(): string {
  const items: FeedItem[] = [
    ...PUBLISHED_POSTS.map((post) => ({
      title: post.title,
      link: `${SITE_URL}/blog/${post.slug}`,
      description: post.excerpt,
      pubDate: new Date(`${post.date}T00:00:00Z`),
      category: post.categoryLabel,
    })),
    ...CASE_STUDIES.map((study) => ({
      title: study.title,
      link: `${SITE_URL}/projects/${resolveProjectSlug(study.slug)}`,
      description: study.summary,
      pubDate: new Date(
        `${CASE_STUDY_DATES[study.slug] ?? '2025-01-01'}T00:00:00Z`,
      ),
      category: study.category,
    })),
  ].sort((a, b) => b.pubDate.getTime() - a.pubDate.getTime());

  const lastBuildDate = items[0]?.pubDate ?? new Date();

  const lines: string[] = [];

  lines.push('<?xml version="1.0" encoding="UTF-8"?>');
  lines.push('<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">');
  lines.push('  <channel>');
  lines.push('    <title>Md Salekin Newaz — QA &amp; Playwright Notes</title>');
  lines.push(
    '    <link>https://salekin-dev.vercel.app/blog</link>',
  );
  lines.push(
    `    <description>Engineering notes on Playwright, AI-driven QA, CI/CD and release readiness — plus QA case studies by ${escapeXml(SITE_NAME === 'salekin.dev' ? 'Md Salekin Newaz' : SITE_NAME)}.</description>`,
  );
  lines.push('    <language>en</language>');
  lines.push(`    <lastBuildDate>${toRfc822(lastBuildDate)}</lastBuildDate>`);
  lines.push(`    <generator>Next.js</generator>`);
  // The atom:link element is what tells a feed reader where the
  // self-referencing feed document lives. Feeds without it are valid
  // RSS 2.0 but many readers and validators expect it.
  lines.push(
    '    <atom:link href="https://salekin-dev.vercel.app/rss.xml" rel="self" type="application/rss+xml"/>',
  );
  lines.push(`    <copyright>© ${escapeXml(SITE_NAME)}</copyright>`);

  for (const item of items) {
    lines.push('    <item>');
    lines.push(`      <title>${escapeXml(item.title)}</title>`);
    lines.push(`      <link>${escapeXml(item.link)}</link>`);
    lines.push(
      `      <guid isPermaLink="true">${escapeXml(item.link)}</guid>`,
    );
    lines.push(`      <description>${escapeXml(item.description)}</description>`);
    lines.push(`      <pubDate>${toRfc822(item.pubDate)}</pubDate>`);
    lines.push(`      <category>${escapeXml(item.category)}</category>`);
    lines.push('    </item>');
  }

  lines.push('  </channel>');
  lines.push('</rss>');

  return lines.join('\n');
}

/**
 * The feed is generated from static data modules, so it is generated
 * at build time and served from the edge cache.
 */
export const dynamic = 'force-static';

export function GET(): Response {
  return new Response(buildFeed(), {
    headers: {
      // `application/rss+xml` is the registered type for RSS 2.0. The
      // charset keeps the UTF-8 characters (em-dashes, `®`) intact.
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600',
    },
  });
}
