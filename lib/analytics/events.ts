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

/**
 * A visitor printed the resume or saved it to PDF.
 *
 * Separate from `resume_open` because the two answer different
 * questions: `resume_open` measures how often the resume is *seen*,
 * `resume_print` measures how often it is actually *taken away*. A
 * recruiter printing the PDF is the strongest single intent signal
 * on the site, so it gets its own event rather than being folded into
 * an open count.
 */
export function trackResumePrint(source: string): void {
  track('resume_print', { source });
}

/**
 * A visitor clicked through to the npm package page.
 *
 * `package` names which package — the site publishes one today, but
 * the helper is generic so a second package does not need a second
 * event name (and orphan a dashboard series).
 */
export function trackNpmPackageClick(
  packageName: string,
  source: string,
): void {
  track('npm_package_click', { package: packageName, source });
}

/** A visitor submitted the contact form successfully. */
export function trackContactSubmit(service: string): void {
  track('contact_submit', { service });
}

/** A visitor opened a case study. `slug` identifies which one. */
export function trackCaseStudyOpen(slug: string, source: string): void {
  track('case_study_open', { slug, source });
}
