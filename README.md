# Meet 退室ガード

Google Meet の退出確認画面で、全員の会議を終了する操作の押し間違いを防ぐ Chrome / Edge 拡張機能です。TypeScript で実装しています。

| ライト | ダーク |
| --- | --- |
| ![ライト配色の退出確認画面。左に赤い枠の「通話を終了して全員を退出させる」、右に青い「終了せずに自分だけ退出」](image/light.png) | ![ダーク配色の退出確認画面。ボタンの配置はライトと同じ](image/dark.png) |
| ![ライト配色の録画中の画面。「通話を終了して全員を退出させる」は無効](image/light-rec.png) | ![ダーク配色の録画中の画面。「通話を終了して全員を退出させる」は無効](image/dark-rec.png) |

- 「全員を退出させる」を左、「自分だけ退出」を右へ入れ替えます。狭い画面では全員終了が上、自分だけ退出が下になります。
- Google の最新ブランドガイドラインおよび Material Design 3（M3）規格に準拠：ピル型ボタン（角丸 100px）、M3 ダイアログ仕様（角丸 28px、パディング 24px）、Google Sans / Material 3 カラーパレット（Primary Blue: `rgb(11 87 208)`、Destructive Error Red: `rgb(179 38 30)`、ダークでは `rgb(168 199 250)` と `rgb(242 184 181)`）を採用しています。
- ボタンが載っているダイアログの背景色を見て、ライト／ダークの配色を切り替えます。Meet の Appearance 設定は OS やブラウザーの設定と異なる場合があるため、`prefers-color-scheme` では判定しません。追加確認ダイアログも同じ配色になります。
- 自分だけ退出を青い塗りつぶし（プライマリ）、全員終了を赤い枠（エラー）で強調し、ボタン間の余白を広げます。
- ボタンを押している間は角丸が8pxに変形し、離すとピル型に戻ります。[Material 3のWeb向け換算表](https://m3.material.io/styles/motion/overview/specs)のStandard default spatial（500ms、`cubic-bezier(0.27, 1.06, 0.18, 1)`）を形状の変化に採用しています（動きを減らす設定では即時切り替え）。
- 全員終了には、確認チェック付きの追加ダイアログを表示します。初期フォーカスはキャンセルです。
- マウス、Enter / Space、タッチに対応します。録画などで無効化された終了ボタンは有効化しません。
- 日本語・英語の退出確認ダイアログ／メニューに対応します。

## 開発

Node.js 24 以上、pnpm、Google Chrome が必要です。

```powershell
pnpm install --frozen-lockfile
pnpm run check
pnpm test
```

`pnpm run check` は Biome による整形・lint・import の並び順の安全な自動修正と、ソース・開発用スクリプトの型チェックを実行します。修正できない違反や警告が残った場合は失敗します。

`pnpm test` はビルド後に Playwright のテストを実行します。`pnpm test --headed` でブラウザーを表示して実行できます。

ビルドでは `dist/` を作り直し、JavaScript と静的ファイルを出力します。`dist/` 内の ZIP も削除されるので、配布物が必要な場合は最後にパッケージを作成してください。

## インストール

1. `pnpm run build` を実行します。
2. Chrome は `chrome://extensions`、Edge は `edge://extensions` を開きます。
3. 「デベロッパーモード」を有効にし、「パッケージ化されていない拡張機能を読み込む」で **`dist/extension/`** を選びます。
4. 開いている Google Meet のタブを再読み込みします。

更新時は再ビルドし、拡張機能の管理画面の再読み込みボタンを押して、Meet のタブも再読み込みしてください。

ZIP から導入する場合は、展開して `manifest.json` があるフォルダーを読み込んでください。Node.js や pnpm は不要です。

## デモと配布

ビルド後、`dist/demo/index.html` をブラウザーで開くと、実際の会議に接続せずに配置変更・追加確認・終了不可状態・ダークモードの配色を試せます。拡張機能と同じ JavaScript / CSS を使用しています。

```powershell
pnpm run package
```

再ビルドして、`dist/meet-exit-guard-<version>.zip` を生成します。ZIP には拡張機能の実行に必要な `manifest.json`、`content.js`、`content.css` の3ファイルだけを含めます。

## ディレクトリー構成

```text
src/
  extension/             # 拡張機能の TypeScript・CSS・manifest
    content.ts           # ボタンの配置・イベントの保護・状態管理
    labels.ts            # ボタン認識・表示状態の判定
    theme.ts             # 背景色によるライト／ダークの判定
    confirmation.ts      # 追加確認画面の生成・フォーカス操作
    confirmation-copy.ts # 追加確認画面の日英の文言
  demo/                  # ローカルデモの TypeScript・HTML
scripts/                 # TypeScript のビルド・ZIP作成スクリプト
tests/
  guard.spec.ts          # 操作・配置のブラウザーテスト
  theme.spec.ts          # 配色のブラウザーテスト
  helpers.ts             # テストの共通処理
  fixtures/              # 提供された Google Meet の HTML
docs/references/         # 提供された画面キャプチャ
image/                   # README に載せる画面キャプチャ
dist/                    # 生成物（Git管理対象外）
  extension/             # Chrome / Edge に読み込むフォルダー
  demo/                  # ビルド済みデモ
  meet-exit-guard-*.zip   # 配布用ZIP
```

## 動作の範囲

ページ上の終了確認ダイアログ／メニューのボタンを保護します。認識は可読のボタン名と `role` に基づき、Google の難読化クラス名には依存しません。ボタンの既存イベントと無効状態を維持し、追加確認後のみ元の終了ボタンを一度クリックします。確認中に対象ボタンが削除・無効化・非表示化されるなど、認識できなくなった場合は確認を閉じます。

Google Meet の UI・ボタン名変更や、ページが直接内部処理を呼ぶ終了操作は保護対象外になる可能性があります。提供された HTML とローカルの模擬画面で検証しています。実際の Google Meet での動作は、参加者のいないテスト会議で確認してください。

拡張機能には通信・データ収集・外部ライブラリーを含めていません。対象サイトは `https://meet.google.com/*` のみです。Manifest V3 の静的 content script を使用しています（[Chrome 公式ドキュメント](https://developer.chrome.com/docs/extensions/develop/concepts/content-scripts)）。ZIP作成用の依存関係は開発時だけ使用します。
