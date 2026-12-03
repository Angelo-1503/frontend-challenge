import { defineConfig, devices } from '@playwright/test';

const useDevServer = process.env.PLAYWRIGHT_DEV_SERVER === '1';
const baseURL = useDevServer ? 'http://localhost:5173' : 'http://127.0.0.1:4173';

export default defineConfig({
  testDir: './tests',
  reporter: [['list'], ['html', { open: 'never' }]],
  expect: {
    toHaveScreenshot: { pathTemplate: '{testDir}/baselines/{projectName}/{arg}{ext}' },
  },
  use: { baseURL, trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', testIgnore: '**/tablet.spec.ts', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'mobile', testIgnore: '**/tablet.spec.ts', use: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 } } },
    {
      name: 'tablet',
      testMatch: '**/tablet.spec.ts',
      use: { ...devices['Desktop Chrome'], viewport: { width: 768, height: 1024 }, hasTouch: true },
    },
  ],
  webServer: {
    command: useDevServer ? 'npm run dev -- --port 5173 --strictPort' : 'npm run preview -- --host 127.0.0.1 --port 4173 --strictPort',
    reuseExistingServer: useDevServer,
    url: baseURL,
    timeout: 30_000,
  },
});

