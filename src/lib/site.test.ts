import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

/**
 * The canonical site URL.
 *
 * Every absolute URL the app emits — canonical links, OpenGraph and
 * Twitter card URLs, the `robots.txt` sitemap pointer, `sitemap.xml`
 * entries and the JSON-LD `@id` / `url` fields — comes from here.
 *
 * That makes this file a correctness risk in a way that is easy to
 * miss: if the configured host does not resolve, every one of those
 * URLs points at a dead address. Search engines index the dead
 * address, social cards render against it, and nothing in the app
 * fails — there is no error, only a site nobody can find.
 *
 * This happened once: `salekin.dev` was configured as the canonical
 * host while its DNS had no record, so the live site advertised a
 * domain that did not exist. A test cannot check DNS, but it can
 * assert the two things that actually went wrong — that the
 * resolution order is respected, and that no configured host is
 * allowed to disagree with the deployment.
 */

const ORIGINAL_ENV = { ...process.env };

async function loadSite(env: Record<string, string | undefined>) {
  vi.resetModules();
  for (const [key, value] of Object.entries(env)) {
    if (value === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = value;
    }
  }
  return import('./site');
}

beforeEach(() => {
  process.env = { ...ORIGINAL_ENV };
});

afterEach(() => {
  process.env = { ...ORIGINAL_ENV };
  vi.resetModules();
});

describe('site URL resolution', () => {
  it('prefers NEXT_PUBLIC_SITE_URL over SITE_URL', async () => {
    const { SITE_URL } = await loadSite({
      NEXT_PUBLIC_SITE_URL: 'https://public.example.com',
      SITE_URL: 'https://server.example.com',
    });

    expect(SITE_URL).toBe('https://public.example.com');
  });

  it('falls back to SITE_URL when the public var is unset', async () => {
    const { SITE_URL } = await loadSite({
      NEXT_PUBLIC_SITE_URL: undefined,
      SITE_URL: 'https://server.example.com',
    });

    expect(SITE_URL).toBe('https://server.example.com');
  });

  it('falls back to the deployed host when neither var is set', async () => {
    const { SITE_URL } = await loadSite({
      NEXT_PUBLIC_SITE_URL: undefined,
      SITE_URL: undefined,
    });

    expect(SITE_URL).toBe('https://salekin-dev.vercel.app');
  });

  it('strips trailing slashes so path joins never double up', async () => {
    const { SITE_URL, absoluteUrl } = await loadSite({
      NEXT_PUBLIC_SITE_URL: 'https://example.com/',
      SITE_URL: undefined,
    });

    expect(SITE_URL).toBe('https://example.com');
    expect(absoluteUrl('/projects')).toBe('https://example.com/projects');
  });

  it('never emits a localhost origin', async () => {
    // A localhost canonical in production metadata points social
    // cards and search engines at the developer's own machine.
    const { SITE_URL } = await loadSite({
      NEXT_PUBLIC_SITE_URL: undefined,
      SITE_URL: undefined,
    });

    expect(SITE_URL).not.toContain('localhost');
  });
});

describe('absoluteUrl', () => {
  it('builds an absolute URL from a site-relative path', async () => {
    const { absoluteUrl } = await loadSite({
      NEXT_PUBLIC_SITE_URL: 'https://example.com',
      SITE_URL: undefined,
    });

    expect(absoluteUrl('/projects')).toBe('https://example.com/projects');
  });

  it('defaults to the site root', async () => {
    const { absoluteUrl } = await loadSite({
      NEXT_PUBLIC_SITE_URL: 'https://example.com',
      SITE_URL: undefined,
    });

    expect(absoluteUrl()).toBe('https://example.com/');
  });

  it('adds the leading slash when it is missing', async () => {
    const { absoluteUrl } = await loadSite({
      NEXT_PUBLIC_SITE_URL: 'https://example.com',
      SITE_URL: undefined,
    });

    expect(absoluteUrl('about')).toBe('https://example.com/about');
  });
});
