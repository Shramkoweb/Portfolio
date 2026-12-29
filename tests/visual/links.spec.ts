import { expect, test } from './fixtures';
import { posts, snippets } from './routes';

const origin = 'https://shramko.dev';

test('every internal link leads to an existing page and heading', async ({
  page,
  request,
}) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  const pages = new Set([
    ...[...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
      ([, url]) => new URL(url!).pathname,
    ),
    ...posts.map(({ slug }) => `/blog/${slug}`),
    ...snippets.map(({ slug }) => `/snippets/${slug}`),
  ]);

  const ids = new Map<string, Set<string>>();
  const links = new Map<string, Set<string>>();
  for (const path of pages) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    const document = await page.evaluate(
      (html) => {
        const doc = new DOMParser().parseFromString(html, 'text/html');
        return {
          ids: [...doc.querySelectorAll('[id]')].map(({ id }) => id),
          links: [...doc.querySelectorAll('a[href]')].map((link) =>
            link.getAttribute('href')!,
          ),
        };
      },
      await response.text(),
    );
    ids.set(path, new Set(document.ids));
    for (const href of document.links) {
      const url = new URL(href, `${origin}${path}`);
      if (url.origin !== origin) continue;
      const target = `${url.pathname}${url.search}${url.hash}`;
      links.set(target, (links.get(target) ?? new Set()).add(path));
    }
  }

  const broken: string[] = [];
  const statuses = new Map<string, number>();
  for (const [target, sources] of links) {
    const { pathname, search, hash } = new URL(target, origin);
    const resource = `${pathname}${search}`;
    if (!ids.has(resource) && !statuses.has(resource)) {
      const response = await request.get(resource, { maxRedirects: 0 });
      statuses.set(resource, response.status());
    }
    const status = statuses.get(resource) ?? 200;
    const headings = ids.get(resource);
    const problem =
      status !== 200
        ? status
        : hash &&
          headings &&
          !headings.has(decodeURIComponent(hash.slice(1))) &&
          'no such heading';
    if (problem)
      broken.push(`${target} (${problem}) on ${[...sources].join(', ')}`);
  }
  expect(links.size).toBeGreaterThan(pages.size / 2);
  expect(broken).toEqual([]);
});
