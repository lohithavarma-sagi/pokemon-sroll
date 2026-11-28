// Pokémon Scroll — Instagram Reel gate.
// One Reel ticket = one Reel. Every new Reel opened on Instagram (/reel/<id> or /reels/<id>)
// spends one ticket from the player's account. With no tickets left, ALL of Instagram is
// locked behind a full-screen screen that can't be dismissed; its only action is to go back
// to the game and walk to a Scrollie. Earning a ticket unlocks it automatically.
// (Built on the Reel gate from the combined branch: background.js / reelGate.js.)

const REEL_PATH = /^\/reels?\/([A-Za-z0-9_-]+)/;
const DEFAULT_GAME_URL = "http://localhost:5173";

let tickets = 0;
let ready = false; // true once the real balance has been read
let allowedReel = null; // the Reel just paid for — viewable until the player moves on
let charging = false;
let lastUrl = "";
let lockNode = null;
let bannerNode = null;
let gameUrl = DEFAULT_GAME_URL;

function reelIdOf(pathname) {
  const match = REEL_PATH.exec(pathname);
  return match ? match[1] : null;
}

function isLocked() {
  return Boolean(lockNode);
}

// ---------------------------------------------------------------- balance

async function readBalance() {
  try {
    const response = await chrome.runtime.sendMessage({ type: "balance" });
    tickets = Math.max(0, Math.floor(Number(response?.reelPasses) || 0));
  } catch {
    tickets = 0;
  }
  try {
    const stored = await chrome.storage.local.get("gameUrl");
    if (typeof stored.gameUrl === "string" && /^https?:\/\//.test(stored.gameUrl)) gameUrl = stored.gameUrl;
  } catch {
    /* keep default */
  }
  ready = true;
}

/** Spends one ticket for this Reel. The request id makes it idempotent: the same Reel is never charged twice. */
async function charge(reelId) {
  try {
    const result = await chrome.runtime.sendMessage({ type: "consume", requestId: `reel:${reelId}` });
    tickets = Math.max(0, Math.floor(Number(result?.remaining) || 0));
    return Boolean(result?.granted);
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------- the lock screen

function stopMedia() {
  document.querySelectorAll("video, audio").forEach((media) => {
    try {
      media.pause();
      media.muted = true;
    } catch {
      /* ignore */
    }
  });
}

function buildLock() {
  const node = document.createElement("div");
  node.id = "scrollies-lock";
  node.setAttribute("role", "alertdialog");
  node.setAttribute("aria-modal", "true");
  node.setAttribute("aria-labelledby", "scrollies-lock-title");
  node.setAttribute("aria-describedby", "scrollies-lock-text");
  node.innerHTML = `
    <div class="scrollies-lock__card">
      <p class="scrollies-lock__eyebrow">Pokémon Scroll</p>
      <div class="scrollies-lock__ticket" aria-hidden="true">0</div>
      <h1 id="scrollies-lock-title">Out of Reel tickets</h1>
      <p id="scrollies-lock-text">You've watched all the Reels your tickets allow. Instagram stays locked until you walk to a Scrollie and earn another ticket — one ticket, one Reel.</p>
      <a class="scrollies-lock__button" href="${gameUrl}/explore">Go walk in Pokémon Scroll</a>
    </div>`;
  return node;
}

function lock() {
  stopMedia();
  document.documentElement.classList.add("scrollies-locked");
  if (lockNode && lockNode.isConnected) return;
  lockNode = buildLock();
  document.documentElement.appendChild(lockNode);
  lockNode.querySelector("a")?.focus();
  hideBanner();
}

function unlock() {
  document.documentElement.classList.remove("scrollies-locked");
  lockNode?.remove();
  lockNode = null;
}

// Keep the lock in place even if the page re-renders or removes it.
new MutationObserver(() => {
  if (lockNode && !lockNode.isConnected) {
    lockNode = null;
    lock();
  }
}).observe(document.documentElement, { childList: true, subtree: false });

// While locked: nothing scrolls, no keys reach Instagram, media stays stopped.
function swallow(event) {
  if (!isLocked()) return;
  if (event.type === "keydown") {
    // Allow reaching and pressing the lock screen's own button.
    const inLock = lockNode?.contains(event.target);
    if (inLock && (event.key === "Enter" || event.key === "Tab" || event.key === " ")) return;
    if (event.key === "Tab") {
      event.preventDefault();
      lockNode?.querySelector("a")?.focus();
      return;
    }
  }
  if (event.type === "click" || event.type === "pointerdown") {
    if (lockNode?.contains(event.target)) return;
  }
  event.preventDefault();
  event.stopImmediatePropagation();
}
for (const type of ["wheel", "touchmove", "keydown", "click", "pointerdown", "contextmenu"]) {
  window.addEventListener(type, swallow, { capture: true, passive: false });
}
document.addEventListener("play", (event) => isLocked() && event.target?.pause?.(), true);

// ---------------------------------------------------------------- small status banner on Reels

function showBanner() {
  if (!reelIdOf(location.pathname) || isLocked()) return hideBanner();
  if (!bannerNode || !bannerNode.isConnected) {
    bannerNode = document.createElement("div");
    bannerNode.id = "scrollies-reel-gate";
    bannerNode.setAttribute("role", "status");
    document.documentElement.appendChild(bannerNode);
  }
  bannerNode.className = tickets > 0 ? "is-open" : "is-last";
  bannerNode.textContent =
    tickets > 0
      ? `${tickets} Reel ${tickets === 1 ? "ticket" : "tickets"} left. Each new Reel uses one.`
      : "Last Reel. The next one locks Instagram until you walk to a Scrollie.";
}

function hideBanner() {
  bannerNode?.remove();
  bannerNode = null;
}

// ---------------------------------------------------------------- the rule

async function evaluate() {
  if (!ready) await readBalance();
  const reelId = reelIdOf(location.pathname);

  // Watching the Reel that was just paid for: allowed.
  if (reelId && reelId === allowedReel) {
    unlock();
    showBanner();
    return;
  }

  // A new Reel: it costs one ticket.
  if (reelId) {
    if (tickets < 1) return lock();
    if (charging) return;
    charging = true;
    const granted = await charge(reelId);
    charging = false;
    if (!granted) return lock();
    allowedReel = reelId;
    unlock();
    showBanner();
    return;
  }

  // Anywhere else on Instagram: open while tickets remain, locked at zero.
  allowedReel = null;
  hideBanner();
  if (tickets < 1) lock();
  else unlock();
}

function onUrlMaybeChanged() {
  if (location.href === lastUrl) return;
  lastUrl = location.href;
  void evaluate();
}

// Instagram is a single-page app: watch for URL changes.
setInterval(onUrlMaybeChanged, 300);
window.addEventListener("popstate", onUrlMaybeChanged);

// Balance changes (tickets earned in the game, or spent in another tab).
chrome.storage.onChanged.addListener(async () => {
  await readBalance();
  if (isLocked() && tickets > 0) {
    allowedReel = null;
    lastUrl = "";
    unlock();
  }
  void evaluate();
});

// Media keeps getting created by Instagram; keep it stopped while locked.
setInterval(() => isLocked() && stopMedia(), 500);

void readBalance().then(onUrlMaybeChanged);
