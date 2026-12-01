import { describe, it, expect } from 'vitest';
import {
  PROJECT_IDENTITIES,
  withCanonicalIdentity,
  canonicalProjectBody,
} from './project-identity';

/**
 * The project identity layer.
 *
 * The `Project` rows live in a database, which means the copy that
 * actually renders can drift from the copy the site was written
 * against — and a seeded database never re-reads the seed. That is how
 * RS Sjoliv ended up on the live site described as a "Rideshare
 * Platform", contradicting the client's own endorsement (quoted
 * verbatim in the testimonials) which calls it a "web-based member
 * portal" for Redningsselskapet, the Norwegian Sea Rescue Society.
 *
 * These tests lock the pinned identity in place so the contradiction
 * cannot come back, and so the industry mix on the *other* project —
 * where "rideshare" is correct and refers to a different engagement —
 * is not wrongly rewritten.
 */

describe('pinned project identities', () => {
  it('describes RS Sjoliv as a member portal, never a rideshare product', () => {
    const sjoliv = PROJECT_IDENTITIES['rs-sjoliv'];
    expect(sjoliv).toBeDefined();

    const blob = JSON.stringify(sjoliv).toLowerCase();
    expect(blob).not.toContain('rideshare');
    expect(blob).not.toContain('ride-share');
    expect(blob).not.toContain('ride share');
  });

  it('names the Norwegian Sea Rescue Society on RS Sjoliv', () => {
    const sjoliv = PROJECT_IDENTITIES['rs-sjoliv'];
    expect(sjoliv).toBeDefined();
    expect(sjoliv?.title).toContain('Member Portal');
    expect(sjoliv?.description).toContain('Redningsselskapet');
    expect(sjoliv?.description).toContain('Norwegian Sea Rescue Society');
    expect(sjoliv?.category).toBe('Maritime · Member Portal');
  });

  it('keeps the correct industry mix on the multi-industry project', () => {
    // "rideshare" is one of the five industries covered across the 4+
    // concurrent projects. It is correct there and must survive — the
    // RS Sjoliv fix must not bleed across projects.
    const multi = PROJECT_IDENTITIES['client-international'];
    expect(multi).toBeDefined();
    expect(multi?.description).toContain('rideshare');
  });
});

describe('withCanonicalIdentity', () => {
  const staleRow = {
    slug: 'rs-sjoliv',
    title: 'RS Sjoliv — Rideshare Platform',
    description: 'Rideshare Platform · Web + Mobile.',
    techStack: ['React', 'Node.js'],
  };

  it('overrides a stale title with the pinned one', () => {
    const result = withCanonicalIdentity(staleRow);
    expect(result.title).toBe('RS Sjoliv — Member Portal QA');
    expect(result.title).not.toContain('Rideshare');
  });

  it('overrides a stale description with the pinned one', () => {
    const result = withCanonicalIdentity(staleRow);
    expect(result.description).toContain('member portal');
    expect(result.description).not.toMatch(/rideshare/i);
  });

  it('overrides a stale tech stack with the pinned one', () => {
    const result = withCanonicalIdentity(staleRow);
    expect(result.techStack).toEqual([
      'Postman',
      'Swagger',
      'k6',
      'JMeter',
      'Azure DevOps',
      'Selenium',
    ]);
  });

  it('leaves an unpinned project exactly as the database has it', () => {
    const custom = {
      slug: 'some-new-project',
      title: 'Something Someone Typed',
      description: 'A description from the admin panel.',
      techStack: ['React'],
    };
    const result = withCanonicalIdentity(custom);
    expect(result.title).toBe('Something Someone Typed');
    expect(result.description).toBe('A description from the admin panel.');
    expect(result.techStack).toEqual(['React']);
  });
});

describe('canonicalProjectBody', () => {
  it('replaces a stored body that contradicts the pinned identity', () => {
    const body = canonicalProjectBody(
      'rs-sjoliv',
      '## Overview\n\nA rideshare platform delivered as a client engagement.\n',
    );
    expect(body).not.toMatch(/rideshare/i);
    expect(body).toContain('member portal');
  });

  it('keeps the stored body for an unpinned slug', () => {
    const stored = '## Overview\n\nA perfectly fine body.\n';
    expect(canonicalProjectBody('some-new-project', stored)).toBe(stored);
  });

  it('keeps a null stored body as null when nothing is pinned', () => {
    expect(canonicalProjectBody('some-new-project', null)).toBeNull();
  });
});
