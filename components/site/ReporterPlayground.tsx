'use client';

import { useMemo, useState } from 'react';
import {
  CI_PRESETS,
  PLAYGROUND_TOGGLES,
  SLOWEST_SPECS as SLOWEST_ROWS,
  type PlaygroundToggleId,
} from '@/src/data/playground';
import {
  defaultOptions,
  renderReport,
  type ReportOptions,
} from '@/lib/playground/report';
import { CopyButton } from './CopyButton';

/**
 * ReporterPlayground — the interactive replacement for the old static
 * "48 passed, 0 failed" preview.
 *
 * A visitor picks one of three CI scenarios and toggles what the
 * reporter includes. The panel then renders the exact Markdown the
 * reporter would write to `GITHUB_STEP_SUMMARY`, in two tabs:
 *
 *   - "Rendered PR Summary" — the Markdown as GitHub would render it.
 *   - "Raw Output" — the same Markdown as source, with a copy button.
 *
 * The rendered tab renders the Markdown rather than showing it as
 * text, because the point of the reporter is that a reviewer sees a
 * table at the top of the job, not a wall of pipes.
 */
export function ReporterPlayground() {
  const [presetId, setPresetId] = useState(CI_PRESETS[0]!.id);
  const [tab, setTab] = useState<'rendered' | 'raw'>('rendered');
  const [toggles, setToggles] = useState<Record<PlaygroundToggleId, boolean>>(
    () => {
      const defaults = defaultOptions(PLAYGROUND_TOGGLES);
      return {
        'show-ai-prompt': defaults.showAiPrompt,
        'group-by-browser': defaults.groupByBrowser,
        'include-slowest-specs': defaults.includeSlowestSpecs,
      };
    },
  );

  const preset = useMemo(
    () => CI_PRESETS.find((p) => p.id === presetId) ?? CI_PRESETS[0]!,
    [presetId],
  );

  const options: ReportOptions = useMemo(
    () => ({
      groupByBrowser: toggles['group-by-browser'],
      includeSlowestSpecs: toggles['include-slowest-specs'],
      showAiPrompt: toggles['show-ai-prompt'],
    }),
    [toggles],
  );

  const markdown = useMemo(
    () => renderReport(preset, options),
    [preset, options],
  );

  function toggle(id: PlaygroundToggleId) {
    setToggles((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  return (
    <div className="gradient-border overflow-hidden">
      {/* ─── Title bar ─── */}
      <div className="flex items-center justify-between gap-3 border-b border-[var(--color-border)] px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <span aria-hidden="true" className="flex gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
          </span>
          <span className="ml-1 font-mono text-[0.66rem] text-[var(--color-muted)]">
            GITHUB_STEP_SUMMARY
          </span>
        </div>
        <span
          className={`font-mono text-[0.62rem] uppercase tracking-[0.14em] ${
            preset.status === 'passed'
              ? 'text-[var(--color-accent)]'
              : 'text-[#ff6b6b]'
          }`}
        >
          {preset.status}
        </span>
      </div>

      {/* ─── Preset picker ─── */}
      <div
        role="group"
        aria-label="CI scenario"
        className="flex flex-wrap items-center gap-1.5 border-b border-[var(--color-border)] px-3 py-2.5"
      >
        <span className="font-mono text-[0.58rem] uppercase tracking-[0.14em] text-[var(--color-muted)]">
          scenario
        </span>
        {CI_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setPresetId(p.id)}
            aria-pressed={presetId === p.id}
            data-active={presetId === p.id || undefined}
            className="filter-pill !text-[0.68rem]"
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* ─── Toggles ─── */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-[var(--color-border)] px-3 py-2.5">
        {PLAYGROUND_TOGGLES.map((t) => (
          <label
            key={t.id}
            className="flex cursor-pointer items-center gap-2"
            title={t.description}
          >
            <input
              type="checkbox"
              checked={toggles[t.id]}
              onChange={() => toggle(t.id)}
              /*
                The control is 24px — the minimum touch target — and
                the tick is drawn smaller inside it with
                `appearance-none`, so the hit area meets the guideline
                while the visual weight stays close to the original
                14px box. A CSS `scale` would shrink the hit area
                along with the glyph, which defeats the purpose.

                The checkmark is an inline SVG data URI because the
                native control cannot be recoloured once
                `appearance-none` removes it. It is applied only in
                the checked state — otherwise the empty box would
                show a tick too.
              */
              style={{
                backgroundImage: toggles[t.id]
                  ? `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='%23ffffff' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M3.5 8.5l3 3 6-6'/%3E%3C/svg%3E")`
                  : undefined,
              }}
              className="h-6 w-6 shrink-0 cursor-pointer appearance-none rounded-[4px] border border-[var(--color-border-strong)] bg-transparent bg-[length:11px_11px] bg-center bg-no-repeat checked:border-[var(--color-accent)] checked:bg-[var(--color-accent)]"
            />
            <span className="font-mono text-[0.66rem] text-[var(--color-fg-2)]">
              {t.label}
            </span>
          </label>
        ))}
      </div>

      {/* ─── The scenario summary ─── */}
      <p className="border-b border-[var(--color-border)] px-3.5 py-2.5 text-[0.75rem] leading-relaxed text-[var(--color-muted)]">
        {preset.summary}
      </p>

      {/* ─── Tabs ─── */}
      <div
        role="tablist"
        aria-label="Summary views"
        className="flex items-center gap-1 border-b border-[var(--color-border)] px-2 pt-2"
      >
        {(
          [
            { id: 'rendered' as const, label: 'Rendered PR Summary' },
            { id: 'raw' as const, label: 'Raw Output' },
          ] satisfies { id: 'rendered' | 'raw'; label: string }[]
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`playground-tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`playground-panel-${t.id}`}
            onClick={() => setTab(t.id)}
            className={`rounded-t-lg px-3 py-2 font-mono text-[0.7rem] transition-colors ${
              tab === t.id
                ? 'border-b-2 border-[var(--color-accent)] text-[var(--color-accent)]'
                : 'border-b-2 border-transparent text-[var(--color-muted)] hover:text-[var(--color-fg-2)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ─── Tab: rendered ─── */}
      {tab === 'rendered' ? (
        <div
          role="tabpanel"
          id="playground-panel-rendered"
          aria-labelledby="playground-tab-rendered"
          className="p-3.5"
          data-testid="playground-rendered"
        >
          <RenderedSummary preset={preset} options={options} />
        </div>
      ) : null}

      {/* ─── Tab: raw ─── */}
      {tab === 'raw' ? (
        <div
          role="tabpanel"
          id="playground-panel-raw"
          aria-labelledby="playground-tab-raw"
          className="p-3.5"
          data-testid="playground-raw"
        >
          <div className="flex items-center justify-between gap-2 border-b border-[var(--color-border)] pb-1.5">
            <span className="font-mono text-[0.6rem] uppercase tracking-[0.14em] text-[var(--color-muted)]">
              markdown
            </span>
            <CopyButton
              value={markdown}
              variant="bare"
              toastMessage="Summary copied to clipboard"
              ariaLabel="Copy the raw summary markdown"
            >
              Copy
            </CopyButton>
          </div>
          <pre className="mt-2 max-h-80 overflow-auto whitespace-pre-wrap break-words font-mono text-[0.68rem] leading-relaxed text-[var(--color-fg-2)]">
            {markdown}
          </pre>
        </div>
      ) : null}
    </div>
  );
}

/**
 * The GitHub-rendered view of the summary.
 *
 * This mirrors what a reviewer sees at the top of a CI job: a heading,
 * a browser matrix table, the failed specs and a status line. The
 * table is built from the same data the Markdown is generated from,
 * so the two tabs can never disagree.
 */
function RenderedSummary({
  preset,
  options,
}: {
  preset: (typeof CI_PRESETS)[number];
  options: ReportOptions;
}) {
  const passed = preset.browsers.reduce((n, b) => n + b.passed, 0);
  const failed = preset.browsers.reduce((n, b) => n + b.failed, 0);
  const skipped = preset.browsers.reduce((n, b) => n + b.skipped, 0);

  return (
    <div className="flex flex-col gap-3">
      <h3 className="text-[0.95rem] font-bold text-[var(--color-fg)]">
        Playwright Results
      </h3>

      {options.groupByBrowser ? (
        <div className="overflow-hidden rounded-lg border border-[var(--color-border)]">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[var(--color-border)] bg-[var(--color-bg-2)]">
                {['Browser', 'Passed', 'Failed', 'Skipped', 'Duration'].map(
                  (h) => (
                    <th
                      key={h}
                      className="px-2.5 py-1.5 font-mono text-[0.58rem] font-medium uppercase tracking-wider text-[var(--color-muted)]"
                    >
                      {h}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {preset.browsers.map((b) => (
                <tr
                  key={b.browser}
                  className="border-b border-[var(--color-border)] last:border-b-0"
                >
                  <td className="px-2.5 py-1.5 font-mono text-[0.68rem] text-[var(--color-fg)]">
                    {b.browser}
                  </td>
                  <td className="px-2.5 py-1.5 font-mono text-[0.68rem] text-[var(--color-accent)]">
                    {b.passed}/{b.passed + b.failed}
                  </td>
                  <td
                    className={`px-2.5 py-1.5 font-mono text-[0.68rem] ${
                      b.failed > 0
                        ? 'text-[#ff6b6b]'
                        : 'text-[var(--color-muted)]'
                    }`}
                  >
                    {b.failed}
                  </td>
                  <td className="px-2.5 py-1.5 font-mono text-[0.68rem] text-[var(--color-muted)]">
                    {b.skipped}
                  </td>
                  <td className="px-2.5 py-1.5 font-mono text-[0.68rem] text-[var(--color-muted)]">
                    {b.duration}s
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="font-mono text-[0.72rem] text-[var(--color-fg-2)]">
          <span className="text-[var(--color-accent)]">Passed:</span> {passed}
          {' · '}
          <span className="text-[var(--color-accent)]">Failed:</span> {failed}
          {' · '}
          <span className="text-[var(--color-accent)]">Skipped:</span> {skipped}
        </p>
      )}

      {preset.failedSpecs && preset.failedSpecs.length > 0 ? (
        <div className="flex flex-col gap-1.5">
          <h4 className="font-mono text-[0.6rem] uppercase tracking-[0.14em] text-[var(--color-muted)]">
            Failed specs
          </h4>
          <ul className="flex flex-col gap-1.5">
            {preset.failedSpecs.map((spec) => (
              <li
                key={`${spec.file}-${spec.title}`}
                className="rounded-lg border border-[#ff6b6b]/25 bg-[#ff6b6b]/[0.06] px-2.5 py-2"
              >
                <span className="block font-mono text-[0.68rem] text-[var(--color-fg)]">
                  {spec.file} › {spec.title}
                </span>
                <span className="mt-0.5 block font-mono text-[0.6rem] text-[var(--color-muted)]">
                  {spec.duration}s
                </span>
                <code className="mt-1 block break-words font-mono text-[0.62rem] leading-relaxed text-[#ff9b9b]">
                  {spec.error}
                </code>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {options.includeSlowestSpecs ? (
        <div className="flex flex-col gap-1.5">
          <h4 className="font-mono text-[0.6rem] uppercase tracking-[0.14em] text-[var(--color-muted)]">
            Slowest specs
          </h4>
          <ul className="flex flex-col gap-1">
            {SLOWEST_ROWS.map((s) => (
              <li
                key={s.title}
                className="flex items-center justify-between gap-3 font-mono text-[0.64rem] text-[var(--color-fg-2)]"
              >
                <span className="min-w-0 truncate">{s.title}</span>
                <span className="shrink-0 text-[var(--color-muted)]">
                  {s.duration.toFixed(1)}s
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {options.showAiPrompt && preset.aiDebugPrompt ? (
        <div className="flex flex-col gap-1.5">
          <h4 className="font-mono text-[0.6rem] uppercase tracking-[0.14em] text-[var(--color-muted)]">
            AI debug prompt
          </h4>
          <pre className="max-h-56 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-2)] p-3 font-mono text-[0.64rem] leading-relaxed text-[var(--color-fg-2)]">
            {preset.aiDebugPrompt}
          </pre>
        </div>
      ) : null}

      <p className="border-t border-[var(--color-border)] pt-2.5 font-mono text-[0.68rem] text-[var(--color-muted)]">
        <span className="text-[var(--color-fg-2)]">Status:</span>{' '}
        {preset.status === 'passed' ? '✅ passed' : '❌ failed'}
        {' · '}
        <span className="text-[var(--color-fg-2)]">Duration:</span>{' '}
        {preset.totalDuration}s
        {' · '}
        <span className="text-[var(--color-fg-2)]">Reporter:</span>{' '}
        playwright-summary-reporter
      </p>
    </div>
  );
}
