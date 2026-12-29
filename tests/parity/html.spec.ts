import { expect, test } from '@playwright/test';

import { notFoundPages, pages } from './routes';
import { snapshotDocument } from './snapshot';
import { check, skipMissingWhenRecording } from './store';

// What a crawler or a browser without JavaScript receives: the prerendered
// head (title, meta, links, JSON-LD, inline styles) and the document tree.
for (const [path, status] of [
  ...pages.map((page) => [page, 200] as const),
  ...notFoundPages.map((page) => [page, 404] as const),
]) {
  test(`prerendered HTML ${path}`, async ({ page, request }) => {
    const response = await request.get(path);
    skipMissingWhenRecording(path, status, response.status());
    expect(response.status()).toBe(status);
    const { dom, ...head } = await page.evaluate(
      snapshotDocument,
      await response.text(),
    );
    check('html-head', path, head);
    check('html-dom', path, `${dom}\n`);
  });
}
