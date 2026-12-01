// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Hero } from './Hero';
import {
  HERO_CAPABILITY_CARDS,
  HERO_CORE_STACK,
} from '@/src/data/hero';
import { yearsOfExperienceLabel } from '@/src/data/experience';
import { FALLBACK_NPM_DOWNLOADS } from '@/lib/npm/github-stats';

/**
 * The Hero's structural contract.
 *
 * These assertions cover the elements the hero is *required* to
 * carry — the availability badge, the capability tags, the three CTAs,
 * the four capability cards, the pipeline and the Core Stack — rather
 * than their exact pixel geometry, which the Playwright QA scripts in
 * `scripts/qa-hero*.mjs` measure in a real browser.
 */

describe('Hero', () => {
  it('shows exactly two CTAs', () => {
    render(<Hero />);
    expect(screen.getByRole('link', { name: /View Case Studies/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Resume Preview/i })).toBeTruthy();
    // The third CTA duplicated the Services section further down the
    // page, so it was cut.
    expect(screen.queryByRole('link', { name: /Hire Me/i })).toBeNull();
  });

  it('hides the availability badge by default', () => {
    render(<Hero />);
    expect(screen.queryByText('Available for Work')).toBeNull();
  });

  it('shows the availability badge when the setting is on', () => {
    render(<Hero availableForWork />);
    expect(screen.getByText('Available for Work')).toBeTruthy();
  });

  it('keeps the ISTQB certification badge either way', () => {
    const { container, rerender } = render(<Hero />);
    const badge = () =>
      container.querySelector('.hero-badge-row')?.textContent ?? '';
    expect(badge()).toMatch(/ISTQB® Certified/);
    rerender(<Hero availableForWork />);
    expect(badge()).toMatch(/ISTQB® Certified/);
  });

  it('renders no capability tag row', () => {
    // The row of four small badges duplicated the capability cards
    // sitting right next to them, so it was removed.
    const { container } = render(<Hero />);
    expect(container.querySelectorAll('.hero-cap-tag')).toHaveLength(0);
  });

  it('renders all four capability cards, QA leadership first', () => {
    const { container } = render(<Hero />);
    expect(container.querySelectorAll('.hero-cap-card')).toHaveLength(4);
    const titles = [...container.querySelectorAll('.hero-cap-title')].map(
      (t) => t.textContent?.trim(),
    );
    expect(titles).toEqual(HERO_CAPABILITY_CARDS.map((c) => c.title));
    // Test automation leads — it is the core offer.
    expect(titles[0]).toBe('Test Automation');
  });

  it('renders all eight Core Stack badges in the required order', () => {
    const { container } = render(<Hero />);
    const labels = [...container.querySelectorAll('.hero-stack-badge')].map(
      (b) => b.textContent?.trim(),
    );
    expect(labels).toEqual(HERO_CORE_STACK.map((t) => t.name));
  });

  it('renders the four credibility metrics', () => {
    const { container } = render(<Hero />);
    const values = [...container.querySelectorAll('dt')].map(
      (dt) => dt.textContent?.trim(),
    );
    // The first metric is derived from CAREER_START, so it is asserted
    // against the same source of truth rather than a hardcoded string.
    // The fourth is the npm download count, which falls back to the
    // last known good total when no live figure is supplied.
    expect(values).toEqual([
      yearsOfExperienceLabel(),
      '10+',
      '100+',
      `${FALLBACK_NPM_DOWNLOADS.toLocaleString('en-US')}+`,
    ]);
  });

  it('shows the live npm download count when one is supplied', () => {
    const { container } = render(<Hero npmDownloads={1234} />);
    const values = [...container.querySelectorAll('dt')].map(
      (dt) => dt.textContent?.trim(),
    );
    expect(values[3]).toBe('1,234+');
  });

  it('links the npm metric to the published package', () => {
    render(<Hero />);
    const link = screen.getByRole('link', {
      name: /playwright-summary-reporter/i,
    });
    expect(link.getAttribute('href')).toBe(
      'https://www.npmjs.com/package/playwright-summary-reporter?activeTab=versions',
    );
  });

  it('shows the QA Pipeline with all four stages and the Passed status', () => {
    const { container } = render(<Hero />);
    expect(container.querySelectorAll('.hero-pipeline-check')).toHaveLength(4);
    expect(screen.getByText('QA Pipeline')).toBeTruthy();
    expect(screen.getByText('Passed')).toBeTruthy();
  });

  it('renders the portrait from the profile-image route', () => {
    const { container } = render(
      <Hero profileImage={{ position: '50% 30%', version: 'abc', mode: 'cutout' }} />,
    );
    const img = container.querySelector<HTMLImageElement>('#hero img');
    expect(img?.getAttribute('src')).toContain('/profile-image?v=abc');
  });

  it('keeps the portrait in photo mode when the admin picks it', () => {
    const { container } = render(
      <Hero profileImage={{ position: '50% 30%', version: 'abc', mode: 'photo' }} />,
    );
    expect(
      container.querySelector('.hero-portrait')?.getAttribute('data-mode'),
    ).toBe('photo');
  });
});

describe('Hero — the discovery signals', () => {
  it('renders exactly one H1', () => {
    const { container } = render(<Hero />);
    expect(container.querySelectorAll('h1')).toHaveLength(1);
  });

  it('carries the role and the stack in the H1', () => {
    // The H1 is the single most important on-page text on the site.
    // It has to name the role and the two tools that distinguish it,
    // so the page matches both a title query and a tool query.
    const { container } = render(<Hero />);
    const h1 = container.querySelector('h1');
    const text = h1?.textContent ?? '';
    expect(text).toContain('QA Engineer');
    expect(text).toContain('Playwright');
    expect(text).toContain('AI-driven Testing');
  });

  it('states the geo availability in the first fold', () => {
    // A recruiter scanning for "can this person work with my team"
    // gets the answer before scrolling, and a search engine gets the
    // same signal as crawlable text rather than as an inference from
    // the timezone.
    render(<Hero />);
    expect(
      screen.getByTestId('hero-geo-availability').textContent,
    ).toContain('Available Globally Remote');
    expect(
      screen.getByTestId('hero-geo-availability').textContent,
    ).toContain('EU · UK · US · Canada');
  });

  it('keeps the base location alongside the availability', () => {
    render(<Hero />);
    expect(screen.getByText('Dhaka, Bangladesh')).toBeTruthy();
  });
});
