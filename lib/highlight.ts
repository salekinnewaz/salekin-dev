/**
 * A very small syntax highlighter.
 *
 * The site has no syntax-highlighting dependency, and pulling one in
 * for two code blocks would be more weight than the feature is worth.
 * This tokenises the small, well-known subset of TypeScript and YAML
 * that the case studies and blog posts actually contain, and returns
 * plain React-safe segments — no HTML string is ever produced, so the
 * output cannot inject markup.
 *
 * The highlighter is intentionally conservative: anything it does not
 * recognise is emitted verbatim as plain text. A missed token is a
 * slightly duller block, never a broken one.
 */

export type TokenKind =
  | 'comment'
  | 'string'
  | 'number'
  | 'keyword'
  | 'function'
  | 'property'
  | 'operator'
  | 'punctuation'
  | 'plain';

export type Token = {
  kind: TokenKind;
  value: string;
};

/** Keywords recognised in TypeScript / JavaScript. */
const JS_KEYWORDS = new Set([
  'as', 'async', 'await', 'break', 'case', 'catch', 'class', 'const',
  'continue', 'default', 'delete', 'do', 'else', 'export', 'extends',
  'finally', 'for', 'from', 'function', 'if', 'implements', 'import',
  'in', 'instanceof', 'interface', 'let', 'new', 'of', 'private',
  'protected', 'public', 'readonly', 'return', 'satisfies', 'static',
  'switch', 'this', 'throw', 'try', 'type', 'typeof', 'var', 'void',
  'while', 'yield', 'true', 'false', 'null', 'undefined', 'get', 'set',
]);

/** Keywords recognised in YAML. */
const YAML_KEYWORDS = new Set([
  'true', 'false', 'null', 'yes', 'no', 'on', 'off',
]);

/**
 * Split `source` into tokens.
 *
 * @param source The raw code.
 * @param language `typescript`, `javascript`, `yaml` or `bash`. An
 *   unknown language falls back to plain text.
 */
export function highlight(source: string, language: string): Token[] {
  const lang = language.toLowerCase();
  if (lang === 'yaml' || lang === 'yml') return highlightYaml(source);
  if (lang === 'typescript' || lang === 'javascript' || lang === 'ts' || lang === 'js') {
    return highlightJs(source);
  }
  return [{ kind: 'plain', value: source }];
}

/**
 * JavaScript / TypeScript tokeniser.
 *
 * Order matters: comments and strings are matched first so that a
 * keyword inside a string is not highlighted as a keyword.
 */
function highlightJs(source: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;

  const push = (kind: TokenKind, value: string) => {
    if (!value) return;
    const last = tokens[tokens.length - 1];
    // Merge adjacent plain runs so the output has fewer nodes.
    if (last && last.kind === kind && kind === 'plain') {
      last.value += value;
      return;
    }
    tokens.push({ kind, value });
  };

  while (i < source.length) {
    const ch = source[i] ?? '';

    // Line comment
    if (ch === '/' && source[i + 1] === '/') {
      const end = source.indexOf('\n', i);
      const stop = end === -1 ? source.length : end;
      push('comment', source.slice(i, stop));
      i = stop;
      continue;
    }

    // Block comment
    if (ch === '/' && source[i + 1] === '*') {
      const end = source.indexOf('*/', i + 2);
      const stop = end === -1 ? source.length : end + 2;
      push('comment', source.slice(i, stop));
      i = stop;
      continue;
    }

    // Strings — single, double and template.
    if (ch === "'" || ch === '"' || ch === '`') {
      const quote = ch;
      let j = i + 1;
      while (j < source.length) {
        const c = source[j] ?? '';
        if (c === '\\') {
          j += 2;
          continue;
        }
        if (c === quote) {
          j += 1;
          break;
        }
        j += 1;
      }
      push('string', source.slice(i, j));
      i = j;
      continue;
    }

    // Numbers
    if (/[0-9]/.test(ch)) {
      const match = /^[0-9][0-9_.]*/.exec(source.slice(i));
      const value = match ? match[0] : ch;
      push('number', value);
      i += value.length;
      continue;
    }

    // Identifiers — keyword, function call, or property.
    if (/[A-Za-z_$]/.test(ch)) {
      const match = /^[A-Za-z_$][A-Za-z0-9_$]*/.exec(source.slice(i));
      const value = match ? match[0] : ch;
      const nextNonSpace = source.slice(i + value.length).match(/^\s*/)?.[0] ?? '';
      const after = source[i + value.length + nextNonSpace.length];

      if (JS_KEYWORDS.has(value)) {
        push('keyword', value);
      } else if (after === '(') {
        push('function', value);
      } else if (after === ':') {
        push('property', value);
      } else {
        push('plain', value);
      }
      i += value.length;
      continue;
    }

    // Punctuation and operators
    if (/[{}()[\];,]/.test(ch)) {
      push('punctuation', ch);
      i += 1;
      continue;
    }
    if (/[=+\-*/%<>!&|?:.]/.test(ch)) {
      push('operator', ch);
      i += 1;
      continue;
    }

    // Whitespace and anything else.
    push('plain', ch);
    i += 1;
  }

  return tokens;
}

/**
 * YAML tokeniser.
 *
 * YAML is line-oriented, so this works line by line: a leading `#` is
 * a comment, `key:` starts a key, and quoted scalars are strings.
 */
function highlightYaml(source: string): Token[] {
  const tokens: Token[] = [];
  const lines = source.split('\n');

  lines.forEach((line, lineIndex) => {
    if (lineIndex > 0) tokens.push({ kind: 'plain', value: '\n' });

    const indent = /^\s*/.exec(line)?.[0] ?? '';
    if (indent) tokens.push({ kind: 'plain', value: indent });

    const rest = line.slice(indent.length);
    if (!rest) return;

    // Full-line comment
    if (rest.startsWith('#')) {
      tokens.push({ kind: 'comment', value: rest });
      return;
    }

    // `key: value` — the key is the part before the first colon that
    // is not inside quotes.
    const keyMatch = /^([A-Za-z_][A-Za-z0-9_.\-/]*)\s*:(.*)$/.exec(rest);
    if (keyMatch) {
      const key = keyMatch[1] ?? '';
      const tail = keyMatch[2] ?? '';
      tokens.push({ kind: 'property', value: key });
      tokens.push({ kind: 'punctuation', value: ':' });

      const trimmed = tail.trim();
      if (!trimmed) return;

      const lead = tail.slice(0, tail.length - tail.trimStart().length);
      if (lead) tokens.push({ kind: 'plain', value: lead });

      if (trimmed.startsWith('#')) {
        tokens.push({ kind: 'comment', value: trimmed });
        return;
      }
      if (trimmed.startsWith("'") || trimmed.startsWith('"')) {
        tokens.push({ kind: 'string', value: trimmed });
        return;
      }
      if (YAML_KEYWORDS.has(trimmed)) {
        tokens.push({ kind: 'keyword', value: trimmed });
        return;
      }
      tokens.push({ kind: 'plain', value: trimmed });
      return;
    }

    // A bare list item.
    const listMatch = /^(\s*)(-\s+)(.*)$/.exec(rest);
    if (listMatch) {
      tokens.push({ kind: 'punctuation', value: listMatch[2] ?? '-' });
      const tail = listMatch[3] ?? '';
      if (tail.startsWith('#')) {
        tokens.push({ kind: 'comment', value: tail });
      } else if (tail.startsWith("'") || tail.startsWith('"')) {
        tokens.push({ kind: 'string', value: tail });
      } else {
        tokens.push({ kind: 'plain', value: tail });
      }
      return;
    }

    tokens.push({ kind: 'plain', value: rest });
  });

  return tokens;
}
