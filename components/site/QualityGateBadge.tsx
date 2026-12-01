import { QA_GATE_URL, type QaGateResult } from '@/lib/github/workflow-status';

/**
 * QualityGateBadge — the site's own test results, on the site.
 *
 * The portfolio is tested by the author's own Playwright suite and
 * reported by the author's own `playwright-summary-reporter`. This
 * badge is the visible proof: a live indicator of the latest
 * quality-gate run, linking straight to the workflow that produced it.
 *
 * The badge is deliberately restrained — a monospace pill in the
 * footer row, the same visual weight as the other footer links. A
 * loud "100% tested!" banner would be marketing; a quiet indicator
 * next to the copyright is evidence.
 *
 * Three states, and only three:
 *
 *   - Passing  — the last run succeeded. Green dot.
 *   - Failing  — the last run failed. Red dot. The site says so
 *                plainly rather than hiding a broken build.
 *   - Unknown  — the API could not be reached. Neutral dot. The badge
 *                does not claim a pass it cannot verify.
 */
export function QualityGateBadge({ result }: { result: QaGateResult }) {
  const status = result.status;

  const dotClass = !status
    ? 'bg-[var(--color-muted)]'
    : status.passed
      ? 'bg-[var(--color-accent)]'
      : 'bg-[var(--color-danger)]';

  const label = !status
    ? 'Quality Gate · status unknown'
    : `Quality Gate · ${status.label}`;

  const title = !status
    ? 'The latest quality-gate run could not be read from GitHub. Open the workflow to see it directly.'
    : `Latest quality-gate run: ${status.conclusion} · ${status.updatedAt}. Click to open the workflow.`;

  return (
    <a
      href={QA_GATE_URL}
      target="_blank"
      rel="noopener noreferrer"
      title={title}
      aria-label={`${label} — open the GitHub Actions workflow`}
      data-testid="quality-gate-badge"
      className="inline-flex min-h-8 items-center gap-1.5 rounded-md px-2 transition-colors hover:text-[var(--color-accent)]"
    >
      <span
        aria-hidden="true"
        className={`h-1.5 w-1.5 rounded-full ${dotClass}`}
      />
      <span className="font-mono text-[0.7rem]">Quality Gate</span>
      <span aria-hidden="true" className="font-mono text-[0.62rem] opacity-70">
        ↗
      </span>
    </a>
  );
}
