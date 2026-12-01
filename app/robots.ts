import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/src/lib/site';

/**
 * The AI and search crawlers this site wants.
 *
 * Writing them out explicitly is not strictly required — `User-Agent: *`
 * with `Allow: /` already permits them — but it is deliberate. Two
 * reasons:
 *
 *   1. It is the signal that survives a future edit. The moment
 *      somebody adds a blanket `Disallow` for a "bot" (a very common
 *      and very damaging mistake), the specific allow rules below
 *      still hold for these agents.
 *
 *   2. `Google-Extended` and `Applebot-Extended` control whether a
 *      crawler may use the site's content for *generative* AI
 *      answers, and they are opt-in per site. Leaving them unlisted
 *      means an explicit "no" to being cited in AI Overviews — which
 *      is precisely the opposite of what a site built for recruiter
 *      discovery wants.
 *
 * `GPTBot`, `OAI-SearchBot` and `ChatGPT-User` are three different
 * agents with three different jobs, and they are listed separately
 * because they are separately gated in OpenAI's crawler controls.
 */
const AI_AND_SEARCH_CRAWLERS = [
  // Search engines.
  'Googlebot',
  'Bingbot',
  // OpenAI — training crawl, search index, and user-initiated fetch.
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  // Anthropic.
  'ClaudeBot',
  'Claude-SearchBot',
  // Perplexity.
  'PerplexityBot',
  // Generative-AI training/grounding opt-ins.
  'Google-Extended',
  'Applebot-Extended',
] as const;

/**
 * The paths that must never be crawled.
 *
 * `/admin` is the only one. It is gated by a password, but a crawler
 * that reaches it spends crawl budget on a login page and, worse,
 * indexes a URL that should not exist in the index at all.
 *
 * The API-ish and internal routes are deliberately NOT listed — they
 * return no indexable content, and listing them adds noise without
 * adding protection.
 */
const DISALLOWED_PATHS = ['/admin'];

export default function robots(): MetadataRoute.Robots {
  const base = SITE_URL;

  return {
    rules: [
      // The explicit per-agent allows. Each crawler gets the whole
      // public site; only /admin is excluded.
      ...AI_AND_SEARCH_CRAWLERS.map((userAgent) => ({
        userAgent,
        allow: '/',
        disallow: DISALLOWED_PATHS,
      })),
      // The catch-all, for everything else. Same rule — the site's
      // public content is meant to be found.
      {
        userAgent: '*',
        allow: '/',
        disallow: DISALLOWED_PATHS,
      },
    ],
    sitemap: `${base}/sitemap.xml`,
    // Namespaced host directives are a no-op for most crawlers and
    // are not part of the MetadataRoute type, so they are omitted.
  };
}
