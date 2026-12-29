import { join } from 'node:path';

import type { Response } from '@playwright/test';

import { expect, test, visit } from '../visual/fixtures';
import { notFoundPages, pages } from './routes';
import { snapshotDocument } from './snapshot';
import { check, report } from './store';

// What a reader gets after hydration, with the API fixtures answering: the
// live document and a full-page screenshot, per viewport and theme.
for (const [path, status] of [
  ...pages.map((page) => [page, 200] as const),
  ...notFoundPages.map((page) => [page, 404] as const),
]) {
  test(`rendered page ${path}`, async ({ page }, testInfo) => {
    // Decoded sizes of what the first load downloads, for the metrics report.
    const responses: Response[] = [];
    page.on('response', (response) => {
      if (response.ok()) responses.push(response);
    });
    await visit(page, path, status);
    // View counts, reactions and lazily loaded chunks have all arrived.
    await page.waitForLoadState('networkidle');
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => setTimeout(resolve, 100)),
        ),
    );

    const { dom, ...head } = await page.evaluate(snapshotDocument, null);
    const group = testInfo.project.name;
    check(`rendered-head/${group}`, path, head);
    check(`rendered-dom/${group}`, path, `${dom}\n`);

    if (group === 'desktop-light') {
      const sizes = await Promise.all(
        responses.map(async (response) => ({
          pathname: new URL(response.url()).pathname,
          bytes: await response.body().then(
            (body) => body.length,
            () => 0,
          ),
        })),
      );
      const scripts = sizes.filter(({ pathname }) => pathname.endsWith('.js'));
      report(path, {
        scripts: scripts.length,
        scriptBytes: scripts.reduce((sum, { bytes }) => sum + bytes, 0),
        htmlBytes: sizes.find(({ pathname }) => pathname === path)?.bytes ?? 0,
      });
    }

    // Images below the fold load lazily; a full-page screenshot needs them all.
    await page.evaluate(async () => {
      for (const image of document.images) image.loading = 'eager';
      await Promise.all(
        [...document.images]
          .filter((image) => !image.complete)
          .map(
            (image) =>
              new Promise((resolve) => {
                image.addEventListener('load', resolve, { once: true });
                image.addEventListener('error', resolve, { once: true });
              }),
          ),
      );
      await document.fonts.ready;
    });

    await expect(page).toHaveScreenshot(
      [`${path === '/' ? 'index' : path.slice(1).replace(/\//g, '__')}.png`],
      {
        fullPage: true,
        timeout: 60_000,
        stylePath: join(import.meta.dirname, 'screenshot.css'),
      },
    );
  });
}
