'use client';

import NextError from 'next/error';

import { useErrorReport } from '@/lib/use-error-report';

// Only for errors in the root layout; app/error.tsx answers for the pages.
export default function GlobalError({ error }: { error: unknown }) {
  useErrorReport(error);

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
