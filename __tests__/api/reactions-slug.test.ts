/** @jest-environment node */
import * as route from '../../app/api/reactions/[slug]/route';
import { createContext, createRequest } from '../helpers/api-mocks';

const mockFindMany = jest.fn();
const mockUpsert = jest.fn();

jest.mock('@/lib/posts/api', () => ({
  __esModule: true,
  getPostSlugs: () => Promise.resolve(['my-post', 'another-post']),
}));

jest.mock('@/lib/snippets/api', () => ({
  __esModule: true,
  getSnippetSlugs: () => Promise.resolve(['a-snippet']),
}));

jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: {
    reactions: {
      get findMany() {
        return mockFindMany;
      },
      get upsert() {
        return mockUpsert;
      },
    },
  },
}));

type Options = {
  method?: keyof typeof route;
  headers?: Record<string, string>;
  body?: unknown;
  // Not only a string: a malformed parameter must be refused too.
  slug?: unknown;
  search?: string;
};

function send({
  method = 'GET',
  headers = {
    'content-type': 'application/json',
    'sec-fetch-site': 'same-origin',
  },
  body,
  search = '',
  ...rest
}: Options = {}) {
  const slug = 'slug' in rest ? rest.slug : 'my-post';
  return route[method](
    createRequest(`/api/reactions/${String(slug)}${search}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
    createContext({ slug: slug as string }),
  );
}

describe('API /api/reactions/[slug]', () => {
  describe('GET', () => {
    it('returns all reaction types with defaults', async () => {
      mockFindMany.mockResolvedValue([
        { type: 'heart', count: 5n },
        { type: 'trophy', count: 2n },
      ]);
      const response = await send();

      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({
        reactions: { heart: 5, beer: 0, trophy: 2 },
      });
      expect(response.headers.get('Cache-Control')).toBe(
        's-maxage=60, stale-while-revalidate=120',
      );
    });

    it('returns all zeros when no reactions exist', async () => {
      mockFindMany.mockResolvedValue([]);
      const response = await send();

      expect(await response.json()).toEqual({
        reactions: { heart: 0, beer: 0, trophy: 0 },
      });
    });

    it.each(['not-a-real-post', ['my-post', 'evil'], undefined])(
      'rejects unknown or malformed read slugs (%j) before querying the DB',
      async (slug) => {
        const response = await send({
          slug,
        });

        expect(mockFindMany).not.toHaveBeenCalled();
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

      expect(mockFindMany).not.toHaveBeenCalled();
      expect(response.status).toBe(400);
    });
  });

  describe('POST', () => {
    it('validates reaction type — rejects invalid', async () => {
      const response = await send({
        method: 'POST',
        body: { type: 'thumbsup' },
      });

      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({
        error: { message: 'Invalid reaction type' },
      });
    });

    it('validates reaction type — rejects missing', async () => {
      const response = await send({
        method: 'POST',
        body: {},
      });

      expect(response.status).toBe(400);
    });

    it('upserts and returns updated counts', async () => {
      mockFindMany.mockResolvedValue([
        { type: 'heart', count: 6n },
        { type: 'beer', count: 1n },
        { type: 'trophy', count: 0n },
      ]);
      const response = await send({
        method: 'POST',
        body: { type: 'heart' },
      });

      expect(mockUpsert).toHaveBeenCalledWith({
        where: { slug_type: { slug: 'my-post', type: 'heart' } },
        create: { slug: 'my-post', type: 'heart', count: 1 },
        update: { count: { increment: 1 } },
      });
      expect(mockUpsert.mock.invocationCallOrder[0]).toBeLessThan(
        mockFindMany.mock.invocationCallOrder[0]!,
      );
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({
        reactions: { heart: 6, beer: 1, trophy: 0 },
      });
      expect(response.headers.get('Cache-Control')).toBe('no-store');
    });

    it('zero-fills types missing from the DB (first reaction on a post)', async () => {
      mockFindMany.mockResolvedValue([{ type: 'heart', count: 1n }]);
      const response = await send({
        method: 'POST',
        body: { type: 'heart' },
      });

      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({
        reactions: { heart: 1, beer: 0, trophy: 0 },
      });
    });

    it('rejects a cross-site browser request with 403 and never writes', async () => {
      const response = await send({
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'sec-fetch-site': 'cross-site',
        },
        body: { type: 'heart' },
      });

      expect(mockUpsert).not.toHaveBeenCalled();
      expect(response.status).toBe(403);
      expect(await response.json()).toEqual({
        error: { message: 'Forbidden' },
      });
    });

    it('rejects a form-encoded body with 415 and never writes', async () => {
      const response = await send({
        method: 'POST',
        headers: {
          'content-type': 'application/x-www-form-urlencoded',
          'sec-fetch-site': 'same-origin',
        },
        body: { type: 'heart' },
      });

      expect(mockUpsert).not.toHaveBeenCalled();
      expect(response.status).toBe(415);
      expect(await response.json()).toEqual({
        error: { message: 'Unsupported Media Type' },
      });
    });

    it('accepts a same-origin JSON request', async () => {
      mockFindMany.mockResolvedValue([{ type: 'heart', count: 1n }]);
      const response = await send({
        method: 'POST',
        headers: {
          'content-type': 'application/json; charset=utf-8',
          'sec-fetch-site': 'same-origin',
        },
        body: { type: 'heart' },
      });

      expect(response.status).toBe(200);
    });

    it('rejects an unknown slug with 404 and never writes', async () => {
      const response = await send({
        method: 'POST',
        slug: 'not-a-real-post',
        body: { type: 'heart' },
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
        slug: ['my-post', 'evil'],
        body: { type: 'heart' },
      });

      expect(mockUpsert).not.toHaveBeenCalled();
      expect(response.status).toBe(404);
      expect(await response.json()).toEqual({
        error: { message: 'Unknown slug' },
      });
    });
  });

  describe('unsupported method', () => {
    it('returns 405 for DELETE', async () => {
      const response = await send({ method: 'DELETE' });

      expect(response.status).toBe(405);
    });
  });

  describe('error handling', () => {
    it('returns 500 on DB failure', async () => {
      mockFindMany.mockRejectedValue(new Error('connection lost'));
      const response = await send();

      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({
        error: { message: 'Internal Server Error' },
      });
      expect(response.headers.get('Cache-Control')).toBe('no-store');
    });
  });
});
