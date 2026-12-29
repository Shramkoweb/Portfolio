import { useEffect } from 'react';

/**
 * Sends an error that an error boundary caught to Sentry. It never reaches
 * window.onerror, which is where instrumentation-client.ts picks errors up.
 */
export function useErrorReport(error: unknown) {
  useEffect(() => {
    import('@/lib/sentry-client').then(
      ({ captureException }) => captureException(error),
      () => {},
    );
  }, [error]);
}
