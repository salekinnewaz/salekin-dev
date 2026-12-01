import type { Metadata } from 'next';
import Link from 'next/link';
import { ResumePrintButton } from '@/components/site/ResumePrintButton';
import { getSiteSettings } from '@/lib/queries/site';
import { listEducationOrdered } from '@/lib/queries/education';
import {
  CAREER,
  CREDENTIALS,
  yearsOfExperience,
} from '@/src/data/experience';
import {
  RESUME_COMPETENCIES,
  RESUME_CONTACT,
  RESUME_PDF_URL,
  RESUME_SUMMARY,
  resumeCertifications,
  resumeEducation,
  resumeRoles,
} from '@/src/data/resume';
import { SITE_URL } from '@/src/lib/site';
import { routeAlternates } from '@/lib/seo/alternates';
import { longFormTitle, strictDescription } from '@/lib/seo/metadata';

import { routeOpenGraph } from '@/lib/seo/open-graph';
import { PERSON_REFERENCE } from '@/lib/seo/json-ld';

/**
 * The resume page.
 *
 * An indexable, ATS-readable resume. Recruiters land here from search
 * results, from LinkedIn, and from the "Download CV" link on the
 * about page — three different entry points, one document.
 *
 * The design constraint that shaped everything: **the same markup is
 * the ATS version and the human version.** There is no separate
 * machine-readable document and no hidden "print view". An ATS reads
 * the same flat, linear, unhidden HTML that a human reads; the
 * `@media print` rules in `app/globals.css` strip the chrome and set
 * the page size when a reader prints it to PDF.
 *
 * That means:
 *
 *   - Every section is a flat list of text, in ATS order — contact,
 *     summary, experience (reverse-chronological), competencies,
 *     certifications, education.
 *   - Nothing is behind a click, an accordion, or a `sr-only` span.
 *   - Nothing depends on JavaScript. The page is a server component.
 *
 * The JSON-LD is a `ProfilePage` node referencing the site's existing
 * `#person` entity — this page describes the same person the rest of
 * the knowledge graph describes, so it joins that graph rather than
 * starting a second one.
 */

const RESUME_DESCRIPTION = strictDescription(
  'Resume of Md Salekin Newaz, Senior Software QA Engineer and ISTQB® Certified professional with 5+ years in Playwright, API and load testing.',
);

export const metadata: Metadata = {
  // The long-form title builder, not `seoMetadataTitle()`: this page's
  // headline is written to fit with the short `| Salekin` suffix, and
  // the builder refuses rather than chopping the headline off.
  //
  // The spec's original title — "Resume — Md Salekin Newaz | Senior QA
  // & Playwright Engineer" — is 59 characters raw, but `&` renders as
  // `&amp;`, so the ESCAPED form is 63 and blew the 60-character
  // search-result window. The `| Salekin` suffix costs 9 characters
  // against the full name's 22, which buys back enough room to keep
  // both load-bearing keywords ("Senior QA" and "Playwright") whole.
  // An abbreviation like "Eng" reads as a cut-off string in a search
  // snippet, which is worse than a shorter clean phrase. The full
  // role, "Senior Software QA Engineer", is the page's H1, its role
  // line, and the first words of its summary, so the exact match is
  // still on the page.
  title: longFormTitle('Resume — Senior QA & Playwright Engineer'),
  description: RESUME_DESCRIPTION,
  alternates: routeAlternates('/resume'),
  // The OpenGraph title is not length-limited — it is a social card
  // headline, not a search snippet — so it keeps the full role and the
  // full name.
  //
  // The description IS the same one the meta tag uses. A social card
  // that says something different from the search result is two
  // different claims about the same page, and only one of them is
  // what a reader actually lands on.
  // See lib/seo/open-graph.ts.
  ...routeOpenGraph({
    path: '/resume',
    title: 'Resume — Md Salekin Newaz | Senior QA & Playwright Engineer',
    description: RESUME_DESCRIPTION,
    type: 'profile',
  }),
};

// The resume is assembled from the database-backed identity and
// education rows plus the static career data, so it is revalidated
// hourly and served from the edge cache — see lib/site/revalidate.ts.
export const revalidate = 3600;

export default async function ResumePage() {
  const [{ identity }, education] = await Promise.all([
    getSiteSettings(),
    listEducationOrdered(),
  ]);

  const roles = resumeRoles(CAREER);
  const certifications = resumeCertifications(CREDENTIALS);
  const educationRows = resumeEducation(education);

  // The ProfilePage node for this route. It references the site's
  // single `#person` entity — this page is a view of the same person,
  // not a second entity.
  const jsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    '@id': `${SITE_URL}/resume#webpage`,
    url: `${SITE_URL}/resume`,
    name: 'Resume — Md Salekin Newaz',
    inLanguage: 'en',
    isPartOf: { '@id': `${SITE_URL}/#website` },
    mainEntity: PERSON_REFERENCE,
    dateModified: new Date().toISOString(),
    description: RESUME_SUMMARY,
  };

  return (
    <article className="resume-page mx-auto w-full max-w-3xl px-5 py-16 sm:px-8 sm:py-20">
      {/* ─── Header ─── */}
      <header className="resume-header flex flex-col gap-3 border-b border-border pb-7">
        <span className="font-mono text-xs uppercase tracking-widest text-muted">
          Resume
        </span>
        <h1
          className="heading-display heading-gradient text-4xl sm:text-5xl"
          data-testid="resume-h1"
        >
          Md Salekin Newaz
        </h1>
        <p className="font-mono text-sm uppercase tracking-widest text-fg-2 sm:text-base">
          Senior Software QA Engineer · ISTQB® Certified · Brain Station 23
        </p>

        {/*
          The contact block. Plain text, in ATS order, every item
          rendered as visible text — an ATS that cannot execute
          JavaScript still reads the email address and the location.
        */}
        <address
          className="resume-contact not-italic"
          data-testid="resume-contact"
        >
          <a
            href={`mailto:${RESUME_CONTACT.email}`}
            className="text-accent hover:underline"
          >
            {RESUME_CONTACT.email}
          </a>
          <span aria-hidden="true"> · </span>
          <span>{RESUME_CONTACT.location}</span>
          <span aria-hidden="true"> · </span>
          <a
            href={RESUME_CONTACT.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="text-accent hover:underline"
          >
            linkedin.com/in/md-salekin-newaz
          </a>
          <span aria-hidden="true"> · </span>
          <a
            href={RESUME_CONTACT.github}
            target="_blank"
            rel="noopener noreferrer"
            className="text-accent hover:underline"
          >
            github.com/salekinnewaz
          </a>
        </address>

        {/*
          The two actions. The print button is a real `<button>` with
          an inline handler so it works without a hydration round trip
          being required for the click to land.

          `resume_print` is tracked in Task 9; the button carries the
          hook now so the wiring is in one place.
        */}
        <div className="resume-actions mt-2 flex flex-wrap items-center gap-2">
          <ResumePrintButton className="btn-outline magnetic" />
          <a
            href={RESUME_PDF_URL}
            download="Md_Salekin_Newaz.pdf"
            className="btn-outline magnetic"
          >
            Download PDF <span aria-hidden="true">↓</span>
          </a>
        </div>
      </header>

      {/* ─── Summary ─── */}
      <section className="resume-section" aria-labelledby="resume-summary-h">
        <h2 id="resume-summary-h" className="resume-section-title">
          Summary
        </h2>
        <p className="resume-summary" data-testid="resume-summary">
          {RESUME_SUMMARY}
        </p>
      </section>

      {/* ─── Experience ─── */}
      <section className="resume-section" aria-labelledby="resume-experience-h">
        <h2 id="resume-experience-h" className="resume-section-title">
          Experience
        </h2>
        <ol className="resume-roles">
          {roles.map((role) => (
            <li key={role.id} className="resume-role">
              <div className="resume-role-head">
                <h3 className="resume-role-title">
                  {role.role} — {role.company}
                </h3>
                <p className="resume-role-meta">
                  {role.period} · {role.location}
                </p>
              </div>
              <p className="resume-role-summary">{role.summary}</p>
              <ul className="resume-bullets">
                {role.bullets.map((bullet, i) => (
                  <li key={i}>{bullet}</li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </section>

      {/* ─── Competencies ─── */}
      <section className="resume-section" aria-labelledby="resume-skills-h">
        <h2 id="resume-skills-h" className="resume-section-title">
          Core Competencies
        </h2>
        {/*
          Each group is a definition list so the category is bound to
          its terms. The terms are plain text inside the list — an ATS
          keyword-matches on the strings, not on the markup, so the
          categories are for the human reader and the terms are for the
          machine.
        */}
        <dl className="resume-skills">
          {RESUME_COMPETENCIES.map((group) => (
            <div key={group.label} className="resume-skill-row">
              <dt className="resume-skill-label">{group.label}</dt>
              <dd className="resume-skill-items">{group.items.join(' · ')}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* ─── Certifications ─── */}
      <section className="resume-section" aria-labelledby="resume-certifications-h">
        <h2 id="resume-certifications-h" className="resume-section-title">
          Certifications
        </h2>
        <ul className="resume-certs">
          {certifications.map((cert) => (
            <li key={cert.id} className="resume-cert">
              <span className="resume-cert-label">{cert.label}</span>
              <span className="resume-cert-detail"> — {cert.detail}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* ─── Education ─── */}
      <section className="resume-section" aria-labelledby="resume-education-h">
        <h2 id="resume-education-h" className="resume-section-title">
          Education
        </h2>
        <ul className="resume-education">
          {educationRows.map((row) => (
            <li key={row.id} className="resume-edu">
              <span className="resume-edu-degree">{row.degree}</span>
              <span className="resume-edu-detail">
                {' '}
                — {row.institution}, {row.period}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <footer className="resume-footer">
        <p>
          References available on request. Verified CV:{' '}
          <a href={RESUME_PDF_URL} className="text-accent hover:underline">
            {RESUME_PDF_URL}
          </a>
        </p>
        <Link href="/#contact" className="text-accent hover:underline">
          Contact
        </Link>
      </footer>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
    </article>
  );
}
