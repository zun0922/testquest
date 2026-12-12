import { expect, type Page } from '@playwright/test'

// E2E の共通操作。
//
// 画面を進めるループの上限は「回数」ではなく「時間」で決める。
// 設問の前には間合い（pacing.ts・0.45〜1.6秒）があり、その間もループは回り続ける。
// 1周が速いマシンほど待ちの間に回数を多く使うため、回数で上限を決めると
// 「速いマシンでだけ足りなくなる」。実測（2026-12-12・fl-1-01 を結果画面まで）：
// 並列8で25〜34回／単独実行で36〜37回 → 上限40回の旧ループが CI で7件 flaky になった（Run 66）。

/** 1周ごとの待ち（文字送りの反映と、設問の間合いの間に空クリックを重ねすぎないため）。 */
const STEP_WAIT_MS = 120

/**
 * プレイ画面から結果画面まで進める（選択肢は常に先頭を選ぶ）。
 * 上限は時間で決める。既定20秒＝fl-1-01 の実測（単独 約5秒・並列8 約13秒）の1.5倍以上。
 */
export async function playToResult(page: Page, timeoutMs = 20_000) {
  const result = page.getByTestId('screen-result')
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    if (await result.isVisible()) return
    if (await page.getByTestId('feedback-modal').isVisible()) {
      await page.getByTestId('btn-feedback-close').click()
      continue
    }
    if (await page.getByTestId('choice-btn-0').isVisible()) {
      await page.getByTestId('choice-btn-0').click()
      continue
    }
    await page.getByTestId('message-window').click()
    await page.waitForTimeout(STEP_WAIT_MS)
  }
  await expect(result).toBeVisible()
}

/** エンディング本文を最終行まで送り、閉じるボタンを押す。上限は時間で決める。 */
export async function finishEnding(page: Page, timeoutMs = 10_000) {
  const close = page.getByTestId('btn-ending-close')
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    if (await close.isVisible()) break
    await page.getByTestId('ending-window').click()
  }
  await close.click()
}
