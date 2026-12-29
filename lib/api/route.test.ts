/** @jest-environment node */
import { captureRequestError } from '@sentry/nextjs';
import { NextRequest } from 'next/server';

import { apiRoute, json } from '@/lib/api/route';

jest.mock('@sentry/nextjs');

const JSON_TYPE = { 'content-type': 'application/json' };

function send(
  handler: Parameters<typeof apiRoute>[0],
  init: ConstructorParameters<typeof NextRequest>[1] = {},
  options?: Parameters<typeof apiRoute>[1],
) {
  return apiRoute(handler, options)(
    new NextRequest('https://shramko.dev/api/test', init),
    undefined,
  );
}

describe('apiRoute request body', () => {
  const echo = jest.fn();

  beforeEach(() => {
    echo.mockImplementation((_request, _context, body) => json({ body }));
  });

  async function post(
    body?: BodyInit,
    headers: Record<string, string> = JSON_TYPE,
  ) {
    return send(echo, { method: 'POST', headers, body });
  }

  it.each([
    ['a JSON body', '{"a":1}', JSON_TYPE, { a: 1 }],
    ['an empty JSON body', '', JSON_TYPE, {}],
    ['a text body', '{', { 'content-type': 'text/plain' }, '{'],
    [
      'a JSON body in another charset',
      Buffer.from('{"a":1}', 'utf16le'),
      { 'content-type': 'application/json; charset=utf-16le' },
      { a: 1 },
    ],
  ])('hands %s to the handler', async (_name, body, headers, parsed) => {
    const response = await post(body, headers);

    expect(await response.json()).toEqual({ body: parsed });
  });

  it.each([
    [400, 'Invalid JSON', '{"a":', JSON_TYPE],
    [400, 'Invalid JSON', '{', { 'content-type': 'application/ld+json' }],
    [
      400,
      'Invalid body',
      '{}',
      { 'content-type': 'application/json; charset=nope' },
    ],
    [413, 'Body exceeded 1mb limit', 'a'.repeat(1024 * 1024 + 1), {}],
    [
      413,
      'Body exceeded 1mb limit',
      '',
      { 'content-length': String(1024 * 1024 + 1) },
    ],
  ])(
    'answers %i %s without calling the handler',
    async (status, message, body, headers) => {
      const response = await post(body, headers as Record<string, string>);

      expect(response.status).toBe(status);
      expect(await response.text()).toBe(message);
      expect(response.headers.get('Content-Type')).toBeNull();
      expect(echo).not.toHaveBeenCalled();
    },
  );

  it('leaves the body alone when the parser is off', async () => {
    const response = await send(
      echo,
      { method: 'POST', headers: JSON_TYPE, body: '{' },
      { bodyParser: false },
    );

    expect(response.status).toBe(200);
  });
});

describe('apiRoute conditional requests', () => {
  const handler = () =>
    json({ a: 1 }, { headers: { 'Cache-Control': 's-maxage=60' } });

  async function get(headers: HeadersInit = {}) {
    return send(handler, { headers });
  }

  it('answers 304 with the same headers when the ETag matches', async () => {
    const etag = (await get()).headers.get('ETag')!;

    for (const candidate of [etag, `W/${etag}`, `"other", ${etag}`, '*']) {
      const response = await get({ 'if-none-match': candidate });
      expect(response.status).toBe(304);
      expect(await response.text()).toBe('');
      expect(response.headers.get('ETag')).toBe(etag);
      expect(response.headers.get('Cache-Control')).toBe('s-maxage=60');
    }
  });

  it('sends the body when the ETag differs or the client forces a reload', async () => {
    const etag = (await get()).headers.get('ETag')!;

    for (const headers of <HeadersInit[]>[
      { 'if-none-match': '"other"' },
      { 'if-none-match': etag, 'cache-control': 'no-cache' },
    ]) {
      const response = await get(headers);
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ a: 1 });
    }
  });
});

describe('apiRoute errors', () => {
  it('reports what the handler throws and answers with a 500', async () => {
    const error = new Error('DB down');
    const response = await apiRoute(() => Promise.reject(error), {
      errorHeaders: { 'Cache-Control': 'no-store' },
    })(
      new NextRequest('https://shramko.dev/api/test?a=1', {
        headers: { 'user-agent': 'jest' },
      }),
      undefined,
    );

    expect(response.status).toBe(500);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(await response.json()).toEqual({
      error: { message: 'Internal Server Error' },
    });
    expect(captureRequestError).toHaveBeenCalledTimes(1);
    expect(captureRequestError).toHaveBeenCalledWith(
      error,
      {
        path: '/api/test?a=1',
        method: 'GET',
        headers: { 'user-agent': 'jest' },
      },
      expect.objectContaining({ routePath: '/api/test', routeType: 'route' }),
    );
  });

  it('does not report a response the handler chose to send', async () => {
    await send(() => json({}, { status: 404 }));

    expect(captureRequestError).not.toHaveBeenCalled();
  });
});
