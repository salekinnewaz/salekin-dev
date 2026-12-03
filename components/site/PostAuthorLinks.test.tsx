// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { PUBLISHED_POSTS } from '@/src/data/posts';
import { PostAuthorLinks } from './PostAuthorLinks';

/**
 * The author block carries the reciprocal link to each post's dev.to
 * cross-post. It is the only place on the portfolio that points back
 * out to the syndicated copy, so the link has to actually render — a
 * link that is present in the data but absent from the DOM is the same
 * as no link at all.
 */

const CROSS_POSTED = PUBLISHED_POSTS.filter((p) =>
  (p.authorLinks ?? []).some((l) => l.href.startsWith('https://dev.to/')),
);

describe('PostAuthorLinks', () => {
  it('renders an author block for every cross-posted post', () => {
    expect(CROSS_POSTED.length).toBeGreaterThan(0);
    for (const post of CROSS_POSTED) {
      const { unmount } = render(<PostAuthorLinks post={post} />);
      expect(
        screen.getByRole('complementary', { name: 'About the author' }),
      ).toBeInTheDocument();
      unmount();
    }
  });

  it('renders the dev.to cross-post as an outbound link', () => {
    for (const post of CROSS_POSTED) {
      const devto = (post.authorLinks ?? []).find((l) =>
        l.href.startsWith('https://dev.to/'),
      );
      if (!devto) continue;
      const { unmount } = render(<PostAuthorLinks post={post} />);
      const link = screen.getByRole('link', { name: /dev\.to/ });
      expect(link).toHaveAttribute('href', devto.href);
      unmount();
    }
  });

  it('opens external links safely in a new tab', () => {
    render(<PostAuthorLinks post={CROSS_POSTED[0]!} />);
    for (const link of screen.getAllByRole('link')) {
      expect(link).toHaveAttribute('target', '_blank');
      expect(link.getAttribute('rel')).toContain('noopener');
      expect(link.getAttribute('rel')).toContain('noreferrer');
    }
  });

  it('renders nothing for a post with no external links', () => {
    const { container } = render(
      <PostAuthorLinks post={{ author: 'Md Salekin Newaz' }} />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});
