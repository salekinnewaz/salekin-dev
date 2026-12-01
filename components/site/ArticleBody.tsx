import type { Post } from '@/src/data/posts';
import { CodeBlock } from './CodeBlock';

/**
 * ArticleBody — the shared renderer for an engineering note's content.
 *
 * Both the `/blog/[slug]` route and the in-page reader modal render
 * the same sections through this component, so the two views can never
 * drift apart. The modal passes `compact` to keep its code blocks
 * tighter; the route uses the default.
 *
 * The section headings carry stable anchor ids derived from the
 * heading text, which is what the table of contents on the blog route
 * links to.
 */
export function ArticleBody({
  post,
  compact = false,
}: {
  post: Post;
  compact?: boolean;
}) {
  return (
    <div className="flex flex-col">
      {post.sections.map((section, i) => (
        <section
          key={section.heading}
          id={slugifyHeading(section.heading)}
          className={`section-anchor ${i === 0 ? '' : 'mt-8'} ${
            compact ? '' : 'scroll-mt-28'
          }`}
        >
          <h2
            className={`font-mono uppercase tracking-[0.14em] text-[var(--color-accent)] ${
              compact ? 'text-[0.72rem]' : 'text-[0.78rem]'
            }`}
          >
            {section.heading}
          </h2>

          {section.paragraphs.map((p, j) => (
            <p
              key={`${section.heading}-p-${j}`}
              className={`mt-2 leading-relaxed text-[var(--color-fg-2)] ${
                compact ? 'text-[0.9rem]' : 'text-[0.95rem]'
              }`}
            >
              {p}
            </p>
          ))}

          {section.bullets ? (
            <ul className="mt-3 flex flex-col gap-1.5">
              {section.bullets.map((item) => (
                <li
                  key={item}
                  className={`flex items-start gap-2 leading-relaxed text-[var(--color-fg-2)] ${
                    compact ? 'text-[0.88rem]' : 'text-[0.9rem]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[var(--color-accent)]"
                  />
                  {item}
                </li>
              ))}
            </ul>
          ) : null}

          {section.code ? (
            <div className="mt-4">
              <CodeBlock
                code={section.code.code}
                language={section.code.language}
                filename={section.code.filename}
              />
            </div>
          ) : null}
        </section>
      ))}
    </div>
  );
}

/**
 * The "Key Takeaways" callout at the end of an article.
 */
export function ArticleTakeaways({ post }: { post: Post }) {
  return (
    <div className="mt-8 rounded-xl border border-[var(--color-accent)]/35 bg-[var(--color-accent-soft)] p-5">
      <h2 className="font-mono text-[0.72rem] uppercase tracking-[0.14em] text-[var(--color-accent)]">
        Key Takeaways
      </h2>
      <ul className="mt-3 flex flex-col gap-2">
        {post.takeaways.map((t) => (
          <li
            key={t}
            className="flex items-start gap-2 text-[0.88rem] leading-relaxed text-[var(--color-fg-2)]"
          >
            <span
              aria-hidden="true"
              className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[var(--color-accent)]/15 text-[0.58rem] text-[var(--color-accent)]"
            >
              ✓
            </span>
            {t}
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Slugify a heading to a stable DOM id.
 *
 * The same rule is used by the table of contents and by the heading
 * elements themselves, so the two can never disagree about an anchor.
 */
export function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}
