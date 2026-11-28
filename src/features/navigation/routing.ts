import { OSRM_FOOT_URL } from "../../shared/config";
import type { LatLng } from "../map/types";

/**
 * Walking routes from the OSRM foot profile used by openstreetmap.org (the same
 * free service the map module already uses). Routes follow real footways,
 * sidewalks and paths. The one exception is a short hop to a Scrollie right next
 * to the player (≤ DIRECT_ROUTE_MAX_M) when the routing service is down or slow.
 */

/** Scrollies this close can still be navigated to directly when routing is unavailable. */
export const DIRECT_ROUTE_MAX_M = 80;
const ROUTE_TIMEOUT_MS = 8000;

export interface RouteStep {
  /** Human-readable instruction, e.g. "Turn left onto King Street". */
  instruction: string;
  type: string;
  modifier: string | null;
  /** Distance from the route start to where this manoeuvre happens. */
  startAlongM: number;
  /** Length of the stretch that follows the manoeuvre. */
  distanceM: number;
  location: LatLng;
}

export interface WalkingRoute {
  /** [lng, lat] pairs along the walkable path. */
  coordinates: [number, number][];
  /** Cumulative distance (m) at each coordinate. */
  cumulativeM: number[];
  distanceM: number;
  durationS: number;
  steps: RouteStep[];
}

const TABLE_URL = OSRM_FOOT_URL.replace("/route/", "/table/");

function haversine(a: LatLng, b: LatLng): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

const TURN_WORDS: Record<string, string> = {
  left: "Turn left",
  right: "Turn right",
  "slight left": "Bear left",
  "slight right": "Bear right",
  "sharp left": "Turn sharp left",
  "sharp right": "Turn sharp right",
  straight: "Continue straight",
  uturn: "Turn around",
};

function describe(type: string, modifier: string | null, name: string): string {
  const onto = name ? ` onto ${name}` : "";
  const along = name ? ` along ${name}` : "";
  switch (type) {
    case "depart":
      return `Head ${modifier && modifier !== "straight" ? modifier.replace("slight ", "") : "out"}${along}`;
    case "arrive":
      return "Arrive at the checkpoint";
    case "continue":
    case "new name":
      return `Continue${along || " straight"}`;
    case "roundabout":
    case "rotary":
      return `Go around the roundabout${onto}`;
    default: {
      const turn = (modifier && TURN_WORDS[modifier]) || "Continue";
      return `${turn}${onto}`;
    }
  }
}

interface OsrmStep {
  distance: number;
  name?: string;
  maneuver: { type: string; modifier?: string; location: [number, number] };
}

/** A direct, single-segment route (only used for very short hops). */
export function directRoute(from: LatLng, to: LatLng): WalkingRoute {
  const distanceM = haversine(from, to);
  return {
    coordinates: [
      [from.lng, from.lat],
      [to.lng, to.lat],
    ],
    cumulativeM: [0, distanceM],
    distanceM,
    durationS: distanceM / 1.3,
    steps: [
      { instruction: "Head to the Scrollie", type: "depart", modifier: null, startAlongM: 0, distanceM, location: from },
      { instruction: "Arrive at the checkpoint", type: "arrive", modifier: null, startAlongM: distanceM, distanceM: 0, location: to },
    ],
  };
}

export async function fetchWalkingRoute(from: LatLng, to: LatLng, signal?: AbortSignal): Promise<WalkingRoute> {
  if (haversine(from, to) > DIRECT_ROUTE_MAX_M) return fetchOsrmRoute(from, to, signal);
  // Nearby Scrollie: don't let a slow or unreachable routing service block a 30–50 m walk.
  const timeout = AbortSignal.timeout(ROUTE_TIMEOUT_MS);
  try {
    return await fetchOsrmRoute(from, to, signal ? AbortSignal.any([signal, timeout]) : timeout);
  } catch (error) {
    if (signal?.aborted) throw error;
    return directRoute(from, to);
  }
}

async function fetchOsrmRoute(from: LatLng, to: LatLng, signal?: AbortSignal): Promise<WalkingRoute> {
  const url = `${OSRM_FOOT_URL}/${from.lng},${from.lat};${to.lng},${to.lat}?overview=full&geometries=geojson&steps=true`;
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`Routing service unavailable (${response.status}).`);
  const data = (await response.json()) as {
    code: string;
    routes?: { distance: number; duration: number; geometry: { coordinates: [number, number][] }; legs: { steps: OsrmStep[] }[] }[];
  };
  const route = data.routes?.[0];
  if (data.code !== "Ok" || !route || route.geometry.coordinates.length < 2) {
    throw new Error("No walking route found to this checkpoint.");
  }

  const coordinates = route.geometry.coordinates;
  const cumulativeM = [0];
  for (let i = 1; i < coordinates.length; i++) {
    const [aLng, aLat] = coordinates[i - 1]!;
    const [bLng, bLat] = coordinates[i]!;
    cumulativeM.push(cumulativeM[i - 1]! + haversine({ lat: aLat, lng: aLng }, { lat: bLat, lng: bLng }));
  }

  let along = 0;
  const steps: RouteStep[] = (route.legs[0]?.steps ?? []).map((step) => {
    const result: RouteStep = {
      instruction: describe(step.maneuver.type, step.maneuver.modifier ?? null, step.name ?? ""),
      type: step.maneuver.type,
      modifier: step.maneuver.modifier ?? null,
      startAlongM: along,
      distanceM: step.distance,
      location: { lng: step.maneuver.location[0], lat: step.maneuver.location[1] },
    };
    along += step.distance;
    return result;
  });

  return {
    coordinates,
    cumulativeM,
    distanceM: cumulativeM[cumulativeM.length - 1] ?? route.distance,
    durationS: route.duration,
    steps,
  };
}

/** Walking distances from one origin to many destinations in a single request. */
export async function fetchWalkingDistances(origin: LatLng, targets: LatLng[], signal?: AbortSignal): Promise<(number | null)[]> {
  if (targets.length === 0) return [];
  const points = [origin, ...targets].map((p) => `${p.lng},${p.lat}`).join(";");
  const response = await fetch(`${TABLE_URL}/${points}?sources=0&annotations=distance`, { signal });
  if (!response.ok) throw new Error(`Routing service unavailable (${response.status}).`);
  const data = (await response.json()) as { code: string; distances?: (number | null)[][] };
  const row = data.distances?.[0];
  if (data.code !== "Ok" || !row) throw new Error("Walking distances unavailable.");
  return row.slice(1).map((d) => (typeof d === "number" && Number.isFinite(d) ? d : null));
}
