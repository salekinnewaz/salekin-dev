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
 * Measuring the *escaped* form is deliberately conservative. A search
 * engine counts the characters it actually displays, where `&amp;`
 * renders as a single `&` — so the true displayed length is at most
 * the escaped length, never more. Bounding the escaped form
 * therefore bounds the displayed form too, with room to spare.
 *
 * The cost of that conservatism is that a title containing an
 * ampersand is given 4 fewer characters of budget than it needs: "QA
 * Automation Case Studies & Test Automation | Salekin" measures 54
 * displayed characters but 58 escaped. That is the right way round —
 * a title that is shorter than it could be still fits, while a title
 * that is measured optimistically can still overrun.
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
 * The short brand suffix, for pages whose own title is long.
 *
 * `| Salekin` costs 9 characters against the full name's 22, which
 * is the difference between a title that fits whole and one that has
 * to be cut mid-phrase. A blog article title like "GitHub Copilot +
 * Azure Boards MCP: Where AI Actually Helps in QA" is 64 characters
 * on its own — appending the full name would leave a 30-character
 * budget and amputate the article's actual subject.
 *
 * The brand is still there, so the title still matches a brand query;
 * it just matches on the first name rather than the full one.
 */
export const SHORT_BRAND_SUFFIX = ' | Salekin';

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
 * Build a title for a page whose own headline is long — an article or
 * a case study.
 *
 * These pages use the short `| Salekin` brand suffix so that as much
 * of the headline as possible survives into the SERP. Where
 * `seoTitle()` clamps, this one **refuses**.
 *
 * The difference is deliberate. `seoTitle()` is the safety net for
 * copy that might be admin-editable, so it degrades to a shorter but
 * still valid title. This function is used for titles that are
 * hand-written in source, where an over-long string is a bug in the
 * copy rather than a runtime data condition — and where silently
 * chopping the headline off at a word boundary produces a title that
 * reads as broken ("GitHub Copilot + Azure Boards MCP: Where · Md
 * Salekin Newaz").
 *
 * So when the assembled title does not fit, this throws at build
 * time with the offending string. The build fails loudly on the
 * commit that introduced the problem instead of shipping a truncated
 * title and discovering it in a Search Console report weeks later.
 *
 * @param headline The page's own title, written to fit.
 * @param suffix  The brand suffix. Defaults to `| Salekin`.
 */
export function longFormTitle(
  headline: string,
  suffix: string = SHORT_BRAND_SUFFIX,
): { absolute: string } {
  const page = headline.trim();
  const assembled = `${page}${suffix}`;

  if (escapedLength(assembled) > MAX_TITLE_LENGTH) {
    throw new Error(
      `SEO title does not fit the ${MAX_TITLE_LENGTH}-character window: ` +
        `"${assembled}" is ${escapedLength(assembled)} characters. ` +
        'Shorten the headline — the title is never truncated, so a title ' +
        'that is too long is a build error, not a runtime fallback.',
    );
  }

  if (escapedLength(assembled) < MIN_TITLE_LENGTH) {
    throw new Error(
      `SEO title is under the ${MIN_TITLE_LENGTH}-character floor: ` +
        `"${assembled}" is ${escapedLength(assembled)} characters. ` +
        'Lengthen the headline — a short title wastes the slot.',
    );
  }

  return { absolute: assembled };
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
 * Build a meta description that is guaranteed to be a complete
 * thought.
 *
 * Where `seoDescription()` clamps — because admin-editable copy can
 * arrive at any length — this one **refuses**. The descriptions it
 * handles are hand-written in source, so a string that is too long
 * or too short is a bug in the copy, and a build-time error is a far
 * better outcome than a snippet that ends on "…and CI/CD integration
 * for real clients across Norway, Canada and the USA" (no period,
 * dangling preposition, and the interesting half of the sentence
 * gone).
 *
 * The checks are:
 *
 *   - the escaped length is within the 135–158 window;
 *   - the text ends on a sentence terminator, so the snippet reads
 *     as a finished sentence rather than a clause.
 *
 * @param text The description, written to fit.
 */
export function strictDescription(text: string): string {
  const description = text.trim();

  if (!description) {
    throw new Error('SEO description must not be empty.');
  }

  const length = escapedLength(description);

  if (length < MIN_DESCRIPTION_LENGTH) {
    throw new Error(
      `SEO description is under the ${MIN_DESCRIPTION_LENGTH}-character floor: ` +
        `"${description}" is ${length} characters. Lengthen it — a short ` +
        'description wastes the snippet.',
    );
  }

  if (length > MAX_DESCRIPTION_LENGTH) {
    throw new Error(
      `SEO description does not fit the ${MAX_DESCRIPTION_LENGTH}-character ` +
        `window: "${description}" is ${length} characters. Shorten it — the ` +
        'description is never truncated, so a description that is too long is ' +
        'a build error, not a runtime fallback.',
    );
  }

  if (!/[.!?]$/.test(description)) {
    throw new Error(
      `SEO description must end on a full sentence: "${description}" ends on ` +
        `"${description.slice(-1)}". End it with a period so the snippet reads ` +
        'as a complete thought.',
    );
  }

  return description;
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
