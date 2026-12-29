/** @jest-environment node */
import * as route from '../../app/api/views/route';
import { createRequest } from '../helpers/api-mocks';

const mockFindMany = jest.fn();

jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: {
    views: {
      get findMany() {
        return mockFindMany;
      },
    },
  },
}));

function send(method: keyof typeof route = 'GET') {
  return route[method](createRequest('/api/views', { method }), undefined);
}

describe('API /api/views', () => {
  it.each(['POST', 'PUT', 'DELETE'] as const)(
    'returns 405 for %s',
    async (method) => {
      const response = await send(method);

      expect(mockFindMany).not.toHaveBeenCalled();
      expect(response.status).toBe(405);
      expect(await response.json()).toEqual({
        error: { message: 'Method not allowed' },
      });
    },
  );

  it('maps every row to a slug-keyed number map', async () => {
    mockFindMany.mockResolvedValue([
      { slug: 'a', count: 10n },
      { slug: 'b', count: 0n },
    ]);

    const response = await send();

    expect(mockFindMany).toHaveBeenCalledWith({
      select: { slug: true, count: true },
    });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ views: { a: 10, b: 0 } });
    expect(response.headers.get('Cache-Control')).toBe(
      's-maxage=60, stale-while-revalidate=86400, stale-if-error=86400',
    );
  });

  it('serialises BigInt counts, which JSON.stringify would reject', async () => {
    mockFindMany.mockResolvedValue([{ slug: 'a', count: 9007199254740993n }]);

    const response = await send();

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(typeof body.views.a).toBe('number');
  });

  it('returns an empty map when there are no rows', async () => {
    mockFindMany.mockResolvedValue([]);

    const response = await send();

    expect(await response.json()).toEqual({ views: {} });
  });

  it('returns 500 without caching when the database fails', async () => {
    mockFindMany.mockRejectedValue(new Error('DB down'));

    const response = await send();

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({
      error: { message: 'Internal Server Error' },
    });
    expect(response.headers.get('Cache-Control')).toBeNull();
  });
});
