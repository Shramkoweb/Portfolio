import { act, fireEvent, render, screen } from '@testing-library/react';

import ErrorPage from '@/app/error';
import { captureException } from '@/lib/sentry-client';

jest.mock('@/lib/sentry-client', () => ({ captureException: jest.fn() }));

test('reports the error and offers a way on', async () => {
  const error = new Error('render failed');
  const retry = jest.fn();
  await act(async () => render(<ErrorPage error={error} retry={retry} />));

  expect(captureException).toHaveBeenCalledTimes(1);
  expect(captureException).toHaveBeenCalledWith(error);
  expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute(
    'href',
    '/',
  );

  fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(retry).toHaveBeenCalledTimes(1);
});
