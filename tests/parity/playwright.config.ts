import { defineConfig } from '@playwright/test';

import { describeRecording, PARITY_DIR, RECORD } from './recording.mjs';

if (!RECORD && !process.env.TEST_WORKER_INDEX) {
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

const UNREACHABLE_DATABASE_URL = 'postgres://parity:parity@127.0.0.1:1/parity';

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
    cwd: process.cwd(),
    url: baseURL,
    reuseExistingServer: false,
    timeout: 300_000,
    gracefulShutdown: { signal: 'SIGTERM', timeout: 5_000 },
    env: {
      VISUAL_PORT: port,
      DATABASE_URL: UNREACHABLE_DATABASE_URL,
      GITHUB_TOKEN: '',
      NEXT_PUBLIC_SENTRY_DSN: '',
      SENTRY_AUTH_TOKEN: '',
    },
  },
});
