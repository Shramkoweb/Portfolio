import { defineConfig } from '@playwright/test';

import { describeRecording, PARITY_DIR, RECORD } from './recording.mjs';

// Parity harness: `pnpm parity:record` saves what a commit serves and renders,
// and a plain run fails on any difference from it. Unlike tests/visual it runs
// on the host: both sides of a comparison render with the same fonts, so the
// pinned Linux image is not needed.

// Here and not in globalSetup, which only runs after the site is built. Workers
// load this file too.
if (!RECORD && !process.env.TEST_WORKER_INDEX) {
  // It would overrule `updateSnapshots` below and write the changed site into
  // the recording.
  if (process.argv.some((arg) => /^(?:-u|--update-snapshots)/.test(arg))) {
    throw new Error('Only `pnpm parity:record` writes to the recording.');
  }
  console.log(describeRecording());
}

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
    // The checkout being recorded or compared: record.mjs runs this config from
    // a checkout of another commit.
    cwd: process.cwd(),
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
      // A developer's .env must not set one side apart, nor upload source maps.
      NEXT_PUBLIC_SENTRY_DSN: '',
      SENTRY_AUTH_TOKEN: '',
    },
  },
});
