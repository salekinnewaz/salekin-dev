import { Hero } from '@/components/site/Hero';
import { ServicesSection } from '@/components/site/ServicesSection';
import { WorkSection } from '@/components/site/WorkSection';
import { BlogSection } from '@/components/site/BlogSection';
import { ExperienceSection } from '@/components/site/ExperienceSection';
import { ReviewsSection } from '@/components/site/ReviewsSection';
import { ContactSection } from '@/components/site/ContactSection';
import { getSiteSettings } from '@/lib/queries/site';
import { getPackageStats } from '@/lib/npm/github-stats';
import { SITE_URL, SITE_NAME } from '@/src/lib/site';
import { DEFAULT_PROFILE_IMAGE } from '@/lib/constants';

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

  // WebSite + WebPage JSON-LD for SEO. The Person block is emitted
  // globally in the root layout; here we just link this page into the
  // graph so Google sees the connection (#website → #webpage → #person).
  const websiteJsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${siteUrl}/#website`,
    name: SITE_NAME,
    url: siteUrl,
    description:
      'Md Salekin Newaz — Senior Software QA Engineer. Portfolio, projects, case studies, and QA automation work for real clients.',
  };
  const webPageJsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': `${siteUrl}/#webpage`,
    url: siteUrl,
    name: 'Md Salekin Newaz — Senior Software QA Engineer',
    inLanguage: 'en',
    isPartOf: { '@id': `${siteUrl}/#website` },
    about: { '@id': `${siteUrl}/#person` },
    description:
      'Portfolio of Md Salekin Newaz — Senior Software QA Engineer at Brain Station 23, ISTQB® Certified, specializing in Playwright automation and AI-driven QA.',
  };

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
      <ContactSection initialNow={new Date().toISOString()} />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(webPageJsonLd) }}
      />
    </div>
  );
}
