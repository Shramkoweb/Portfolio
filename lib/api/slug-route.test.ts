/** @jest-environment node */
import { NextRequest } from 'next/server';

import { validateSlugRouteRequest } from '@/lib/api/slug-route';
import { isKnownSlug } from '@/lib/valid-slugs';

jest.mock('@/lib/valid-slugs', () => ({
  isKnownSlug: jest.fn(),
}));

const mockIsKnownSlug = jest.mocked(isKnownSlug);

function validate({
  method = 'GET',
  slug = 'test-post',
  search = '',
}: { method?: string; slug?: string | string[]; search?: string } = {}) {
  return validateSlugRouteRequest(
    new NextRequest(`https://shramko.dev/api/views/${String(slug)}${search}`, {
      method,
    }),
    { params: Promise.resolve({ slug: slug as string }) },
  );
}

async function expectRejection(
  result: string | Response,
  status: number,
  message: string,
) {
  if (typeof result === 'string') throw new Error(`accepted ${result}`);
  expect(result.status).toBe(status);
  expect(await result.json()).toEqual({ error: { message } });
  return result.headers;
}

describe('validateSlugRouteRequest', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockIsKnownSlug.mockResolvedValue(true);
  });

  it('returns a known slug', async () => {
    await expect(validate()).resolves.toBe('test-post');

    expect(mockIsKnownSlug).toHaveBeenCalledWith('test-post');
  });

  it('rejects unsupported methods and advertises the allowed methods', async () => {
    const headers = await expectRejection(
      await validate({ method: 'PUT' }),
      405,
      'Method not allowed',
    );

    expect(headers.get('Allow')).toBe('GET, POST');
    expect(mockIsKnownSlug).not.toHaveBeenCalled();
  });

  it('rejects unknown or malformed slugs before checking extra parameters', async () => {
    mockIsKnownSlug.mockResolvedValue(false);

    const headers = await expectRejection(
      await validate({ slug: ['test-post', 'other'], search: '?extra=value' }),
      404,
      'Unknown slug',
    );

    expect(headers.get('Cache-Control')).toBe('no-store');
  });

  it('rejects unexpected query parameters after validating the slug', async () => {
    const headers = await expectRejection(
      await validate({ search: '?extra=value' }),
      400,
      'Unexpected query parameter',
    );

    expect(headers.get('Cache-Control')).toBe('no-store');
  });

  it('lets the route parameter win over a slug in the query string', async () => {
    await expect(validate({ search: '?slug=other' })).resolves.toBe(
      'test-post',
    );
  });
});
