/** @jest-environment node */
import { captureRequestError } from '@sentry/nextjs';

import { GET, POST } from '../../app/api/dashboard/route';
import { createRequest } from '../helpers/api-mocks';

jest.mock('@sentry/nextjs');

const mockAggregate = jest.fn();

jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: {
    views: {
      get aggregate() {
        return mockAggregate;
      },
    },
  },
}));

const mockFetchGitHubStats = jest.fn();
jest.mock('@/lib/github', () => ({
  fetchGitHubStats: (...args: unknown[]) => mockFetchGitHubStats(...args),
}));

const request = (method = 'GET') => createRequest('/api/dashboard', { method });

describe('API /api/dashboard', () => {
  it('rejects non-GET methods', async () => {
    const response = await POST(request('POST'), undefined);

    expect(response.status).toBe(405);
  });

  it('aggregates views + github stats on success', async () => {
    mockAggregate.mockResolvedValue({ _sum: { count: 5000n } });
    mockFetchGitHubStats.mockResolvedValue({ stars: 42, followers: 100 });

    const response = await GET(request(), undefined);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      totalViews: 5000,
      stars: 42,
      followers: 100,
    });
    // Both succeeded → long cache
    expect(response.headers.get('Cache-Control')).toBe(
      's-maxage=300, stale-while-revalidate=3600',
    );
  });

  it('uses short cache when one source fails, and reports it', async () => {
    const error = new Error('DB down');
    mockAggregate.mockRejectedValue(error);
    mockFetchGitHubStats.mockResolvedValue({ stars: 10, followers: 5 });

    const response = await GET(request(), undefined);

    expect(captureRequestError).toHaveBeenCalledTimes(1);
    expect(jest.mocked(captureRequestError).mock.calls[0]![0]).toBe(error);
    // Views fallback to 0
    expect(await response.json()).toEqual({
      totalViews: 0,
      stars: 10,
      followers: 5,
    });
    expect(response.headers.get('Cache-Control')).toBe(
      's-maxage=30, stale-while-revalidate=60',
    );
  });

  it('treats fulfilled views with null aggregate as 0', async () => {
    mockAggregate.mockResolvedValue({ _sum: { count: null } });
    mockFetchGitHubStats.mockResolvedValue({ stars: 1, followers: 2 });

    const response = await GET(request(), undefined);

    expect(await response.json()).toEqual({
      totalViews: 0,
      stars: 1,
      followers: 2,
    });
  });

  it('returns 500 when an unexpected error escapes (e.g. a malformed aggregate)', async () => {
    mockAggregate.mockResolvedValue(undefined);
    mockFetchGitHubStats.mockResolvedValue({ stars: 0, followers: 0 });

    const response = await GET(request(), undefined);

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({
      error: { message: 'Internal Server Error' },
    });
    expect(response.headers.get('Cache-Control')).toBeNull();
  });
});
