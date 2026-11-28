import { useCallback, useEffect, useRef, useState } from "react";
import { filterGpsSample, type GpsSample, type TrackedFix } from "../lib/locationFilter";

const ENABLED_KEY = "scrollies:tracking-enabled";
const WALK_KEY = "scrollies:gps-walk:v1";

export type TrackStatus = "off" | "locating" | "tracking" | "denied" | "unavailable" | "stale";

function todayKey(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function readGpsMetres(): number {
  try {
    const raw = localStorage.getItem(WALK_KEY);
    if (!raw) return 0;
    const saved = JSON.parse(raw) as { day?: string; metres?: number };
    if (saved.day !== todayKey() || typeof saved.metres !== "number" || saved.metres < 0) return 0;
    return saved.metres;
  } catch {
    return 0;
  }
}

function addGpsMetres(delta: number): number {
  const metres = readGpsMetres() + delta;
  localStorage.setItem(WALK_KEY, JSON.stringify({ day: todayKey(), metres }));
  return metres;
}

function sampleFrom(position: GeolocationPosition): GpsSample {
  const { coords, timestamp } = position;
  return {
    position: { lat: coords.latitude, lng: coords.longitude },
    accuracy: coords.accuracy,
    timestamp,
    heading: typeof coords.heading === "number" && Number.isFinite(coords.heading) ? coords.heading : null,
    speed: typeof coords.speed === "number" && Number.isFinite(coords.speed) ? coords.speed : null,
  };
}

/**
 * Live GPS, only after the player turns tracking on.
 * Bad readings are dropped. The watch stops when tracking is turned off or the page unmounts.
 */
export function useTracking() {
  const [enabled, setEnabled] = useState(() => {
    try {
      return sessionStorage.getItem(ENABLED_KEY) === "1";
    } catch {
      return false;
    }
  });
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<TrackStatus>(enabled ? "locating" : "off");
  const [error, setError] = useState<string | null>(null);
  const [fix, setFix] = useState<TrackedFix | null>(null);
  const [gpsMetres, setGpsMetres] = useState(readGpsMetres);
  const previous = useRef<TrackedFix | null>(null);

  const enable = useCallback(() => {
    try {
      sessionStorage.setItem(ENABLED_KEY, "1");
    } catch {
      // The watch can still run for this page view.
    }
    setEnabled(true);
    setStatus("locating");
    setError(null);
    setAttempt((n) => n + 1);
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        () => undefined,
        () => undefined,
        { enableHighAccuracy: true, timeout: 20_000, maximumAge: 0 },
      );
    }
  }, []);

  const disable = useCallback(() => {
    try {
      sessionStorage.removeItem(ENABLED_KEY);
    } catch {
      // Ignore storage failures; the watch still stops.
    }
    setEnabled(false);
    setStatus("off");
    setError(null);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    if (!("geolocation" in navigator)) {
      setStatus("unavailable");
      setError("This browser cannot read your location.");
      return;
    }
    const id = navigator.geolocation.watchPosition(
      (position) => {
        const raw = sampleFrom(position);
        const sample = raw.timestamp > 0 ? raw : { ...raw, timestamp: Date.now() };
        const result = filterGpsSample(previous.current, sample);
        if (result.fix) {
          previous.current = result.fix;
          setFix(result.fix);
          setStatus("tracking");
          setError(null);
        } else if (!previous.current) {
          setStatus("locating");
          setError("Waiting for a location reading precise enough to place you.");
        }
        if (result.travelledM > 0) setGpsMetres(addGpsMetres(result.travelledM));
      },
      (err) => {
        const denied = err.code === err.PERMISSION_DENIED;
        if (denied) {
          setStatus("denied");
          setError("Location permission is off.");
          return;
        }
        setStatus(previous.current ? "stale" : "unavailable");
        setError(previous.current ? "GPS signal lost. Holding the last accurate position." : err.message || "Location is unavailable.");
      },
      { enableHighAccuracy: true, maximumAge: 1_000, timeout: 20_000 },
    );
    return () => navigator.geolocation.clearWatch(id);
  }, [enabled, attempt]);

  return { enabled, status, error, fix, gpsMetres, enable, disable };
}
