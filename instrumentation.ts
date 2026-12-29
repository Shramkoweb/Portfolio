import * as Sentry from '@sentry/nextjs';

export function register() {
  Sentry.init({
    dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
    // NODE_ENV is `production` in preview deployments too.
    environment: process.env.VERCEL_ENV ?? process.env.NODE_ENV,
    release: process.env.APP_RELEASE_VERSION,
    tracesSampleRate: 0.1,
    integrations: [Sentry.serveTunnelIntegration({ path: '/relay' })],
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: {
        request: { deny: ['x-forwarded-for', 'x-real-ip', 'x-vercel-'] },
      },
    },
    ignoreErrors: [
      'ECONNRESET',
      'ECONNREFUSED',
      'ETIMEDOUT',
      'UND_ERR_CONNECT_TIMEOUT',
    ],
    beforeSend(event) {
      if (!event.exception?.values?.some((e) => e.stacktrace)) {
        return null;
      }
      return event;
    },
  });
}

export const onRequestError = Sentry.captureRequestError;
