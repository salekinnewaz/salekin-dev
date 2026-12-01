import type { Metadata } from 'next';
import Link from 'next/link';
import { POSTS, POST_CATEGORIES } from '@/src/data/posts';
import { BlogIndexClient } from '@/components/site/BlogIndexClient';
import { SITE_URL } from '@/src/lib/site';

export const metadata: Metadata = {
  title: 'Blog',
  description:
    'Engineering notes on Playwright architecture, AI-assisted QA, zero-dependency CI reporting and release readiness — written from the work, not the theory.',
  alternates: { canonical: `${SITE_URL}/blog` },
  openGraph: {
    type: 'website',
    title: 'Blog',
    description:
      'Engineering notes on Playwright architecture, AI-assisted QA, zero-dependency CI reporting and release readiness.',
    url: `${SITE_URL}/blog`,
  },
};

/**
 * Blog index — the archive of engineering notes.
 *
 * The header follows the same editorial-brief shape as the projects
 * index: a count, a terminal-style command, and a one-line summary.
 * The article grid itself is a client component so the category filter
 * can narrow the list without a round trip.
 */
export default function BlogIndexPage() {
  const count = POSTS.length;

  return (
    <div className="flex flex-col gap-12 pt-12 pb-20 sm:pt-16">
      <header className="flex flex-col gap-5 reveal">
        <div className="flex items-center gap-3">
          <span className="eyebrow">Engineering notes</span>
          <span className="eyebrow__index">{count.toString().padStart(2, '0')}</span>
        </div>
        <h1 className="heading-display heading-gradient text-5xl sm:text-6xl lg:text-7xl">
          <span className="block font-mono text-accent-2">$</span>{' '}
          <span className="block">ls</span>{' '}
          <span className="block">./blog</span>{' '}
          <span className="block text-muted">--all</span>
        </h1>
        <p className="max-w-2xl text-base text-fg-2 sm:text-lg text-pretty">
          Long-form write-ups on the things that actually broke, and what
          fixed them. Each one is a real pattern from shipped work — the
          code blocks are the code that runs.
        </p>
      </header>

      <BlogIndexClient posts={POSTS} categories={POST_CATEGORIES} />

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
