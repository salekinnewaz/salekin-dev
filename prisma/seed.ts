/**
 * Idempotent seed. All writes are upserts.
 *
 * Content sourced from the brief the user provided — NOT from the
 * previous seed which encoded an incorrect identity (a different
 * person/role/company than the one actually on the CV).
 *
 * If information is missing from the brief, it is left as a
 * placeholder rather than invented.
 */
import { db as prisma } from '../lib/db';

type SeedProject = {
  slug: string;
  title: string;
  description: string;
  body: string | null;
  imageUrl: string | null;
  repoUrl: string | null;
  liveUrl: string | null;
  techStack: string[];
  featured: boolean;
  featuredOrder: number;
  publishedAt: Date | null;
};

// Three case studies.
//
// 1. RS Sjoliv — the only project named in the brief. A real
//    web-based member portal delivered for Redningsselskapet (the
//    Norwegian Sea Rescue Society) during the Associate Software QA
//    Engineer role at Brain Station 23 (May 2022 – Dec 2023).
//    Confirmed by the client's own endorsement.
//
// 2. Norway release programme — confirmed in the brief as 3
//    production releases for a Norway-based client during the
//    Senior Software QA Engineer role (2025 → Present). The client
//    name is not in the brief, so the case study is framed as an
//    engagement (release programme) rather than a named client.
//
// 3. Multi-industry international QA — confirmed in the brief as
//    4+ concurrent international projects spanning logistics, oil &
//    gas, IoT, e-commerce, and rideshare. Framed as a portfolio
//    of engagements, with the industry mix stated explicitly so a
//    reader can see what kinds of products were covered.
const projects: SeedProject[] = [
  {
    slug: 'rs-sjoliv',
    title: 'RS Sjoliv — Member Portal QA',
    description:
      'End-to-end QA for RS Sjoliv, the web-based member portal delivered for Redningsselskapet (the Norwegian Sea Rescue Society) — from requirement analysis to production release.',
    body:
      '## Overview\n\nRS Sjoliv is the web-based member portal delivered for Redningsselskapet (the Norwegian Sea Rescue Society) as a Brain Station 23 client engagement. QA ownership ran from requirement analysis through production release.\n\n## What I owned\n\n- End-to-end testing of the member portal across membership and authentication flows\n- Requirement analysis, test planning, and test data preparation\n- API testing, load testing, regression and sanity testing\n- Bug reporting and backlog grooming\n- Sprint planning, sprint review, and retrospective participation\n\n## Tech\n\nPostman · Swagger · k6 · JMeter · Azure DevOps · Selenium.\n',
    imageUrl: null,
    repoUrl: null,
    liveUrl: null,
    techStack: ['Postman', 'Swagger', 'k6', 'JMeter', 'Azure DevOps', 'Selenium'],
    featured: true,
    featuredOrder: 1,
    publishedAt: new Date('2023-12-01T00:00:00Z'),
  },
  {
    slug: 'client-norway-release',
    title: 'Norway Release Programme — 3 production releases',
    description:
      'Senior QA lead on a 3-release programme for a Norway-based client. UAT coordination, client sign-off, release readiness and cross-functional delivery.',
    body:
      '## Overview\n\nThree production releases delivered for a Norway-based client during the Senior Software QA Engineer role at Brain Station 23 (2025 → Present). The client name is not published here; this case study describes the engagement.\n\n## What I owned\n\n- Release readiness reviews and go/no-go sign-off\n- UAT coordination with the client team\n- Cross-functional coordination across engineering, product, and client stakeholders\n- Regression and smoke execution per release window\n- Defect triage and stakeholder communication\n\n## Outcomes\n\n- Three production releases shipped against the agreed release window\n- UAT cycles completed with client sign-off on each release\n',
    imageUrl: null,
    repoUrl: null,
    liveUrl: null,
    techStack: ['Playwright', 'Postman', 'k6', 'Azure DevOps'],
    featured: true,
    featuredOrder: 2,
    publishedAt: new Date('2025-09-15T00:00:00Z'),
  },
  {
    slug: 'client-international',
    title: 'Multi-Industry International QA — 4+ concurrent projects',
    description:
      'Senior QA across 4+ concurrent international projects spanning logistics, oil and gas, IoT, e-commerce, and rideshare — one shared QA architecture for every one.',
    body:
      '## Overview\n\nA portfolio of 4+ concurrent international projects delivered from the Senior Software QA Engineer role at Brain Station 23. The work spans five industries: logistics, oil & gas, IoT, e-commerce, and rideshare. Client names are not published; this case study describes the scope and shape of the engagements.\n\n## Industries\n\nLogistics · Oil & Gas · IoT · E-commerce · Rideshare.\n\n## What I owned\n\n- QA strategy and planning across multiple parallel engagements\n- Test design for web, mobile, API, and IoT surfaces\n- API and performance testing (Postman, JMeter)\n- IoT testing on AWS-backed device platforms (AWS IoT Core, AWS DynamoDB)\n- Coordination with client engineering and product teams across time zones\n',
    imageUrl: null,
    repoUrl: null,
    liveUrl: null,
    techStack: ['Playwright', 'Postman', 'JMeter', 'AWS IoT Core'],
    featured: true,
    featuredOrder: 3,
    publishedAt: new Date('2025-08-01T00:00:00Z'),
  },
];

type SeedExperience = {
  company: string;
  role: string;
  startDate: Date;
  endDate: Date | null;
  description: string;
  bullets: string[];
  sortOrder: number;
};

// Five experience rows from brief §7. All rows reflect the verified
// Brain Station 23 + SEBPO career path.
const experiences: SeedExperience[] = [
  {
    company: 'Brain Station 23',
    role: 'Senior Software QA Engineer',
    startDate: new Date('2025-01-01T00:00:00Z'),
    endDate: null,
    description:
      'Senior QA across 4+ concurrent international projects — web, mobile, API and IoT.',
    bullets: [
      'QA strategy and release readiness',
      'Playwright automation and CI/CD integration',
      'AI-driven QA: GitHub Copilot + Azure Boards MCP',
      'API and performance testing',
      'UAT, release management, mentoring, presales',
    ],
    sortOrder: 1,
  },
  {
    company: 'Brain Station 23',
    role: 'Software QA Engineer',
    startDate: new Date('2024-01-01T00:00:00Z'),
    endDate: new Date('2024-12-31T00:00:00Z'),
    description:
      'Mid-level QA on web, mobile, API and IoT products across multiple client engagements.',
    bullets: [
      'Test planning, manual and automated testing',
      'API testing, performance testing, database testing',
      'IoT testing on AWS-backed device platforms',
      'UAT, client communication, product quality ownership',
      'Junior engineer mentoring',
    ],
    sortOrder: 2,
  },
  {
    company: 'Brain Station 23',
    role: 'Associate Software QA Engineer',
    startDate: new Date('2022-05-01T00:00:00Z'),
    endDate: new Date('2023-12-31T00:00:00Z'),
    description:
      'Project: RS Sjoliv — the Redningsselskapet (Norwegian Sea Rescue Society) member portal. Full-cycle QA from requirement analysis through release.',
    bullets: [
      'Member portal web application testing, including membership and authentication flows',
      'Requirement analysis, test planning, test case design',
      'API testing, load testing, regression, sanity',
      'Selenium automation, Azure DevOps',
    ],
    sortOrder: 3,
  },
  {
    company: 'Brain Station 23',
    role: 'Trainee Software QA Engineer',
    startDate: new Date('2022-01-01T00:00:00Z'),
    endDate: new Date('2022-04-30T00:00:00Z'),
    description:
      'QA trainee role — automation fundamentals, JMeter load testing, Postman API testing.',
    bullets: [
      'Requirement analysis',
      'Automation learning and implementation',
      'JMeter load testing',
      'Postman API testing',
    ],
    sortOrder: 4,
  },
  {
    company: 'SEBPO',
    role: 'Trainee QA Engineer',
    startDate: new Date('2021-11-01T00:00:00Z'),
    endDate: new Date('2021-12-31T00:00:00Z'),
    description: 'Trainee QA — cross-browser/OS testing, test data, planning.',
    bullets: [
      'Client requirement analysis',
      'Cross-browser and OS testing',
      'QA issue reporting',
      'Creative banner/ad testing',
      'Test data preparation, test planning',
    ],
    sortOrder: 5,
  },
];

type SeedEducation = {
  institution: string;
  degree: string;
  startYear: number;
  endYear: number;
  description: string | null;
  sortOrder: number;
};

// One education row from brief §15. HSC and SSC are intentionally
// dropped (not in the brief). Digital Marketing LEDP is a 1-line
// credit rendered inside the Education/Certifications section, not a
// DB row.
const educations: SeedEducation[] = [
  {
    institution: 'International Islamic University Chittagong',
    degree: 'Bachelor of Science in Computer Science & Engineering',
    startYear: 2016,
    endYear: 2020,
    description: null,
    sortOrder: 1,
  },
];

const settings: { key: string; value: string }[] = [
  // Site identity
  { key: 'site_title', value: 'Md Salekin Newaz' },
  {
    key: 'site_tagline',
    value:
      'Building quality infrastructure that enables engineering teams to release with confidence.',
  },
  {
    key: 'site_subtitle',
    value:
      'Senior Software QA Engineer @ Brain Station 23 · ISTQB® Certified',
  },
  { key: 'site_initials', value: 'SN' },
  {
    key: 'about_bio',
    value:
      "I'm a Senior Software QA Engineer and ISTQB® Certified professional specialising in test automation, quality engineering and AI-driven QA. At Brain Station 23, I work across web, mobile, API and IoT products, helping teams build reliable release processes across logistics, oil & gas, IoT, e-commerce, rideshare and digital services.\n\nI build quality infrastructure that enables engineering teams to release with confidence — Playwright frameworks, API and performance testing, CI/CD integration, UAT coordination, and AI-assisted workflows that reduce repetitive work and accelerate feedback.",
  },
  // Contact (per brief §1)
  { key: 'contact_email', value: 'salekinnewaz0@gmail.com' },
  // The phone number is intentionally empty. It is stored in the admin
  // panel for the owner's reference but is never published on a public
  // page — a plaintext number in public HTML is a scraper target.
  { key: 'contact_phone', value: '' },
  { key: 'contact_location', value: 'Dhaka, Bangladesh' },
  { key: 'cv_url', value: '/Md_Salekin_Newaz.pdf' },
  // Socials (per brief §1)
  { key: 'social_github', value: 'https://github.com/salekinnewaz' },
  { key: 'social_linkedin', value: 'https://www.linkedin.com/in/md-salekin-newaz' },
  { key: 'social_facebook', value: '' }, // not in brief
  { key: 'social_x', value: '' }, // not in brief
  // Theme
  { key: 'accent_color', value: '#a78bfa' }, // violet
  { key: 'accent_color_2', value: '#22d3ee' }, // cyan — for gradient mesh
  { key: 'default_theme', value: 'dark' },
  // Sections — all on
  { key: 'show_hero', value: 'true' },
  { key: 'show_about', value: 'true' },
  { key: 'show_experience', value: 'true' },
  { key: 'show_skills', value: 'true' },
  { key: 'show_education', value: 'true' },
  { key: 'show_contact', value: 'true' },
  // Skills (legacy fields — the home page now renders a hardcoded
  // QA-shaped taxonomy. Kept in the DB so the admin form still
  // works. Empty by default.)
  {
    key: 'skills',
    value: JSON.stringify({
      languages: ['JavaScript', 'TypeScript'],
      frameworks: ['Playwright', 'Selenium', 'Postman', 'Swagger'],
      databases: ['SQL', 'AWS DynamoDB'],
      tools: ['k6', 'JMeter', 'Azure DevOps', 'Jira', 'TestRail', 'GitHub Actions'],
      soft: ['Test Strategy', 'Release Readiness', 'Mentoring', 'UAT'],
    }),
  },
  // Stats. The home page does not currently render these counters,
  // but the admin form still saves them. The values here are
  // consistent with the verified career timeline:
  //   - years_coding: 5 (first role started Nov 2021, current year 2026)
  //   - sites_shipped: 0 — the prior "24 portfolio sites" claim is
  //     not in the new brief and is intentionally not asserted here.
  //   - roles_held: 5 (4 Brain Station 23 + 1 SEBPO)
  { key: 'stat_years_coding', value: '5' },
  { key: 'stat_sites_shipped', value: '0' },
  { key: 'stat_roles_held', value: '5' },
];

async function seedProjects() {
  // Wipe stale rows first so the seed reflects ONLY the verified brief
  // content. A previous version of the site used a different identity
  // (different person/role/company); those rows must not linger.
  await prisma.project.deleteMany({
    where: { slug: { notIn: projects.map((p) => p.slug) } },
  });
  for (const p of projects) {
    await prisma.project.upsert({
      where: { slug: p.slug },
      update: {
        title: p.title,
        description: p.description,
        body: p.body,
        imageUrl: p.imageUrl,
        repoUrl: p.repoUrl,
        liveUrl: p.liveUrl,
        techStack: JSON.stringify(p.techStack),
        featured: p.featured,
        featuredOrder: p.featuredOrder,
        publishedAt: p.publishedAt,
      },
      create: {
        slug: p.slug,
        title: p.title,
        description: p.description,
        body: p.body,
        imageUrl: p.imageUrl,
        repoUrl: p.repoUrl,
        liveUrl: p.liveUrl,
        techStack: JSON.stringify(p.techStack),
        featured: p.featured,
        featuredOrder: p.featuredOrder,
        publishedAt: p.publishedAt,
      },
    });
  }
}

async function seedExperiences() {
  // Wipe rows that aren't part of the verified career path so the
  // timeline doesn't show the previous identity's stale roles.
  const keep = experiences.map(
    (e) => `${e.company}::${e.role}`,
  );
  const all = await prisma.experience.findMany({ select: { id: true, company: true, role: true } });
  const stale = all
    .filter((r) => !keep.includes(`${r.company}::${r.role}`))
    .map((r) => r.id);
  if (stale.length > 0) {
    await prisma.experience.deleteMany({ where: { id: { in: stale } } });
  }
  for (const e of experiences) {
    const existing = await prisma.experience.findFirst({
      where: { company: e.company, role: e.role },
    });
    const data = {
      company: e.company,
      role: e.role,
      startDate: e.startDate,
      endDate: e.endDate,
      description: e.description,
      bullets: JSON.stringify(e.bullets),
      sortOrder: e.sortOrder,
    };
    if (existing) {
      await prisma.experience.update({ where: { id: existing.id }, data });
    } else {
      await prisma.experience.create({ data });
    }
  }
}

async function seedEducation() {
  // Drop HSC / SSC / any other rows that aren't part of the verified
  // brief. We keep only the BSc (IIUC) row.
  const keep = educations.map(
    (ed) => `${ed.institution}::${ed.degree}`,
  );
  const all = await prisma.education.findMany({ select: { id: true, institution: true, degree: true } });
  const stale = all
    .filter((r) => !keep.includes(`${r.institution}::${r.degree}`))
    .map((r) => r.id);
  if (stale.length > 0) {
    await prisma.education.deleteMany({ where: { id: { in: stale } } });
  }
  for (const ed of educations) {
    const existing = await prisma.education.findFirst({
      where: { institution: ed.institution, degree: ed.degree },
    });
    if (existing) {
      await prisma.education.update({
        where: { id: existing.id },
        data: {
          startYear: ed.startYear,
          endYear: ed.endYear,
          description: ed.description,
          sortOrder: ed.sortOrder,
        },
      });
    } else {
      await prisma.education.create({
        data: {
          institution: ed.institution,
          degree: ed.degree,
          startYear: ed.startYear,
          endYear: ed.endYear,
          description: ed.description,
          sortOrder: ed.sortOrder,
        },
      });
    }
  }
}

async function seedSettings() {
  for (const s of settings) {
    await prisma.setting.upsert({
      where: { key: s.key },
      update: { value: s.value },
      create: { key: s.key, value: s.value },
    });
  }
}

async function main() {
  console.log('Seeding projects...');
  await seedProjects();
  console.log('Seeding experiences...');
  await seedExperiences();
  console.log('Seeding education...');
  await seedEducation();
  console.log('Seeding settings...');
  await seedSettings();
  console.log('Done.');
}

/**
 * Re-seed only the projects table.
 *
 * Exported so a test that empties the table can put the seeded rows
 * back. `lib/queries/projects.test.ts` wipes the whole table in its
 * `afterEach` — deliberately, so its own count assertions cannot be
 * affected by seeded rows — but leaving the table empty means every
 * test file that runs afterwards sees no published projects at all.
 *
 * `app/sitemap.test.ts` is one of them, and it asserts that the
 * sitemap's `lastModified` comes from real project rows.
 */
export async function reseedProjects(): Promise<void> {
  await seedProjects();
}

// Only run the seed when this file is executed directly. When it is
// imported (from a test), `main()` must NOT run — the import is
// asking for `reseedProjects`, not for a full reseed.
const invokedDirectly =
  process.argv[1] !== undefined &&
  /prisma[/\\]seed\.ts$/.test(process.argv[1]);

if (invokedDirectly) {
  main()
    .catch((err) => {
      console.error(err);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
