// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { CaseStudyDetail } from './CaseStudyDetail';
import {
  CASE_STUDY_DETAILS,
  getCaseStudyDetail,
} from '@/src/data/case-studies';

/**
 * The case-study rendering contract.
 *
 * Three things are asserted:
 *
 *   1. Every deep case study renders its five sections, with the
 *      anchor ids the sticky TOC links to.
 *   2. A project with no deep write-up renders nothing at all — the
 *      page falls back to the plain markdown body.
 *   3. The slug lookup works with the database slug *and* the
 *      static-data alias, so the two slug sets cannot drift apart
 *      without breaking the page.
 */
describe('CaseStudyDetail', () => {
  const detail = CASE_STUDY_DETAILS['rs-sjoliv'];
  if (!detail) throw new Error('rs-sjoliv case study is missing');

  it('renders the five case-study sections with stable anchor ids', () => {
    render(<CaseStudyDetail detail={detail} />);

    const sections = [
      ['overview', 'Overview'],
      ['risk-and-challenge', 'Risk & Challenge'],
      ['qa-architecture', 'QA Architecture'],
      ['code-and-pipeline', 'Code & Pipeline'],
      ['impact', 'Impact'],
    ] as const;

    for (const [id, heading] of sections) {
      const el = document.getElementById(id);
      expect(el, `missing anchor #${id}`).not.toBeNull();
      expect(
        screen.getByRole('heading', { name: heading }),
      ).toBeInTheDocument();
    }
  });

  it('renders the context, every challenge, and the outcome', () => {
    render(<CaseStudyDetail detail={detail} />);

    expect(screen.getByText(detail.context)).toBeInTheDocument();
    for (const challenge of detail.challenges) {
      expect(screen.getByText(challenge)).toBeInTheDocument();
    }
    expect(screen.getByText(detail.outcomeAndLearnings)).toBeInTheDocument();
  });

  it('renders every architecture layer and its tools', () => {
    render(<CaseStudyDetail detail={detail} />);

    for (const layer of detail.architecture) {
      expect(screen.getByText(layer.label)).toBeInTheDocument();
      for (const tool of layer.tools) {
        expect(screen.getAllByText(tool).length).toBeGreaterThan(0);
      }
    }
  });

  it('renders every impact card with its before and after states', () => {
    render(<CaseStudyDetail detail={detail} />);

    for (const metric of detail.keyMetrics) {
      // `getAllByText` because a value can legitimately appear more
      // than once (e.g. "100%" on two different cards).
      expect(screen.getAllByText(metric.value).length).toBeGreaterThan(0);
      expect(screen.getAllByText(metric.label).length).toBeGreaterThan(0);
      if (metric.before) {
        expect(screen.getByText(metric.before)).toBeInTheDocument();
      }
      if (metric.after) {
        expect(screen.getByText(metric.after)).toBeInTheDocument();
      }
    }
  });

  it('renders the code snippet with a copy control', () => {
    render(<CaseStudyDetail detail={detail} />);

    const snippet = detail.codeHighlight;
    if (!snippet) throw new Error('rs-sjoliv has no code snippet');

    expect(screen.getByText(snippet.filename ?? '')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /copy code to clipboard/i }),
    ).toBeInTheDocument();
  });

  it('renders nothing when the project has no deep write-up', () => {
    const { container } = render(<CaseStudyDetail detail={undefined} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe('getCaseStudyDetail', () => {
  it('resolves the database slug', () => {
    expect(getCaseStudyDetail('rs-sjoliv')?.slug).toBe('rs-sjoliv');
    expect(getCaseStudyDetail('client-norway-release')?.slug).toBe(
      'client-norway-release',
    );
    expect(getCaseStudyDetail('client-international')?.slug).toBe(
      'client-international',
    );
  });

  it('resolves the static-data alias to the same case study', () => {
    expect(getCaseStudyDetail('norway-release-programme')?.slug).toBe(
      'client-norway-release',
    );
    expect(
      getCaseStudyDetail('multi-industry-qa-architecture')?.slug,
    ).toBe('client-international');
  });

  it('returns undefined for an unknown slug', () => {
    expect(getCaseStudyDetail('does-not-exist')).toBeUndefined();
  });
});
