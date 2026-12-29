'use client';

import NextError from 'next/error';
import { useEffect } from 'react';

// A render error caught here never reaches window.onerror, which is where
// instrumentation-client.ts picks errors up, so it is reported explicitly.
export default function GlobalError({ error }: { error: Error }) {
  useEffect(() => {
    import('@/lib/sentry-client').then(
      ({ captureException }) => captureException(error),
      () => {},
    );
  }, [error]);

  return (
    <html lang="en">
      {/* NextError sets its title through next/head, which does nothing here. */}
      <title>Application error</title>
      <body>
        {/* The App Router gives no status code here; 0 renders the generic message. */}
        <NextError statusCode={0} />
      </body>
    </html>
  );
}
