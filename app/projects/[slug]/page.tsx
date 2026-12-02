import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  getProjectBySlug,
  listPublishedProjects,
} from '@/lib/queries/projects';
import { ProjectCard } from '@/components/site/ProjectCard';
import { ProjectHero } from '@/components/site/ProjectHero';
import { ProjectMarkdown } from '@/components/site/ProjectMarkdown';
import { ProjectToc } from '@/components/site/ProjectToc';
import { CaseStudyDetail } from '@/components/site/CaseStudyDetail';
import { SITE_URL } from '@/src/lib/site';
import { getCaseStudyDetail } from '@/src/data/case-studies';
import { normalizeMetaDescription } from '@/lib/seo/description';
import { PERSON_REFERENCE, buildBreadcrumbNode } from '@/lib/seo/json-ld';
import { routeAlternates } from '@/lib/seo/alternates';
import {
  longFormTitle,
  strictDescription,
  seoTitle,
} from '@/lib/seo/metadata';
import { routeOpenGraph, OG_IMAGE } from '@/lib/seo/open-graph';

type Params = { slug: string };

/**
 * The search-result title and description for each case study.
 *
 * Written per project rather than derived from the project's `title`
 * and `description` fields, because those are the *card* copy — the
 * headline and summary that read well in the projects grid — and they
 * are written to a different length budget than a SERP snippet.
 *
 * A search title has to carry the case study's subject in full AND
 * the brand, inside 60 characters. The case-study headlines are
 * 28–56 characters on their own, so appending the full site name left
 * a 30-character budget and the helper amputated the headline:
 * "Multi-Industry International QA — 4+ · Md Salekin Newaz".
 *
 * The `| Salekin` suffix costs 9 characters instead of 22, and the
 * headlines below are written to fit with it. `longFormTitle` refuses
 * rather than truncating, so a future edit that overruns the window
 * fails the build instead of shipping a cut-off title.
 */
export const PROJECT_SEO: Record<
  string,
  { title: string; description: string }
> = {
  'rs-sjoliv': {
    title: 'End-to-End QA for the RS Sjoliv Member Portal',
    description:
      'End-to-end QA for RS Sjoliv, the member portal delivered for the Norwegian Sea Rescue Society, from requirement analysis to production release.',
  },
  'client-norway-release': {
    title: 'Norway Release Programme — 3 Production Releases',
    description:
      'Senior QA lead on a three-release programme for a Norway-based client, covering UAT coordination, client sign-off and release readiness.',
  },
  'client-international': {
    title: 'Multi-Industry QA — 4+ Concurrent Projects',
    description:
      'Senior QA across 4+ concurrent international projects in logistics, oil and gas, IoT, e-commerce and rideshare, on one shared QA architecture.',
  },
};

// The case study is read from the database, so the page is revalidated
// hourly and served from the edge cache rather than being rendered on
// every request. Nothing edits `Project` rows from the admin panel, so
// there is no revalidation hook to wire up here.
export const revalidate = 3600;

/**
 * The published project slugs, resolved at build time.
 *
 * Without this, a dynamic segment has no static paths and Next renders
 * it on every request — the `revalidate` above would be ignored and the
 * page would be sent with `no-store`. Listing the slugs makes the
 * segment statically generated *and* revalidated hourly, so an
 * unlisted slug still resolves on demand (Next falls back to a dynamic
 * render for paths outside `generateStaticParams`).
 */
export async function generateStaticParams(): Promise<Params[]> {
  const projects = await listPublishedProjects();
  return projects.map((p) => ({ slug: p.slug }));
}

/**
 * The five anchors of the deep case study, in the order they render.
 *
 * Kept next to the page so the table of contents and the rendered
 * sections can never disagree about what exists — the section list is
 * the same list the case-study component draws.
 */
const CASE_STUDY_SECTIONS = [
  { id: 'overview', text: 'Overview' },
  { id: 'risk-and-challenge', text: 'Risk & Challenge' },
  { id: 'qa-architecture', text: 'QA Architecture' },
  { id: 'code-and-pipeline', text: 'Code & Pipeline' },
  { id: 'impact', text: 'Impact' },
] as const;

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = await getProjectBySlug(slug);
  if (!project) {
    return { title: 'Project not found' };
  }

  // The per-project title and description, falling back to the
  // project's own fields for one that has not been given its own entry
  // yet. The fallback is clamped rather than refused, because a new
  // project added from the admin panel is a content addition, not a
  // copy bug — and its description is admin-editable text that must be
  // normalised into Bing's accepted length window.
  const seo = PROJECT_SEO[project.slug];
  const title = seo
    ? longFormTitle(seo.title).absolute
    : seoTitle(project.title);
  const description = seo
    ? strictDescription(seo.description)
    : normalizeMetaDescription(project.description);

  return {
    title: { absolute: title },
    description,
    alternates: routeAlternates(`/projects/${project.slug}`),
    // The project keeps its own screenshot as the social card; the
    // helper falls back to the site-wide card when the project has no
    // image of its own. See lib/seo/open-graph.ts.
    ...routeOpenGraph({
      path: `/projects/${project.slug}`,
      title,
      description,
      type: 'article',
      image: project.imageUrl ?? undefined,
    }),
  };
}

/**
 * Long-form project page.
 *
 *   - ProjectHero (breadcrumb, slug, title, description, tech stack, links)
 *   - Cover image
 *   - Two-column body: markdown body + deep case study, with a sticky
 *     ProjectToc listing both the markdown headings and the case-study
 *     sections
 *   - More-projects rail of up to 3 siblings
 *
 * `notFound()` (404) when the slug doesn't resolve — so bad URLs don't
 * silently render an empty shell.
 */
export default async function ProjectSlugPage({
  params,
}: {
  params: Promise<Params>;
}) {
  const { slug } = await params;
  const project = await getProjectBySlug(slug);
  if (!project) notFound();

  const all = await listPublishedProjects();
  const more = all.filter((p) => p.slug !== project.slug).slice(0, 3);

  // The deep case study, when this project has one. Projects without a
  // write-up fall back to the plain markdown body.
  const detail = getCaseStudyDetail(project.slug);

  // JSON-LD Article schema for SEO. Only emit when the project has
  // enough information to be meaningful (title + description).
  //
  // `author` and `publisher` reference the single `Person` node from the
  // root layout's graph, so every case study joins the same knowledge
  // graph as the articles and the open-source package.
  const siteUrl = SITE_URL;
  const jsonLd: Record<string, unknown> | null = project.description
    ? {
        '@context': 'https://schema.org',
        '@type': 'Article',
        '@id': `${siteUrl}/projects/${project.slug}#article`,
        headline: project.title,
        description: project.description,
        /*
          `image` is what Google renders as the thumbnail on an
          Article rich result. A case study without one is ineligible
          for that treatment, so the site's own social card is used
          whenever the project has no screenshot of its own — it is a
          real, fetchable 1200x630 PNG, and it is the same image the
          page already shares to LinkedIn and X.
        */
        image: project.imageUrl ?? `${siteUrl}${OG_IMAGE.url}`,
        ...(project.publishedAt
          ? { datePublished: new Date(project.publishedAt).toISOString() }
          : {}),
        ...(project.updatedAt
          ? { dateModified: new Date(project.updatedAt).toISOString() }
          : {}),
        mainEntityOfPage: `${siteUrl}/projects/${project.slug}`,
        isPartOf: { '@id': `${siteUrl}/#website` },
        author: PERSON_REFERENCE,
        publisher: PERSON_REFERENCE,
        ...(project.repoUrl ? { sameAs: project.repoUrl } : {}),
      }
    : null;

  // Breadcrumb JSON-LD — tells search engines how the page sits in the
  // hierarchy: Home → Projects → this case study.
  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    ...buildBreadcrumbNode([
      { name: 'Home', url: siteUrl },
      { name: 'Projects', url: `${siteUrl}/projects` },
      { name: project.title, url: `${siteUrl}/projects/${project.slug}` },
    ]),
  };

  return (
    <article className="flex flex-col gap-12 pt-12 pb-20 sm:pt-16">
      <ProjectHero
        slug={project.slug}
        title={project.title}
        description={project.description}
        techStack={project.techStack}
        publishedAt={project.publishedAt}
        repoUrl={project.repoUrl}
        liveUrl={project.liveUrl}
        readTime={detail?.readTime ?? null}
      />

      {/* Cover */}
      <div
        className="relative aspect-[16/9] w-full overflow-hidden rounded-lg border border-border bg-mesh"
        data-testid="project-cover"
      >
        {project.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={project.imageUrl}
            alt={`${project.title} — project cover`}
            className="h-full w-full object-cover"
            loading="lazy"
            decoding="async"
          />
        ) : (
          <svg
            viewBox="0 0 320 180"
            preserveAspectRatio="xMidYMid slice"
            className="h-full w-full"
            aria-hidden="true"
          >
            <defs>
              <linearGradient
                id={`pd-${project.id}`}
                x1="0"
                y1="0"
                x2="1"
                y2="1"
              >
                <stop
                  offset="0%"
                  stopColor="var(--color-accent)"
                  stopOpacity="0.55"
                />
                <stop
                  offset="100%"
                  stopColor="var(--color-accent-2)"
                  stopOpacity="0.55"
                />
              </linearGradient>
            </defs>
            <rect width="320" height="180" fill={`url(#pd-${project.id})`} />
            <line
              x1="60"
              y1="140"
              x2="240"
              y2="40"
              stroke="rgba(255,255,255,0.18)"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        )}
      </div>

      {/* Two-column body. Body on the left, sticky TOC on the right
          (only when the body has 2+ headings). */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1fr_14rem]">
        <section
          className="mx-auto w-full max-w-3xl"
          data-testid="project-body"
        >
          <ProjectMarkdown source={project.body} />
          <CaseStudyDetail detail={detail} />
        </section>
        <ProjectToc
          markdown={project.body}
          extraItems={detail ? [...CASE_STUDY_SECTIONS] : []}
        />
      </div>

      {/* More projects */}
      {more.length > 0 ? (
        <section className="flex flex-col gap-6">
          <div className="flex items-center justify-between">
            <span className="eyebrow">More projects</span>
            <Link
              href="/projects"
              className="font-mono text-xs uppercase tracking-widest text-muted hover:text-accent"
            >
              view all →
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
            {more.map((p) => (
              <ProjectCard key={p.id} project={p} />
            ))}
          </div>
        </section>
      ) : null}

      {jsonLd ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      ) : null}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
    </article>
  );
}
