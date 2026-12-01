// @vitest-environment node
import { describe, it, expect, vi } from 'vitest';

/**
 * The Content-Security-Policy.
 *
 * The analytics scripts are the reason this file exists. Both
 * `@vercel/analytics` and `@vercel/speed-insights` inject a `<script>`
 * at runtime, and the browser's reaction to a blocked script is
 * silence — the page works, the console logs "Failed to load script
 * ... check if any ad blockers are enabled", and the dashboard simply
 * never receives an event. Nothing fails. The metric is just missing,
 * and nobody notices for weeks.
 *
 * The two environments load from DIFFERENT hosts, which is the trap:
 *
 *   production  → /_vercel/insights/script.js         (same origin)
 *   development → https://va.vercel-scripts.com/...   (remote host)
 *
 * `'self'` covers production. It does not cover development, and a
 * policy that only lists `'self'` silently kills local analytics.
 */

/**
 * `next.config.ts` computes `isDev` at module scope, so each
 * environment needs its own module instance. `vi.resetModules()` plus
 * a dynamic import gives each import a fresh evaluation.
 */
async function cspHeader(nodeEnv: string): Promise<string> {
  const mutable = process.env as Record<string, string | undefined>;
  const original = mutable.NODE_ENV;
  mutable.NODE_ENV = nodeEnv;
  try {
    vi.resetModules();
    const config = (await import('../../next.config')).default;
    const headers = await config.headers!();
    const entry = headers.find((h) => h.source === '/:path*');
    const csp = entry?.headers.find(
      (h) => h.key === 'Content-Security-Policy',
    );
    return csp?.value ?? '';
  } finally {
    mutable.NODE_ENV = original;
    vi.resetModules();
  }
}

describe('Content-Security-Policy', () => {
  it('allows the Vercel script host in development', async () => {
    const csp = await cspHeader('development');

    // The dev build of BOTH packages loads from this host. Without it
    // the browser blocks the scripts and the analytics events never
    // fire — silently.
    expect(csp).toContain('https://va.vercel-scripts.com');
    expect(csp).toMatch(/script-src[^;]*https:\/\/va\.vercel-scripts\.com/);
    expect(csp).toMatch(/connect-src[^;]*https:\/\/va\.vercel-scripts\.com/);
  });

  it('keeps the production policy on same-origin scripts only', async () => {
    const csp = await cspHeader('production');

    // Production serves both scripts from the same origin, so the
    // remote host is not needed — and not allowing it keeps the
    // production policy tight.
    expect(csp).not.toContain('va.vercel-scripts.com');
    expect(csp).toContain("script-src 'self' 'unsafe-inline'");
  });

  it('keeps the production connect-src locked to self', async () => {
    const csp = await cspHeader('production');
    expect(csp).toContain("connect-src 'self'");
  });

  it('always forbids framing and restricts form actions', async () => {
    for (const nodeEnv of ['development', 'production']) {
      const csp = await cspHeader(nodeEnv);
      expect(csp).toContain("frame-ancestors 'none'");
      expect(csp).toContain("form-action 'self'");
      expect(csp).toContain("base-uri 'self'");
    }
  });
});
