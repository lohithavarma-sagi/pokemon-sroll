import type { PlacesProvider } from "../map/services/placesProvider";
import { createOsmPlacesProvider } from "../map/services/placesProvider";
import { createOsmWalkwaySource, createSpawnProvider, isNight } from "../map/services/spawnProvider";
import type { RawPlace } from "../map/types";

/** Below this many real public places, top up with safe walkway spawns. */
const MIN_PLACES = 5;

/**
 * Checkpoint candidates from real OpenStreetMap data: public places first
 * (parks, libraries, squares, …, already filtered by the map module's safety
 * rules), topped up with walkway spawns where an area has few places.
 * Coordinates always come from OpenStreetMap — nothing is invented.
 */
export function createCheckpointProvider(stepFree: boolean): PlacesProvider {
  const places = createOsmPlacesProvider({ stepFree });
  const spawns = createSpawnProvider(createOsmWalkwaySource(), { rules: () => ({ night: isNight(), stepFree }) });
  return {
    async searchNearby(center, radiusM): Promise<RawPlace[]> {
      // Sequential on purpose: the shared Overpass client serialises requests to stay within fair use.
      const found = await places.searchNearby(center, radiusM).catch(() => [] as RawPlace[]);
      if (found.length >= MIN_PLACES) return found;
      const extra = await spawns.searchNearby(center, radiusM).catch(() => [] as RawPlace[]);
      return [...found, ...extra];
    },
    cacheKey: () => `checkpoints|${places.cacheKey?.() ?? ""}|${spawns.cacheKey?.() ?? ""}`,
  };
}
