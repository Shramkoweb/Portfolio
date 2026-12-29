/** @jest-environment node */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { SITE_URL } from '@/lib/constants';
import { getPostsMetadata } from '@/lib/posts/api';
import { getSnippetsMetadata } from '@/lib/snippets/api';

const CONTENT_ENTRY = /^- \[(.+)\]\(\S+\/(?:blog|snippets)\/[^)\s]+\): /;

// llms.txt links to Markdown, as its convention asks: several agents never
// send `Accept: text/markdown`. llms-full.txt is curated and links to pages.
describe.each([
  { file: 'llms.txt', extension: '.md' },
  { file: 'llms-full.txt', extension: '' },
])('public/$file', ({ file, extension }) => {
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
        `- [${title}](${SITE_URL}/${type}/${slug}${extension}): ${description}`,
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

it('public/llms.txt links to the Markdown twin of every project page it lists', () => {
  const llms = readFileSync(join(process.cwd(), 'public/llms.txt'), 'utf8');
  const projects = llms.slice(
    llms.indexOf('## Projects'),
    llms.indexOf('## Blog Posts'),
  );
  const paths = [
    ...projects.matchAll(/\]\(https:\/\/shramko\.dev(\S+)\): /g),
  ].map(([, path]) => path!);

  expect(paths.length).toBeGreaterThan(0);
  for (const path of paths) {
    expect([path, existsSync(join(process.cwd(), 'public', path))]).toEqual([
      expect.stringMatching(/\.md$/),
      true,
    ]);
  }
});
