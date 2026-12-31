import { readdirSync, readFileSync } from 'node:fs';
import { sep } from 'node:path';

import { withSentryConfig } from '@sentry/nextjs/config';

import { parseFrontmatter } from './lib/frontmatter.ts';

const isProduction = process.env.NODE_ENV === 'production';
const vercelAnalyticsDebugScript = 'https://va.vercel-scripts.com/';
const inlineScriptsOfPrerenderedPages = `'unsafe-inline'`;
const scriptSrc = isProduction
  ? `'self' ${inlineScriptsOfPrerenderedPages}`
  : `'self' 'unsafe-eval' ${inlineScriptsOfPrerenderedPages} ${vercelAnalyticsDebugScript}`;

const sentryDsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
const connectSrc =
  isProduction || !sentryDsn ? `'self'` : `'self' ${new URL(sentryDsn).origin}`;

const ContentSecurityPolicy = `
    default-src 'self';
    script-src ${scriptSrc};
    script-src-attr 'none';
    style-src 'self' 'unsafe-inline';
    img-src 'self' data:;
    connect-src ${connectSrc};
    font-src 'self';
    worker-src 'self';
    media-src 'self';
    object-src 'none';
    base-uri 'none';
    form-action 'self';
    frame-ancestors 'none';
    upgrade-insecure-requests;
`;

const securityHeaders = [
  {
    key: 'Content-Security-Policy',
    value: ContentSecurityPolicy.replace(/\s{2,}/g, ' ').trim(),
  },
  {
    key: 'X-Frame-Options',
    value: 'DENY',
  },
  {
    key: 'Referrer-Policy',
    value: 'strict-origin-when-cross-origin',
  },
  // Dev serves _clientMiddlewareManifest.js as JSON, which nosniff blocks: https://github.com/vercel/next.js/pull/92905
  ...(isProduction
    ? [{ key: 'X-Content-Type-Options', value: 'nosniff' }]
    : []),
  {
    key: 'X-DNS-Prefetch-Control',
    value: 'on',
  },
  {
    key: 'X-XSS-Protection',
    value: '0',
  },
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=31536000; includeSubDomains; preload',
  },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=()',
  },
  {
    key: 'Cross-Origin-Opener-Policy',
    value: 'same-origin',
  },
];

const ogContentTitles = ['_posts', '_snippets'].flatMap((directory) =>
  readdirSync(new URL(`./${directory}/`, import.meta.url))
    .filter((file) => file.endsWith('.md'))
    .map(
      (file) =>
        parseFrontmatter(
          readFileSync(
            new URL(`./${directory}/${file}`, import.meta.url),
            'utf8',
          ),
        ).data.heading,
    ),
);

const MARKDOWN_ELEMENT = '(?:.*,)?\\s*text/markdown\\s*';
const acceptsMarkdown = {
  type: 'header',
  key: 'accept',
  value: `${MARKDOWN_ELEMENT}(?:[;,].*)?`,
};

const markdownNegotiation = {
  has: [acceptsMarkdown],
  missing: [
    {
      type: 'header',
      key: 'accept',
      value: `${MARKDOWN_ELEMENT};[^,]*\\bq\\s*=\\s*0(?:\\.\\d{0,3})?\\s*(?:[;,].*)?`,
    },
  ],
};

const generatedMarkdownPages = [
  { source: '/', twin: '/index.md', destination: '/api/markdown/home' },
  ...['/about', '/blog', '/snippets', '/blog/:slug', '/snippets/:slug'].map(
    (source) => ({
      source,
      twin: `${source}.md`,
      destination: `/api/markdown${source}`,
    }),
  ),
];

const markdownRewrites = generatedMarkdownPages.flatMap(
  ({ source, twin, destination }) => [
    { source: twin, destination },
    { source, ...markdownNegotiation, destination },
  ],
);

const projectMarkdownPaths = readdirSync(
  new URL('./public/', import.meta.url),
  {
    recursive: true,
  },
)
  .filter((file) => file.endsWith('.md'))
  .map((file) => `/${file.slice(0, -'.md'.length).split(sep).join('/')}`);

const projectMarkdownRewrites = projectMarkdownPaths.map((path) => ({
  source: path,
  ...markdownNegotiation,
  destination: `${path}.md`,
}));

const projectMarkdownHeaders = projectMarkdownPaths.flatMap((path) => [
  { source: path, headers: [{ key: 'Vary', value: 'Accept' }] },
  {
    source: `${path}.md`,
    headers: [
      { key: 'Link', value: `<https://shramko.dev${path}>; rel="canonical"` },
    ],
  },
]);

const markdownAlternateHeaders = [
  ...generatedMarkdownPages,
  ...projectMarkdownPaths.map((path) => ({ source: path, twin: `${path}.md` })),
].map(({ source, twin }) => ({
  source: source.replace(':slug', ':slug((?!.+\\.md$)[^/]+)'),
  missing: [acceptsMarkdown],
  headers: [
    {
      key: 'Link',
      value: `<https://shramko.dev${twin}>; rel="alternate"; type="text/markdown"`,
    },
  ],
}));

/** @type {import('next').NextConfig} */
const nextConfig = {
  distDir: process.env.VISUAL_TEST === '1' ? '.next-visual' : '.next',
  poweredByHeader: false,
  turbopack: {
    rules: {
      '**/node_modules/@sentry/**/*.js': {
        condition: 'browser',
        loaders: ['./lib/scripts/sentry-client-loader.cjs'],
      },
    },
    resolveAlias: {
      '../build/polyfills/polyfill-module': './lib/browser-polyfills.ts',
    },
  },
  experimental: {
    optimizePackageImports: ['swr'],
  },
  rewrites: async () => {
    return {
      beforeFiles: [...markdownRewrites, ...projectMarkdownRewrites],
      afterFiles: [
        {
          source: '/og',
          destination: '/api/og',
        },
        {
          source: '/favicon.ico',
          destination: '/static/favicons/favicon.ico',
        },
        {
          source: '/feed.xml',
          destination: '/api/feed',
        },
      ],
    };
  },
  redirects: async () => {
    return [
      {
        source: '/blog/category/clean%20code',
        destination: '/blog/category/clean-code',
        permanent: true,
      },
      {
        source: '/snippets/bem-classes',
        destination: '/snippets/common-css-classes',
        permanent: true,
      },
      {
        source: '/static/serhii-shramko-resume.pdf',
        destination: '/static/serhii_shramko_frontend.pdf',
        permanent: true,
      },
      {
        source: '/blog/category/habits',
        destination: '/blog/category/productivity',
        permanent: true,
      },
      {
        source: '/blog/category/certifications',
        destination: '/blog/category/tutorial',
        permanent: true,
      },
      {
        source: '/blog/category/useful-resources',
        destination: '/blog/category/tools',
        permanent: true,
      },
      {
        source: '/blog/category/jamstack',
        destination: '/blog/category/astro',
        permanent: true,
      },
      {
        source: '/rebookmark',
        destination: '/',
        permanent: true,
      },
    ];
  },
  env: {
    OG_CONTENT_TITLES: JSON.stringify(ogContentTitles),
    APP_RELEASE_VERSION: new Date().valueOf().toString(),
  },
  images: {
    deviceSizes: [360, 640, 768, 1080, 1280, 1536, 1920, 2304],
    qualities: [75, 100],
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: securityHeaders,
      },
      ...projectMarkdownHeaders,
      ...markdownAlternateHeaders,
    ];
  },
};

const sentryBuildOptions = {
  silent: !process.env.CI,
  telemetry: false,
  release: { inject: false },
  suppressOnRouterTransitionStartWarning: true,
  bundleSizeOptimizations: {
    excludeDebugStatements: true,
    excludeReplayShadowDom: true,
    excludeReplayIframe: true,
    excludeReplayWorker: true,
  },
};

const nextConfigByEnv = {
  production: withSentryConfig(nextConfig, sentryBuildOptions),
  test: nextConfig,
  development: nextConfig,
};

export default nextConfigByEnv[process.env.NODE_ENV];
