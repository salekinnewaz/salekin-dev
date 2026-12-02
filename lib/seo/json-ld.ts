/**
 * The site's JSON-LD knowledge graph.
 *
 * Schema.org's `@graph` is the right shape for a personal site with
 * several kinds of entity on it. Instead of each page emitting its own
 * disconnected `<script>` blocks — which is what produced two
 * duplicate `WebSite` nodes on the home page — every entity lives in
 * one graph with a stable `@id`, and pages *reference* those `@id`s.
 *
 * That is what makes the graph a graph. A `Person` node with
 * `@id: .../#person` is described once; a `ProfilePage`, a `WebSite`,
 * an `Article` and a `Service` all point at it with
 * `{ '@id': '.../#person' }`. A crawler can then answer "who wrote
 * this article, and what else have they published?" by following the
 * edges, instead of re-reading four disconnected blobs and hoping they
 * agree.
 *
 * The entity set is deliberately small and factual:
 *
 *   #person      — Md Salekin Newaz
 *   #website     — the site itself
 *   #profile     — the home page as a ProfilePage
 *   #software    — the playwright-summary-reporter package
 *   #services    — the QA services on offer
 *
 * Every value is drawn from real site data (the identity settings, the
 * education rows, the credentials list, the services list). Nothing
 * here is invented to fill a field — a credential without a
 * verification URL simply does not claim one.
 */

import { SITE_URL, SITE_NAME } from '@/src/lib/site';
import { CREDENTIALS, yearsOfExperience } from '@/src/data/experience';
import { OSS_SPOTLIGHT } from '@/src/data/projects';
import { SERVICES } from '@/src/data/services';

/** The stable `@id` for the person entity. Referenced across the site. */
export const PERSON_ID = `${SITE_URL}/#person`;
/** The stable `@id` for the website entity. */
export const WEBSITE_ID = `${SITE_URL}/#website`;
/** The stable `@id` for the open-source package entity. */
export const SOFTWARE_ID = `${SITE_URL}/#software`;
/** The stable `@id` for the services catalog entity. */
export const SERVICES_ID = `${SITE_URL}/#services`;

/** A JSON-LD node. Deliberately loose — schema.org has no fixed shape. */
export type JsonLdNode = Record<string, unknown>;

/**
 * The person entity.
 *
 * Built from the admin-managed identity settings and the static
 * credential list, so it cannot drift away from what the site actually
 * says on the page.
 */
export type PersonNodeInput = {
  /** The owner's display name. */
  name: string;
  /** The contact email, when set. */
  email: string | null;
  /** The contact location, e.g. "Dhaka, Bangladesh". */
  location: string | null;
  /** The GitHub profile URL, when set. */
  github: string | null;
  /** The LinkedIn profile URL, when set. */
  linkedin: string | null;
  /** The Facebook profile URL, when set. */
  facebook: string | null;
  /** The X profile URL, when set. */
  x: string | null;
  /**
   * The npm package URL for the open-source project.
   *
   * Included in `sameAs` because the package page lists the author's
   * name — it is a real, corroborating identity link, not an invented
   * profile.
   */
  npmUrl: string;
  /**
   * The dev.to profile URL.
   *
   * `null` when the person has no dev.to profile. A `sameAs` entry
   * pointing at a URL that 404s is worse than no entry at all, so the
   * field is omitted entirely rather than filled with a placeholder.
   */
  devtoUrl: string | null;
  /**
   * The institution of the highest-degree education row, used for
   * `alumniOf`.
   */
  almaMater: string | null;
};

/**
 * The `knowsAbout` list — the technologies and disciplines the person
 * actually works in.
 *
 * Kept as one exported constant so the JSON-LD and the visible
 * "Core Stack" card can be checked against each other.
 */
export const KNOWS_ABOUT: readonly string[] = [
  'Playwright',
  'TypeScript',
  'JavaScript',
  'Test Automation',
  'AI-Driven QA',
  'Model Context Protocol (MCP)',
  'GitHub Actions',
  'Azure DevOps',
  'CI/CD',
  'API Testing',
  'k6',
  'JMeter',
  'Angular',
  'Software Quality Assurance',
  'SDET',
  'Release Engineering',
];

/**
 * ISO 3166-1 alpha-2 codes for the countries the location string can
 * name. Schema.org's `PostalAddress.addressCountry` wants the code,
 * not the name — and the location is admin-editable, so the mapping is
 * explicit rather than guessed at render time.
 */
const COUNTRY_CODES: Record<string, string> = {
  Bangladesh: 'BD',
  Norway: 'NO',
  Canada: 'CA',
  'United States': 'US',
  'United Kingdom': 'GB',
};

/**
 * The areas served. Local first (the site is written for Dhaka and
 * Bangladesh employers), then the international remote markets the
 * testimonials come from.
 */
export const AREA_SERVED: readonly string[] = [
  'Bangladesh',
  'Dhaka',
  'Norway',
  'United States',
  'Canada',
  'United Kingdom',
  'European Union',
  'Worldwide',
];

/**
 * Build the `Person` node.
 *
 * The `address` is a real `PostalAddress` with `addressLocality` and
 * `addressCountry` rather than a free-text blob — that is the shape
 * search engines read for "based in" queries. The location string is
 * "Dhaka, Bangladesh", so it is split on the comma.
 */
export function buildPersonNode(input: PersonNodeInput): JsonLdNode {
  const [locality, countryName] = (input.location ?? 'Dhaka, Bangladesh')
    .split(',')
    .map((part) => part.trim());

  // `addressCountry` must be an ISO 3166-1 alpha-2 code, not the
  // country name. Schema.org's PostalAddress expects the two-letter
  // code here, and a name in this field is a validation error that
  // drops the address from the knowledge panel.
  const country = COUNTRY_CODES[countryName ?? ''] ?? 'BD';

  const sameAs = [
    input.github,
    input.linkedin,
    input.npmUrl,
    input.facebook,
    input.x,
    input.devtoUrl,
  ].filter((url): url is string => Boolean(url));

  const credentials = CREDENTIALS.map((credential) => ({
    '@type': 'EducationalOccupationalCredential',
    name: credential.label,
    ...(credential.featured ? { description: credential.detail } : {}),
    ...(credential.verifyUrl ? { url: credential.verifyUrl } : {}),
  }));

  return {
    '@type': 'Person',
    '@id': PERSON_ID,
    name: input.name,
    alternateName: ['Salekin Newaz', 'Salekin'],
    givenName: 'Md Salekin',
    familyName: 'Newaz',
    jobTitle:
      'Senior Software QA Engineer & Playwright Test Automation Specialist',
    description:
      `ISTQB® Certified Senior Software QA Engineer with ${yearsOfExperience()} years of experience, ` +
      'specialising in Playwright test automation, AI-driven QA workflows, CI/CD integration, ' +
      'API testing and performance engineering. Based in Dhaka, Bangladesh and working with ' +
      'global clients across Norway, Canada, the USA, the EU and fully remote engagements.',
    ...(input.email ? { email: input.email } : {}),
    url: SITE_URL,
    image: `${SITE_URL}/opengraph-image`,
    address: {
      '@type': 'PostalAddress',
      addressLocality: locality || 'Dhaka',
      addressCountry: country || 'BD',
    },
    /*
      No `areaServed` on the Person node.

      Schema.org declares `areaServed` on ContactPoint, Demand,
      FinancialIncentive, Offer, Organization and Service — not on
      Person, which is a Thing rather than an Organization. A person
      does not have a service area; the places he works in are stated
      on the `Service` nodes, where the property is valid, and in the
      description above.

      The geographic coverage a recruiter needs — based in Dhaka,
      working with teams in Norway, Canada, the US and the EU — is
      carried by `address`, `description` and `worksFor` instead.
    */
    knowsLanguage: ['English', 'Bengali'],
    worksFor: {
      '@type': 'Organization',
      name: 'Brain Station 23',
    },
    ...(input.almaMater
      ? {
          alumniOf: {
            '@type': 'EducationalOrganization',
            name: input.almaMater,
          },
        }
      : {}),
    hasCredential: credentials,
    knowsAbout: [...KNOWS_ABOUT],
    sameAs,
  };
}

/**
 * Build the `WebSite` node.
 *
 * There is exactly one of these in the graph — the previous setup
 * emitted two (one from the root layout, one from the home page),
 * which is a duplicate node for the same entity and splits the site's
 * identity across two records.
 */
export function buildWebsiteNode(): JsonLdNode {
  return {
    '@type': 'WebSite',
    '@id': WEBSITE_ID,
    name: SITE_NAME,
    url: SITE_URL,
    description:
      'Md Salekin Newaz — Senior Software QA Engineer. Portfolio, case studies, and QA automation work for real clients.',
    inLanguage: 'en',
    publisher: { '@id': PERSON_ID },
  };
}

/**
 * Build the home page's `ProfilePage` node.
 *
 * `mainEntity` points at the person, which is what makes the home page
 * a *profile of a person* rather than a generic web page — the
 * distinction a recruiter's search engine is looking for.
 */
export function buildProfilePageNode(): JsonLdNode {
  return {
    '@type': 'ProfilePage',
    '@id': `${SITE_URL}/#webpage`,
    url: `${SITE_URL}/`,
    name: 'Md Salekin Newaz — Senior Software QA Engineer',
    inLanguage: 'en',
    isPartOf: { '@id': WEBSITE_ID },
    mainEntity: { '@id': PERSON_ID },
    about: { '@id': PERSON_ID },
    description:
      'Portfolio of Md Salekin Newaz — ISTQB® Certified Senior Software QA Engineer at Brain Station 23, specialising in Playwright automation and AI-driven QA.',
  };
}

/**
 * Build the `SoftwareSourceCode` node for the open-source package.
 *
 * A published npm package with a public repository is a real software
 * artefact, and declaring it as such is what lets a search engine
 * connect the person's name to a piece of code they wrote.
 */
export function buildSoftwareNode(): JsonLdNode {
  return {
    '@type': 'SoftwareSourceCode',
    '@id': SOFTWARE_ID,
    name: OSS_SPOTLIGHT.name,
    description: OSS_SPOTLIGHT.description,
    codeRepository: OSS_SPOTLIGHT.repoUrl,
    programmingLanguage: 'TypeScript',
    runtimePlatform: 'Node.js',
    license: 'MIT',
    author: { '@id': PERSON_ID },
    maintainer: { '@id': PERSON_ID },
    keywords: [
      'playwright',
      'reporter',
      'github-actions',
      'test-automation',
      'ci-cd',
    ],
  };
}

/**
 * Build the `Service` / `OfferCatalog` node.
 *
 * The catalog lists the four consulting offerings as `Service` entries
 * with `Offer` pricing terms, all pointing at the person as the
 * provider. `areaServed` covers both markets: local Dhaka/Bangladesh
 * employers and fully remote international engagements.
 */
export function buildServicesNode(): JsonLdNode {
  return {
    '@type': 'OfferCatalog',
    '@id': SERVICES_ID,
    name: 'QA engineering services',
    description:
      'Playwright E2E automation, AI-driven QA modernisation, API and load testing, and release readiness audits.',
    /*
      No `provider` or `areaServed` here.

      An OfferCatalog is an ItemList, and Schema.org declares neither
      property on ItemList — `provider` belongs to Action, CreativeWork,
      Service and a handful of others; `areaServed` belongs to
      ContactPoint, Demand, Offer, Organization and Service. Declaring
      them on the catalog is a schema error, and the coverage
      information they carried is already stated where it *is* valid:
      on each `Offer` and on the `Service` it offers.
    */
    itemListElement: SERVICES.map((service) => ({
      '@type': 'Offer',
      '@id': `${SITE_URL}/#service-${service.id}`,
      itemOffered: {
        '@type': 'Service',
        name: service.title,
        description: service.description,
        serviceType: service.title,
        provider: { '@id': PERSON_ID },
        areaServed: [...AREA_SERVED],
        audience: {
          '@type': 'BusinessAudience',
          audienceType:
            'Engineering leaders and QA teams seeking test automation, AI-driven QA workflows, API and performance testing, or release readiness review.',
        },
      },
    })),
  };
}

/**
 * Build the `FAQPage` node from the visible FAQ entries.
 *
 * The answers are copied verbatim from `src/data/faq.ts` — the same
 * array the visible section renders — because Google requires the
 * structured data to match the visible content. Building the node from
 * the source array is what makes that guarantee structural rather than
 * a thing to remember.
 */
export function buildFaqPageNode(
  entries: readonly { question: string; answer: string }[],
): JsonLdNode {
  return {
    '@type': 'FAQPage',
    '@id': `${SITE_URL}/#faq`,
    url: `${SITE_URL}/#faq`,
    name: 'Recruiter and client FAQ',
    inLanguage: 'en',
    isPartOf: { '@id': WEBSITE_ID },
    mainEntity: entries.map((entry) => ({
      '@type': 'Question',
      name: entry.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: entry.answer,
      },
    })),
  };
}

/**
 * Assemble a `@graph` document.
 *
 * One `<script type="application/ld+json">` containing every node the
 * page needs, with cross-references resolved by `@id`.
 */
export function buildGraph(nodes: readonly JsonLdNode[]): JsonLdNode {
  return {
    '@context': 'https://schema.org',
    '@graph': nodes,
  };
}

/**
 * The author/publisher reference every article uses.
 *
 * Articles authored by this site point at the one `Person` node rather
 * than restating the name inline, so the article joins the same graph
 * as everything else instead of becoming its own island.
 */
export const PERSON_REFERENCE = { '@id': PERSON_ID } as const;

/**
 * Build the `BreadcrumbList` node for a route.
 *
 * A breadcrumb without an `@id` cannot be referenced by anything else,
 * and a breadcrumb whose `ListItem`s carry bare URL strings instead of
 * `WebPage` node references cannot be connected to the rest of the
 * graph. Google reads the `item` as a URL just fine, so the second
 * half is a nicety — but the first is a real omission: this node was
 * the only one on the article and case-study pages with no `@id` at
 * all, so it sat outside the knowledge graph the rest of the site
 * shares.
 *
 * The `item` is a `WebPage` reference — each crumb names the page it
 * points at, so a crawler can resolve "Blog" to the blog index rather
 * than to a string.
 */
export function buildBreadcrumbNode(
  crumbs: readonly { name: string; url: string }[],
): JsonLdNode {
  return {
    '@type': 'BreadcrumbList',
    // The id is the page's own URL plus a fragment, so the breadcrumb
    // for this page is uniquely named and can be referenced.
    '@id': `${crumbs[crumbs.length - 1]?.url ?? SITE_URL}#breadcrumb`,
    itemListElement: crumbs.map((crumb, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: crumb.name,
      item: {
        '@type': 'WebPage',
        '@id': crumb.url,
        name: crumb.name,
      },
    })),
  };
}
