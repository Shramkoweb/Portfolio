import type { NextRequest } from 'next/server';

import { apiRoute, json, jsonError } from '@/lib/api/route';
import prisma from '@/lib/prisma';
import type { AllViewsResponse } from '@/lib/types';

const handler = apiRoute(async (request: NextRequest) => {
  if (request.method !== 'GET') {
    return jsonError(405, 'Method not allowed');
  }

  try {
    const allViews = await prisma.views.findMany({
      select: { slug: true, count: true },
    });

    const views: AllViewsResponse['views'] = {};
    for (const row of allViews) {
      views[row.slug] = Number(row.count);
    }

    return json(
      { views },
      {
        headers: {
          'Cache-Control':
            's-maxage=60, stale-while-revalidate=120, stale-if-error=86400',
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
