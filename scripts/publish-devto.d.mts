/**
 * Type declarations for scripts/publish-devto.mjs.
 *
 * The publisher is a plain Node script rather than TypeScript, so the
 * module has no declarations of its own. The test suite imports its
 * matching helpers, and these declarations describe that surface.
 */

export type DevtoArticle = {
  id: number;
  title: string;
  canonical_url?: string | null;
  url?: string;
  published?: boolean;
};

export type Post = {
  slug: string;
  title: string;
  canonical: string;
};

/**
 * Find the existing dev.to article that corresponds to a post, if any.
 * Match order: exact title, canonical URL, alias table.
 */
export function findExistingArticle(
  posts: Post[],
  existing: DevtoArticle[],
  post: Post,
): DevtoArticle | null;

/**
 * Find the portfolio post that an existing dev.to article corresponds
 * to. Returns null for a dev.to-original with no portfolio counterpart.
 */
export function findPostForArticle(
  posts: Post[],
  article: DevtoArticle,
): Post | null;

/**
 * True when an article's canonical_url points at dev.to itself, which
 * is wrong for a cross-post.
 */
export function hasSelfReferentialCanonical(article: {
  canonical_url?: string | null;
}): boolean;

/**
 * Extract the slug from a dev.to article URL, stripping the trailing id
 * dev.to appends. Known slugs are matched first so a trailing word that
 * belongs to the slug is not mistaken for an id.
 */
export function slugFromDevtoUrl(
  url: string | undefined | null,
  knownSlugs?: string[],
): string | null;

/**
 * Normalise a comma-separated tag list into what dev.to accepts: at
 * most four alphanumeric tags, each at most 30 characters. Separators
 * are stripped because dev.to rejects a tag containing a hyphen or an
 * underscore.
 */
export function normaliseTags(rawTags: string | undefined | null): string[];

/**
 * A code fence that opened a block but was closed by a fence carrying an
 * info string, which CommonMark does not allow on a closing fence.
 */
export type UnbalancedFence = {
  /** 1-based line number of the offending closing fence. */
  line: number;
  /** 1-based line number of the fence that opened the block. */
  opensAt: number;
  /** Info string on the opening fence, if any. */
  opensWith: string;
  /** Info string on the closing fence — always non-empty. */
  closesWith: string;
};

/**
 * Find code fences that close a block while carrying an info string.
 * dev.to's markdown renderer closes the block early in that case, which
 * swallows the tables and prose that follow it.
 */
export function findUnbalancedFences(body: string): UnbalancedFence[];
