/**
 * The canonical and alternate-link builder for a route.
 *
 * Next.js does NOT merge `metadata.alternates` across the layout and
 * a page — a page that declares `alternates` *replaces* the layout's
 * object wholesale. So a route that sets its own canonical silently
 * drops the layout's `alternates.types`, and with it the RSS
 * `<link rel="alternate">` declaration.
 *
 * That is exactly what happened here: the root layout declared the
 * RSS feed under `alternates.types`, and every page that declared its
 * own canonical — the home page, /about, /projects, the case studies,
 * the articles — rendered without it.
 *
 * Building both parts in one helper makes the omission impossible to
 * repeat: a route asks for its canonical, and gets its canonical *and*
 * the feed declaration.
 */

import type { Metadata } from 'next';
import { SITE_URL } from '@/src/lib/site';

/** The RSS feed, declared once so the title cannot drift. */
export const RSS_FEED = {
  type: 'application/rss+xml',
  url: `${SITE_URL}/rss.xml`,
  title: 'Md Salekin Newaz — QA & Playwright Notes',
} as const;

/**
 * The `alternates` block for a route.
 *
 * @param path The site-relative path of the route, e.g. `/about`.
 *              The root route is `/`.
 */
export function routeAlternates(path: string): NonNullable<
  Metadata['alternates']
> {
  // The root canonical is `${SITE_URL}` with NO trailing slash.
  //
  // Next.js resolves a metadata URL against `metadataBase`, and
  // `metadataBase` is `new URL('https://salekin-dev.vercel.app/')` —
  // whose pathname is `/`. Next normalises the resolved URL back to the
  // origin, so a canonical written as `${SITE_URL}/` is emitted as
  // `${SITE_URL}` anyway. Writing it without the slash here means the
  // value in the source and the value in the HTML are the same string,
  // and — more importantly — it matches the sitemap, which is not
  // normalised by Next and would otherwise disagree with the tag.
  const canonical = path === '/' ? SITE_URL : `${SITE_URL}${path}`;
  return {
    canonical,
    types: {
      [RSS_FEED.type]: [{ url: RSS_FEED.url, title: RSS_FEED.title }],
    },
  };
}
