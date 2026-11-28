const REELS = /instagram\.com\/reels?(?:\/|$|\?)/;

let passes = 0;
let busy = false;
let banner;

function onReels() {
  return REELS.test(location.href);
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

async function refresh() {
  try {
    const response = await chrome.runtime.sendMessage({ type: "balance" });
    passes = Math.max(0, Math.floor(Number(response?.reelPasses) || 0));
  } catch {
    passes = 0;
  }
  paint();
}

function directionOf(event) {
  if (event.type === "wheel") return event.deltaY > 12 ? "next" : event.deltaY < -12 ? "back" : null;
  if (event.type === "keydown") {
    if (["ArrowDown", "PageDown", "j", "J"].includes(event.key)) return "next";
    if (event.key === " " && !event.shiftKey) return "next";
    if (["ArrowUp", "PageUp", "k", "K"].includes(event.key)) return "back";
  }
  return null;
}

function block(event) {
  event.preventDefault();
  event.stopPropagation();
}

function onIntent(event) {
  if (!onReels()) return;
  const direction = directionOf(event);
  if (!direction || direction === "back") return;
  if (busy || passes < 1) {
    block(event);
    paint();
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
    if (passes < 1 || busy) {
      event.preventDefault();
      event.stopPropagation();
      paint();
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
