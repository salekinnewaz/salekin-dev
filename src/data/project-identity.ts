/**
 * Canonical project identity.
 *
 * The `Project` rows live in the database so the admin panel can edit
 * them, and the *seed* contains the correct copy. But a seeded row and
 * a live row are not the same thing: a database that was seeded before
 * the copy was corrected keeps serving the old text forever, because
 * nothing in the read path re-checks it. That is exactly what happened
 * to `rs-sjoliv` — the deployed database still described it as a
 * "Rideshare Platform", while the client's own endorsement (quoted
 * verbatim on this site) calls it a "web-based member portal" for
 * Redningsselskapet, the Norwegian Sea Rescue Society.
 *
 * Two contradictory facts about the same project on the same domain is
 * the kind of thing AI search engines weight against the site: an
 * extractor that reads the case-study page and another that reads the
 * testimonials get different answers to "what is RS Sjoliv?".
 *
 * So the *identity* of each project is pinned in code here, and the
 * database is only allowed to supply the parts that are genuinely
 * editable (publish state, cover image, repo/live URLs, body markup).
 * When a row disagrees with this file, this file wins.
 *
 * The pinned values are the ones the client's own endorsement and the
 * verified CV support. They are not a second copy of the seed — they
 * are the subset that must never drift, because it is the subset that
 * other pages quote back.
 */

/** The subset of a project's fields that must never drift. */
export type ProjectIdentity = {
  /** The title as it appears in the H1, the `<title>` and the card. */
  title: string;
  /** The summary used for the meta description and the card body. */
  description: string;
  /** The industry / product category badge. */
  category: string;
  /** The tech-stack tags. */
  techStack: readonly string[];
  /**
   * The canonical markdown body, when the body is load-bearing.
   *
   * A stored body is admin-editable, but for RS Sjoliv the body is the
   * place where the wrong product description actually surfaced on the
   * live page ("rideshare platform delivered as a Brain Station 23
   * client engagement"), so it is pinned too. When present, the stored
   * body is ignored entirely.
   */
  body?: string;
};

/**
 * The pinned identity for each project, keyed by the database slug.
 *
 * Slugs not listed here are left entirely to the database — this file
 * only overrides the projects whose copy is load-bearing for the site's
 * factual consistency.
 */
export const PROJECT_IDENTITIES: Record<string, ProjectIdentity> = {
  /**
   * RS Sjoliv — the Redningsselskapet (Norwegian Sea Rescue Society)
   * member portal. Confirmed by Herman Kulild Dragesund's verbatim
   * recommendation: "RS Sjoliv — web-based member portal".
   */
  'rs-sjoliv': {
    title: 'RS Sjoliv — Member Portal QA',
    description:
      'End-to-end QA for RS Sjoliv, the web-based member portal delivered for Redningsselskapet (the Norwegian Sea Rescue Society) — from requirement analysis to production release.',
    category: 'Maritime · Member Portal',
    techStack: ['Postman', 'Swagger', 'k6', 'JMeter', 'Azure DevOps', 'Selenium'],
    body: `## Overview

RS Sjoliv is the web-based member portal delivered for Redningsselskapet (the Norwegian Sea Rescue Society) as a Brain Station 23 client engagement. QA ownership ran from requirement analysis through production release.

## What I owned

- End-to-end testing of the member portal across membership and authentication flows
- Requirement analysis, test planning, and test data preparation
- API testing, load testing, regression and sanity testing
- Bug reporting and backlog grooming
- Sprint planning, sprint review, and retrospective participation

## Tech

Postman · Swagger · k6 · JMeter · Azure DevOps · Selenium.
`,
  },

  /**
   * The Norway release programme — three production releases for the
   * same client group, framed as an engagement because the client name
   * is not published.
   */
  'client-norway-release': {
    title: 'Norway Release Programme — 3 production releases',
    description:
      'Senior QA lead on a 3-release programme for a Norway-based client. UAT coordination, client sign-off, release readiness and cross-functional delivery.',
    category: 'Maritime · IoT',
    techStack: ['Playwright', 'Postman', 'k6', 'Azure DevOps'],
  },

  /**
   * The multi-industry engagement. The "rideshare" mention here is
   * deliberate and correct: rideshare was one of the five industries
   * covered across the 4+ concurrent projects. It describes a *different*
   * project and must not be confused with RS Sjoliv.
   */
  'client-international': {
    title: 'Multi-Industry International QA — 4+ concurrent projects',
    description:
      'Senior QA across 4+ concurrent international projects spanning logistics, oil and gas, IoT, e-commerce, and rideshare — one shared QA architecture for every one.',
    category: 'Logistics · Oil & Gas · IoT · E-commerce',
    techStack: ['Playwright', 'Postman', 'JMeter', 'AWS IoT Core'],
  },
} as const;

/**
 * Apply the pinned identity to a project row.
 *
 * Returns the row's own values when the slug is not pinned, so a new
 * project added from the admin panel renders exactly as typed.
 */
export function withCanonicalIdentity<T extends {
  slug: string;
  title: string;
  description: string;
  techStack: readonly string[];
}>(
  project: T,
): T & { category: string } {
  const pinned = PROJECT_IDENTITIES[project.slug];
  if (!pinned) {
    return { ...project, category: '' };
  }
  return {
    ...project,
    title: pinned.title,
    description: pinned.description,
    techStack: [...pinned.techStack],
    category: pinned.category,
  };
}

/**
 * The canonical markdown body for a slug, when one is pinned.
 *
 * `null` means "use the stored body" — either the slug is not pinned,
 * or the pinned identity deliberately leaves the body editable.
 */
export function canonicalProjectBody(
  slug: string,
  storedBody: string | null,
): string | null {
  const pinned = PROJECT_IDENTITIES[slug];
  if (pinned?.body) return pinned.body;
  return storedBody;
}
