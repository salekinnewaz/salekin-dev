import { describe, it, expect } from 'vitest';
import {
  PERSON_ID,
  WEBSITE_ID,
  SOFTWARE_ID,
  SERVICES_ID,
  buildPersonNode,
  buildWebsiteNode,
  buildProfilePageNode,
  buildSoftwareNode,
  buildServicesNode,
  buildFaqPageNode,
  buildBreadcrumbNode,
  buildGraph,
  PERSON_REFERENCE,
} from './json-ld';
import { FAQ } from '@/src/data/faq';

/**
 * The site's JSON-LD knowledge graph.
 *
 * The bug this guards against is concrete: the home page used to emit
 * FOUR separate JSON-LD scripts containing TWO `WebSite` nodes — one
 * from the root layout and one from the page itself. A duplicate
 * entity for the same site splits the site's identity across two
 * records, and crawlers pick one.
 *
 * These tests assert the shape that fixes it: one `WebSite`, stable
 * `@id`s, and no reference that points at a node which does not exist.
 */

const personInput = {
  name: 'Md Salekin Newaz',
  email: 'salekinnewaz0@gmail.com',
  location: 'Dhaka, Bangladesh',
  github: 'https://github.com/salekinnewaz',
  linkedin: 'https://www.linkedin.com/in/md-salekin-newaz',
  facebook: null,
  x: null,
  npmUrl: 'https://www.npmjs.com/package/playwright-summary-reporter',
  devtoUrl: 'https://dev.to/md_salekin_newaz',
  almaMater: 'International Islamic University Chittagong',
};

describe('buildPersonNode', () => {
  const person = buildPersonNode(personInput);

  it('uses the stable person @id', () => {
    expect(person['@id']).toBe(PERSON_ID);
    expect(PERSON_ID).toMatch(/\/#person$/);
  });

  it('emits the required name, title and language facts', () => {
    expect(person.name).toBe('Md Salekin Newaz');
    expect(person.alternateName).toEqual(['Salekin Newaz', 'Salekin']);
    expect(person.jobTitle).toBe(
      'Senior Software QA Engineer & Playwright Test Automation Specialist',
    );
    expect(person.knowsLanguage).toEqual(['English', 'Bengali']);
  });

  it('uses an ISO country code in the postal address', () => {
    const address = person.address as Record<string, unknown>;
    expect(address['@type']).toBe('PostalAddress');
    expect(address.addressLocality).toBe('Dhaka');
    // Not "Bangladesh" — schema.org expects the alpha-2 code here.
    expect(address.addressCountry).toBe('BD');
  });

  it('does not declare areaServed on the Person node', () => {
    // Schema.org declares `areaServed` on ContactPoint, Demand,
    // FinancialIncentive, Offer, Organization and Service — not on
    // Person. Declaring it here is a schema error, so the coverage
    // lives on the Service nodes instead (asserted below).
    expect(person.areaServed).toBeUndefined();
  });

  it('declares the employer and the alma mater', () => {
    expect(person.worksFor).toEqual({
      '@type': 'Organization',
      name: 'Brain Station 23',
    });
    expect(person.alumniOf).toEqual({
      '@type': 'EducationalOrganization',
      name: 'International Islamic University Chittagong',
    });
  });

  it('lists every verified credential as a credential node', () => {
    const credentials = person.hasCredential as Record<string, unknown>[];
    expect(credentials.length).toBeGreaterThanOrEqual(5);
    for (const credential of credentials) {
      expect(credential['@type']).toBe('EducationalOccupationalCredential');
      expect(typeof credential.name).toBe('string');
    }
    const names = credentials.map((c) => c.name).join(' | ');
    expect(names).toContain('ISTQB');
    expect(names).toContain('AWS');
    expect(names).toContain('Cisco');
    expect(names).toContain('NVIDIA');
    expect(names).toContain('GitHub Copilot');
  });

  it('covers the stack in knowsAbout', () => {
    const knows = person.knowsAbout as string[];
    for (const expected of [
      'Playwright',
      'TypeScript',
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
    ]) {
      expect(knows).toContain(expected);
    }
  });

  it('includes only real, resolvable sameAs profiles', () => {
    const sameAs = person.sameAs as string[];
    expect(sameAs).toContain('https://github.com/salekinnewaz');
    expect(sameAs).toContain('https://www.linkedin.com/in/md-salekin-newaz');
    expect(sameAs).toContain(
      'https://www.npmjs.com/package/playwright-summary-reporter',
    );
    // The dev.to profile is real and public — it carries published
    // articles, so it corroborates the identity the way the npm
    // package page does.
    expect(sameAs).toContain('https://dev.to/md_salekin_newaz');
    expect(sameAs.every((u) => u.startsWith('https://'))).toBe(true);
  });

  it('omits a dev.to profile that has not been set', () => {
    // A `sameAs` entry pointing at a URL that 404s is worse than no
    // entry at all, so the field is omitted rather than filled with a
    // placeholder.
    const without = buildPersonNode({ ...personInput, devtoUrl: null });
    const sameAs = without.sameAs as string[];
    expect(sameAs.some((u) => u.includes('dev.to'))).toBe(false);
  });

  it('states years of experience as a number of years', () => {
    // "5+ of experience" is a grammatical bug; the label form
    // ("5+") does not fit the "... years of experience" slot.
    expect(person.description).toMatch(/\d+\+? years of experience/);
    expect(person.description).not.toMatch(/\+ of experience/);
  });
});

describe('the site graph', () => {
  const nodes = [
    buildPersonNode(personInput),
    buildWebsiteNode(),
    buildProfilePageNode(),
    buildSoftwareNode(),
    buildServicesNode(),
  ];

  it('contains exactly one WebSite node', () => {
    const graph = buildGraph(nodes);
    const websites = (graph['@graph'] as Record<string, unknown>[]).filter(
      (n) => n['@type'] === 'WebSite',
    );
    expect(websites).toHaveLength(1);
  });

  it('gives every node a stable @id', () => {
    const graph = buildGraph(nodes);
    const graphNodes = graph['@graph'] as Record<string, unknown>[];
    for (const node of graphNodes) {
      expect(typeof node['@id']).toBe('string');
      expect(node['@id']).toMatch(/^https:\/\/salekin-dev\.vercel\.app\/#/);
    }
  });

  it('resolves every @id reference to a declared node', () => {
    const graph = buildGraph(nodes);
    const graphNodes = graph['@graph'] as Record<string, unknown>[];
    const declared = new Set(graphNodes.map((n) => n['@id']));

    const referenced: string[] = [];
    const collect = (value: unknown): void => {
      if (Array.isArray(value)) {
        value.forEach(collect);
        return;
      }
      if (value && typeof value === 'object') {
        const obj = value as Record<string, unknown>;
        if (
          Object.keys(obj).length === 1 &&
          typeof obj['@id'] === 'string' &&
          obj['@id'].startsWith('https://')
        ) {
          referenced.push(obj['@id']);
        }
        Object.values(obj).forEach(collect);
      }
    };
    graphNodes.forEach(collect);

    for (const ref of referenced) {
      expect(declared.has(ref)).toBe(true);
    }
  });

  it('publishes the website with the person as publisher', () => {
    const website = buildWebsiteNode();
    expect(website['@id']).toBe(WEBSITE_ID);
    expect(website.publisher).toEqual({ '@id': PERSON_ID });
  });

  it('makes the home page a ProfilePage of the person', () => {
    const profile = buildProfilePageNode();
    expect(profile['@type']).toBe('ProfilePage');
    expect(profile.mainEntity).toEqual({ '@id': PERSON_ID });
  });

  it('declares the open-source package as source code by the person', () => {
    const software = buildSoftwareNode();
    expect(software['@id']).toBe(SOFTWARE_ID);
    expect(software.author).toEqual({ '@id': PERSON_ID });
    expect(software.codeRepository).toMatch(/^https:\/\/github\.com\//);
    expect(software.programmingLanguage).toBe('TypeScript');
    expect(software.runtimePlatform).toBe('Node.js');
    expect(software.license).toBe('MIT');
  });

  it('offers the QA services with the person as provider', () => {
    const services = buildServicesNode();
    expect(services['@id']).toBe(SERVICES_ID);
    // An OfferCatalog is an ItemList, and Schema.org declares neither
    // `provider` nor `areaServed` on it. Both belong on the Service
    // nodes, which is where they are asserted.
    expect(services.provider).toBeUndefined();
    expect(services.areaServed).toBeUndefined();
    const offers = services.itemListElement as Record<string, unknown>[];
    expect(offers.length).toBe(4);
    for (const offer of offers) {
      expect(offer['@type']).toBe('Offer');
      const item = offer.itemOffered as Record<string, unknown>;
      expect(item['@type']).toBe('Service');
      expect(item.provider).toEqual({ '@id': PERSON_ID });
    }
  });

  it('states the service coverage on the Service nodes', () => {
    // The geographic coverage that used to sit on the Person node and
    // the OfferCatalog lives here, where `areaServed` is valid.
    const services = buildServicesNode();
    const offers = services.itemListElement as Record<string, unknown>[];
    for (const offer of offers) {
      const item = offer.itemOffered as Record<string, unknown>;
      const served = item.areaServed as string[];
      expect(served).toContain('Bangladesh');
      expect(served).toContain('Dhaka');
      expect(served).toContain('Norway');
      expect(served).toContain('Worldwide');
    }
  });
});

describe('buildFaqPageNode', () => {
  const faq = buildFaqPageNode(FAQ);

  it('is an FAQPage with one Question per entry', () => {
    expect(faq['@type']).toBe('FAQPage');
    const questions = faq.mainEntity as Record<string, unknown>[];
    expect(questions).toHaveLength(FAQ.length);
    for (const question of questions) {
      expect(question['@type']).toBe('Question');
      const answer = question.acceptedAnswer as Record<string, unknown>;
      expect(answer['@type']).toBe('Answer');
    }
  });

  it('reproduces the visible questions and answers word-for-word', () => {
    // Google requires the structured data to match the visible content.
    const questions = faq.mainEntity as Record<string, unknown>[];
    FAQ.forEach((entry, index) => {
      const question = questions[index]!;
      expect(question.name).toBe(entry.question);
      const answer = question.acceptedAnswer as Record<string, unknown>;
      expect(answer.text).toBe(entry.answer);
    });
  });
});

describe('PERSON_REFERENCE', () => {
  it('points at the one person node', () => {
    expect(PERSON_REFERENCE).toEqual({ '@id': PERSON_ID });
  });
});

describe('buildBreadcrumbNode', () => {
  const crumbs = [
    { name: 'Home', url: 'https://salekin-dev.vercel.app' },
    { name: 'Blog', url: 'https://salekin-dev.vercel.app/blog' },
    { name: 'A post', url: 'https://salekin-dev.vercel.app/blog/a-post' },
  ];
  const breadcrumb = buildBreadcrumbNode(crumbs);

  it('carries an @id so the node can be referenced', () => {
    // The node used to be emitted with no @id at all, which left the
    // breadcrumb outside the site's shared knowledge graph.
    expect(breadcrumb['@id']).toBe(
      'https://salekin-dev.vercel.app/blog/a-post#breadcrumb',
    );
  });

  it('lists one ListItem per crumb, in order', () => {
    const items = breadcrumb.itemListElement as Record<string, unknown>[];
    expect(items).toHaveLength(crumbs.length);
    items.forEach((item, index) => {
      expect(item['@type']).toBe('ListItem');
      expect(item.position).toBe(index + 1);
      expect(item.name).toBe(crumbs[index]!.name);
    });
  });

  it('points each crumb at a WebPage node, not a bare string', () => {
    const items = breadcrumb.itemListElement as Record<string, unknown>[];
    items.forEach((item, index) => {
      const target = item.item as Record<string, unknown>;
      expect(target['@type']).toBe('WebPage');
      expect(target['@id']).toBe(crumbs[index]!.url);
      expect(target.name).toBe(crumbs[index]!.name);
    });
  });

  it('handles a single crumb', () => {
    const single = buildBreadcrumbNode([
      { name: 'Home', url: 'https://salekin-dev.vercel.app' },
    ]);
    expect(single['@id']).toBe(
      'https://salekin-dev.vercel.app#breadcrumb',
    );
    expect(single.itemListElement).toHaveLength(1);
  });
});
