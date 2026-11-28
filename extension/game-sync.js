const SAVE_KEY = "pokemon-scroll:demo:v2";
const SPEND_KEY = "scrollies:reel-spend-ids:v1";

function readPasses() {
  try {
    const save = JSON.parse(localStorage.getItem(SAVE_KEY) || "null");
    return save && typeof save.reelPasses === "number" ? save.reelPasses : null;
  } catch {
    return null;
  }
}

function readSpendIds() {
  try {
    const parsed = JSON.parse(localStorage.getItem(SPEND_KEY) || "[]");
    return Array.isArray(parsed) ? parsed.filter((id) => typeof id === "string") : [];
  } catch {
    return [];
  }
}

function notifyPage() {
  const script = document.createElement("script");
  script.src = chrome.runtime.getURL("page-ping.js");
  script.onload = () => script.remove();
  document.documentElement.appendChild(script);
}

function applySpend(requestId) {
  const ids = readSpendIds();
  if (ids.includes(requestId)) return true;
  const raw = localStorage.getItem(SAVE_KEY);
  if (!raw) return false;
  const save = JSON.parse(raw);
  if (typeof save.reelPasses !== "number" || save.reelPasses < 1) return false;
  save.reelPasses -= 1;
  localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  localStorage.setItem(SPEND_KEY, JSON.stringify([...ids, requestId].slice(-200)));
  notifyPage();
  return true;
}

async function pull() {
  const response = await chrome.runtime.sendMessage({ type: "syncFromGame" });
  const applied = [];
  for (const id of response?.pendingSpends ?? []) {
    if (applySpend(id)) applied.push(id);
  }
  const passes = readPasses();
  if (passes !== null) await chrome.runtime.sendMessage({ type: "gameBalance", reelPasses: passes, applied });
}

chrome.runtime.onMessage.addListener((message) => {
  if (message?.type === "applySpends") void pull();
});

// Remember where the game runs, for the Instagram pop-up's "Back to Pokémon Scroll" link.
void chrome.storage.local.set({ gameUrl: location.origin });

void pull();
setInterval(() => void pull(), 2000);
