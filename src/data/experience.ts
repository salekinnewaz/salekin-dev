/**
 * Career history, credentials and technical stack.
 *
 * Every date, title and institution here is taken from the verified CV
 * and the seeded Experience / Education rows. Nothing is invented.
 */

import { FALLBACK_NPM_DOWNLOADS } from '@/lib/npm/github-stats';

/** One entry in the career timeline accordion. */
export type CareerEntry = {
  /** Stable id — React key and accordion panel id. */
  id: string;
  /** Job title. */
  role: string;
  /** Employer. */
  company: string;
  /** Location. */
  location: string;
  /** Display period, e.g. "Jan 2025 — Present". */
  period: string;
  /** One-line summary under the role. */
  summary: string;
  /** Accomplishment bullets revealed when the accordion is expanded. */
  bullets: readonly string[];
  /** Whether the entry is expanded by default. */
  defaultOpen: boolean;
};

/**
 * The month the career started — the earliest role on the timeline
 * (SEBPO, Nov 2021). This is the single anchor for every
 * "years of experience" figure the site states, so the number can never
 * drift out of sync with the timeline below.
 */
export const CAREER_START = { year: 2021, month: 10 } as const; // month is 0-indexed: 10 = November

/**
 * Years of professional QA experience, computed from `CAREER_START` to
 * today. Floored, so it only counts a year once it is genuinely
 * complete — the same convention a CV uses.
 *
 * Every surface that states a number of years (the hero metric, the
 * experience intro, the About page, the JSON-LD description) reads this
 * one function. That is what guarantees the "5+" in one section can
 * never disagree with a hand-written number in another section.
 */
export function yearsOfExperience(now: Date = new Date()): number {
  const elapsed =
    (now.getFullYear() - CAREER_START.year) * 12 +
    (now.getMonth() - CAREER_START.month);
  return Math.max(0, Math.floor(elapsed / 12));
}

/**
 * The years-of-experience figure as it appears in copy: a bare number
 * with a trailing "+" (e.g. `"5+"`).
 */
export function yearsOfExperienceLabel(now: Date = new Date()): string {
  return `${yearsOfExperience(now)}+`;
}

/**
 * The career span as a human-readable string, e.g. `"Nov 2021 — Present"`.
 * Used wherever the site names the start of the career.
 */
export function careerSpanLabel(): string {
  return 'Nov 2021 — Present';
}

/**
 * The career timeline. Ordered newest first. The senior role is expanded
 * by default; the rest collapse smoothly.
 */
export const CAREER: readonly CareerEntry[] = [
  {
    id: 'brain-station-23-senior',
    role: 'Senior Software QA Engineer',
    company: 'Brain Station 23',
    location: 'Dhaka, Bangladesh',
    period: 'Jan 2025 — Present',
    summary:
      'QA strategy and release sign-off across 4+ concurrent international projects in logistics, oil & gas, IoT, e-commerce and rideshare — with clients in Norway, Canada and the USA.',
    bullets: [
      'Led end-to-end QA strategy across 4+ concurrent international projects — defining test scope, risk coverage and release sign-off criteria',
      'Maintained Playwright E2E frameworks with Page Object Models and data-driven layers, integrated into GitHub Actions — reducing regression cycles by up to 60%',
      'Led QA and delivered 3 production releases for a Norway-based client, coordinating UAT, client sign-off and release readiness',
      'Drove API and performance testing with Postman, Swagger, k6 and JMeter across high-load production environments',
      'Pioneered AI-driven QA workflows — Copilot for automation generation, MCP integration with Azure Boards for defect and sprint reporting',
      'Mentored junior QA engineers through code review, test architecture guidance and hands-on Playwright training',
      'Supported presales by demonstrating testing frameworks and QA process maturity to prospective clients',
    ],
    defaultOpen: true,
  },
  {
    id: 'brain-station-23-sqa',
    role: 'Software QA Engineer',
    company: 'Brain Station 23',
    location: 'Dhaka, Bangladesh',
    period: 'Jan 2024 — Dec 2024',
    summary:
      'Mid-level QA across web, mobile, API and IoT products on multiple concurrent client engagements.',
    bullets: [
      'Developed and executed comprehensive test plans — manual and automated — from project requirements',
      'Coordinated and supported UAT, ensuring products met quality standards before client sign-off',
      'Ran performance testing with k6 and JMeter and continuously improved the testing strategy',
      'Performed API testing with Swagger and Postman, and database testing with SQL and AWS DynamoDB',
      'Tested IoT projects on AWS IoT Core, AppSync and SQS, managing multiple dynamic projects one-to-one',
      'Took ownership of product quality, giving feedback on test coverage, risks and overall product integrity',
    ],
    defaultOpen: false,
  },
  {
    id: 'brain-station-23-associate',
    role: 'Associate Software QA Engineer',
    company: 'Brain Station 23',
    location: 'Dhaka, Bangladesh',
    period: 'May 2022 — Dec 2023',
    summary:
      'Project: RS Sjoliv — the Redningsselskapet (Norwegian Sea Rescue Society) member portal. Full-cycle QA from requirement analysis through production release.',
    bullets: [
      'Tested the RS Sjoliv member portal web application end to end, including membership and authentication flows',
      'Analyzed client requirements, prepared test data and authored the test plan and test cases',
      'Ran API testing with Postman and Swagger, and load testing with k6 and JMeter',
      'Reported bugs on Azure DevOps and ran regression and sanity testing every sprint',
      'Wrote Selenium automation scripts for the highest-churn manual cases',
      'Participated in backlog grooming, sprint planning, sprint review and retrospectives',
    ],
    defaultOpen: false,
  },
  {
    id: 'brain-station-23-trainee',
    role: 'Trainee Software QA Engineer',
    company: 'Brain Station 23',
    location: 'Dhaka, Bangladesh',
    period: 'Jan 2022 — Apr 2022',
    summary:
      'QA trainee role — automation fundamentals, JMeter load testing and Postman API testing.',
    bullets: [
      'Requirement analysis on client projects',
      'Automation learning and implementation',
      'Load testing with JMeter on TEQ projects',
      'API testing with Postman — practice and implementation',
    ],
    defaultOpen: false,
  },
  {
    id: 'sebpo-trainee',
    role: 'Trainee QA Engineer',
    company: 'SEBPO',
    location: 'Bangladesh',
    period: 'Nov 2021 — Dec 2021',
    summary:
      'Trainee QA — cross-browser and cross-OS consistency testing, test data preparation and planning.',
    bullets: [
      'Analyzed client requirements',
      'Checked consistency across browsers and operating systems',
      'Reported QA-related issues to developers',
      'Tested creative banners and ads',
      'Prepared test data and test plans',
    ],
    defaultOpen: false,
  },
] as const;

/** A credential shown in the Verified Credentials card. */
export type Credential = {
  /** Credential name. */
  label: string;
  /** Issuing body, or the year for a dated credential. */
  detail: string;
  /** True when this credential is the headline (ISTQB® Foundation). */
  featured?: boolean;
  /**
   * Optional link to where the credential can be independently checked.
   *
   * When present, the card renders a "Verify ↗" link. Leaving it off
   * is the honest default — a link that 404s is worse than no link.
   *
   * TODO(salekin): paste the real verification URLs here.
   *   - ISTQB: the "Successful Candidate Register" entry at
   *     https://www.istqb.org/certifications/certified-tester-foundation-level
   *     (the register itself is not public, so consider the ISTQB
   *     "Verify a Certificate" form or a Credly badge).
   *   - Credly: https://credly.com/<your-profile>
   *   - AWS: https://aws.amazon.com/verification (the SkillsBuild
   *     "View my achievements" link).
   *   - Cisco: https://skillsforall.com/ (NetAcad "My Learning" →
   *     Achievements → share).
   *   - NVIDIA DLI: https://www.nvidia.com/en-us/training/ (the DLI
   *     "My Learning" achievements page).
   */
  verifyUrl?: string;
};

/**
 * The verified credentials. `istqb` is the headline badge; the rest
 * render as compact pills.
 */
export const CREDENTIALS: readonly Credential[] = [
  {
    label: 'ISTQB® Certified Tester — Foundation Level',
    detail: 'International Software Testing Qualifications Board',
    featured: true,
    // TODO(salekin): add the ISTQB candidate register / Credly link.
    verifyUrl: undefined,
  },
  {
    label: 'B.Sc. in Computer Science & Engineering',
    detail: 'International Islamic University Chittagong · 2016–2020',
    featured: true,
  },
  {
    label: 'AWS Cloud Foundations',
    detail: 'Amazon Web Services',
    // TODO(salekin): add the AWS SkillsBuild achievements link.
    verifyUrl: undefined,
  },
  {
    label: 'Cisco IoT',
    detail: 'Cisco Networking Academy',
    // TODO(salekin): add the NetAcad achievements share link.
    verifyUrl: undefined,
  },
  {
    label: 'NVIDIA DLI — Deep Learning',
    detail: 'NVIDIA Deep Learning Institute',
    // TODO(salekin): add the NVIDIA DLI achievements link.
    verifyUrl: undefined,
  },
  {
    label: 'GitHub Copilot for QA',
    detail: 'GitHub',
  },
] as const;

/** One row in the Core Technical Stack matrix. */
export type StackGroup = {
  /** Row label. */
  label: string;
  /** Monospace technology pills. */
  items: readonly string[];
};

/**
 * The 4 categorised technical stack rows shown in the stack matrix card.
 */
export const STACK_GROUPS: readonly StackGroup[] = [
  {
    label: 'Automation',
    items: ['Playwright', 'TypeScript', 'Selenium', 'Page Object Model'],
  },
  {
    label: 'AI & Workflows',
    items: ['GitHub Copilot', 'Azure Boards MCP', 'Prompt Engineering'],
  },
  {
    label: 'API & Perf',
    items: ['Postman', 'Swagger', 'k6', 'JMeter', 'REST'],
  },
  {
    label: 'Cloud & CI/CD',
    items: [
      'GitHub Actions',
      'Azure DevOps',
      'AWS IoT Core',
      'DynamoDB',
      'Jira',
    ],
  },
] as const;

/**
 * The 4 headline credibility metrics shown in the bar directly beneath
 * the hero. Every number is drawn from the verified CV.
 *
 * `icon` is the key for the glyph that sits to the left of the number.
 *
 * The fourth metric carries extra content that the other three do not:
 * a link to the published package, and a supporting line about open
 * source. `link` and `supporting` are therefore optional — a metric
 * without them renders as a plain number / label / detail triple.
 *
 * `npmDownloads` is the live download count fetched from the npm
 * registry. When it is supplied, the metric shows the live figure;
 * when it is not, it falls back to the last known good total. The
 * count never appears as an invented number.
 *
 * This is a function rather than a constant because the first metric's
 * value is derived from `CAREER_START` — see `yearsOfExperience`.
 */
export function credibilityMetrics(
  now: Date = new Date(),
  npmDownloads?: number | null,
): readonly {
  value: string;
  label: string;
  detail: string;
  icon: 'briefcase' | 'globe' | 'rocket' | 'package';
  /** Optional link shown under the label — the published package. */
  link?: {
    text: string;
    href: string;
  };
  /** Optional supporting line shown under the link. */
  supporting?: {
    text: string;
    icon: 'github';
  };
}[] {
  // The last known good download total, used when the registry cannot
  // be reached. It is a real figure, not a placeholder — imported from
  // the live-stats module so there is exactly one copy of this number
  // in the codebase.
  const downloads = npmDownloads ?? FALLBACK_NPM_DOWNLOADS;

  return [
    {
      value: yearsOfExperienceLabel(now),
      label: 'Years in QA & Development',
      detail: `${careerSpanLabel()}, ISTQB® Certified`,
      icon: 'briefcase',
    },
    {
      value: '10+',
      label: 'Global Projects',
      detail: 'Norway · Canada · USA',
      icon: 'globe',
    },
    {
      value: '100+',
      label: 'Production Releases',
      detail: 'Delivered with confidence',
      icon: 'rocket',
    },
    {
      // The download count is the npm registry's total for the package.
      // A live figure is preferred; the fallback keeps the metric
      // populated when the registry is unreachable.
      value: `${downloads.toLocaleString('en-US')}+`,
      label: 'npm Downloads',
      detail: '',
      icon: 'package',
      link: {
        text: 'playwright-summary-reporter',
        href: 'https://www.npmjs.com/package/playwright-summary-reporter?activeTab=versions',
      },
      supporting: {
        text: 'Open Source Contributor',
        icon: 'github',
      },
    },
  ];
}

/**
 * Back-compat alias for the previous constant export. Consumers that
 * want the metrics with the years figure evaluated should call
 * `credibilityMetrics()` instead.
 */
export const CREDIBILITY_METRICS = credibilityMetrics();
