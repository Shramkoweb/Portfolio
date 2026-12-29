/** @jest-environment node */
import * as route from '../../app/api/views/[slug]/route';
import { createContext, createRequest } from '../helpers/api-mocks';

const mockUpsert = jest.fn();
const mockFindUnique = jest.fn();

jest.mock('@/lib/posts/api', () => ({
  __esModule: true,
  getPostSlugs: () => Promise.resolve(['test-post', 'another-post']),
}));

jest.mock('@/lib/snippets/api', () => ({
  __esModule: true,
  getSnippetSlugs: () => Promise.resolve(['a-snippet']),
}));

jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: {
    views: {
      get upsert() {
        return mockUpsert;
      },
      get findUnique() {
        return mockFindUnique;
      },
    },
  },
}));

type Options = {
  method?: keyof typeof route;
  headers?: Record<string, string>;
  // Not only a string: a malformed parameter must be refused too.
  slug?: unknown;
  search?: string;
};

function send({ method = 'GET', headers, search = '', ...rest }: Options = {}) {
  const slug = 'slug' in rest ? rest.slug : 'test-post';
  return route[method](
    createRequest(`/api/views/${slug}${search}`, { method, headers }),
    createContext({ slug: slug as string }),
  );
}

describe('API /api/views/[slug]', () => {
  describe('POST — increment view', () => {
    it('upserts and returns total count', async () => {
      mockUpsert.mockResolvedValue({ count: 42n });
      const response = await send({ method: 'POST' });

      expect(mockUpsert).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { slug: 'test-post' },
          create: { slug: 'test-post' },
          update: { count: { increment: 1 } },
          select: { count: true },
        }),
      );
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ total: 42 });
      expect(response.headers.get('Cache-Control')).toBe('no-store');
    });

    it('accepts the synthetic, non-MDX page slugs', async () => {
      mockUpsert.mockResolvedValue({ count: 7n });
      const response = await send({
        method: 'POST',
        slug: 'quizlet-page',
      });

      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ total: 7 });
    });

    it('rejects a cross-site browser request with 403 and never writes', async () => {
      const response = await send({
        method: 'POST',
        headers: { 'sec-fetch-site': 'cross-site' },
      });

      expect(mockUpsert).not.toHaveBeenCalled();
      expect(response.status).toBe(403);
      expect(await response.json()).toEqual({
        error: { message: 'Forbidden' },
      });
    });

    it('accepts a same-origin request', async () => {
      mockUpsert.mockResolvedValue({ count: 1n });
      const response = await send({
        method: 'POST',
        headers: { 'sec-fetch-site': 'same-origin' },
      });

      expect(response.status).toBe(200);
    });

    it('rejects an unknown slug with 404 and never writes', async () => {
      const response = await send({
        method: 'POST',
        slug: 'not-a-real-post',
      });

      expect(mockUpsert).not.toHaveBeenCalled();
      expect(response.status).toBe(404);
      expect(await response.json()).toEqual({
        error: { message: 'Unknown slug' },
      });
    });

    it('rejects an array slug with 404 and never writes', async () => {
      const response = await send({
        method: 'POST',
        slug: ['test-post', 'evil'],
      });

      expect(mockUpsert).not.toHaveBeenCalled();
      expect(response.status).toBe(404);
      expect(await response.json()).toEqual({
        error: { message: 'Unknown slug' },
      });
    });
  });

  describe('GET — read views', () => {
    it('returns count when record exists', async () => {
      mockFindUnique.mockResolvedValue({ count: 100n });
      const response = await send();

      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ total: 100 });
      expect(response.headers.get('Cache-Control')).toBe(
        's-maxage=60, stale-while-revalidate=120, stale-if-error=86400',
      );
    });

    it('returns 0 when record not found', async () => {
      mockFindUnique.mockResolvedValue(null);
      const response = await send();

      expect(await response.json()).toEqual({ total: 0 });
    });

    it.each(['not-a-real-post', ['test-post', 'evil'], undefined])(
      'rejects unknown or malformed read slugs (%j) before querying the DB',
      async (slug) => {
        const response = await send({
          slug,
        });

        expect(mockFindUnique).not.toHaveBeenCalled();
        expect(response.status).toBe(404);
        expect(await response.json()).toEqual({
          error: { message: 'Unknown slug' },
        });
        expect(response.headers.get('Cache-Control')).toBe('no-store');
      },
    );

    it('rejects cache-busting query parameters before querying the DB', async () => {
      const response = await send({
        search: '?cacheBust=random',
      });

      expect(mockFindUnique).not.toHaveBeenCalled();
      expect(response.status).toBe(400);
    });
  });

  describe('unsupported method', () => {
    it('returns 405 for PUT', async () => {
      const response = await send({ method: 'PUT' });

      expect(response.status).toBe(405);
      expect(await response.json()).toEqual({
        error: { message: 'Method not allowed' },
      });
    });
  });

  describe('error handling', () => {
    it('returns 500 on DB failure', async () => {
      mockFindUnique.mockRejectedValue(new Error('DB down'));
      const response = await send();

      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({
        error: { message: 'Internal Server Error' },
      });
      expect(response.headers.get('Cache-Control')).toBe('no-store');
    });
  });
});
