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
import { SITE_URL } from '@/src/lib/site';
import { routeAlternates } from '@/lib/seo/alternates';
import { seoDescription } from '@/lib/seo/metadata';
import { routeOpenGraph } from '@/lib/seo/open-graph';
import {
  buildGraph,
  buildPersonNode,
  buildServicesNode,
  buildSoftwareNode,
  buildWebsiteNode,
} from '@/lib/seo/json-ld';
import { OSS_SPOTLIGHT } from '@/src/data/projects';
import { DEVTO_PROFILE_URL } from '@/src/data/resume';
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

const SITE_DESCRIPTION = seoDescription(
  'Senior Software QA Engineer and ISTQB® Certified QA professional at Brain Station 23. Playwright automation, AI-driven QA, API and performance testing.',
);

export const metadata: Metadata = {
  // The origin every relative metadata URL resolves against.
  //
  // `SITE_URL` has no trailing slash (see src/lib/site.ts), and
  // `new URL('https://host')` yields pathname `/` — so this is the
  // site root, not `/index`.
  metadataBase: new URL(`${SITE_URL}/`),
  // The default canonical for any route that does not declare its own.
  //
  // This MUST be an explicit string ending in `/`, not `new URL(SITE_URL)`.
  // Next.js resolves `alternates.canonical` against the *current route*
  // when the value is a URL object that carries a pathname, and the root
  // route normalises to `/index` — which is what produced the live
  // `<link rel="canonical" href="https://salekin-dev.vercel.app/index">`.
  // That pointed the canonical at a URL the site 308-redirects away from,
  // splitting the homepage's crawl equity against the sitemap entry.
  //
  // Every route that declares its own canonical overrides this, so the
  // value here is only the fallback for pages that do not.
  alternates: routeAlternates('/'),
  title: {
    default: 'Md Salekin Newaz — Senior Software QA Engineer',
    // Every route that sets its own title does so through `seoTitle()`,
    // which already appends the site name and clamps the result to the
    // 60-character window. Applying this template on top of that would
    // append the name twice and blow the limit.
    //
    // The template stays for any route that sets a bare `title` string
    // without going through the helper, so the site name is never
    // missing from a `<title>`.
    template: '%s · Md Salekin Newaz',
  },
  description: SITE_DESCRIPTION,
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
  // The home page's social card, built through the same helper every
  // other route uses — a page-level `openGraph` REPLACES the layout's
  // block wholesale, so the layout's card is only the fallback for
  // routes that do not declare their own.
  // See lib/seo/open-graph.ts.
  ...routeOpenGraph({
    path: '/',
    title: 'Md Salekin Newaz — Senior Software QA Engineer',
    description: SITE_DESCRIPTION,
  }),
  robots: {
    index: true,
    follow: true,
  },
  // Google Search Console ownership verification.
  //
  // After adding the `salekin-dev.vercel.app` property in GSC, GSC
  // issues an HTML-tag token; paste it into the Vercel project as
  // GOOGLE_SITE_VERIFICATION and it is rendered as
  // <meta name="google-site-verification" content="..."> on every page.
  //
  // The tag is only emitted when the variable is set, so local and
  // preview builds never ship a stub pointing nowhere.
  //
  //   vercel env add GOOGLE_SITE_VERIFICATION production
  //
  // This is a public site-ownership token, not a secret — Google
  // fetches it from the live page. It is read through lib/env.ts
  // (zod-validated) rather than from process.env directly, so a typo
  // is caught at boot.
  ...
  (() => {
    // Either variable name works. `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION`
    // is accepted as an alias because some tooling defaults to that
    // spelling; see lib/env.ts for why the prefix carries no meaning
    // here. The unprefixed name wins when both are set.
    const token =
      env.GOOGLE_SITE_VERIFICATION ??
      env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION;
    return token ? { verification: { google: token } } : {};
  })(),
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

  // JSON-LD: the site's unified `@graph` knowledge graph.
  //
  // Every entity the site describes — the person, the website, the
  // open-source package, the service catalog — lives in ONE graph with
  // stable `@id`s, and every page references those `@id`s instead of
  // re-declaring the entities inline.
  //
  // This replaced a layout that emitted a `Person` block and a
  // `WebSite` block here, while the home page emitted a *second*
  // `WebSite` block of its own. Two `WebSite` nodes for one site is a
  // duplicate entity, and it is what a crawler sees when it tries to
  // work out who publishes this site and what they publish.
  //
  // All values come from real identity / settings / education data —
  // no invented profiles. See lib/seo/json-ld.ts for the entity set.
  const siteUrl = SITE_URL;

  // Pick the highest-degree education row for alumniOf. BSc rows
  // (or any row whose degree contains "B" + "Sc" or "Bachelor") are
  // preferred; falls back to the first row if none match.
  const bscLike = education.find((e) => /\b(b\.?sc|bachelor|bs|undergrad)/i.test(e.degree));
  const alumniRow = bscLike ?? education[0];

  const personNode = buildPersonNode({
    name: identity.siteTitle,
    email: identity.contactEmail,
    location: identity.contactLocation,
    github: identity.socialGithub,
    linkedin: identity.socialLinkedin,
    facebook: identity.socialFacebook,
    x: identity.socialX,
    npmUrl: OSS_SPOTLIGHT.npmUrl,
    // The dev.to profile. A real, public profile with published
    // articles — it corroborates the identity the way the npm package
    // page does, and it gives the AI crawlers a second surface where
    // the same person writes under their own name.
    devtoUrl: DEVTO_PROFILE_URL,
    almaMater: alumniRow?.institution ?? null,
  });

  // The site-wide graph. Pages that need to add a page-specific node
  // (a WebPage, an Article, an FAQPage) build their own graph and
  // reference these same `@id`s.
  const siteGraph = buildGraph([
    personNode,
    buildWebsiteNode(),
    buildSoftwareNode(),
    buildServicesNode(),
  ]);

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
        {/* The Google Search Console verification tag is emitted by
            Next's `metadata.verification` (see the metadata export
            above) — it is rendered into the same <head>, so it must
            not also be written by hand here or the page would carry
            two identical tags. */}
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
          dangerouslySetInnerHTML={{ __html: JSON.stringify(siteGraph) }}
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