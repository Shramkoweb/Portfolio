import { act, render, screen } from '@testing-library/react';

import NotFoundPage from '@/app/not-found';
import { captureMessage } from '@/lib/sentry-client';

jest.mock('@/components/looping-video');
jest.mock('@/lib/sentry-client', () => ({ captureMessage: jest.fn() }));

// The page loads Sentry on demand, so reports land after the first render.
const renderPage = () => act(async () => render(<NotFoundPage />));

describe('404 page', () => {
  afterEach(() => {
    jest.clearAllMocks();
    jest.restoreAllMocks();
  });

  test('renders with correct heading', async () => {
    await renderPage();

    const heading = screen.getByRole('heading', {
      name: "YOU'RE IN THE WRONG PLACE",
    });

    expect(heading).toBeInTheDocument();
  });

  test('send sentry message with path on render', async () => {
    await renderPage();

    expect(captureMessage).toHaveBeenCalledWith('404 not found', {
      level: 'info',
      fingerprint: ['404'],
      tags: { path: window.location.pathname, referrer: 'direct' },
    });
  });

  test('strips query and fragment from the referrer tag', async () => {
    jest
      .spyOn(document, 'referrer', 'get')
      .mockReturnValue('https://shramko.dev/blog?token=secret#top');

    await renderPage();

    expect(captureMessage).toHaveBeenCalledWith(
      '404 not found',
      expect.objectContaining({
        tags: expect.objectContaining({
          referrer: 'https://shramko.dev/blog',
        }),
      }),
    );
  });

  test('send sentry message only on initial render', async () => {
    await renderPage();

    expect(captureMessage).toHaveBeenCalledTimes(1);
  });
});
