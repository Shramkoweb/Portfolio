import { useEffect } from 'react';

export function useErrorReport(error: unknown) {
  useEffect(() => {
    import('@/lib/sentry-client').then(
      ({ captureException }) => captureException(error),
      () => {},
    );
  }, [error]);
}
