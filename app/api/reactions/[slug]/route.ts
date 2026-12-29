import { apiRoute, json, jsonError, NO_STORE } from '@/lib/api/route';
import {
  validateSlugRouteRequest,
  type SlugContext,
} from '@/lib/api/slug-route';
import prisma from '@/lib/prisma';
import { isSameOriginRequest, isJsonRequest } from '@/lib/same-origin';
import {
  isValidReactionType,
  type ReactionsResponse,
  type ReactionType,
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

const handler = apiRoute<SlugContext>(
  async (request, context, body) => {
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

    if (!isSameOriginRequest(request)) {
      return jsonError(403, 'Forbidden', NO_STORE);
    }

    if (!isJsonRequest(request)) {
      return jsonError(415, 'Unsupported Media Type', NO_STORE);
    }

    const { type } = (body ?? {}) as { type?: string };

    if (!type || !isValidReactionType(type)) {
      return jsonError(400, 'Invalid reaction type', NO_STORE);
    }

    // Not a transaction: when a query times out inside one, the pg adapter hands
    // the connection back to the pool while it is still busy.
    await prisma.reactions.upsert({
      where: { slug_type: { slug, type } },
      create: { slug, type, count: 1 },
      update: { count: { increment: 1 } },
    });
    const reactions = await prisma.reactions.findMany({
      where: { slug },
      select: reactionSelect,
    });

    return json(toReactions(reactions), { headers: NO_STORE });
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
