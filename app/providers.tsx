'use client';

import { ThemeProvider } from 'next-themes';
import dynamic from 'next/dynamic';
import type { PropsWithChildren } from 'react';
import { SWRConfig } from 'swr';

const Analytics = dynamic(
  () => import('@vercel/analytics/next').then((m) => m.Analytics),
  { ssr: false },
);

export function Providers({ children }: PropsWithChildren) {
  return (
    <ThemeProvider attribute="class">
      <SWRConfig
        value={{
          revalidateOnFocus: false,
          revalidateOnReconnect: false,
          dedupingInterval: 60000,
        }}
      >
        {children}
        <Analytics />
      </SWRConfig>
    </ThemeProvider>
  );
}
