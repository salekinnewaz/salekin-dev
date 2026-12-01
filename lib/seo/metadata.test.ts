import { describe, it, expect } from 'vitest';
import {
  seoTitle,
  seoDescription,
  escapedLength,
  MAX_TITLE_LENGTH,
  MAX_DESCRIPTION_LENGTH,
  MIN_TITLE_LENGTH,
  MIN_DESCRIPTION_LENGTH,
  SITE_NAME,
} from './metadata';

/**
 * The SERP length contract.
 *
 * A title over 60 characters is cut mid-word in the search results;
 * a description under 135 is truncated to something that no longer
 * makes sense on its own. These tests pin the window so a copy edit
 * cannot quietly push a page outside it.
 */

const TITLE_SEP = ' · ';

describe('seoTitle', () => {
  it('appends the site name', () => {
    expect(seoTitle('Projects')).toBe(`Projects · ${SITE_NAME}`);
  });

  it('keeps a short title inside the window', () => {
    const title = seoTitle('About');
    expect(title.length).toBeLessThanOrEqual(MAX_TITLE_LENGTH);
    expect(title).toContain(SITE_NAME);
  });

  it('trims the page half when the combined title is too long', () => {
    const title = seoTitle(
      'Release Readiness for IoT: Shipping a Maritime Safety Product',
    );
    expect(title.length).toBeLessThanOrEqual(MAX_TITLE_LENGTH);
    // The site name survives — it is the part a recruiter searches for.
    expect(title.endsWith(SITE_NAME)).toBe(true);
    // And the cut happens at a word boundary, not mid-word.
    expect(title).not.toMatch(/[a-z0-9]·/);
    // The page half is not cut to nothing.
    expect(title.split(TITLE_SEP)[0]!.length).toBeGreaterThan(20);
  });

  it('never exceeds the maximum length for any input', () => {
    const inputs = [
      'A',
      'Playwright Fixtures That Scale Past the First Suite',
      'GitHub Copilot + Azure Boards MCP: Where AI Actually Helps in QA',
      'Building a Zero-Dependency Playwright Summary Reporter',
      'Release Readiness for IoT: Shipping a Maritime Safety Product',
      'Multi-Industry International QA — 4+ concurrent projects',
      'Norway Release Programme — 3 production releases',
      'x'.repeat(200),
    ];
    for (const input of inputs) {
      expect(seoTitle(input).length).toBeLessThanOrEqual(MAX_TITLE_LENGTH);
    }
  });

  it('does not append the site name twice', () => {
    const title = seoTitle(`Md Salekin Newaz — Senior Software QA Engineer`);
    expect(title.match(/Md Salekin Newaz/g)).toHaveLength(1);
  });

  it('returns the site name for an empty title', () => {
    expect(seoTitle('')).toBe(SITE_NAME);
  });

  it('trims trailing whitespace before measuring', () => {
    expect(seoTitle('  Projects  ')).toBe(`Projects · ${SITE_NAME}`);
  });
});

describe('seoDescription', () => {
  it('leaves an in-range description untouched', () => {
    const text = 'A senior QA engineer who builds the quality infrastructure that lets teams release with confidence.';
    expect(seoDescription(text)).toBe(text);
  });

  it('cuts at a sentence boundary when one is in range', () => {
    // The first sentence is itself long enough to clear the minimum,
    // so the sentence-boundary branch is the one that applies.
    const first =
      'Senior Software QA Engineer at Brain Station 23, specialising in Playwright automation, AI-driven QA workflows, API testing and performance engineering.';
    const text = `${first} This trailing clause pushes it past the limit.`;
    expect(text.length).toBeGreaterThan(MAX_DESCRIPTION_LENGTH);
    const result = seoDescription(text);
    expect(result.length).toBeLessThanOrEqual(MAX_DESCRIPTION_LENGTH);
    expect(result.endsWith('.')).toBe(true);
    expect(result).toBe(first);
    // It stopped at the sentence boundary, so the trailing clause is gone.
    expect(result).not.toContain('trailing clause');
  });

  it('falls back to a word-boundary cut when no sentence boundary is in range', () => {
    // The only sentence end is at character 21, below the minimum, so
    // cutting there would leave a uselessly short snippet.
    const text =
      'Short one. Second sentence that pushes the total length well past the maximum allowed for a search snippet and keeps going for quite a while longer indeed.';
    const result = seoDescription(text);
    expect(result.length).toBeLessThanOrEqual(MAX_DESCRIPTION_LENGTH);
    expect(result.length).toBeGreaterThanOrEqual(MIN_DESCRIPTION_LENGTH);
  });

  it('keeps a description that is already inside the window', () => {
    const text =
      'First sentence here. Second sentence that pushes the total length well past the maximum.';
    expect(text.length).toBeLessThanOrEqual(MAX_DESCRIPTION_LENGTH);
    expect(seoDescription(text)).toBe(text);
  });

  it('cuts at a word boundary when there is no sentence boundary', () => {
    const text = 'word '.repeat(80).trim();
    const result = seoDescription(text);
    expect(result.length).toBeLessThanOrEqual(MAX_DESCRIPTION_LENGTH);
    expect(result.endsWith('word')).toBe(true);
  });

  it('never exceeds the maximum length', () => {
    const inputs = [
      'Short.',
      'A'.repeat(500),
      'Sentence one. '.repeat(40),
      'No punctuation at all ' .repeat(50),
    ];
    for (const input of inputs) {
      expect(seoDescription(input).length).toBeLessThanOrEqual(
        MAX_DESCRIPTION_LENGTH,
      );
    }
  });

  it('returns an empty string for empty input', () => {
    expect(seoDescription('')).toBe('');
    expect(seoDescription('   ')).toBe('');
  });

  it('does not pad a short description with invented copy', () => {
    // Padding would be a factual claim the page does not make. A short
    // description is a copy problem for a human, not something to
    // paper over in code.
    expect(seoDescription('Too short.')).toBe('Too short.');
  });
});

describe('the window constants', () => {
  it('are the documented SERP limits', () => {
    expect(MAX_TITLE_LENGTH).toBe(60);
    expect(MIN_TITLE_LENGTH).toBe(45);
    expect(MIN_DESCRIPTION_LENGTH).toBe(135);
    expect(MAX_DESCRIPTION_LENGTH).toBe(158);
  });
});

describe('escapedLength', () => {
  it('counts an ampersand as five characters', () => {
    // "a & b" is 5 characters raw, 9 once the ampersand becomes
    // `&amp;`.
    expect(escapedLength('a & b')).toBe(9);
    expect('a & b'.length).toBe(5);
  });

  it('counts angle brackets as four characters', () => {
    // "<b>" is 3 characters raw, 9 once both brackets escape.
    expect(escapedLength('<b>')).toBe(9);
    expect('<b>'.length).toBe(3);
  });

  it('counts ordinary characters as one', () => {
    expect(escapedLength('abc')).toBe(3);
  });
});

describe('the window is enforced on the ESCAPED form', () => {
  it('keeps an ampersand title inside the limit once rendered', () => {
    // This is the exact case that broke: the raw string measured 58
    // characters, but the ampersand renders as `&amp;` and the title
    // reached 63 — over the limit, cut mid-word in the search results.
    const title = seoTitle('QA Engineering Notes & Playwright Guides');
    expect(escapedLength(title)).toBeLessThanOrEqual(MAX_TITLE_LENGTH);
    expect(title).toContain('Md Salekin Newaz');
    // The page half is a whole word, not cut mid-word.
    expect(title).not.toMatch(/[a-z]·/);
  });

  it('keeps every shipped title inside the limit once rendered', () => {
    const inputs = [
      'QA Engineering Notes & Playwright Guides',
      'QA Automation Case Studies',
      'About — Senior Software QA Engineer',
      'GitHub Copilot + Azure Boards MCP: Where AI Actually Helps in QA',
      'Building a Zero-Dependency Playwright Summary Reporter',
      'Release Readiness for IoT: Shipping a Maritime Safety Product',
      'Multi-Industry International QA — 4+ concurrent projects',
      'Norway Release Programme — 3 production releases',
      'RS Sjoliv — Member Portal QA',
      'Playwright Fixtures That Scale Past the First Suite',
    ];
    for (const input of inputs) {
      expect(escapedLength(seoTitle(input))).toBeLessThanOrEqual(
        MAX_TITLE_LENGTH,
      );
    }
  });

  it('keeps every shipped description inside the limit once rendered', () => {
    const inputs = [
      'Senior QA across 4+ concurrent international projects spanning logistics, oil & gas, IoT, e-commerce, and rideshare — one shared QA architecture applied to every one.',
      'End-to-end QA for RS Sjoliv, the web-based member portal delivered for Redningsselskapet (the Norwegian Sea Rescue Society) — from requirement analysis to production release.',
      'Engineering notes on Playwright architecture, AI-assisted QA, zero-dependency CI reporting and release readiness — written from the work, not the theory.',
    ];
    for (const input of inputs) {
      expect(escapedLength(seoDescription(input))).toBeLessThanOrEqual(
        MAX_DESCRIPTION_LENGTH,
      );
    }
  });

  it('never cuts a description mid-word', () => {
    const text =
      'Senior QA across 4+ concurrent international projects spanning logistics, oil & gas, IoT, e-commerce, and rideshare — one shared QA architecture applied to every one.';
    const result = seoDescription(text);
    // It does not end on a broken fragment.
    expect(result).toMatch(/[a-z]$/);
    expect(result).not.toContain('applied to');
  });
});
