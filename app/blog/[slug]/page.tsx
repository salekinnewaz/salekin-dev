import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PUBLISHED_POSTS, getPost, nextPost } from '@/src/data/posts';
import {
  ArticleBody,
  ArticleTakeaways,
  slugifyHeading,
} from '@/components/site/ArticleBody';
import { ReadingProgress } from '@/components/site/ReadingProgress';
import { ShareButtons } from '@/components/site/ShareButtons';
import { PostToc } from '@/components/site/PostToc';
import { PostAuthorLinks } from '@/components/site/PostAuthorLinks';
import { SITE_URL } from '@/src/lib/site';
import { PERSON_REFERENCE, buildBreadcrumbNode } from '@/lib/seo/json-ld';
import { routeAlternates } from '@/lib/seo/alternates';
import {
  longFormTitle,
  strictDescription,
  seoTitle,
  seoDescription,
} from '@/lib/seo/metadata';
import { routeOpenGraph, OG_IMAGE } from '@/lib/seo/open-graph';

type Params = { slug: string };

/**
 * The search-result title and description for each article.
 *
 * These are written per article rather than derived from the post's
 * `title` / `excerpt` fields, because those fields are the *card*
 * copy — the headline that reads well in a grid — and they are written
 * to a different length budget than a SERP snippet.
 *
 * A search title has to carry the article's subject in full AND the
 * brand, inside 60 characters. The article headlines are 51–64
 * characters on their own, so appending the full site name left a
 * 30-character budget and the helper amputated the headline:
 * "GitHub Copilot + Azure Boards MCP: Where · Md Salekin Newaz".
 *
 * The `| Salekin` suffix costs 9 characters instead of 22, and the
 * headline below is written to fit with it. `longFormTitle` refuses
 * rather than truncating, so a future edit that overruns the window
 * fails the build instead of shipping a cut-off title.
 *
 * The descriptions are the same idea for the snippet: a complete
 * sentence that ends on a period, inside 135–158 characters.
 */
export const ARTICLE_SEO: Record<
  string,
  { title: string; description: string }
> = {
  'playwright-fixtures-that-scale': {
    title: 'Playwright Fixtures That Scale Past Suite One',
    description:
      'The fixture pattern that stopped my Playwright suites becoming a pile of beforeEach blocks, and why teardown order matters more than setup.',
  },
  'copilot-and-azure-boards-mcp': {
    title: 'GitHub Copilot + Azure Boards MCP in QA',
    description:
      'A practical look at AI-assisted test case ideation and MCP-driven defect reporting, including the parts that did not work and what I would do differently.',
  },
  'zero-dependency-playwright-summary-reporter': {
    title: 'Building a Zero-Dependency Playwright Reporter',
    description:
      'Why I built a GitHub Actions summary reporter with zero runtime dependencies, the design decisions behind it, and what it renders like in a real CI log.',
  },
  'norway-iot-release-readiness': {
    title: 'Release Readiness for a Maritime IoT Product',
    description:
      'Three production releases, zero rollbacks — what release readiness required on a smart-boat app with automatic Man Over Board alerting.',
  },
  'playwright-summary-reporter': {
    title: 'Building a Playwright Summary Reporter for CI',
    description:
      'An open-source Playwright reporter that turns a failing test run into a readable Markdown summary, rendered directly in the GitHub Actions job summary.',
  },
};

/**
 * Pre-render every article at build time. The set is static — the
 * posts are a typed constant, not a database query — so the whole
 * blog is static HTML with no runtime cost.
 */
export function generateStaticParams(): Params[] {
  return PUBLISHED_POSTS.map((p) => ({ slug: p.slug }));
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

  // The per-article title and description, falling back to the post's
  // own headline and excerpt for an article that has not been given
  // its own entry yet. The fallback is clamped rather than refused,
  // because a new post is a content addition, not a copy bug.
  const seo = ARTICLE_SEO[post.slug];
  const title = seo
    ? longFormTitle(seo.title).absolute
    : seoTitle(post.title);
  const description = seo
    ? strictDescription(seo.description)
    : seoDescription(post.excerpt);

  return {
    title: { absolute: title },
    description,
    alternates: routeAlternates(`/blog/${post.slug}`),
    // Built through the shared helper so the article keeps its social
    // card image — see lib/seo/open-graph.ts.
    ...routeOpenGraph({
      path: `/blog/${post.slug}`,
      title,
      description,
      type: 'article',
      publishedTime: post.date,
      authors: [SITE_URL],
    }),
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
export const revalidate = 3600;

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
  //
  // `author` and `publisher` reference the single `Person` node from the
  // root layout's graph rather than restating the name inline. That
  // keeps the article in the same knowledge graph as the person, the
  // website and the open-source package — so a crawler can connect
  // "who wrote this" to "what else have they published" without
  // re-parsing four disconnected blobs.
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    '@id': `${canonical}#article`,
    headline: post.title,
    description: post.excerpt,
    /*
      `image` is what Google renders as the thumbnail on an Article
      rich result, and it is required for the article to be eligible
      for that treatment at all. Posts do not carry their own cover
      art yet, so the site's social card stands in — it is a real,
      fetchable 1200x630 PNG and the same image the page already
      shares to LinkedIn and X. When a post gains a `coverImage`, it
      takes precedence.
    */
    image: post.coverImage
      ? `${SITE_URL}${post.coverImage}`
      : `${SITE_URL}${OG_IMAGE.url}`,
    datePublished: post.date,
    dateModified: post.date,
    mainEntityOfPage: canonical,
    articleSection: post.categoryLabel,
    wordCount: estimateWordCount(post),
    keywords: post.categoryLabel,
    inLanguage: 'en',
    isPartOf: { '@id': `${SITE_URL}/#website` },
    author: PERSON_REFERENCE,
    publisher: PERSON_REFERENCE,
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    ...buildBreadcrumbNode([
      { name: 'Home', url: SITE_URL },
      { name: 'Blog', url: `${SITE_URL}/blog` },
      { name: post.title, url: canonical },
    ]),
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
          <PostAuthorLinks post={post} />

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
