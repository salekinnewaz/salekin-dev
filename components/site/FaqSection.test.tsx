// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { FAQ } from '@/src/data/faq';
import { buildFaqPageNode } from '@/lib/seo/json-ld';
import { FaqSection } from './FaqSection';

/**
 * The FAQ parity contract.
 *
 * Google requires a `FAQPage` structured data to match the visible
 * content word-for-word. If the rendered question or answer drifts from
 * the marked-up one, the page loses the rich result — and, worse, the
 * structured data becomes a claim the page does not make.
 *
 * These tests assert the rendered DOM against the JSON-LD node
 * directly, so the two cannot diverge without a failure.
 */

describe('FaqSection — visible content', () => {
  it('renders every question', () => {
    render(<FaqSection />);
    for (const entry of FAQ) {
      expect(screen.getByText(entry.question)).toBeInTheDocument();
    }
  });

  it('renders every answer', () => {
    render(<FaqSection />);
    for (const entry of FAQ) {
      expect(screen.getByText(entry.answer)).toBeInTheDocument();
    }
  });

  it('renders exactly six entries', () => {
    render(<FaqSection />);
    expect(screen.getAllByTestId('faq-question')).toHaveLength(FAQ.length);
    expect(screen.getAllByTestId('faq-answer')).toHaveLength(FAQ.length);
    expect(FAQ).toHaveLength(6);
  });

  it('exposes the section under the #faq anchor', () => {
    render(<FaqSection />);
    const section = screen.getByRole('region', { name: /frequently asked questions/i });
    expect(section).toHaveAttribute('id', 'faq');
  });

  it('uses native disclosure elements so the text is readable without JS', () => {
    // `<details>`/`<summary>` are the crawlable, progressively-enhanced
    // form: the questions and answers are in the HTML whether or not
    // JavaScript ever runs.
    const { container } = render(<FaqSection />);
    const details = container.querySelectorAll('details');
    expect(details).toHaveLength(FAQ.length);
    expect(container.querySelectorAll('summary')).toHaveLength(FAQ.length);
  });
});

describe('FaqSection — JSON-LD parity', () => {
  it('renders exactly what the FAQPage node declares', () => {
    const node = buildFaqPageNode(FAQ);
    const questions = node.mainEntity as Record<string, unknown>[];

    render(<FaqSection />);

    questions.forEach((question, index) => {
      const entry = FAQ[index]!;
      const answer = question.acceptedAnswer as Record<string, unknown>;

      // The rendered text must equal the marked-up text, exactly.
      expect(entry.question).toBe(question.name);
      expect(entry.answer).toBe(answer.text);

      expect(screen.getByText(question.name as string)).toBeInTheDocument();
      expect(screen.getByText(answer.text as string)).toBeInTheDocument();
    });
  });
});
