import * as Sentry from '@sentry/nextjs';

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  environment:
    document.documentElement.dataset.environment ?? process.env.NODE_ENV,
  release: document.documentElement.dataset.release,
  tunnel:
    process.env.NODE_ENV === 'production' ? { path: '/relay' } : undefined,
  tracesSampleRate: 0,
  dataCollection: { userInfo: false, cookies: false },
  debug: false,
  ignoreErrors: [
    "undefined is not an object (evaluating 'window.webkit.messageHandlers')",
    /webkit\.messageHandlers/,

    'ResizeObserver loop limit exceeded',
  ],

  denyUrls: [
    /^chrome-extension:\/\//i,
    /^moz-extension:\/\//i,
    /^safari-extension:\/\//i,
    /^safari-web-extension:\/\//i,
    /translate\.goog/i,
  ],
});

export { captureException, captureMessage } from '@sentry/nextjs';
