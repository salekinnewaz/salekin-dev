'use client';

import { useState } from 'react';
import { SITE_URL } from '@/src/lib/site';
import { CopyButton } from './CopyButton';

/**
 * ShareButtons — LinkedIn share + Copy Link for an article.
 *
 * The LinkedIn button opens the share dialog in a new tab with the
 * article's canonical URL. The Copy Link button puts the same URL on
 * the clipboard, using the shared `CopyButton` so the success and
 * failure states behave like everywhere else on the site.
 */
export function ShareButtons({
  url,
  title,
}: {
  /** The canonical URL of the article. */
  url: string;
  /** The article title, used as the LinkedIn post text. */
  title: string;
}) {
  const [copied, setCopied] = useState(false);

  const linkedInUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(
    url,
  )}`;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <a
        href={linkedInUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-border)] px-3 py-1.5 text-[0.78rem] font-medium text-[var(--color-fg-2)] transition-colors hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
      >
        <span className="sr-only">Share {title} on LinkedIn</span>
        <span aria-hidden="true">in</span>
        Share on LinkedIn
        <span aria-hidden="true">↗</span>
      </a>

      <CopyButton
        value={url}
        variant="compact"
        toastMessage="Link copied to clipboard"
        ariaLabel="Copy article link to clipboard"
        className={copied ? '' : undefined}
      >
        Copy Link
      </CopyButton>
    </div>
  );
}

/**
 * The canonical URL for an article. Exported so the server component
 * and the client component can never disagree about it.
 */
export function articleUrl(slug: string): string {
  return `${SITE_URL}/blog/${slug}`;
}
