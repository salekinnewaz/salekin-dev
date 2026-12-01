/**
 * The data behind the interactive reporter playground.
 *
 * The playground lets a visitor drive the reporter through three
 * realistic CI scenarios and see the exact Markdown it would write to
 * `GITHUB_STEP_SUMMARY` — the same format the real
 * `playwright-summary-reporter` emits.
 *
 * These are *simulated* runs, and the UI says so. The spec names,
 * test titles and timings are drawn from the real suites described in
 * the case studies; the pass/fail counts are scenario fixtures, not
 * measurements of a live run.
 */

/** One browser's results within a run. */
export type BrowserResult = {
  /** The Playwright project name — the browser. */
  browser: string;
  /** Tests that passed. */
  passed: number;
  /** Tests that failed. */
  failed: number;
  /** Tests that were skipped or did not run. */
  skipped: number;
  /** Wall-clock duration, in seconds. */
  duration: number;
};

/** A failing spec within a run. */
export type FailedSpec = {
  /** The spec file. */
  file: string;
  /** The test title. */
  title: string;
  /** How long it took before failing. */
  duration: number;
  /** The assertion message. */
  error: string;
};

/** One CI scenario the playground can replay. */
export type CiPreset = {
  /** Stable key — React key and preset id. */
  id: string;
  /** The preset's display name. */
  label: string;
  /** One-line description of what the scenario demonstrates. */
  summary: string;
  /** The overall run status. */
  status: 'passed' | 'failed';
  /** Per-browser results. */
  browsers: readonly BrowserResult[];
  /** The failing specs, when the run failed. */
  failedSpecs?: readonly FailedSpec[];
  /** Total wall-clock duration in seconds. */
  totalDuration: number;
  /** The AI debug prompt shown when the toggle is on. */
  aiDebugPrompt?: string;
};

/** The three scenarios. */
export const CI_PRESETS: readonly CiPreset[] = [
  {
    id: 'all-green',
    label: 'All Green',
    summary:
      'A clean run across three browsers — what a passing pipeline actually looks like.',
    status: 'passed',
    totalDuration: 92,
    browsers: [
      { browser: 'Chromium', passed: 48, failed: 0, skipped: 0, duration: 41 },
      { browser: 'WebKit', passed: 48, failed: 0, skipped: 0, duration: 53 },
      { browser: 'Mobile Safari', passed: 32, failed: 0, skipped: 0, duration: 38 },
    ],
  },
  {
    id: 'flaky-mobile-safari',
    label: 'Flaky Mobile Safari Checkout',
    summary:
      'A checkout spec that fails on one browser only — the case that makes a browser matrix worth reading.',
    status: 'failed',
    totalDuration: 118,
    browsers: [
      { browser: 'Chromium', passed: 48, failed: 0, skipped: 0, duration: 44 },
      { browser: 'WebKit', passed: 48, failed: 0, skipped: 0, duration: 51 },
      { browser: 'Mobile Safari', passed: 30, failed: 2, skipped: 0, duration: 62 },
    ],
    failedSpecs: [
      {
        file: 'tests/checkout.spec.ts',
        title: 'completes a booking',
        duration: 12.4,
        error:
          "TimeoutError: locator.click: Timeout 10000ms exceeded — waited for getByRole('button', { name: 'Confirm' })",
      },
      {
        file: 'tests/checkout.spec.ts',
        title: 'rejects an expired promo code',
        duration: 8.1,
        error:
          "TimeoutError: locator.fill: Timeout 10000ms exceeded — waited for getByTestId('promo')",
      },
    ],
    aiDebugPrompt: `Two specs in tests/checkout.spec.ts fail only on the Mobile Safari project.

Observed:
  - "completes a booking" — click on the Confirm button times out at 10s.
  - "rejects an expired promo code" — fill on the promo field times out at 10s.
  - Both pass on Chromium and WebKit.
  - The failure is in the first interaction with the page in each spec.

Hypotheses to check, in order:
  1. The page has not finished hydrating before the first interaction on
     Mobile Safari. Both specs interact immediately after goto().
  2. The promo field is conditionally rendered and is absent on a
     narrower viewport.
  3. A sticky element intercepts the click, so the element is present
     but never receives the pointer event.

For each hypothesis, state the specific evidence that would confirm or
rule it out, and the smallest change to the spec that would make the
failure diagnostic rather than a bare timeout.`,
  },
  {
    id: 'api-500-regression',
    label: 'API 500 Regression',
    summary:
      'A contract check catches a 500 before a browser does — the pipeline failing for the right reason.',
    status: 'failed',
    totalDuration: 76,
    browsers: [
      { browser: 'Chromium', passed: 46, failed: 2, skipped: 0, duration: 39 },
      { browser: 'WebKit', passed: 46, failed: 2, skipped: 0, duration: 44 },
      { browser: 'Mobile Safari', passed: 30, failed: 2, skipped: 0, duration: 51 },
    ],
    failedSpecs: [
      {
        file: 'tests/member-status.spec.ts',
        title: 'membership status is internally consistent',
        duration: 3.8,
        error:
          'Error: expect(res.status()).toBe(200)\n  Expected: 200\n  Received: 500',
      },
      {
        file: 'tests/contract/member-schema.spec.ts',
        title: 'GET /api/members/:id matches the Member schema',
        duration: 1.2,
        error:
          'Error: schema drift — response.body does not match the "Member" schema',
      },
    ],
    aiDebugPrompt: `The member portal returns 500 for GET /api/members/:id and the response
body no longer matches the "Member" schema in the Swagger contract.

What is known:
  - The failure is server-side, not in the test — the request never
    reaches the assertion on the schema.
  - Two specs fail for the same reason: the API contract check and the
    E2E spec that reads member state through the API.
  - The contract check fails on the schema, so the drift is in the
    response shape, not only in the status code.

Tasks:
  1. Draft the defect report for Azure Boards: title, steps to
     reproduce, actual vs expected, and the environment. Keep the
     reproduction context in the description — do not reference a
     screenshot.
  2. List the checks that should be tightened so this class of drift
     fails in the contract suite rather than in the E2E suite.
  3. Flag whether the schema drift and the 500 are one bug or two, and
     what evidence would settle it.`,
  },
] as const;

/** The toggles that change what the playground renders. */
export type PlaygroundToggleId =
  | 'show-ai-prompt'
  | 'group-by-browser'
  | 'include-slowest-specs';

/** One toggle, with its label and description. */
export type PlaygroundToggle = {
  /** Stable key. */
  id: PlaygroundToggleId;
  /** The visible label. */
  label: string;
  /** A short explanation shown under the label. */
  description: string;
  /** Whether the toggle is on by default. */
  defaultOn: boolean;
};

/** The three toggles. */
export const PLAYGROUND_TOGGLES: readonly PlaygroundToggle[] = [
  {
    id: 'show-ai-prompt',
    label: 'Show AI Debug Prompt',
    description:
      'The prompt that turns a failed spec into a triage plan.',
    defaultOn: false,
  },
  {
    id: 'group-by-browser',
    label: 'Group by Browser',
    description:
      'Break the totals down per browser instead of as a single figure.',
    defaultOn: true,
  },
  {
    id: 'include-slowest-specs',
    label: 'Include Slowest Specs',
    description:
      'Add the five slowest specs to the summary.',
    defaultOn: false,
  },
] as const;

/**
 * The slowest specs shown when the "Include Slowest Specs" toggle is
 * on. These are the same specs the live runner in the hero terminal
 * uses, with timings that match the durations shown there.
 */
export const SLOWEST_SPECS = [
  {
    file: 'tests/iot.spec.ts',
    title: 'telemetry + MOB alert',
    duration: 6.0,
  },
  {
    file: 'tests/checkout.spec.ts',
    title: 'completes a booking',
    duration: 4.1,
  },
  {
    file: 'tests/auth.spec.ts',
    title: 'SSO redirect & session restore',
    duration: 3.0,
  },
  {
    file: 'tests/membership.api.spec.ts',
    title: 'RS Sjoliv member status',
    duration: 2.4,
  },
  {
    file: 'tests/member-status.spec.ts',
    title: 'membership status is internally consistent',
    duration: 1.7,
  },
] as const;

/**
 * Look up a preset by id.
 */
export function getPreset(id: string): CiPreset {
  return CI_PRESETS.find((p) => p.id === id) ?? CI_PRESETS[0]!;
}
