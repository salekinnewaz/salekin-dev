/**
 * Live package statistics for the open-source spotlight.
 *
 * Both numbers come from public APIs and are cached for a day — the
 * download count only moves by a handful of times a day, and a
 * request per page view would be rude to both APIs.
 *
 * Both fetches degrade to `null` rather than throwing. A build or a
 * render must never fail because an external API is down, and a
 * missing number is shown honestly rather than invented.
 */

/** The npm package the spotlight tracks. */
export const NPM_PACKAGE = 'playwright-summary-reporter';

/**
 * The GitHub repository the spotlight links to.
 *
 * The repo lives under `salekinnewaz` — the same owner as the
 * published npm package and this site. The older `salekin-newaz`
 * account holds the practice repos but not the reporter.
 */
export const GITHUB_REPO = 'salekinnewaz/playwright-summary-reporter';

/**
 * The earliest date the download count is measured from.
 *
 * The npm registry's `point` endpoint returns the total for the
 * requested range. Measuring from a fixed start date rather than
 * `last-year` means the figure is the package's *all-time* total,
 * which is what the "npm Downloads" metric claims to be. A rolling
 * window would silently report a different number every day.
 */
const NPM_COUNT_FROM = '2020-01-01';

/**
 * The download count shown when the registry cannot be reached.
 *
 * This is the last known good all-time total, not a live figure. It
 * is only used as a fallback.
 */
export const FALLBACK_NPM_DOWNLOADS = 696;

/** The star count shown when the GitHub API cannot be reached. */
export const FALLBACK_GITHUB_STARS = 0;

/** Cached package statistics. */
export type PackageStats = {
  /** npm download count, or null when unavailable. */
  downloads: number | null;
  /** GitHub star count, or null when unavailable. */
  stars: number | null;
  /** True when the values came from a live fetch rather than a fallback. */
  live: boolean;
};

/**
 * Fetch the npm download count for the package.
 *
 * The npm registry exposes a downloads endpoint scoped to a package
 * and a period. The range starts at a fixed date so the number is
 * the package's all-time total rather than a moving window.
 */
async function fetchNpmDownloads(): Promise<number | null> {
  try {
    const res = await fetch(
      `https://api.npmjs.org/downloads/point/${NPM_COUNT_FROM}:${new Date()
        .toISOString()
        .slice(0, 10)}/${NPM_PACKAGE}`,
      { next: { revalidate: 86400 } },
    );
    if (!res.ok) return null;
    const data: unknown = await res.json();
    if (typeof data !== 'object' || data === null) return null;
    const total = (data as { downloads?: unknown }).downloads;
    return typeof total === 'number' && Number.isFinite(total) ? total : null;
  } catch {
    return null;
  }
}

/**
 * Fetch the GitHub star count for the repository.
 *
 * Uses the public repository endpoint — no token needed for the
 * generous unauthenticated rate limit.
 */
async function fetchGithubStars(): Promise<number | null> {
  try {
    const res = await fetch(`https://api.github.com/repos/${GITHUB_REPO}`, {
      next: { revalidate: 86400 },
      headers: {
        Accept: 'application/vnd.github+json',
        'User-Agent': 'salekin.dev',
      },
    });
    if (!res.ok) return null;
    const data: unknown = await res.json();
    if (typeof data !== 'object' || data === null) return null;
    const stars = (data as { stargazers_count?: unknown }).stargazers_count;
    return typeof stars === 'number' && Number.isFinite(stars) ? stars : null;
  } catch {
    return null;
  }
}

/**
 * Fetch the live package statistics.
 *
 * Both requests run in parallel and neither can fail the render: a
 * rejected fetch resolves to `null` and the caller falls back to the
 * last known good number.
 */
export async function getPackageStats(): Promise<PackageStats> {
  const [downloads, stars] = await Promise.all([
    fetchNpmDownloads(),
    fetchGithubStars(),
  ]);

  return {
    downloads: downloads ?? FALLBACK_NPM_DOWNLOADS,
    stars,
    live: downloads !== null,
  };
}

/**
 * Format a number for display: 1234 → "1,234".
 */
export function formatCount(n: number): string {
  return n.toLocaleString('en-US');
}
