import type { Metadata } from 'next';
import { SITE_URL } from '@/src/lib/site';

/**
 * The OpenGraph and Twitter card builder for a route.
 *
 * Next.js does NOT merge `metadata.openGraph` across the layout and a
 * page — a page that declares `openGraph` *replaces* the layout's
 * object wholesale, field by field. So the root layout's
 * `openGraph.images` — the 1200×630 card that renders when the page
 * is shared on LinkedIn, Slack or X — was silently dropped by every
 * route that set its own OpenGraph title and description.
 *
 * The result was the worst kind of bug: the homepage shared correctly,
 * so the site looked fine, while `/blog`, `/projects`, `/blog/[slug]`,
 * `/projects/[slug]` and `/resume` shared as a bare link with no
 * preview image at all.
 *
 * (This is the same trap as `metadata.alternates` — see
 * `lib/seo/alternates.ts`, which exists for the RSS feed. Two
 * separate metadata fields with the same replace-not-merge rule.)
 *
 * Building the whole block in one helper makes the omission
 * impossible to repeat: a route asks for its title, description and
 * URL, and gets its social card with them.
 */

/**
 * The social card image.
 *
 * One image for the whole site — the generated OpenGraph card in
 * `app/opengraph-image.tsx`. It carries the name and the role, which
 * is what a recruiter scanning a shared link actually needs.
 */
export const OG_IMAGE = {
  url: '/opengraph-image',
  width: 1200,
  height: 630,
  alt: 'Md Salekin Newaz — Senior Software QA Engineer',
} as const;

/**
 * The `openGraph` and `twitter` blocks for a route.
 *
 * @param path   The site-relative path of the route, e.g. `/about`.
 *               The root route is `/`.
 * @param title  The OpenGraph headline. Social cards are not length-
 *               limited the way a search-result title is, so this is
 *               the full, unabbreviated phrasing.
 * @param description The social card's description.
 * @param type   The OpenGraph object type. Defaults to `website`;
 *               `article` for a dated post, `profile` for a page
 *               describing a person.
 */
export function routeOpenGraph(options: {
  path: string;
  title: string;
  description: string;
  type?: 'website' | 'article' | 'profile';
  /** Article publication date, for `type: 'article'`. */
  publishedTime?: string;
  /** Article authors, for `type: 'article'`. */
  authors?: string[];
  /**
   * A page-specific image that overrides the site card — a project's
   * own screenshot, for example. Falls back to the site card when the
   * route has no image of its own.
   */
  image?: string;
}): Pick<NonNullable<Metadata>, 'openGraph' | 'twitter'> {
  const {
    path,
    title,
    description,
    type = 'website',
    publishedTime,
    authors,
    image,
  } = options;
  // The root URL is `${SITE_URL}` with no trailing slash — the same
  // string the canonical tag carries and the same one the sitemap
  // lists. Next normalises a trailing slash away against
  // `metadataBase`, so writing it here keeps source and output
  // identical. See lib/seo/alternates.ts for the same reasoning.
  const url = path === '/' ? SITE_URL : `${SITE_URL}${path}`;

  const images = image
    ? [{ url: image, alt: title }]
    : [
        {
          url: OG_IMAGE.url,
          width: OG_IMAGE.width,
          height: OG_IMAGE.height,
          alt: OG_IMAGE.alt,
        },
      ];

  return {
    openGraph: {
      type,
      locale: 'en_US',
      siteName: 'Md Salekin Newaz',
      url,
      title,
      description,
      images,
      ...(publishedTime ? { publishedTime } : {}),
      ...(authors ? { authors } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [image ?? OG_IMAGE.url],
    },
  };
}
