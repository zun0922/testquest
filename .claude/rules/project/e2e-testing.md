---
paths:
  - "tests/e2e/**"
  - "playwright.config.ts"
  - ".github/workflows/**"
  - "src/utils/*.data.test.ts"
  - "scripts/gen-testdata.mjs"
  - "scripts/strip-testdata.mjs"
---

# E2E・CI・門番テストの事実（TestQuest固有）

判断軸・進め方は `skills/test-automation.skill`（共通・汎用。**固有値は書かない**＝PO方針 2026-12-12）。本ファイルはその TestQuest での具体値。

## テスト用フック

| フック | 効く範囲 | 用途 |
|--------|---------|------|
| `?skipTyping=1` | **本番でも効く**（文字送りを飛ばすだけで害がないため） | 演出待ちを消す。E2E は基本これで開く |
| `?unlockAll=1` | **開発時だけ**（`import.meta.env.DEV` で判定・`SelectScreen.tsx`） | AL 編などロック中の章を開く。本番では無効＝正しい状態 |
| `VITE_SCENARIOS_PATH` | ビルド時の環境変数 | シナリオの読み先を TD 群（`public/data/scenarios_test/`）へ切り替える |
| `VITE_AUDIO_PATH` | 同上 | 音声の読み先を切り替える |
| `data-voice-state` | 常時 | 音声の再生状態を DOM に出す（画面に出ない状態をテストから読む） |

- TD 群は `scripts/gen-testdata.mjs` が生成（手編集禁止・門番＝`src/utils/testdata.test.ts`）
- TD 群は `npm run build` の最後に `scripts/strip-testdata.mjs` が `dist/` から削除する（2026-08-21 に本番で配信されていたのを発見して是正）

## 構成と実測（2026-12-12 時点）

- E2E：`tests/e2e/` に機能名の spec 9本・**53件**（手元 2並列の CI モードで 1.5分）。共通の画面送りは `tests/e2e/helpers.ts`（`playToResult`＝結果画面まで・上限20秒／`finishEnding`＝エンディング本文を送って閉じる・上限10秒。PR fix/e2e-loop-time-budget で追加）。それ以外の操作の関数は各 spec 内
- 単体：Vitest **294件**（`src/utils/*.test.ts` に同居）
- CI：main への push と PR で起動。型 → 実行時依存の脆弱性 → 単体 → E2E。**全体 約2分**（Run 64）
- レポート：CI のときだけ `list`＋`html`。`playwright-report/` を artifact として7日保存。trace は初回リトライ時、スクショは失敗時のみ

## 門番テスト（`*.data.test.ts`）

コンテンツデータとコードの食い違いを単体テスト層で落とす。**データを直すと CI が落ちる**ので、直し忘れが残らない。

| ファイル | 検証内容 |
|---------|---------|
| `scenarios.data.test.ts` | 全シナリオの構造・章別／レベル別の本数・項番の規約 |
| `voice.data.test.ts` | 全セリフに音声があるか・孤児ファイル・manifest とシナリオのハッシュ整合・編成分の充足と話者 |
| `ending.data.test.ts` | 判定に使う理論最大値がシナリオデータと一致するか・背景と立ち絵の実在 |
| `casting.data.test.ts` | 立ち絵の実在・差分の宛先が実在し対象キャラのセリフか・旧キャラ名の残存・差分の付け忘れ |

## 確立した閾値

- **スキップ速度**：140ms＋4ms/字。E2E は「選択肢到達まで 700ms より遅く 4200ms より速い」の**両側**で固定（`skip-backlog.spec.ts`）。経緯＝90ms「速すぎる」→ 580ms 相当で「連打（200〜330ms）より遅く実感がない」→ 現行値でPASS
- **重なり・見切れ**：実データの上限（設問65字・ヒント54字・選択肢36字×3）と**スキーマ上限**（200／100／40×3）の両方で、実際の描画位置から判定（`hint.spec.ts`）

## 落とし穴

- **作業ブランチへ push しただけでは CI は走らない**（トリガーが `push: branches:[main]` と `pull_request`）。PR を作って初めて動く
- **2026-12-12 まで CI の E2E レポートは一度も保存されていなかった**（reporter が `list` だけで `playwright-report/` が作られず、upload は警告だけ出して成功扱い）。CI の設定は**直近の実行の Artifacts を開いて**確かめる
- **画面送りのループを固定回数で回すと flaky になる**（2026-12-12・PR の CI Run 66 で ending.spec 6件・voice.spec 1件がリトライで通過）。設問の前の間合い（0.45〜1.6秒）の間もループが回るため、fl-1-01 を結果画面まで進めるのに必要な回数は並列8で25〜34回・単独で36〜37回（速いマシンほど多い）と上限40回に迫っていた。**上限は時間で決め、`helpers.ts` の関数を使う**
- **リトライで通った成功に注意**：CI は retries=2 のため flaky でも成功表示になる。artifact が急に大きい（Run 64 は257KB、Run 66 は52.9MB）ときはリトライが起きている
- 本番では `?unlockAll=1` が効かないため、スマホ単体では AL 編・エンディングまで到達できない（手動テストは音声ファイルの聞き比べ・スクリーンショットで代替した）

## 手動との分担

- 自動が見る範囲と人が見る範囲の対応表＝テスト仕様書 §8.3（自動化カバレッジ）
- 人手に残したのは ST-M2 の7件（実機の音声再生・音声とテキストの並行・読み上げ品質・声と口調の相性・ヒント文の粒度・エンディング本文の読み味・スキップの体感速度）
