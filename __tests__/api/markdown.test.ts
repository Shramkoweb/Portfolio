/**
 * @jest-environment node
 */
import { readFileSync } from 'node:fs';

import { metadata as aboutMetadata } from '@/app/about/page';
import { getPostSlugs, getPostsMetadata } from '@/lib/posts/api';
import { getSnippetSlugs } from '@/lib/snippets/api';

import * as route from '../../app/api/markdown/[...path]/route';
import { createContext, createRequest } from '../helpers/api-mocks';

// The page imports its photos, which Jest cannot load. The build renders the
// real one and fails if it has no Markdown form.
jest.mock('@/app/about/page', () => ({
  __esModule: true,
  metadata: { title: 'About | Test', description: 'About description' },
  default: () => {
    const { createElement } =
      jest.requireActual<typeof import('react')>('react');
    return createElement(
      'section',
      null,
      createElement('h1', null, 'About Me'),
      createElement('p', null, 'Page text'),
    );
  },
}));

async function get(...path: string[]) {
  const response = await route.GET(
    createRequest(`/api/markdown/${path.join('/')}`),
    createContext({ path }),
  );
  return {
    status: response.status,
    headers: Object.fromEntries(response.headers),
    body: await response.text(),
  };
}

describe('API /api/markdown/[...path]', () => {
  it('serves a post as cacheable Markdown with a canonical link', async () => {
    const { status, headers, body } = await get('blog', 'react-useref');

    expect(status).toBe(200);
    expect(headers).toEqual({
      'content-type': 'text/markdown; charset=utf-8',
      link: '<https://shramko.dev/blog/react-useref>; rel="canonical"',
      vary: 'Accept',
      'cache-control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    });
    expect(body).toMatch(/^# useRef in React/);
    expect(body).toContain('Source: https://shramko.dev/blog/react-useref');
    expect(body).toContain('](https://shramko.dev/static/images/useref.png)');
  });

  it('serves a snippet', async () => {
    const { status, body } = await get('snippets', 'debounce');

    expect(status).toBe(200);
    expect(body).toContain('Source: https://shramko.dev/snippets/debounce');
  });

  it('answers for the home page with llms.txt', async () => {
    const { headers, body } = await get('home');

    expect(headers.link).toBe('<https://shramko.dev/>; rel="canonical"');
    expect(body).toBe(readFileSync('public/llms.txt', 'utf8'));
  });

  it('lists every post by year, newest first, with Markdown links', async () => {
    const { headers, body } = await get('blog');
    const posts = (await getPostsMetadata()).sort(
      (first, second) => second.data.createDate - first.data.createDate,
    );

    expect(headers.link).toBe('<https://shramko.dev/blog>; rel="canonical"');
    expect(body).toMatch(
      /^# Software Engineering Blog \| Serhii Shramko\n\n> /,
    );
    expect(
      [...body.matchAll(/^- \[.+\]\((\S+)\): .+$/gm)].map(([, url]) => url),
    ).toEqual(
      posts.map(({ data }) => `https://shramko.dev/blog/${data.slug}.md`),
    );
    const years = [...body.matchAll(/^## (\d{4})$/gm)].map(([, year]) => year);
    expect(years).toEqual(
      [...new Set(years)].sort(
        (first, second) => Number(second) - Number(first),
      ),
    );
    expect(years.length).toBeGreaterThan(1);
  });

  it('lists every snippet with a Markdown link', async () => {
    const { body } = await get('snippets');
    const slugs = await getSnippetSlugs();

    expect(
      [...body.matchAll(/\(https:\/\/shramko\.dev\/snippets\/(\S+)\.md\): /g)]
        .map(([, slug]) => slug!)
        .sort(),
    ).toEqual(slugs.sort());
  });

  it('refuses a title that is not plain text', async () => {
    jest.replaceProperty(aboutMetadata, 'title', { absolute: 'About' });

    await expect(get('about')).rejects.toThrow(
      '/about: metadata needs a plain title and a description',
    );
    jest.restoreAllMocks();
  });

  it('serves the about page from its own JSX, under one title', async () => {
    const { body } = await get('about');

    expect(body).toBe(
      '# About | Test\n\n> About description\n\nSource: https://shramko.dev/about · Author: Serhii Shramko\n\nPage text\n',
    );
  });

  // Next answers 404 for any path that is not in this list.
  it('prerenders exactly the published content and the index pages', async () => {
    const paths = (await route.generateStaticParams()).map(({ path }) =>
      path.join('/'),
    );

    expect(route.dynamicParams).toBe(false);
    expect(paths.sort()).toEqual(
      [
        'home',
        'about',
        'blog',
        'snippets',
        ...(await getPostSlugs()).map((slug) => `blog/${slug}`),
        ...(await getSnippetSlugs()).map((slug) => `snippets/${slug}`),
      ].sort(),
    );
  });

  it('converts every published post and snippet', async () => {
    for (const { path } of await route.generateStaticParams()) {
      const { status } = await get(...path);
      expect([path, status]).toEqual([path, 200]);
    }
  });
});
