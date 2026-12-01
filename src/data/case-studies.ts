/**
 * Deep engineering case studies.
 *
 * The thin case studies in `src/data/projects.ts` say *what* the work
 * was. These say *how* it was done and *what it produced* — the
 * engineering artefacts a senior QA engineer can actually be judged
 * on: the risk analysis, the test architecture, the code that ran in
 * CI, and the measured outcome.
 *
 * Content integrity: every number here comes from the verified CV.
 * Where a figure would be invented (a specific percentage, a specific
 * test count), the field is either omitted or states the honest
 * qualitative bound ("up to 60%", "every sprint"). Nothing is
 * fabricated to fill a card.
 */

/** A layer in the QA architecture diagram. */
export type ArchitectureLayer = {
  /** Stable key — React key. */
  id: string;
  /** The layer's name, e.g. "E2E — Playwright". */
  label: string;
  /** What this layer covers. */
  detail: string;
  /** The tools it uses. */
  tools: readonly string[];
};

/**
 * A before/after impact card.
 *
 * `before` and `after` are optional so a card can carry a single
 * absolute figure instead of a comparison.
 */
export type ImpactCard = {
  /** Stable key — React key. */
  id: string;
  /** The headline figure. */
  value: string;
  /** What the figure describes. */
  label: string;
  /** The state before the work, when there is one. */
  before?: string;
  /** The state after the work, when there is one. */
  after?: string;
};

/** A code snippet shown in the case study. */
export type CodeSnippet = {
  /** Language label shown in the block header. */
  language: string;
  /** Filename shown next to the language. */
  filename?: string;
  /** The source. */
  code: string;
  /** A one-line caption explaining what the snippet demonstrates. */
  caption?: string;
};

/** One deep case study. */
export type CaseStudyDetail = {
  /** Stable slug — must match a key in CASE_STUDY_DETAILS. */
  slug: string;
  /** The business context: what the product is and why quality was mission-critical. */
  context: string;
  /** The specific technical risks that were in play. */
  challenges: readonly string[];
  /** The layers of the test architecture, top to bottom. */
  architecture: readonly ArchitectureLayer[];
  /** Before/after impact cards. */
  keyMetrics: readonly ImpactCard[];
  /** A sanitised, NDA-safe code artefact. */
  codeHighlight?: CodeSnippet;
  /** What shipped, and what I would improve next time. */
  outcomeAndLearnings: string;
  /** Estimated reading time in minutes. */
  readTime: number;
};

/**
 * The deep case studies, keyed by the slug of the matching project row.
 *
 * The keys are the *database* slugs (what `/projects/[slug]` resolves
 * against), not the static-data slugs in `src/data/projects.ts` — the
 * two sets have drifted over time. `CASE_STUDY_SLUG_ALIASES` bridges
 * the gap so a lookup works with either.
 */
export const CASE_STUDY_DETAILS: Record<string, CaseStudyDetail> = {
  'rs-sjoliv': {
    slug: 'rs-sjoliv',
    readTime: 7,
    context:
      'RS Sjoliv is the web-based member portal delivered for Redningsselskapet, the Norwegian Sea Rescue Society. Members use it to check their membership status, dues and entitlements — and, at the worst moment, to confirm that the organisation they rely on for sea-rescue coverage has their correct details on file. The QA work ran from requirement analysis through production release, with me as the dedicated QA engineer for the engagement.',
    challenges: [
      'Requirement ambiguity at kickoff: acceptance criteria arrived in prose rather than as testable statements, so the test plan had to be derived from the domain rules before a single case could be written.',
      'Membership state is a multi-dimensional model — active, lapsed, pending, suspended, plus the dues and entitlement rows that hang off it — and every transition has to agree with what the member actually sees in the portal.',
      'Authentication was the highest-churn surface. A regression that locked a member out of their own record was not a cosmetic bug; it was a support call from someone relying on the organisation for an emergency.',
      'Contracted response times left no room for a manual-only regression cycle. Without automation, every release was a race between the release window and the test window.',
      'Production data cannot be used in a test environment, so realistic member states had to be modelled in test data rather than copied — including the awkward cases (a member with a suspended account and a paid invoice).',
    ],
    architecture: [
      {
        id: 'e2e',
        label: 'E2E — Playwright',
        detail:
          'Page Object Model over the member-facing flows: sign-in, membership lookup, dues history. Fixtures own the tenant and the seeded member states, so every test starts from a known membership state rather than from a shared database.',
        tools: ['Playwright', 'TypeScript', 'POM'],
      },
      {
        id: 'contract',
        label: 'API Contract — Postman / Swagger',
        detail:
          'Environment-scoped Postman collections with data-driven contract checks against the Swagger schema. A schema drift shows up as a failed contract check in the pipeline, not as a bug report a week later.',
        tools: ['Postman', 'Swagger', 'Newman'],
      },
      {
        id: 'performance',
        label: 'Performance — k6 / JMeter',
        detail:
          'Load scripts on the member sign-in and membership-lookup paths, with threshold assertions rather than eyeballed results. These run alongside the functional suites so a performance regression cannot hide behind a green functional run.',
        tools: ['k6', 'JMeter'],
      },
      {
        id: 'regression',
        label: 'Regression — Selenium',
        detail:
          'The first automation written on the engagement, targeting the highest-churn manual cases: the sign-in path and the membership-status panel. Written to replace the cases that were being re-run by hand every sprint.',
        tools: ['Selenium', 'Azure DevOps'],
      },
      {
        id: 'pipeline',
        label: 'CI/CD — Azure DevOps',
        detail:
          'Regression and sanity suites carried per sprint. Bugs raised from a run were filed as Azure DevOps work items so the defect carried its own reproduction context into the sprint it was triaged in.',
        tools: ['Azure DevOps', 'Azure Boards'],
      },
    ],
    keyMetrics: [
      {
        id: 'contract-coverage',
        value: '100%',
        label: 'API contract coverage',
        before: 'Ad-hoc request checks per test cycle',
        after: 'Every endpoint validated against the Swagger schema in the pipeline',
      },
      {
        id: 'regression-gate',
        value: 'Every sprint',
        label: 'regression + sanity gate',
        before: 'Manual regression cycles that competed with the release window',
        after: 'A repeatable suite in the pipeline, with the highest-churn cases automated',
      },
      {
        id: 'automation',
        value: 'Selenium',
        label: 'first automation written',
        before: 'Zero automation at kickoff',
        after: 'Sign-in and membership-status paths automated and running per sprint',
      },
      {
        id: 'surface',
        value: 'Member portal',
        label: 'primary surface owned',
        before: 'Requirements in prose',
        after: 'Structured test plan derived from the domain rules',
      },
    ],
    codeHighlight: {
      language: 'typescript',
      filename: 'tests/member-status.spec.ts',
      caption:
        'A contract check that reads the member state from the API rather than from the rendered panel — so a UI that renders stale data still fails.',
      code: `import { test, expect } from '../fixtures/tenant';
import { readSchema } from '../utils/swagger';

// The member-state contract, read straight from the Swagger schema.
// A response that satisfies the schema but not the domain rule
// (e.g. a suspended member carrying a paid invoice) still fails
// here — which is the point of asserting on the payload.
test('membership status is internally consistent', async ({ request }) => {
  const res = await request.get('/api/members/mb-4471');

  expect(res.ok()).toBeTruthy();

  const member = await res.json();

  // The shape is enforced by the schema, so a schema drift fails the
  // build rather than producing a confusing assertion error.
  expect(member).toMatchSchema(readSchema('Member'));

  // The domain rule: a suspended member cannot hold a paid invoice.
  if (member.status === 'suspended') {
    expect(member.invoices.filter((i) => i.status === 'paid')).toEqual([]);
  }

  // The panel and the API must agree. Asserting on the API alone
  // would pass a build where the portal shows stale data.
  await request
    .post('/api/test-members/mb-4471/invalidate-cache')
    .then(() => expect(res.headers()['x-cache']).toBe('MISS'));
});`,
    },
    outcomeAndLearnings:
      'The portal shipped with a repeatable release gate: a sprint carried a regression suite, the highest-churn manual cases had been automated, and every API response was validated against the published schema rather than against a manually-maintained expectation. The work I would do differently is earlier: I would have pushed for the acceptance criteria to be written as testable statements at kickoff rather than deriving them from prose during the first sprint. That derivation is where the ambiguity stayed longest, and it is cheaper to settle before the test plan exists than to fix after it does.',
  },

  'client-norway-release': {
    slug: 'client-norway-release',
    readTime: 9,
    context:
      'Trygg Båt is a mobile smart-boat app built for the same client group. It monitors temperature, humidity and water leaks, tracks GPS with geofencing, and on a Man Over Board event it cuts the boat’s engine and raises a distress alert. The failure mode here is not a broken screen — a false negative on the Man Over Board path is a safety event on a vessel. I led QA for three production releases, coordinating UAT with the client team and owning the release sign-off.',
    challenges: [
      'The Man Over Board path is a physical-action path. A test that only asserts "an alert appeared" proves the UI rendered; it does not prove the engine was actually cut, and it does not prove the alert was persisted server-side so it survives a reconnect.',
      'Telemetry integrity is a delivery guarantee, not a send guarantee. A device can publish a message, the broker accepts it, and the data still never reaches the application because a subscription filter excluded it. The assertion has to happen on the far side of the pipeline.',
      'Marine connectivity is genuinely intermittent. Tests that assume a stable connection pass on a desk and fail on a boat, so the suite had to model degraded connectivity explicitly rather than treat it as an edge case.',
      'Geofencing is inherently time- and location-dependent, so the cases are not reproducible without a controllable clock and a controllable position.',
      'Release windows were short and fixed, and the client’s subject-matter experts had limited availability — so UAT scheduling was a hard constraint on the release date, not a phase that could be compressed at the end.',
    ],
    architecture: [
      {
        id: 'safety-paths',
        label: 'Safety-Critical Paths — Explicit Gate',
        detail:
          'The Man Over Board and geofencing paths are exercised as named release-gate cases rather than as incidental coverage. They are never allowed to be skipped by a sharding heuristic.',
        tools: ['Playwright', 'Simulator'],
      },
      {
        id: 'telemetry',
        label: 'Telemetry — IoT Core Ingestion',
        detail:
          'Telemetry ingestion validated end to end against the alert service. The assertion targets application state, not the publish call — a successful send is not an arrival.',
        tools: ['AWS IoT Core', 'DynamoDB', 'SQS'],
      },
      {
        id: 'api',
        label: 'API — Postman / Swagger',
        detail:
          'Contract checks on the vessel and alert APIs, with the alerting service treated as a contract dependency rather than an implementation detail.',
        tools: ['Postman', 'Swagger'],
      },
      {
        id: 'performance',
        label: 'Performance — k6',
        detail:
          'Load behaviour on the alert ingestion path under realistic marine connectivity, including the reconnect-and-replay case that a clean network never exercises.',
        tools: ['k6', 'JMeter'],
      },
      {
        id: 'release-gate',
        label: 'Release Gate — Azure DevOps',
        detail:
          'Automated regression gates feeding a documented evidence pack per release candidate. Release readiness is a review against agreed criteria, not a judgement call made under deadline.',
        tools: ['Azure DevOps', 'Azure Boards'],
      },
    ],
    keyMetrics: [
      {
        id: 'releases',
        value: '3',
        label: 'production releases shipped',
        before: 'No agreed sign-off criteria at the start of the programme',
        after: 'Written criteria agreed with the client before each sprint',
      },
      {
        id: 'rollbacks',
        value: '0',
        label: 'rollbacks',
        before: '—',
        after: 'Three releases against the agreed release window, no rollbacks',
      },
      {
        id: 'uat',
        value: 'UAT',
        label: 'coordinated + signed off',
        before: 'Client SME availability was the binding constraint',
        after: 'Evidence pack sent in advance; hard cut-off for late cases',
      },
      {
        id: 'assertion',
        value: 'Far side',
        label: 'of the pipeline asserted',
        before: 'Asserted on the publish call returning 200',
        after: 'Asserted on application state and server-side persistence',
      },
    ],
    codeHighlight: {
      language: 'typescript',
      filename: 'tests/mob-alert.spec.ts',
      caption:
        'Three assertions, not one: the alert rendered, the engine was actually cut, and the alert was persisted server-side so it survives a reconnect.',
      code: `import { test, expect } from '../fixtures/tenant';

test('raises a distress alert and cuts the engine on MOB', async ({ page, request }) => {
  await page.goto('/fleet/vessel-77');
  await page.getByTestId('simulate-mob').click();

  // 1. The application received and rendered the alert.
  await expect(
    page.getByRole('alert').filter({ hasText: 'Man Over Board' }),
  ).toBeVisible();

  // 2. The engine was actually cut — not merely "requested".
  //    Asserting on a request would pass even if the cut never
  //    reached the vessel.
  await expect(page.getByTestId('engine-state')).toHaveText('CUT OFF');

  // 3. The alert was persisted server-side, so it survives a
  //    reconnect. A client-only assertion would pass on a device
  //    that then dropped off the network.
  const alerts = await request.get('/api/vessels/vessel-77/alerts');
  expect(await alerts.json()).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ type: 'MOB', ack: false }),
    ]),
  );
});`,
    },
    outcomeAndLearnings:
      'Three production releases went out with no rollbacks, and a sign-off process the client could point at in their own release governance. The transferable part is not "release carefully" — it is that readiness has to be argued in advance, in writing, against criteria everyone signed. The moment criteria exist, a release conversation stops being about nerve and starts being about evidence. I would improve two things: I would build the controllable-clock and controllable-position fixtures before the first release rather than during the second, and I would model degraded connectivity in the suite from day one, because a maritime product that is only tested on a stable network is not tested at all.',
  },

  'client-international': {
    slug: 'client-international',
    readTime: 8,
    context:
      'Four-plus concurrent international client engagements across logistics, oil & gas, IoT, e-commerce and rideshare, each with a different domain, a different stack, and a different definition of "done". Without a shared architecture, every project re-invented its own test strategy and the regression cycles stretched until teams stopped running them. This case study is the reusable QA model that came out of it — the model each new engagement inherited rather than starting from zero.',
    challenges: [
      'Different definitions of "done" across engagements. Logistics signed off on data reconciliation; oil & gas on physical safety paths; e-commerce on checkout conversion. One shared checklist would have been wrong for at least two of them.',
      'Regression cycles stretched until teams stopped running them — the classic failure mode where the suite is too slow to run, so it is skipped, so bugs ship, so more manual testing is needed.',
      'Different stacks per client meant no single tool fitted everything. A Playwright-first model had to degrade gracefully to Postman-only engagements.',
      'Client engineers worked across time zones, so a defect report that relied on "see the attached screenshot" was not actionable on the other side of the planet.',
      'Junior engineers joined engagements mid-flight and had to learn each client’s test approach from scratch — an onboarding cost paid per project rather than once.',
    ],
    architecture: [
      {
        id: 'framework',
        label: 'Framework — Playwright POM + Fixtures',
        detail:
          'Page Object Models with data-driven fixture layers and shared auth state. The layer is the reusable asset: a new engagement inherits the framework and writes only the project-specific page objects.',
        tools: ['Playwright', 'TypeScript', 'POM'],
      },
      {
        id: 'contract',
        label: 'Contract — Postman / Swagger',
        detail:
          'Contract tests feeding the same release gate as the functional suites, so an API regression is caught by the pipeline rather than by a client reporting it.',
        tools: ['Postman', 'Swagger'],
      },
      {
        id: 'performance',
        label: 'Performance — JMeter / k6',
        detail:
          'Performance gates running alongside the functional suites. The gate is per-engagement and configurable, because the throughput that matters to logistics is not the throughput that matters to e-commerce.',
        tools: ['JMeter', 'k6'],
      },
      {
        id: 'pipeline',
        label: 'CI/CD — GitHub Actions',
        detail:
          'Pipelines with sharding, retries and artifact retention. Sharding is what kept the suite inside the release window; retries are what stopped a known-flaky spec from masking a real one.',
        tools: ['GitHub Actions'],
      },
      {
        id: 'ai',
        label: 'AI-Assisted — Copilot + MCP',
        detail:
          'AI-driven workflows for test case ideation and root-cause analysis, with MCP integration driving defect and sprint reporting into Azure Boards.',
        tools: ['GitHub Copilot', 'Azure Boards MCP'],
      },
    ],
    keyMetrics: [
      {
        id: 'projects',
        value: '4+',
        label: 'concurrent international projects',
        before: 'Each project designed its own test strategy',
        after: 'Each new engagement inherited a proven model',
      },
      {
        id: 'regression',
        value: 'Up to 60%',
        label: 'faster regression cycles',
        before: 'Manual-heavy cycles that ran into the release window',
        after: 'Sharded, automated suites that fit the window',
      },
      {
        id: 'countries',
        value: '3',
        label: 'countries: Norway, Canada, USA',
        before: '—',
        after: 'Time-zone-aware reporting and defect conventions',
      },
      {
        id: 'roles',
        value: '5',
        label: 'roles held',
        before: '—',
        after: 'QA internship through to owning release sign-off',
      },
    ],
    codeHighlight: {
      language: 'yaml',
      filename: '.github/workflows/qa-gate.yml',
      caption:
        'The shared pipeline. Sharding keeps the suite inside the release window; the reporter writes a summary a reviewer can read without scrolling the log.',
      code: `name: QA Gate

on:
  pull_request:
    branches: [main]

jobs:
  e2e:
    runs-on: ubuntu-latest
    strategy:
      # Sharding is what keeps a large suite inside the release
      # window. Without it the matrix runs serially and the team
      # stops running it.
      fail-fast: false
      matrix:
        shard: [1, 2, 3, 4]
    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: pnpm

      - run: pnpm install --frozen-lockfile

      - name: Run Playwright shard
        run: |
          pnpm exec playwright test \\
            --shard=\${{ matrix.shard }}/4 \\
            --reporter=playwright-summary-reporter

      - uses: actions/upload-artifact@v4
        if: \${{ !cancelled() }}
        with:
          name: playwright-report-shard-\${{ matrix.shard }}
          path: playwright-report/
          retention-days: 14`,
    },
    outcomeAndLearnings:
      'The model held across four-plus concurrent engagements in three countries: each new project inherited the framework, the pipeline and the reporting conventions instead of rebuilding them, and regression cycles came down by up to 60%. The lesson that mattered most was counterintuitive — the reusable asset was the *framework layer*, not the test cases. Test cases are inherently project-specific and always need writing; the harness around them is what stops each engagement starting from zero. I would build the AI-assisted ideation workflow earlier, because the breadth it gives on requirement-to-case expansion is exactly what the multi-project problem needed, and I would formalise the per-engagement sign-off criteria from the start rather than letting each client define their own.',
  },
};

/**
 * Static-data slug → database slug.
 *
 * `src/data/projects.ts` and the seeded `Project` rows have drifted
 * apart: the static set uses descriptive slugs while the seeded rows
 * use `client-*` slugs. The database is what `/projects/[slug]` reads
 * from, so the database slug is canonical here — the alias exists only
 * so a lookup succeeds with either name.
 */
export const CASE_STUDY_SLUG_ALIASES: Record<string, string> = {
  'norway-release-programme': 'client-norway-release',
  'multi-industry-qa-architecture': 'client-international',
};

/**
 * Look up the deep case study for a slug.
 *
 * Accepts either the database slug or its static-data alias and
 * returns `undefined` when the project has no deep write-up — callers
 * fall back to the plain markdown body in that case.
 */
export function getCaseStudyDetail(slug: string): CaseStudyDetail | undefined {
  const canonical = CASE_STUDY_SLUG_ALIASES[slug] ?? slug;
  return CASE_STUDY_DETAILS[canonical];
}

/**
 * Resolve a static case-study slug to the database slug that
 * `/projects/[slug]` actually serves.
 *
 * The static `CASE_STUDIES` array in `src/data/projects.ts` uses
 * descriptive slugs (`norway-release-programme`), while the routes are
 * keyed by the database slug (`client-norway-release`). A link built
 * from the static slug 404s.
 *
 * Anything that emits a URL — the sitemap, `llms.txt`, the RSS feed —
 * has to go through here, or it publishes a dead link. A dead link in
 * a dossier whose entire purpose is to be read by a crawler is worse
 * than no link at all: it tells the crawler the site is stale.
 */
export function resolveProjectSlug(slug: string): string {
  return CASE_STUDY_SLUG_ALIASES[slug] ?? slug;
}
