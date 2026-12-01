import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { POSTS, getPost, nextPost } from '@/src/data/posts';
import {
  ArticleBody,
  ArticleTakeaways,
  slugifyHeading,
} from '@/components/site/ArticleBody';
import { ReadingProgress } from '@/components/site/ReadingProgress';
import { ShareButtons } from '@/components/site/ShareButtons';
import { PostToc } from '@/components/site/PostToc';
import { SITE_URL } from '@/src/lib/site';

type Params = { slug: string };

/**
 * Pre-render every article at build time. The set is static — the
 * posts are a typed constant, not a database query — so the whole
 * blog is static HTML with no runtime cost.
 */
export function generateStaticParams(): Params[] {
  return POSTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) {
    return { title: 'Article not found' };
  }
  const canonical = `${SITE_URL}/blog/${post.slug}`;
  return {
    title: post.title,
    description: post.excerpt,
    alternates: { canonical },
    openGraph: {
      type: 'article',
      title: post.title,
      description: post.excerpt,
      url: canonical,
      publishedTime: post.date,
      authors: [SITE_URL],
    },
    twitter: {
      card: 'summary_large_image',
      title: post.title,
      description: post.excerpt,
    },
  };
}

/**
 * A single engineering note.
 *
 *   - Sticky header with category, date, reading time and a reading
 *     progress bar
 *   - Two-column body: the article + a sticky table of contents
 *   - Share buttons (LinkedIn, Copy Link)
 *   - Key Takeaways and a "Next article" link
 *
 * `notFound()` (404) when the slug doesn't resolve.
 */
export default async function BlogPostPage({
  params,
}: {
  params: Promise<Params>;
}) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();

  const upNext = nextPost(post.slug);
  const canonical = `${SITE_URL}/blog/${post.slug}`;

  // The table of contents lists the article's own sections. The ids
  // come from the same slugify function the headings use.
  const tocItems = post.sections.map((s) => ({
    id: slugifyHeading(s.heading),
    text: s.heading,
  }));

  // Article JSON-LD. Only the fields we actually have are emitted —
  // an Article node with a fabricated date or author is worse than
  // no node at all.
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description: post.excerpt,
    datePublished: post.date,
    dateModified: post.date,
    mainEntityOfPage: canonical,
    articleSection: post.categoryLabel,
    wordCount: estimateWordCount(post),
    keywords: post.categoryLabel,
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'Blog', item: `${SITE_URL}/blog` },
      {
        '@type': 'ListItem',
        position: 3,
        name: post.title,
        item: canonical,
      },
    ],
  };

  return (
    <article
      className="flex flex-col gap-10 pt-12 pb-20 sm:pt-16"
      data-testid="blog-post"
    >
      {/* ─── Sticky header ─── */}
      <header className="flex flex-col gap-4 reveal">
        <div className="flex items-center gap-3 font-mono text-xs uppercase tracking-widest text-muted">
          <Link href="/blog" className="hover:text-accent">
            <span aria-hidden="true">← </span>ls ..
          </Link>
          <span aria-hidden="true">/</span>
          <span>engineering notes</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="mono-pill w-fit">{post.categoryLabel}</span>
          <span className="font-mono text-[0.66rem] text-[var(--color-muted)]">
            <time dateTime={post.date}>{post.dateLabel}</time> · {post.readTime} min
            read
          </span>
        </div>

        <h1 className="heading-display heading-gradient max-w-4xl text-4xl sm:text-5xl">
          {post.title}
        </h1>

        <p className="max-w-3xl text-lg leading-relaxed text-[var(--color-fg-2)] text-pretty">
          {post.excerpt}
        </p>

        <ShareButtons url={canonical} title={post.title} />
      </header>

      {/* ─── Reading progress ─── */}
      <ReadingProgress targetId="article-body" />

      {/* ─── Two-column body ─── */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1fr_14rem]">
        <section
          id="article-body"
          className="mx-auto w-full max-w-3xl scroll-mt-28"
        >
          <ArticleBody post={post} />
          <ArticleTakeaways post={post} />

          {/* Next article */}
          <Link
            href={`/blog/${upNext.slug}`}
            className="mt-8 flex items-center justify-between gap-4 rounded-xl border border-[var(--color-border)] px-5 py-4 transition-colors hover:border-[var(--color-accent)]"
          >
            <span className="flex min-w-0 flex-col gap-1">
              <span className="font-mono text-[0.6rem] uppercase tracking-[0.14em] text-[var(--color-muted)]">
                Next article
              </span>
              <span className="truncate text-[0.95rem] font-semibold text-[var(--color-fg)]">
                {upNext.title}
              </span>
            </span>
            <span aria-hidden="true" className="shrink-0 text-[var(--color-accent)]">
              →
            </span>
          </Link>
        </section>

        <PostToc items={tocItems} />
      </div>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
    </article>
  );
}

/**
 * Rough word count for the Article JSON-LD. It counts the prose the
 * reader actually sees — paragraphs and bullet points — and excludes
 * the code blocks, whose content is not prose.
 */
function estimateWordCount(post: {
  excerpt: string;
  sections: readonly {
    paragraphs: readonly string[];
    bullets?: readonly string[];
  }[];
}): number {
  const chunks: string[] = [post.excerpt];
  for (const section of post.sections) {
    chunks.push(...section.paragraphs);
    if (section.bullets) chunks.push(...section.bullets);
  }
  return chunks.join(' ').split(/\s+/).filter(Boolean).length;
}
