'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ResumeModal } from './ResumeModal';
import { QualityGateBadge } from './QualityGateBadge';
import type { QaGateResult } from '@/lib/github/workflow-status';
import { trackResumeOpen } from '@/lib/analytics/events';

const EMAIL = 'salekinnewaz0@gmail.com';
const LINKEDIN = 'https://www.linkedin.com/in/md-salekin-newaz';
// The `salekinnewaz` account owns this site's repo, the published
// reporter and the GitHub Pages deployment. The older `salekin-newaz`
// account holds the practice repos.
const GITHUB = 'https://github.com/salekinnewaz';

/**
 * Footer — a single hairline-separated row.
 *
 * The previous footer was a stacked two-line block duplicated between
 * `app/layout.tsx` and `components/site/Footer.tsx`. The refactor keeps
 * one component, rendered once from the layout, and collapses it into a
 * single row: identity on the left, contact handles and social links on
 * the right.
 *
 * The phone number is deliberately not published here. A plaintext
 * number in public HTML is a scraper target; it is shared on request.
 *
 * The `qaGate` prop carries the live quality-gate status, fetched on
 * the server by the layout. It is passed in rather than fetched here
 * because this component is a client component — the badge must not
 * issue a request from the browser.
 */
export function Footer({ qaGate }: { qaGate: QaGateResult }) {
  const [showResume, setShowResume] = useState(false);
  const year = new Date().getFullYear();

  return (
    <footer className="relative border-t border-[var(--color-border)]">
      <div className="mx-auto flex max-w-[1480px] flex-col items-center justify-between gap-3 px-5 py-5 sm:px-6 md:flex-row md:gap-6">
        {/* Identity */}
        <div className="flex items-center gap-3">
          <p className="font-mono text-[0.7rem] text-[var(--color-muted)]">
            © {year}{' '}
            <span className="text-[var(--color-fg-2)]">Md Salekin Newaz</span>
          </p>
          {/* The site's own test results — evidence, not decoration. */}
          <QualityGateBadge result={qaGate} />
        </div>

        {/* Links */}
        <nav
          aria-label="Footer"
          className="flex flex-wrap items-center justify-center gap-x-1 font-mono text-[0.7rem] text-[var(--color-muted)]"
        >
          <Link
            href="/blog"
            className="inline-flex min-h-8 items-center rounded-md px-2 transition-colors hover:text-[var(--color-accent)]"
          >
            Blog
          </Link>
          {/*
            The full resume page. The button below opens the quick
            preview modal; this is the standalone, indexable,
            ATS-readable document — the one a recruiter can link to
            and an applicant-tracking system can parse.
          */}
          <Link
            href="/resume"
            data-testid="footer-resume-link"
            className="inline-flex min-h-8 items-center rounded-md px-2 transition-colors hover:text-[var(--color-accent)]"
          >
            Full resume
          </Link>
          <a
            href={`mailto:${EMAIL}`}
            className="inline-flex min-h-8 items-center rounded-md px-2 transition-colors hover:text-[var(--color-accent)]"
          >
            {EMAIL}
          </a>
          <a
            href={LINKEDIN}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-8 items-center rounded-md px-2 transition-colors hover:text-[var(--color-accent)]"
          >
            LinkedIn
          </a>
          <a
            href={GITHUB}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-8 items-center rounded-md px-2 transition-colors hover:text-[var(--color-accent)]"
          >
            GitHub
          </a>
          <button
            type="button"
            onClick={() => {
              setShowResume(true);
              trackResumeOpen('footer');
            }}
            className="inline-flex min-h-8 items-center rounded-md px-2 transition-colors hover:text-[var(--color-accent)]"
          >
            Resume
          </button>
        </nav>
      </div>

      {showResume ? <ResumeModal onClose={() => setShowResume(false)} /> : null}
    </footer>
  );
}
