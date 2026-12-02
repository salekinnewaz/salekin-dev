import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import {
  findExistingArticle,
  findPostForArticle,
  findUnbalancedFences,
  hasSelfReferentialCanonical,
  normaliseTags,
  slugFromDevtoUrl,
} from '../scripts/publish-devto.mjs';

/**
 * The dev.to publisher's matching logic.
 *
 * Two failure modes matter here:
 *
 *   1. Publishing a near-duplicate. A post whose article already exists
 *      under a different title must UPDATE that article, not create a
 *      second one.
 *   2. Leaving a self-referential canonical in place. dev.to defaults
 *      `canonical_url` to the dev.to URL itself, which tells search
 *      engines the syndicated copy is the original.
 */

const REPORTER_POST = {
  slug: 'playwright-summary-reporter',
  title: 'Playwright Summary Reporter: Simplifying Playwright CI/CD Failure Analysis',
  canonical: 'https://salekin-dev.vercel.app/blog/playwright-summary-reporter',
};

const ZERO_DEP_POST = {
  slug: 'zero-dependency-playwright-summary-reporter',
  title: 'Building a Zero-Dependency Playwright Summary Reporter',
  canonical:
    'https://salekin-dev.vercel.app/blog/zero-dependency-playwright-summary-reporter',
};

const POSTS = [REPORTER_POST, ZERO_DEP_POST];

/** The title the live dev.to account uses for the reporter article. */
const OLD_REPORTER_TITLE =
  'How to Add Clean Markdown Test Summaries to Playwright & GitHub Actions in 60 Seconds';

describe('slugFromDevtoUrl', () => {
  const KNOWN = POSTS.map((p) => p.slug);

  it('strips the trailing id dev.to appends to a slug', () => {
    // Both of these are the live URLs of the account's existing
    // articles. The ids are 3 characters.
    expect(
      slugFromDevtoUrl(
        'https://dev.to/md_salekin_newaz/how-to-add-clean-markdown-test-summaries-to-playwright-github-actions-in-60-seconds-8kh',
        KNOWN,
      ),
    ).toBe(
      'how-to-add-clean-markdown-test-summaries-to-playwright-github-actions-in-60-seconds',
    );
    expect(
      slugFromDevtoUrl(
        'https://dev.to/md_salekin_newaz/the-future-of-qa-engineers-are-we-moving-towards-delivery-engineers-4efo',
        KNOWN,
      ),
    ).toBe('the-future-of-qa-engineers-are-we-moving-towards-delivery-engineers');
  });

  it('does not strip a trailing word that is part of the slug', () => {
    // "post" is 4 lowercase alphanumerics, so a naive pattern would
    // turn `my-post` into `my`. Matching against the known slugs avoids
    // that ambiguity.
    expect(
      slugFromDevtoUrl('https://dev.to/md_salekin_newaz/my-post', ['my-post']),
    ).toBe('my-post');
  });

  it('matches a known slug when the url carries a dev.to id', () => {
    expect(
      slugFromDevtoUrl(
        'https://dev.to/md_salekin_newaz/playwright-summary-reporter-8kh',
        KNOWN,
      ),
    ).toBe('playwright-summary-reporter');
  });

  it('prefers the longest matching slug', () => {
    expect(
      slugFromDevtoUrl('https://dev.to/md_salekin_newaz/playwright-abc', [
        'playwright',
        'playwright-summary-reporter',
      ]),
    ).toBe('playwright');
  });

  it('returns null for a missing url', () => {
    expect(slugFromDevtoUrl(undefined)).toBeNull();
    expect(slugFromDevtoUrl('')).toBeNull();
  });
});

describe('hasSelfReferentialCanonical', () => {
  it('flags a canonical pointing at dev.to', () => {
    expect(
      hasSelfReferentialCanonical({
        canonical_url: 'https://dev.to/md_salekin_newaz/some-post-8kh',
      }),
    ).toBe(true);
  });

  it('does not flag a canonical pointing at the portfolio', () => {
    expect(
      hasSelfReferentialCanonical({
        canonical_url: 'https://salekin-dev.vercel.app/blog/some-post',
      }),
    ).toBe(false);
  });

  it('does not flag an article with no canonical', () => {
    expect(hasSelfReferentialCanonical({ canonical_url: null })).toBe(false);
    expect(hasSelfReferentialCanonical({})).toBe(false);
  });
});

describe('findExistingArticle', () => {
  it('matches on exact title', () => {
    const existing = [{ id: 1, title: REPORTER_POST.title }];
    expect(findExistingArticle(POSTS, existing, REPORTER_POST)?.id).toBe(1);
  });

  it('matches on canonical URL when the title changed', () => {
    const existing = [
      { id: 2, title: 'A Completely Different Title', canonical_url: ZERO_DEP_POST.canonical },
    ];
    expect(findExistingArticle(POSTS, existing, ZERO_DEP_POST)?.id).toBe(2);
  });

  it('matches through the alias table when the article has an older title', () => {
    // The live dev.to account has this article under an older title.
    const existing = [{ id: 3, title: OLD_REPORTER_TITLE }];
    expect(findExistingArticle(POSTS, existing, REPORTER_POST)?.id).toBe(3);
  });

  it('returns null when nothing corresponds', () => {
    expect(findExistingArticle(POSTS, [], REPORTER_POST)).toBeNull();
  });

  it('prefers an exact title over an alias match', () => {
    const exact = { id: 10, title: REPORTER_POST.title };
    const alias = { id: 11, title: OLD_REPORTER_TITLE };
    expect(findExistingArticle(POSTS, [alias, exact], REPORTER_POST)?.id).toBe(10);
  });
});

describe('findPostForArticle', () => {
  it('matches on exact title', () => {
    const article = { id: 1, title: ZERO_DEP_POST.title };
    expect(findPostForArticle(POSTS, article)?.slug).toBe(ZERO_DEP_POST.slug);
  });

  it('matches on the slug taken from the dev.to URL', () => {
    const article = {
      id: 2,
      title: 'Some Other Title',
      url: 'https://dev.to/md_salekin_newaz/playwright-summary-reporter-8kh',
    };
    expect(findPostForArticle(POSTS, article)?.slug).toBe(REPORTER_POST.slug);
  });

  it('matches through the alias table', () => {
    const article = {
      id: 3,
      title: OLD_REPORTER_TITLE,
      url: 'https://dev.to/md_salekin_newaz/how-to-add-clean-markdown-8kh',
    };
    expect(findPostForArticle(POSTS, article)?.slug).toBe(REPORTER_POST.slug);
  });

  it('returns null for a dev.to-original with no portfolio counterpart', () => {
    const article = {
      id: 4,
      title: 'The Future of QA Engineers: Are We Moving Towards Delivery Engineers?',
      url: 'https://dev.to/md_salekin_newaz/the-future-of-qa-engineers-4efo',
    };
    expect(findPostForArticle(POSTS, article)).toBeNull();
  });
});

describe('normaliseTags', () => {
  it('strips hyphens, because dev.to rejects non-alphanumeric tags', () => {
    // A hyphen in a tag fails the whole article with
    // 422 "Tag X contains non-alphanumeric or prohibited unicode
    // characters" — dev.to's own articles use `githubactions`.
    expect(normaliseTags('playwright,ci-cd,github-actions')).toEqual([
      'playwright',
      'cicd',
      'githubactions',
    ]);
  });

  it('strips underscores and other separators', () => {
    expect(normaliseTags('test_automation,qa-leadership')).toEqual([
      'testautomation',
      'qaleadership',
    ]);
  });

  it('caps the list at four tags', () => {
    expect(
      normaliseTags('one,two,three,four,five,six'),
    ).toHaveLength(4);
  });

  it('drops empty tags', () => {
    expect(normaliseTags('playwright, , ,testing')).toEqual([
      'playwright',
      'testing',
    ]);
  });

  it('returns an empty list for missing tags', () => {
    expect(normaliseTags(undefined)).toEqual([]);
    expect(normaliseTags('')).toEqual([]);
  });
});

describe('findUnbalancedFences', () => {
  it('finds nothing in a body whose fences pair up', () => {
    expect(
      findUnbalancedFences('```bash\nnpm test\n```\n\n```yaml\non: push\n```'),
    ).toEqual([]);
  });

  it('flags a closing fence that carries an info string', () => {
    // Under CommonMark the info string is only allowed on the opening
    // fence, so ````mermaid` does not close the block. The block stays
    // open and everything after it renders as code.
    const problems = findUnbalancedFences(
      '```markdown\n## Report\n\n```mermaid\npie showData\n```\n\nstill inside\n```',
    );
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatchObject({
      closesWith: 'mermaid',
      opensWith: 'markdown',
    });
  });

  it('finds nothing when a nested fence is properly indented', () => {
    // A four-space-indented fence inside a list item is content, not a
    // fence, so it does not close the outer block.
    expect(
      findUnbalancedFences('```markdown\n- item\n\n    ```mermaid\n    pie\n```'),
    ).toEqual([]);
  });

  it('reports the line numbers of both ends', () => {
    const problems = findUnbalancedFences('```text\nx\n```yaml\n');
    expect(problems).toHaveLength(1);
    const [problem] = problems;
    expect(problem?.line).toBe(3);
    expect(problem?.opensAt).toBe(1);
  });
});

describe('the cross-post sources', () => {
  const DIR = join(process.cwd(), 'docs', 'seo-distribution');
  const files = readdirSync(DIR).filter(
    (f) => f.startsWith('devto-') && f.endsWith('.md'),
  );

  it('has at least one cross-post to publish', () => {
    expect(files.length).toBeGreaterThan(0);
  });

  it.each(files)('%s has balanced code fences', (file) => {
    // The mermaid chart nested inside the "here is the report" sample
    // was shipped once with a closing fence that carried an info
    // string. dev.to rendered it as plain paragraph text and the rest
    // of the report as a code block, and nothing failed loudly.
    const raw = readFileSync(join(DIR, file), 'utf8');
    const frontmatter = raw.match(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/);
    expect(frontmatter).not.toBeNull();
    const body = raw.slice(frontmatter?.[0].length ?? 0);
    expect(findUnbalancedFences(body)).toEqual([]);
  });
});
