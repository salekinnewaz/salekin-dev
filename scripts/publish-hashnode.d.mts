/**
 * Type declarations for scripts/publish-hashnode.mjs.
 *
 * The publisher is a plain Node script rather than TypeScript, so the
 * module has no declarations of its own. The test suite imports its
 * matching helpers, and these declarations describe that surface.
 */

export type HashnodeTag = {
  /** The tag slug — alphanumeric, lowercased. */
  slug: string;
  /** The tag's display name. */
  name?: string;
};

export type HashnodePost = {
  id: string;
  title: string;
  slug?: string;
  url?: string;
  /**
   * The canonical URL of a republished post.
   *
   * Note the name: Hashnode calls the *input* field
   * `originalArticleURL` but the *queryable* field on a Post is
   * `canonicalUrl`. The two are the same value under different names,
   * which is why the input and the query do not line up field-for-field.
   */
  canonicalUrl?: string | null;
};

export type Post = {
  slug: string;
  title: string;
  canonical: string;
};

export type GraphQLError = {
  /** The machine-readable code, e.g. FORBIDDEN, UNAUTHENTICATED. */
  code: string;
  /** The human-readable message from the API. */
  message: string;
};

/**
 * Parse the flat `key: value` frontmatter block of a cross-post file.
 * Returns the parsed keys and the Markdown body.
 */
export function parseFrontmatter(raw: string): {
  data: Record<string, string>;
  body: string;
};

/**
 * Normalise a comma-separated tag list into Hashnode's tag input shape.
 * The slug is alphanumeric and lowercased; the original name is kept as
 * the display name. At most 15 tags, which is Hashnode's cap.
 */
export function normaliseTags(
  rawTags: string | undefined | null,
): HashnodeTag[];

/**
 * Find the existing Hashnode post that corresponds to a cross-post, if
 * any. Match order: exact title, then canonical URL.
 */
export function findExistingPost(
  posts: HashnodePost[],
  post: Post,
): HashnodePost | null;

/**
 * The error code and message from a failed GraphQL response, or null
 * when the response carried no errors.
 */
export function graphQLError(response: {
  body?: { errors?: unknown[]; data?: unknown } | null;
} | null): GraphQLError | null;

/**
 * Whether an error is Hashnode's Pro-plan gate.
 *
 * Every write mutation is Pro-gated, and the failure is permanent until
 * the publication upgrades — so the caller must be told to upgrade rather
 * than retry.
 */
export function isProPlanError(error: GraphQLError | null): boolean;
