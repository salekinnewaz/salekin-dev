import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import { Navbar } from '@/components/site/Navbar';
import { Footer } from '@/components/site/Footer';
import { BackgroundLayers } from '@/components/site/BackgroundLayers';
import { RevealObserver } from '@/components/site/RevealObserver';
import { HashScrollController } from '@/components/site/HashScrollController';
import { ThemeProvider } from '@/components/site/ThemeProvider';
import { ToastProvider } from '@/components/site/ToastProvider';
import { buildThemeInitScript } from '@/lib/site/theme-init-script';
import { SITE_URL, SITE_NAME } from '@/src/lib/site';
import { getSiteSettings } from '@/lib/queries/site';
import { listEducationOrdered } from '@/lib/queries/education';
import { getQaGateStatus } from '@/lib/github/workflow-status';
import { env } from '@/lib/env';
import './globals.css';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#fafaf7' },
    { media: '(prefers-color-scheme: dark)', color: '#07070a' },
  ],
  colorScheme: 'light dark',
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  alternates: {
    canonical: new URL(SITE_URL),
  },
  title: {
    default: 'Md Salekin Newaz — Senior Software QA Engineer',
    template: '%s · Md Salekin Newaz',
  },
  description:
    'Senior Software QA Engineer and ISTQB® Certified QA professional at Brain Station 23. Playwright automation, AI-driven QA, API and performance testing.',
  applicationName: 'Md Salekin Newaz',
  authors: [{ name: 'Md Salekin Newaz' }],
  // Next does not auto-link a manually created manifest (only the
  // `app/manifest.ts` file convention does that when it exists — this
  // link makes the relationship explicit and survives either path).
  manifest: '/manifest.webmanifest',
  keywords: [
    'Md Salekin Newaz',
    'Salekin Newaz',
    'Senior Software QA Engineer',
    'Playwright',
    'AI-driven QA',
    'ISTQB',
    'Brain Station 23',
    'test automation',
    'API testing',
    'performance testing',
    'CI/CD',
    'portfolio',
  ],
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: '/',
    siteName: 'Md Salekin Newaz',
    title: 'Md Salekin Newaz — Senior Software QA Engineer',
    description:
      'Senior Software QA Engineer and ISTQB® Certified professional at Brain Station 23. Playwright automation, AI-driven QA, API and performance testing.',
    images: [
      {
        url: '/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'Md Salekin Newaz — Senior Software QA Engineer',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Md Salekin Newaz — Senior Software QA Engineer',
    description:
      'Senior Software QA Engineer and ISTQB® Certified professional at Brain Station 23. Playwright automation, AI-driven QA, API and performance testing.',
    images: ['/opengraph-image'],
  },
  robots: {
    index: true,
    follow: true,
  },
};

type RootLayoutProps = {
  children: ReactNode;
};

export default async function RootLayout({ children }: RootLayoutProps) {
  const [{ theme, identity }, education, qaGate] = await Promise.all([
    getSiteSettings(),
    listEducationOrdered(),
    // The quality-gate badge. Cached for an hour by the fetch itself,
    // and it degrades to an "unknown" state rather than failing the
    // render — the footer must never be the reason a page breaks.
    getQaGateStatus(),
  ]);

  // Convert hex (#rrggbb) to "rgba(r, g, b, 0.12)" for the soft tint
  const accentRgb = hexToRgb(theme.accentColor);
  const accentRgb2 = hexToRgb(theme.accentColor2);
  const accentSoft = accentRgb
    ? `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.14)`
    : undefined;

  // Theme-init runs synchronously in <head> to set data-theme before paint,
  // preventing FOUC. Reads localStorage first; falls back to defaultTheme
  // or the OS preference (when defaultTheme is "system").
  // Also adds .js to <html> (so .reveal/.reveal-stagger hide rules activate)
  // and pre-marks any reveal targets already in the viewport so the SSR'd
  // first paint is never blank, even before RevealObserver mounts.
  const themeInitScript = buildThemeInitScript(theme.defaultTheme);

  // Runtime override — only emit valid hex inputs
  const runtimeCss =
    accentRgb && accentRgb2
      ? `:root{--runtime-accent:${theme.accentColor};--runtime-accent-2:${theme.accentColor2};--runtime-accent-soft:${accentSoft};}`
      : accentRgb
        ? `:root{--runtime-accent:${theme.accentColor};--runtime-accent-soft:${accentSoft};}`
        : '';

  // JSON-LD: Person schema for SEO. Uses schema.org knowledge-graph
  // fields Google surfaces in knowledge panels: knowsAbout, worksFor,
  // alumniOf, jobLocation, sameAs. All values come from real
  // identity / settings / education data — no invented profiles.
  const siteUrl = SITE_URL;
  const sameAs = [
    identity.socialGithub,
    identity.socialLinkedin,
    identity.socialFacebook,
    identity.socialX,
  ].filter((x): x is string => Boolean(x));

  // Pick the highest-degree education row for alumniOf. BSc rows
  // (or any row whose degree contains "B" + "Sc" or "Bachelor") are
  // preferred; falls back to the first row if none match.
  const bscLike = education.find((e) => /\b(b\.?sc|bachelor|bs|undergrad)/i.test(e.degree));
  const alumniRow = bscLike ?? education[0];

  const personJsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    '@id': `${siteUrl}/#person`,
    name: identity.siteTitle,
    givenName: 'Md Salekin',
    familyName: 'Newaz',
    jobTitle: 'Senior Software QA Engineer',
    description:
      'ISTQB® Certified Senior Software QA Engineer at Brain Station 23, specializing in Playwright automation, AI-driven QA, and CI/CD integration.',
    email: identity.contactEmail ?? undefined,
    address: identity.contactLocation ?? undefined,
    url: siteUrl,
    image: `${siteUrl}/opengraph-image`,
    sameAs,
    worksFor: {
      '@type': 'Organization',
      name: 'Brain Station 23',
    },
    knowsAbout: [
      'Test Automation',
      'Playwright',
      'AI-driven QA',
      'Software Testing',
      'API Testing',
      'Performance Testing',
      'CI/CD',
      'ISTQB Foundation Level',
    ],
    ...(identity.contactLocation
      ? {
          jobLocation: {
            '@type': 'Place',
            name: identity.contactLocation,
          },
        }
      : {}),
    ...(alumniRow
      ? {
          alumniOf: {
            '@type': 'EducationalOrganization',
            name: alumniRow.institution,
          },
        }
      : {}),
  };

  // WebSite JSON-LD — declared globally so every page links into the
  // same entity id (`#website`). The per-page WebPage blocks in
  // `app/page.tsx` and project pages set `isPartOf: { '@id': '#website' }`,
  // so the whole site is one connected knowledge graph.
  const websiteJsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${siteUrl}/#website`,
    name: SITE_NAME,
    url: siteUrl,
    description:
      'Md Salekin Newaz — Senior Software QA Engineer. Portfolio, projects, case studies, and QA automation work for real clients.',
    inLanguage: 'en',
    publisher: { '@id': `${siteUrl}/#person` },
  };

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        {/*
          The fonts are linked from the App Router's own `<head>`, which is
          where the framework expects them. The `no-page-custom-font` rule
          assumes the Pages Router, where fonts belong in
          `pages/_document.js` — it does not apply here.
        */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700;800&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap"
        />
        {/* SEO: identity-verification links. `rel="author"` points at the
            canonical about anchor on this site; `rel="me"` is the
            Google-recognized signal that this site is the same person
            as the linked external profile (used for E-E-A-T). */}
        <link rel="author" href={`${siteUrl}/#about`} />
        {/* Google Search Console ownership verification. The user pastes
            the value GSC gives them in `vercel env add
            GOOGLE_SITE_VERIFICATION production`; we render it as a meta
            tag. Only emitted when the env var is set so local/dev builds
            don't ship a stub tag pointing nowhere. */}
        {env.GOOGLE_SITE_VERIFICATION ? (
          <meta
            name="google-site-verification"
            content={env.GOOGLE_SITE_VERIFICATION}
          />
        ) : null}
        {/* Bing Webmaster Tools ownership verification. The value comes from
            the Bing Webmaster Tools "Copy" button in the site's "Verify
            Ownership" step. Kept as a literal (not an env var) because the
            key is a public site-ownership token, not a secret — and Bing
            requires it to be present on every page of the domain. */}
        <meta name="msvalidate.01" content="76D9D3629655F7BA6E9CBCAAA65CDE73" />
        {identity.socialGithub ? (
          <link rel="me" href={identity.socialGithub} />
        ) : null}
        {identity.socialLinkedin ? (
          <link rel="me" href={identity.socialLinkedin} />
        ) : null}
        {runtimeCss ? (
          <style dangerouslySetInnerHTML={{ __html: runtimeCss }} />
        ) : null}
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="flex min-h-screen flex-col bg-bg text-fg antialiased">
        <ThemeProvider>
        <ToastProvider>
        <a href="#main" className="skip-link">
          skip to content
        </a>
        <BackgroundLayers />
        <Navbar />
        <RevealObserver />
        <HashScrollController />
        <main
          id="main"
          className="relative mx-auto w-full max-w-[1480px] flex-1 px-5 pb-16 sm:px-6"
        >
          {children}
        </main>
        <Footer qaGate={qaGate} />
        </ToastProvider>
        </ThemeProvider>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
        />
        {/*
          Vercel Web Analytics + Speed Insights.

          Both components render `null` and inject a first-party
          `<script>` at `/ _vercel/insights/script.js` and
          `/_vercel/speed-insights/script.js`. Because those paths are
          same-origin, the CSP in next.config.ts already permits them
          under `script-src 'self'` — no `unsafe-inline` or extra host
          is needed. The beacons they POST to
          `/_vercel/insights/event` and `/_vercel/speed-insights/vitals`
          are covered by `connect-src 'self'` for the same reason.
        */}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const m = hex.match(/^#([0-9a-f]{6})$/i);
  if (!m || !m[1]) return null;
  const v = m[1];
  return {
    r: parseInt(v.slice(0, 2), 16),
    g: parseInt(v.slice(2, 4), 16),
    b: parseInt(v.slice(4, 6), 16),
  };
}