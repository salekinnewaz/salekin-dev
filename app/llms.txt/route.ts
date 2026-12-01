import { buildLlmsTxt } from '@/lib/seo/llms-txt';

/**
 * `/llms.txt` — the llmstxt.org index.
 *
 * Served as a route rather than a static file in `public/` for two
 * reasons: the content is generated from the live data modules (so it
 * cannot drift from the site), and a route lets us set the content
 * type and cache headers explicitly.
 *
 * `text/plain; charset=utf-8` matters — an AI crawler that receives
 * `application/octet-stream` may skip the body. The content is
 * Markdown, which is a subset of plain text.
 *
 * The cache header is a day at the edge: the dossier changes when a
 * case study or an article changes, which is not a per-request event.
 */
export const dynamic = 'force-static';

export function GET(): Response {
  return new Response(buildLlmsTxt(), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=86400, s-maxage=86400',
    },
  });
}
