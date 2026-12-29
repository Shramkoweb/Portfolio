import { readFileSync } from 'node:fs';

import { expect, test } from '@playwright/test';

// What the production server answers outside the page itself. Every
// expectation is written out here, not derived from next.config.js or
// middleware.ts: a value lost there has to fail here.

const post = '/blog/react-useref';

for (const [source, destination] of [
  ['/blog/category/clean%20code', '/blog/category/clean-code'],
  ['/blog/category/habits', '/blog/category/productivity'],
  ['/blog/category/certifications', '/blog/category/tutorial'],
  ['/blog/category/useful-resources', '/blog/category/tools'],
  ['/blog/category/jamstack', '/blog/category/astro'],
  ['/snippets/bem-classes', '/snippets/common-css-classes'],
  ['/static/serhii-shramko-resume.pdf', '/static/serhii_shramko_frontend.pdf'],
  ['/rebookmark', '/'],
  [`${post}/`, post],
]) {
  test(`${source} redirects permanently to a live page`, async ({
    request,
  }) => {
    const response = await request.get(source, { maxRedirects: 0 });
    expect(response.status()).toBe(308);
    expect(response.headers().location).toBe(destination);
    const target = await request.get(destination, { maxRedirects: 0 });
    expect(target.status()).toBe(200);
  });
}

for (const [kind, path, status] of [
  ['page', post, 200],
  ['missing page', '/missing-page', 404],
  ['API response', '/api/views/missing-slug', 404],
  ['Markdown', `${post}.md`, 200],
  ['static file', '/static/images/twittersite.png', 200],
] as const) {
  test(`security headers: ${kind}`, async ({ request }) => {
    const response = await request.get(path);
    expect(response.status()).toBe(status);
    const headers = response.headers();
    expect(headers).toMatchObject({
      'x-frame-options': 'DENY',
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'strict-origin-when-cross-origin',
      'strict-transport-security':
        'max-age=31536000; includeSubDomains; preload',
      'permissions-policy': 'camera=(), microphone=(), geolocation=()',
      'cross-origin-opener-policy': 'same-origin',
      'x-dns-prefetch-control': 'on',
      'x-xss-protection': '0',
    });
    expect(headers).not.toHaveProperty('x-powered-by');
    // The whole policy: a widened directive is as much a regression as a
    // lost one.
    expect(
      headers['content-security-policy']
        .split(';')
        .map((directive) => directive.trim())
        .filter(Boolean),
    ).toEqual([
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data:",
      "connect-src 'self'",
      "font-src 'self'",
      "worker-src 'self'",
      "media-src 'self'",
      "object-src 'none'",
      "base-uri 'none'",
      "form-action 'self'",
      "frame-ancestors 'none'",
      'upgrade-insecure-requests',
    ]);
  });
}

test.describe('crawlers', () => {
  const trainingCrawler = { 'user-agent': 'GPTBot/1.2' };

  for (const path of ['/', post, `${post}.md`, '/api/views', '/llms.txt']) {
    test(`a training crawler is refused ${path}`, async ({ request }) => {
      const response = await request.get(path, { headers: trainingCrawler });
      expect(response.status()).toBe(403);
      expect(await response.text()).toBe(
        'Automated AI training and scraping crawlers are not permitted on this site.\n',
      );
      expect(response.headers()).toMatchObject({
        'cache-control': 'no-store',
        'x-robots-tag': 'noindex, noai, noimageai',
      });
    });
  }

  // They have to be able to read the policy that refuses them.
  for (const path of ['/robots.txt', '/sitemap.xml', '/feed.xml']) {
    test(`a training crawler can read ${path}`, async ({ request }) => {
      const response = await request.get(path, { headers: trainingCrawler });
      expect(response.status()).toBe(200);
    });
  }

  test('search and user-directed agents are served', async ({ request }) => {
    const agents = (
      JSON.parse(
        readFileSync('lib/bot-blocklist/user-agents.fixture.json', 'utf8'),
      ) as { name: string; userAgent: string; blocked: boolean }[]
    ).filter(({ blocked }) => !blocked);
    expect(agents).not.toHaveLength(0);
    for (const { name, userAgent } of agents) {
      const response = await request.get(post, {
        headers: { 'user-agent': userAgent },
      });
      expect(response.status(), name).toBe(200);
    }
  });
});

test.describe('API errors', () => {
  const json = { 'content-type': 'application/json' };
  const sameOrigin = { ...json, 'sec-fetch-site': 'same-origin' };
  const heart = '{"type":"heart"}';

  // The database is unreachable here (playwright.config.ts), so every request
  // that gets as far as reading or writing ends in a 500.
  for (const [name, method, path, status, message, options = {}] of [
    ['unknown slug', 'GET', '/api/views/nope', 404, 'Unknown slug'],
    ['unknown slug', 'POST', '/api/reactions/nope', 404, 'Unknown slug'],
    [
      'cache-busting query',
      'GET',
      '/api/views/debounce?x=1',
      400,
      'Unexpected query parameter',
    ],
    [
      'wrong method',
      'DELETE',
      '/api/views/debounce',
      405,
      'Method not allowed',
    ],
    ['wrong method', 'POST', '/api/views', 405, 'Method not allowed'],
    ['wrong method', 'POST', '/api/dashboard', 405, 'Method not allowed'],
    ['wrong method', 'POST', '/api/github', 405, 'Method not allowed'],
    [
      'cross-site view',
      'POST',
      '/api/views/debounce',
      403,
      'Forbidden',
      { headers: { 'sec-fetch-site': 'cross-site' } },
    ],
    [
      'cross-site reaction',
      'POST',
      '/api/reactions/debounce',
      403,
      'Forbidden',
      { headers: { ...json, 'sec-fetch-site': 'cross-site' }, data: heart },
    ],
    [
      'reaction that is not JSON',
      'POST',
      '/api/reactions/debounce',
      415,
      'Unsupported Media Type',
      { headers: { ...sameOrigin, 'content-type': 'text/plain' }, data: heart },
    ],
    [
      'unknown reaction',
      'POST',
      '/api/reactions/debounce',
      400,
      'Invalid reaction type',
      { headers: sameOrigin, data: '{"type":"clap"}' },
    ],
    ['storage failure', 'GET', '/api/views', 500, 'Internal Server Error'],
    [
      'storage failure',
      'POST',
      '/api/reactions/debounce',
      500,
      'Internal Server Error',
      { headers: sameOrigin, data: heart },
    ],
  ] as [string, string, string, number, string, object?][]) {
    test(`${status} for ${method} ${path}: ${name}`, async ({ request }) => {
      const response = await request.fetch(path, { method, ...options });
      expect(response.status()).toBe(status);
      expect(await response.json()).toEqual({ error: { message } });
      // A shared cache must never keep an error.
      expect(response.headers()['cache-control'] ?? 'no-store').toBe(
        'no-store',
      );
    });
  }
});
