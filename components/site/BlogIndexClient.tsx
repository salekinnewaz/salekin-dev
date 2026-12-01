'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { SpotlightCard } from './SpotlightCard';
import type { Post, PostCategoryId } from '@/src/data/posts';

/**
 * BlogIndexClient — the filterable article grid on `/blog`.
 *
 * Each card links to the article's own route (`/blog/[slug]`) rather
 * than opening the reader modal, so every article is a real,
 * linkable, shareable page with its own URL and metadata.
 */
export function BlogIndexClient({
  posts,
  categories,
}: {
  posts: readonly Post[];
  categories: readonly { id: PostCategoryId; label: string }[];
}) {
  const [category, setCategory] = useState<PostCategoryId>('all');

  const visible = useMemo(
    () =>
      category === 'all'
        ? posts
        : posts.filter((post) => post.category === category),
    [posts, category],
  );

  return (
    <>
      {/* ─── Category filters ─── */}
      <div
        role="group"
        aria-label="Filter articles by category"
        className="flex flex-wrap items-center gap-1.5 reveal"
      >
        {categories.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setCategory(c.id)}
            aria-pressed={category === c.id}
            data-active={category === c.id || undefined}
            className="filter-pill"
          >
            {c.label}
          </button>
        ))}
        <span className="ml-1 font-mono text-[0.68rem] text-[var(--color-muted)]">
          {visible.length} of {posts.length}
        </span>
      </div>

      {/* ─── Article grid ─── */}
      {visible.length > 0 ? (
        <div
          className="grid grid-cols-1 gap-6 md:grid-cols-2 reveal-stagger"
          data-testid="blog-grid"
        >
          {visible.map((post) => (
            <SpotlightCard
              key={post.slug}
              as="article"
              className="flex h-full flex-col p-5"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="mono-pill w-fit">{post.categoryLabel}</span>
                <span className="font-mono text-[0.66rem] text-[var(--color-muted)]">
                  {post.dateLabel} · {post.readTime} min read
                </span>
              </div>

              <h2 className="mt-3 text-[1.05rem] font-bold leading-snug tracking-tight text-[var(--color-fg)]">
                {/* The title is the link's accessible name, so the whole
                    card can be clicked without nesting interactive
                    elements. */}
                <Link
                  href={`/blog/${post.slug}`}
                  className="transition-colors hover:text-[var(--color-accent)]"
                >
                  {post.title}
                </Link>
              </h2>

              <p className="mt-2 text-[0.85rem] leading-relaxed text-[var(--color-fg-2)]">
                {post.excerpt}
              </p>

              <div className="bento-footer mt-4 flex items-center justify-between gap-2">
                <span className="font-mono text-[0.66rem] text-[var(--color-muted)]">
                  {post.sections.length} sections
                </span>
                <Link
                  href={`/blog/${post.slug}`}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[var(--color-border)] px-3 py-1.5 text-[0.78rem] font-medium text-[var(--color-fg-2)] transition-colors hover:border-[var(--color-accent)] hover:bg-[var(--color-accent-soft)] hover:text-[var(--color-accent)]"
                >
                  Read Article <span aria-hidden="true">→</span>
                </Link>
              </div>
            </SpotlightCard>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-[var(--color-border-strong)] px-6 py-10 text-center">
          <p className="text-[0.9rem] text-[var(--color-fg-2)]">
            No notes in that category yet.
          </p>
          <button
            type="button"
            onClick={() => setCategory('all')}
            className="mt-4 rounded-lg border border-[var(--color-border)] px-3.5 py-1.5 text-[0.8rem] text-[var(--color-fg-2)] transition-colors hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
          >
            Show all articles
          </button>
        </div>
      )}
    </>
  );
}
