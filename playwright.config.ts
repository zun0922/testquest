import { defineConfig, devices } from '@playwright/test'

// テスト計画書§10.4・§10.6 準拠。localhost（npm run dev）で実行。
export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  retries: process.env.CI ? 2 : 0,
  // CI ではログ用の list に加え、artifact 保存用の html を出す（ci.yml が playwright-report/ を保存する）。
  // 2026-12-12 まで list のみで、CI の「E2Eレポート保存」は毎回 "No files were found" で空振りしていた。
  // html は失敗時のスクショ・トレースも同梱する。手元では自動で開かないよう open: 'never'。
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : [['list']],
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:5173',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
})
