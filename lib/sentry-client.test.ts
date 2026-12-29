import * as Sentry from '@sentry/nextjs';

jest.mock('@sentry/nextjs');

test('takes the release and environment from the document', async () => {
  document.documentElement.dataset.release = '1700000000000';
  document.documentElement.dataset.environment = 'preview';

  await import('@/lib/sentry-client');

  expect(Sentry.init).toHaveBeenCalledTimes(1);
  expect(Sentry.init).toHaveBeenCalledWith(
    expect.objectContaining({
      release: '1700000000000',
      environment: 'preview',
    }),
  );
});
