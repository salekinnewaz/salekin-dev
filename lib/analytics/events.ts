'use client';

import { track } from '@vercel/analytics';

/**
 * Custom analytics events.
 *
 * The names are the ones the Vercel dashboard groups by, so they are
 * deliberately terse and stable — renaming one orphans its history.
 *
 * Every helper is a thin wrapper around `track()` rather than a raw
 * call at each site, so the event names live in exactly one place and
 * a typo is a type error instead of a silently mis-named event.
 *
 * `track()` is a no-op outside a browser (and when the analytics script
 * has not loaded yet — the package queues those calls), so calling it
 * during SSR or in a test is safe.
 */

/** A visitor clicked through to the Calendly discovery-call scheduler. */
export function trackCalendlyClick(source: string): void {
  track('calendly_click', { source });
}

/** A visitor opened the resume preview modal. */
export function trackResumeOpen(source: string): void {
  track('resume_open', { source });
}

/** A visitor submitted the contact form successfully. */
export function trackContactSubmit(service: string): void {
  track('contact_submit', { service });
}

/** A visitor opened a case study. `slug` identifies which one. */
export function trackCaseStudyOpen(slug: string, source: string): void {
  track('case_study_open', { slug, source });
}
