import type { Metadata, Viewport } from 'next';
import type { PropsWithChildren } from 'react';

import { SiteShell } from '@/components/site-shell';
import { SITE_URL } from '@/lib/constants';

import { Providers } from './providers';

import '../styles/globals.css';

// Pages describe themselves with buildMetadata (lib/seo.ts); nothing else is
// inherited from here.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f9fafb' },
    { media: '(prefers-color-scheme: dark)', color: '#111111' },
  ],
};

export default function RootLayout({ children }: PropsWithChildren) {
  return (
    <html
      lang="en"
      data-release={process.env.APP_RELEASE_VERSION}
      data-environment={process.env.VERCEL_ENV}
      data-scroll-behavior="smooth"
      // next-themes sets the theme class before hydration.
      suppressHydrationWarning
    >
      <head>
        <link
          rel="alternate"
          type="application/rss+xml"
          title="Serhii Shramko's Blog"
          href={`${SITE_URL}/feed.xml`}
        />
        <link href="/static/favicons/favicon.ico" rel="shortcut icon" />
        {/* Manifests are fetched without cookies by default; Vercel's checkpoint then answers 429. */}
        <link
          href="/static/favicons/site.webmanifest"
          rel="manifest"
          crossOrigin="use-credentials"
        />
        <link
          href="/static/favicons/apple-touch-icon.png"
          rel="apple-touch-icon"
          sizes="180x180"
        />
        <link
          href="/static/favicons/favicon-32x32.png"
          rel="icon"
          sizes="32x32"
          type="image/png"
        />
        <link
          href="/static/favicons/favicon-16x16.png"
          rel="icon"
          sizes="16x16"
          type="image/png"
        />
        <link
          color="#4a9885"
          href="/static/favicons/safari-pinned-tab.svg"
          rel="mask-icon"
        />
        <meta
          content="/static/favicons/browserconfig.xml"
          name="msapplication-config"
        />
      </head>
      <body className="bg-gray-50 dark:bg-gray-900 text-black dark:text-white">
        <Providers>
          <SiteShell>{children}</SiteShell>
        </Providers>
      </body>
    </html>
  );
}
