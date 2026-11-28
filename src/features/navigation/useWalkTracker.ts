import { useCallback, useEffect, useRef, useState } from "react";
import { distanceMeters } from "../map/lib/distance";
import type { LocationFix } from "./types";

/**
 * Walking distance from consecutive valid GPS readings.
 *
 * Filters: inaccurate fixes are skipped; movement smaller than the GPS noise
 * floor isn't counted (stationary drift); implausible speeds (vehicles, jumps)
 * reset the anchor without counting; gaps (screen locked, app backgrounded)
 * reset the anchor so missing time is never filled in with invented distance;
 * paused sessions count nothing. Only totals are stored — no location history.
 */

const STORAGE_KEY = "pokemon-scroll:walk-session:v1";
const MAX_ACCURACY_M = 30;
const MIN_STEP_M = 5;
const MAX_WALK_SPEED_MPS = 3.2; // ~11.5 km/h: brisk walking or a jog, not a vehicle
const MAX_GAP_MS = 30_000;

export type WalkStatus = "idle" | "active" | "paused";

export interface WalkSession {
  status: WalkStatus;
  distanceM: number;
  /** Active (unpaused) time accumulated before the current active stretch. */
  activeMs: number;
  /** When the current active stretch began (ms), or null while paused/idle. */
  resumedAt: number | null;
  startedAt: number | null;
}

export type WalkNotice = null | "weak-signal" | "too-fast" | "gap";

const IDLE: WalkSession = { status: "idle", distanceM: 0, activeMs: 0, resumedAt: null, startedAt: null };

function load(): WalkSession {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return IDLE;
    const data = JSON.parse(raw) as WalkSession;
    if (!data || !["idle", "active", "paused"].includes(data.status) || !Number.isFinite(data.distanceM)) return IDLE;
    // After a reload the GPS anchor is gone: resume as paused rather than guessing.
    if (data.status === "active") {
      const activeMs = data.activeMs + (data.resumedAt ? Math.max(0, Date.now() - data.resumedAt) : 0);
      return { ...data, status: "paused", activeMs: Math.min(activeMs, data.activeMs + MAX_GAP_MS), resumedAt: null };
    }
    return data;
  } catch {
    return IDLE;
  }
}

function persist(session: WalkSession) {
  try {
    if (session.status === "idle") localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  } catch {
    /* storage unavailable */
  }
}

export function elapsedMs(session: WalkSession, now = Date.now()): number {
  return session.activeMs + (session.status === "active" && session.resumedAt ? Math.max(0, now - session.resumedAt) : 0);
}

interface Options {
  /** Whether simulated (demo) readings may count. Only allowed in demo data mode. */
  allowSimulated: boolean;
  /** Persist a finished walk (kilometres). */
  onSave: (distanceKm: number) => Promise<void>;
}

export function useWalkTracker(fix: LocationFix | null, { allowSimulated, onSave }: Options) {
  const [session, setSession] = useState<WalkSession>(load);
  const [notice, setNotice] = useState<WalkNotice>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const anchor = useRef<LocationFix | null>(null);
  const lastTimestamp = useRef(0);

  const update = useCallback((next: WalkSession | ((s: WalkSession) => WalkSession)) => {
    setSession((current) => {
      const value = typeof next === "function" ? next(current) : next;
      persist(value);
      return value;
    });
  }, []);

  useEffect(() => {
    if (!fix || session.status !== "active") return;
    if (fix.simulated && !allowSimulated) return;
    if (fix.timestamp <= lastTimestamp.current) return; // duplicate reading
    lastTimestamp.current = fix.timestamp;

    if (fix.accuracy === null || fix.accuracy > MAX_ACCURACY_M) {
      setNotice("weak-signal");
      return;
    }
    const prev = anchor.current;
    if (!prev) {
      anchor.current = fix;
      setNotice(null);
      return;
    }
    if (prev.simulated !== fix.simulated) {
      anchor.current = fix; // switching between real GPS and the demo walk is not movement
      return;
    }
    const gap = fix.timestamp - prev.timestamp;
    if (gap > MAX_GAP_MS) {
      anchor.current = fix; // don't invent distance for time without readings
      setNotice("gap");
      return;
    }
    const step = distanceMeters(prev.coords, fix.coords);
    const noiseFloor = Math.max(MIN_STEP_M, ((prev.accuracy ?? 0) + fix.accuracy) * 0.3);
    if (step < noiseFloor) return; // standing still / drift: keep the anchor
    const speed = step / Math.max(gap / 1000, 0.001);
    if (speed > MAX_WALK_SPEED_MPS) {
      anchor.current = fix;
      setNotice("too-fast");
      return;
    }
    anchor.current = fix;
    setNotice(null);
    update((s) => (s.status === "active" ? { ...s, distanceM: s.distanceM + step } : s));
  }, [fix, session.status, allowSimulated, update]);

  const start = useCallback(() => {
    anchor.current = null;
    setSaveError(null);
    update({ status: "active", distanceM: 0, activeMs: 0, resumedAt: Date.now(), startedAt: Date.now() });
  }, [update]);

  const pause = useCallback(() => {
    anchor.current = null;
    update((s) => (s.status === "active" ? { ...s, status: "paused", activeMs: elapsedMs(s), resumedAt: null } : s));
  }, [update]);

  const resume = useCallback(() => {
    anchor.current = null;
    update((s) => (s.status === "paused" ? { ...s, status: "active", resumedAt: Date.now() } : s));
  }, [update]);

  const end = useCallback(async () => {
    const km = session.distanceM / 1000;
    setSaving(true);
    setSaveError(null);
    try {
      if (km >= 0.01) await onSave(Math.round(km * 1000) / 1000);
      anchor.current = null;
      update(IDLE);
      setNotice(null);
    } catch (caught) {
      setSaveError(caught instanceof Error ? caught.message : "This walk couldn't be saved. Try again.");
    } finally {
      setSaving(false);
    }
  }, [session.distanceM, onSave, update]);

  return { session, notice, saving, saveError, start, pause, resume, end };
}
