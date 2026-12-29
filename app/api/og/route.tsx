import { readFileSync } from 'node:fs';
import path from 'node:path';

import { ImageResponse } from '@vercel/og';
import type { NextRequest } from 'next/server';

import { apiRoute, NO_STORE, reportApiError, text } from '@/lib/api/route';
import { categoryToSeoData } from '@/lib/utils';

const MAX_TITLE_LENGTH = 100;
const inlinedBackground = `data:image/jpeg;base64,${readFileSync(
  path.join(process.cwd(), 'public/static/images/og-background.jpg'),
).toString('base64')}`;
const REVALIDATE_HOURLY_IN_BROWSER_KEEP_UNTIL_DEPLOY_ON_CDN =
  'public, no-transform, max-age=3600, s-maxage=31536000';
const allowedTitles = new Set<string>([
  'Serhii Shramko',
  'About | Serhii Shramko',
  'Developer Bookmarks & Open Source | Serhii Shramko',
  'Software Engineering Blog | Serhii Shramko',
  'Learning | Serhii Shramko',
  '404 | Serhii Shramko',
  'JavaScript, TypeScript, React & CSS Code Snippets | Serhii Shramko',
  'Gear | Serhii Shramko',
  'Dashboard | Serhii Shramko',
  ...Object.values(categoryToSeoData).map(({ title }) => title),
  ...JSON.parse(process.env.OG_CONTENT_TITLES ?? '[]'),
]);

async function renderOg(request: NextRequest): Promise<Response> {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return text(405, 'Method not allowed', { Allow: 'GET, HEAD', ...NO_STORE });
  }

  const { searchParams } = request.nextUrl;
  if (
    [...searchParams.keys()].some((key) => key !== 'title') ||
    searchParams.getAll('title').length > 1
  ) {
    return text(400, 'Invalid query parameters', NO_STORE);
  }
  const rawTitle = searchParams.get('title') ?? 'Serhii Shramko';
  if (!allowedTitles.has(rawTitle)) {
    return text(404, 'Unknown title', NO_STORE);
  }

  const title =
    rawTitle.length > MAX_TITLE_LENGTH
      ? `${rawTitle.slice(0, MAX_TITLE_LENGTH)}…`
      : rawTitle;

  const image = new ImageResponse(
    <div
      style={{
        height: '100%',
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        justifyContent: 'center',
        backgroundColor: '#000',
        backgroundImage: `url(${inlinedBackground})`,
        backgroundSize: '100% 100%',
        padding: '60px 80px',
      }}
    >
      <div
        style={{
          fontSize: 60,
          fontWeight: 700,
          color: '#fff',
          lineHeight: 1.2,
          maxWidth: '80%',
        }}
      >
        {title}
      </div>
      <div
        style={{
          fontSize: 28,
          color: '#9ca3af',
          marginTop: 24,
        }}
      >
        shramko.dev
      </div>
    </div>,
    {
      width: 1200,
      height: 630,
      headers: {
        'cache-control': REVALIDATE_HOURLY_IN_BROWSER_KEEP_UNTIL_DEPLOY_ON_CDN,
      },
    },
  );

  let body: ArrayBuffer;
  try {
    body = await image.arrayBuffer();
  } catch (error) {
    reportApiError(error, request);
    return text(500, 'Internal Server Error', NO_STORE);
  }

  return new Response(request.method === 'HEAD' ? null : body, {
    headers: image.headers,
  });
}

const handler = apiRoute(renderOg, { bodyParser: false });

export {
  handler as DELETE,
  handler as GET,
  handler as HEAD,
  handler as OPTIONS,
  handler as PATCH,
  handler as POST,
  handler as PUT,
};
