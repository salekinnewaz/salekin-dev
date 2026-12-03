import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { PUBLISHED_POSTS } from '@/src/data/posts';

/**
 * Every dev.to cross-post points its canonical at the portfolio copy,
 * and the portfolio copy points back at the dev.to copy.
 *
 * A canonical on its own is a one-way claim — the syndicated copy says
 * "the original is over there", but nothing on the original says where
 * the syndication went. The reciprocal link is what makes the off-site
 * copy an attributable citation rather than an anonymous mirror.
 *
 * These two lists are maintained by hand, so they drift. This test is
 * the thing that catches the drift.
 */

const DIST_DIR = join(process.cwd(), 'docs', 'seo-distribution');

describe('the dev.to cross-posts', () => {
  const files = readdirSync(DIST_DIR).filter(
    (f) => f.startsWith('devto-') && f.endsWith('.md'),
  );

  /** Portfolio slug -> the dev.to article URL for its cross-post. */
  const crossPostUrls: Record<string, string> = {
    'playwright-summary-reporter':
      'https://dev.to/md_salekin_newaz/how-to-add-clean-markdown-test-summaries-to-playwright-github-actions-in-60-seconds-8kh',
    'playwright-fixtures-that-scale':
      'https://dev.to/md_salekin_newaz/playwright-fixtures-that-scale-past-the-first-suite-1741',
    'copilot-and-azure-boards-mcp':
      'https://dev.to/md_salekin_newaz/github-copilot-azure-boards-mcp-where-ai-actually-helps-in-qa-3cg2',
    'zero-dependency-playwright-summary-reporter':
      'https://dev.to/md_salekin_newaz/building-a-zero-dependency-playwright-summary-reporter-4cgc',
    'norway-iot-release-readiness':
      'https://dev.to/md_salekin_newaz/release-readiness-for-iot-shipping-a-maritime-safety-product-2ipc',
  };

  it('has at least one cross-post to check', () => {
    expect(files.length).toBeGreaterThan(0);
  });

  it('has a source file for every cross-posted article', () => {
    const slugs = files.map((f) => f.replace(/^devto-/, '').replace(/\.md$/, ''));
    for (const slug of Object.keys(crossPostUrls)) {
      expect(slugs).toContain(slug);
    }
  });

  it('points each source file at the portfolio copy it belongs to', () => {
    for (const file of files) {
      const raw = readFileSync(join(DIST_DIR, file), 'utf8');
      const canonical = /^canonical_url:\s*(\S+)$/m.exec(raw)?.[1];
      expect(canonical, `${file} has no canonical_url`).toBeTruthy();
      const slug = file.replace(/^devto-/, '').replace(/\.md$/, '');
      expect(canonical).toBe(
        `https://salekin-dev.vercel.app/blog/${slug}`,
      );
    }
  });

  it('links each portfolio post back to its dev.to cross-post', () => {
    for (const post of PUBLISHED_POSTS) {
      const expected = crossPostUrls[post.slug];
      if (!expected) continue;
      const hrefs = (post.authorLinks ?? []).map((l) => l.href);
      expect(
        hrefs,
        `${post.slug} has no authorLinks entry pointing at its dev.to cross-post`,
      ).toContain(expected);
    }
  });

  it('does not link a dev.to URL that is not in the cross-post list', () => {
    const known = new Set(Object.values(crossPostUrls));
    for (const post of PUBLISHED_POSTS) {
      for (const link of post.authorLinks ?? []) {
        if (!link.href.startsWith('https://dev.to/')) continue;
        expect(
          known.has(link.href),
          `${post.slug} links a dev.to URL that is not a known cross-post: ${link.href}`,
        ).toBe(true);
      }
    }
  });
});
