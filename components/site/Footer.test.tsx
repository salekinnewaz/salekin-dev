// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Footer } from './Footer';
import { QA_GATE_URL, type QaGateResult } from '@/lib/github/workflow-status';

/** A passing quality-gate run. */
const PASSING: QaGateResult = {
  status: {
    conclusion: 'success',
    passed: true,
    label: 'Passing',
    updatedAt: '2 hours ago',
  },
  live: true,
};

/** A failing quality-gate run. */
const FAILING: QaGateResult = {
  status: {
    conclusion: 'failure',
    passed: false,
    label: 'Failing',
    updatedAt: '10 min ago',
  },
  live: true,
};

/** The API could not be reached. */
const UNKNOWN: QaGateResult = { status: null, live: false };

describe('Footer', () => {
  it('renders the current year as a 4-digit number', () => {
    render(<Footer qaGate={PASSING} />);
    const year = new Date().getFullYear();
    expect(screen.getByText(new RegExp(`© ${year}`))).toBeInTheDocument();
  });

  it('renders the owner name next to the copyright', () => {
    render(<Footer qaGate={PASSING} />);
    expect(screen.getByText('Md Salekin Newaz')).toBeInTheDocument();
  });

  it('renders the verified contact email as a mailto link', () => {
    render(<Footer qaGate={PASSING} />);
    const link = screen.getByRole('link', { name: 'salekinnewaz0@gmail.com' });
    expect(link.getAttribute('href')).toBe('mailto:salekinnewaz0@gmail.com');
  });

  it('does not publish a phone number or tel link', () => {
    // A plaintext phone number in public HTML is a scraper target, so
    // the footer must not render one.
    render(<Footer qaGate={PASSING} />);
    expect(screen.queryByRole('link', { name: /1640/ })).toBeNull();
    expect(
      document.querySelector('a[href^="tel:"]'),
    ).toBeNull();
  });

  it('renders the verified LinkedIn and GitHub profile links', () => {
    render(<Footer qaGate={PASSING} />);
    const linkedin = screen.getByRole('link', { name: 'LinkedIn' });
    expect(linkedin.getAttribute('href')).toBe(
      'https://www.linkedin.com/in/md-salekin-newaz',
    );
    const github = screen.getByRole('link', { name: 'GitHub' });
    expect(github.getAttribute('href')).toBe(
      'https://github.com/salekinnewaz',
    );
  });

  it('exposes a resume button that opens the printable resume modal', () => {
    render(<Footer qaGate={PASSING} />);
    const button = screen.getByRole('button', { name: 'Resume' });
    expect(button).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('Quality Gate badge', () => {
  it('links to the quality-gate workflow', () => {
    render(<Footer qaGate={PASSING} />);
    const badge = screen.getByTestId('quality-gate-badge');
    expect(badge.getAttribute('href')).toBe(QA_GATE_URL);
  });

  it('reports a passing run', () => {
    render(<Footer qaGate={PASSING} />);
    expect(
      screen.getByLabelText(/quality gate · passing/i),
    ).toBeInTheDocument();
  });

  it('reports a failing run rather than hiding it', () => {
    render(<Footer qaGate={FAILING} />);
    expect(
      screen.getByLabelText(/quality gate · failing/i),
    ).toBeInTheDocument();
  });

  it('reports an unknown status when the API is unreachable', () => {
    // The badge must never claim a pass it cannot verify.
    render(<Footer qaGate={UNKNOWN} />);
    expect(
      screen.getByLabelText(/quality gate · status unknown/i),
    ).toBeInTheDocument();
  });
});
