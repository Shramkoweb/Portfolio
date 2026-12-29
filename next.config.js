import { readdirSync, readFileSync } from 'node:fs';
import { sep } from 'node:path';

import { withSentryConfig } from '@sentry/nextjs/config';
import matter from 'gray-matter';

// 'unsafe-inline' is what statically prerendered App Router pages need: each
// document carries its own inline scripts with the RSC payload, so no fixed
// hash list covers them, and a nonce would force every page to render per
// request. Revisit when Next can emit documents without inline scripts
// (`experimental.externalBrowserRuntime` is the first step towards that).
// TODO(app-router): drop 'unsafe-eval' from production once pages/ is gone;
// only the Pages Router's MDXRemote evaluates code in the browser.
const isProduction = process.env.NODE_ENV === 'production';
const vercelAnalyticsDebugScript = 'https://va.vercel-scripts.com/';
const scriptSrc = isProduction
  ? `'self' 'unsafe-inline' 'unsafe-eval'`
  : `'self' 'unsafe-eval' 'unsafe-inline' ${vercelAnalyticsDebugScript}`;

// Only production uses the /relay tunnel (lib/sentry-client.ts); dev posts straight to the DSN host.
const sentryDsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
const connectSrc =
  isProduction || !sentryDsn ? `'self'` : `'self' ${new URL(sentryDsn).origin}`;

const ContentSecurityPolicy = `
    default-src 'self';
    script-src ${scriptSrc};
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

// Bundle published headings into the OG function; the MDX files aren't traced into it.
const ogContentTitles = ['_posts', '_snippets'].flatMap((directory) =>
  readdirSync(new URL(`./${directory}/`, import.meta.url))
    .filter((file) => file.endsWith('.md'))
    .map(
      (file) =>
        matter(
          readFileSync(
            new URL(`./${directory}/${file}`, import.meta.url),
            'utf8',
          ),
        ).data.heading,
    ),
);

const MARKDOWN_ELEMENT = '(?:.*,)?\\s*text/markdown\\s*';

// Any explicit q below 1 falls back to HTML; agents that want Markdown send it unweighted.
const markdownNegotiation = {
  has: [
    {
      type: 'header',
      key: 'accept',
      value: `${MARKDOWN_ELEMENT}(?:[;,].*)?`,
    },
  ],
  missing: [
    {
      type: 'header',
      key: 'accept',
      value: `${MARKDOWN_ELEMENT};[^,]*\\bq\\s*=\\s*0(?:\\.\\d{0,3})?\\s*(?:[;,].*)?`,
    },
  ],
};

// The `.md` rule must come first: `/blog/:slug` also matches `/blog/x.md`.
const markdownRewrites = ['blog', 'snippets'].flatMap((type) => [
  {
    source: `/${type}/:slug.md`,
    destination: `/api/markdown/${type}/:slug`,
  },
  {
    source: `/${type}/:slug`,
    ...markdownNegotiation,
    destination: `/api/markdown/${type}/:slug`,
  },
]);

// Project pages are TSX, so their Markdown twins are static files in public/.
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

// Static files miss the headers the blog's Markdown route sets: the canonical
// keeps the .md out of search results, Vary keeps caches from mixing formats.
const projectMarkdownHeaders = projectMarkdownPaths.flatMap((path) => [
  { source: path, headers: [{ key: 'Vary', value: 'Accept' }] },
  {
    source: `${path}.md`,
    headers: [
      { key: 'Link', value: `<https://shramko.dev${path}>; rel="canonical"` },
    ],
  },
]);

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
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
      // Next imports this unconditionally, independently of browserslist.
      '../build/polyfills/polyfill-module': './lib/browser-polyfills.ts',
    },
  },
  experimental: {
    optimizePackageImports: ['lucide-react', 'swr'],
    // true inlines a per-page bootstrap script that the hash-based CSP blocks, so pages never hydrate
    turbopackSharedRuntime: false,
    // Dev MDX output carries source positions that production lacks, so the default 128 kB limit misfires there.
    ...(!isProduction && { largePageDataBytes: 256_000 }),
  },
  outputFileTracingIncludes: {
    '/api/markdown/**': ['./_posts/*.md', './_snippets/*.md'],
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
    ];
  },
};

const sentryBuildOptions = {
  silent: !process.env.CI,
  telemetry: false,
  // Injecting the release changes client chunk hashes on every deploy; lib/sentry-client.ts reads it from <html>.
  release: { inject: false },
  // The hook only covers App Router navigations.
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
