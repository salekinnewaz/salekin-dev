import { highlight } from '@/lib/highlight';
import { CopyButton } from './CopyButton';

type Props = {
  /** The source code. */
  code: string;
  /** Language label shown in the header and used to pick the tokeniser. */
  language: string;
  /** Optional filename shown next to the language. */
  filename?: string;
  /** Optional caption rendered under the block. */
  caption?: string;
};

/**
 * CodeBlock — a syntax-highlighted snippet with a copy button.
 *
 * Highlighting is done at build time by `lib/highlight.ts`, which
 * returns token segments rather than HTML. The result is rendered as
 * React elements, so a snippet can never inject markup.
 */
export function CodeBlock({ code, language, filename, caption }: Props) {
  const tokens = highlight(code, language);

  return (
    <figure className="flex flex-col gap-2">
      <div className="overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-2)]">
        {/* Header — language, filename, copy */}
        <div className="flex items-center gap-2 border-b border-[var(--color-border)] px-3 py-2">
          <span className="font-mono text-[0.6rem] uppercase tracking-[0.14em] text-[var(--color-accent)]">
            {language}
          </span>
          {filename ? (
            <span className="min-w-0 flex-1 truncate font-mono text-[0.62rem] text-[var(--color-muted)]">
              {filename}
            </span>
          ) : (
            <span className="flex-1" />
          )}
          <CopyButton
            value={code}
            variant="bare"
            toastMessage="Code copied to clipboard"
            ariaLabel="Copy code to clipboard"
          >
            Copy
          </CopyButton>
        </div>

        <pre className="overflow-x-auto p-4 text-[0.78rem] leading-relaxed">
          <code className="font-mono">
            {tokens.map((token, i) => (
              <span key={i} className={tokenClass(token.kind)}>
                {token.value}
              </span>
            ))}
          </code>
        </pre>
      </div>

      {caption ? (
        <figcaption className="text-[0.72rem] leading-relaxed text-[var(--color-muted)]">
          {caption}
        </figcaption>
      ) : null}
    </figure>
  );
}

/**
 * Map a token kind to its colour class.
 *
 * The colours are the site's existing accent tokens, so a code block
 * reads as part of the same palette rather than importing a foreign
 * highlighter theme.
 */
function tokenClass(kind: string): string {
  switch (kind) {
    case 'comment':
      return 'italic text-[var(--color-muted)]';
    case 'string':
      return 'text-[var(--color-accent-2)]';
    case 'number':
      return 'text-[var(--color-accent-3)]';
    case 'keyword':
      return 'text-[var(--color-accent)]';
    case 'function':
      return 'text-[var(--color-fg)]';
    case 'property':
      return 'text-[var(--color-accent-2)]';
    case 'operator':
      return 'text-[var(--color-muted)]';
    case 'punctuation':
      return 'text-[var(--color-muted)]';
    default:
      return 'text-[var(--color-fg-2)]';
  }
}
