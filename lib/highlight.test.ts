import { describe, it, expect } from 'vitest';
import { highlight } from './highlight';

/**
 * The highlighter must never lose or reorder source text. A
 * highlighter that drops characters is worse than no highlighter,
 * because the code shown is no longer the code that runs.
 */
describe('highlight', () => {
  it('preserves the source exactly when re-joined', () => {
    const sources = [
      "const x = 'hello';",
      'export async function run() {\n  await request.get("/api");\n}',
      'name: QA Gate\non:\n  pull_request:\n    branches: [main]',
      '# a comment\nkey: value\n- item',
    ];

    for (const src of sources) {
      for (const lang of ['typescript', 'yaml', 'unknown-lang']) {
        const joined = highlight(src, lang)
          .map((t) => t.value)
          .join('');
        expect(joined).toBe(src);
      }
    }
  });

  it('marks comments as comments', () => {
    const tokens = highlight('// a note\nconst x = 1;', 'typescript');
    const comment = tokens.find((t) => t.kind === 'comment');
    expect(comment?.value).toBe('// a note');
  });

  it('marks keywords as keywords', () => {
    const tokens = highlight('const total = 42;', 'typescript');
    expect(tokens.some((t) => t.kind === 'keyword' && t.value === 'const')).toBe(
      true,
    );
    expect(tokens.some((t) => t.kind === 'number' && t.value === '42')).toBe(
      true,
    );
  });

  it('does not treat a keyword inside a string as a keyword', () => {
    const tokens = highlight("const label = 'const total';", 'typescript');
    const keywordTokens = tokens.filter((t) => t.kind === 'keyword');
    expect(keywordTokens).toHaveLength(1);
    expect(keywordTokens[0]?.value).toBe('const');
  });

  it('marks YAML keys as properties and comments as comments', () => {
    const tokens = highlight('name: QA Gate\n# note', 'yaml');
    expect(
      tokens.some((t) => t.kind === 'property' && t.value === 'name'),
    ).toBe(true);
    expect(tokens.some((t) => t.kind === 'comment')).toBe(true);
  });

  it('returns plain text for an unknown language', () => {
    const tokens = highlight('anything at all', 'brainfuck');
    expect(tokens).toEqual([{ kind: 'plain', value: 'anything at all' }]);
  });
});
