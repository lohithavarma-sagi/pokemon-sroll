import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useVisitStore } from "../map/hooks/useVisitStore";
import type { Destination, LatLng } from "../map/types";
import { routeProgress, type RouteProgress } from "./routeMath";
import { fetchWalkingRoute, type WalkingRoute } from "./routing";
import type { LocationFix } from "./types";

const SESSION_KEY = "pokemon-scroll:nav-session:v1";
/** Off-route if farther than this (plus part of the GPS error) on two readings in a row. */
const OFF_ROUTE_M = 30;
const REROUTE_COOLDOWN_MS = 20_000;

export interface NavigationSession {
  destinationId: string;
  destinationName: string;
  start: LatLng;
  startedAt: number;
  originalDistanceM: number;
}

type RouteStatus = "idle" | "loading" | "ready" | "error";

function loadSession(): NavigationSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    const data = raw ? (JSON.parse(raw) as NavigationSession) : null;
    return data && typeof data.destinationId === "string" && Number.isFinite(data.originalDistanceM) ? data : null;
  } catch {
    return null;
  }
}

function saveSession(session: NavigationSession | null) {
  try {
    if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    else localStorage.removeItem(SESSION_KEY);
  } catch {
    /* storage unavailable: keep in memory only */
  }
}

/**
 * Walking navigation to the selected checkpoint. Reads selection and the
 * active visit from the map module's visit store, so the map's own buttons
 * and these controls always agree.
 */
export function useNavigation(fix: LocationFix | null) {
  const visits = useVisitStore();
  const selected = visits.selected;
  const isActive = Boolean(selected && visits.activeVisit?.placeId === selected.id);

  const [route, setRoute] = useState<WalkingRoute | null>(null);
  const [routeFor, setRouteFor] = useState<string | null>(null);
  const [status, setStatus] = useState<RouteStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [rerouting, setRerouting] = useState(false);
  const [session, setSession] = useState<NavigationSession | null>(loadSession);

  const fixRef = useRef(fix);
  fixRef.current = fix;
  const requestId = useRef(0);
  const offRouteCount = useRef(0);
  const lastRouteAt = useRef(0);

  const requestRoute = useCallback(async (destination: Destination, from: LatLng, reason: "preview" | "reroute") => {
    const id = ++requestId.current;
    const controller = new AbortController();
    if (reason === "reroute") setRerouting(true);
    else setStatus("loading");
    setError(null);
    lastRouteAt.current = Date.now();
    try {
      const next = await fetchWalkingRoute(from, destination.location, controller.signal);
      if (id !== requestId.current) return;
      setRoute(next);
      setRouteFor(destination.id);
      setStatus("ready");
      offRouteCount.current = 0;
    } catch (caught) {
      if (id !== requestId.current) return;
      setStatus(reason === "reroute" ? "ready" : "error");
      setError(caught instanceof Error ? caught.message : "Route unavailable.");
    } finally {
      if (id === requestId.current) setRerouting(false);
    }
  }, []);

  // Fetch a route when a checkpoint is selected (once we know where the walker is).
  const hasFix = Boolean(fix);
  useEffect(() => {
    if (!selected) {
      requestId.current++;
      setRoute(null);
      setRouteFor(null);
      setStatus("idle");
      setError(null);
      return;
    }
    const from = fixRef.current?.coords;
    if (!from || routeFor === selected.id) return;
    void requestRoute(selected, from, "preview");
  }, [selected, hasFix, routeFor, requestRoute]);

  // Start / end the navigation session with the visit.
  useEffect(() => {
    if (isActive && selected && route && routeFor === selected.id && session?.destinationId !== selected.id) {
      const from = fixRef.current?.coords ?? { lat: route.coordinates[0]![1], lng: route.coordinates[0]![0] };
      const next = { destinationId: selected.id, destinationName: selected.name, start: from, startedAt: Date.now(), originalDistanceM: route.distanceM };
      setSession(next);
      saveSession(next);
    }
    if (!isActive && session) {
      setSession(null);
      saveSession(null);
    }
  }, [isActive, selected, route, routeFor, session]);

  const progress: RouteProgress | null = useMemo(() => {
    if (!route || !fix || !session || routeFor !== session.destinationId) return null;
    return routeProgress(fix.coords, route, session.originalDistanceM);
  }, [route, fix, session, routeFor]);

  // Off-route detection with hysteresis and a cooldown, so GPS noise never triggers constant rerouting.
  useEffect(() => {
    if (!progress || !selected || !isActive || !fix) return;
    const tolerance = OFF_ROUTE_M + Math.min(fix.accuracy ?? 0, 30) * 0.5;
    offRouteCount.current = progress.offRouteM > tolerance ? offRouteCount.current + 1 : 0;
    if (offRouteCount.current >= 2 && Date.now() - lastRouteAt.current > REROUTE_COOLDOWN_MS) {
      offRouteCount.current = 0;
      void requestRoute(selected, fix.coords, "reroute");
    }
  }, [progress, selected, isActive, fix, requestRoute]);

  const retry = useCallback(() => {
    const from = fixRef.current?.coords;
    if (selected && from) void requestRoute(selected, from, "preview");
  }, [selected, requestRoute]);

  return {
    selected,
    isActive,
    route: routeFor && selected && routeFor === selected.id ? route : null,
    status,
    error,
    rerouting,
    session,
    progress,
    retry,
  };
}
