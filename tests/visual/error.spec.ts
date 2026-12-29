import { expect, test } from './fixtures';

// React logs the error it hands to the boundary.
test.use({ expectedConsoleError: /^Error: render failed/ });

test('a render error keeps the site around the page and can be retried', async ({
  page,
}) => {
  // The view counts are formatted while the list renders.
  await page.addInitScript(() => {
    const { prototype } = Intl.NumberFormat;
    const original = Object.getOwnPropertyDescriptor(prototype, 'format')!;
    Object.defineProperty(prototype, 'format', {
      configurable: true,
      get() {
        throw new Error('render failed');
      },
    });
    Object.assign(window, {
      repair: () => Object.defineProperty(prototype, 'format', original),
    });
  });
  await page.goto('/blog');
  await expect(
    page.getByRole('heading', { name: 'Something went wrong' }),
  ).toBeVisible();
  const nav = page.getByRole('navigation', { name: 'Main', exact: true });
  await expect(nav.getByRole('link', { name: 'About' })).toBeVisible();

  await page.evaluate(() =>
    (window as unknown as { repair: () => void }).repair(),
  );
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByText('1.2K views').first()).toBeVisible();
});
