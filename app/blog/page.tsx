import type { Metadata } from 'next';
import Link from 'next/link';
import { PUBLISHED_POSTS, POST_CATEGORIES } from '@/src/data/posts';
import { BlogIndexClient } from '@/components/site/BlogIndexClient';
import { SITE_URL } from '@/src/lib/site';
import { routeAlternates } from '@/lib/seo/alternates';
import { longFormTitle, strictDescription } from '@/lib/seo/metadata';
import { routeOpenGraph } from '@/lib/seo/open-graph';

const BLOG_TITLE = 'QA Engineering Notes & Playwright Guides';

const BLOG_DESCRIPTION = strictDescription(
  'Engineering notes on Playwright architecture, AI-driven QA, zero-dependency CI reporting and release readiness — written from the work itself.',
);

export const metadata: Metadata = {
  // The long-form title builder, not `seoMetadataTitle()`: this page's
  // headline is written to fit with the short `| Salekin` suffix, and
  // the builder refuses rather than chopping the headline off.
  title: longFormTitle(BLOG_TITLE),
  description: BLOG_DESCRIPTION,
  alternates: routeAlternates('/blog'),
  // Built through the shared helper so the route cannot lose the
  // social card image — see lib/seo/open-graph.ts for why a page-level
  // `openGraph` replaces the layout's block wholesale.
  ...routeOpenGraph({
    path: '/blog',
    title: BLOG_TITLE,
    description: BLOG_DESCRIPTION,
  }),
};

/**
 * Blog index — the archive of engineering notes.
 *
 * The header follows the same editorial-brief shape as the projects
 * index: a count, a terminal-style command, and a one-line summary.
 * The article grid itself is a client component so the category filter
 * can narrow the list without a round trip.
 */
// The index lists the static post set, which only changes on deploy.
// It is revalidated hourly like every other static page so the whole
// site expires on the same schedule — see lib/site/revalidate.ts.
export const revalidate = 3600;

export default function BlogIndexPage() {
  const count = PUBLISHED_POSTS.length;

  return (
    <div className="flex flex-col gap-12 pt-12 pb-20 sm:pt-16">
      <header className="flex flex-col gap-5 reveal">
        <div className="flex items-center gap-3">
          <span className="eyebrow">Engineering notes</span>
          <span className="eyebrow__index">{count.toString().padStart(2, '0')}</span>
        </div>
        {/*
          Decorative terminal command — see the note on the projects
          index for why this is not the H1. The real heading below
          carries the topic.
        */}
        <p
          aria-hidden="true"
          className="heading-display heading-gradient text-5xl sm:text-6xl lg:text-7xl"
        >
          <span className="block font-mono text-accent-2">$</span>{' '}
          <span className="block">ls</span>{' '}
          <span className="block">./blog</span>{' '}
          <span className="block text-muted">--all</span>
        </p>
        <h1 className="heading-display heading-gradient text-4xl sm:text-5xl lg:text-6xl">
          QA engineering notes and Playwright deep dives
        </h1>
        <p className="max-w-2xl text-base text-fg-2 sm:text-lg text-pretty">
          Long-form write-ups on the things that actually broke, and what
          fixed them. Each one is a real pattern from shipped work — the
          code blocks are the code that runs.
        </p>
      </header>

      <BlogIndexClient posts={PUBLISHED_POSTS} categories={POST_CATEGORIES} />

      <nav
        aria-label="Back to home"
        className="mt-4 flex items-center gap-3 font-mono text-xs uppercase tracking-widest text-muted"
      >
        <Link href="/" className="hover:text-accent">
          <span aria-hidden="true">← </span>cd ..
        </Link>
        <span aria-hidden="true">/</span>
        <span>engineering notes</span>
      </nav>
    </div>
  );
}
