/**
 * The recruiter & client FAQ.
 *
 * Answer-first, because that is what both Google AI Overviews and an
 * LLM need: a question, and an answer that stands on its own without
 * the surrounding page to give it context.
 *
 * Every answer is factual and drawn from the site's own verified data —
 * the career timeline, the credentials, the case studies, the open
 * source project, and the client's own endorsements. Nothing here
 * promises something the site does not elsewhere substantiate.
 *
 * The same list feeds two things, and they MUST stay identical:
 *
 *   1. The visible, collapsible `#faq` section on the home page.
 *   2. The `FAQPage` JSON-LD node.
 *
 * Google requires the structured data to match the visible content
 * word-for-word, so both read from this one array. If the visible
 * answer and the marked-up answer ever diverge, that is a structured
 * data policy violation — not a cosmetic inconsistency.
 */

/** One question-and-answer pair. */
export type FaqEntry = {
  /** Stable id — React key and the anchor for a deep link. */
  id: string;
  /** The question, phrased the way someone would ask it. */
  question: string;
  /** The answer. */
  answer: string;
};

/**
 * The six questions a recruiter, hiring manager or prospective client
 * actually asks before booking a call.
 */
export const FAQ: readonly FaqEntry[] = [
  {
    id: 'who',
    question: 'Who is Md Salekin Newaz and what does he specialize in?',
    answer:
      'Md Salekin Newaz is an ISTQB® Certified Senior Software QA Engineer at Brain Station 23, based in Dhaka, Bangladesh, with 5+ years of professional QA experience. He specializes in Playwright test automation, AI-driven QA workflows, CI/CD integration, API testing and performance engineering — building the quality infrastructure that lets engineering teams release with confidence.',
  },
  {
    id: 'availability',
    question:
      'Is Md Salekin Newaz available for global remote full-time QA/SDET roles or freelance QA audits?',
    answer:
      'Yes, to both. He is based in Dhaka, Bangladesh (UTC+6), which gives him a working-day overlap with teams in the EU, UK, Nordics, Canada and US teams, and he works fully remote with clients across Norway, Canada and the USA. He is equally available for local Dhaka and Bangladesh tech employers and leadership roles, and for freelance QA audits and release-readiness reviews.',
  },
  {
    id: 'stack',
    question:
      'What test automation frameworks and AI-driven QA workflows does he use?',
    answer:
      'Playwright with TypeScript (Page Object Model and data-driven fixtures), Postman and Swagger for API contract testing, k6 and JMeter for performance testing, and Azure DevOps and GitHub Actions for CI/CD. On the AI side he works with GitHub Copilot for test generation and triage, the Model Context Protocol through Azure Boards MCP for defect reporting, and Claude for assisted root-cause analysis.',
  },
  {
    id: 'projects',
    question: 'What international production projects has he led QA for?',
    answer:
      'RS Sjoliv, the web-based member portal delivered for Redningsselskapet (the Norwegian Sea Rescue Society), where he owned QA from requirement analysis through production release. Trygg Båt, a maritime safety IoT app with automatic Man Over Board alerting, where he led QA for three production releases with zero rollbacks. And a set of 4+ concurrent international projects across Norway, Canada and the USA in logistics, oil & gas, IoT, e-commerce and rideshare.',
  },
  {
    id: 'package',
    question: 'What is playwright-summary-reporter?',
    answer:
      'A zero-dependency npm package that turns a Playwright test run into a readable GitHub Actions job summary — per-browser pass counts, durations and failed specs — and generates AI debug prompts for the failures. It has no runtime dependencies to audit or upgrade, so it drops into an existing pipeline without changing the dependency graph.',
  },
  {
    id: 'contact',
    question:
      'How can a recruiter or engineering leader book a QA audit or interview?',
    answer:
      'Book a 30-minute discovery call on Calendly, email directly, connect on LinkedIn, or read the full resume. The call is the fastest route to establishing whether a QA audit, a release-readiness review or a full-time role is the right fit.',
  },
] as const;
