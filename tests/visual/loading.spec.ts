import { expect, test, visit } from './fixtures';

// What a page downloads before anyone asks for it.
test('only the header prefetches pages nobody pointed at', async ({ page }) => {
  const prefetched = new Set<string>();
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.searchParams.has('_rsc')) prefetched.add(url.pathname);
  });
  await visit(page, '/blog');
  const posts = page.locator('main a:has(h3)');
  await posts.last().scrollIntoViewIfNeeded();
  await posts.first().scrollIntoViewIfNeeded();
  await expect.poll(() => prefetched).toContain('/bookmarks');
  await page.waitForTimeout(500);
  expect([...prefetched].sort()).toEqual([
    '/',
    '/about',
    '/blog',
    '/bookmarks',
    '/dashboard',
    '/snippets',
  ]);

  const href = (await posts.first().getAttribute('href'))!;
  await posts.first().hover();
  await expect.poll(() => prefetched).toContain(href);
});

test('an anchor link does not fetch its own page', async ({ page }) => {
  await visit(page, '/blog/react-useref');
  const fetched: string[] = [];
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.searchParams.has('_rsc')) fetched.push(url.pathname);
  });
  const anchor = page.locator('.prose a.anchor').first();
  await anchor.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#.+$/);
  await page.waitForTimeout(300);
  expect(fetched).not.toContain('/blog/react-useref');
});

for (const reducedMotion of ['reduce', 'no-preference'] as const) {
  test.describe(`motion: ${reducedMotion}`, () => {
    // Short enough to leave the video below the fold.
    test.use({ reducedMotion, viewport: { width: 1280, height: 500 } });
    test('the demo video loads in view and respects the preference', async ({
      page,
    }) => {
      const downloads: string[] = [];
      page.on('request', (request) => {
        if (request.url().endsWith('.mp4')) downloads.push(request.url());
      });
      await visit(page, '/udemy-reset-progress');
      const video = page.locator('video');
      await expect(video).not.toBeInViewport();
      await page.waitForTimeout(300);
      expect(downloads).toEqual([]);

      await video.scrollIntoViewIfNeeded();
      if (reducedMotion === 'no-preference') {
        await expect.poll(() => downloads.length).toBeGreaterThan(0);
      } else {
        await page.waitForTimeout(500);
        expect(downloads).toEqual([]);
      }
    });
  });
}
