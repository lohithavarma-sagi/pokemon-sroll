import { config } from "../config";
import { createDemoSave, type DemoSave } from "../data/demoData";
import { requireSupabase } from "../lib/supabase";
import type { AvatarConfig, GameState, OwnedCreature } from "../types";
import { sanitizeAvatar, saveAvatarToSupabase } from "./avatarService";
import { getCreatureById, normalizeCollection, pickWeightedCreature } from "./collectionService";
import { hasReelGrant, markReelGrant } from "../features/reels/reelGrants";
import { assertValidLocation, completeDestinationInSupabase } from "./rewardService";
import {
  assertValidGoals,
  assertValidSession,
  fetchWalkingTotals,
  saveWalkingSessionToSupabase,
  summarizeSessions,
  updateGoalsInSupabase,
  type WalkingSession,
} from "./walkingService";

/**
 * One interface, two implementations. GameContext talks only to this, so the
 * UI never knows (or cares) whether data lives in Supabase or local storage.
 * Every mutation resolves with fresh state from the source of truth.
 */
export interface GameBackend {
  load(): Promise<GameState>;
  completeDestination(
    destinationId: string,
    latitude: number,
    longitude: number,
    accuracy: number,
  ): Promise<{ creatureId: string; state: GameState }>;
  catchWithPass(creatureId: string): Promise<{ creatureId: string; state: GameState }>;
  /** Adds the Scrollie. Does not spend a Reel Pass. */
  collectCreature(creatureId: string): Promise<{ creatureId: string; state: GameState }>;
  /** Awards exactly one Reel Pass the first time this spawn is reached. */
  grantReelPass(spawnId: string): Promise<{ granted: boolean; state: GameState }>;
  saveAvatar(avatar: AvatarConfig): Promise<GameState>;
  saveWalkingSession(distanceKm: number): Promise<GameState>;
  updateGoals(daily: number, weekly: number): Promise<GameState>;
}

export const EMPTY_GAME_STATE: GameState = {
  username: "Trainer",
  reelPasses: 0,
  collection: [],
  avatar: sanitizeAvatar(null),
  dailyDistance: 0,
  weeklyDistance: 0,
  totalDistance: 0,
  dailyGoal: 3,
  weeklyGoal: 15,
  destinationsVisited: 0,
};

function toNumber(value: unknown, fallback = 0): number {
  const number = typeof value === "number" ? value : Number(value);
  return Number.isFinite(number) ? number : fallback;
}

// ---------------------------------------------------------------------------
// Demo backend (local storage, this browser only)
// ---------------------------------------------------------------------------

/** Validates a stored demo save. Returns null for anything corrupted. */
function parseDemoSave(raw: string | null): DemoSave | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as Partial<DemoSave> | null;
    if (!data || data.version !== 1 || typeof data.username !== "string") return null;
    const collection: OwnedCreature[] = Array.isArray(data.collection)
      ? data.collection
          .filter((item): item is OwnedCreature => Boolean(item) && typeof item.creatureId === "string")
          .map((item) => ({
            creatureId: item.creatureId,
            quantity: Math.max(1, Math.floor(toNumber(item.quantity, 1))),
            discoveredAt: typeof item.discoveredAt === "string" ? item.discoveredAt : new Date(0).toISOString(),
          }))
      : [];
    const sessions: WalkingSession[] = Array.isArray(data.sessions)
      ? data.sessions
          .filter((item): item is WalkingSession => Boolean(item) && typeof item.recordedAt === "string")
          .map((item) => ({ distanceKm: Math.max(0, toNumber(item.distanceKm)), recordedAt: item.recordedAt }))
      : [];
    return {
      version: 1,
      username: data.username.slice(0, 40) || "Trainer",
      reelPasses: Math.max(0, Math.floor(toNumber(data.reelPasses))),
      collection: normalizeCollection(collection),
      avatar: sanitizeAvatar(data.avatar),
      dailyGoal: toNumber(data.dailyGoal, 3) > 0 ? toNumber(data.dailyGoal, 3) : 3,
      weeklyGoal: toNumber(data.weeklyGoal, 15) > 0 ? toNumber(data.weeklyGoal, 15) : 15,
      destinationsVisited: Math.max(0, Math.floor(toNumber(data.destinationsVisited))),
      sessions,
    };
  } catch {
    return null;
  }
}

function demoSaveToState(save: DemoSave): GameState {
  const distance = summarizeSessions(save.sessions);
  return {
    username: save.username,
    reelPasses: save.reelPasses,
    collection: save.collection.map((item) => ({ ...item })),
    avatar: { ...save.avatar },
    dailyDistance: distance.daily,
    weeklyDistance: distance.weekly,
    totalDistance: distance.total,
    dailyGoal: save.dailyGoal,
    weeklyGoal: save.weeklyGoal,
    destinationsVisited: save.destinationsVisited,
  };
}

const DEMO_LATENCY_MS = 180;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function readDemoSave(): DemoSave {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(config.demoStorageKey);
  } catch {
    // Storage can be unavailable (private browsing); fall through to a fresh save.
  }
  const parsed = parseDemoSave(raw);
  if (parsed) return parsed;
  if (raw) console.warn("Demo save data was unreadable and has been reset.");
  const fresh = createDemoSave();
  writeDemoSave(fresh);
  return fresh;
}

function writeDemoSave(save: DemoSave): void {
  try {
    localStorage.setItem(config.demoStorageKey, JSON.stringify(save));
  } catch {
    console.warn("Demo progress couldn't be saved in this browser.");
  }
}

export function resetDemoSave(): void {
  writeDemoSave(createDemoSave());
}

export function createDemoBackend(): GameBackend {
  const update = async (mutate: (save: DemoSave) => void): Promise<GameState> => {
    await wait(DEMO_LATENCY_MS);
    const save = readDemoSave();
    mutate(save);
    writeDemoSave(save);
    return demoSaveToState(save);
  };

  return {
    async load() {
      await wait(DEMO_LATENCY_MS);
      return demoSaveToState(readDemoSave());
    },

    async completeDestination(destinationId, latitude, longitude, accuracy) {
      // Demo mode performs no real verification and grants demo-only rewards.
      assertValidLocation(destinationId, latitude, longitude, accuracy);
      // Throws a clear message while the Scrollie catalogue is still empty.
      const creature = pickWeightedCreature();
      const state = await update((save) => {
        const now = new Date().toISOString();
        const owned = save.collection.find((item) => item.creatureId === creature.id);
        if (owned) {
          owned.quantity += 1;
          owned.discoveredAt = now;
        } else {
          save.collection.push({ creatureId: creature.id, quantity: 1, discoveredAt: now });
        }
        save.reelPasses += 1;
        save.destinationsVisited += 1;
      });
      return { creatureId: creature.id, state };
    },

    catchWithPass(creatureId) {
      const creature = getCreatureById(creatureId);
      if (!creature) throw new Error("That Scrollie isn't in the dex.");
      return update((save) => {
        if (save.reelPasses < 1) throw new Error("You need a Scroll Pass to catch this Scrollie.");
        save.reelPasses -= 1;
        const now = new Date().toISOString();
        const owned = save.collection.find((item) => item.creatureId === creature.id);
        if (owned) {
          owned.quantity += 1;
          owned.discoveredAt = now;
        } else {
          save.collection.push({ creatureId: creature.id, quantity: 1, discoveredAt: now });
        }
        save.destinationsVisited += 1;
      }).then((state) => ({ creatureId: creature.id, state }));
    },

    collectCreature(creatureId) {
      const creature = getCreatureById(creatureId);
      if (!creature) throw new Error("That Scrollie isn't in the dex.");
      return update((save) => {
        const now = new Date().toISOString();
        const owned = save.collection.find((item) => item.creatureId === creature.id);
        if (owned) {
          owned.quantity += 1;
          owned.discoveredAt = now;
        } else {
          save.collection.push({ creatureId: creature.id, quantity: 1, discoveredAt: now });
        }
        save.destinationsVisited += 1;
      }).then((state) => ({ creatureId: creature.id, state }));
    },

    grantReelPass(spawnId) {
      if (!spawnId.trim()) throw new Error("Missing Scrollie spot.");
      if (hasReelGrant(spawnId)) {
        return update(() => undefined).then((state) => ({ granted: false, state }));
      }
      return update((save) => {
        save.reelPasses += 1;
      }).then((state) => {
        markReelGrant(spawnId);
        return { granted: true, state };
      });
    },

    saveAvatar(avatar) {
      const safe = sanitizeAvatar(avatar);
      return update((save) => {
        save.avatar = safe;
      });
    },

    saveWalkingSession(distanceKm) {
      assertValidSession(distanceKm);
      return update((save) => {
        save.sessions.push({ distanceKm, recordedAt: new Date().toISOString() });
      });
    },

    updateGoals(daily, weekly) {
      assertValidGoals(daily, weekly);
      return update((save) => {
        save.dailyGoal = daily;
        save.weeklyGoal = weekly;
      });
    },
  };
}

// ---------------------------------------------------------------------------
// Supabase backend (real account; snake_case rows are mapped here only)
// ---------------------------------------------------------------------------

export function createSupabaseBackend(userId: string): GameBackend {
  const load = async (): Promise<GameState> => {
    const client = requireSupabase();
    const [profile, avatar, creatures, goals, distance] = await Promise.all([
      client.from("profiles").select("username, reel_passes, destinations_visited").eq("id", userId).maybeSingle(),
      client.from("avatars").select("skin, hair, shirt, pants, accessory").eq("user_id", userId).maybeSingle(),
      client.from("user_creatures").select("creature_id, quantity, last_discovered_at").eq("user_id", userId),
      client.from("walking_goals").select("daily_goal_km, weekly_goal_km").eq("user_id", userId).maybeSingle(),
      fetchWalkingTotals(),
    ]);

    const failure = profile.error ?? avatar.error ?? creatures.error ?? goals.error;
    if (failure) throw new Error(`Couldn't load your adventure: ${failure.message}`);
    if (!profile.data) throw new Error("Your trainer profile hasn't been created yet. Please try again in a moment.");

    const collection = (creatures.data ?? []).map((row) => ({
      creatureId: String(row.creature_id),
      quantity: Math.max(1, Math.floor(toNumber(row.quantity, 1))),
      discoveredAt: String(row.last_discovered_at ?? new Date(0).toISOString()),
    }));

    return {
      username: String(profile.data.username ?? "Trainer"),
      reelPasses: Math.max(0, Math.floor(toNumber(profile.data.reel_passes))),
      collection: normalizeCollection(collection),
      avatar: sanitizeAvatar(avatar.data),
      dailyDistance: distance.daily,
      weeklyDistance: distance.weekly,
      totalDistance: distance.total,
      dailyGoal: toNumber(goals.data?.daily_goal_km, EMPTY_GAME_STATE.dailyGoal),
      weeklyGoal: toNumber(goals.data?.weekly_goal_km, EMPTY_GAME_STATE.weeklyGoal),
      destinationsVisited: Math.max(0, Math.floor(toNumber(profile.data.destinations_visited))),
    };
  };

  return {
    load,
    async completeDestination(destinationId, latitude, longitude, accuracy) {
      const creatureId = await completeDestinationInSupabase(destinationId, latitude, longitude, accuracy);
      return { creatureId, state: await load() };
    },
    async catchWithPass() {
      throw new Error("Spending a Scroll Pass isn't available on a signed-in account yet. Demo mode can catch Scrollies.");
    },
    async collectCreature(creatureId) {
      const creature = getCreatureById(creatureId);
      if (!creature) throw new Error("That Scrollie isn't in the dex.");
      return { creatureId: creature.id, state: await load() };
    },
    async grantReelPass(spawnId) {
      if (hasReelGrant(spawnId)) return { granted: false, state: await load() };
      throw new Error("A signed-in walk unlocks one Reel through the server. Demo mode unlocks it on this device.");
    },
    async saveAvatar(avatar) {
      await saveAvatarToSupabase(userId, avatar);
      return load();
    },
    async saveWalkingSession(distanceKm) {
      await saveWalkingSessionToSupabase(userId, distanceKm);
      return load();
    },
    async updateGoals(daily, weekly) {
      await updateGoalsInSupabase(userId, daily, weekly);
      return load();
    },
  };
}
