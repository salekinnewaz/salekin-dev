// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { describe, it, expect, vi, beforeEach } from 'vitest';

/**
 * The custom analytics events.
 *
 * These assert the *contract* with the Vercel dashboard: the event
 * names are what the dashboard groups by, so a rename silently
 * orphans the history of every event. The properties are what make
 * the events useful — a `case_study_open` without a slug cannot tell
 * which case study was read.
 */

const track = vi.fn();

vi.mock('@vercel/analytics', () => ({ track }));

const {
  trackCalendlyClick,
  trackResumeOpen,
  trackResumePrint,
  trackContactSubmit,
  trackCaseStudyOpen,
  trackNpmPackageClick,
} = await import('./events');

beforeEach(() => {
  track.mockClear();
});

describe('analytics events', () => {
  it('reports a Calendly click with where it happened', () => {
    trackCalendlyClick('services');

    expect(track).toHaveBeenCalledTimes(1);
    expect(track).toHaveBeenCalledWith('calendly_click', { source: 'services' });
  });

  it('reports a resume open with where it happened', () => {
    trackResumeOpen('hero');

    expect(track).toHaveBeenCalledWith('resume_open', { source: 'hero' });
  });

  it('reports a contact submission with the service that was chosen', () => {
    trackContactSubmit('api-testing');

    expect(track).toHaveBeenCalledWith('contact_submit', {
      service: 'api-testing',
    });
  });

  it('reports a case study open with its slug', () => {
    trackCaseStudyOpen('rs-sjoliv', 'work_section');

    expect(track).toHaveBeenCalledWith('case_study_open', {
      slug: 'rs-sjoliv',
      source: 'work_section',
    });
  });

  it('reports a resume print with where it happened', () => {
    trackResumePrint('resume_page');

    expect(track).toHaveBeenCalledWith('resume_print', {
      source: 'resume_page',
    });
  });

  it('reports an npm package click with the package and the source', () => {
    trackNpmPackageClick('playwright-summary-reporter', 'contact_social');

    expect(track).toHaveBeenCalledWith('npm_package_click', {
      package: 'playwright-summary-reporter',
      source: 'contact_social',
    });
  });

  it('uses the exact event names the dashboard groups by', () => {
    // A rename here would orphan the dashboard's history, so the
    // names are pinned.
    trackCalendlyClick('services');
    trackResumeOpen('hero');
    trackResumePrint('resume_page');
    trackContactSubmit('api-testing');
    trackCaseStudyOpen('rs-sjoliv', 'work_section');
    trackNpmPackageClick('playwright-summary-reporter', 'hero_metric');

    expect(track.mock.calls.map((call) => call[0])).toEqual([
      'calendly_click',
      'resume_open',
      'resume_print',
      'contact_submit',
      'case_study_open',
      'npm_package_click',
    ]);
  });
});
