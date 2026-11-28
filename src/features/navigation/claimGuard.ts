/**
 * Remembers which checkpoints already produced a reward today, so a refresh,
 * a revisit of a completed session or repeated arrival events can't claim
 * twice. Stores only checkpoint IDs and dates.
 */
const KEY = "pokemon-scroll:claimed-checkpoints:v1";

function today(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function read(): Record<string, string> {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Record<string, string>;
    return data && typeof data === "object" ? data : {};
  } catch {
    return {};
  }
}

export function wasClaimedToday(checkpointId: string): boolean {
  return read()[checkpointId] === today();
}

export function recordClaim(checkpointId: string): void {
  const date = today();
  // Keep only today's entries; older ones are no longer needed.
  const kept = Object.fromEntries(Object.entries(read()).filter(([, d]) => d === date));
  kept[checkpointId] = date;
  try {
    localStorage.setItem(KEY, JSON.stringify(kept));
  } catch {
    /* storage unavailable: in-memory guard in the caller still applies */
  }
}

export function forgetClaim(checkpointId: string): void {
  const data = read();
  delete data[checkpointId];
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* ignore */
  }
}
