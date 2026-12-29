import { apiRoute, json, jsonError, NO_STORE } from '@/lib/api/route';
import {
  validateSlugRouteRequest,
  type SlugContext,
} from '@/lib/api/slug-route';
import prisma from '@/lib/prisma';
import { isSameOriginRequest } from '@/lib/same-origin';

const handler = apiRoute<SlugContext>(
  async (request, context) => {
    const slug = await validateSlugRouteRequest(request, context);
    if (slug instanceof Response) return slug;

    if (request.method === 'GET') {
      const views = await prisma.views.findUnique({
        where: { slug },
        select: { count: true },
      });

      return json(
        { total: Number(views?.count ?? 0) },
        {
          headers: {
            'Cache-Control':
              's-maxage=60, stale-while-revalidate=120, stale-if-error=86400',
          },
        },
      );
    }

    if (!isSameOriginRequest(request)) {
      return jsonError(403, 'Forbidden', NO_STORE);
    }

    const views = await prisma.views.upsert({
      where: { slug },
      create: { slug },
      update: { count: { increment: 1 } },
      select: { count: true },
    });

    return json({ total: Number(views.count) }, { headers: NO_STORE });
  },
  { errorHeaders: NO_STORE },
);

export {
  handler as DELETE,
  handler as GET,
  handler as HEAD,
  handler as OPTIONS,
  handler as PATCH,
  handler as POST,
  handler as PUT,
};
