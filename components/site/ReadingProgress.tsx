'use client';

import { useEffect, useState } from 'react';

/**
 * ReadingProgress — the thin bar under the article header.
 *
 * It measures how far through the *document* the reader is, from the
 * top of the article to the bottom of it, rather than the height of
 * the page. A reader who scrolls to the bottom of a long article sees
 * 100%, even though the page continues with a footer below.
 */
export function ReadingProgress({ targetId }: { targetId: string }) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const target = document.getElementById(targetId);
    if (!target) return;

    function onScroll() {
      const el = target;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const viewport = window.innerHeight;
      // The article starts when its top reaches the bottom of the
      // viewport, and ends when its bottom reaches the top.
      const total = rect.height + viewport;
      const scrolled = Math.min(
        Math.max(viewport - rect.top, 0),
        Math.max(total, 1),
      );
      setProgress(Math.min(1, Math.max(0, scrolled / total)));
    }

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [targetId]);

  return (
    <div
      role="progressbar"
      aria-label="Article read progress"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(progress * 100)}
      className="h-1 w-full overflow-hidden rounded-full bg-[var(--color-border)]"
    >
      <div
        className="h-full rounded-full bg-gradient-to-r from-[var(--color-accent)] to-[var(--color-accent-2)] transition-[width] duration-150"
        style={{ width: `${progress * 100}%` }}
      />
    </div>
  );
}
