import { describe, it, expect } from 'vitest';
import { PROJECT_SEO } from './page';
import { ARTICLE_SEO } from '@/app/blog/[slug]/page';
import { PROJECT_IDENTITIES } from '@/src/data/project-identity';
import {
  longFormTitle,
  strictDescription,
  escapedLength,
  MAX_TITLE_LENGTH,
  MAX_DESCRIPTION_LENGTH,
  MIN_TITLE_LENGTH,
  MIN_DESCRIPTION_LENGTH,
} from '@/lib/seo/metadata';

/**
 * The per-route search-result copy.
 *
 * Two properties are asserted here that no amount of runtime clamping
 * can guarantee:
 *
 *   1. Every shipped title is a complete phrase that fits the SERP
 *      window on its own. The old helper appended the full site name
 *      and then amputated the headline when the two together overflowed
 *      — producing titles like "GitHub Copilot + Azure Boards MCP:
 *      Where · Md Salekin Newaz". The `| Salekin` suffix costs 9
 *      characters against the full name's 22, which buys back the room
 *      the headline needs.
 *
 *   2. Every shipped description is a complete sentence inside the
 *      135–158 window, ending on a period. A snippet that stops on
 *      "…and CI/CD integration for real clients across Norway,
 *      Canada and the USA" (no period, dangling clause) reads as
 *      broken.
 *
 * And one property that is a factual-accuracy matter rather than a
 * formatting one:
 *
 *   3. RS Sjoliv's search copy never calls it a rideshare product.
 *      "Rideshare" is correct on the *multi-industry* project, where
 *      it names one of the five sectors covered across the 4+
 *      concurrent engagements — but it must never leak onto RS
 *      Sjoliv, the Norwegian Sea Rescue Society's member portal.
 */

const ALL_SEO: Record<string, { title: string; description: string }> = {
  ...PROJECT_SEO,
  ...ARTICLE_SEO,
};

describe('the shipped titles', () => {
  it('are complete phrases that fit the SERP window', () => {
    for (const [slug, seo] of Object.entries(ALL_SEO)) {
      const title = longFormTitle(seo.title).absolute;
      expect(escapedLength(title)).toBeLessThanOrEqual(MAX_TITLE_LENGTH);
      expect(escapedLength(title)).toBeGreaterThanOrEqual(MIN_TITLE_LENGTH);
      // The headline survives whole — nothing is chopped off the end.
      expect(title).toBe(`${seo.title} | Salekin`);
      expect(title).not.toMatch(/[a-z0-9]·$/);
      expect(slug.length).toBeGreaterThan(0);
    }
  });

  it('carry the brand exactly once', () => {
    for (const seo of Object.values(ALL_SEO)) {
      const title = longFormTitle(seo.title).absolute;
      expect(title.match(/Salekin/g)).toHaveLength(1);
    }
  });

  it('do not end on a cut-off word', () => {
    for (const seo of Object.values(ALL_SEO)) {
      const title = longFormTitle(seo.title).absolute;
      const lastWord = title.split(' ').at(-2);
      expect(lastWord).toBeTruthy();
      expect(lastWord).not.toMatch(/[a-z]·$/);
    }
  });
});

describe('the shipped descriptions', () => {
  it('are complete sentences inside the snippet window', () => {
    for (const seo of Object.values(ALL_SEO)) {
      const description = strictDescription(seo.description);
      expect(escapedLength(description)).toBeGreaterThanOrEqual(
        MIN_DESCRIPTION_LENGTH,
      );
      expect(escapedLength(description)).toBeLessThanOrEqual(
        MAX_DESCRIPTION_LENGTH,
      );
      // It ends on a full sentence, not a clause.
      expect(description).toMatch(/[.!?]$/);
    }
  });

  it('do not end on a dangling preposition or conjunction', () => {
    for (const seo of Object.values(ALL_SEO)) {
      const description = strictDescription(seo.description);
      const lastWord = description
        .replace(/[.!?]$/, '')
        .split(' ')
        .at(-1)!
        .toLowerCase();
      expect([
        'and',
        'or',
        'but',
        'with',
        'for',
        'of',
        'in',
        'on',
        'at',
        'to',
        'the',
        'a',
        'an',
      ]).not.toContain(lastWord);
    }
  });
});

describe("RS Sjoliv's search copy", () => {
  const sjoliv = PROJECT_SEO['rs-sjoliv'];

  it('never calls it a rideshare product', () => {
    // The bug this guards: the live site once described RS Sjoliv as
    // a "Rideshare Platform" while the client's own endorsement —
    // quoted verbatim in the testimonials — called it a "web-based
    // member portal" for the Norwegian Sea Rescue Society. Two
    // contradictory facts about one project on one domain.
    expect(sjoliv).toBeDefined();
    const blob = JSON.stringify(sjoliv).toLowerCase();
    expect(blob).not.toContain('rideshare');
    expect(blob).not.toContain('ride-share');
    expect(blob).not.toContain('ride share');
  });

  it('names it a member portal', () => {
    expect(sjoliv?.title.toLowerCase()).toContain('member portal');
    expect(sjoliv?.description).toContain('Norwegian Sea Rescue Society');
  });

  it('agrees with the pinned project identity', () => {
    // The SEO copy and the pinned identity are two copies of the same
    // fact. If they drift, the page says one thing in its title and
    // another in its body — which is the contradiction this whole
    // layer exists to prevent.
    const pinned = PROJECT_IDENTITIES['rs-sjoliv'];
    expect(sjoliv?.description).toContain('Norwegian Sea Rescue Society');
    expect(pinned?.description).toContain('Norwegian Sea Rescue Society');
    expect(pinned?.description).not.toMatch(/rideshare/i);
  });
});

describe('the multi-industry project', () => {
  it('keeps "rideshare", which is correct there', () => {
    // "Rideshare" is one of the five industries covered across the 4+
    // concurrent international projects. It describes a *different*
    // engagement, and the RS Sjoliv fix must not bleed across
    // projects by over-correcting.
    const multi = PROJECT_SEO['client-international'];
    expect(multi).toBeDefined();
    expect(multi?.description.toLowerCase()).toContain('rideshare');
    expect(PROJECT_IDENTITIES['client-international']?.description).toContain(
      'rideshare',
    );
  });
});
