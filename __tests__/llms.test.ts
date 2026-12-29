/** @jest-environment node */
import { GET as getLlmsFull } from '@/app/llms-full.txt/route';
import { GET as getLlms } from '@/app/llms.txt/route';
import { getPostSlugs } from '@/lib/posts/api';
import { getSnippetSlugs } from '@/lib/snippets/api';

const ARTICLE =
  /^- \[.+\]\(https:\/\/shramko\.dev\/((?:blog|snippets)\/\S+)\): \S/;

async function articles(response: Response) {
  const lines = (await response.text()).split('\n');
  return lines.flatMap((line, index) => {
    const path = ARTICLE.exec(line)?.[1];
    return path ? [{ path, next: lines[index + 1] }] : [];
  });
}

async function published() {
  const [posts, snippets] = await Promise.all([
    getPostSlugs(),
    getSnippetSlugs(),
  ]);
  return [
    ...posts.map((slug) => `blog/${slug}`),
    ...snippets.map((slug) => `snippets/${slug}`),
  ];
}

it('llms.txt links to the Markdown of every post and snippet', async () => {
  const entries = await articles(await getLlms());

  expect(entries.map(({ path }) => path).sort()).toEqual(
    (await published()).map((path) => `${path}.md`).sort(),
  );
});

it('llms-full.txt links to every post and snippet with its keywords', async () => {
  const entries = await articles(await getLlmsFull());

  expect(entries.map(({ path }) => path).sort()).toEqual(
    (await published()).sort(),
  );
  expect(
    entries.filter(({ next }) => !/^ {2}Keywords: \S/.test(next ?? '')),
  ).toEqual([]);
});
