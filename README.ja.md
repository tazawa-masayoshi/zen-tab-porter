# Zen Tab Porter

[English](README.md)

Zen Browser の Essentials・ピン留めタブ・フォルダ構造を、ブラウザコンソールスクリプトでエクスポート / インポートするツールです。

## なぜ必要？

Zen Browser には以下のエクスポート / インポート機能がありません：

- **Essentials**（ワークスペースをまたいで表示されるタブ）
- **ピン留めタブ**
- **フォルダ構造**

PC を移行するとき、これらをすべて手動で再設定する必要があります。Zen Tab Porter はこの作業を 2 つのスクリプトで自動化します。

## 使い方

### 事前準備

コンソールのコマンド入力を有効にします（初回のみ）：

1. Zen Browser のアドレスバーに `about:config` と入力
2. `devtools.chrome.enabled` を検索
3. `true` に変更

### エクスポート（旧 PC）

1. **ブラウザコンソール**を開く：`Cmd+Shift+J`（macOS）/ `Ctrl+Shift+J`（Windows/Linux）
2. [`export.js`](export.js) の中身をすべてコピー
3. コンソール下部の入力欄に貼り付けて **Enter**
4. JSON ファイルが自動的にダウンロードされます

### インポート（新 PC）

1. **ブラウザコンソール**を開く：`Cmd+Shift+J`（macOS）/ `Ctrl+Shift+J`（Windows/Linux）
2. [`import.js`](import.js) の中身をすべてコピー
3. コンソール下部の入力欄に貼り付けて **Enter**
4. ファイル選択ダイアログでエクスポートした JSON を選択
5. インポート完了まで待機（進捗はコンソールにログ出力されます）

> **注意**: 貼り付け時に「Scam Warning!」と表示された場合は、先に `allow pasting` と入力して Enter を押してください。

## エクスポート対象

| カテゴリ | エクスポート | 備考 |
|---------|------------|------|
| Essentials | ○ | ワークスペースごと |
| ピン留めタブ | ○ | ワークスペースごと |
| フォルダ | ○ | ネストされたサブフォルダも含む |
| 通常タブ | × | セッション固有のため対象外 |
| ワークスペース | 名前のみ | インポート前に手動作成が必要 |

## エクスポート形式

```json
{
  "version": "1.0",
  "exportedAt": "2026-02-10T12:00:00.000Z",
  "workspaces": [
    {
      "id": "workspace-uuid",
      "name": "Default",
      "essentials": [
        { "type": "tab", "url": "https://...", "title": "..." }
      ],
      "pinnedTabs": [
        { "type": "tab", "url": "https://...", "title": "..." },
        {
          "type": "folder",
          "name": "SNS",
          "children": [
            { "type": "tab", "url": "https://...", "title": "..." }
          ]
        }
      ]
    }
  ]
}
```

## 制限事項

- `about:`, `chrome://`, `resource://`, `moz-extension://` で始まる内部ページはスキップされます（セキュリティ制約）
- 通常（ピン留めでない）タブはエクスポートされません
- ワークスペースの自動作成は行いません — インポート前に新 PC で手動作成してください
- フォルダ API（`gZenFolders`）が利用できないバージョンでは、フォルダはフラットなピン留めタブとしてインポートされます

## 互換性

- Zen Browser（Firefox ベース）
- ブラウザコンソール（`Cmd+Shift+J` / `Ctrl+Shift+J`）が必要

## ライセンス

MIT
