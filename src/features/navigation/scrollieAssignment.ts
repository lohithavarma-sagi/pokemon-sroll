import { CREATURES, RARITY_WEIGHTS } from "../../services/collectionService";
import type { Creature } from "../../types";

/** FNV-1a: small, stable string hash (same result on every device). */
function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function localDateKey(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

/**
 * The Scrollie waiting at a checkpoint today. Deterministic per checkpoint and
 * day, weighted by rarity, chosen only from the original catalogue.
 */
export function scrollieForCheckpoint(checkpointId: string, dateKey = localDateKey()): Creature | null {
  if (CREATURES.length === 0) return null;
  const total = CREATURES.reduce((sum, creature) => sum + RARITY_WEIGHTS[creature.rarity], 0);
  let roll = (hash(`${checkpointId}|${dateKey}`) / 0x1_0000_0000) * total;
  for (const creature of CREATURES) {
    roll -= RARITY_WEIGHTS[creature.rarity];
    if (roll < 0) return creature;
  }
  return CREATURES[CREATURES.length - 1] ?? null;
}
