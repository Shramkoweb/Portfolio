/** @jest-environment node */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const CODE = /```[\s\S]*?```|`[^`\n]*`/g;
const EXPRESSION_ATTRIBUTE = /<[A-Z]\w*\s[^>]*?=\{[^}]*\}/g;

describe.each(['_posts', '_snippets'])('%s', (directory) => {
  // An expression attribute is evaluated at build time and is easy to get
  // wrong in prose: write `priority` or `width="400"`.
  it('has no JSX attributes written as expressions', () => {
    const found = readdirSync(directory)
      .filter((file) => file.endsWith('.md'))
      .flatMap((file) => {
        const text = readFileSync(join(directory, file), 'utf8');
        return (text.replace(CODE, '').match(EXPRESSION_ATTRIBUTE) ?? []).map(
          (match) => `${file}: ${match}`,
        );
      });

    expect(found).toEqual([]);
  });
});
