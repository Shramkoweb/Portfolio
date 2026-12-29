import type { NextRequest } from 'next/server';

import { apiRoute, json, jsonError, reportApiError } from '@/lib/api/route';
import { fetchGitHubStats } from '@/lib/github';
import prisma from '@/lib/prisma';

const handler = apiRoute(async (request: NextRequest) => {
  if (request.method !== 'GET') {
    return jsonError(405, 'Method not allowed');
  }

  const [viewsResult, github] = await Promise.allSettled([
    prisma.views.aggregate({ _sum: { count: true } }),
    fetchGitHubStats(),
  ]);

  for (const result of [viewsResult, github]) {
    if (result.status === 'rejected') reportApiError(result.reason, request);
  }

  const views =
    viewsResult.status === 'fulfilled' ? viewsResult.value._sum.count : 0;
  const gh =
    github.status === 'fulfilled' ? github.value : { stars: 0, followers: 0 };

  const allSucceeded =
    viewsResult.status === 'fulfilled' && github.status === 'fulfilled';

  return json(
    {
      totalViews: Number(views ?? 0),
      stars: gh.stars,
      followers: gh.followers,
    },
    {
      headers: {
        'Cache-Control': allSucceeded
          ? 's-maxage=300, stale-while-revalidate=3600'
          : 's-maxage=30, stale-while-revalidate=60',
      },
    },
  );
});

export {
  handler as DELETE,
  handler as GET,
  handler as HEAD,
  handler as OPTIONS,
  handler as PATCH,
  handler as POST,
  handler as PUT,
};
