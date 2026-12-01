// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

vi.mock('@/lib/queries/site', () => ({
  getSiteSettings: vi.fn().mockResolvedValue({
    identity: {
      siteTitle: 'Md Salekin Newaz',
      contactLocation: 'Dhaka, Bangladesh',
      contactEmail: 'salekinnewaz0@gmail.com',
      socialGithub: 'https://github.com/salekinnewaz',
      socialLinkedin: 'https://www.linkedin.com/in/md-salekin-newaz',
      socialFacebook: null,
      socialX: null,
    },
    sections: {},
    theme: { accentColor: '#a78bfa', accentColor2: '#22d3ee', defaultTheme: 'dark' },
    skills: { languages: [], frameworks: [], databases: [], tools: [], soft: [] },
    stats: { yearsCoding: 4, sitesShipped: 24, rolesHeld: 5 },
  }),
}));

vi.mock('@/lib/queries/education', () => ({
  listEducationOrdered: vi.fn().mockResolvedValue([
    {
      id: 'e1',
      institution: 'International Islamic University Chittagong',
      degree: 'Bachelor of Science in Computer Science & Engineering',
      startYear: 2016,
      endYear: 2020,
      description: null,
      sortOrder: 1,
    },
  ]),
}));

const { default: ResumePage } = await import('./page');

/**
 * The resume's ATS contract.
 *
 * The resume has two readers: an applicant-tracking system and a
 * human. These assertions cover the properties an ATS actually
 * depends on — flat, linear, unhidden, correctly-ordered text — and
 * the things that would silently break it: content hidden behind
 * `sr-only` or a click, a missing contact detail, a section out of
 * ATS order, or a heading structure with more than one H1.
 */

describe('/resume', () => {
  it('renders exactly one H1, naming the candidate', async () => {
    const ui = await ResumePage();
    const { container } = render(ui);
    const h1s = container.querySelectorAll('h1');
    expect(h1s).toHaveLength(1);
    expect(h1s[0]!.textContent).toContain('Md Salekin Newaz');
  });

  it('shows the contact details as visible text', async () => {
    // An ATS reads the email address out of the rendered text. If it
    // is an `aria-label` or an `sr-only` span, the ATS never sees it.
    const ui = await ResumePage();
    const { container } = render(ui);
    const contact = container.querySelector('[data-testid="resume-contact"]');
    expect(contact).toBeInTheDocument();
    expect(contact?.textContent).toContain('salekinnewaz0@gmail.com');
    expect(contact?.textContent).toContain('Dhaka, Bangladesh');
    expect(contact?.textContent).toContain('linkedin.com/in/md-salekin-newaz');
    expect(contact?.textContent).toContain('github.com/salekinnewaz');
  });

  it('puts the contact block before the experience, in ATS order', async () => {
    const ui = await ResumePage();
    const { container } = render(ui);
    const html = container.innerHTML;
    const contactAt = html.indexOf('resume-contact');
    const experienceAt = html.indexOf('resume-experience-h');
    const skillsAt = html.indexOf('resume-skills-h');
    const educationAt = html.indexOf('resume-education-h');

    expect(contactAt).toBeGreaterThan(-1);
    expect(contactAt).toBeLessThan(experienceAt);
    expect(experienceAt).toBeLessThan(skillsAt);
    expect(skillsAt).toBeLessThan(educationAt);
  });

  it('hides no resume content behind a screen-reader-only class', async () => {
    // `sr-only` content is invisible to an ATS that parses the text
    // but not to one that reads the accessibility tree, and vice
    // versa. The resume must be plain.
    const ui = await ResumePage();
    const { container } = render(ui);
    expect(container.querySelectorAll('.sr-only')).toHaveLength(0);
  });

  it('renders every career role as a heading with its period', async () => {
    const ui = await ResumePage();
    render(ui);
    expect(
      screen.getByRole('heading', {
        level: 3,
        name: /Senior Software QA Engineer/,
      }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Jan 2025 — Present/)).toBeInTheDocument();
  });

  it('renders the education entry', async () => {
    const ui = await ResumePage();
    const { container } = render(ui);
    // Scoped to the education list — the same institution also appears
    // as a role detail in the experience section.
    const education = container.querySelector('.resume-education');
    expect(education).toBeInTheDocument();
    expect(education?.textContent).toContain(
      'Bachelor of Science in Computer Science',
    );
    expect(education?.textContent).toContain(
      'International Islamic University Chittagong',
    );
  });

  it('offers a print action and the canonical PDF', async () => {
    const ui = await ResumePage();
    render(ui);
    expect(screen.getByTestId('resume-print')).toBeInTheDocument();
    const pdf = screen.getByRole('link', { name: /download pdf/i });
    expect(pdf.getAttribute('href')).toBe('/Md_Salekin_Newaz.pdf');
  });

  it('states the core competencies as plain text', async () => {
    const ui = await ResumePage();
    const { container } = render(ui);
    // Scoped to the competencies list — "Playwright" also appears in
    // the summary and in the role bullets.
    const skills = container.querySelector('.resume-skills');
    expect(skills).toBeInTheDocument();
    expect(skills?.textContent).toContain('Playwright');
    expect(skills?.textContent).toContain('Postman');
    expect(skills?.textContent).toContain('GitHub Copilot');
  });

  it('emits a ProfilePage JSON-LD node referencing the site person', async () => {
    const ui = await ResumePage();
    const { container } = render(ui);
    const script = container.querySelector(
      'script[type="application/ld+json"]',
    );
    expect(script).toBeInTheDocument();
    const node = JSON.parse(script!.innerHTML);
    expect(node['@type']).toBe('ProfilePage');
    expect(node.mainEntity).toEqual({
      '@id': 'https://salekin-dev.vercel.app/#person',
    });
  });
});
