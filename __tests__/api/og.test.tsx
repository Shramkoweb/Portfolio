/** @jest-environment node */
import { readFileSync } from 'node:fs';

import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import { createRequest } from '../helpers/api-mocks';

const mockImageResponse = jest.fn();
const mockPng = Buffer.from('png');

const mockCaptureRequestError = jest.fn();
jest.mock('@sentry/nextjs', () => ({
  captureRequestError: (...args: unknown[]) => mockCaptureRequestError(...args),
}));

jest.mock('@vercel/og', () => ({
  ImageResponse: function ImageResponse(
    element: ReactElement,
    options: { headers: Record<string, string> },
  ) {
    const renderError = mockImageResponse(element, options);
    const response = new Response(mockPng, {
      headers: { 'content-type': 'image/png', ...options.headers },
    });
    if (renderError) {
      response.arrayBuffer = () => Promise.reject(renderError);
    }
    return response;
  },
}));

const TEXT = 'text/plain; charset=utf-8';

type OgModule = typeof import('../../app/api/og/route');

function loadModule(titles: string[] = []) {
  process.env.OG_CONTENT_TITLES = JSON.stringify(titles);
  let ogModule: OgModule;
  jest.isolateModules(() => {
    ogModule = require('../../app/api/og/route');
  });
  return ogModule!;
}

async function request({
  query = '',
  method = 'GET',
  titles = [],
  headers,
  body,
}: {
  query?: string;
  method?: keyof OgModule;
  titles?: string[];
  headers?: Record<string, string>;
  body?: string;
} = {}) {
  return loadModule(titles)[method](
    createRequest(`/api/og${query}`, { method, headers, body }),
    undefined,
  );
}

function renderedImage() {
  return renderToStaticMarkup(mockImageResponse.mock.calls[0][0]);
}

async function expectTextError(response: Response, code: number, body: string) {
  expect(response.status).toBe(code);
  expect(response.headers.get('Content-Type')).toBe(TEXT);
  expect(response.headers.get('Cache-Control')).toBe('no-store');
  expect(await response.text()).toBe(body);
}

afterEach(() => {
  delete process.env.OG_CONTENT_TITLES;
});

describe('API /api/og', () => {
  it.each([
    'Serhii Shramko',
    'About | Serhii Shramko',
    'Mastering React: Advanced Tips and Techniques',
    'Published & trusted heading',
  ])('renders a trusted title: %s', async (title) => {
    await request({
      query: `?title=${encodeURIComponent(title)}`,
      titles: ['Published & trusted heading'],
    });

    const html = renderedImage();
    expect(html).toContain(title.replaceAll('&', '&amp;'));
    expect(html).toContain('shramko.dev');
  });

  it('falls back to the site owner and returns a cacheable image', async () => {
    const response = await request();
    const [element, options] = mockImageResponse.mock.calls[0];
    expect(renderToStaticMarkup(element)).toContain('Serhii Shramko');
    expect(options).toEqual({
      width: 1200,
      height: 630,
      headers: {
        'cache-control':
          'public, no-transform, max-age=3600, s-maxage=31536000',
      },
    });
    expect(response.headers.get('content-type')).toBe('image/png');
    expect(response.headers.get('cache-control')).toBe(
      'public, no-transform, max-age=3600, s-maxage=31536000',
    );
    expect(Buffer.from(await response.arrayBuffer())).toEqual(mockPng);
  });

  it('sends headers without a body for HEAD', async () => {
    const response = await request({ method: 'HEAD' });
    expect(response.headers.get('content-type')).toBe('image/png');
    expect(response.body).toBeNull();
  });

  it('answers a failed render with an uncacheable 500', async () => {
    const error = new Error('resvg failed');
    mockImageResponse.mockReturnValueOnce(error);
    const response = await request();
    expect(mockCaptureRequestError.mock.calls[0][0]).toBe(error);
    // Pins both headers, so neither image/png nor s-maxage can leak through.
    await expectTextError(response, 500, 'Internal Server Error');
  });

  it('draws the background from the image file, not over HTTP', async () => {
    await request();
    const jpeg = readFileSync('public/static/images/og-background.jpg');
    expect(renderedImage()).toContain(
      `background-image:url(data:image/jpeg;base64,${jpeg.toString('base64')})`,
    );
  });

  it.each([100, 101])(
    'bounds published titles of length %i',
    async (length) => {
      const title = 'a'.repeat(length);
      await request({ query: `?title=${title}`, titles: [title] });
      expect(renderedImage()).toContain(
        length > 100 ? `${'a'.repeat(100)}…` : title,
      );
    },
  );

  it.each(['?title=untrusted', '?title=', `?title=${'a'.repeat(101)}`])(
    'rejects arbitrary titles without rendering an image: %s',
    async (query) => {
      await expectTextError(await request({ query }), 404, 'Unknown title');
      expect(mockImageResponse).not.toHaveBeenCalled();
    },
  );

  it.each(['?title=Serhii%20Shramko&title=untrusted', '?cacheBust=123'])(
    'rejects ambiguous or cache-busting parameters: %s',
    async (query) => {
      await expectTextError(
        await request({ query }),
        400,
        'Invalid query parameters',
      );
      expect(mockImageResponse).not.toHaveBeenCalled();
    },
  );

  it('rejects unsupported methods without rendering', async () => {
    const response = await request({ method: 'POST' });
    await expectTextError(response, 405, 'Method not allowed');
    expect(response.headers.get('Allow')).toBe('GET, HEAD');
    expect(mockImageResponse).not.toHaveBeenCalled();
  });

  it('answers a malformed JSON POST with 405, not a body parser 400', async () => {
    const response = await request({
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{not json',
    });
    expect(response.status).toBe(405);
    expect(response.headers.get('content-type')).toBe(TEXT);
    expect(response.headers.get('allow')).toBe('GET, HEAD');
  });
});
