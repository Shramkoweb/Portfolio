/** @jest-environment node */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { SITE_URL } from '@/lib/constants';
import { getPostsMetadata } from '@/lib/posts/api';
import { getSnippetsMetadata } from '@/lib/snippets/api';

const CONTENT_ENTRY = /^- \[(.+)\]\(\S+\/(?:blog|snippets)\/[^)\s]+\): /;

describe.each(['llms.txt', 'llms-full.txt'])('public/%s', (file) => {
  const lines = readFileSync(join(process.cwd(), 'public', file), 'utf8').split(
    '\n',
  );

  it('lists every post and snippet with its current title and description', async () => {
    const [posts, snippets] = await Promise.all([
      getPostsMetadata(),
      getSnippetsMetadata(),
    ]);
    const expected = [
      ...posts.map(({ data }) => ({ ...data, type: 'blog' })),
      ...snippets.map(({ data }) => ({ ...data, type: 'snippets' })),
    ].map(
      ({ title, type, slug, description }) =>
        `- [${title}](${SITE_URL}/${type}/${slug}): ${description}`,
    );

    expect(lines.filter((line) => CONTENT_ENTRY.test(line)).sort()).toEqual(
      expected.sort(),
    );
  });

  it('sorts each section by title', () => {
    const sections: Record<string, string[]> = {};
    let section = '';
    for (const line of lines) {
      if (line.startsWith('## ')) section = line;
      const title = CONTENT_ENTRY.exec(line)?.[1];
      if (title) (sections[section] ??= []).push(title);
    }
    const sorted = Object.fromEntries(
      Object.entries(sections).map(([name, titles]) => [
        name,
        titles.toSorted((a, b) => a.localeCompare(b, 'en')),
      ]),
    );

    expect(sections).toEqual(sorted);
  });
});
