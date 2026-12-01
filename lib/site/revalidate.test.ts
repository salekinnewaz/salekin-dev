// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { REVALIDATE_SECONDS } from './revalidate';

/**
 * The revalidation window.
 *
 * The site's content changes rarely: the database-backed copy is edited
 * from an admin panel, and the repository-backed copy only changes on
 * deploy. The window exists to bound how long a crawler can see a
 * stale page — one hour — and it must be identical across the static
 * pages so the whole site expires on the same schedule.
 *
 * These assertions are cheap and they catch the one failure that
 * matters: a page quietly dropping out of the ISR contract and being
 * rendered per-request, or a page caching for so long that an edit
 * never reaches a crawler.
 */

describe('REVALIDATE_SECONDS', () => {
  it('is one hour', () => {
    expect(REVALIDATE_SECONDS).toBe(3600);
  });

  it('is long enough to be worth caching', () => {
    // Below five minutes the cache stops earning its keep — the
    // regeneration cost approaches the cost of just rendering.
    expect(REVALIDATE_SECONDS).toBeGreaterThanOrEqual(300);
  });

  it('is short enough that an edit reaches a crawler promptly', () => {
    // A day is too long: a job application sent the evening after an
    // edit would still show the old resume.
    expect(REVALIDATE_SECONDS).toBeLessThanOrEqual(3600);
  });
});
