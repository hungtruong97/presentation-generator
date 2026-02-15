import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: 'html',
  use: {
    // Consistent viewport for screenshot stability
    viewport: { width: 1400, height: 900 },
    // Disable animations for deterministic screenshots
    actionTimeout: 10000,
  },
  projects: [
    {
      name: 'chromium',
      use: {
        browserName: 'chromium',
        // Deterministic rendering for visual regression
        launchOptions: {
          args: ['--font-render-hinting=none', '--disable-skia-runtime-opts'],
        },
      },
    },
  ],
  // Snapshot comparison settings
  expect: {
    toHaveScreenshot: {
      // Allow a small pixel difference threshold for cross-run stability
      maxDiffPixelRatio: 0.01,
    },
  },
  // No webServer needed: the app loads via file:// protocol and all API
  // calls are intercepted by page.route() in the test beforeEach hooks.
});
