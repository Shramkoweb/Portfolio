/**
 * @jest-environment node
 */
import { getPostSlugs } from '@/lib/posts/api';
import { getSnippetSlugs } from '@/lib/snippets/api';

import * as route from '../../app/api/markdown/[type]/[slug]/route';
import { createContext, createRequest } from '../helpers/api-mocks';

async function request(
  params: { type: string; slug: string },
  method: keyof typeof route = 'GET',
) {
  const path = `/api/markdown/${params.type}/${encodeURIComponent(params.slug)}`;
  const response = await route[method](
    createRequest(path, { method }),
    createContext(params),
  );
  const { etag: _etag, ...headers } = Object.fromEntries(response.headers);
  return { status: response.status, headers, body: await response.text() };
}

describe('API /api/markdown/[type]/[slug]', () => {
  it('serves a post as cacheable Markdown with a canonical link', async () => {
    const { status, headers, body } = await request({
      type: 'blog',
      slug: 'react-useref',
    });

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
    const { status, body } = await request({
      type: 'snippets',
      slug: 'debounce',
    });

    expect(status).toBe(200);
    expect(body).toContain('Source: https://shramko.dev/snippets/debounce');
  });

  it.each([
    { type: 'blog', slug: 'missing-post' },
    { type: 'blog', slug: 'react-useref.md' },
    { type: 'blog', slug: '../package' },
    { type: 'blog', slug: '../../package.json' },
    { type: 'snippets', slug: 'react-useref' },
    { type: 'pages', slug: 'about' },
    { type: 'toString', slug: 'react-useref' },
  ])('returns 404 for $type/$slug', async (query) => {
    const { status, headers, body } = await request(query);

    expect(status).toBe(404);
    expect(headers['content-type']).toBe('text/plain; charset=utf-8');
    expect(body).toBe('Not found\n');
  });

  it('rejects other methods', async () => {
    const { status, headers } = await request(
      { type: 'blog', slug: 'react-useref' },
      'POST',
    );

    expect(status).toBe(405);
    expect(headers.allow).toBe('GET, HEAD');
  });

  it('converts every published post and snippet', async () => {
    const pages = [
      ...(await getPostSlugs()).map((slug) => ({ type: 'blog', slug })),
      ...(await getSnippetSlugs()).map((slug) => ({ type: 'snippets', slug })),
    ];

    for (const page of pages) {
      const { status } = await request(page);
      expect([page.slug, status]).toEqual([page.slug, 200]);
    }
  });
});
