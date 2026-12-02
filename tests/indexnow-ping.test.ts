// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * The IndexNow build hook.
 *
 * This script runs on every Vercel build, so two properties matter and
 * neither is obvious from reading it:
 *
 *   1. It must not ping from a local build. A local `npm run build`
 *      would otherwise tell every IndexNow-participating crawler that
 *      the site changed, which is both a lie and a crawl-budget burn.
 *
 *   2. It must never fail the build. The site is already built and the
 *      URLs will be crawled regardless; failing a deployment over a
 *      notification turns a non-event into a rollback.
 *
 * The third property — that the URL list comes from the live sitemap
 * rather than a hard-coded array — is asserted through the canonical
 * script, which is the one that actually builds the payload.
 */
const SCRIPT = readFileSync(
  join(process.cwd(), 'scripts', 'indexnow-ping.mjs'),
  'utf8',
);

describe('the IndexNow build hook', () => {
  it('skips when the build is not running on Vercel', () => {
    expect(SCRIPT).toMatch(/if \(!process\.env\.VERCEL\)/);
    expect(SCRIPT).toContain('skipped (not a Vercel build)');
  });

  it('exits zero even when the ping fails', () => {
    // The build must not fail over a notification.
    expect(SCRIPT).toMatch(/process\.exit\(0\);/);
    expect(SCRIPT).toContain('non-fatal');
  });

  it('delegates to the canonical ping script rather than duplicating it', () => {
    // Two copies of this job is how the hard-coded URL list drifted in
    // the first place. There is one implementation now.
    expect(SCRIPT).toContain('ping-indexnow.mjs');
  });

  it('does not hard-code a URL list', () => {
    // The payload is built from the sitemap, so no literal array of
    // URLs appears here. The old script had one, and it drifted: it
    // pinged `/#about` and `/#skills` — section IDs that no longer
    // exist on the homepage — and omitted every article page.
    expect(SCRIPT).not.toMatch(/urlList:\s*\[/);
    expect(SCRIPT).not.toMatch(/`\$\{BASE_URL\}\/#/);
    expect(SCRIPT).not.toMatch(/const URL_LIST/);
  });
});

describe('the canonical ping script', () => {
  const CANONICAL = readFileSync(
    join(process.cwd(), 'scripts', 'ping-indexnow.mjs'),
    'utf8',
  );

  it('reads the URL list from the live sitemap', () => {
    expect(CANONICAL).toContain('/sitemap.xml');
    expect(CANONICAL).toContain('<loc>');
  });

  it('resolves the key from the environment or the public directory', () => {
    expect(CANONICAL).toContain('process.env.INDEXNOW_KEY');
    expect(CANONICAL).toContain('public');
  });

  it('refuses to guess when the public directory holds more than one key', () => {
    // Two key files means the served key and the submitted key can
    // disagree, which produces a 403 that is hard to diagnose.
    expect(CANONICAL).toContain('Expected exactly one IndexNow key');
  });
});
