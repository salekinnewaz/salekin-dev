// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';

/**
 * The high-intent actions, and the analytics event each one fires.
 *
 * The event helpers are unit-tested in `lib/analytics/events.test.ts`.
 * This file proves the wiring: that a real click on the real control
 * reaches `track()` with the right name and the right properties.
 *
 * Without this, a refactor could silently drop an `onClick` and the
 * dashboard would just quietly stop recording the action — nothing
 * would fail.
 */

const track = vi.fn();

vi.mock('@vercel/analytics', () => ({ track }));

const { Hero } = await import('./Hero');
const { Footer } = await import('./Footer');
const { ServicesSection } = await import('./ServicesSection');
const { WorkSection } = await import('./WorkSection');
const { ProjectCard } = await import('./ProjectCard');
const { ContactSection } = await import('./ContactSection');
const { ResumePrintButton } = await import('./ResumePrintButton');

/** The Footer needs the quality-gate result shape. */
const QA_GATE = {
  status: null,
  live: false,
} as unknown as Parameters<typeof Footer>[0]['qaGate'];

beforeEach(() => {
  track.mockClear();
});

describe('analytics wiring — high-intent actions', () => {
  it('reports resume_open when the hero preview button is clicked', () => {
    render(<Hero />);

    fireEvent.click(screen.getByRole('button', { name: /Resume Preview/i }));

    expect(track).toHaveBeenCalledWith('resume_open', { source: 'hero' });
  });

  it('reports resume_open when the footer resume button is clicked', () => {
    render(<Footer qaGate={QA_GATE} />);

    fireEvent.click(screen.getByRole('button', { name: 'Resume' }));

    expect(track).toHaveBeenCalledWith('resume_open', { source: 'footer' });
  });

  it('reports calendly_click when the services booking link is clicked', () => {
    render(<ServicesSection />);

    fireEvent.click(
      screen.getByRole('link', { name: /Book a Free Discovery Call/i }),
    );

    expect(track).toHaveBeenCalledWith('calendly_click', { source: 'services' });
  });

  it('reports calendly_click when the contact booking link is clicked', () => {
    render(<ContactSection />);

    fireEvent.click(
      screen.getByRole('link', { name: /Book a 30-min Discovery Call/i }),
    );

    expect(track).toHaveBeenCalledWith('calendly_click', { source: 'contact' });
  });

  it('reports case_study_open with the slug when a work card is opened', () => {
    render(<WorkSection npmDownloads={null} githubStars={null} />);

    const buttons = screen.getAllByRole('button', { name: /Read Case Study/i });
    expect(buttons.length).toBeGreaterThan(0);

    fireEvent.click(buttons[0]!);

    expect(track).toHaveBeenCalledTimes(1);
    const [name, properties] = track.mock.calls[0]!;
    expect(name).toBe('case_study_open');
    expect(properties).toMatchObject({
      source: 'work_section',
    });
    // The slug identifies which case study was read.
    expect(typeof (properties as { slug: string }).slug).toBe('string');
    expect((properties as { slug: string }).slug.length).toBeGreaterThan(0);
  });

  it('reports case_study_open with the slug when a project card is clicked', () => {
    render(
      <ProjectCard
        project={{
          id: 'p1',
          slug: 'rs-sjoliv',
          title: 'RS Sjoliv',
          description: 'Member portal QA',
          category: 'Maritime · Member Portal',
          techStack: ['Playwright'],
          imageUrl: null,
          publishedAt: null,
        }}
      />,
    );

    fireEvent.click(screen.getByRole('link', { name: /RS Sjoliv/i }));

    expect(track).toHaveBeenCalledWith('case_study_open', {
      slug: 'rs-sjoliv',
      source: 'project_card',
    });
  });

  it('reports contact_submit only after a successful submission', async () => {
    render(<ContactSection />);

    // An empty submission is rejected by validation, so nothing is
    // reported — a blocked send is not a conversion.
    const form = screen
      .getByRole('button', { name: /send/i })
      .closest('form');
    expect(form).not.toBeNull();

    fireEvent.submit(form!);

    expect(track).not.toHaveBeenCalledWith(
      'contact_submit',
      expect.anything(),
    );
  });

  it('reports resume_print when the print button is clicked', () => {
    // `window.print()` is not implemented in jsdom — stub it so the
    // click reaches the handler without the environment throwing.
    const print = vi
      .spyOn(window, 'print')
      .mockImplementation(() => undefined);

    render(<ResumePrintButton />);

    fireEvent.click(screen.getByRole('button', { name: /print/i }));

    expect(track).toHaveBeenCalledWith('resume_print', {
      source: 'resume_page',
    });
    expect(print).toHaveBeenCalled();

    print.mockRestore();
  });

  it('reports npm_package_click when the contact npm link is clicked', () => {
    render(<ContactSection />);

    fireEvent.click(screen.getByRole('link', { name: /^npm/i }));

    expect(track).toHaveBeenCalledWith('npm_package_click', {
      package: 'playwright-summary-reporter',
      source: 'contact_social',
    });
  });
});
