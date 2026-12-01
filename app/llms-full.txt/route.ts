import { buildLlmsFullTxt } from '@/lib/seo/llms-txt';

/**
 * `/llms-full.txt` — the complete dossier.
 *
 * The long-form counterpart to `/llms.txt`. Where the index is a map,
 * this is the territory: every credential, every role, every case
 * study outcome, every testimonial, every engagement model, in plain
 * text a model can lift facts from directly.
 *
 * Served with the same content type and cache policy as the index —
 * both are read by the same crawlers, and the caching rules are
 * identical.
 */
export const dynamic = 'force-static';

export function GET(): Response {
  return new Response(buildLlmsFullTxt(), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=86400, s-maxage=86400',
    },
  });
}
