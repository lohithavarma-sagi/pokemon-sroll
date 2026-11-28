import type { LatLng } from "../map/types";

/** One location reading from the single shared geolocation watch. */
export interface LocationFix {
  coords: LatLng;
  accuracy: number | null;
  heading: number | null;
  /** ms since epoch when the reading arrived. */
  timestamp: number;
  /** True only for the demo walk. Never true for real GPS. */
  simulated: boolean;
}

export type ViewMode = "overhead" | "third" | "first";
