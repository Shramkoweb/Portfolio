// pg 9 will skip the certificate check for these modes, as libpq does: https://github.com/brianc/node-postgres/blob/pg-connection-string@2.14.0/packages/pg-connection-string/index.js#L223
const ALIASED_SSL_MODE = /([?&]sslmode=)(?:prefer|require|verify-ca)(?=&|#|$)/g;

export function pinSslMode(
  connectionString: string | undefined,
): string | undefined {
  if (
    !connectionString ||
    /[?&]uselibpqcompat=true(?=&|#|$)/.test(connectionString)
  ) {
    return connectionString;
  }
  return connectionString.replace(ALIASED_SSL_MODE, '$1verify-full');
}
