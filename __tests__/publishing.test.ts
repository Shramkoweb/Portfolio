/** @jest-environment node */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import matter from 'gray-matter';

import type { PostCategory } from '@/lib/types';
import { categoryToSeoData } from '@/lib/utils';

const CODE = /```[\s\S]*?```|`[^`\n]*`/g;
const ENTRY = /^- \[(.+)\]\(\S+\/(?:blog|snippets)\/[^)\s]+\): /;

const documents = ['_posts', '_snippets'].flatMap((directory) =>
  readdirSync(directory)
    .filter((file) => file.endsWith('.md'))
    .map((file) => {
      const path = join(directory, file);
      return { path, ...matter(readFileSync(path, 'utf8')) };
    }),
);

const day = (date: unknown) =>
  date ? new Date(date as string).toISOString().slice(0, 10) : '';

it('names only categories that have a page', () => {
  const unknown = documents.flatMap(({ path, data }) =>
    ((data.categories ?? []) as string[])
      .map((category) => category.toLowerCase() as PostCategory)
      .filter((category) => !categoryToSeoData[category])
      .map((category) => `${path}: ${category}`),
  );

  expect(unknown).toEqual([]);
});

it('dates every <Update> no later than updateDate', () => {
  const stale = documents.flatMap(({ path, data, content }) =>
    [...content.replace(CODE, '').matchAll(/<Update\b([^>]*)>/g)]
      .map(
        ([, attributes = '']) =>
          /date="(\d{4}-\d\d-\d\d)"/.exec(attributes)?.[1],
      )
      .filter((date) => !date || date > day(data.updateDate))
      .map((date) => `${path}: ${date ?? 'no date'}`),
  );

  expect(stale).toEqual([]);
});

it('gives every entry in llms-full.txt its Keywords line', () => {
  const lines = readFileSync('public/llms-full.txt', 'utf8').split('\n');
  const missing = lines.filter(
    (line, index) =>
      ENTRY.test(line) && !/^ {2}Keywords: \S/.test(lines[index + 1] ?? ''),
  );

  expect(missing).toEqual([]);
});
