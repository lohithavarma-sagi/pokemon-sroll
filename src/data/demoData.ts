import { DEFAULT_AVATAR } from "../features/avatar/avatarOptions";
import type { AvatarConfig, OwnedCreature } from "../types";
import type { WalkingSession } from "../services/walkingService";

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

/** Sample progress for presenting the dashboard before the backend is connected. */
export function createDemoSave(now: number = Date.now()): DemoSave {
  const at = (msAgo: number) => new Date(now - msAgo).toISOString();
  return {
    version: 1,
    username: "Nova",
    reelPasses: 3,
    collection: [
      { creatureId: "ember", quantity: 1, discoveredAt: at(2 * HOUR) },
      { creatureId: "glimmoth", quantity: 2, discoveredAt: at(1 * DAY) },
      { creatureId: "sprout", quantity: 3, discoveredAt: at(2 * DAY) },
      { creatureId: "puddlepup", quantity: 1, discoveredAt: at(3 * DAY) },
      { creatureId: "pebblit", quantity: 1, discoveredAt: at(5 * DAY) },
      { creatureId: "breezle", quantity: 1, discoveredAt: at(8 * DAY) },
    ],
    avatar: { ...DEFAULT_AVATAR },
    dailyGoal: 3,
    weeklyGoal: 15,
    destinationsVisited: 9,
    sessions: [
      { distanceKm: 1.2, recordedAt: at(1 * HOUR) },
      { distanceKm: 0.9, recordedAt: at(1 * DAY) },
      { distanceKm: 2.4, recordedAt: at(2 * DAY) },
      { distanceKm: 1.6, recordedAt: at(4 * DAY) },
      { distanceKm: 3.1, recordedAt: at(9 * DAY) },
      { distanceKm: 2.2, recordedAt: at(13 * DAY) },
    ],
  };
}
