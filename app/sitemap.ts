import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/src/lib/site';
import { PUBLISHED_POSTS } from '@/src/data/posts';
import { listPublishedProjectsForSitemap } from '@/lib/queries/projects';
import { getContentDates } from '@/lib/queries/content-dates';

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
//
// LASTMOD accuracy
//
//   The obvious implementation — `lastModified: new Date()` — stamps the
//   moment the sitemap was generated. That tells a crawler every page
//   changed on every deploy, which reads as "this page is volatile,
//   re-fetch it constantly". On a site whose copy changes a few times a
//   year that is a lie, and it burns crawl budget.
//
//   So each URL gets the date of the data it is actually built from:
//
//     /                    → settings + experience + projects
//     /about               → settings + experience
//     /resume              → settings + experience
//     /projects            → the project rows
//     /projects/[slug]     → that project's own `updatedAt`
//     /blog                → the post dates
//     /blog/[slug]         → that post's own `date`
//
//   The per-project `updatedAt` and the per-post `date` are the SAME
//   values the pages publish as JSON-LD `dateModified`, so the sitemap
//   and the structured data never disagree.

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = SITE_URL;

  const [projects, dates] = await Promise.all([
    listPublishedProjectsForSitemap(),
    getContentDates(),
  ]);

  // The newest of the dates that feed a page. `null` means the table
  // is empty — the page then falls back to the build date below.
  const latest = (values: (Date | null)[]): Date | null => {
    const valid = values.filter(
      (d): d is Date => d instanceof Date && !Number.isNaN(d.getTime()),
    );
    if (valid.length === 0) return null;
    return valid.reduce((max, d) => (d.getTime() > max.getTime() ? d : max));
  };

  // The build time. Used only where a page's content has no timestamp
  // of its own — the fallback for an empty database, not the default.
  const builtAt = new Date();

  // The homepage renders the hero, about, experience, skills, education,
  // featured projects and the contact block, so every one of those
  // sources counts as a change to it.
  const homeModified =
    latest([dates.settings, dates.experience, dates.projects]) ?? builtAt;

  // /about and /resume both render the identity and the career history.
  // Neither renders the project list.
  const aboutModified =
    latest([dates.settings, dates.experience]) ?? builtAt;

  const projectsModified = dates.projects ?? builtAt;
  const blogModified = dates.posts ?? builtAt;

  return [
    {
      // The home URL is the bare origin — no trailing slash. This is
      // the exact string the canonical tag carries and the exact URL
      // the site serves. A trailing slash here would make the sitemap
      // disagree with the canonical on the same page.
      url: base,
      lastModified: homeModified,
      changeFrequency: 'monthly',
      priority: 1,
    },
    {
      url: `${base}/projects`,
      lastModified: projectsModified,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    // Standalone /about — built deliberately for the "Md Salekin Newaz" name
    // query. Highest priority of the secondary routes because it's the
    // strongest indexable landing surface for the personal name aside from /.
    {
      url: `${base}/about`,
      lastModified: aboutModified,
      changeFrequency: 'monthly',
      priority: 0.9,
    },
    // Standalone /resume — an indexable, ATS-readable resume. It is a
    // distinct URL with its own canonical, and it is the surface a
    // recruiter or an applicant-tracking system lands on, so it is
    // listed rather than left to be found.
    {
      url: `${base}/resume`,
      lastModified: aboutModified,
      changeFrequency: 'monthly',
      priority: 0.9,
    },
    ...projects.map((p) => ({
      url: `${base}/projects/${p.slug}`,
      // The project's own modification date — the same value its page
      // publishes as JSON-LD `dateModified`.
      lastModified: p.updatedAt ?? p.publishedAt ?? projectsModified,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    })),
    {
      url: `${base}/blog`,
      lastModified: blogModified,
      changeFrequency: 'weekly',
      priority: 0.7,
    },
    ...PUBLISHED_POSTS.map((p) => ({
      url: `${base}/blog/${p.slug}`,
      // The post's publication date — the same value its page publishes
      // as JSON-LD `datePublished` and `dateModified`.
      lastModified: new Date(p.date),
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    })),
  ];
}
