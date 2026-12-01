import type {
  ArchitectureLayer,
  CaseStudyDetail as CaseStudyDetailData,
  ImpactCard,
} from '@/src/data/case-studies';
import { CodeBlock } from './CodeBlock';
import { SpotlightCard } from './SpotlightCard';

/**
 * CaseStudyDetail — the deep engineering write-up rendered under a
 * project's markdown body.
 *
 * The five sections are fixed by the spec and each one carries a
 * stable anchor id, because the sticky table of contents links to
 * them:
 *
 *   #overview             — the business context
 *   #risk-and-challenge   — the specific technical risks
 *   #qa-architecture      — the layers of the test strategy
 *   #code-and-pipeline    — a real artefact from the engagement
 *   #impact               — the before/after measurement
 *
 * The component renders nothing when the project has no deep
 * write-up, so the page falls back to the plain markdown body.
 */
export function CaseStudyDetail({
  detail,
}: {
  detail: CaseStudyDetailData | undefined;
}) {
  if (!detail) return null;

  return (
    <div className="mt-12 flex flex-col gap-14" data-testid="case-study-detail">
      {/* ─── Overview ─── */}
      <section id="overview" className="section-anchor flex flex-col gap-4">
        <SectionHeading index="01" title="Overview" />
        <p className="text-[0.95rem] leading-relaxed text-[var(--color-fg-2)]">
          {detail.context}
        </p>
      </section>

      {/* ─── Risk & Challenge ─── */}
      <section
        id="risk-and-challenge"
        className="section-anchor flex flex-col gap-4"
      >
        <SectionHeading index="02" title="Risk & Challenge" />
        <ul className="flex flex-col gap-3">
          {detail.challenges.map((challenge, i) => (
            <li
              key={i}
              className="flex items-start gap-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-2)] px-4 py-3"
            >
              <span
                aria-hidden="true"
                className="mt-0.5 font-mono text-[0.66rem] text-[var(--color-accent)]"
              >
                {String(i + 1).padStart(2, '0')}
              </span>
              <span className="text-[0.88rem] leading-relaxed text-[var(--color-fg-2)]">
                {challenge}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* ─── QA Architecture ─── */}
      <section
        id="qa-architecture"
        className="section-anchor flex flex-col gap-4"
      >
        <SectionHeading index="03" title="QA Architecture" />
        <ol className="flex flex-col gap-2.5">
          {detail.architecture.map((layer, i) => (
            <ArchitectureRow
              key={layer.id}
              layer={layer}
              index={i}
              isLast={i === detail.architecture.length - 1}
            />
          ))}
        </ol>
      </section>

      {/* ─── Code & Pipeline ─── */}
      {detail.codeHighlight ? (
        <section
          id="code-and-pipeline"
          className="section-anchor flex flex-col gap-4"
        >
          <SectionHeading index="04" title="Code & Pipeline" />
          <CodeBlock
            code={detail.codeHighlight.code}
            language={detail.codeHighlight.language}
            filename={detail.codeHighlight.filename}
            caption={detail.codeHighlight.caption}
          />
        </section>
      ) : null}

      {/* ─── Impact ─── */}
      <section id="impact" className="section-anchor flex flex-col gap-4">
        <SectionHeading index="05" title="Impact" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {detail.keyMetrics.map((metric) => (
            <ImpactTile key={metric.id} metric={metric} />
          ))}
        </div>

        {/* Outcome & learnings */}
        <div className="mt-2 flex flex-col gap-2">
          <h3 className="font-mono text-[0.72rem] uppercase tracking-[0.14em] text-[var(--color-accent)]">
            Outcome & Learnings
          </h3>
          <p className="text-[0.88rem] leading-relaxed text-[var(--color-fg-2)]">
            {detail.outcomeAndLearnings}
          </p>
        </div>
      </section>
    </div>
  );
}

/**
 * A section heading with its ordinal, matching the page's editorial
 * numbering rather than the terminal-style `$` labels used elsewhere.
 */
function SectionHeading({ index, title }: { index: string; title: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="font-mono text-[0.68rem] tracking-[0.14em] text-[var(--color-accent)]">
        {index}
      </span>
      <h2 className="heading-display text-2xl text-[var(--color-fg)] sm:text-3xl">
        {title}
      </h2>
      <span
        aria-hidden="true"
        className="h-px flex-1 bg-[var(--color-border)]"
      />
    </div>
  );
}

/**
 * One layer of the test architecture, drawn as a stack.
 *
 * The layers read top-to-bottom — the fastest feedback (E2E) at the
 * top, the slowest gate (the pipeline) at the bottom — which is the
 * order they actually run in.
 */
function ArchitectureRow({
  layer,
  index,
  isLast,
}: {
  layer: ArchitectureLayer;
  index: number;
  isLast: boolean;
}) {
  return (
    <li className="relative flex flex-col gap-2 pl-6">
      {/* Connector between layers */}
      <span
        aria-hidden="true"
        className={`absolute left-[7px] top-5 w-px bg-[var(--color-border-strong)] ${
          isLast ? 'h-0' : 'h-full'
        }`}
      />
      <span
        aria-hidden="true"
        className="absolute left-0 top-3 h-3.5 w-3.5 rounded-full border-2 border-[var(--color-accent)] bg-[var(--color-bg)]"
      />

      <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
        <span className="font-mono text-[0.62rem] uppercase tracking-[0.14em] text-[var(--color-muted)]">
          {String(index + 1).padStart(2, '0')}
        </span>
        <h3 className="text-[0.95rem] font-bold tracking-tight text-[var(--color-fg)]">
          {layer.label}
        </h3>
      </div>

      <p className="text-[0.84rem] leading-relaxed text-[var(--color-fg-2)]">
        {layer.detail}
      </p>

      {layer.tools.length > 0 ? (
        <ul className="flex flex-wrap gap-1.5">
          {layer.tools.map((tool) => (
            <li key={tool}>
              <span className="mono-pill !text-[0.6rem]">{tool}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </li>
  );
}

/**
 * A before/after impact tile.
 *
 * When a card has no "before" state the tile shows only the absolute
 * figure — an empty comparison is worse than none.
 */
function ImpactTile({ metric }: { metric: ImpactCard }) {
  return (
    <SpotlightCard className="flex flex-col gap-2 p-4">
      <span className="font-mono text-xl leading-none text-[var(--color-accent)]">
        {metric.value}
      </span>
      <span className="text-[0.78rem] font-medium leading-tight text-[var(--color-fg)]">
        {metric.label}
      </span>

      {metric.before || metric.after ? (
        <div className="mt-1 flex flex-col gap-1 border-t border-[var(--color-border)] pt-2">
          {metric.before ? (
            <div className="flex items-start gap-2">
              <span className="mt-0.5 shrink-0 font-mono text-[0.58rem] uppercase tracking-wider text-[var(--color-muted)]">
                Before
              </span>
              <span className="text-[0.72rem] leading-snug text-[var(--color-muted)]">
                {metric.before}
              </span>
            </div>
          ) : null}
          {metric.after ? (
            <div className="flex items-start gap-2">
              <span className="mt-0.5 shrink-0 font-mono text-[0.58rem] uppercase tracking-wider text-[var(--color-accent)]">
                After
              </span>
              <span className="text-[0.72rem] leading-snug text-[var(--color-fg-2)]">
                {metric.after}
              </span>
            </div>
          ) : null}
        </div>
      ) : null}
    </SpotlightCard>
  );
}
