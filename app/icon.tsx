import { ImageResponse } from 'next/og';

/**
 * The app icon, generated at request time.
 *
 * Next's file convention (`app/icon.png`) serves one fixed size. The
 * PWA manifest needs real 192×192 and 512×512 PNGs, and a 64×64
 * favicon upscaled to 512 is visibly soft — so the icon is drawn here
 * instead, at whatever size the caller asks for.
 *
 * The `?s=` query parameter is Next's convention for icon routes: the
 * browser and the manifest both request `/icon.png?s=192` and Next
 * serves this route's output at that size.
 *
 * The artwork mirrors `public/images/logo.png` — a rounded square with
 * the cyan→purple gradient and the "SN" monogram — so the installed
 * app, the favicon and the header logo are the same mark.
 */

export const runtime = 'nodejs';

/** The two sizes the manifest advertises. */
const SIZES = [192, 512] as const;

export function generateImageMetadata() {
  return SIZES.map((size) => ({
    // The id becomes a URL segment — `/icon/192`. A leading slash here
    // would produce a double-slashed path that does not route.
    id: String(size),
    size: { width: size, height: size },
    type: 'image/png',
  }));
}

export default async function Icon({ id }: { id?: string }) {
  // The route is requested as `/icon.png?s=<size>`; the metadata ids
  // above address the same sizes as `/icon/<size>`.
  const size = parseSize(id) ?? 512;

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(135deg, #22d3ee 0%, #6366f1 55%, #a855f7 100%)',
          borderRadius: Math.round(size * 0.22),
          color: '#ffffff',
          fontSize: Math.round(size * 0.52),
          fontWeight: 800,
          letterSpacing: '-0.04em',
          fontFamily: 'sans-serif',
        }}
      >
        SN
      </div>
    ),
    { width: size, height: size },
  );
}

/**
 * Resolve the requested size from the route id.
 *
 * Only the two manifest sizes are honoured — an arbitrary pixel size
 * would let anyone use this route as a free image resizer.
 */
function parseSize(id: string | undefined): number | null {
  if (!id) return null;
  const raw = id.replace(/^\//, '');
  const n = Number.parseInt(raw, 10);
  if (!Number.isFinite(n)) return null;
  return (SIZES as readonly number[]).includes(n) ? n : null;
}
