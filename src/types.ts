/**
 * Shared data contract for every Pokémon Scroll module.
 * Map, Creature Dex, Trainer Studio and Adventure HQ all import from here.
 *
 * Units: GameState distances are kilometres; Destination distances are metres.
 * Timestamps are ISO 8601 strings.
 */

export type Rarity = "common" | "uncommon" | "rare" | "epic" | "legendary";

export interface Creature {
  id: string;
  name: string;
  rarity: Rarity;
  element: string;
  image: string;
  description: string;
}

export interface OwnedCreature {
  creatureId: string;
  quantity: number;
  discoveredAt: string;
}

export interface AvatarConfig {
  skin: string;
  hair: string;
  shirt: string;
  pants: string;
  accessory: string;
  /** Trainer Studio keeps shoes and dye colours alongside the shared outfit ids. */
  shoes?: string;
  colors?: Partial<Record<"body" | "hair" | "top" | "bottom" | "shoes" | "accessory", string | null>>;
}

export interface GameState {
  username: string;
  reelPasses: number;
  collection: OwnedCreature[];
  avatar: AvatarConfig;
  dailyDistance: number;
  weeklyDistance: number;
  totalDistance: number;
  dailyGoal: number;
  weeklyGoal: number;
  destinationsVisited: number;
}

export interface Destination {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  walkingDistanceMeters: number;
  category: string;
  description: string;
  completed: boolean;
}

export interface GameActions {
  refreshGame: () => Promise<void>;

  completeDestination: (
    destinationId: string,
    latitude: number,
    longitude: number,
    accuracy: number,
  ) => Promise<Creature>;

  /** Spends one Scroll Pass and adds the Scrollie. Throws, and changes nothing, when no pass is left. */
  catchWithPass: (creatureId: string) => Promise<Creature>;

  /** Adds the Scrollie without spending the Reel Pass earned by the walk. */
  collectCreature: (creatureId: string) => Promise<Creature>;

  /** The first arrival at a spawn unlocks exactly one Reel. Later arrivals do not. */
  grantReelPass: (spawnId: string) => Promise<boolean>;

  saveAvatar: (avatar: AvatarConfig) => Promise<void>;

  saveWalkingSession: (distanceKm: number) => Promise<void>;

  updateGoals: (daily: number, weekly: number) => Promise<void>;
}

/** "demo" keeps everything in this browser; "supabase" uses the real account. */
export type DataMode = "demo" | "supabase";

/** A creature joined with the player's ownership record. */
export interface DiscoveredCreature {
  creature: Creature;
  owned: OwnedCreature;
}
