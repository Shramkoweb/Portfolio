'use client';

import NextError from 'next/error';

import { useErrorReport } from '@/lib/use-error-report';

const UNKNOWN_STATUS = 0;

export default function GlobalError({ error }: { error: unknown }) {
  useErrorReport(error);

  return (
    <html lang="en">
      <title>Application error</title>
      <body>
        <NextError statusCode={UNKNOWN_STATUS} />
      </body>
    </html>
  );
}
