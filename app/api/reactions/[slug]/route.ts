import { apiRoute, json, jsonError } from '@/lib/api/route';
import {
  NO_STORE,
  validateSlugRouteRequest,
  type SlugContext,
} from '@/lib/api/slug-route';
import prisma from '@/lib/prisma';
import { isCrossSiteRequest, isJsonRequest } from '@/lib/same-origin';
import {
  isValidReactionType,
  ReactionsResponse,
  ReactionType,
  VALID_REACTION_TYPES,
} from '@/lib/types';

const reactionSelect = { type: true, count: true } as const;

function toReactions(
  rows: { type: string; count: bigint }[],
): ReactionsResponse {
  const counts = new Map(rows.map((row) => [row.type, Number(row.count)]));

  return {
    reactions: Object.fromEntries(
      VALID_REACTION_TYPES.map((type) => [type, counts.get(type) ?? 0]),
    ) as Record<ReactionType, number>,
  };
}

const handler = apiRoute<SlugContext>(async (request, context, body) => {
  try {
    const slug = await validateSlugRouteRequest(request, context);
    if (slug instanceof Response) return slug;

    if (request.method === 'GET') {
      const reactions = await prisma.reactions.findMany({
        where: { slug },
        select: reactionSelect,
      });

      return json(toReactions(reactions), {
        headers: { 'Cache-Control': 's-maxage=60, stale-while-revalidate=120' },
      });
    }

    if (isCrossSiteRequest(request)) {
      return jsonError(403, 'Forbidden', NO_STORE);
    }

    if (!isJsonRequest(request)) {
      return jsonError(415, 'Unsupported Media Type', NO_STORE);
    }

    const { type } = (body ?? {}) as { type?: string };

    if (!type || !isValidReactionType(type)) {
      return jsonError(400, 'Invalid reaction type', NO_STORE);
    }

    const [, reactions] = await prisma.$transaction([
      prisma.reactions.upsert({
        where: { slug_type: { slug, type } },
        create: { slug, type, count: 1 },
        update: { count: { increment: 1 } },
      }),
      prisma.reactions.findMany({
        where: { slug },
        select: reactionSelect,
      }),
    ]);

    return json(toReactions(reactions), { headers: NO_STORE });
  } catch {
    return jsonError(500, 'Internal Server Error', NO_STORE);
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
