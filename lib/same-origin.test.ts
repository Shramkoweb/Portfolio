/** @jest-environment node */
import { isJsonRequest, isSameOriginRequest } from './same-origin';

function req(headers: Record<string, string>) {
  return new Request('https://shramko.dev', { headers });
}

describe('isSameOriginRequest', () => {
  it('accepts a same-origin fetch', () => {
    expect(isSameOriginRequest(req({ 'sec-fetch-site': 'same-origin' }))).toBe(
      true,
    );
  });

  it.each(['cross-site', 'same-site', 'none'])(
    'rejects sec-fetch-site %s, whatever the Origin says',
    (site) => {
      expect(
        isSameOriginRequest(
          req({
            'sec-fetch-site': site,
            origin: 'https://shramko.dev',
            host: 'shramko.dev',
          }),
        ),
      ).toBe(false);
    },
  );

  it('accepts a matching Origin from a browser without sec-fetch-site', () => {
    expect(
      isSameOriginRequest(
        req({ origin: 'https://shramko.dev', host: 'shramko.dev' }),
      ),
    ).toBe(true);
  });

  it.each([
    ['another origin', { origin: 'https://example.com', host: 'shramko.dev' }],
    ['an opaque origin', { origin: 'null', host: 'shramko.dev' }],
    ['neither header', { host: 'shramko.dev' }],
  ])('rejects %s', (_name, headers) => {
    expect(isSameOriginRequest(req(headers as Record<string, string>))).toBe(
      false,
    );
  });
});

describe('isJsonRequest', () => {
  it.each([
    'application/json',
    'application/json; charset=utf-8',
    'Application/JSON',
  ])('accepts %s', (contentType) => {
    expect(isJsonRequest(req({ 'content-type': contentType }))).toBe(true);
  });

  it.each([
    'application/x-www-form-urlencoded',
    'text/plain',
    'multipart/form-data',
  ])('rejects %s', (contentType) => {
    expect(isJsonRequest(req({ 'content-type': contentType }))).toBe(false);
  });

  it('rejects a missing content type', () => {
    expect(isJsonRequest(req({}))).toBe(false);
  });
});
