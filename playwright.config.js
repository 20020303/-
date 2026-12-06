import { defineConfig } from '@playwright/test';
export default defineConfig({
    testDir: './tests/browser', timeout: 45000, workers: 1,
    use: {
        baseURL: 'http://127.0.0.1:8173/-/', viewport: { width: 1440, height: 1000 },
        channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
        launchOptions: { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] },
        trace: 'retain-on-failure',
    },
    webServer: { command: 'node scripts/serve.mjs --root dist --port 8173 --base /-/',
        url: 'http://127.0.0.1:8173/-/', reuseExistingServer: !process.env.CI },
});
