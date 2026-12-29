import { createHash } from 'node:crypto';

import type { NextRequest } from 'next/server';

const MAX_BODY_BYTES = 1024 * 1024;

class BodyError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

async function parseBody(request: Request): Promise<unknown> {
  const tooLarge = new BodyError(413, 'Body exceeded 1mb limit');
  if (Number(request.headers.get('content-length')) > MAX_BODY_BYTES) {
    throw tooLarge;
  }
  const bytes = await request.arrayBuffer();
  if (bytes.byteLength > MAX_BODY_BYTES) throw tooLarge;

  const contentType = request.headers.get('content-type') ?? '';
  const charset = /;\s*charset="?([^";\s]+)/i.exec(contentType)?.[1];
  let decoded: string;
  try {
    decoded = new TextDecoder(charset).decode(bytes);
  } catch {
    throw new BodyError(400, 'Invalid body');
  }

  const type = contentType.split(';')[0].trim().toLowerCase();
  if (type !== 'application/json' && type !== 'application/ld+json') {
    return decoded;
  }
  try {
    return decoded ? JSON.parse(decoded) : {};
  } catch {
    throw new BodyError(400, 'Invalid JSON');
  }
}

function isFresh(request: Request, etag: string): boolean {
  if (request.headers.get('cache-control')?.includes('no-cache')) return false;
  const candidates = request.headers.get('if-none-match')?.split(',') ?? [];
  return candidates
    .map((candidate) => candidate.trim().replace(/^W\//, ''))
    .some((candidate) => candidate === '*' || candidate === etag);
}

async function withEtag(
  request: Request,
  response: Response,
): Promise<Response> {
  if (!response.body) return response;

  const { status, headers } = response;
  const body = await response.arrayBuffer();
  const hash = createHash('sha1').update(Buffer.from(body)).digest('base64url');
  const etag = `"${hash}"`;
  headers.set('ETag', etag);
  return isFresh(request, etag)
    ? new Response(null, { status: 304, headers })
    : new Response(body, { status, headers });
}

type Handler<Context> = (
  request: NextRequest,
  context: Context,
  body: unknown,
) => Response | Promise<Response>;

/**
 * Adds what Pages Router API routes did for every request and Route Handlers
 * do not: a malformed or oversized body is refused before the handler sees the
 * request, and responses carry an ETag, so feed readers and agents that poll
 * get a 304. Export the result under every HTTP method the handler answers:
 * for a missing one Next sends its own empty 405.
 */
export function apiRoute<Context>(
  handler: Handler<Context>,
  { bodyParser = true } = {},
) {
  return async (request: NextRequest, context: Context): Promise<Response> => {
    let body: unknown;
    try {
      if (bodyParser) body = await parseBody(request);
    } catch (error) {
      if (!(error instanceof BodyError)) throw error;
      // Encoded, because a string body would add a Content-Type.
      return new Response(new TextEncoder().encode(error.message), {
        status: error.status,
      });
    }
    return withEtag(request, await handler(request, context, body));
  };
}

export function json(
  data: unknown,
  { status = 200, headers }: { status?: number; headers?: HeadersInit } = {},
): Response {
  const response = Response.json(data, { status, headers });
  response.headers.set('Content-Type', 'application/json; charset=utf-8');
  return response;
}

export function jsonError(
  status: number,
  message: string,
  headers?: HeadersInit,
): Response {
  return json({ error: { message } }, { status, headers });
}

export function text(
  status: number,
  body: string,
  headers?: HeadersInit,
): Response {
  const response = new Response(body, { status, headers });
  response.headers.set('Content-Type', 'text/plain; charset=utf-8');
  return response;
}
