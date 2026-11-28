import { useRef } from "react";
import type { GeoState } from "../map/hooks/useGeolocation";

/** Readings worse than this are dropped while a recent good reading exists. */
const POOR_ACCURACY_M = 60;
const KEEP_GOOD_FIX_MS = 15_000;
/** Expected movement noise for a walker (m/s): how fast the estimate may drift towards new readings. */
const WALKER_NOISE_MPS = 3;
const M_PER_DEG_LAT = 111_320;

interface Estimate {
  lat: number;
  lng: number;
  /** Variance of the estimate in m². */
  variance: number;
  at: number;
  rawAccuracy: number;
}

/**
 * Cleans up device GPS for display and gameplay:
 *  - ignores poor readings while a good one is recent (urban canyon spikes),
 *  - smooths jitter with a simple Kalman filter sized for walking speed, so
 *    standing still doesn't make the trainer wander.
 * Reported accuracy stays the device's own figure for the latest accepted
 * reading, so arrival checks remain honest.
 */
export function useFilteredLocation(raw: GeoState): GeoState {
  const estimate = useRef<Estimate | null>(null);
  const lastInput = useRef<{ lat: number; lng: number; accuracy: number | null } | null>(null);
  const output = useRef<GeoState>(raw);

  const coords = raw.coords;
  const accuracy = raw.accuracy;
  const changed =
    !lastInput.current ||
    lastInput.current.lat !== coords?.lat ||
    lastInput.current.lng !== coords?.lng ||
    lastInput.current.accuracy !== accuracy;

  if (!changed) return { ...output.current, status: raw.status, error: raw.error, heading: raw.heading };
  lastInput.current = coords ? { lat: coords.lat, lng: coords.lng, accuracy } : null;

  if (!coords) {
    output.current = raw;
    return raw;
  }

  const now = Date.now();
  const measured = Math.max(accuracy ?? 30, 3);
  const prev = estimate.current;

  if (prev && measured > POOR_ACCURACY_M && prev.rawAccuracy <= POOR_ACCURACY_M && now - prev.at < KEEP_GOOD_FIX_MS) {
    // Keep showing the last good position; don't jump to a vague reading.
    return output.current;
  }

  if (!prev) {
    estimate.current = { lat: coords.lat, lng: coords.lng, variance: measured * measured, at: now, rawAccuracy: measured };
  } else {
    const dt = Math.max(0, (now - prev.at) / 1000);
    const variance = prev.variance + dt * WALKER_NOISE_MPS * WALKER_NOISE_MPS;
    const gain = variance / (variance + measured * measured);
    // Work in metres locally so lat/lng are blended consistently.
    const kx = M_PER_DEG_LAT * Math.cos((prev.lat * Math.PI) / 180);
    const dx = (coords.lng - prev.lng) * kx;
    const dy = (coords.lat - prev.lat) * M_PER_DEG_LAT;
    estimate.current = {
      lat: prev.lat + (dy * gain) / M_PER_DEG_LAT,
      lng: prev.lng + (dx * gain) / kx,
      variance: (1 - gain) * variance,
      at: now,
      rawAccuracy: measured,
    };
  }

  const e = estimate.current;
  output.current = { ...raw, coords: { lat: e.lat, lng: e.lng }, accuracy: accuracy };
  return output.current;
}
