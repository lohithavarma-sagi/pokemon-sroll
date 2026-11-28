const KEY = "scrollies:caught-spawns:v1";

export function readCaughtSpawns(): string[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

export function markSpawnCaught(id: string): string[] {
  const next = [...new Set([...readCaughtSpawns(), id])];
  localStorage.setItem(KEY, JSON.stringify(next));
  return next;
}
