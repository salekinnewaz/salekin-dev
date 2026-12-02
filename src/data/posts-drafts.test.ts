// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { POSTS, PUBLISHED_POSTS, getPost, nextPost } from './posts';
import { buildLlmsTxt, buildLlmsFullTxt } from '@/lib/seo/llms-txt';

/**
 * Drafts are written but not released.
 *
 * The failure this prevents: a draft post leaks into a published
 * surface. A post in the sitemap that 404s is a soft 404 to a search
 * engine — worse than no post at all, because it teaches the crawler
 * that the site's URLs are unreliable. A draft in the RSS feed is
 * worse still: subscribers receive an item that leads to a 404, and
 * feed readers penalise the source.
 *
 * The rule is that `PUBLISHED_POSTS` is the single list every public
 * surface reads, so a draft is excluded everywhere at once rather
 * than surfacing in whichever feed was not updated. These tests pin
 * that property so a future surface added to the site has to make a
 * deliberate choice about drafts rather than defaulting to including
 * them.
 */

const DRAFTS = POSTS.filter((p) => p.draft);

describe('draft posts', () => {
  it('has at least one draft to test against', () => {
    // A guard, not a feature. If this fails, every assertion below
    // is vacuously true and the file proves nothing.
    expect(DRAFTS.length).toBeGreaterThan(0);
  });

  it('keeps drafts out of PUBLISHED_POSTS', () => {
    for (const draft of DRAFTS) {
      expect(PUBLISHED_POSTS.some((p) => p.slug === draft.slug)).toBe(false);
    }
    expect(PUBLISHED_POSTS.length).toBe(POSTS.length - DRAFTS.length);
  });

  it('resolves a draft slug to undefined, so the route 404s', () => {
    for (const draft of DRAFTS) {
      expect(getPost(draft.slug)).toBeUndefined();
    }
  });

  it('never navigates the next-article chain onto a draft', () => {
    // `nextPost` walks the published list. If a draft ever entered
    // that list, the chain would link to a 404 from a published page.
    for (const post of PUBLISHED_POSTS) {
      const next = nextPost(post.slug);
      expect(next).toBeDefined();
      expect(next.draft).toBeFalsy();
    }
  });

  it('keeps every published slug unique', () => {
    const slugs = PUBLISHED_POSTS.map((p) => p.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it('keeps drafts out of the llms.txt dossier', () => {
    // The dossier is read by crawlers that follow its links. A draft
    // listed there is a link to a 404.
    for (const text of [buildLlmsTxt(), buildLlmsFullTxt()]) {
      for (const draft of DRAFTS) {
        expect(text).not.toContain(`/blog/${draft.slug}`);
      }
    }
  });
});
