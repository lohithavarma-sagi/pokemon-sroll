import creatureData from "../data/creatures.json";
import type { Creature, DiscoveredCreature, OwnedCreature, Rarity } from "../types";

const RARITIES: readonly Rarity[] = ["common", "uncommon", "rare", "epic", "legendary"];

/** Empty image path: CreatureImage renders a neutral artwork slot instead. */
export const FALLBACK_CREATURE_IMAGE = "";

function isRarity(value: unknown): value is Rarity {
  return typeof value === "string" && (RARITIES as readonly string[]).includes(value);
}

/**
 * Validates the JSON catalogue once at startup so a typo in creatures.json
 * degrades to a skipped entry instead of a crashed page.
 */
function loadCatalogue(raw: unknown): Creature[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const result: Creature[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") continue;
    const item = entry as Record<string, unknown>;
    if (typeof item.id !== "string" || !item.id || seen.has(item.id)) continue;
    if (typeof item.name !== "string") continue;
    seen.add(item.id);
    result.push({
      id: item.id,
      name: item.name,
      rarity: isRarity(item.rarity) ? item.rarity : "common",
      element: typeof item.element === "string" ? item.element : "Unknown",
      image: typeof item.image === "string" && item.image ? item.image : FALLBACK_CREATURE_IMAGE,
      description: typeof item.description === "string" ? item.description : "",
    });
  }
  return result;
}

export const CREATURES: readonly Creature[] = loadCatalogue(creatureData);

const creaturesById = new Map(CREATURES.map((creature) => [creature.id, creature]));

export function getCreatureById(id: string): Creature | undefined {
  return creaturesById.get(id);
}

/** Always returns a renderable creature, even for IDs missing from the catalogue. */
export function getCreatureOrFallback(id: string): Creature {
  return (
    creaturesById.get(id) ?? {
      id,
      name: "Unknown Scrollie",
      rarity: "common",
      element: "Unknown",
      image: FALLBACK_CREATURE_IMAGE,
      description: "This Scrollie isn't in the catalogue yet.",
    }
  );
}

export const RARITY_COLORS: Record<Rarity, string> = {
  common: "var(--rarity-common)",
  uncommon: "var(--rarity-uncommon)",
  rare: "var(--rarity-rare)",
  epic: "var(--rarity-epic)",
  legendary: "var(--rarity-legendary)",
};

export const RARITY_LABELS: Record<Rarity, string> = {
  common: "Common",
  uncommon: "Uncommon",
  rare: "Rare",
  epic: "Epic",
  legendary: "Legendary",
};

export function getRarityColor(rarity: Rarity): string {
  return RARITY_COLORS[rarity] ?? RARITY_COLORS.common;
}

/**
 * Merges duplicate records for the same creature (summing quantities and
 * keeping the most recent discovery time). Defensive against messy backend data.
 */
export function normalizeCollection(collection: readonly OwnedCreature[]): OwnedCreature[] {
  const merged = new Map<string, OwnedCreature>();
  for (const record of collection) {
    if (!record || typeof record.creatureId !== "string" || !record.creatureId) continue;
    const quantity = Number.isFinite(record.quantity) && record.quantity > 0 ? Math.floor(record.quantity) : 1;
    const existing = merged.get(record.creatureId);
    if (!existing) {
      merged.set(record.creatureId, { creatureId: record.creatureId, quantity, discoveredAt: record.discoveredAt });
    } else {
      existing.quantity += quantity;
      if (timeOf(record.discoveredAt) > timeOf(existing.discoveredAt)) existing.discoveredAt = record.discoveredAt;
    }
  }
  return [...merged.values()];
}

function timeOf(iso: string): number {
  const value = Date.parse(iso);
  return Number.isNaN(value) ? 0 : value;
}

/** Unique creature IDs only — duplicates never count twice toward completion. */
export function getCollectionCompletion(collection: readonly OwnedCreature[]) {
  const catalogueIds = new Set(CREATURES.map((creature) => creature.id));
  const discovered = new Set(
    collection.filter((record) => record.quantity > 0 && catalogueIds.has(record.creatureId)).map((record) => record.creatureId),
  ).size;
  const total = CREATURES.length;
  const percent = total === 0 ? 0 : Math.round((discovered / total) * 100);
  return { discovered, total, percent };
}

export function getRecentDiscoveries(collection: readonly OwnedCreature[], limit = 4): DiscoveredCreature[] {
  return normalizeCollection(collection)
    .sort((a, b) => timeOf(b.discoveredAt) - timeOf(a.discoveredAt))
    .slice(0, limit)
    .map((owned) => ({ owned, creature: getCreatureOrFallback(owned.creatureId) }));
}

export function getDuplicateCount(collection: readonly OwnedCreature[], creatureId: string): number {
  const total = collection
    .filter((record) => record.creatureId === creatureId)
    .reduce((sum, record) => sum + Math.max(0, record.quantity), 0);
  return Math.max(0, total - 1);
}

export function getOwnedQuantity(collection: readonly OwnedCreature[], creatureId: string): number {
  return collection
    .filter((record) => record.creatureId === creatureId)
    .reduce((sum, record) => sum + Math.max(0, record.quantity), 0);
}

/** Relative draw weights used by demo mode (mirrors the SQL reward function). */
export const RARITY_WEIGHTS: Record<Rarity, number> = {
  common: 50,
  uncommon: 25,
  rare: 15,
  epic: 7,
  legendary: 3,
};

export function pickWeightedCreature(random: () => number = Math.random): Creature {
  const totalWeight = CREATURES.reduce((sum, creature) => sum + RARITY_WEIGHTS[creature.rarity], 0);
  let roll = random() * totalWeight;
  for (const creature of CREATURES) {
    roll -= RARITY_WEIGHTS[creature.rarity];
    if (roll < 0) return creature;
  }
  const last = CREATURES[CREATURES.length - 1];
  if (!last) throw new Error("No Scrollies in the catalogue yet. Add entries to src/data/creatures.json.");
  return last;
}
