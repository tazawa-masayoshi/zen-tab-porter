/**
 * Zen Tab Porter — Import
 *
 * Restores Essentials, pinned tabs, and folder structure from an exported JSON.
 * Run in the Browser Console (Cmd+Shift+J / Ctrl+Shift+J).
 */
(async () => {
  "use strict";

  const TAG = "[zen-tab-porter]";

  if (typeof gBrowser === "undefined") {
    console.error(
      TAG,
      "gBrowser not found. Please run this in the Browser Console (Cmd+Shift+J), not the Web Console (F12).",
    );
    return;
  }

  const SKIP = ["about:", "chrome:", "resource:", "moz-extension:"];
  const shouldSkip = (url) => !url || SKIP.some((p) => url.startsWith(p));
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  /* ── File picker ── */

  let data;
  try {
    data = await new Promise((resolve, reject) => {
      const fp = Cc["@mozilla.org/filepicker;1"].createInstance(
        Ci.nsIFilePicker,
      );
      fp.init(
        window.browsingContext ?? window,
        "Zen Tab Porter — Select JSON",
        Ci.nsIFilePicker.modeOpen,
      );
      fp.appendFilter("JSON", "*.json");

      fp.open(async (rv) => {
        if (rv !== Ci.nsIFilePicker.returnOK)
          return reject(new Error("File selection cancelled."));
        try {
          const text = await IOUtils.readUTF8(fp.file.path);
          resolve(JSON.parse(text));
        } catch (e) {
          reject(e);
        }
      });
    });
  } catch (e) {
    console.error(TAG, e.message);
    return;
  }

  /* ── Validate ── */

  if (!data?.version || !Array.isArray(data?.workspaces)) {
    console.error(TAG, "Invalid file format.");
    return;
  }
  if (data.version !== "1.0") {
    console.warn(
      TAG,
      `Unknown version "${data.version}". Attempting import anyway...`,
    );
  }

  console.log(TAG, `Loaded export from ${data.exportedAt}`);
  console.log(TAG, `${data.workspaces.length} workspace(s) to import.`);

  /* ── State ── */

  const stats = { essentials: 0, pinned: 0, folders: 0, skipped: 0 };

  const hasFolderAPI =
    typeof gZenFolders !== "undefined" &&
    typeof gZenFolders.createFolder === "function";
  if (!hasFolderAPI) {
    console.warn(
      TAG,
      "gZenFolders unavailable. Folders will be imported as flat pinned tabs.",
    );
  }

  /* ── Helpers ── */

  function addTab(url, wsId) {
    const tab = gBrowser.addTab(url, {
      triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal(),
      skipAnimation: true,
      inBackground: true,
    });
    if (wsId && wsId !== "default") {
      tab.setAttribute("zen-workspace-id", wsId);
    }
    return tab;
  }

  async function importFolder(folder, wsId) {
    const tabs = [];

    for (const child of folder.children) {
      if (child.type !== "tab") continue;
      if (shouldSkip(child.url)) {
        stats.skipped++;
        continue;
      }
      try {
        const tab = addTab(child.url, wsId);
        gBrowser.pinTab(tab);
        tabs.push(tab);
        stats.pinned++;
        await sleep(100);
      } catch (e) {
        console.warn(TAG, `  Skip: ${child.url} -`, e.message);
        stats.skipped++;
      }
    }

    // Create folder if we have tabs and the API is available
    if (tabs.length && hasFolderAPI) {
      try {
        const el = await gZenFolders.createFolder({
          tabs,
          skipRename: true,
        });
        // Rename folder
        try {
          el.label = folder.name;
        } catch {
          const lbl = el.querySelector(".tab-group-label");
          if (lbl) lbl.textContent = folder.name;
        }
        stats.folders++;
        console.log(TAG, `  Folder: ${folder.name} (${tabs.length} tabs)`);
      } catch (e) {
        console.warn(
          TAG,
          `  Could not create folder "${folder.name}":`,
          e.message,
        );
      }
    }

    // Recurse into sub-folders
    for (const child of folder.children) {
      if (child.type === "folder") await importFolder(child, wsId);
    }
  }

  async function importFlat(folder, wsId) {
    for (const child of folder.children) {
      if (child.type === "tab") {
        if (shouldSkip(child.url)) {
          stats.skipped++;
          continue;
        }
        try {
          const tab = addTab(child.url, wsId);
          gBrowser.pinTab(tab);
          stats.pinned++;
          await sleep(100);
        } catch {
          stats.skipped++;
        }
      } else if (child.type === "folder") {
        await importFlat(child, wsId);
      }
    }
  }

  /* ── Process workspaces ── */

  for (const workspace of data.workspaces) {
    console.log(TAG, `Workspace: ${workspace.name}`);

    // Essentials
    for (const item of workspace.essentials) {
      if (shouldSkip(item.url)) {
        stats.skipped++;
        continue;
      }
      try {
        const tab = addTab(item.url, workspace.id);
        gBrowser.pinTab(tab);
        tab.setAttribute("zen-essential", "true");
        stats.essentials++;
        await sleep(100);
      } catch (e) {
        console.warn(TAG, `  Skip essential: ${item.url} -`, e.message);
        stats.skipped++;
      }
    }

    // Pinned tabs & folders
    for (const item of workspace.pinnedTabs) {
      if (item.type === "folder") {
        await (hasFolderAPI ? importFolder : importFlat)(item, workspace.id);
      } else {
        if (shouldSkip(item.url)) {
          stats.skipped++;
          continue;
        }
        try {
          const tab = addTab(item.url, workspace.id);
          gBrowser.pinTab(tab);
          stats.pinned++;
          await sleep(100);
        } catch (e) {
          console.warn(TAG, `  Skip: ${item.url} -`, e.message);
          stats.skipped++;
        }
      }
    }
  }

  /* ── Summary ── */

  console.log(`${TAG} Import complete!`);
  console.log(`  Essentials : ${stats.essentials}`);
  console.log(`  Pinned tabs: ${stats.pinned}`);
  console.log(`  Folders    : ${stats.folders}`);
  console.log(`  Skipped    : ${stats.skipped}`);
})();
