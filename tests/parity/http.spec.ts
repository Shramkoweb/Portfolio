import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

import { expect, test, type APIRequestContext } from '@playwright/test';

import { posts } from '../visual/routes';
import { RECORD } from './recording.mjs';
import { notFoundPages, pages, projectMarkdownPages } from './routes';
import { check } from './store';

type Probe = {
  path: string;
  method?: string;
  headers?: Record<string, string>;
  data?: string;
  // 'text' stores the body, 'hash' its digest; HTML documents are compared
  // structurally by html.spec.ts, so they store nothing here.
  body?: 'text' | 'hash';
  label?: string;
};

// Headers that describe one particular response or the server build rather
// than the site's behavior.
const VOLATILE_HEADERS = new Set([
  'date',
  'etag',
  'last-modified',
  'connection',
  'keep-alive',
  'transfer-encoding',
  'content-length',
  'content-encoding',
]);

// The App Router varies every document on its own request headers, in
// addition to whatever the site sets.
const ROUTER_VARY = new Set([
  'rsc',
  'next-router-state-tree',
  'next-router-prefetch',
  'next-router-segment-prefetch',
  'next-url',
]);

function normalizeHeaders(headers: Record<string, string>) {
  const normalized: Record<string, string> = {};
  for (const [name, value] of Object.entries(headers).sort(([a], [b]) =>
    a.localeCompare(b),
  )) {
    if (VOLATILE_HEADERS.has(name) || name.startsWith('x-nextjs-')) continue;
    if (name === 'vary') {
      const fields = value
        .split(',')
        .map((field) => field.trim().toLowerCase())
        .filter((field) => field && !ROUTER_VARY.has(field))
        .sort();
      if (fields.length) normalized[name] = fields.join(', ');
      continue;
    }
    normalized[name] = value;
  }
  return normalized;
}

async function probe(request: APIRequestContext, probes: Probe[]) {
  const results: Record<string, unknown> = {};
  for (const { path, method = 'GET', headers, data, body, label } of probes) {
    const response = await request.fetch(path, {
      method,
      headers,
      data,
      maxRedirects: 0,
    });
    // An HTML document embeds build-specific asset names; html.spec.ts
    // compares documents structurally instead.
    const isHtml = response.headers()['content-type']?.includes('text/html');
    const bytes = body && !isHtml ? await response.body() : null;
    const key =
      label ?? [method, path, JSON.stringify(headers ?? {})].join(' ');
    expect(results, `duplicate probe ${key}`).not.toHaveProperty([key]);
    results[key] = {
      status: response.status(),
      headers: normalizeHeaders(response.headers()),
      ...(bytes && body === 'text' && { body: bytes.toString('utf8') }),
      ...(bytes &&
        body === 'hash' && {
          bytes: bytes.length,
          sha256: createHash('sha256').update(bytes).digest('hex'),
        }),
    };
  }
  return results;
}

const post = '/blog/react-useref';
const dottedPost = '/blog/introducing-the-new-shramko.dev';
const snippet = '/snippets/debounce';
const title = encodeURIComponent('About | Serhii Shramko');
const json = { 'content-type': 'application/json' };

const userAgents = JSON.parse(
  readFileSync('lib/bot-blocklist/user-agents.fixture.json', 'utf8'),
) as { name: string; userAgent: string; blocked: boolean }[];
const blockedBot = userAgents.find(({ blocked }) => blocked)!;
const allowedBot = userAgents.find(({ blocked }) => !blocked)!;

const groups: Record<string, Probe[]> = {
  // Status, caching and security headers of every page.
  pages: [...pages, ...notFoundPages].map((path) => ({ path })),

  routing: [
    // Redirects from next.config.js.
    { path: '/blog/category/clean%20code' },
    { path: '/snippets/bem-classes' },
    { path: '/static/serhii-shramko-resume.pdf' },
    { path: '/blog/category/habits' },
    { path: '/blog/category/certifications' },
    { path: '/blog/category/useful-resources' },
    { path: '/blog/category/jamstack' },
    { path: '/rebookmark' },
    // Trailing slashes and case.
    { path: '/blog/' },
    { path: '/about/' },
    { path: `${post}/` },
    { path: '/About' },
    { path: '/blog/category/React' },
    { path: '/404' },
    { path: '/', method: 'HEAD' },
    { path: post, method: 'HEAD' },
    { path: '/', method: 'POST' },
    { path: '/?utm_source=parity' },
    { path: `${post}?utm_source=parity` },
  ],

  static: [
    { path: '/robots.txt', body: 'text' },
    { path: '/llms.txt', body: 'hash' },
    { path: '/llms-full.txt', body: 'hash' },
    { path: '/favicon.ico', body: 'hash' },
    { path: '/static/favicons/favicon.ico', body: 'hash' },
    { path: '/static/favicons/site.webmanifest', body: 'text' },
    { path: '/static/favicons/browserconfig.xml', body: 'text' },
    { path: '/static/serhii_shramko_frontend.pdf', body: 'hash' },
    { path: '/static/images/twittersite.png', body: 'hash' },
    { path: '/static/images/404.mp4', method: 'HEAD' },
    { path: '/static/missing.png' },
    {
      path: '/_next/image?url=%2Fstatic%2Fimages%2Ftwittersite.png&w=640&q=75',
      headers: { accept: 'image/webp' },
    },
    {
      path: '/_next/image?url=https%3A%2F%2Fexample.com%2Fa.png&w=640&q=75',
    },
  ],

  feed: [
    { path: '/feed.xml', body: 'text' },
    { path: '/api/feed', body: 'text' },
    { path: '/feed.xml', method: 'HEAD' },
  ],

  markdown: [
    ...[post, dottedPost, snippet].flatMap((path): Probe[] => [
      { path: `${path}.md`, body: 'text' },
      {
        path,
        headers: { accept: 'text/markdown, text/html;q=0.9, */*;q=0.8' },
        body: 'text',
      },
      {
        path: `/api/markdown${path}`,
        body: 'text',
      },
    ]),
    ...[
      'text/markdown',
      'text/markdown, text/html, */*',
      'text/markdown, text/html;q=0.9',
      'text/markdown;q=1.0',
      'text/markdown;q=0',
      'text/markdown;q=0.5',
      'text/html, text/markdown;q=0.1',
      'xtext/markdown',
      'text/markdownx',
      'text/html',
      '*/*',
    ].flatMap((accept): Probe[] =>
      [post, '/quizlet-list', '/blog'].map((path) => ({
        path,
        headers: { accept },
        label: `Accept: ${accept} ${path}`,
      })),
    ),
    { path: `${post}.md`, headers: { accept: 'text/markdown' } },
    { path: `${post}.md`, method: 'HEAD' },
    { path: `${post}.md`, method: 'POST' },
    { path: `${post}.md.md` },
    { path: '/blog/missing-post.md' },
    { path: '/blog/missing-post', headers: { accept: 'text/markdown' } },
    { path: '/snippets/missing-snippet.md' },
    { path: '/api/markdown/blog/missing-post', body: 'text' },
    { path: '/api/markdown/pages/react-useref', body: 'text' },
    { path: '/api/markdown/blog', body: 'text' },
    { path: '/api/markdown/blog/react-useref/extra' },
    { path: '/api/markdown/blog/react-useref', method: 'POST', body: 'text' },
    { path: '/api/markdown/blog/react-useref', method: 'HEAD' },
    { path: '/api/markdown/blog/..%2F..%2Fpackage', body: 'text' },
    ...projectMarkdownPages.flatMap((path): Probe[] => [
      { path: `${path}.md`, body: 'hash' },
      { path, headers: { accept: 'text/markdown' }, body: 'hash' },
      { path, headers: { accept: 'text/html' } },
    ]),
  ],

  og: ['/og', '/api/og'].flatMap((path): Probe[] => [
    { path, body: 'hash' },
    { path: `${path}?title=${title}`, body: 'hash' },
    {
      path: `${path}?title=${encodeURIComponent(posts[0]!.heading)}`,
      body: 'hash',
    },
    { path: `${path}?title=${title}`, method: 'HEAD' },
    { path: `${path}?title=untrusted`, body: 'text' },
    { path: `${path}?title=`, body: 'text' },
    { path: `${path}?title=${'a'.repeat(101)}`, body: 'text' },
    { path: `${path}?title=Serhii%20Shramko&title=untrusted`, body: 'text' },
    { path: `${path}?cacheBust=123`, body: 'text' },
    { path, method: 'POST', body: 'text' },
    { path, method: 'POST', headers: json, data: '{', body: 'text' },
    { path, method: 'DELETE', body: 'text' },
  ]),

  // The database is unreachable here, so these record validation, method and
  // origin handling, and how a storage failure is reported. Success paths are
  // covered by the Jest suite with a mocked client.
  api: [
    { path: '/api/views', body: 'text' },
    { path: '/api/views', method: 'POST', body: 'text' },
    { path: '/api/views', method: 'HEAD' },
    { path: '/api/views?cacheBust=1', body: 'text' },
    ...['/api/views', '/api/reactions'].flatMap((base): Probe[] => [
      { path: `${base}/react-useref`, body: 'text' },
      { path: `${base}/debounce`, body: 'text' },
      { path: `${base}/quizlet-page`, body: 'text' },
      { path: `${base}/missing-slug`, body: 'text' },
      { path: `${base}/${'a'.repeat(129)}`, body: 'text' },
      { path: `${base}/react-useref?cacheBust=1`, body: 'text' },
      { path: `${base}/react-useref?slug=debounce`, body: 'text' },
      { path: `${base}/missing-slug?cacheBust=1`, body: 'text' },
      { path: `${base}/react-useref`, method: 'PUT', body: 'text' },
      { path: `${base}/react-useref`, method: 'DELETE', body: 'text' },
      { path: `${base}/react-useref`, method: 'HEAD' },
      { path: `${base}/missing-slug`, method: 'POST', body: 'text' },
      {
        path: `${base}/react-useref`,
        method: 'POST',
        headers: { ...json, 'sec-fetch-site': 'cross-site' },
        data: '{"type":"heart"}',
        body: 'text',
      },
      {
        path: `${base}/react-useref`,
        method: 'POST',
        headers: { ...json, 'sec-fetch-site': 'same-site' },
        data: '{"type":"heart"}',
        body: 'text',
      },
      { path: `${base}/react-useref/extra`, body: 'text' },
    ]),
    {
      path: '/api/reactions/react-useref',
      method: 'POST',
      headers: {
        'content-type': 'text/plain',
        'sec-fetch-site': 'same-origin',
      },
      data: '{"type":"heart"}',
      body: 'text',
      label: 'reaction with a text/plain body',
    },
    {
      path: '/api/reactions/react-useref',
      method: 'POST',
      headers: { ...json, 'sec-fetch-site': 'same-origin' },
      data: '{"type":"clap"}',
      body: 'text',
      label: 'reaction with an unknown type',
    },
    {
      path: '/api/reactions/react-useref',
      method: 'POST',
      headers: { ...json, 'sec-fetch-site': 'same-origin' },
      data: '{}',
      body: 'text',
      label: 'reaction without a type',
    },
    {
      path: '/api/reactions/react-useref',
      method: 'POST',
      headers: { ...json, 'sec-fetch-site': 'same-origin' },
      data: '{"type":',
      body: 'text',
      label: 'reaction with malformed JSON',
    },
    {
      path: '/api/reactions/react-useref',
      method: 'POST',
      headers: { 'sec-fetch-site': 'same-origin' },
      body: 'text',
      label: 'reaction without a body',
    },
    { path: '/api/dashboard', method: 'POST', body: 'text' },
    { path: '/api/dashboard', method: 'HEAD' },
    { path: '/api/github', method: 'POST', body: 'text' },
    { path: '/api/github', method: 'HEAD' },
    { path: '/api/missing' },
    { path: '/api' },
  ],

  // Training crawlers get the policy response from the middleware everywhere
  // except the paths its matcher excludes.
  bots: [blockedBot, allowedBot].flatMap(({ name, userAgent }): Probe[] =>
    [
      '/',
      post,
      `${post}.md`,
      '/blog/missing-post',
      '/api/views',
      '/api/feed',
      '/feed.xml',
      '/robots.txt',
      '/sitemap.xml',
      '/favicon.ico',
      '/llms.txt',
      '/og',
      '/static/images/twittersite.png',
      '/relay',
    ].map((path) => ({
      path,
      headers: { 'user-agent': userAgent },
      label: `${name} ${path}`,
      ...(['/', post, '/blog/missing-post', '/og'].includes(path)
        ? {}
        : { body: 'hash' as const }),
    })),
  ),
};

for (const [group, probes] of Object.entries(groups)) {
  test(`responses: ${group}`, async ({ request }) => {
    test.setTimeout(300_000);
    check('http', group, await probe(request, probes));
  });
}

test('sitemap lists the same pages', async ({ request }) => {
  test.skip(RECORD, 'checks the site rather than recording it');
  const response = await request.get('/sitemap.xml');
  expect(response.status()).toBe(200);
  const locations = [
    ...(await response.text()).matchAll(/<loc>([^<]+)<\/loc>/g),
  ]
    .map(([, location]) => new URL(location!).pathname)
    .sort();
  expect(locations).toEqual([...pages].sort());
});
