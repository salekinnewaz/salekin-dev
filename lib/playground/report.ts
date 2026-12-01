import {
  SLOWEST_SPECS,
  type CiPreset,
  type PlaygroundToggleId,
} from '@/src/data/playground';

/**
 * Renders the Markdown that `playwright-summary-reporter` writes to
 * `GITHUB_STEP_SUMMARY`.
 *
 * The output mirrors the real reporter's format: a heading, a table
 * with one row per browser, the failed specs, and a status line. The
 * toggles change what is included, which is what makes the playground
 * interactive rather than a screenshot.
 */

/** The options that shape a rendered report. */
export type ReportOptions = {
  /** Break the totals down per browser instead of one figure. */
  groupByBrowser: boolean;
  /** Include the five slowest specs. */
  includeSlowestSpecs: boolean;
  /** Include the AI debug prompt. */
  showAiPrompt: boolean;
};

/**
 * Build the summary Markdown for a preset.
 */
export function renderReport(
  preset: CiPreset,
  options: ReportOptions,
): string {
  const lines: string[] = [];

  lines.push('### Playwright Results');
  lines.push('');

  // ─── The browser matrix ───
  if (options.groupByBrowser) {
    lines.push('| Browser | Passed | Failed | Skipped | Duration |');
    lines.push('| --- | --- | --- | --- | --- |');
    for (const b of preset.browsers) {
      lines.push(
        `| ${b.browser} | ${b.passed}/${b.passed + b.failed} | ${b.failed} | ${b.skipped} | ${b.duration}s |`,
      );
    }
    lines.push('');
  } else {
    const passed = preset.browsers.reduce((n, b) => n + b.passed, 0);
    const failed = preset.browsers.reduce((n, b) => n + b.failed, 0);
    const skipped = preset.browsers.reduce((n, b) => n + b.skipped, 0);
    lines.push(`**Passed:** ${passed} · **Failed:** ${failed} · **Skipped:** ${skipped}`);
    lines.push('');
  }

  // ─── The failed specs ───
  if (preset.failedSpecs && preset.failedSpecs.length > 0) {
    lines.push('#### Failed specs');
    lines.push('');
    for (const spec of preset.failedSpecs) {
      lines.push(`- **${spec.file}** › ${spec.title} — ${spec.duration}s`);
      lines.push(`  - \`${spec.error.split('\n')[0]}\``);
    }
    lines.push('');
  }

  // ─── The slowest specs ───
  if (options.includeSlowestSpecs) {
    lines.push('#### Slowest specs');
    lines.push('');
    lines.push('| Spec | Duration |');
    lines.push('| --- | --- |');
    for (const spec of SLOWEST_SPECS) {
      lines.push(`| ${spec.file} › ${spec.title} | ${spec.duration.toFixed(1)}s |`);
    }
    lines.push('');
  }

  // ─── The status line ───
  const statusLabel =
    preset.status === 'passed' ? '✅ passed' : '❌ failed';
  lines.push(
    `**Status:** ${statusLabel} · **Duration:** ${preset.totalDuration}s · **Reporter:** playwright-summary-reporter`,
  );

  // ─── The re-run command ───
  lines.push('');
  lines.push('```bash');
  if (preset.failedSpecs && preset.failedSpecs.length > 0) {
    const first = preset.failedSpecs[0]!;
    const grep = first.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    lines.push(
      `npx playwright test ${first.file} --grep "${grep}" --reporter=playwright-summary-reporter`,
    );
  } else {
    lines.push(
      'npx playwright test --reporter=playwright-summary-reporter',
    );
  }
  lines.push('```');

  // ─── The AI debug prompt ───
  if (options.showAiPrompt && preset.aiDebugPrompt) {
    lines.push('');
    lines.push('#### AI debug prompt');
    lines.push('');
    lines.push('```text');
    lines.push(preset.aiDebugPrompt);
    lines.push('```');
  }

  return lines.join('\n');
}

/**
 * The default toggle state, derived from the toggle definitions so
 * the two cannot disagree.
 */
export function defaultOptions(
  toggles: readonly { id: PlaygroundToggleId; defaultOn: boolean }[],
): ReportOptions {
  const on = (id: PlaygroundToggleId) =>
    toggles.find((t) => t.id === id)?.defaultOn ?? false;
  return {
    groupByBrowser: on('group-by-browser'),
    includeSlowestSpecs: on('include-slowest-specs'),
    showAiPrompt: on('show-ai-prompt'),
  };
}
