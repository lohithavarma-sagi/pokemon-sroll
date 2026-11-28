import { CREATURES, getCreatureOrFallback } from "../../../services/collectionService";
import type { Creature } from "../../../types";

/** The same spawn always hides the same Scrollie. The id does not reveal the name. */
export function creatureForSpawn(spawnId: string): Creature {
  if (CREATURES.length === 0) return getCreatureOrFallback(spawnId);
  let hash = 2166136261;
  for (let i = 0; i < spawnId.length; i++) {
    hash ^= spawnId.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const index = (hash >>> 0) % CREATURES.length;
  return CREATURES[index] ?? getCreatureOrFallback(spawnId);
}
