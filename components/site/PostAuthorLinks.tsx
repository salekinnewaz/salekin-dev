import type { Post } from '@/src/data/posts';

/**
 * The article's author block: who wrote it, and where else it is
 * published.
 *
 * The external links matter for more than convenience. Every post that
 * is cross-posted to dev.to carries a canonical URL pointing back here,
 * and this block carries the matching link out to the syndicated copy.
 * A canonical with no reciprocal link is a one-way claim on the
 * content; the two together are what make the off-site copy an
 * attributable citation rather than an anonymous mirror.
 *
 * Renders nothing when a post has no external links, so a post that
 * was never syndicated does not get an empty heading.
 */
export function PostAuthorLinks({
  post,
}: {
  post: Pick<Post, 'author' | 'authorLinks'>;
}) {
  const links = post.authorLinks ?? [];
  if (links.length === 0) return null;

  return (
    <aside
      className="mt-10 flex flex-col gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-2)] px-5 py-4"
      aria-label="About the author"
    >
      <span className="font-mono text-[0.6rem] uppercase tracking-[0.14em] text-[var(--color-muted)]">
        {post.author ?? 'Md Salekin Newaz'}
      </span>
      <ul className="flex flex-wrap items-center gap-2">
        {links.map((link) => (
          <li key={link.href}>
            <a
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-border)] bg-[var(--color-card)] px-3 py-1.5 text-[0.72rem] font-medium text-[var(--color-fg-2)] transition-colors hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
            >
              {link.label}
              <span aria-hidden="true">↗</span>
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          </li>
        ))}
      </ul>
    </aside>
  );
}
