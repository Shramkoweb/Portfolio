import { defineConfig } from '@playwright/test';

import { PARITY_DIR, RECORD } from './store';

// Migration parity harness: records what the site serves and renders before a
// structural change (PARITY=record) and fails on any difference afterwards.
// Unlike tests/visual it runs on the host: both sides of a comparison render
// with the same fonts, so the pinned Linux image is not needed.
const port = process.env.VISUAL_PORT ?? '3200';
const baseURL = `http://127.0.0.1:${port}`;

const viewports = {
  desktop: { width: 1440, height: 900 },
  mobile: { width: 390, height: 844 },
};

export default defineConfig({
  testDir: '.',
  testMatch: '**/*.spec.ts',
  outputDir: '../../test-results/parity',
  fullyParallel: true,
  forbidOnly: true,
  retries: 0,
  workers: Number(process.env.PARITY_WORKERS ?? 6),
  timeout: 120_000,
  updateSnapshots: RECORD ? 'all' : 'none',
  ignoreSnapshots: false,
  snapshotPathTemplate: `${PARITY_DIR}/screenshots/{projectName}/{arg}{ext}`,
  reporter: [
    ['list'],
    ['html', { open: 'never', outputFolder: '../../playwright-report/parity' }],
  ],
  expect: {
    timeout: 15_000,
    toHaveScreenshot: {
      animations: 'disabled',
      caret: 'hide',
      scale: 'css',
      maxDiffPixels: 0,
      threshold: 0.2,
    },
  },
  use: {
    browserName: 'chromium',
    baseURL,
    locale: 'en-US',
    timezoneId: 'UTC',
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
    serviceWorkers: 'block',
  },
  projects: Object.entries(viewports).flatMap(([device, viewport]) =>
    (['light', 'dark'] as const).map((colorScheme) => ({
      name: `${device}-${colorScheme}`,
      // Responses and prerendered HTML do not depend on the viewport or theme.
      testMatch:
        device === 'desktop' && colorScheme === 'light'
          ? '**/*.spec.ts'
          : '**/rendered.spec.ts',
      use: {
        viewport,
        colorScheme,
        isMobile: device === 'mobile',
        hasTouch: device === 'mobile',
      },
    })),
  ),
  webServer: {
    command: 'node tests/visual/server.mjs',
    cwd: '../..',
    url: baseURL,
    reuseExistingServer: false,
    timeout: 300_000,
    gracefulShutdown: { signal: 'SIGTERM', timeout: 5_000 },
    env: {
      VISUAL_PORT: port,
      // An unroutable database and no GitHub token: DB-backed routes fail the
      // same way on both sides instead of depending on the machine.
      DATABASE_URL: 'postgres://parity:parity@127.0.0.1:1/parity',
      GITHUB_TOKEN: '',
    },
  },
});
