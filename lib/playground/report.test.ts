import { describe, it, expect } from 'vitest';
import { CI_PRESETS, getPreset } from '@/src/data/playground';
import { defaultOptions, renderReport } from './report';

/**
 * The report generator is what makes the playground honest: the
 * Markdown it produces must be the same format the real reporter
 * writes, and the toggles must actually change the output.
 */
const baseOptions = {
  groupByBrowser: true,
  includeSlowestSpecs: false,
  showAiPrompt: false,
};

describe('renderReport', () => {
  it('renders the browser matrix when grouping is on', () => {
    const md = renderReport(getPreset('all-green'), baseOptions);
    expect(md).toContain('| Browser | Passed | Failed | Skipped | Duration |');
    expect(md).toContain('| Chromium | 48/48 | 0 | 0 | 41s |');
    expect(md).toContain('| Mobile Safari | 32/32 | 0 | 0 | 38s |');
  });

  it('renders a single total when grouping is off', () => {
    const md = renderReport(getPreset('all-green'), {
      ...baseOptions,
      groupByBrowser: false,
    });
    expect(md).not.toContain('| Browser |');
    expect(md).toContain('**Passed:** 128 · **Failed:** 0 · **Skipped:** 0');
  });

  it('lists the failed specs for a failing run', () => {
    const md = renderReport(getPreset('flaky-mobile-safari'), baseOptions);
    expect(md).toContain('#### Failed specs');
    expect(md).toContain('tests/checkout.spec.ts');
    expect(md).toContain('completes a booking');
  });

  it('omits the failed-specs section for a passing run', () => {
    const md = renderReport(getPreset('all-green'), baseOptions);
    expect(md).not.toContain('#### Failed specs');
  });

  it('adds the slowest specs only when the toggle is on', () => {
    const off = renderReport(getPreset('all-green'), baseOptions);
    expect(off).not.toContain('#### Slowest specs');

    const on = renderReport(getPreset('all-green'), {
      ...baseOptions,
      includeSlowestSpecs: true,
    });
    expect(on).toContain('#### Slowest specs');
    expect(on).toContain('telemetry + MOB alert');
  });

  it('adds the AI debug prompt only when the toggle is on', () => {
    const off = renderReport(getPreset('flaky-mobile-safari'), baseOptions);
    expect(off).not.toContain('#### AI debug prompt');

    const on = renderReport(getPreset('flaky-mobile-safari'), {
      ...baseOptions,
      showAiPrompt: true,
    });
    expect(on).toContain('#### AI debug prompt');
    // The prompt is the triage plan, not a one-liner.
    expect(on).toContain('Hypotheses to check');
  });

  it('renders a re-run command that targets the failing spec', () => {
    const md = renderReport(getPreset('flaky-mobile-safari'), baseOptions);
    expect(md).toContain('--reporter=playwright-summary-reporter');
    expect(md).toContain('tests/checkout.spec.ts');
  });

  it('always ends with the status line', () => {
    for (const preset of CI_PRESETS) {
      const md = renderReport(preset, baseOptions);
      expect(md).toContain('**Status:**');
      expect(md).toContain('playwright-summary-reporter');
    }
  });
});

describe('defaultOptions', () => {
  it('reads the defaults from the toggle definitions', () => {
    const options = defaultOptions([
      { id: 'show-ai-prompt', defaultOn: false },
      { id: 'group-by-browser', defaultOn: true },
      { id: 'include-slowest-specs', defaultOn: false },
    ]);
    expect(options).toEqual({
      showAiPrompt: false,
      groupByBrowser: true,
      includeSlowestSpecs: false,
    });
  });
});
