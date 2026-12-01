import { describe, it, expect } from 'vitest';
import { routeOpenGraph, OG_IMAGE } from './open-graph';

/**
 * `Metadata['openGraph']` and `Metadata['twitter']` are unions — the
 * object form and the string form — so the fields cannot be read
 * without narrowing first. These helpers pick the object branch and
 * return it as a plain record, which is what the assertions below
 * actually read.
 */
type OgBlock = Record<string, unknown>;
type TwBlock = Record<string, unknown>;

function openGraphOf(metadata: {
  openGraph?: unknown;
}): OgBlock {
  const og = metadata.openGraph;
  if (!og || typeof og !== 'object') {
    throw new Error('expected an object openGraph block');
  }
  return og as OgBlock;
}

function twitterOf(metadata: { twitter?: unknown }): TwBlock {
  const tw = metadata.twitter;
  if (!tw || typeof tw !== 'object') {
    throw new Error('expected an object twitter block');
  }
  return tw as TwBlock;
}

/**
 * The route social-card builder.
 *
 * Next.js replaces `metadata.openGraph` rather than merging it across
 * the layout and a page. A page that declares its own OpenGraph title
 * and description silently drops the layout's `openGraph.images` — so
 * the route shared as a bare link with no preview image.
 *
 * These tests pin the shape so no route can lose its social card.
 */

describe('routeOpenGraph', () => {
  it('gives the root route the bare origin as its URL', () => {
    // No trailing slash — the same string the canonical tag carries
    // and the same string the sitemap lists.
    const openGraph = openGraphOf(
      routeOpenGraph({
        path: '/',
        title: 'Title',
        description: 'Description',
      }),
    );
    expect(openGraph.url).toBe('https://salekin-dev.vercel.app');
  });

  it('gives a sub-route an absolute URL', () => {
    const openGraph = openGraphOf(
      routeOpenGraph({
        path: '/blog/some-post',
        title: 'Title',
        description: 'Description',
      }),
    );
    expect(openGraph.url).toBe('https://salekin-dev.vercel.app/blog/some-post');
  });

  it('always includes the site social card', () => {
    // The part that was being dropped. Every route that declares its
    // own OpenGraph title must still carry the image.
    const metadata = routeOpenGraph({
      path: '/blog',
      title: 'Title',
      description: 'Description',
    });
    const openGraph = openGraphOf(metadata);
    const twitter = twitterOf(metadata);
    const images = openGraph.images as
      | { url: string; width: number; height: number; alt: string }[]
      | undefined;
    expect(images).toHaveLength(1);
    expect(images?.[0]?.url).toBe(OG_IMAGE.url);
    expect(images?.[0]?.width).toBe(1200);
    expect(images?.[0]?.height).toBe(630);
    expect(images?.[0]?.alt).toBe(OG_IMAGE.alt);
    expect(twitter.images).toEqual([OG_IMAGE.url]);
  });

  it('includes the social card for every route shape', () => {
    for (const path of [
      '/',
      '/about',
      '/resume',
      '/projects',
      '/projects/rs-sjoliv',
      '/blog',
      '/blog/playwright-fixtures-that-scale',
    ]) {
      const openGraph = openGraphOf(
        routeOpenGraph({
          path,
          title: 'Title',
          description: 'Description',
        }),
      );
      expect(openGraph.images).toBeDefined();
      expect((openGraph.images as unknown[]).length).toBeGreaterThan(0);
    }
  });

  it('overrides the site card with a page-specific image', () => {
    const metadata = routeOpenGraph({
      path: '/projects/rs-sjoliv',
      title: 'RS Sjoliv',
      description: 'Description',
      image: '/uploads/rs-sjoliv.png',
    });
    const openGraph = openGraphOf(metadata);
    const twitter = twitterOf(metadata);
    const images = openGraph.images as { url: string; alt: string }[];
    expect(images).toHaveLength(1);
    expect(images[0]?.url).toBe('/uploads/rs-sjoliv.png');
    expect(images[0]?.alt).toBe('RS Sjoliv');
    expect(twitter.images).toEqual(['/uploads/rs-sjoliv.png']);
  });

  it('defaults the type to website', () => {
    const openGraph = openGraphOf(
      routeOpenGraph({
        path: '/about',
        title: 'Title',
        description: 'Description',
      }),
    );
    expect(openGraph.type).toBe('website');
  });

  it('carries the article fields only when supplied', () => {
    const article = openGraphOf(
      routeOpenGraph({
        path: '/blog/post',
        title: 'Title',
        description: 'Description',
        type: 'article',
        publishedTime: '2026-02-18',
        authors: ['https://salekin-dev.vercel.app/#person'],
      }),
    );
    expect(article.type).toBe('article');
    expect(article.publishedTime).toBe('2026-02-18');
    expect(article.authors).toEqual([
      'https://salekin-dev.vercel.app/#person',
    ]);

    const plain = openGraphOf(
      routeOpenGraph({
        path: '/about',
        title: 'Title',
        description: 'Description',
      }),
    );
    expect(plain.publishedTime).toBeUndefined();
    expect(plain.authors).toBeUndefined();
  });

  it('keeps the og:title, og:description and twitter card in sync', () => {
    const metadata = routeOpenGraph({
      path: '/blog',
      title: 'QA Engineering Notes',
      description: 'Engineering notes on Playwright.',
    });
    const openGraph = openGraphOf(metadata);
    const twitter = twitterOf(metadata);
    expect(openGraph.title).toBe('QA Engineering Notes');
    expect(openGraph.description).toBe('Engineering notes on Playwright.');
    expect(twitter.title).toBe(openGraph.title);
    expect(twitter.description).toBe(openGraph.description);
    expect(twitter.card).toBe('summary_large_image');
  });
});
