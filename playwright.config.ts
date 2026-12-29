import { defineConfig } from '@playwright/test';

const viewports = {
  mobile: { width: 390, height: 844 },
  desktop: { width: 1440, height: 900 },
};

const baseURL = `http://127.0.0.1:${process.env.VISUAL_PORT ?? '3100'}`;

const UNREACHABLE_DATABASE_URL = 'postgres://visual:visual@127.0.0.1:1/visual';

export default defineConfig({
  testDir: './tests/visual',
  testMatch: '**/*.spec.ts',
  fullyParallel: true,
  forbidOnly: true,
  retries: 0,
  workers: 3,
  timeout: 60_000,
  updateSnapshots: 'none',
  ignoreSnapshots: !process.env.CI && !process.env.VISUAL_DOCKER,
  snapshotPathTemplate:
    '{testDir}/__screenshots__/{platform}/{projectName}/{testFilePath}/{arg}{ext}',
  reporter: [['list'], ['html', { open: 'never' }]],
  expect: {
    timeout: 10_000,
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
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: Object.entries(viewports).flatMap(([device, viewport]) =>
    (['light', 'dark'] as const).map((colorScheme) => ({
      name: `chromium-${device}-${colorScheme}`,
      testMatch:
        device === 'desktop' && colorScheme === 'light'
          ? '**/*.spec.ts'
          : colorScheme === 'light'
            ? [
                '**/accessibility.spec.ts',
                '**/visual.spec.ts',
                '**/navigation.spec.ts',
                '**/content.spec.ts',
              ]
            : [
                '**/accessibility.spec.ts',
                '**/visual.spec.ts',
                '**/theme.spec.ts',
              ],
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
    url: baseURL,
    reuseExistingServer: false,
    timeout: 180_000,
    gracefulShutdown: { signal: 'SIGTERM', timeout: 5_000 },
    env: {
      DATABASE_URL: UNREACHABLE_DATABASE_URL,
      GITHUB_TOKEN: '',
    },
  },
});
