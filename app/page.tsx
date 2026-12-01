import type { Metadata } from 'next';
import { Hero } from '@/components/site/Hero';
import { ServicesSection } from '@/components/site/ServicesSection';
import { WorkSection } from '@/components/site/WorkSection';
import { BlogSection } from '@/components/site/BlogSection';
import { ExperienceSection } from '@/components/site/ExperienceSection';
import { ReviewsSection } from '@/components/site/ReviewsSection';
import { FaqSection } from '@/components/site/FaqSection';
import { ContactSection } from '@/components/site/ContactSection';
import { getSiteSettings } from '@/lib/queries/site';
import { getPackageStats } from '@/lib/npm/github-stats';
import { SITE_URL } from '@/src/lib/site';
import { DEFAULT_PROFILE_IMAGE } from '@/lib/constants';
import {
  buildGraph,
  buildProfilePageNode,
  buildFaqPageNode,
} from '@/lib/seo/json-ld';
import { FAQ } from '@/src/data/faq';
import { routeAlternates } from '@/lib/seo/alternates';

// The home page is served from the Vercel Edge cache and revalidated
// hourly, rather than being rendered on every request.
//
// The portrait is admin-managed, so the `?v=` cache-busting token must
// not be frozen at build time. ISR handles this correctly: the token is
// cached with the page, and `revalidatePath('/')` in the upload action
// refreshes the route cache the moment an admin replaces the image.
// No redeploy is needed.
//
// Deliberately NOT using `unstable_cache` around the settings query:
// a Data Cache entry would outlive `revalidatePath('/')` and freeze the
// portrait version — exactly the bug the old `force-dynamic` existed
// to prevent. Route-level ISR only.
export const revalidate = 3600;

// SEO: the home page intentionally does NOT set its own `title` so the
// root layout's strong default ("Md Salekin Newaz — Senior Software QA
// Engineer") renders. Adding `title: 'Home'` here would override the
// template to "Home · Md Salekin Newaz" — a generic string that wastes
// the most important on-page keyword slot for the user's name query.
//
// It DOES set its own canonical, explicitly. Next.js resolves a
// canonical inherited from the root layout against the current route,
// and the root route normalises to `/index` — so the homepage was
// advertising `https://salekin-dev.vercel.app/index` while the
// sitemap, the `og:url` and the JSON-LD `url` all advertised
// `https://salekin-dev.vercel.app/`. Two different canonical URLs for
// one page is exactly the duplicate-content split search engines
// penalise, and it pointed the canonical at a path that 308-redirects
// away from the home page.
export const metadata: Metadata = {
  alternates: routeAlternates('/'),
};

export default async function HomePage() {
  const siteUrl = SITE_URL;

  // The portrait is admin-managed and persisted in the database. Read
  // it here so the Hero renders the active image on the server — no
  // flash of the default portrait, no hardcoded reference in the
  // component, and no redeploy required after an upload.
  const site = await getSiteSettings();

  // Live package statistics for the open-source spotlight. Both
  // fetches are cached for a day by Next's fetch cache and degrade to
  // a fallback rather than failing the render.
  const stats = await getPackageStats();

  // The home page's own JSON-LD nodes.
  //
  // The root layout already emits the site-wide graph (person, website,
  // software, services). This page adds the two nodes that only make
  // sense here — the `ProfilePage` (the home page *is* a profile of a
  // person) and the `FAQPage` (the visible FAQ section below).
  //
  // The duplicate `WebSite` block that used to live here is gone: the
  // layout's `#website` node is the single one, and this page refers to
  // it by `@id` instead of re-declaring it.
  const homeGraph = buildGraph([
    buildProfilePageNode(),
    buildFaqPageNode(FAQ),
  ]);

  return (
    <div className="flex flex-col">
      <Hero
        availableForWork={site.availability.availableForWork}
        npmDownloads={stats.downloads}
        profileImage={{
          position: site.profileImage.position,
          version: site.profileImage.version,
          mode: site.profileImage.mode,
        }}
      />
      <ServicesSection />
      <WorkSection
        npmDownloads={stats.downloads}
        githubStars={stats.stars}
      />
      <BlogSection />
      <ExperienceSection />
      <ReviewsSection />
      <FaqSection />
      <ContactSection initialNow={new Date().toISOString()} />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(homeGraph) }}
      />
    </div>
  );
}
