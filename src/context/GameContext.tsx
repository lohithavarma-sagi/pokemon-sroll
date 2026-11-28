import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import LoadingState from "../components/LoadingState";
import ErrorState from "../components/ErrorState";
import { config } from "../config";
import { useAuth } from "../hooks/useAuth";
import { getCreatureOrFallback } from "../services/collectionService";
import { createDemoBackend, createSupabaseBackend, resetDemoSave, type GameBackend } from "../services/gameService";
import type { AvatarConfig, Creature, GameState } from "../types";
import { GameContext, type GameContextValue } from "./contexts";

function messageOf(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

/**
 * Single source of game state for every page. Mount once, above all
 * authenticated routes, keyed by user ID so signing out discards account data.
 */
export function GameProvider({ children }: { children: ReactNode }) {
  const { mode, user } = useAuth();
  const userId = user?.id ?? null;

  const backend = useMemo<GameBackend | null>(() => {
    if (mode === "demo") return createDemoBackend();
    return userId ? createSupabaseBackend(userId) : null;
  }, [mode, userId]);

  const [game, setGame] = useState<GameState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastDiscovery, setLastDiscovery] = useState<Creature | null>(null);

  // Race protection: a load result is only applied if no newer load started and
  // no mutation applied fresher state while it was in flight.
  const stateVersion = useRef(0);
  const loadSequence = useRef(0);
  const lastRefreshAt = useRef(0);
  const mounted = useRef(true);
  // Mutations run one at a time so each response reflects every earlier write.
  const mutationQueue = useRef<Promise<unknown>>(Promise.resolve());
  // Identical in-flight requests (e.g. a double click) share one promise.
  const inFlight = useRef(new Map<string, Promise<unknown>>());

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const applyState = useCallback((next: GameState) => {
    stateVersion.current += 1;
    if (mounted.current) setGame(next);
  }, []);

  const refreshGame = useCallback(async () => {
    if (!backend) return;
    const sequence = ++loadSequence.current;
    const versionAtStart = stateVersion.current;
    lastRefreshAt.current = Date.now();
    setIsRefreshing(true);
    try {
      const next = await backend.load();
      if (sequence === loadSequence.current && versionAtStart === stateVersion.current) {
        applyState(next);
        if (mounted.current) setError(null);
      }
    } catch (caught) {
      if (sequence === loadSequence.current && mounted.current) {
        setError(messageOf(caught, "Couldn't reach the adventure server."));
      }
    } finally {
      if (sequence === loadSequence.current && mounted.current) setIsRefreshing(false);
    }
  }, [backend, applyState]);

  const runMutation = useCallback(
    <T,>(key: string, operation: (active: GameBackend) => Promise<T>): Promise<T> => {
      const existing = inFlight.current.get(key);
      if (existing) return existing as Promise<T>;
      if (!backend) return Promise.reject(new Error("You need to sign in first."));

      const run = mutationQueue.current.then(
        () => operation(backend),
        () => operation(backend),
      );
      mutationQueue.current = run.catch(() => undefined);
      inFlight.current.set(key, run);
      const cleanup = () => inFlight.current.delete(key);
      run.then(cleanup, cleanup);
      return run;
    },
    [backend],
  );

  const completeDestination = useCallback(
    (destinationId: string, latitude: number, longitude: number, accuracy: number) =>
      runMutation(`destination:${destinationId}`, async (active) => {
        const { creatureId, state } = await active.completeDestination(destinationId, latitude, longitude, accuracy);
        applyState(state);
        const creature = getCreatureOrFallback(creatureId);
        if (mounted.current) setLastDiscovery(creature);
        return creature;
      }),
    [runMutation, applyState],
  );

  const catchWithPass = useCallback(
    (creatureId: string) =>
      runMutation(`catch:${creatureId}`, async (active) => {
        const { creatureId: caughtId, state } = await active.catchWithPass(creatureId);
        applyState(state);
        const creature = getCreatureOrFallback(caughtId);
        if (mounted.current) setLastDiscovery(creature);
        return creature;
      }),
    [runMutation, applyState],
  );

  const collectCreature = useCallback(
    (creatureId: string) =>
      runMutation(`collect:${creatureId}`, async (active) => {
        const { creatureId: caughtId, state } = await active.collectCreature(creatureId);
        applyState(state);
        const creature = getCreatureOrFallback(caughtId);
        if (mounted.current) setLastDiscovery(creature);
        return creature;
      }),
    [runMutation, applyState],
  );

  const grantReelPass = useCallback(
    (spawnId: string) =>
      runMutation(`reel:${spawnId}`, async (active) => {
        const { granted, state } = await active.grantReelPass(spawnId);
        applyState(state);
        return granted;
      }),
    [runMutation, applyState],
  );

  const saveAvatar = useCallback(
    (avatar: AvatarConfig) =>
      runMutation(`avatar:${JSON.stringify(avatar)}`, async (active) => {
        applyState(await active.saveAvatar(avatar));
      }),
    [runMutation, applyState],
  );

  const saveWalkingSession = useCallback(
    (distanceKm: number) =>
      runMutation(`walk:${distanceKm}`, async (active) => {
        applyState(await active.saveWalkingSession(distanceKm));
      }),
    [runMutation, applyState],
  );

  const updateGoals = useCallback(
    (daily: number, weekly: number) =>
      runMutation(`goals:${daily}:${weekly}`, async (active) => {
        applyState(await active.updateGoals(daily, weekly));
      }),
    [runMutation, applyState],
  );

  const resetDemoProgress = useCallback(async () => {
    if (mode !== "demo") return;
    resetDemoSave();
    setLastDiscovery(null);
    await refreshGame();
  }, [mode, refreshGame]);

  const clearError = useCallback(() => setError(null), []);

  // Initial load.
  useEffect(() => {
    void refreshGame();
  }, [refreshGame]);

  // Pick up changes made elsewhere (the Chrome extension spending a pass,
  // another tab) when the player returns to this tab.
  useEffect(() => {
    const refreshIfStale = () => {
      if (document.visibilityState !== "visible") return;
      if (Date.now() - lastRefreshAt.current < config.focusRefreshMinIntervalMs) return;
      void refreshGame();
    };
    const onStorage = (event: StorageEvent) => {
      if (mode === "demo" && event.key === config.demoStorageKey) void refreshGame();
    };
    window.addEventListener("focus", refreshIfStale);
    document.addEventListener("visibilitychange", refreshIfStale);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("focus", refreshIfStale);
      document.removeEventListener("visibilitychange", refreshIfStale);
      window.removeEventListener("storage", onStorage);
    };
  }, [refreshGame, mode]);

  const value = useMemo<GameContextValue | null>(
    () =>
      game && {
        game,
        mode,
        isDemo: mode === "demo",
        isAuthenticated: Boolean(userId),
        isRefreshing,
        error,
        clearError,
        refreshGame,
        completeDestination,
        catchWithPass,
        collectCreature,
        grantReelPass,
        saveAvatar,
        saveWalkingSession,
        updateGoals,
        resetDemoProgress,
        lastDiscovery,
      },
    [
      game,
      mode,
      userId,
      isRefreshing,
      error,
      clearError,
      refreshGame,
      completeDestination,
      catchWithPass,
      collectCreature,
      grantReelPass,
      saveAvatar,
      saveWalkingSession,
      updateGoals,
      resetDemoProgress,
      lastDiscovery,
    ],
  );

  if (!value) {
    if (error) {
      return (
        <ErrorState
          fullScreen
          title="We couldn't load your adventure"
          message={error}
          onRetry={() => void refreshGame()}
          retrying={isRefreshing}
        />
      );
    }
    return <LoadingState fullScreen label="Preparing your adventure…" />;
  }

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}
