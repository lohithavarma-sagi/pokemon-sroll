const REELS = /instagram\.com\/reels?(?:\/|$|\?)/;

let passes = 0;
let busy = false;
let banner;

function onReels() {
  return REELS.test(location.href);
}

const DEFAULT_GAME_URL = "http://localhost:5173/explore";
let popup;
let popupDismissedAt = 0;

/** Full pop-up when the passes are used up: no more scrolls, go walk again. */
async function showOutOfPasses() {
  document.querySelectorAll("video").forEach((video) => video.pause());
  if (popup || Date.now() - popupDismissedAt < 1500) return;
  const { gameUrl } = await chrome.storage.local.get("gameUrl");
  const target = typeof gameUrl === "string" && /^https?:\/\//.test(gameUrl) ? `${gameUrl}/explore` : DEFAULT_GAME_URL;

  popup = document.createElement("div");
  popup.id = "scrollies-out-of-passes";
  popup.setAttribute("role", "dialog");
  popup.setAttribute("aria-modal", "true");
  popup.setAttribute("aria-labelledby", "scrollies-out-title");
  popup.innerHTML = `
    <div class="scrollies-card">
      <p class="scrollies-eyebrow">Pokémon Scroll</p>
      <h2 id="scrollies-out-title">No more scrolls</h2>
      <p>You've used all your Reel Passes. Go back and walk to a Scrollie to earn another — each one unlocks exactly one Reel.</p>
      <div class="scrollies-actions">
        <a class="scrollies-primary" href="${target}">Back to Pokémon Scroll</a>
        <button type="button" class="scrollies-secondary">Close</button>
      </div>
    </div>`;
  popup.querySelector("button").addEventListener("click", () => {
    popup?.remove();
    popup = undefined;
    popupDismissedAt = Date.now();
  });
  document.documentElement.appendChild(popup);
  popup.querySelector("a")?.focus();
}

function hideOutOfPasses() {
  popup?.remove();
  popup = undefined;
}

function ensureBanner() {
  if (banner) return banner;
  banner = document.createElement("div");
  banner.id = "scrollies-reel-gate";
  banner.setAttribute("role", "status");
  document.documentElement.appendChild(banner);
  return banner;
}

function paint() {
  if (!onReels()) {
    banner?.remove();
    banner = undefined;
    return;
  }
  const node = ensureBanner();
  if (passes > 0) {
    node.className = "is-open";
    node.textContent = `${passes} Reel ${passes === 1 ? "pass" : "passes"}. The next scroll uses one, then this feed locks.`;
    return;
  }
  node.className = "is-locked";
  node.textContent = "Reels are locked. Walk to a Scrollie to unlock exactly one scroll.";
}

function block(event) {
  event.preventDefault();
  event.stopPropagation();
}

/** A blocked scroll attempt: lock the feed and show the pop-up. */
function refuse(event) {
  block(event);
  paint();
  void showOutOfPasses();
}

async function refresh() {
  try {
    const response = await chrome.runtime.sendMessage({ type: "balance" });
    passes = Math.max(0, Math.floor(Number(response?.reelPasses) || 0));
  } catch {
    passes = 0;
  }
  paint();
  // Opening Reels with nothing left shows the pop-up once; a scroll attempt shows it again.
  if (onReels() && passes < 1 && !autoShown) {
    autoShown = true;
    void showOutOfPasses();
  }
  if (passes > 0) {
    autoShown = false;
    hideOutOfPasses();
  }
}

let autoShown = false;

function directionOf(event) {
  if (event.type === "wheel") return event.deltaY > 12 ? "next" : event.deltaY < -12 ? "back" : null;
  if (event.type === "keydown") {
    if (["ArrowDown", "PageDown", "j", "J"].includes(event.key)) return "next";
    if (event.key === " " && !event.shiftKey) return "next";
    if (["ArrowUp", "PageUp", "k", "K"].includes(event.key)) return "back";
  }
  return null;
}

function onIntent(event) {
  if (!onReels()) return;
  const direction = directionOf(event);
  if (!direction || direction === "back") return;
  if (busy) {
    block(event);
    return;
  }
  if (passes < 1) {
    refuse(event);
    return;
  }
  busy = true;
  passes -= 1;
  paint();
  chrome.runtime
    .sendMessage({ type: "consume", requestId: crypto.randomUUID() })
    .then((result) => {
      passes = Math.max(0, Math.floor(Number(result?.remaining) || 0));
      if (!result?.granted) passes = 0;
    })
    .finally(() => {
      busy = false;
      paint();
    });
}

let touchStartY = null;
window.addEventListener(
  "touchstart",
  (event) => {
    touchStartY = event.changedTouches[0]?.clientY ?? null;
  },
  { capture: true, passive: true },
);
window.addEventListener(
  "touchmove",
  (event) => {
    if (touchStartY === null) return;
    const y = event.changedTouches[0]?.clientY ?? touchStartY;
    if (touchStartY - y < 36) return;
    touchStartY = y;
    if (busy) {
      block(event);
      return;
    }
    if (passes < 1) {
      refuse(event);
      return;
    }
    busy = true;
    passes -= 1;
    paint();
    chrome.runtime
      .sendMessage({ type: "consume", requestId: crypto.randomUUID() })
      .then((result) => {
        passes = result?.granted ? Math.max(0, Math.floor(Number(result.remaining) || 0)) : 0;
      })
      .finally(() => {
        busy = false;
        paint();
      });
  },
  { capture: true, passive: false },
);

window.addEventListener("wheel", onIntent, { capture: true, passive: false });
window.addEventListener("keydown", onIntent, { capture: true });
chrome.storage.onChanged.addListener(() => void refresh());
setInterval(() => void refresh(), 3000);
void refresh();
