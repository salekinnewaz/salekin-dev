// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { REVALIDATE_SECONDS } from './revalidate';

/**
 * Every static page must declare the revalidation window explicitly.
 *
 * Next.js 15 defaults a static route to revalidating every 3600
 * seconds, so a missing export does not change today's behaviour. It
 * does change what a reader of the code believes, and it leaves the
 * page one framework-default change away from being re-rendered on
 * every request. The export is the contract; these assertions are
 * the enforcement.
 *
 * The value must be a LITERAL, not the imported constant: Next.js
 * reads segment config by static analysis and cannot resolve an
 * imported identifier (the build fails with "Unknown identifier
 * REVALIDATE_SECONDS"). So the literal is duplicated in each route
 * file, and THIS test is what keeps the copies honest — it fails if a
 * route's literal and `REVALIDATE_SECONDS` ever disagree.
 */

const STATIC_ROUTES = [
  { name: '/', module: () => import('../../app/page') },
  { name: '/about', module: () => import('../../app/about/page') },
  { name: '/blog', module: () => import('../../app/blog/page') },
  { name: '/blog/[slug]', module: () => import('../../app/blog/[slug]/page') },
  { name: '/projects', module: () => import('../../app/projects/page') },
  {
    name: '/projects/[slug]',
    module: () => import('../../app/projects/[slug]/page'),
  },
  { name: '/resume', module: () => import('../../app/resume/page') },
];

describe('static route revalidation', () => {
  for (const route of STATIC_ROUTES) {
    it(`${route.name} declares the revalidation window`, async () => {
      const mod = await route.module();
      expect(mod.revalidate).toBe(REVALIDATE_SECONDS);
    });
  }
});
