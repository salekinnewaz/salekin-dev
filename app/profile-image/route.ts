import { NextResponse } from 'next/server';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { getProfileImageDataUri } from '@/lib/queries/site';
import { DEFAULT_PROFILE_IMAGE } from '@/lib/constants';
import { hashBytes } from '@/lib/utils/hash';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /profile-image
 *
 * Serves the admin-managed portrait. The bytes live in the `Setting`
 * table as a base64 data URI (see lib/queries/site.ts), so this route
 * is the single public read path for the active portrait.
 *
 * Why a route instead of reading the data URI directly in the Hero:
 *   1. The Hero needs a normal `<img src>` so the browser gets a real
 *      HTTP cache entry — a 3 MB data URI inlined into the HTML would
 *      bloat every page payload and defeat caching entirely.
 *   2. Cache invalidation is a single URL change (`?v=<hash>`) rather
 *      than a full HTML revalidation for every visitor.
 *
 * Cache headers:
 *   - `ETag` is derived from the stored bytes, so a redeploy or a
 *     restore-to-default both produce a fresh validator.
 *   - `Cache-Control: public, max-age=31536000, immutable` is safe
 *     because the URL is versioned: `?v=<hash>` is derived from the
 *     portrait row's `updatedAt`, so each version is a distinct,
 *     never-changing URL. A replaced portrait gets a new hash and
 *     therefore a new cache entry, and the old one is simply left to
 *     expire.
 *
 * When no portrait is stored, the shipped default is served *as the
 * response body* rather than as a redirect. A redirect would have to
 * be excluded from the immutable policy to stay correct, which would
 * mean re-fetching the default on every page view — exactly the
 * problem this header is here to solve.
 */

/** The shipped default portrait, read from disk on the default path. */
const DEFAULT_IMAGE_PATH = path.join(
  process.cwd(),
  'public',
  DEFAULT_PROFILE_IMAGE.replace(/^\//, ''),
);

/**
 * The immutable cache policy for a versioned portrait URL.
 *
 * One year, `immutable` — the `?v=` token guarantees the bytes behind
 * a given URL never change.
 */
const IMMUTABLE_CACHE = 'public, max-age=31536000, immutable';

export async function GET() {
  const dataUri = await getProfileImageDataUri();

  // No managed portrait stored — serve the shipped default so the
  // <img> never 404s and the hero always shows something.
  if (!dataUri) {
    return serveDefault();
  }

  const parsed = parseDataUri(dataUri);
  if (!parsed) {
    // Stored row is corrupt in a way the settings layer didn't catch.
    // Serve the default rather than a broken image.
    return serveDefault();
  }

  const { bytes, mime } = parsed;
  const etag = `"${hashBytes(bytes)}"`;

  return new NextResponse(new Uint8Array(bytes), {
    status: 200,
    headers: {
      'Content-Type': mime,
      'Content-Length': String(bytes.byteLength),
      'Cache-Control': IMMUTABLE_CACHE,
      ETag: etag,
    },
  });
}

/**
 * Serve the shipped default portrait.
 *
 * Read from disk once per request and cached by the browser for a
 * year — the file only changes on redeploy, at which point the URL
 * changes with it.
 */
async function serveDefault(): Promise<NextResponse> {
  try {
    const bytes = await readFile(DEFAULT_IMAGE_PATH);
    return new NextResponse(new Uint8Array(bytes), {
      status: 200,
      headers: {
        'Content-Type': 'image/png',
        'Content-Length': String(bytes.byteLength),
        'Cache-Control': IMMUTABLE_CACHE,
        ETag: `"${hashBytes(bytes)}"`,
      },
    });
  } catch {
    // The default file is missing from the deployment. There is
    // nothing sensible to serve, but the route must not throw —
    // a 404 on the portrait is survivable; a 500 on the page is not.
    return new NextResponse(null, { status: 404 });
  }
}

function parseDataUri(dataUri: string): { bytes: Buffer; mime: string } | null {
  const match = /^data:([a-z0-9.+-]+\/[a-z0-9.+-]+);base64,(.*)$/i.exec(dataUri);
  if (!match) return null;
  const mime = match[1]?.toLowerCase() ?? '';
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(mime)) return null;
  const payload = match[2] ?? '';
  let bytes: Buffer;
  try {
    bytes = Buffer.from(payload, 'base64');
  } catch {
    return null;
  }
  if (bytes.byteLength === 0) return null;
  return { bytes, mime };
}
