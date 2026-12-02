'use client';

import { useState } from 'react';
import { ResumeModal } from './ResumeModal';
import {
  HeroIcon,
  MetricIconGlyph,
  GitHubGlyph,
} from './HeroIcons';
import { StackTechIcon } from './StackIcons';
import { credibilityMetrics } from '@/src/data/experience';
import {
  HERO_CAPABILITY_CARDS,
  HERO_CORE_STACK,
  HERO_PIPELINE,
} from '@/src/data/hero';
import { DEFAULT_PROFILE_IMAGE, type ProfileImageMode } from '@/lib/constants';
import { trackResumeOpen, trackNpmPackageClick } from '@/lib/analytics/events';

/**
 * Hero — the first fold.
 *
 * Two-column composition:
 *
 *   Left (6 cols) — certification badge, display H1, role label,
 *                   positioning copy, two CTAs in a single row and the
 *                   owner status line.
 *   Right (6 cols) — the portrait stage: a large portrait standing on
 *                   a tilted emerald frame, a vertical stack of four
 *                   capability cards to the portrait's left, and the QA
 *                   Pipeline card floating over the portrait's
 *                   lower-right.
 *
 * Directly beneath, attached with `mt-10`, sits the credibility metric
 * bar (four columns) followed by the Core Stack badge row.
 *
 * The portrait is served from `/profile-image`, which reads the
 * admin-managed image out of the database. The `version` prop carries a
 * cache-busting token so a newly uploaded portrait appears without a
 * redeploy. `width`/`height` are set on the <img> so the browser reserves
 * the box before the bytes land — no layout shift.
 *
 * The hero owns the resume modal's open state itself. The page is a
 * server component, so it cannot hand a callback down — the modal
 * lives with the button that opens it.
 */

type HeroProps = {
  /** The owner's name — used in the status line. */
  name?: string;
  /** The current role line. */
  role?: string;
  /** Where the owner is based. */
  location?: string;
  /**
   * The portrait to display. Defaults to the shipped asset at
   * the shipped cut-out until an admin uploads a replacement.
   */
  profileImage?: {
    /** CSS `object-position` for the crop, e.g. "50% 30%". */
    position: string;
    /** Cache-busting token derived from the stored row's timestamp. */
    version: string;
    /**
     * How the portrait is rendered.
     *
     * `cutout` (the default) letterboxes the image into the stage, so
     * a subject with an alpha channel stands on the tilted frame.
     * `photo` fills the tilted frame with an opaque image instead.
     */
    mode?: ProfileImageMode;
  };
  /**
   * Whether the "Available for Work" badge is shown.
   *
   * The badge is a claim about the owner, so it is admin-managed
   * rather than hard-coded — see the `available_for_work` setting.
   */
  availableForWork?: boolean;
  /**
   * The live npm download count for the published reporter package.
   *
   * When omitted, the metric falls back to the last known good total.
   */
  npmDownloads?: number | null;
};

export function Hero({
  name = 'Md Salekin Newaz',
  role = 'Senior Software QA Engineer',
  location = 'Dhaka, Bangladesh',
  profileImage,
  availableForWork = false,
  npmDownloads = null,
}: HeroProps) {
  const [showResume, setShowResume] = useState(false);

  const portraitSrc = profileImage
    ? `/profile-image?v=${profileImage.version}`
    : DEFAULT_PROFILE_IMAGE;
  const portraitPosition = profileImage?.position ?? '50% 30%';
  const portraitMode: ProfileImageMode = profileImage?.mode ?? 'cutout';
  const isPhotoMode = portraitMode === 'photo';

  return (
    <section
      id="hero"
      tabIndex={-1}
      className="hero-section section-anchor relative overflow-x-clip pb-12"
    >
      <div className="hero-grid grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-6">
        {/* ─── Left column ─── */}
        <div className="flex flex-col gap-5 lg:col-span-5">
          {/*
            The badge row. Two badges sit side by side: the ISTQB
            certification, and — when the admin has left it on — the
            "Available for Work" badge.

            The availability badge is deliberately *not* hard-coded. It
            states a fact about the owner, so it is a managed setting
            that can be switched off from the admin panel the moment it
            stops being true.
          */}
          <div className="hero-badge-row flex flex-wrap items-center gap-2">
            {/* Certification badge */}
            <span className="inline-flex w-fit items-center gap-2 rounded-full border border-[var(--color-border)] bg-[var(--color-card)] px-3 py-1.5 text-[0.72rem] font-medium text-[var(--color-fg-2)]">
              <span aria-hidden="true" className="relative inline-flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--color-accent)] opacity-60" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[var(--color-accent)]" />
              </span>
              ISTQB® Certified · QA, Development &amp; Delivery
            </span>

            {availableForWork ? (
              <span className="hero-available-badge inline-flex w-fit items-center gap-2 rounded-full border border-[var(--color-accent)]/45 bg-[var(--color-accent)]/10 px-3 py-1.5 text-[0.72rem] font-semibold text-[var(--color-accent)]">
                <span aria-hidden="true" className="relative inline-flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--color-accent)] opacity-70" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[var(--color-accent)]" />
                </span>
                Available for Work
              </span>
            ) : null}
          </div>

          {/* Display heading */}
          {/*
            The headline breaks after "Ship" on every viewport that can
            fit it, matching the reference's two-line stack. Below the
            point where the first line no longer fits on its own, the
            break is released and the text reflows naturally.

            The H1 carries the role and the stack, because this is the
            single most important on-page text on the site: it is what
            both a recruiter scanning the fold and a search engine
            ranking the page read. "QA Engineer · Playwright · AI-driven
            Testing" names the role and the two tools that distinguish
            it, so the page matches both a title query and a tool
            query.

            The visual line break is preserved. The keyword line is a
            screen-reader-friendly span inside the same H1 rather than a
            separate element, so the document outline still has exactly
            one H1.
          */}
          <h1 className="text-[clamp(2.1rem,3.2vw,3.3rem)] font-extrabold leading-[1.06] tracking-[-0.03em] text-[var(--color-fg)]">
            <span className="hero-line">
              Build, Test and Ship
            </span>{' '}
            <span className="hero-line hero-line-accent bg-gradient-to-r from-[var(--color-accent)] to-[var(--color-accent-2)] bg-clip-text text-transparent">
              Reliable Software.
            </span>
            <span className="sr-only">
              {' '}
              — QA Engineer · Playwright · AI-driven Testing
            </span>
          </h1>

          {/*
            The hand-drawn swoosh that underlines the headline in the
            reference. It is an SVG rather than a border so the stroke
            can taper at both ends the way a marker stroke does.
          */}
          <svg
            aria-hidden="true"
            viewBox="0 0 340 26"
            fill="none"
            preserveAspectRatio="none"
            className="hero-headline-underline"
          >
            <path
              d="M4 19C46 8 118 3 196 5c46 1.2 104 5.4 140 12"
              stroke="var(--color-accent)"
              strokeWidth="6"
              strokeLinecap="round"
            />
            <path
              d="M18 22c44-8 108-12 176-11 40 .6 88 3 122 8"
              stroke="var(--color-accent-2)"
              strokeWidth="3"
              strokeLinecap="round"
              opacity="0.7"
            />
          </svg>

          {/* Role line */}
          <p className="font-mono text-sm uppercase tracking-[0.16em] text-[var(--color-accent)]">
            {role}
          </p>

          {/* Positioning copy */}
          <p className="max-w-[62ch] text-[0.94rem] leading-relaxed text-[var(--color-fg-2)] sm:text-[0.97rem]">
            Senior Software QA Engineer with development experience, focused
            on building quality, scalable, and user-friendly software across
            the full SDLC — from development and testing to release and
            ongoing support.
          </p>

          {/*
            CTAs — two, not three.

            The row was previously three buttons, and the third
            ("Hire Me / QA Services") duplicated the Services section
            further down the page. Cutting it leaves the two actions a
            visitor actually needs above the fold: see the proof
            (case studies) or see the person (resume). "Book QA Audit"
            remains reachable from the navbar and the contact section.

            The row is `flex-nowrap` and each button is `shrink-0` with
            `whitespace-nowrap`, so the two always sit side by side on
            a desktop viewport. Below `lg` the row switches to wrapping,
            so the buttons stack on narrow screens.
          */}
          <div className="hero-cta-row flex flex-wrap items-center gap-2 pt-1 lg:flex-nowrap lg:gap-2">
            <a
              href="#work"
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-gradient-to-r from-[var(--color-accent)] to-[var(--color-accent-2)] px-4 py-2.5 text-[0.85rem] font-semibold text-white shadow-[0_10px_30px_-12px_var(--color-accent)] transition-[filter,transform] hover:brightness-110 active:translate-y-px"
            >
              View Case Studies <span aria-hidden="true">→</span>
            </a>
            <button
              type="button"
              onClick={() => {
                setShowResume(true);
                trackResumeOpen('hero');
              }}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-[var(--color-border-strong)] px-4 py-2.5 text-[0.85rem] font-medium text-[var(--color-fg)] transition-colors hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
            >
              <span aria-hidden="true">▤</span>
              Resume Preview
            </button>
            {/*
              The full resume, as its own page.

              The modal is a quick read; this is the document — a
              standalone, indexable, ATS-readable URL that a recruiter
              can open, that an applicant-tracking system can parse,
              and that a search engine can rank for the name and role
              queries. It is a separate link rather than a third
              button in the CTA row, so the row stays at two
              actions.
            */}
            <a
              href="/resume"
              data-testid="hero-resume-link"
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-1 py-2.5 text-[0.85rem] font-medium text-[var(--color-muted)] transition-colors hover:text-[var(--color-accent)]"
            >
              Full resume <span aria-hidden="true">↗</span>
            </a>
          </div>

          {/*
            Status line — the name, the base, and the geo availability.

            The third segment is the one that matters for discovery: it
            states the regions this person can work in, in plain text,
            directly in the first fold. A recruiter scanning the page
            for "can this person work with my team" gets the answer
            before scrolling, and a search engine gets the same signal
            as crawlable text rather than as an inference from the
            timezone.

            The regions are the ones the verified engagements and the
            client's own endorsements actually cover — Norway, Canada
            and the USA, plus the EU and UK teams the UTC+6 overlap
            reaches. Nothing here is aspirational.
          */}
          <p className="inline-flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[0.7rem] uppercase tracking-[0.14em] text-[var(--color-muted)]">
            <span className="text-[var(--color-fg-2)]">{name}</span>
            <span aria-hidden="true" className="text-[var(--color-fg-2)]/50">
              |
            </span>
            <span>{location}</span>
            <span aria-hidden="true" className="text-[var(--color-fg-2)]/50">
              |
            </span>
            <span data-testid="hero-geo-availability">
              Available Globally Remote (EU · UK · US · Canada)
            </span>
          </p>
        </div>

        {/* ─── Right column — portrait stage ─── */}
        <div className="lg:col-span-7">
          <div className="hero-stage">
            {/* Ambient illumination behind the whole stage */}
            <div
              aria-hidden="true"
              className="hero-stage-glow pointer-events-none absolute inset-0"
            />

            {/*
              The capability cards stack vertically to the LEFT of the
              portrait. They are a sibling of the portrait stage rather
              than children of it, so the portrait can be sized and
              positioned independently of the card column.

              Each card is a glass pill: a bare glyph in the accent's
              cool tone on the left, then the title over the tool
              list. The glyph has no chip or border of its own — it
              sits directly on the card's fill.
            */}
            <ul className="hero-cap-stack">
              {HERO_CAPABILITY_CARDS.map((card) => (
                <li key={card.id} className="hero-cap-card">
                  <span className="hero-cap-icon">
                    <HeroIcon name={card.icon} />
                  </span>
                  <span className="hero-cap-text">
                    <span className="hero-cap-title">{card.title}</span>
                    <span className="hero-cap-detail">{card.detail}</span>
                  </span>
                </li>
              ))}
            </ul>

            {/* ─── Portrait stage ─── */}
            <div className="hero-portrait-stage">
              {/* The tilted rounded-rectangle the portrait stands on */}
              <div
                aria-hidden="true"
                className="hero-portrait-frame pointer-events-none absolute inset-0"
              />

              {/*
                The photo itself.

                The default portrait is a cut-out PNG — the studio
                backdrop is removed at build time (see
                `scripts/cutout-portrait.swift`) so the subject reads as
                a cut-out standing on the tilted frame, the way the
                reference does.

                An admin-uploaded image is rendered the same way, so
                swapping the portrait never changes the composition: the
                frame, the card column and the QA Pipeline are all
                sized independently of the photo.

                An *opaque* upload is different: there is nothing to
                "stand on" the frame, so it is clipped to the frame's
                tilted rounded rectangle and fills it. That branch is
                entirely separate markup, so the cut-out's DOM — and
                therefore its rendering — is untouched.
              */}
              <div className="hero-portrait" data-mode={portraitMode}>
                {isPhotoMode ? (
                  <div className="hero-portrait-photo-clip">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={portraitSrc}
                      alt={`${name} — profile portrait`}
                      width={400}
                      height={400}
                      className="relative h-full w-full object-cover"
                      style={{ objectPosition: portraitPosition }}
                      fetchPriority="high"
                      decoding="async"
                    />
                  </div>
                ) : (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={portraitSrc}
                    alt={`${name} — profile portrait`}
                    width={400}
                    height={400}
                    className="relative h-full w-full object-contain object-bottom"
                    style={{ objectPosition: portraitPosition }}
                    fetchPriority="high"
                    decoding="async"
                  />
                )}
              </div>
            </div>

            {/* ─── QA Pipeline — floating over the portrait's lower right ─── */}
            <div className="hero-pipeline">
              {/* Browser chrome: traffic lights on the left, title and
                  status pill on the right. */}
              <div className="hero-pipeline-bar">
                <span aria-hidden="true" className="hero-pipeline-dots">
                  <i className="hero-pipeline-dot-red" />
                  <i className="hero-pipeline-dot-yellow" />
                  <i className="hero-pipeline-dot-green" />
                </span>
                <span className="font-mono text-[0.68rem] font-semibold tracking-[-0.01em] text-[var(--color-fg)]">
                  QA Pipeline
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--color-accent)] px-2 py-0.5 font-mono text-[0.58rem] font-semibold tracking-[0.02em] text-[var(--color-on-accent)] shadow-[0_0_14px_-4px_var(--color-accent)]">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={3.4}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    width="9"
                    height="9"
                    aria-hidden="true"
                  >
                    <path d="M5 12.5 10 17.5 19 7" />
                  </svg>
                  Passed
                </span>
              </div>

              <ol className="hero-pipeline-track">
                {HERO_PIPELINE.map((stage, i) => (
                  <li key={stage.id} className="relative flex flex-col gap-1.5">
                    {/* Connector */}
                    {i < HERO_PIPELINE.length - 1 ? (
                      <span
                        aria-hidden="true"
                        className="hero-pipeline-line absolute left-[calc(50%+9px)] right-[calc(-50%+9px)] top-[9px] h-px"
                      />
                    ) : null}
                    <span
                      aria-hidden="true"
                      className="hero-pipeline-check"
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={3.4}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        width="100%"
                        height="100%"
                      >
                        <path d="M5 12.5 10 17.5 19 7" />
                      </svg>
                    </span>
                    <span className="text-[0.7rem] font-medium leading-tight text-[var(--color-fg-2)]">
                      {stage.label}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </div>

      {/* ─── Credibility metric bar ─── */}
      {/*
        The four credibility metrics. The container is a single premium
        glass panel rather than four separate tiles, so the row reads
        as one achievement summary rather than four floating boxes.
      */}
      <div className="hero-metrics mt-10">
        <div className="hero-metrics-panel overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)]">
          <dl className="grid grid-cols-2 divide-x divide-y divide-[var(--color-border)] sm:grid-cols-4 sm:divide-y-0">
            {credibilityMetrics(new Date(), npmDownloads).map((metric) => {
              const linkText = metric.link?.text;
              return (
              /*
                The `<dl>` structure is deliberate. A definition list
                may only contain `<dt>`/`<dd>` groups, so each cell is
                a `<div>` wrapper holding exactly one `<dt>` and one
                `<dd>` — no other elements as direct children. The
                earlier markup put the icon `<span>` and a nested
                `<div>` beside the `<dt>`, which made the list
                invalid and left every `<dt>`/`<dd>` without a
                `<dl>` parent that screen readers could resolve.

                The icon therefore lives inside the `<dt>`, which is
                where it belongs semantically: it labels the value it
                sits beside.
              */
              <div
                key={metric.label}
                className="hero-metric relative px-4 py-5 sm:px-5"
              >
                <dt className="hero-metric flex min-w-0 items-start gap-3.5">
                  <span className="hero-metric-icon">
                    <MetricIconGlyph name={metric.icon} />
                  </span>
                  <span className="hero-metric-value font-mono font-bold leading-none text-[var(--color-fg)]">
                    {metric.value}
                  </span>
                </dt>
                <dd className="flex min-w-0 flex-col gap-0.5 pl-[calc(40px+0.875rem)]">
                    <span className="hero-metric-label leading-tight text-[var(--color-fg-2)]">
                      {metric.label}
                    </span>
                    {metric.detail ? (
                      <span className="hero-metric-detail leading-tight text-[var(--color-muted)]">
                        {metric.detail}
                      </span>
                    ) : null}
                    {/*
                      The package link. It sits where the other cards'
                      detail line sits, so the fourth card reads at the
                      same weight as its neighbours — the link is styled
                      like the muted detail text, not like a call to
                      action.

                      The name wraps rather than truncating: at narrow
                      widths an ellipsis would hide which package it
                      is, and the whole point of the link is that the
                      name is legible. `min-w-0` on the parent lets the
                      flex child shrink instead of pushing the card
                      wider than its column.
                    */}
                    {metric.link ? (
                      <a
                        href={metric.link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => {
                          // Only the npm metric is a package link today;
                          // the guard keeps a future non-npm metric from
                          // being reported as a package click.
                          if (metric.label === 'npm Downloads' && linkText) {
                            trackNpmPackageClick(linkText, 'hero_metric');
                          }
                        }}
                        className="hero-metric-link group inline-flex min-w-0 max-w-full items-start gap-1 underline decoration-[var(--color-border)] underline-offset-2 transition-colors hover:text-[var(--color-fg-2)] hover:decoration-[var(--color-accent)]"
                      >
                        <span className="min-w-0 break-all">{linkText}</span>
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                          focusable="false"
                          className="hero-metric-link-icon mt-[0.1rem] flex-shrink-0 opacity-70 transition-opacity group-hover:opacity-100"
                        >
                          <path d="M14 4h6v6" />
                          <path d="M20 4 10 14" />
                          <path d="M18 14v4.5A1.5 1.5 0 0 1 16.5 20h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10" />
                        </svg>
                      </a>
                    ) : null}
                    {metric.supporting ? (
                      <span className="hero-metric-supporting inline-flex min-w-0 max-w-full items-start gap-1.5 leading-tight text-[var(--color-muted)]">
                        <span className="hero-metric-supporting-icon mt-[0.12rem]">
                          <GitHubGlyph />
                        </span>
                        <span className="min-w-0">{metric.supporting.text}</span>
                      </span>
                    ) : null}
                  </dd>
              </div>
              );
            })}
          </dl>
        </div>
      </div>

      {/* ─── Core Stack ─── */}
      {/*
        The group is centred as a whole — the "Core Stack" title sits
        with the badge row rather than off to one side, so the block
        reads as a titled section instead of a caption with a list
        trailing it.
      */}
      <div className="hero-core-stack mt-6 flex flex-wrap items-center justify-center gap-3">
        <span className="hero-core-stack-label font-mono uppercase tracking-[0.2em]">
          Core Stack
        </span>
        <ul className="flex flex-wrap items-center justify-center gap-2.5">
          {HERO_CORE_STACK.map((tech) => (
            <li key={tech.name}>
              <span className="hero-stack-badge inline-flex items-center gap-2.5 rounded-2xl border border-[var(--color-border)] py-2 pl-2.5 pr-3.5 font-mono leading-none text-[var(--color-fg-2)]">
                <span className="hero-stack-icon">
                  <StackTechIcon name={tech.icon} />
                </span>
                {tech.name}
              </span>
            </li>
          ))}
        </ul>
      </div>

      {showResume ? <ResumeModal onClose={() => setShowResume(false)} /> : null}
    </section>
  );
}
