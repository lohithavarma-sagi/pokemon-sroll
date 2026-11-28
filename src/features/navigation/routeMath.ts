import type { LatLng } from "../map/types";
import type { RouteStep, WalkingRoute } from "./routing";

const M_PER_DEG_LAT = 111_320;

export interface RouteProgress {
  /** How far along the route the walker's projected position is. */
  alongM: number;
  /** Route distance still to walk (includes getting back onto the route). */
  remainingM: number;
  /** Perpendicular distance from the route line. */
  offRouteM: number;
  /** Upcoming manoeuvre and the distance until it. */
  nextStep: RouteStep | null;
  distanceToNextM: number;
  /** 0–100, from original route distance vs remaining. Can drop if the walker heads away. */
  percent: number;
}

/** Projects a point onto the route polyline (local planar maths — accurate at walking scale). */
export function projectOnRoute(point: LatLng, route: WalkingRoute): { alongM: number; offRouteM: number } {
  const kx = M_PER_DEG_LAT * Math.cos((point.lat * Math.PI) / 180);
  const ky = M_PER_DEG_LAT;
  let best = { alongM: 0, offRouteM: Infinity };
  for (let i = 1; i < route.coordinates.length; i++) {
    const [aLng, aLat] = route.coordinates[i - 1]!;
    const [bLng, bLat] = route.coordinates[i]!;
    const ax = (aLng - point.lng) * kx;
    const ay = (aLat - point.lat) * ky;
    const dx = (bLng - aLng) * kx;
    const dy = (bLat - aLat) * ky;
    const len2 = dx * dx + dy * dy;
    const t = len2 > 0 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len2)) : 0;
    const px = ax + t * dx;
    const py = ay + t * dy;
    const d = Math.hypot(px, py);
    if (d < best.offRouteM) {
      const segment = route.cumulativeM[i]! - route.cumulativeM[i - 1]!;
      best = { alongM: route.cumulativeM[i - 1]! + t * segment, offRouteM: d };
    }
  }
  return best;
}

export function routeProgress(point: LatLng, route: WalkingRoute, originalDistanceM: number): RouteProgress {
  const { alongM, offRouteM } = projectOnRoute(point, route);
  const remainingM = Math.max(0, route.distanceM - alongM) + offRouteM;
  const nextStep = route.steps.find((step) => step.startAlongM > alongM + 3) ?? null;
  const distanceToNextM = nextStep ? Math.max(0, nextStep.startAlongM - alongM) : remainingM;
  const percent = originalDistanceM > 0 ? Math.max(0, Math.min(100, (1 - remainingM / originalDistanceM) * 100)) : 0;
  return { alongM, remainingM, offRouteM, nextStep, distanceToNextM, percent };
}

/** Position at a given distance along the route (used by the demo walk). */
export function pointAlong(route: WalkingRoute, alongM: number): { point: LatLng; bearing: number } {
  const clamped = Math.max(0, Math.min(route.distanceM, alongM));
  let i = route.cumulativeM.findIndex((m) => m >= clamped);
  if (i <= 0) i = 1;
  const [aLng, aLat] = route.coordinates[i - 1]!;
  const [bLng, bLat] = route.coordinates[i] ?? route.coordinates[i - 1]!;
  const segment = route.cumulativeM[i]! - route.cumulativeM[i - 1]!;
  const t = segment > 0 ? (clamped - route.cumulativeM[i - 1]!) / segment : 0;
  return {
    point: { lat: aLat + (bLat - aLat) * t, lng: aLng + (bLng - aLng) * t },
    bearing: bearingBetween({ lat: aLat, lng: aLng }, { lat: bLat, lng: bLng }),
  };
}

export function bearingBetween(a: LatLng, b: LatLng): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const y = Math.sin(toRad(b.lng - a.lng)) * Math.cos(toRad(b.lat));
  const x = Math.cos(toRad(a.lat)) * Math.sin(toRad(b.lat)) - Math.sin(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.cos(toRad(b.lng - a.lng));
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

export function formatMeters(m: number): string {
  if (!Number.isFinite(m)) return "—";
  if (m >= 1000) return `${(m / 1000).toFixed(m >= 10_000 ? 0 : 1)} km`;
  return `${Math.max(0, Math.round(m / 5) * 5)} m`;
}

/** Typical walking pace used for estimates when no live speed is available. */
export const WALKING_SPEED_MPS = 1.35;

export function formatEta(remainingM: number, speedMps: number | null, now = new Date()): { minutes: number; clock: string } {
  const speed = speedMps && speedMps > 0.5 && speedMps < 3 ? speedMps : WALKING_SPEED_MPS;
  const seconds = remainingM / speed;
  const arrival = new Date(now.getTime() + seconds * 1000);
  return {
    minutes: Math.max(1, Math.round(seconds / 60)),
    clock: arrival.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }),
  };
}
