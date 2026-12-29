'use client';

import { useEffect } from 'react';

function referrerTag() {
  if (!document.referrer) return 'direct';
  const { origin, pathname } = new URL(document.referrer);
  return origin + pathname;
}

/** Reports a 404 to Sentry once the page is shown. Renders nothing. */
export function NotFoundReport() {
  useEffect(() => {
    const tags = {
      path: window.location.pathname,
      referrer: referrerTag(),
    };

    import('@/lib/sentry-client').then(
      ({ captureMessage }) =>
        captureMessage('404 not found', {
          level: 'info',
          fingerprint: ['404'],
          tags,
        }),
      () => {},
    );
  }, []);

  return null;
}
