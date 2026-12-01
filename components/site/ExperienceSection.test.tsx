// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { CREDENTIALS, yearsOfExperience } from '@/src/data/experience';
import { FEATURED_REVIEWS } from '@/src/data/reviews';

/**
 * The credibility contract.
 *
 * Two things are asserted here, because both are credibility claims a
 * reader will check:
 *
 *   1. A credential renders a "Verify" link only when a real URL was
 *      supplied. A link that 404s is worse than no link.
 *   2. An endorsement shows its year. "August 4" alone cannot be
 *      audited; "August 4, 2025" can.
 */

// The credential list is mocked so the "has a URL" branch can be
// exercised. The real data ships without verification URLs — every
// credential is still awaiting its real link (see the TODO in
// src/data/experience.ts) — but the rendering path must work the
// moment a URL is dropped in.
vi.mock('@/src/data/experience', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/src/data/experience')>();
  return {
    ...actual,
    CREDENTIALS: actual.CREDENTIALS.map((c, i) =>
      i === 0 ? { ...c, verifyUrl: 'https://example.com/verify' } : c,
    ),
  };
});

const { ExperienceSection } = await import('./ExperienceSection');
const { ReviewsSection } = await import('./ReviewsSection');

describe('ExperienceSection — credentials', () => {
  it('renders every credential label', () => {
    render(<ExperienceSection />);
    for (const c of CREDENTIALS) {
      expect(screen.getByText(c.label)).toBeInTheDocument();
    }
  });

  it('renders a Verify link only for credentials that have a verification URL', () => {
    render(<ExperienceSection />);
    const withUrl = CREDENTIALS.filter((c) => c.verifyUrl);
    const withoutUrl = CREDENTIALS.filter((c) => !c.verifyUrl);

    const links = screen.getAllByRole('link', { name: /verify/i });
    expect(links).toHaveLength(withUrl.length);

    for (const link of links) {
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
      expect(link.getAttribute('href')).toMatch(/^https?:\/\//);
    }

    // A credential without a URL must not render a link at all.
    for (const c of withoutUrl) {
      const label = screen.getByText(c.label);
      const item = label.closest('li');
      expect(item?.querySelector('a[href]')).toBeNull();
    }
  });
});

describe('ExperienceSection — years of experience', () => {
  it('states the years in the intro, derived from the career start', () => {
    render(<ExperienceSection />);
    expect(
      screen.getByText(
        new RegExp(`${yearsOfExperience()} years across \\d+ roles`),
      ),
    ).toBeInTheDocument();
  });
});

describe('ReviewsSection — endorsement dates', () => {
  it('shows the full date including the year on every endorsement', () => {
    render(<ReviewsSection />);
    for (const review of FEATURED_REVIEWS) {
      expect(screen.getByText(review.date)).toBeInTheDocument();
    }
  });

  it('never renders a month-and-day date with no year', () => {
    render(<ReviewsSection />);
    for (const review of FEATURED_REVIEWS) {
      // The stripped form — "August 4" — must not appear on its own.
      const stripped = review.date.replace(/, \d{4}$/, '');
      expect(screen.queryByText(stripped)).toBeNull();
    }
  });
});
