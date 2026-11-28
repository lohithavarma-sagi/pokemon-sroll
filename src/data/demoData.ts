import { DEFAULT_AVATAR } from "../features/avatar/avatarOptions";
import { CREATURES } from "../services/collectionService";
import type { WalkingSession } from "../services/walkingService";
import type { AvatarConfig, OwnedCreature } from "../types";

/** Everything demo mode keeps in local storage. Never sent to a backend. */
export interface DemoSave {
  version: 1;
  username: string;
  reelPasses: number;
  collection: OwnedCreature[];
  avatar: AvatarConfig;
  dailyGoal: number;
  weeklyGoal: number;
  destinationsVisited: number;
  sessions: WalkingSession[];
}

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

/**
 * Sample progress for presenting the app before the backend is connected.
 * Owned Scrollies are drawn from the real catalogue (src/data/creatures.json),
 * so nothing here invents characters. With an empty catalogue the collection
 * starts empty, and visits/passes stay consistent with it.
 */
export function createDemoSave(now: number = Date.now()): DemoSave {
  const at = (msAgo: number) => new Date(now - msAgo).toISOString();
  const quantities = [1, 2, 3, 1, 1, 1];
  const collection: OwnedCreature[] = CREATURES.slice(0, quantities.length).map((creature, index) => ({
    creatureId: creature.id,
    quantity: quantities[index] ?? 1,
    discoveredAt: at((index + 1) * 0.9 * DAY),
  }));
  const visits = collection.reduce((sum, owned) => sum + owned.quantity, 0);

  return {
    version: 1,
    username: "Explorer",
    reelPasses: 3,
    collection,
    avatar: { ...DEFAULT_AVATAR },
    dailyGoal: 3,
    weeklyGoal: 15,
    destinationsVisited: Math.max(3, visits),
    sessions: [
      { distanceKm: 1.2, recordedAt: at(1 * HOUR) },
      { distanceKm: 0.9, recordedAt: at(1 * DAY) },
      { distanceKm: 2.4, recordedAt: at(2 * DAY) },
      { distanceKm: 1.6, recordedAt: at(4 * DAY) },
      { distanceKm: 3.1, recordedAt: at(9 * DAY) },
    ],
  };
}
