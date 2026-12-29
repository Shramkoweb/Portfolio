import type { NextRequest } from 'next/server';

import { jsonError } from '@/lib/api/route';
import { isKnownSlug } from '@/lib/valid-slugs';

export type SlugContext = { params: Promise<{ slug: string }> };

export const NO_STORE = { 'Cache-Control': 'no-store' };

/** Resolves to the slug, or to the response that rejects the request. */
export async function validateSlugRouteRequest(
  request: NextRequest,
  { params }: SlugContext,
): Promise<string | Response> {
  if (request.method !== 'GET' && request.method !== 'POST') {
    return jsonError(405, 'Method not allowed', { Allow: 'GET, POST' });
  }

  const { slug } = await params;
  if (!(await isKnownSlug(slug))) {
    return jsonError(404, 'Unknown slug', NO_STORE);
  }

  // `?slug=` never counted as unexpected: the route parameter overrides it.
  if ([...request.nextUrl.searchParams.keys()].some((key) => key !== 'slug')) {
    return jsonError(400, 'Unexpected query parameter', NO_STORE);
  }

  return slug;
}
