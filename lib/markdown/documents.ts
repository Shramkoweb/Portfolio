import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import type { Metadata } from 'next';

import AboutPage, { metadata as aboutMetadata } from '@/app/about/page';
import { metadata as blogMetadata } from '@/app/blog/page';
import { metadata as snippetsMetadata } from '@/app/snippets/page';
import { SITE_URL } from '@/lib/constants';
import { elementToMarkdown } from '@/lib/markdown/element-to-markdown';
import {
  escapeLabel,
  renderDocument,
  toMarkdown,
} from '@/lib/markdown/to-markdown';
import { getPostBySlug, getPostSlugs, getPostsMetadata } from '@/lib/posts/api';
import {
  addYearSeparators,
  isYearSeparator,
  sortByBirthtime,
} from '@/lib/posts/utils';
import {
  getSnippetBySlug,
  getSnippetSlugs,
  getSnippetsMetadata,
} from '@/lib/snippets/api';
import type { BaseFrontmatter } from '@/lib/types';

type MarkdownTwin = { url: string; markdown: string };

function renderPage(
  path: string,
  { title, description }: Metadata,
  body: string,
): string {
  // Next also takes a template object as the title.
  if (typeof title !== 'string' || !description) {
    throw new Error(`${path}: metadata needs a plain title and a description`);
  }
  return renderDocument({
    title,
    description,
    url: `${SITE_URL}${path}`,
    body,
  });
}

function toEntry(type: 'blog' | 'snippets', data: BaseFrontmatter): string {
  const { heading, slug, description } = data;
  return `- [${escapeLabel(heading)}](${SITE_URL}/${type}/${slug}.md): ${description}`;
}

async function renderBlog(): Promise<string> {
  const posts = (await getPostsMetadata()).sort(sortByBirthtime);
  const lines = addYearSeparators(posts).map((item) =>
    isYearSeparator(item) ? `\n## ${item.year}\n` : toEntry('blog', item.data),
  );
  return renderPage('/blog', blogMetadata, lines.join('\n'));
}

async function renderSnippets(): Promise<string> {
  const snippets = (await getSnippetsMetadata()).sort(sortByBirthtime);
  const lines = snippets.map(({ data }) => toEntry('snippets', data));
  return renderPage('/snippets', snippetsMetadata, lines.join('\n'));
}

async function renderAbout(): Promise<string> {
  const page = await elementToMarkdown(AboutPage());
  // The document has a title of its own.
  return renderPage('/about', aboutMetadata, page.replace(/^# .*\n/, ''));
}

// Keyed by the path below /api/markdown. The home page answers with llms.txt:
// both are the overview of the site, and that one is kept complete by a test.
const PAGES: Record<string, { path: string; render: () => Promise<string> }> = {
  home: {
    path: '/',
    render: () => readFile(join(process.cwd(), 'public/llms.txt'), 'utf8'),
  },
  about: { path: '/about', render: renderAbout },
  blog: { path: '/blog', render: renderBlog },
  snippets: { path: '/snippets', render: renderSnippets },
};

const ARTICLES = {
  blog: { getSlugs: getPostSlugs, getBySlug: getPostBySlug },
  snippets: { getSlugs: getSnippetSlugs, getBySlug: getSnippetBySlug },
};

export async function getMarkdownPaths(): Promise<string[][]> {
  const articles = await Promise.all(
    Object.entries(ARTICLES).map(async ([type, { getSlugs }]) =>
      (await getSlugs()).map((slug) => [type, slug]),
    ),
  );
  return [...Object.keys(PAGES).map((page) => [page]), ...articles.flat()];
}

export async function getMarkdownTwin([
  type = '',
  slug,
]: string[]): Promise<MarkdownTwin> {
  if (slug === undefined) {
    const { path, render } = PAGES[type]!;
    return { url: `${SITE_URL}${path}`, markdown: await render() };
  }
  const { data, content } =
    await ARTICLES[type as keyof typeof ARTICLES].getBySlug(slug);
  const url = `${SITE_URL}/${type}/${slug}`;
  return { url, markdown: toMarkdown({ ...data, url, content }) };
}
