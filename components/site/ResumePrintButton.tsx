'use client';

import { trackResumePrint } from '@/lib/analytics/events';

/**
 * ResumePrintButton — the "Print / Save as PDF" action.
 *
 * A client component because it needs an event handler, and because
 * `window.print()` does not exist on the server. The page that hosts
 * it is a server component; this is the only part of it that needs to
 * run in the browser.
 *
 * The handler calls `window.print()` directly rather than opening a
 * print dialog with pre-set options — the browser's own print dialog
 * is where the reader chooses "Save as PDF", and that is the flow
 * every reader already knows.
 *
 * The button is hidden in print stylesheets (`.resume-actions` is
 * `display: none` under `@media print`), so it never appears on the
 * printed sheet it produces.
 *
 * The click is tracked as `resume_print` — the strongest intent signal
 * the site has, since it means a recruiter actually took the document
 * away rather than merely looked at it.
 */

export function ResumePrintButton({
  className = '',
  source = 'resume_page',
}: {
  className?: string;
  /** Where the button was rendered. Recorded with the event. */
  source?: string;
}) {
  return (
    <button
      type="button"
      data-testid="resume-print"
      onClick={() => {
        if (typeof window !== 'undefined') {
          trackResumePrint(source);
          window.print();
        }
      }}
      className={className}
    >
      <span aria-hidden="true">⎙</span>
      Print / Save as PDF
    </button>
  );
}
