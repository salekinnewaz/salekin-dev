import { defineConfig, devices } from '@playwright/test';

/**
 * Playwright configuration for the portfolio's own quality gate.
 *
 * The suite is deliberately self-hosting: this site is the proof of
 * work, so the portfolio tests itself with the same toolchain it
 * documents — Playwright, driven by the author's own
 * `playwright-summary-reporter`, which writes the run straight into
 * the GitHub Actions Job Summary.
 *
 * The web server is started by Playwright itself (`webServer`), so
 * `pnpm qa:gate` is the only command a contributor needs. The build
 * runs first because the suite asserts on the production output
 * (static generation, real metadata, real cache headers) — testing a
 * dev server would not exercise the paths that actually ship.
 */

const PORT = Number(process.env.QA_GATE_PORT ?? 3210);
const BASE_URL = process.env.QA_GATE_BASE_URL ?? `http://127.0.0.1:${PORT}`;

/**
 * The suite must not run against a server the author forgot to stop.
 * `reuseExistingServer` is false in CI (where nothing else is running)
 * and true locally, so a developer's already-running dev server is
 * reused instead of fighting over the port.
 */
export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',

  // A portfolio site is small. Four workers is plenty and keeps CI
  // minutes down; more only adds flake from parallel resource
  // contention.
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  timeout: 30_000,
  expect: { timeout: 7_000 },

  reporter: [
    ['list'],
    [
      'playwright-summary-reporter',
      {
        outputFile: 'playwright-summary.md',
        title: 'Portfolio Quality Gate',
      },
    ],
  ],

  use: {
    baseURL: BASE_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'off',
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],

  webServer: {
    command: `pnpm exec next start -p ${PORT}`,
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    stdout: 'pipe',
    stderr: 'pipe',
  },
});
