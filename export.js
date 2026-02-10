/**
 * Zen Tab Porter — Export
 *
 * Exports Essentials, pinned tabs, and folder structure from Zen Browser as JSON.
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

  const toTabData = (tab) => ({
    type: "tab",
    url: tab.linkedBrowser?.currentURI?.spec ?? "",
    title: tab.label ?? "",
  });

  /* ── Workspace name resolution ── */

  const wsNames = new Map();
  try {
    if (typeof ZenWorkspaces !== "undefined") {
      const raw = ZenWorkspaces._workspaces;
      const list =
        typeof raw === "function" ? await raw.call(ZenWorkspaces) : raw;
      if (Array.isArray(list)) list.forEach((w) => wsNames.set(w.uuid, w.name));
    }
  } catch (e) {
    console.warn(TAG, "Could not resolve workspace names:", e.message);
  }

  /* ── Build folder tree (recursive) ── */

  const allTabs = [...gBrowser.tabs];

  function buildFolder(el) {
    const name =
      el.querySelector(".tab-group-label")?.textContent?.trim() ?? "Unnamed";
    const children = [];

    // Tabs whose immediate parent folder is this element
    for (const t of allTabs) {
      if (t.closest("zen-folder") !== el) continue;
      if (t.getAttribute("zen-empty-tab") === "true") continue;
      const d = toTabData(t);
      if (!shouldSkip(d.url)) children.push(d);
    }

    // Direct child sub-folders
    const container = el.querySelector(".tab-group-container");
    if (container) {
      for (const child of container.children) {
        if (child.tagName?.toLowerCase() === "zen-folder") {
          const sub = buildFolder(child);
          if (sub.children.length) children.push(sub);
        }
      }
    }

    return { type: "folder", name, children };
  }

  /* ── Classify tabs by workspace ── */

  const wsMap = new Map();
  const ensureWs = (id) => {
    if (!wsMap.has(id))
      wsMap.set(id, {
        id,
        name: wsNames.get(id) ?? id,
        essentials: [],
        pinnedTabs: [],
      });
    return wsMap.get(id);
  };

  const inFolder = new Set();

  // Top-level folders (not nested inside another folder)
  const topFolders = [...document.querySelectorAll("zen-folder")].filter(
    (f) => !f.parentElement?.closest("zen-folder"),
  );

  for (const el of topFolders) {
    const tree = buildFolder(el);

    // Determine workspace from first real tab in the folder
    const first = allTabs.find(
      (t) =>
        t.closest("zen-folder") === el &&
        t.getAttribute("zen-empty-tab") !== "true",
    );
    const wsId = first?.getAttribute("zen-workspace-id") ?? "default";

    // Mark every tab in this folder subtree as processed
    for (const t of allTabs) {
      let cur = t.closest("zen-folder");
      while (cur) {
        if (cur === el) {
          inFolder.add(t);
          break;
        }
        cur = cur.parentElement?.closest("zen-folder");
      }
    }

    if (tree.children.length) ensureWs(wsId).pinnedTabs.push(tree);
  }

  // Standalone tabs (not in any folder)
  for (const t of allTabs) {
    if (inFolder.has(t) || t.getAttribute("zen-empty-tab") === "true") continue;
    const d = toTabData(t);
    if (shouldSkip(d.url)) continue;

    const wsId = t.getAttribute("zen-workspace-id") ?? "default";
    if (t.getAttribute("zen-essential") === "true") {
      ensureWs(wsId).essentials.push(d);
    } else if (t.pinned) {
      ensureWs(wsId).pinnedTabs.push(d);
    }
    // Non-pinned tabs are intentionally skipped
  }

  const result = {
    version: "1.0",
    exportedAt: new Date().toISOString(),
    workspaces: [...wsMap.values()],
  };

  /* ── Download JSON ── */

  const json = JSON.stringify(result, null, 2);
  const fileName = `zen-tabs-${new Date().toISOString().slice(0, 10)}.json`;

  const blob = new Blob([json], { type: "application/json" });
  const blobUrl = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = blobUrl;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(blobUrl);

  /* ── Summary ── */

  let nE = 0,
    nP = 0,
    nF = 0;
  const count = (items) => {
    for (const i of items) {
      if (i.type === "folder") {
        nF++;
        count(i.children);
      } else {
        nP++;
      }
    }
  };
  for (const w of result.workspaces) {
    nE += w.essentials.length;
    count(w.pinnedTabs);
  }

  console.log(`${TAG} Export complete!`);
  console.log(`  Workspaces : ${result.workspaces.length}`);
  console.log(`  Essentials : ${nE}`);
  console.log(`  Pinned tabs: ${nP}`);
  console.log(`  Folders    : ${nF}`);
  console.log(`  File       : ${fileName}`);
})();
