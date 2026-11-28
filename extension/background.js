import { applyConsume } from "./reelGate.js";

const EMPTY = { reelPasses: 0, spentIds: [], pendingSpends: [] };

async function readState() {
  const data = await chrome.storage.local.get(["reelPasses", "spentIds", "pendingSpends"]);
  return {
    reelPasses: typeof data.reelPasses === "number" ? data.reelPasses : 0,
    spentIds: Array.isArray(data.spentIds) ? data.spentIds : [],
    pendingSpends: Array.isArray(data.pendingSpends) ? data.pendingSpends : [],
  };
}

async function writeState(state) {
  await chrome.storage.local.set({
    reelPasses: state.reelPasses,
    spentIds: state.spentIds.slice(-200),
    pendingSpends: state.pendingSpends.slice(-200),
  });
}

async function pingGameTabs() {
  const tabs = await chrome.tabs.query({ url: ["http://127.0.0.1/*", "http://localhost/*"] });
  await Promise.all(
    tabs.map(async (tab) => {
      if (!tab.id) return;
      try {
        await chrome.tabs.sendMessage(tab.id, { type: "applySpends" });
      } catch {
        // The game tab may not have the content script yet.
      }
    }),
  );
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === "balance") {
    readState().then((state) => sendResponse({ reelPasses: state.reelPasses }));
    return true;
  }

  if (message?.type === "syncFromGame") {
    readState().then((state) => sendResponse({ pendingSpends: state.pendingSpends }));
    return true;
  }

  if (message?.type === "gameBalance") {
    const reported = Math.max(0, Math.floor(Number(message.reelPasses) || 0));
    const applied = new Set(Array.isArray(message.applied) ? message.applied : []);
    readState().then(async (state) => {
      const pendingSpends = state.pendingSpends.filter((id) => !applied.has(id));
      await writeState({
        ...state,
        reelPasses: Math.max(0, reported - pendingSpends.length),
        pendingSpends,
      });
      sendResponse({ ok: true });
    });
    return true;
  }

  if (message?.type === "consume") {
    const requestId = typeof message.requestId === "string" ? message.requestId : "";
    readState()
      .then(async (state) => {
        const next = requestId ? applyConsume(state, requestId) : { ...EMPTY, ...state, granted: false };
        await writeState(next);
        if (next.granted && next.pendingSpends.length > state.pendingSpends.length) void pingGameTabs();
        return { granted: Boolean(next.granted), remaining: next.reelPasses };
      })
      .then(sendResponse);
    return true;
  }

  return false;
});
