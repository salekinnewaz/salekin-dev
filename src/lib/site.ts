/**
 * Centralised site URL configuration.
 *
 * Every absolute URL that the app emits — canonical links, OpenGraph and
 * Twitter card URLs, `robots.txt` sitemap pointer, `sitemap.xml` entries
 * and the JSON-LD `@id` / `url` fields — is derived from `SITE_URL` here.
 * Nothing else in the codebase is allowed to hardcode a host.
 *
 * Resolution order:
 *   1. `NEXT_PUBLIC_SITE_URL` — the public, client-visible name. Set this
 *      in `.env.local` and in the Vercel project settings.
 *   2. `SITE_URL` — the server-side name, kept for backwards compatibility
 *      with the existing deployment configuration.
 *   3. `FALLBACK_SITE_URL` — the canonical Vercel deployment.
 *
 * When the `salekin.dev` DNS is live, only the env var changes: no code
 * edit is required, because every consumer reads `SITE_URL`.
 */

/**
 * The canonical deployment URL. Used when neither env var is set, and
 * used by local development so that generated metadata never points at
 * `http://localhost:3000` in a way that leaks into shared artifacts.
 */
export const FALLBACK_SITE_URL = 'https://salekin-dev.vercel.app';

/**
 * Read the configured site URL and normalise it.
 *
 * Trailing slashes are stripped so callers can safely append a leading
 * slash (`${SITE_URL}/about`) without producing a double slash.
 */
function resolveSiteUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.SITE_URL ||
    FALLBACK_SITE_URL;
  return raw.replace(/\/+$/, '');
}

/**
 * The site's absolute origin, without a trailing slash.
 *
 * Example: `https://salekin-dev.vercel.app`
 */
export const SITE_URL = resolveSiteUrl();

/**
 * Build an absolute URL for a site-relative path.
 *
 * `absoluteUrl('/projects')` → `https://salekin-dev.vercel.app/projects`
 */
export function absoluteUrl(path: string = '/'): string {
  const normalised = path.startsWith('/') ? path : `/${path}`;
  return `${SITE_URL}${normalised}`;
}

/**
 * The site's display name, used as the WebSite JSON-LD `name` and in
 * the OpenGraph image header.
 */
export const SITE_NAME = 'salekin.dev';
