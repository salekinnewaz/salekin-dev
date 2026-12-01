import { ProjectTocClient } from './ProjectTocClient';

type TocItem = { id: string; text: string };

/**
 * Sticky table of contents for an article.
 *
 * Mirrors `ProjectToc` but takes its items directly rather than
 * parsing them out of a markdown body — the article's sections are
 * structured data, so there is nothing to parse.
 *
 * The scroll-spy itself is shared with the project TOC: one
 * implementation, so the active-heading behaviour cannot drift
 * between the two.
 */
export function PostToc({ items }: { items: TocItem[] }) {
  if (items.length < 2) return null;

  return (
    <aside
      aria-label="Table of contents"
      className="sticky top-28 hidden self-start lg:block"
    >
      <div className="flex flex-col gap-3">
        <span className="font-mono text-[10px] uppercase tracking-widest text-muted">
          <span className="text-accent-2">$</span> toc
        </span>
        <ProjectTocClient items={items} />
      </div>
    </aside>
  );
}
