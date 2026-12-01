/**
 * Title & description length discipline.
 *
 * Search engines display a title in a SERP as roughly 60 characters
 * and a description as roughly 135–158. Anything past that is
 * truncated mid-word, which reads as broken and wastes the two most
 * valuable on-page slots there are.
 *
 * These constants are the single source of truth for those windows,
 * and `seoTitle` / `seoDescription` are the only sanctioned way to
 * build a title or description. A route that hand-writes one can
 * silently drift out of range, so the helper clamps instead — but the
 * clamp is a safety net, not the mechanism: the copy itself is
 * written to fit.
 *
 * Why clamp rather than throw: a build-time failure on a content
 * change is a bad trade for a site whose content is admin-editable.
 * The clamp keeps the page published and the slot usable, and the
 * tests in `metadata.test.ts` catch anything that actually needed a
 * human to shorten it.
 */

/** The longest a `<title>` may be before it is truncated in the SERP. */
export const MAX_TITLE_LENGTH = 60;

/**
 * The shortest a `<title>` should be.
 *
 * A title under ~45 characters is usually wasting the slot — there is
 * room for another keyword. This is a floor for quality, not a
 * truncation threshold, so the clamp does not pad it (padding a
 * title with filler is worse than a short title).
 */
export const MIN_TITLE_LENGTH = 45;

/** The shortest a meta description should be to avoid truncation. */
export const MIN_DESCRIPTION_LENGTH = 135;

/** The longest a meta description may be before it is cut mid-word. */
export const MAX_DESCRIPTION_LENGTH = 158;

/**
 * The length a string will have once HTML-escaped.
 *
 * `&` becomes `&amp;` (5 characters) and `<` / `>` become 4 each, so
 * a title containing an ampersand is several characters "longer" in
 * the rendered HTML than in the string we measured.
 *
 * This matters because the SERP limits are enforced by the search
 * engine on the *rendered* text — and because Next.js escapes the
 * title on render. Measuring the raw string would let a title like
 * "QA Engineering Notes & Playwright Guides · Md Salekin Newaz" pass
 * a 58-character check and then render at 63 characters, over the
 * limit, cut mid-word in the search results.
 *
 * The safe rule is to keep the *escaped* form inside the window, so
 * the raw and the rendered lengths never disagree.
 */
export function escapedLength(text: string): number {
  return [...text].reduce(
    (n, ch) => n + (ch === '&' ? 5 : ch === '<' || ch === '>' ? 4 : 1),
    0,
  );
}

/**
 * The separator between a page's own title and the site name.
 *
 * `·` (U+00B7) with single spaces either side. It reads as a
 * delimiter in a SERP without spending three characters on a pipe.
 */
const TITLE_SEPARATOR = ' · ';

/**
 * The site's name, appended to every page title.
 *
 * This is what makes the title a brand query match — the site name
 * appears on every page, so every page ranks for the name query.
 */
export const SITE_NAME = 'Md Salekin Newaz';

/**
 * Build a `<title>` and guarantee it fits the window.
 *
 * The site name is appended unless the title already carries it —
 * appending it twice would be pure noise, and some pages (the home
 * page) already contain the full brand string.
 *
 * When the combined title is still over the limit, the *page* half is
 * trimmed at a word boundary and the site name is kept. The site name
 * is the more valuable half: it is what a recruiter is searching for,
 * and it is the part that must survive on every page.
 */
export function seoTitle(title: string): string {
  const page = title.trim();

  if (!page) {
    return SITE_NAME;
  }

  // The page half already carries the site name — the home page's
  // default title, or a page whose own title is built around the
  // name. Appending the name again would be pure noise, so this is the
  // whole title. It still has to fit the window.
  if (page.includes(SITE_NAME)) {
    return fit(page);
  }

  const combined = `${page}${TITLE_SEPARATOR}${SITE_NAME}`;
  if (escapedLength(combined) <= MAX_TITLE_LENGTH) {
    return combined;
  }

  // Trim the page half until the whole thing fits. The separator and
  // the site name are the fixed cost. The budget is measured on the
  // ESCAPED form, so an ampersand in the page half costs its full 5
  // characters against the limit.
  const budget =
    MAX_TITLE_LENGTH -
    escapedLength(SITE_NAME) -
    escapedLength(TITLE_SEPARATOR);
  return `${trimAtWordBoundary(page, budget)}${TITLE_SEPARATOR}${SITE_NAME}`;
}

/**
 * Build the `title` field for a route's metadata.
 *
 * Returned as an *absolute* title so Next.js does not apply the
 * layout's `title.template` on top of it.
 *
 * This matters: `seoTitle()` already appends the site name, and the
 * layout's template appends it again. Before this helper existed the
 * rendered titles came out as
 * `Playwright Fixtures That Scale Past the · Md Salekin Newaz · Md Salekin Newaz`
 * — the name twice, and over the 60-character limit because the
 * template's suffix was added *after* the clamp.
 *
 * `absolute` bypasses the template entirely, so the string this
 * function returns is exactly the string that reaches the `<title>`.
 */
export function seoMetadataTitle(title: string): {
  absolute: string;
} {
  return { absolute: seoTitle(title) };
}

/**
 * Build a meta description and guarantee it fits the window.
 *
 * A description that is too long is cut at a sentence boundary when
 * one exists in range, and at a word boundary otherwise — so the
 * snippet never ends mid-word.
 *
 * A description that is too short cannot be padded without
 * inventing copy, so it is returned as-is. The tests assert that no
 * shipped description is short.
 */
export function seoDescription(description: string): string {
  const text = description.trim();

  if (!text) {
    return '';
  }

  if (escapedLength(text) <= MAX_DESCRIPTION_LENGTH) {
    return text;
  }

  // Find a sentence boundary in range. The index is into the raw
  // string, so the candidate's escaped length is checked separately.
  const window = text.slice(0, MAX_DESCRIPTION_LENGTH + 1);
  const sentenceEnd = Math.max(
    window.lastIndexOf('. '),
    window.lastIndexOf('! '),
    window.lastIndexOf('? '),
  );

  if (sentenceEnd >= 0) {
    const candidate = text.slice(0, sentenceEnd + 1).trim();
    if (
      escapedLength(candidate) >= MIN_DESCRIPTION_LENGTH &&
      escapedLength(candidate) <= MAX_DESCRIPTION_LENGTH
    ) {
      return candidate;
    }
  }

  return trimAtWordBoundary(text, MAX_DESCRIPTION_LENGTH);
}

/**
 * Cut a string at a word boundary without leaving a dangling
 * separator behind.
 *
 * The limit is measured on the ESCAPED form, so the result is
 * guaranteed to fit the window once it reaches the HTML — an
 * ampersand costs 4 extra characters there.
 */
function trimAtWordBoundary(text: string, limit: number): string {
  let cut = text;
  // Step back one character at a time until the escaped form fits and
  // the cut lands on a word boundary.
  while (escapedLength(cut) > limit && cut.length > 0) {
    cut = cut.slice(0, -1);
  }
  const lastSpace = cut.lastIndexOf(' ');
  // Only honour the word boundary if it keeps most of the text — a
  // cut at 20% of the budget is worse than a mid-word cut.
  if (lastSpace > limit * 0.5) {
    cut = cut.slice(0, lastSpace);
  }
  return cut.replace(/[\s,;:.…—–-]+$/u, '');
}

/**
 * Clamp an already-assembled title into the window.
 *
 * Used for the "already contains the site name" path, where the only
 * thing that can be trimmed is the site name itself.
 */
function fit(title: string): string {
  if (escapedLength(title) <= MAX_TITLE_LENGTH) {
    return title;
  }
  return trimAtWordBoundary(title, MAX_TITLE_LENGTH);
}
