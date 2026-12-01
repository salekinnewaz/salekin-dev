'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { trackCaseStudyOpen } from '@/lib/analytics/events';

/**
 * A project link that reports the click before navigating.
 *
 * `ProjectCard` is a server component — it renders inside server-rendered
 * project lists, and turning it into a client component would pull its
 * whole subtree (the cover SVG, the tech pills) into the client bundle
 * for the sake of one event handler.
 *
 * So the tracking lives here instead: a client component that owns the
 * `<Link>` and reports the case study it points at. Everything inside
 * stays server-rendered and streamed as static HTML.
 */
export function TrackedProjectLink({
  slug,
  href,
  className,
  children,
  source = 'project_card',
}: {
  /** The project slug — the analytics property that identifies which study. */
  slug: string;
  /** The destination. Usually `/projects/${slug}`. */
  href: string;
  className?: string;
  children: ReactNode;
  /** Where the click came from, so the two card surfaces stay distinct. */
  source?: string;
}) {
  return (
    <Link
      href={href}
      onClick={() => trackCaseStudyOpen(slug, source)}
      className={className}
    >
      {children}
    </Link>
  );
}
