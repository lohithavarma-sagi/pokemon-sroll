// Pokémon Scroll — Instagram Reel gate.
// One Reel ticket = one Reel. A Reel is counted when it comes on screen, detected two ways:
//   1. the page address names a Reel (/reel/<id> or /reels/<id>), and
//   2. a video becomes the main thing on screen (≥ 60% visible) — this catches Reels even
//      when Instagram doesn't change the address (Reels feed, home feed, Explore).
// Both use the same key per Reel and the background never charges a key twice.
// With no tickets left, ALL of Instagram is covered by a lock screen that can't be dismissed;
// its only button goes back to the game. Earning a ticket unlocks it automatically.
// (Built on the Reel gate from the combined branch: background.js / reelGate.js.)

const REEL_PATH = /^\/reels?\/([A-Za-z0-9_-]+)/;
const REEL_LINK = /\/reels?\/([A-Za-z0-9_-]+)/;
const DEFAULT_GAME_URL = "http://localhost:5173";
const VISIBLE = 0.6;

let tickets = 0;
let ready = false;
let gameUrl = DEFAULT_GAME_URL;
let lockNode = null;
let badgeNode = null;
let lastUrl = "";

/** Reels paid for while this page is open, and the one currently being watched. */
const paid = new Set();
let current = { key: null, video: null };
const charging = new Set();
/** Which video the current Reel address belongs to, and the last charge (to merge address + video detection). */
let urlBinding = { id: null, video: null };
let lastCharge = { key: null, video: null, at: 0 };

// ---------------------------------------------------------------- balance

async function readBalance() {
  try {
    const response = await chrome.runtime.sendMessage({ type: "balance" });
    tickets = Math.max(0, Math.floor(Number(response?.reelPasses) || 0));
  } catch {
    tickets = 0; // fail closed: no balance, no Reels
  }
  try {
    const stored = await chrome.storage.local.get("gameUrl");
    if (typeof stored.gameUrl === "string" && /^https?:\/\//.test(stored.gameUrl)) gameUrl = stored.gameUrl;
  } catch {
    /* keep default */
  }
  ready = true;
  paintBadge();
}

async function charge(key) {
  try {
    const result = await chrome.runtime.sendMessage({ type: "consume", requestId: key });
    tickets = Math.max(0, Math.floor(Number(result?.remaining) || 0));
    return Boolean(result?.granted);
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------- Reel identity

function reelIdFromPath() {
  const match = REEL_PATH.exec(location.pathname);
  return match ? match[1] : null;
}

const generatedKeys = new WeakMap();

/** A stable key for the Reel a video belongs to. */
function keyForVideo(video) {
  // A Reel link inside the smallest container that holds only this video (a feed post or Reels item).
  let node = video.parentElement;
  for (let depth = 0; node && depth < 8; depth++, node = node.parentElement) {
    if (node.querySelectorAll("video").length > 1) break; // reached a container with other posts
    const link = node.querySelector('a[href*="/reel/"], a[href*="/reels/"]');
    const match = link && REEL_LINK.exec(link.getAttribute("href") || "");
    if (match) return `reel:${match[1]}`;
  }
  // The address names a Reel: the first video on screen since the address changed IS that Reel.
  // A different video with the same address is a new Reel (so a stuck address can't give free scrolling).
  const fromPath = reelIdFromPath();
  if (fromPath) {
    if (urlBinding.id !== fromPath) urlBinding = { id: fromPath, video: null };
    if (!urlBinding.video || urlBinding.video === video) {
      urlBinding.video = video;
      return `reel:${fromPath}`;
    }
  }
  // Otherwise the video's own source (a new source = a new Reel, even in a reused player).
  // The attribute changes immediately when a player loads the next Reel; currentSrc lags behind.
  const src = video.getAttribute("src") || video.querySelector("source")?.getAttribute("src") || video.currentSrc || "";
  if (src) return `video:${src.split("?")[0]}`;
  if (!generatedKeys.has(video)) generatedKeys.set(video, `video:${crypto.randomUUID()}`);
  return generatedKeys.get(video);
}

function mostlyVisible(video) {
  const known = ratios.get(video);
  if (typeof known === "number") return known >= VISIBLE;
  const rect = video.getBoundingClientRect();
  const visibleHeight = Math.max(0, Math.min(rect.bottom, innerHeight) - Math.max(rect.top, 0));
  return rect.height > 0 && visibleHeight / rect.height >= VISIBLE;
}

/** Pays for a Reel once. Returns false (and locks) when there are no tickets. */
async function spend(key, video) {
  if (!ready) await readBalance();
  if (paid.has(key)) {
    current = { key, video: video ?? current.video };
    unlock();
    return true;
  }
  if (tickets < 1) {
    lock();
    return false;
  }
  if (charging.has(key)) return true;
  charging.add(key);
  const granted = await charge(key);
  charging.delete(key);
  if (!granted) {
    lock();
    return false;
  }
  paid.add(key);
  current = { key, video: video ?? null };
  lastCharge = { key, video: video ?? null, at: Date.now() };
  unlock();
  paintBadge();
  return true;
}

// ---------------------------------------------------------------- detection

const ratios = new WeakMap();
const observed = new WeakSet();

const visibility = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      ratios.set(entry.target, entry.intersectionRatio);
      if (entry.intersectionRatio >= VISIBLE) {
        const key = keyForVideo(entry.target);
        if (key !== current.key) void spend(key, entry.target);
      }
    }
    if (tickets < 1) enforce();
  },
  { threshold: [0, 0.3, VISIBLE, 0.9] },
);

function watch(video) {
  if (observed.has(video)) return;
  observed.add(video);
  visibility.observe(video);
}

function scan(root) {
  if (root instanceof HTMLVideoElement) return watch(root);
  root.querySelectorAll?.("video").forEach(watch);
}

new MutationObserver((mutations) => {
  for (const mutation of mutations) mutation.addedNodes.forEach((node) => node.nodeType === 1 && scan(node));
  // Keep the lock in place even if the page re-renders or removes it.
  if (lockNode && !lockNode.isConnected) {
    lockNode = null;
    lock();
  }
}).observe(document.documentElement, { childList: true, subtree: true });

function currentStillOnScreen() {
  if (current.key && current.key === `reel:${reelIdFromPath()}`) return true;
  return Boolean(current.video && current.video.isConnected && (ratios.get(current.video) ?? 0) >= 0.3);
}

/** At zero tickets, Instagram is locked except for the Reel just paid for while it stays on screen. */
function enforce() {
  if (tickets > 0) return;
  if (currentStillOnScreen()) unlock();
  else lock();
}

async function onUrlMaybeChanged() {
  if (location.href === lastUrl) return;
  lastUrl = location.href;
  if (!ready) await readBalance();
  const id = reelIdFromPath();
  if (id) {
    if (urlBinding.id !== id) urlBinding = { id, video: null };
    const key = `reel:${id}`;
    // The video on screen was charged a moment ago and the address just caught up: same Reel, no second charge.
    const justCharged =
      lastCharge.key?.startsWith("video:") && Date.now() - lastCharge.at < 3000 && lastCharge.video?.isConnected && mostlyVisible(lastCharge.video);
    if (justCharged && !paid.has(key)) {
      paid.add(key);
      urlBinding.video = lastCharge.video;
      current = { key, video: lastCharge.video };
    } else {
      await spend(key, null);
    }
  }
  enforce();
}

setInterval(onUrlMaybeChanged, 300);
window.addEventListener("popstate", () => void onUrlMaybeChanged());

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

function isLocked() {
  return Boolean(lockNode);
}

function lock() {
  stopMedia();
  document.documentElement.classList.add("scrollies-locked");
  if (lockNode && lockNode.isConnected) return;
  lockNode = document.createElement("div");
  lockNode.id = "scrollies-lock";
  lockNode.setAttribute("role", "alertdialog");
  lockNode.setAttribute("aria-modal", "true");
  lockNode.setAttribute("aria-labelledby", "scrollies-lock-title");
  lockNode.setAttribute("aria-describedby", "scrollies-lock-text");
  lockNode.innerHTML = `
    <div class="scrollies-lock__card">
      <p class="scrollies-lock__eyebrow">Pokémon Scroll</p>
      <div class="scrollies-lock__ticket" aria-hidden="true">0</div>
      <h1 id="scrollies-lock-title">Out of Reel tickets</h1>
      <p id="scrollies-lock-text">You've watched all the Reels your tickets allow. Instagram stays locked until you walk to a Scrollie and earn another ticket — one ticket, one Reel.</p>
      <a class="scrollies-lock__button" href="${gameUrl}/explore">Go walk in Pokémon Scroll</a>
    </div>`;
  document.documentElement.appendChild(lockNode);
  lockNode.querySelector("a")?.focus();
  paintBadge();
}

function unlock() {
  if (!lockNode) return;
  document.documentElement.classList.remove("scrollies-locked");
  lockNode.remove();
  lockNode = null;
  paintBadge();
}

// While locked nothing scrolls, no keys or clicks reach Instagram, and media stays stopped.
function swallow(event) {
  if (!isLocked()) return;
  const inLock = lockNode?.contains(event.target);
  if (event.type === "keydown") {
    if (inLock && (event.key === "Enter" || event.key === "Tab" || event.key === " ")) return;
    if (event.key === "Tab") {
      event.preventDefault();
      lockNode?.querySelector("a")?.focus();
      return;
    }
  }
  if ((event.type === "click" || event.type === "pointerdown") && inLock) return;
  event.preventDefault();
  event.stopImmediatePropagation();
}
for (const type of ["wheel", "touchmove", "keydown", "click", "pointerdown", "contextmenu", "scroll"]) {
  window.addEventListener(type, swallow, { capture: true, passive: false });
}
// A video starting to play on screen is a Reel being watched — also catches reused players whose source changed.
document.addEventListener(
  "play",
  (event) => {
    const video = event.target;
    if (!(video instanceof HTMLVideoElement)) return;
    if (isLocked()) return video.pause();
    watch(video);
    if (!mostlyVisible(video)) return;
    const key = keyForVideo(video);
    if (key !== current.key) void spend(key, video);
  },
  true,
);
setInterval(() => isLocked() && stopMedia(), 400);

// ---------------------------------------------------------------- ticket badge (shows the extension is active)

function paintBadge() {
  if (!document.body) return;
  if (!badgeNode || !badgeNode.isConnected) {
    badgeNode = document.createElement("div");
    badgeNode.id = "scrollies-badge";
    badgeNode.setAttribute("role", "status");
    document.documentElement.appendChild(badgeNode);
  }
  badgeNode.hidden = isLocked();
  badgeNode.className = tickets > 0 ? "is-open" : "is-last";
  badgeNode.textContent =
    tickets > 0
      ? `Pokémon Scroll · ${tickets} Reel ${tickets === 1 ? "ticket" : "tickets"} left`
      : "Pokémon Scroll · last ticket used — the next Reel locks Instagram";
}

// ---------------------------------------------------------------- balance changes

chrome.storage.onChanged.addListener(async () => {
  await readBalance();
  if (tickets > 0 && isLocked()) {
    current = { key: null, video: null };
    unlock();
    lastUrl = "";
  }
  void onUrlMaybeChanged();
  if (tickets < 1) enforce();
});

document.addEventListener("DOMContentLoaded", () => {
  scan(document);
  paintBadge();
});

void readBalance().then(() => {
  scan(document);
  void onUrlMaybeChanged();
  if (tickets < 1) enforce();
});
