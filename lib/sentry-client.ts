import * as Sentry from '@sentry/nextjs';

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  // app/layout.tsx puts both on <html>. Vercel exposes the environment to the
  // browser only under a project setting.
  environment:
    document.documentElement.dataset.environment ?? process.env.NODE_ENV,
  // Inlining the build timestamp would change this chunk's hash on every deploy.
  release: document.documentElement.dataset.release,
  // Fixed, not `true`: middleware.ts has to exclude it, and instrumentation.ts serves it.
  tunnel:
    process.env.NODE_ENV === 'production' ? { path: '/relay' } : undefined,
  tracesSampleRate: 0,
  dataCollection: { userInfo: false, cookies: false },
  debug: false,
  ignoreErrors: [
    // iOS Safari WebKit errors
    "undefined is not an object (evaluating 'window.webkit.messageHandlers')",
    /webkit\.messageHandlers/,

    // Browser extension errors
    'ResizeObserver loop limit exceeded',
  ],

  denyUrls: [
    // Browser extensions
    /^chrome-extension:\/\//i,
    /^moz-extension:\/\//i,
    /^safari-extension:\/\//i,
    /^safari-web-extension:\/\//i,
    // Google Translate proxy
    /translate\.goog/i,
  ],
});

export { captureException, captureMessage } from '@sentry/nextjs';
