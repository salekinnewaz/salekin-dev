import { readFile, readdir } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  findExistingPost,
  graphQLError,
  isProPlanError,
  normaliseTags,
  parseFrontmatter,
} from '../scripts/publish-hashnode.mjs';

/**
 * The Hashnode publisher's matching logic and its frontmatter handling.
 *
 * Two failure modes matter here:
 *
 *   1. Publishing a near-duplicate. A post that already exists on
 *      Hashnode must be UPDATED, not created a second time.
 *   2. A self-referential canonical. Hashnode's `originalArticleURL`
 *      is the canonical URL, so it must point at the portfolio — never
 *      at the Hashnode copy. If it points at Hashnode, search engines
 *      are told the syndicated copy is the original, and the portfolio
 *      copy becomes the duplicate.
 */

const DIST_DIR = join(process.cwd(), 'docs', 'seo-distribution');

const REPORTER_POST = {
  slug: 'playwright-summary-reporter',
  title: 'Playwright Summary Reporter: Simplifying Playwright CI/CD Failure Analysis',
  canonical:
    'https://salekin-dev.vercel.app/blog/playwright-summary-reporter',
};

const ZERO_DEP_POST = {
  slug: 'zero-dependency-playwright-summary-reporter',
  title: 'Building a Zero-Dependency Playwright Summary Reporter',
  canonical:
    'https://salekin-dev.vercel.app/blog/zero-dependency-playwright-summary-reporter',
};

const POSTS = [REPORTER_POST, ZERO_DEP_POST];

describe('parseFrontmatter', () => {
  it('splits the frontmatter from the Markdown body', () => {
    const raw = `---
title: "A Title"
tags: one, two
---

# Heading

Body text.
`;
    const { data, body } = parseFrontmatter(raw);
    expect(data.title).toBe('A Title');
    expect(data.tags).toBe('one, two');
    expect(body.trimStart().startsWith('# Heading')).toBe(true);
  });

  it('ignores comment lines inside the frontmatter', () => {
    const raw = `---
title: "A Title"
# this is a note, not a key
published: false
---

Body.
`;
    const { data } = parseFrontmatter(raw);
    expect(data.title).toBe('A Title');
    expect(data.published).toBe('false');
    expect(Object.keys(data)).toHaveLength(2);
  });

  it('returns the whole file as the body when there is no frontmatter', () => {
    const raw = '# Just a heading\n';
    const { data, body } = parseFrontmatter(raw);
    expect(data).toEqual({});
    expect(body).toBe(raw);
  });
});

describe('normaliseTags', () => {
  it('produces an alphanumeric slug and keeps the display name', () => {
    // Hashnode's tag input is `{ slug, name }`. The slug is what the API
    // looks the tag up by, and it cannot contain a hyphen or a space.
    const tags = normaliseTags('test-automation, github actions');
    expect(tags).toEqual([
      { slug: 'testautomation', name: 'test-automation' },
      { slug: 'githubactions', name: 'github actions' },
    ]);
  });

  it('drops duplicates that collapse to the same slug', () => {
    const tags = normaliseTags('ci-cd, cicd, CI/CD');
    expect(tags).toHaveLength(1);
    expect(tags[0]!.slug).toBe('cicd');
  });

  it('caps the list at Hashnode’s 15-tag limit', () => {
    const many = Array.from({ length: 30 }, (_, i) => `tag${i}`).join(',');
    expect(normaliseTags(many)).toHaveLength(15);
  });

  it('returns an empty list for no tags', () => {
    expect(normaliseTags(undefined)).toEqual([]);
    expect(normaliseTags('')).toEqual([]);
  });
});

describe('findExistingPost', () => {
  it('matches on the title', () => {
    const existing = [{ id: 'a1', title: REPORTER_POST.title }];
    expect(findExistingPost(existing, REPORTER_POST)?.id).toBe('a1');
  });

  it('falls back to the canonical URL when the title changed', () => {
    // A post retitled after publication must still update its Hashnode
    // post rather than creating a second one.
    const existing = [
      { id: 'a1', title: 'An Older Title', canonicalUrl: REPORTER_POST.canonical },
    ];
    expect(findExistingPost(existing, REPORTER_POST)?.id).toBe('a1');
  });

  it('returns null when nothing matches', () => {
    expect(findExistingPost([], REPORTER_POST)).toBeNull();
  });
});

describe('graphQLError', () => {
  it('reads the code and message off the first error', () => {
    const error = graphQLError({
      body: {
        errors: [
          {
            message: 'Publication does not have an active Pro plan.',
            extensions: { code: 'FORBIDDEN' },
          },
        ],
      },
    });
    expect(error).toEqual({
      code: 'FORBIDDEN',
      message: 'Publication does not have an active Pro plan.',
    });
  });

  it('returns null when there are no errors', () => {
    expect(graphQLError({ body: { data: {} } })).toBeNull();
    expect(graphQLError(null)).toBeNull();
  });
});

describe('isProPlanError', () => {
  it('recognises the Pro-plan gate', () => {
    // Every write mutation is Pro-gated. The failure is permanent until
    // the publication upgrades, so the script must say "upgrade" rather
    // than "retry".
    expect(
      isProPlanError({
        code: 'FORBIDDEN',
        message:
          'Publication does not have an active Pro plan. Upgrade in your dashboard to access this via the API.',
      }),
    ).toBe(true);
  });

  it('does not treat an ordinary failure as a Pro-plan problem', () => {
    expect(
      isProPlanError({ code: 'NOT_FOUND', message: 'Post not found' }),
    ).toBe(false);
    expect(isProPlanError(null)).toBe(false);
  });
});

describe('the cross-post files', () => {
  it('every devto file parses and names a portfolio canonical', async () => {
    const files = (await readdir(DIST_DIR)).filter(
      (f) => f.startsWith('devto-') && f.endsWith('.md'),
    );
    expect(files.length).toBeGreaterThan(0);

    for (const file of files) {
      const raw = await readFile(join(DIST_DIR, file), 'utf8');
      const { data, body } = parseFrontmatter(raw);
      const slug = basename(file, '.md').replace(/^devto-/, '');

      expect(data.title, file).toBeTruthy();
      expect(body.trim().length, file).toBeGreaterThan(500);

      // The canonical must point at the portfolio, and it must point at
      // the post that this file is actually about. A canonical that
      // points at hashnode.com would tell search engines the syndicated
      // copy is the original.
      const canonical = data.canonical_url;
      expect(canonical, file).toBe(
        `https://salekin-dev.vercel.app/blog/${slug}`,
      );
      expect(canonical).not.toMatch(/hashnode\.com/);
    }
  });

  it('every cross-post body names the article it belongs to', async () => {
    // The body starts with an H1 that repeats the title. A mismatch
    // between the frontmatter title and the body heading is how a
    // post ends up published under one name and indexed under another.
    const files = (await readdir(DIST_DIR)).filter(
      (f) => f.startsWith('devto-') && f.endsWith('.md'),
    );
    for (const file of files) {
      const raw = await readFile(join(DIST_DIR, file), 'utf8');
      const { data, body } = parseFrontmatter(raw);
      const heading = /^#\s+(.+)$/m.exec(body)?.[1]?.trim();
      expect(heading, file).toBeTruthy();
      expect(heading, file).toBe(data.title);
    }
  });
});
