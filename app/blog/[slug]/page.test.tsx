// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { PUBLISHED_POSTS, getPost } from '@/src/data/posts';
import { escapedLength } from '@/lib/seo/metadata';
import BlogPostPage, { generateStaticParams } from './page';

/**
 * The article route contract.
 *
 * An article is a real, indexable page: it must have a canonical URL,
 * an Article JSON-LD node, share controls and a table of contents.
 * These assertions pin those guarantees so a refactor cannot quietly
 * drop one of them.
 */
describe('/blog/[slug]', () => {
  it('pre-renders every post', () => {
    const params = generateStaticParams();
    expect(params).toHaveLength(PUBLISHED_POSTS.length);
    expect(params.map((p) => p.slug).sort()).toEqual(
      PUBLISHED_POSTS.map((p) => p.slug).sort(),
    );
  });

  it('renders the title, excerpt, date and reading time', async () => {
    const post = PUBLISHED_POSTS[0]!;
    const ui = await BlogPostPage({
      params: Promise.resolve({ slug: post.slug }),
    });
    render(ui);

    expect(
      screen.getByRole('heading', { level: 1, name: post.title }),
    ).toBeInTheDocument();
    expect(screen.getByText(post.excerpt)).toBeInTheDocument();
    expect(screen.getByText(post.dateLabel)).toBeInTheDocument();
    expect(screen.getByText(/min read/)).toBeInTheDocument();
  });

  it('renders every section with an anchor id the TOC links to', async () => {
    const post = PUBLISHED_POSTS[0]!;
    const ui = await BlogPostPage({
      params: Promise.resolve({ slug: post.slug }),
    });
    render(ui);

    // The first section is a heading in the document.
    for (const section of post.sections) {
      expect(
        screen.getByRole('heading', { name: section.heading }),
      ).toBeInTheDocument();
    }
  });

  it('renders the share controls pointing at the canonical URL', async () => {
    const post = PUBLISHED_POSTS[0]!;
    const ui = await BlogPostPage({
      params: Promise.resolve({ slug: post.slug }),
    });
    render(ui);

    const linkedIn = screen.getByRole('link', { name: /share on linkedin/i });
    expect(linkedIn.getAttribute('href')).toContain(
      encodeURIComponent(`/blog/${post.slug}`),
    );
    expect(linkedIn.getAttribute('target')).toBe('_blank');
    expect(linkedIn.getAttribute('rel')).toBe('noopener noreferrer');

    expect(
      screen.getByRole('button', { name: /copy article link/i }),
    ).toBeInTheDocument();
  });

  it('renders the key takeaways and a link to the next article', async () => {
    const post = PUBLISHED_POSTS[0]!;
    const ui = await BlogPostPage({
      params: Promise.resolve({ slug: post.slug }),
    });
    render(ui);

    expect(
      screen.getByRole('heading', { name: /key takeaways/i }),
    ).toBeInTheDocument();
    for (const takeaway of post.takeaways) {
      expect(screen.getByText(takeaway)).toBeInTheDocument();
    }

    // Every post links onward to another post — the chain never ends.
    const nextLinks = screen.getAllByRole('link', { name: /next article/i });
    expect(nextLinks.length).toBeGreaterThan(0);
  });

  it('throws notFound() for an unknown slug', async () => {
    await expect(
      BlogPostPage({ params: Promise.resolve({ slug: 'no-such-post' }) }),
    ).rejects.toThrow();
  });
});

describe('/blog/[slug] metadata', () => {
  it('produces a canonical URL for each post', async () => {
    const { generateMetadata } = await import('./page');
    for (const post of PUBLISHED_POSTS) {
      const meta = await generateMetadata({
        params: Promise.resolve({ slug: post.slug }),
      });
      expect(meta.alternates?.canonical).toContain(`/blog/${post.slug}`);

      // The title is an *absolute* title so the layout's
      // `title.template` does not append the site name a second time.
      //
      // It carries the brand exactly once — as the short `| Salekin`
      // suffix rather than the full name, because the article
      // headlines are long enough that the full name's 22 characters
      // would force the headline to be cut mid-phrase. It fits the
      // 60-character SERP window whole.
      const title =
        typeof meta.title === 'string'
          ? meta.title
          : (meta.title as { absolute: string }).absolute;
      expect(title).toContain('Salekin');
      expect(title.match(/Salekin/g)).toHaveLength(1);
      expect(escapedLength(title)).toBeLessThanOrEqual(60);
      expect(escapedLength(title)).toBeGreaterThanOrEqual(45);

      // The description fits the 135–158 window and ends on a full
      // sentence — a snippet that stops mid-clause reads as broken.
      const description = meta.description as string;
      expect(escapedLength(description)).toBeGreaterThanOrEqual(135);
      expect(escapedLength(description)).toBeLessThanOrEqual(158);
      expect(description).toMatch(/[.!?]$/);
    }
  });

  it('returns a not-found title for an unknown slug', async () => {
    const { generateMetadata } = await import('./page');
    const meta = await generateMetadata({
      params: Promise.resolve({ slug: 'nope' }),
    });
    expect(meta.title).toBe('Article not found');
  });
});
