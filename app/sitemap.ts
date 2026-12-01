import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/src/lib/site';
import { POSTS } from '@/src/data/posts';
import { listPublishedProjects } from '@/lib/queries/projects';

// Sitemap policy notes:
//
//   - Only real, canonical, HTTP 200 routes are listed. Search engines
//     ignore `#fragment` identifiers in XML sitemaps, and several of the
//     old anchors (`#about`, `#skills`, `#education`) no longer exist as
//     section IDs on the homepage — listing them was pure noise.
//
//   - `/about` is INCLUDED. It's a real standalone page (was previously a
//     server-redirect to /#about). Listed separately so crawlers index
//     it as a distinct URL with its own canonical, OG, and JSON-LD.
//
//   - `/contact` is still a server-redirect to /#contact (see
//     app/contact/page.tsx). It is deliberately NOT listed: a redirect
//     target in a sitemap wastes crawl budget.
//
//   - `/projects/[slug]` comes from the published projects table, so the
//     sitemap stays in sync with the admin panel automatically.
//
//   - `/blog` and `/blog/[slug]` come from the static post list in
//     `src/data/posts.ts`. The posts are a typed constant rather than
//     a database table, so the sitemap reads them directly.
//
//   - `/admin/*` is omitted because robots.txt disallows it (see
//     app/robots.ts). The same rule applies for any future auth-gated
//     route.

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = SITE_URL;
  const now = new Date();

  const projects = await listPublishedProjects();

  return [
    {
      url: `${base}/`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 1,
    },
    {
      url: `${base}/projects`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    // Standalone /about — built deliberately for the "Md Salekin Newaz" name
    // query. Highest priority of the secondary routes because it's the
    // strongest indexable landing surface for the personal name aside from /.
    {
      url: `${base}/about`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.9,
    },
    ...projects.map((p) => ({
      url: `${base}/projects/${p.slug}`,
      lastModified: p.publishedAt ?? now,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    })),
    {
      url: `${base}/blog`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.7,
    },
    ...POSTS.map((p) => ({
      url: `${base}/blog/${p.slug}`,
      lastModified: new Date(p.date),
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    })),
  ];
}
