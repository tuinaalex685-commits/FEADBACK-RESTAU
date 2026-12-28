import { defineConfig, devices } from '@playwright/test'

const PORT = 3100
const baseURL = `http://127.0.0.1:${PORT}`

export default defineConfig({
  testDir: './tests/e2e',
  // Un seul navigateur à la fois : l'ordinateur de travail a peu de mémoire.
  workers: 1,
  timeout: 40_000,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL,
    locale: 'fr-FR',
    timezoneId: 'Africa/Ouagadougou',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    // Sans animation, les scènes 3D laissent place à leur image fixe : les parcours se testent vite. La 3D a ses scripts de mesure.
    contextOptions: { reducedMotion: 'reduce' },
  },
  projects: [
    { name: 'desktop-chrome', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile-android', use: { ...devices['Pixel 7'] } },
    // WebKit plante sous Windows quand plusieurs instances tournent en parallèle : un seul worker.
    { name: 'mobile-iphone', use: { ...devices['iPhone 14'] }, workers: 1 },
  ],
  webServer: {
    command: `npm run build && npm run start -- -p ${PORT}`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 240_000,
  },
})
