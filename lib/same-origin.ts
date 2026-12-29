/**
 * Whether the request says it comes from a page of this site. Browsers do not
 * let a page forge either header; a script can set both, so this stops other
 * sites and careless bots, not someone who targets the endpoint.
 */
export function isSameOriginRequest(request: Request): boolean {
  const site = request.headers.get('sec-fetch-site');
  if (site !== null) return site === 'same-origin';

  // Safari before 16.4 has no Sec-Fetch-Site, but every browser sends Origin
  // with a POST. Only the host is compared: TLS ends before the function.
  const origin = request.headers.get('origin');
  return (
    origin !== null &&
    URL.canParse(origin) &&
    new URL(origin).host === request.headers.get('host')
  );
}

export function isJsonRequest(request: Request): boolean {
  const contentType = request.headers.get('content-type') ?? '';
  return contentType.split(';')[0]!.trim().toLowerCase() === 'application/json';
}
