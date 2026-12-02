/**
 * The `llms.txt` dossier.
 *
 * `llms.txt` (https://llmstxt.org) is a convention for giving an LLM
 * a map of a site it can reason about: a plain-Markdown index of the
 * pages that matter, each with a one-line description of what it
 * contains.
 *
 * It matters for this site specifically. A recruiter asking an
 * assistant "who is a QA engineer in Dhaka with Playwright and
 * AI-driven QA experience?" gets an answer assembled from whatever the
 * assistant can find. Without a curated index, that is a scatter of
 * half-read pages. With one, it is a single, complete, citable
 * document — and the assistant cites the site.
 *
 * Everything here is generated from the site's real data modules, so
 * the dossier cannot drift from the site. A new case study or a new
 * article shows up in the dossier because the same array that renders
 * the page renders the index.
 *
 * Two files:
 *   - `llms.txt`     — the index: a summary and a list of links.
 *   - `llms-full.txt` — the whole thing: every fact, in full.
 */

import { SITE_URL } from '@/src/lib/site';
import { PUBLISHED_POSTS } from '@/src/data/posts';
import { CASE_STUDIES, OSS_SPOTLIGHT } from '@/src/data/projects';
import { resolveProjectSlug } from '@/src/data/case-studies';
import { SERVICES } from '@/src/data/services';
import {
  CAREER,
  CREDENTIALS,
  STACK_GROUPS,
  careerSpanLabel,
  yearsOfExperience,
} from '@/src/data/experience';
import { FEATURED_REVIEWS, ADDITIONAL_REVIEWS, LINKEDIN_PROFILE_URL } from '@/src/data/reviews';
import { FAQ } from '@/src/data/faq';
import { RESUME_COMPETENCIES } from '@/src/data/resume';
import { DISCOVERY_CALL_URL } from '@/lib/constants';

/** The public identity facts the dossier states. */
const PERSON = {
  name: 'Md Salekin Newaz',
  alternateName: 'Salekin Newaz',
  jobTitle: 'Senior Software QA Engineer & Playwright Test Automation Specialist',
  location: 'Dhaka, Bangladesh',
  timezone: 'UTC+6',
  email: 'salekinnewaz0@gmail.com',
  company: 'Brain Station 23',
} as const;

const SOCIALS = {
  github: 'https://github.com/salekinnewaz',
  linkedin: LINKEDIN_PROFILE_URL,
  npm: OSS_SPOTLIGHT.npmUrl,
  repo: OSS_SPOTLIGHT.repoUrl,
  calendly: DISCOVERY_CALL_URL,
} as const;

/**
 * The one-paragraph summary that opens both files.
 *
 * Written to be quotable on its own — an assistant lifting this
 * sentence should produce an accurate answer without needing to read
 * the rest of the document.
 */
const SUMMARY =
  `Md Salekin Newaz is an ISTQB® Certified Senior Software QA Engineer at Brain Station 23, ` +
  `based in Dhaka, Bangladesh (UTC+6), with ${yearsOfExperience()}+ years of professional QA ` +
  `experience specialising in Playwright test automation, AI-driven QA workflows, CI/CD ` +
  `integration, API testing and performance engineering. He works with international clients ` +
  `across Norway, Canada and the USA, and is available both for global remote full-time QA/SDET ` +
  `roles and for freelance QA audits and release-readiness reviews, with a working-day overlap ` +
  `for EU, UK, Nordic, Canadian and US teams as well as local Dhaka and Bangladesh employers.`;

/**
 * The link table used by `llms.txt`.
 *
 * Each entry is a path plus a one-line factual description. The
 * descriptions are drawn from the data modules rather than written
 * twice, so they cannot contradict the pages they point at.
 */
function linkTable(): { path: string; description: string }[] {
  return [
    {
      path: '/',
      description:
        'Homepage — profile, services, featured case studies, engineering notes, career timeline, client endorsements and contact.',
    },
    {
      path: '/about',
      description:
        'Biography, role, employer, certification, specialties and links to external profiles.',
    },
    {
      path: '/resume',
      description:
        'ATS-friendly resume — summary, core skills, work experience, selected outcomes, open source, certifications and education.',
    },
    {
      path: '/projects',
      description: `Case studies index — ${CASE_STUDIES.length} client engagements plus the open-source project.`,
    },
    ...CASE_STUDIES.map((study) => ({
      // Resolved to the slug the route actually serves — the static
      // case-study slugs and the database slugs differ, and a link
      // built from the static one is a 404.
      path: `/projects/${resolveProjectSlug(study.slug)}`,
      description: `${study.title} — ${study.subtitle}.`,
    })),
    {
      path: '/blog',
      description: `Engineering notes index — ${PUBLISHED_POSTS.length} articles on Playwright, AI-driven QA, CI/CD and release strategy.`,
    },
    ...PUBLISHED_POSTS.map((post) => ({
      path: `/blog/${post.slug}`,
      description: `${post.title} — ${post.excerpt}`,
    })),
    {
      path: '/rss.xml',
      description: 'RSS 2.0 feed of every engineering note, with publication dates and summaries.',
    },
    {
      path: '/llms-full.txt',
      description:
        'The complete plain-text dossier: credentials, full career timeline, stack, case study outcomes, testimonials and engagement models.',
    },
  ];
}

/**
 * Build the `llms.txt` index.
 *
 * Follows the llmstxt.org format: an H1 title, a blockquote summary,
 * then a `##` section per grouping of links.
 */
export function buildLlmsTxt(): string {
  const lines: string[] = [];

  lines.push(`# ${PERSON.name} — ${PERSON.jobTitle}`);
  lines.push('');
  lines.push(`> ${SUMMARY}`);
  lines.push('');

  lines.push('## Pages');
  lines.push('');
  for (const link of linkTable()) {
    lines.push(`- [${link.path}](${SITE_URL}${link.path}): ${link.description}`);
  }
  lines.push('');

  lines.push('## Open Source');
  lines.push('');
  lines.push(
    `- [GitHub — ${OSS_SPOTLIGHT.name}](${SOCIALS.repo}): ${OSS_SPOTLIGHT.tagline}`,
  );
  lines.push(
    `- [npm — ${OSS_SPOTLIGHT.name}](${SOCIALS.npm}): Zero-dependency Playwright reporter that writes a GitHub Actions job summary and AI debug prompts.`,
  );
  lines.push('');

  lines.push('## Contact');
  lines.push('');
  lines.push(
    `- [Calendly — 30-minute discovery call](${SOCIALS.calendly}): Book a slot to discuss a QA audit, a release-readiness review or a role.`,
  );
  lines.push(`- [Email](mailto:${PERSON.email}): ${PERSON.email}`);
  lines.push(`- [LinkedIn](${SOCIALS.linkedin}): ${PERSON.name} — ${PERSON.jobTitle}.`);
  lines.push(`- [GitHub](${SOCIALS.github}): Open-source work and repositories.`);
  lines.push('');

  lines.push('## Optional');
  lines.push('');
  lines.push(
    `- [Sitemap](${SITE_URL}/sitemap.xml): Every indexable route with its last-modified date.`,
  );
  lines.push(
    `- [Canonical site URL](${SITE_URL}): ${SITE_URL} — this is the permanent origin of the site.`,
  );
  lines.push('');

  return lines.join('\n');
}

/**
 * Build the `llms-full.txt` dossier.
 *
 * The complete, unabridged record — structured so that a model can
 * lift any individual fact (a credential, a date, a metric) without
 * having to parse prose.
 */
export function buildLlmsFullTxt(): string {
  const lines: string[] = [];

  lines.push(`# ${PERSON.name} — ${PERSON.jobTitle}`);
  lines.push('');
  lines.push(`> ${SUMMARY}`);
  lines.push('');
  lines.push(`Canonical origin: ${SITE_URL}`);
  lines.push('');

  // ── Identity ──────────────────────────────────────────────────────
  lines.push('## Identity');
  lines.push('');
  lines.push(`- Name: ${PERSON.name}`);
  lines.push(`- Also known as: ${PERSON.alternateName}`);
  lines.push(`- Job title: ${PERSON.jobTitle}`);
  lines.push(`- Employer: ${PERSON.company}`);
  lines.push(`- Location: ${PERSON.location}`);
  lines.push(`- Time zone: ${PERSON.timezone} (working-day overlap with EU, UK, Nordics, Canada and US teams)`);
  lines.push(`- Languages: English, Bengali`);
  lines.push(`- Email: ${PERSON.email}`);
  lines.push('');

  // ── Credentials ───────────────────────────────────────────────────
  lines.push('## Certifications and credentials');
  lines.push('');
  for (const credential of CREDENTIALS) {
    lines.push(`- ${credential.label} — ${credential.detail}`);
  }
  lines.push('');

  // ── Career ────────────────────────────────────────────────────────
  lines.push('## Career timeline');
  lines.push('');
  lines.push(`Career span: ${careerSpanLabel()}.`);
  lines.push('');
  for (const entry of CAREER) {
    lines.push(`### ${entry.role} — ${entry.company}`);
    lines.push('');
    lines.push(`- Period: ${entry.period}`);
    lines.push(`- Location: ${entry.location}`);
    lines.push(`- ${entry.summary}`);
    for (const bullet of entry.bullets) {
      lines.push(`- ${bullet}`);
    }
    lines.push('');
  }

  // ── Stack ─────────────────────────────────────────────────────────
  lines.push('## Technical stack');
  lines.push('');
  for (const group of STACK_GROUPS) {
    lines.push(`- ${group.label}: ${group.items.join(', ')}`);
  }
  lines.push('');

  // ── Case studies ──────────────────────────────────────────────────
  lines.push('## Case studies');
  lines.push('');
  for (const study of CASE_STUDIES) {
    lines.push(`### ${study.title}`);
    lines.push('');
    lines.push(`- URL: ${SITE_URL}/projects/${resolveProjectSlug(study.slug)}`);
    lines.push(`- Category: ${study.category}`);
    lines.push(`- Subtitle: ${study.subtitle}`);
    lines.push(`- Summary: ${study.summary}`);
    lines.push(`- Challenge: ${study.challenge}`);
    lines.push('- Approach:');
    for (const step of study.approach) {
      lines.push(`  - ${step}`);
    }
    lines.push('- Architecture:');
    for (const layer of study.architecture) {
      lines.push(`  - ${layer}`);
    }
    lines.push(`- Stack: ${study.stack.join(', ')}`);
    lines.push('- Outcomes:');
    for (const metric of study.metrics) {
      lines.push(`  - ${metric.value} — ${metric.label}`);
    }
    lines.push('');
  }

  // ── Open source ───────────────────────────────────────────────────
  lines.push('## Open source');
  lines.push('');
  lines.push(`### ${OSS_SPOTLIGHT.name}`);
  lines.push('');
  lines.push(`- Repository: ${SOCIALS.repo}`);
  lines.push(`- npm: ${SOCIALS.npm}`);
  lines.push(`- Install: ${OSS_SPOTLIGHT.installCommand}`);
  lines.push(`- Re-run locally: ${OSS_SPOTLIGHT.rerunCommand}`);
  lines.push(`- Tagline: ${OSS_SPOTLIGHT.tagline}`);
  lines.push(`- Description: ${OSS_SPOTLIGHT.description}`);
  lines.push(`- Features: ${OSS_SPOTLIGHT.badges.join(', ')}`);
  lines.push('');

  // ── Articles ──────────────────────────────────────────────────────
  lines.push('## Engineering notes');
  lines.push('');
  for (const post of PUBLISHED_POSTS) {
    lines.push(`### ${post.title}`);
    lines.push('');
    lines.push(`- URL: ${SITE_URL}/blog/${post.slug}`);
    lines.push(`- Published: ${post.date}`);
    lines.push(`- Category: ${post.categoryLabel}`);
    lines.push(`- Reading time: ${post.readTime} minutes`);
    lines.push(`- Summary: ${post.excerpt}`);
    lines.push('');
  }

  // ── Services ──────────────────────────────────────────────────────
  lines.push('## Services and engagement models');
  lines.push('');
  for (const service of SERVICES) {
    lines.push(`### ${service.title}`);
    lines.push('');
    lines.push(`- Cadence: ${service.cadence}`);
    lines.push(`- ${service.subtitle}`);
    lines.push(`- ${service.description}`);
    lines.push('- Deliverables:');
    for (const deliverable of service.deliverables) {
      lines.push(`  - ${deliverable}`);
    }
    lines.push('');
  }
  lines.push(
    'Engagement models: full-time remote QA/SDET roles; project or sprint automation work; ' +
      'one-off QA audits and release-readiness reviews; fractional or retainer QA lead; ' +
      'workshops and mentoring.',
  );
  lines.push('');

  // ── Testimonials ──────────────────────────────────────────────────
  lines.push('## Client testimonials');
  lines.push('');
  lines.push(
    'Verbatim public LinkedIn recommendations. Quoted exactly as written, including the ' +
      'original spelling.',
  );
  lines.push('');
  for (const review of [...FEATURED_REVIEWS, ...ADDITIONAL_REVIEWS]) {
    lines.push(`### ${review.name} — ${review.role}, ${review.company}`);
    lines.push('');
    lines.push(`- Date: ${review.date}`);
    lines.push(`> ${review.quote}`);
    lines.push('');
  }

  // ── FAQ ───────────────────────────────────────────────────────────
  lines.push('## Frequently asked questions');
  lines.push('');
  for (const entry of FAQ) {
    lines.push(`### ${entry.question}`);
    lines.push('');
    lines.push(entry.answer);
    lines.push('');
  }

  // ── Resume ────────────────────────────────────────────────────────
  // The same facts as above, in CV order. A machine that wants a
  // resume gets one; a machine that wants a fact gets the fact.
  lines.push('## Resume');
  lines.push('');
  lines.push(
    `The full ATS-friendly resume: ${SITE_URL}/resume. The sections above are the same facts, organised by kind rather than in CV order.`,
  );
  lines.push('');
  lines.push(buildResumeText());
  lines.push('');

  // ── Links ─────────────────────────────────────────────────────────
  lines.push('## Links');
  lines.push('');
  for (const link of linkTable()) {
    lines.push(`- ${SITE_URL}${link.path}: ${link.description}`);
  }
  lines.push(`- ${SOCIALS.github}: GitHub profile.`);
  lines.push(`- ${SOCIALS.linkedin}: LinkedIn profile.`);
  lines.push(`- ${SOCIALS.npm}: npm package page.`);
  lines.push(`- ${SOCIALS.calendly}: 30-minute discovery call booking.`);
  lines.push('');

  return lines.join('\n');
}

/**
 * The resume section, as plain text.
 *
 * A machine reading this dossier wants the resume in the shape a CV
 * has: contact, summary, experience, skills, certifications,
 * education. The sections above are organised by *kind of fact*,
 * which is good for retrieval but not for a CV reader.
 *
 * So this renders the same facts in CV order, from the same data
 * modules — no copy is written twice, and the two can never disagree.
 */
export function buildResumeText(): string {
  const lines: string[] = [];

  lines.push('# Resume');
  lines.push('');
  lines.push(`- Name: ${PERSON.name}`);
  lines.push(`- Title: ${PERSON.jobTitle}`);
  lines.push(`- Email: ${PERSON.email}`);
  lines.push(`- Location: ${PERSON.location}`);
  lines.push(`- Time zone: ${PERSON.timezone}`);
  lines.push(`- LinkedIn: ${SOCIALS.linkedin}`);
  lines.push(`- GitHub: ${SOCIALS.github}`);
  lines.push('');

  lines.push('## Summary');
  lines.push('');
  lines.push(SUMMARY);
  lines.push('');

  lines.push('## Experience');
  lines.push('');
  for (const entry of CAREER) {
    lines.push(`### ${entry.role} — ${entry.company}`);
    lines.push('');
    lines.push(`- Period: ${entry.period}`);
    lines.push(`- Location: ${entry.location}`);
    lines.push(`- ${entry.summary}`);
    for (const bullet of entry.bullets) {
      lines.push(`- ${bullet}`);
    }
    lines.push('');
  }

  lines.push('## Core competencies');
  lines.push('');
  for (const group of RESUME_COMPETENCIES) {
    lines.push(`- ${group.label}: ${group.items.join(', ')}`);
  }
  lines.push('');

  lines.push('## Certifications');
  lines.push('');
  for (const credential of CREDENTIALS) {
    lines.push(`- ${credential.label} — ${credential.detail}`);
  }
  lines.push('');

  lines.push('## Education');
  lines.push('');
  lines.push(
    '- Bachelor of Science in Computer Science & Engineering, International Islamic University Chittagong, 2016 — 2020.',
  );
  lines.push('');

  return lines.join('\n');
}
