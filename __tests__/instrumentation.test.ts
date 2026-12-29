/** @jest-environment node */
import * as Sentry from '@sentry/nextjs';

import { register } from '../instrumentation';

jest.mock('@sentry/nextjs');

afterEach(() => {
  delete process.env.VERCEL_ENV;
});

test.each([
  ['preview', 'preview'],
  [undefined, 'test'],
])('VERCEL_ENV %s is reported as %s', (vercelEnv, environment) => {
  if (vercelEnv) process.env.VERCEL_ENV = vercelEnv;

  register();

  expect(Sentry.init).toHaveBeenCalledWith(
    expect.objectContaining({ environment }),
  );
});
