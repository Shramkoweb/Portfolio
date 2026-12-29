import { expect, test } from './fixtures';

const origin = 'https://shramko.dev';
const markdownType = 'text/markdown; charset=utf-8';
const alternate = (twin: string) =>
  `<${origin}${twin}>; rel="alternate"; type="text/markdown"`;

test('agents: index pages have Markdown twins', async ({ request }) => {
  for (const [path, twin, text] of [
    ['/', '/index.md', '## Blog Posts'],
    ['/about', '/about.md', '## Experience'],
    ['/blog', '/blog.md', `](${origin}/blog/react-useref.md): `],
    ['/snippets', '/snippets.md', `](${origin}/snippets/debounce.md): `],
  ] as const) {
    const file = await request.get(twin);
    expect(file.status(), twin).toBe(200);
    expect(file.headers()['content-type'], twin).toBe(markdownType);
    expect(file.headers()['link'], twin).toBe(
      `<${origin}${path}>; rel="canonical"`,
    );
    const markdown = await file.text();
    expect(markdown, twin).toMatch(/^# .+\n\n> .+\n/);
    expect(markdown, twin).toContain(text);

    const negotiated = await request.get(path, {
      headers: { accept: 'text/markdown, text/html;q=0.9, */*;q=0.8' },
    });
    expect(negotiated.headers()['content-type'], path).toBe(markdownType);
    expect(await negotiated.text(), path).toBe(markdown);

    const html = await request.get(path, { headers: { accept: 'text/html' } });
    expect(html.headers()['content-type'], path).toContain('text/html');
  }
});

test('agents: pages with a Markdown twin name it in a Link header', async ({
  request,
}) => {
  for (const [path, twin] of [
    ['/', '/index.md'],
    ['/about', '/about.md'],
    ['/blog', '/blog.md'],
    ['/blog/introducing-the-new-shramko.dev', undefined],
    ['/snippets/debounce', undefined],
    ['/quizlet-list/to/anki', undefined],
  ] as const) {
    const url = twin ?? `${path}.md`;
    const page = await request.get(path);
    expect(page.headers()['link'], path).toBe(alternate(url));
    expect((await request.get(url)).status(), url).toBe(200);
  }

  for (const path of ['/bookmarks', '/blog/category/react']) {
    expect((await request.get(path)).headers()['link'], path).toBeUndefined();
  }
  expect((await request.get('/blog/react-useref.md')).headers()['link']).toBe(
    `<${origin}/blog/react-useref>; rel="canonical"`,
  );
});

test('agents: every Markdown link in llms.txt resolves', async ({
  request,
}) => {
  const llms = await (await request.get('/llms.txt')).text();
  const paths = [
    ...llms.matchAll(/\]\(https:\/\/shramko\.dev(\S+\.md)\): /g),
  ].map(([, path]) => path!);
  expect(paths.length).toBeGreaterThan(80);

  for (let index = 0; index < paths.length; index += 10) {
    await Promise.all(
      paths.slice(index, index + 10).map(async (path) => {
        const response = await request.get(path);
        expect(response.status(), path).toBe(200);
        expect(response.headers()['content-type'], path).toMatch(
          /^text\/markdown/,
        );
      }),
    );
  }
});
