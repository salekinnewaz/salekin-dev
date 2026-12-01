import type { MetadataRoute } from 'next';

/**
 * The web app manifest — what makes the site installable as a PWA.
 *
 * Mirrors the pattern of `app/robots.ts` and `app/sitemap.ts`: a
 * metadata route that Next renders to `/manifest.webmanifest`.
 *
 * The icons are real, correctly-sized PNGs served by the dynamic icon
 * route in `app/icon.tsx` — `/icon/192` and `/icon/512`. (A single
 * static `app/icon.png` would only ever be one size, and upscaling a
 * 64×64 favicon to 512×512 is visibly soft. The `?s=` query parameter
 * is NOT a Next feature for file-convention icons; it is ignored.)
 *
 * `theme_color` and `background_color` are the dark surface colour
 * (`#07070a`), the same value the viewport export uses for the dark
 * theme — so the installed window chrome matches the site.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Md Salekin Newaz — Senior Software QA Engineer',
    short_name: 'Salekin Newaz',
    description:
      'Portfolio of Md Salekin Newaz — Senior Software QA Engineer at Brain Station 23, ISTQB® Certified. Playwright automation, AI-driven QA, projects and case studies.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait-primary',
    background_color: '#07070a',
    theme_color: '#07070a',
    categories: ['portfolio', 'productivity', 'developer'],
    icons: [
      {
        src: '/icon/192',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icon/512',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icon/512',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: '/apple-icon.png',
        sizes: '180x180',
        type: 'image/png',
        purpose: 'any',
      },
    ],
  };
}
