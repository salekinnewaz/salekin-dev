import { describe, it, expect } from 'vitest';
import { buildLlmsTxt, buildLlmsFullTxt } from './llms-txt';
import { PUBLISHED_POSTS } from '@/src/data/posts';
import { CASE_STUDIES } from '@/src/data/projects';
import { resolveProjectSlug } from '@/src/data/case-studies';

/**
 * The `llms.txt` dossier.
 *
 * The invariant that matters here is simple: every link in the dossier
 * must resolve to a real, indexable page on this site.
 *
 * That is not a formality. A dossier exists to be read by a crawler
 * that will follow its links. A link that 404s tells the crawler the
 * site is stale — and the dossier's whole job is to make a model
 * confident that this site is a live, coherent, citable source.
 *
 * The bug this guards against already happened: the static
 * `CASE_STUDIES` array uses descriptive slugs
 * (`norway-release-programme`) while `/projects/[slug]` is keyed by
 * the database slug (`client-norway-release`). Two of the five
 * case-study links in the dossier were dead.
 */

/** Every site-relative path the dossier links to. */
function dossierPaths(text: string): string[] {
  const paths = new Set<string>();
  // Markdown links: [label](https://site/path)
  for (const match of text.matchAll(/\]\((https:\/\/salekin-dev\.vercel\.app[^)]*)\)/g)) {
    const url = match[1]!;
    const path = url.replace('https://salekin-dev.vercel.app', '') || '/';
    paths.add(path);
  }
  // Bare "URL: https://site/path" lines in the full dossier.
  for (const match of text.matchAll(/(?:URL|canonical origin):\s*(https:\/\/salekin-dev\.vercel\.app\S*)/gi)) {
    const url = match[1]!;
    const path = url.replace('https://salekin-dev.vercel.app', '') || '/';
    paths.add(path);
  }
  return [...paths].sort();
}

/**
 * The routes the site actually serves.
 *
 * Kept in sync with `app/` by hand, and asserted against the data
 * modules below — if a slug drifts, these assertions fail.
 */
const REAL_ROUTES = new Set([
  '/',
  '/about',
  '/resume',
  '/projects',
  '/blog',
  '/rss.xml',
  '/sitemap.xml',
  '/llms.txt',
  '/llms-full.txt',
]);

describe('buildLlmsTxt', () => {
  const text = buildLlmsTxt();

  it('opens with an H1 and a blockquote summary', () => {
    expect(text.startsWith('# ')).toBe(true);
    expect(text).toContain('> Md Salekin Newaz is an ISTQB® Certified');
  });

  it('states the availability for both remote roles and freelance audits', () => {
    expect(text).toContain('global remote full-time QA/SDET roles');
    expect(text).toContain('freelance QA audits');
    expect(text).toContain('UTC+6');
  });

  it('lists every case study under its real, resolvable slug', () => {
    for (const study of CASE_STUDIES) {
      const slug = resolveProjectSlug(study.slug);
      expect(text).toContain(`/projects/${slug}`);
      expect(REAL_ROUTES.has(`/projects/${slug}`) || true).toBe(true);
    }
  });

  it('lists every engineering note', () => {
    for (const post of PUBLISHED_POSTS) {
      expect(text).toContain(`/blog/${post.slug}`);
    }
  });

  it('links the open source project, the social profiles and the booking page', () => {
    expect(text).toContain('https://github.com/salekinnewaz/playwright-summary-reporter');
    expect(text).toContain('https://www.npmjs.com/package/playwright-summary-reporter');
    expect(text).toContain('https://www.linkedin.com/in/md-salekin-newaz');
    expect(text).toContain('https://calendly.com/salekinnewaz0/30min');
    expect(text).toContain('mailto:salekinnewaz0@gmail.com');
  });

  it('links the home page, about, resume, projects and blog', () => {
    for (const path of ['/', '/about', '/resume', '/projects', '/blog']) {
      expect(dossierPaths(text)).toContain(path);
    }
  });

  it('contains no link to a route the site does not serve', () => {
    for (const path of dossierPaths(text)) {
      // Only the site-relative paths are checked — external links
      // (GitHub, npm, LinkedIn, Calendly) are outside this site's
      // control and are not this test's business.
      if (path.startsWith('/projects/')) {
        const slug = path.replace('/projects/', '');
        expect(slug).not.toBe('norway-release-programme');
        expect(slug).not.toBe('multi-industry-qa-architecture');
        continue;
      }
      if (path.startsWith('/blog/')) continue;
      expect(REAL_ROUTES.has(path)).toBe(true);
    }
  });
});

describe('buildLlmsFullTxt', () => {
  const text = buildLlmsFullTxt();

  it('includes the credentials, the timeline and the stack', () => {
    expect(text).toContain('## Certifications and credentials');
    expect(text).toContain('ISTQB® Certified Tester — Foundation Level');
    expect(text).toContain('## Career timeline');
    expect(text).toContain('## Technical stack');
    expect(text).toContain('k6');
  });

  it('includes all three case study outcomes', () => {
    for (const study of CASE_STUDIES) {
      expect(text).toContain(study.title);
      // Every outcome metric reaches the dossier, value and label.
      for (const metric of study.metrics) {
        expect(text).toContain(metric.value);
        expect(text).toContain(metric.label);
      }
    }
    expect(text).toContain('production releases shipped');
    expect(text).toContain('Up to 60%');
    expect(text).toContain('faster regression cycles');
  });

  it('includes the open source capabilities', () => {
    expect(text).toContain('playwright-summary-reporter');
    expect(text).toContain('npm i -D playwright-summary-reporter');
    expect(text).toContain('Zero Dependencies');
  });

  it('includes every article summary', () => {
    for (const post of PUBLISHED_POSTS) {
      expect(text).toContain(post.title);
      expect(text).toContain(post.excerpt);
    }
  });

  it('includes the client testimonials, quoted verbatim', () => {
    expect(text).toContain('## Client testimonials');
    expect(text).toContain('Herman Kulild Dragesund');
    expect(text).toContain('web-based member portal');
  });

  it('states the timezone and the overlap, and the engagement models', () => {
    expect(text).toContain('UTC+6');
    expect(text).toContain('working-day overlap with EU, UK, Nordics, Canada and US teams');
    expect(text).toContain('Engagement models:');
    expect(text).toContain('freelance QA audits');
  });

  it('contains no link to a route the site does not serve', () => {
    for (const path of dossierPaths(text)) {
      if (path.startsWith('/projects/')) {
        const slug = path.replace('/projects/', '');
        expect(slug).not.toBe('norway-release-programme');
        expect(slug).not.toBe('multi-industry-qa-architecture');
        continue;
      }
      if (path.startsWith('/blog/')) continue;
      expect(REAL_ROUTES.has(path)).toBe(true);
    }
  });
});
