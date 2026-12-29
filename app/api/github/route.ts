import type { NextRequest } from 'next/server';

import { apiRoute, json, jsonError } from '@/lib/api/route';
import { fetchGitHubStats } from '@/lib/github';

const handler = apiRoute(async (request: NextRequest) => {
  if (request.method !== 'GET') {
    return jsonError(405, 'Method not allowed');
  }

  try {
    const { stars, followers } = await fetchGitHubStats();

    return json(
      { stars, followers },
      {
        headers: {
          'Cache-Control': 's-maxage=3600, stale-while-revalidate=86400',
        },
      },
    );
  } catch {
    return jsonError(500, 'Internal Server Error');
  }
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
