/** @jest-environment node */
import { GET, POST } from '../../app/api/github/route';
import { createRequest } from '../helpers/api-mocks';

const mockFetchGitHubStats = jest.fn();
jest.mock('@/lib/github', () => ({
  fetchGitHubStats: (...args: unknown[]) => mockFetchGitHubStats(...args),
}));

const request = (method = 'GET') => createRequest('/api/github', { method });

describe('API /api/github', () => {
  it('rejects non-GET', async () => {
    const response = await POST(request('POST'), undefined);

    expect(response.status).toBe(405);
  });

  it('returns stars and followers', async () => {
    mockFetchGitHubStats.mockResolvedValue({ stars: 50, followers: 200 });

    const response = await GET(request(), undefined);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ stars: 50, followers: 200 });
    expect(response.headers.get('Cache-Control')).toBe(
      's-maxage=3600, stale-while-revalidate=86400',
    );
  });

  it('returns 500 on failure', async () => {
    mockFetchGitHubStats.mockRejectedValue(new Error('rate limited'));

    const response = await GET(request(), undefined);

    expect(response.status).toBe(500);
  });
});
