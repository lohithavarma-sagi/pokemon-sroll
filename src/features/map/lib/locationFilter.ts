import { distanceMeters } from "./distance";
import type { LatLng } from "../types";

/** Readings wider than this are ignored once a position is already known. */
export const MAX_ACCEPTED_ACCURACY_M = 50;
/** The first fix may be a little coarser, so the map can open. */
export const FIRST_FIX_ACCURACY_M = 85;
/** Faster than a run is treated as a bad jump, not walking. */
export const MAX_SPEED_MPS = 7;
/** Fixes older than this are not applied. */
export const MAX_FIX_AGE_MS = 20_000;

export interface GpsSample {
  position: LatLng;
  accuracy: number;
  timestamp: number;
  heading: number | null;
  speed: number | null;
}

export interface TrackedFix {
  position: LatLng;
  accuracy: number;
  timestamp: number;
  heading: number | null;
  moving: boolean;
}

export type FilterReason = "first" | "move" | "still" | "stale" | "inaccurate" | "impossible";

export interface FilterResult {
  fix: TrackedFix | null;
  travelledM: number;
  reason: FilterReason;
}

export function bearingDegrees(from: LatLng, to: LatLng): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const y = Math.sin(toRad(to.lng - from.lng)) * Math.cos(toRad(to.lat));
  const x =
    Math.cos(toRad(from.lat)) * Math.sin(toRad(to.lat)) -
    Math.sin(toRad(from.lat)) * Math.cos(toRad(to.lat)) * Math.cos(toRad(to.lng - from.lng));
  return (Math.atan2(y, x) * 180) / Math.PI;
}

/** Shortest signed turn, in degrees, from one heading to another. */
export function shortestHeadingDelta(from: number, to: number): number {
  const delta = (((to - from) % 360) + 360) % 360;
  return delta > 180 ? delta - 360 : delta;
}

/** Turn toward `target`, but never more than `maxTurn` degrees in one fix. */
export function dampHeading(current: number | null, target: number, maxTurn = 40): number {
  const next = ((target % 360) + 360) % 360;
  if (current === null || !Number.isFinite(current)) return next;
  const delta = shortestHeadingDelta(current, next);
  const clamped = Math.max(-maxTurn, Math.min(maxTurn, delta));
  return (current + clamped + 360) % 360;
}

function stillRadius(accuracy: number): number {
  return Math.max(8, Math.min(accuracy, 30) * 0.65);
}

/**
 * Decide whether a GPS sample should move the trainer.
 * Rejects stale, inaccurate, and impossibly fast readings. Small drift while
 * standing still does not move the trainer or add distance.
 */
export function filterGpsSample(previous: TrackedFix | null, sample: GpsSample, now = Date.now()): FilterResult {
  const hold = (reason: FilterReason): FilterResult => ({ fix: previous, travelledM: 0, reason });

  if (!Number.isFinite(sample.position.lat) || !Number.isFinite(sample.position.lng)) return hold("inaccurate");
  if (!Number.isFinite(sample.timestamp) || now - sample.timestamp > MAX_FIX_AGE_MS) return hold("stale");
  if (previous && sample.timestamp <= previous.timestamp) return hold("stale");

  const limit = previous ? MAX_ACCEPTED_ACCURACY_M : FIRST_FIX_ACCURACY_M;
  if (!Number.isFinite(sample.accuracy) || sample.accuracy < 0 || sample.accuracy > limit) return hold("inaccurate");

  if (!previous) {
    return {
      fix: {
        position: sample.position,
        accuracy: sample.accuracy,
        timestamp: sample.timestamp,
        heading: sample.heading,
        moving: false,
      },
      travelledM: 0,
      reason: "first",
    };
  }

  const travelledM = distanceMeters(previous.position, sample.position);
  if (travelledM < stillRadius(sample.accuracy)) {
    return {
      fix: { ...previous, accuracy: sample.accuracy, timestamp: sample.timestamp, moving: false },
      travelledM: 0,
      reason: "still",
    };
  }

  const seconds = Math.max(0.5, (sample.timestamp - previous.timestamp) / 1000);
  if (travelledM / seconds > MAX_SPEED_MPS) return hold("impossible");

  const deviceHeading =
    sample.heading !== null && sample.speed !== null && sample.speed >= 0.7 ? sample.heading : bearingDegrees(previous.position, sample.position);

  return {
    fix: {
      position: sample.position,
      accuracy: sample.accuracy,
      timestamp: sample.timestamp,
      heading: dampHeading(previous.heading, deviceHeading),
      moving: true,
    },
    travelledM,
    reason: "move",
  };
}
