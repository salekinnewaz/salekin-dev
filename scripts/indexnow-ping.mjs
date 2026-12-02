#!/usr/bin/env node
// scripts/indexnow-ping.mjs
//
// Pings IndexNow (api.indexnow.org) after every production build.
// IndexNow is supported by Bing, Yandex and, increasingly, by Google —
// it is the supported no-auth replacement for the long-dead
// google.com/ping and bing.com/ping endpoints.
//
// This is the build hook. It does one thing the manual script does
// not: it no-ops unless the build is actually running on Vercel, so a
// local `npm run build` never pings the production site.
//
//   - VERCEL=1: pings the deployed site.
//   - Otherwise: no-op.
//
// The URL list, the key discovery and the API call all live in
// scripts/ping-indexnow.mjs, which this delegates to. They used to be
// two separate implementations, and the build-hook copy had drifted:
// it pinged a hard-coded list that included `/#about` and `/#skills`
// (section IDs that no longer exist on the homepage) and omitted
// `/resume`, `/blog` and every article and case-study page. Two copies
// of one job is how that happened, so there is now one.
//
// Required env:
//   INDEXNOW_KEY — the 32-char hex key. The same key must be served at
//                  ${host}/${INDEXNOW_KEY}.txt (already done via
//                  public/${INDEXNOW_KEY}.txt).
//
// Spec: https://www.indexnow.org/key-explained

import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

if (!process.env.VERCEL) {
  console.log('• indexnow-ping: skipped (not a Vercel build)');
  process.exit(0);
}

/**
 * Run the canonical ping script as a child process.
 *
 * A child process rather than an import, because that script runs its
 * work at module top level and calls `process.exit` — importing it
 * would exit this script too, before it could report the outcome.
 */
function runPing() {
  return new Promise((resolve) => {
    const child = spawn(
      process.execPath,
      [join(ROOT, 'scripts', 'ping-indexnow.mjs')],
      {
        stdio: 'inherit',
        env: {
          ...process.env,
          // The build knows the deployment URL. The manual script
          // defaults to the production host, which is right for a
          // manual run and wrong for a preview deployment.
          SITE_URL:
            process.env.SITE_URL ??
            (process.env.VERCEL_PROJECT_PRODUCTION_URL
              ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
              : 'https://salekin-dev.vercel.app'),
        },
      },
    );
    child.on('close', (code) => resolve(code ?? 1));
    child.on('error', () => resolve(1));
  });
}

const code = await runPing();

// A failed ping must never fail the deployment. The site is already
// built and the URLs will be crawled anyway; failing the build over a
// notification would turn a non-event into a rollback.
if (code !== 0) {
  console.error('• indexnow-ping: the ping did not succeed (non-fatal)');
}
process.exit(0);
