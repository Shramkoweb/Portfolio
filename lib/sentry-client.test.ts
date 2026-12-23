import * as Sentry from '@sentry/nextjs';

jest.mock('@sentry/nextjs');

test('takes the release from the document instead of the bundle', async () => {
  document.documentElement.dataset.release = '1700000000000';

  await import('@/lib/sentry-client');

  expect(Sentry.init).toHaveBeenCalledTimes(1);
  expect(Sentry.init).toHaveBeenCalledWith(
    expect.objectContaining({ release: '1700000000000' }),
  );
});
