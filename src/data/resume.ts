/**
 * The resume document.
 *
 * This module assembles the `/resume` page's content from the same
 * sources the rest of the site reads — the career timeline, the
 * credentials, the education rows, the stack groups — so the resume
 * can never state something the rest of the site contradicts.
 *
 * Two rules govern the shape of the content, because this page has two
 * different readers:
 *
 *   1. **An ATS.** Applicant Tracking Systems parse plain, linear
 *      HTML. They do not run JavaScript, they do not read CSS
 *      generated content, and they score a resume by whether the text
 *      is in a predictable order: contact details, then a summary,
 *      then experience in reverse-chronological order, then skills.
 *      Every section here is a flat list of text, in that order, with
 *      no nested interactivity and nothing hidden behind a click.
 *
 *   2. **A human skimming.** The page is also read on screen, so it
 *      keeps the site's visual design system — the same type scale,
 *      the same accent colours, the same spacing rhythm as every other
 *      page.
 *
 * The reconciliation is that the ATS-friendly markup *is* the
 * on-screen markup. There is no separate "ATS version" — one document,
 * two readers, no divergence. That is the only way the two can stay
 * in sync.
 *
 * The "Print / Save as PDF" action uses the browser's own print
 * pipeline with a `@media print` stylesheet (see app/globals.css), so
 * the PDF a reader saves is this page — not a stale attachment that
 * has drifted from the site.
 */

/**
 * The canonical resume PDF.
 *
 * The verified CV document. The `/resume` page is the readable,
 * always-current HTML version of the same facts; this file is the
 * canonical signed document.
 */
export const RESUME_PDF_URL = '/Md_Salekin_Newaz.pdf';

/**
 * The contact block.
 *
 * Plain text, in the order an ATS expects it: email, phone location,
 * then the professional profiles. The phone number is deliberately not
 * published — a plaintext number in public HTML is a scraper target,
 * and it is shared on request.
 */
export const RESUME_CONTACT = {
  email: 'salekinnewaz0@gmail.com',
  location: 'Dhaka, Bangladesh',
  linkedin: 'https://www.linkedin.com/in/md-salekin-newaz',
  github: 'https://github.com/salekinnewaz',
} as const;

/**
 * The dev.to profile.
 *
 * A real, public profile with published articles. It earns its place
 * in `Person.sameAs` for the same reason the npm package page does:
 * it is a surface where the same person publishes under their own
 * name, so a crawler can corroborate the identity across sites rather
 * than taking the site's word for it.
 *
 * The username is `md_salekin_newaz` — the shorter `salekin_newaz`
 * also resolves, but dev.to redirects it here, so the canonical form
 * is the one written down.
 */
export const DEVTO_PROFILE_URL = 'https://dev.to/md_salekin_newaz';

/**
 * The professional summary.
 *
 * Written to be read on its own. An ATS scores a summary against the
 * job description it is screening against, so it names the role, the
 * domain, the tooling and the sector — the four things a recruiter
 * filters on — rather than describing the person.
 */
export const RESUME_SUMMARY =
  'Senior Software QA Engineer with 5+ years across web, mobile, API and IoT products. ISTQB® Certified, delivering Playwright test automation, AI-driven QA workflows, API and performance testing, and release sign-off for international clients in Norway, Canada and the USA.';

/**
 * The core competency keywords, grouped.
 *
 * These are the terms an ATS keyword-matches against the job
 * description. Every entry here is a technology the candidate actually
 * uses in shipped work — there is no padding with tools that were
 * only read about.
 */
export const RESUME_COMPETENCIES: readonly {
  label: string;
  items: readonly string[];
}[] = [
  {
    label: 'Test Automation',
    items: [
      'Playwright',
      'TypeScript',
      'Selenium',
      'Page Object Model',
      'Fixtures',
      'Data-driven testing',
      'E2E testing',
    ],
  },
  {
    label: 'API & Performance Testing',
    items: [
      'Postman',
      'Swagger',
      'REST API testing',
      'k6',
      'JMeter',
      'Load testing',
      'Database testing',
      'SQL',
    ],
  },
  {
    label: 'AI-Driven QA',
    items: [
      'GitHub Copilot',
      'Model Context Protocol',
      'Azure Boards MCP',
      'Prompt engineering',
      'AI test generation',
      'AI-assisted triage',
    ],
  },
  {
    label: 'CI/CD & Cloud',
    items: [
      'GitHub Actions',
      'Azure DevOps',
      'AWS IoT Core',
      'DynamoDB',
      'Jira',
      'CI/CD pipelines',
      'Release management',
    ],
  },
  {
    label: 'Quality Practice',
    items: [
      'Test strategy',
      'Risk-based testing',
      'UAT coordination',
      'Release readiness',
      'Requirements analysis',
      'Test plan authoring',
      'Bug reporting',
      'Sprint ceremonies',
    ],
  },
] as const;

/**
 * The experience section, as a flat list.
 *
 * Reverse-chronological — the same order the career timeline uses.
 * Each entry keeps the role, the employer, the location, the period
 * and the accomplishment bullets as plain text, because that is what
 * an ATS extracts.
 */
export type ResumeRole = {
  id: string;
  role: string;
  company: string;
  location: string;
  period: string;
  summary: string;
  bullets: readonly string[];
};

export function resumeRoles(
  career: readonly {
    id: string;
    role: string;
    company: string;
    location: string;
    period: string;
    summary: string;
    bullets: readonly string[];
  }[],
): ResumeRole[] {
  return career.map((entry) => ({
    id: entry.id,
    role: entry.role,
    company: entry.company,
    location: entry.location,
    period: entry.period,
    summary: entry.summary,
    bullets: entry.bullets,
  }));
}

/**
 * The education rows, formatted for display.
 *
 * `degree`, `institution` and the year range — in that order, which is
 * the order a CV template expects.
 */
export function resumeEducation(
  education: readonly {
    institution: string;
    degree: string;
    startYear: number;
    endYear: number;
    description: string | null;
  }[],
): { id: string; degree: string; institution: string; period: string; detail: string | null }[] {
  return education.map((row) => ({
    id: `${row.institution}-${row.startYear}`,
    degree: row.degree,
    institution: row.institution,
    period: `${row.startYear} — ${row.endYear}`,
    detail: row.description,
  }));
}

/**
 * The certifications section.
 *
 * Label and issuing body, one line each. The ISSB Foundation
 * certification is listed first because it is the one a recruiter
 * checks first.
 */
export type ResumeCertification = {
  id: string;
  label: string;
  detail: string;
};

export function resumeCertifications(
  credentials: readonly { label: string; detail: string }[],
): ResumeCertification[] {
  return credentials.map((c, i) => ({
    id: `cert-${i}`,
    label: c.label,
    detail: c.detail,
  }));
}
