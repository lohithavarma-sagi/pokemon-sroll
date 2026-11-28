const KEY = "scrollies:reel-grants:v1";

/** Spawn ids that already unlocked a Reel. One spawn, one Reel. */
export function readReelGrants(): string[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

export function hasReelGrant(spawnId: string): boolean {
  return readReelGrants().includes(spawnId);
}

export function markReelGrant(spawnId: string): string[] {
  const next = [...new Set([...readReelGrants(), spawnId])];
  localStorage.setItem(KEY, JSON.stringify(next));
  return next;
}
