/**
 * The status of the site's own quality gate.
 *
 * The Quality Gate indicator on the site points at the GitHub Actions
 * workflow that runs the Playwright suite. Fetching the latest run
 * lets the badge show a live ✅/❌ instead of a static link — which is
 * the whole point: the badge is evidence, not decoration.
 *
 * The fetch is deliberately unauthenticated. The Actions API exposes
 * public repository run data without a token, and a token would mean
 * a secret that could leak into a client bundle. The cost is a lower
 * rate limit, which the once-per-hour cache more than covers.
 *
 * Like every other external call on this site, a failure degrades to
 * `null` rather than throwing. The indicator must never be the reason
 * a page fails to render.
 */

/** The repository that hosts this site. */
export const GITHUB_OWNER = 'salekinnewaz';
export const GITHUB_REPO = 'salekin-dev';

/**
 * The workflow file name.
 *
 * This is the file name, not the display name — the API and the
 * browser URL both key off the file name.
 */
export const QA_GATE_WORKFLOW = 'qa-gate.yml';

/** The URL a visitor clicks to see the runs. */
export const QA_GATE_URL = `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/actions/workflows/${QA_GATE_WORKFLOW}`;

/** The badge image URL, served by GitHub's own badge service. */
export const QA_GATE_BADGE_URL = `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/actions/workflows/${QA_GATE_WORKFLOW}/badge.svg`;

/** The outcome of the most recent run. */
export type QaGateStatus = {
  /** The workflow conclusion: `success`, `failure`, `cancelled`, … */
  conclusion: string;
  /** True only when the run actually passed. */
  passed: boolean;
  /** Human-readable label, e.g. "Passing" / "Failing". */
  label: string;
  /** A relative timestamp for the run, e.g. "3 hours ago". */
  updatedAt: string;
};

/**
 * The fallback shown when the API cannot be reached.
 *
 * `null` means "unknown" — the indicator renders a neutral state
 * rather than claiming a pass it cannot verify. Claiming success
 * without evidence is exactly the kind of lie this site does not tell.
 */
export type QaGateResult = {
  /** The latest run's status, or null when it could not be fetched. */
  status: QaGateStatus | null;
  /** True when the status came from a live fetch. */
  live: boolean;
};

/**
 * Extract the status from a workflow-runs payload.
 *
 * Shared by both fetch strategies below — the per-workflow endpoint and
 * the repo-wide fallback return the same shape.
 */
function parseRuns(data: unknown): QaGateStatus | null {
  if (typeof data !== 'object' || data === null) return null;

  const runs = (data as { workflow_runs?: unknown }).workflow_runs;
  if (!Array.isArray(runs) || runs.length === 0) return null;

  const run = runs[0] as {
    conclusion?: unknown;
    updated_at?: unknown;
  };

  const conclusion =
    typeof run.conclusion === 'string' ? run.conclusion : 'unknown';
  const passed = conclusion === 'success';

  let updatedAt = 'recently';
  if (typeof run.updated_at === 'string') {
    const then = new Date(run.updated_at).getTime();
    if (!Number.isNaN(then)) {
      const minutes = Math.round((Date.now() - then) / 60000);
      if (minutes < 1) updatedAt = 'just now';
      else if (minutes < 60) updatedAt = `${minutes} min ago`;
      else if (minutes < 60 * 24) {
        const hours = Math.round(minutes / 60);
        updatedAt = `${hours} hour${hours === 1 ? '' : 's'} ago`;
      } else {
        const days = Math.round(minutes / (60 * 24));
        updatedAt = `${days} day${days === 1 ? '' : 's'} ago`;
      }
    }
  }

  return {
    conclusion,
    passed,
    label: passed ? 'Passing' : 'Failing',
    updatedAt,
  };
}

/**
 * Fetch the most recent run of the quality-gate workflow.
 *
 * Cached for an hour — the badge does not need to be accurate to the
 * second, and the Actions API is rate limited.
 *
 * Two strategies, tried in order:
 *
 *   1. The per-workflow endpoint, which is the precise answer.
 *   2. The repo-wide runs endpoint, filtered to this workflow. This
 *      covers the window before the workflow has been registered by
 *      GitHub, and the case where it has been renamed — the badge
 *      still finds the runs rather than showing "unknown" forever.
 */
async function fetchLatestRun(): Promise<QaGateStatus | null> {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'salekin.dev',
  };
  const init = { next: { revalidate: 3600 }, headers };

  try {
    const res = await fetch(
      `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/actions/workflows/${QA_GATE_WORKFLOW}/runs?per_page=1&status=completed`,
      init,
    );

    if (res.ok) {
      const parsed = parseRuns(await res.json());
      if (parsed) return parsed;
    }

    // Fall back to the repo-wide run list. A 404 here means GitHub
    // has not registered the workflow yet (it is still only a file
    // in the working tree) — which is exactly the case this fallback
    // exists to cover.
    const all = await fetch(
      `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/actions/runs?per_page=50&status=completed`,
      init,
    );
    if (!all.ok) return null;

    const data: unknown = await all.json();
    if (typeof data !== 'object' || data === null) return null;

    const runs = (data as { workflow_runs?: unknown }).workflow_runs;
    if (!Array.isArray(runs)) return null;

    // Only runs of this workflow count. The repo-wide list includes
    // CI, Pages builds and anything else that ran here.
    const mine = runs.filter((r) => {
      const path = (r as { path?: unknown }).path;
      return typeof path === 'string' && path.endsWith(`/${QA_GATE_WORKFLOW}`);
    });

    if (mine.length === 0) return null;
    return parseRuns({ workflow_runs: mine.slice(0, 1) });
  } catch {
    return null;
  }
}

/**
 * Fetch the quality-gate status.
 *
 * Never throws — a network failure resolves to an unknown status so
 * the page still renders.
 */
export async function getQaGateStatus(): Promise<QaGateResult> {
  const status = await fetchLatestRun();
  return { status, live: status !== null };
}
