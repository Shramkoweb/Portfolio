import type { Response } from '@playwright/test';

import { expect, test, visit } from './fixtures';

// Decoded kilobytes of JavaScript a first visit may download. Decoded, because
// the browser parses all of it and compression would hide repetitive code.
// Pages sat between 760 and 788 when this was written. Raise it only for a
// reason worth the bytes, and lower it after a change that saves a lot.
const BUDGET = 850;

// One page per kind.
for (const path of [
  '/',
  '/blog',
  '/blog/npm-semantic-versioning',
  '/snippets/debounce',
  '/dashboard',
  '/quizlet-list/quizlet-import-csv',
]) {
  test(`JavaScript budget: ${path}`, async ({ page }) => {
    const scripts: Response[] = [];
    page.on('response', (response) => {
      if (new URL(response.url()).pathname.endsWith('.js'))
        scripts.push(response);
    });
    await visit(page, path);
    // Includes what loads after hydration, such as Sentry.
    await page.waitForLoadState('networkidle');

    const sizes = await Promise.all(
      scripts.map(async (response) => (await response.body()).length),
    );
    const kilobytes = Math.round(
      sizes.reduce((total, size) => total + size, 0) / 1000,
    );
    expect(kilobytes).toBeGreaterThan(0);
    expect(kilobytes, `kB in ${sizes.length} scripts`).toBeLessThanOrEqual(
      BUDGET,
    );
  });
}
