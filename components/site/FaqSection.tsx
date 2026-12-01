'use client';

import { useState } from 'react';
import { SectionHeader } from './SectionHeader';
import { FAQ } from '@/src/data/faq';

/**
 * FaqSection — module 08.
 *
 * Six questions a recruiter, hiring manager or prospective client asks
 * before booking a call, each collapsible.
 *
 * The questions and answers are read from `src/data/faq.ts` — the same
 * array that builds the `FAQPage` JSON-LD node. Google requires the
 * structured data to match the visible content word-for-word, so there
 * is exactly one source of truth and this component renders it
 * verbatim. Do not inline the text here: a copy that drifts from the
 * JSON-LD is a structured-data policy violation, not a cosmetic
 * inconsistency.
 *
 * The markup is a native `<details>`/`<summary>` accordion. That is
 * progressive enhancement: the questions are in the HTML and readable
 * by a crawler (and by an LLM reading the page source) whether or not
 * JavaScript runs. The client-side state only exists to show which
 * entries are open, so the chevron animates and the panel animates.
 */

export function FaqSection() {
  // The ids of the open entries. Using a Set (rather than a single
  // index) means the reader can open a second answer without closing
  // the first — a reader comparing two answers is the normal case.
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());

  const toggle = (id: string) => {
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  return (
    <section
      id="faq"
      tabIndex={-1}
      aria-label="Frequently asked questions"
      className="section-anchor relative py-14 lg:py-16"
    >
      <SectionHeader
        index="08"
        name="FAQ"
        title="Questions recruiters ask first"
        description="Straight answers on who I am, what I work with, what I have shipped and how to start a conversation."
      />

      <div className="mt-7 flex flex-col gap-3">
        {FAQ.map((entry) => {
          const isOpen = open.has(entry.id);
          return (
            <details
              key={entry.id}
              id={`faq-${entry.id}`}
              open={isOpen}
              onToggle={(event) => {
                // The native `<details>` already toggles itself; this
                // handler only mirrors the state so the chevron and the
                // animation stay in sync with the DOM.
                const next = event.currentTarget.open;
                setOpen((prev) => {
                  const updated = new Set(prev);
                  if (next) {
                    updated.add(entry.id);
                  } else {
                    updated.delete(entry.id);
                  }
                  return updated;
                });
              }}
              className="group rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] px-5 py-4 transition-colors hover:border-[var(--color-accent)]"
            >
              <summary
                className="flex cursor-pointer list-none items-start justify-between gap-4 text-[0.95rem] font-semibold leading-snug text-[var(--color-fg)] marker:hidden [&::-webkit-details-marker]:hidden"
                data-testid="faq-question"
              >
                <span className="min-w-0">{entry.question}</span>
                <span
                  aria-hidden="true"
                  className="mt-0.5 shrink-0 font-mono text-[var(--color-accent)] transition-transform duration-200 group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <p
                className="mt-3 max-w-3xl text-[0.88rem] leading-relaxed text-[var(--color-fg-2)]"
                data-testid="faq-answer"
              >
                {entry.answer}
              </p>
            </details>
          );
        })}
      </div>
    </section>
  );
}
