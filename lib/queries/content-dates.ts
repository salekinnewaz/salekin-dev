import { db } from '../db';
import { listPublishedProjectsForSitemap } from './projects';
import { PUBLISHED_POSTS } from '@/src/data/posts';

/**
 * When did this site's content actually last change?
 *
 * The sitemap needs a `lastModified` for every URL, and the obvious
 * implementation — `new Date()` — is wrong. It stamps the moment the
 * sitemap was generated, which claims every page changed at every
 * deploy. Crawlers read that as "this page is volatile and worth
 * re-fetching constantly", and it burns crawl budget on a site whose
 * copy changes a few times a year.
 *
 * The honest answer is the latest timestamp of the data that page is
 * actually built from. This module answers that question for the whole
 * site at once.
 *
 * The sources, and what each one contributes:
 *
 *   Setting    → the identity, theme, skills, stats and bio that feed
 *                the homepage, /about and /resume.
 *   Experience → the career history on /about, /resume and the homepage.
 *   Project    → the case studies, each with its own row timestamp.
 *   Post       → the blog, from the static `date` on each post.
 *
 * Two tables are deliberately absent:
 *
 *   Education — the model has no timestamp column at all. Its rows are
 *               editable from the admin panel, but there is nothing to
 *               read a modification date from, so it contributes
 *               nothing. Inventing one would be worse than omitting it.
 *   Contact   — inbound form submissions. They do not affect any
 *               rendered page.
 *
 * `Experience` carries a `createdAt` but no `updatedAt` — the Prisma
 * model does not use `@updatedAt` — so a row edited in place keeps its
 * original creation date. That is the best available signal and it is
 * honest: the date is when the entry was last *written*, which for an
 * append-only career timeline is the same thing.
 *
 * Posts and projects are handled by the caller because each of their
 * individual URLs carries its own date; this module only computes the
 * newest date across the whole set, which is what the index pages use.
 */

export type ContentDates = {
  /** Latest change to the site settings — identity, theme, skills. */
  settings: Date | null;
  /** Latest change to the career history. */
  experience: Date | null;
  /** Latest change across all published projects. */
  projects: Date | null;
  /** Latest publication date across all posts. */
  posts: Date | null;
};

/**
 * The newest of the given dates, or `null` when none of them exist.
 *
 * `null` is a meaningful answer: it means "this content has never been
 * modified", which the sitemap renders as the fallback date rather
 * than pretending the page changed just now.
 */
function newest(dates: (Date | null | undefined)[]): Date | null {
  const valid = dates.filter((d): d is Date => d instanceof Date && !Number.isNaN(d.getTime()));
  if (valid.length === 0) return null;
  return valid.reduce((max, d) => (d.getTime() > max.getTime() ? d : max));
}

/** The latest modification timestamp across every content source. */
export async function getContentDates(): Promise<ContentDates> {
  const [settings, experience, projects] = await Promise.all([
    db.setting.findFirst({
      orderBy: { updatedAt: 'desc' },
      select: { updatedAt: true },
    }),
    db.experience.findFirst({
      orderBy: { createdAt: 'desc' },
      select: { createdAt: true },
    }),
    listPublishedProjectsForSitemap(),
  ]);

  return {
    settings: settings?.updatedAt ?? null,
    experience: experience?.createdAt ?? null,
    projects: newest(projects.map((p) => p.updatedAt)),
    posts: newest(PUBLISHED_POSTS.map((p) => new Date(p.date))),
  };
}

/**
 * The fallback date for a page whose content has no timestamp of its
 * own.
 *
 * A sitemap entry with no `<lastmod>` is legal and is interpreted as
 * "unknown" — but the Google sitemap guidance is that a missing
 * `<lastmod>` means the URL is never re-crawled, which is worse than
 * a slightly-wrong date. So every entry gets a date; this is the one
 * used when the real one is unknowable.
 *
 * The build time is the honest answer for a page whose content lives in
 * the repository rather than the database (the blog posts, the resume
 * copy) — those DO change on deploy, and the deploy is the moment they
 * changed.
 */
export function fallbackLastModified(): Date {
  return new Date();
}
