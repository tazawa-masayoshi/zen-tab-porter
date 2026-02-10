# Zen Tab Porter

[Japanese / 日本語](README.ja.md)

Export and import Zen Browser's Essentials, pinned tabs, and folder structure via Browser Console scripts.

## Why?

Zen Browser has no built-in way to export or import:

- **Essentials** (tabs that persist across workspaces)
- **Pinned tabs**
- **Folder structure**

When migrating to a new machine, you'd have to recreate everything manually. Zen Tab Porter automates this with two simple scripts.

## Quick Start

### Export (on old machine)

1. Open the **Browser Console**: `Cmd+Shift+J` (macOS) / `Ctrl+Shift+J` (Windows/Linux)
2. Paste the following one-liner and press **Enter**:

```js
fetch("https://raw.githubusercontent.com/tazawa-masayoshi/zen-tab-porter/main/export.js").then(r=>r.text()).then(eval)
```

3. A JSON file will be downloaded automatically

<details>
<summary>Alternative: manual copy-paste</summary>

Copy the entire contents of [`export.js`](export.js), paste into the console, and press Enter.

</details>

### Import (on new machine)

1. Open the **Browser Console**: `Cmd+Shift+J` (macOS) / `Ctrl+Shift+J` (Windows/Linux)
2. Paste the following one-liner and press **Enter**:

```js
fetch("https://raw.githubusercontent.com/tazawa-masayoshi/zen-tab-porter/main/import.js").then(r=>r.text()).then(eval)
```

3. Select the exported JSON file in the file picker dialog
4. Wait for the import to complete (progress is logged to the console)

<details>
<summary>Alternative: manual copy-paste</summary>

Copy the entire contents of [`import.js`](import.js), paste into the console, and press Enter.

</details>

> **Note**: If the console shows a "Scam Warning!" when you paste, type `allow pasting` and press Enter first.

## What Gets Exported?

| Category | Exported | Notes |
|----------|----------|-------|
| Essentials | Yes | Per-workspace |
| Pinned tabs | Yes | Per-workspace |
| Folders | Yes | Including nested sub-folders |
| Regular tabs | No | Session-specific, not exported |
| Workspaces | Names only | Create workspaces manually before import |

## Export Format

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
          "name": "Social",
          "children": [
            { "type": "tab", "url": "https://...", "title": "..." }
          ]
        }
      ]
    }
  ]
}
```

## Limitations

- **Internal pages** (`about:`, `chrome://`, `resource://`, `moz-extension://`) are skipped — they can't be opened programmatically
- **Regular (non-pinned) tabs** are not exported
- **Workspace creation** is not automatic — create your workspaces on the new machine before importing
- **Folder API** (`gZenFolders`) may not be available in all Zen versions — if missing, folders are imported as flat pinned tabs

## Compatibility

- Zen Browser (Firefox-based)
- Requires Browser Console access (`Cmd+Shift+J` / `Ctrl+Shift+J`)

## License

MIT
