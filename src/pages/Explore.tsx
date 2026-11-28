import { useCallback, useEffect, useRef, useState } from "react";
import "maplibre-gl/dist/maplibre-gl.css";
import { MapPage } from "../features/map/MapPage";
import type { ArrivalHandler } from "../features/map/hooks/useArrival";
import { cancelVisit, startVisit } from "../shared/storage/visitStore";
import { recordClaim, wasClaimedToday } from "../features/navigation/claimGuard";
import EncounterModal, { type EncounterState } from "../features/navigation/components/EncounterModal";
import NavHud from "../features/navigation/components/NavHud";
import RoutePreview from "../features/navigation/components/RoutePreview";
import ScrollieMarker from "../features/navigation/components/ScrollieMarker";
import { scrollieForCheckpoint } from "../features/navigation/scrollieAssignment";
import type { Destination } from "../features/map/types";
import type { MarkerState } from "../features/map/components/DestinationMarkers";
import { TrainerMarker } from "../features/navigation/components/TrainerMarker";
import ViewModeToggle from "../features/navigation/components/ViewModeToggle";
import WalkPanel from "../features/navigation/components/WalkPanel";
import type { LocationFix, ViewMode } from "../features/navigation/types";
import { useDemoWalk } from "../features/navigation/useDemoWalk";
import { useNavigation } from "../features/navigation/useNavigation";
import { elapsedMs, useWalkTracker } from "../features/navigation/useWalkTracker";
import "../features/navigation/navigation.css";
import { useGame } from "../hooks/useGame";
import "./explore.css";

const VIEW_KEY = "pokemon-scroll:view-mode";

function loadViewMode(): ViewMode {
  try {
    const value = localStorage.getItem(VIEW_KEY);
    return value === "overhead" || value === "third" || value === "first" ? value : "third";
  } catch {
    return "third";
  }
}

/** Re-renders on an interval only while something time-based is on screen. */
function useNow(intervalMs: number | null) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (intervalMs === null) return;
    const id = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return now;
}

/**
 * Explore World (/explore): the live map with walking navigation, the walk
 * tracker and Scrollie encounters, all connected to the shared game state.
 */
export default function Explore() {
  const { game, isDemo, completeDestination, saveWalkingSession } = useGame();
  const [fix, setFix] = useState<LocationFix | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>(loadViewMode);
  const [recenter, setRecenter] = useState(0);
  const [demoRunning, setDemoRunning] = useState(false);
  const [encounter, setEncounter] = useState<EncounterState | null>(null);

  const nav = useNavigation(fix);
  const demoGeo = useDemoWalk(nav.route, isDemo && demoRunning && nav.isActive);
  const walk = useWalkTracker(fix, { allowSimulated: isDemo, onSave: saveWalkingSession });
  const now = useNow(walk.session.status === "active" || nav.isActive ? 1000 : null);

  const changeViewMode = (mode: ViewMode) => {
    setViewMode(mode);
    try {
      localStorage.setItem(VIEW_KEY, mode);
    } catch {
      /* ignore */
    }
  };

  // Navigation counts toward walking: start a walk with it if none is running.
  const walkAtNavStart = useRef<number | null>(null);
  const wasNavigating = useRef(nav.isActive);
  useEffect(() => {
    if (nav.isActive && !wasNavigating.current) {
      if (walk.session.status === "idle") walk.start();
      if (walk.session.status === "paused") walk.resume();
      walkAtNavStart.current = walk.session.status === "idle" ? 0 : walk.session.distanceM;
    }
    if (!nav.isActive && wasNavigating.current) {
      walkAtNavStart.current = null;
      setDemoRunning(false);
    }
    wasNavigating.current = nav.isActive;
  }, [nav.isActive, walk]);

  // Reward claim: exactly once per checkpoint per day, through the shared reward service.
  const claiming = useRef(new Set<string>());
  const handleArrived = useCallback<ArrivalHandler>(
    (destination, coords, accuracy) => {
      if (claiming.current.has(destination.id) || wasClaimedToday(destination.id)) return;
      claiming.current.add(destination.id);

      const claim = async () => {
        setEncounter({ status: "claiming", place: destination.name });
        try {
          // Collect the Scrollie that was shown at this checkpoint.
          const shown = scrollieForCheckpoint(destination.id);
          const creature = await completeDestination(destination.id, coords.lat, coords.lng, accuracy ?? 0, shown?.id);
          recordClaim(destination.id);
          setEncounter({ status: "awarded", place: destination.name, creature });
        } catch (error) {
          setEncounter({
            status: "failed",
            place: destination.name,
            message: error instanceof Error ? error.message : "The reward couldn't be claimed.",
            retry: () => void claim(),
          });
        }
      };
      void claim();
    },
    [completeDestination],
  );

  const renderUser = useCallback(
    ({ heading, moving }: { heading: number | null; moving: boolean }) => (
      <TrainerMarker avatar={game.avatar} heading={heading} moving={moving} viewMode={viewMode} />
    ),
    [game.avatar, viewMode],
  );

  const activeId = nav.isActive ? (nav.selected?.id ?? null) : null;
  const renderMarker = useCallback(
    (destination: Destination, state: MarkerState) => (
      <ScrollieMarker
        creature={scrollieForCheckpoint(destination.id)}
        name={destination.name}
        done={state.done}
        selected={state.selected}
        focused={state.focused}
        active={destination.id === activeId}
      />
    ),
    [activeId],
  );

  const walkElapsed = elapsedMs(walk.session, now);
  const walkedSinceNav =
    nav.isActive && walkAtNavStart.current !== null && walk.session.status !== "idle"
      ? Math.max(0, walk.session.distanceM - walkAtNavStart.current)
      : null;
  const speedMps = walkElapsed > 15_000 ? walk.session.distanceM / (walkElapsed / 1000) : null;

  const overlay = (
    <>
      <div className="explore-controls">
        <ViewModeToggle value={viewMode} onChange={changeViewMode} />
        {viewMode === "first" && <span className="explore-controls__note">Perspective map · not street imagery</span>}
      </div>
      {nav.isActive && nav.session && (
        <NavHud
          session={nav.session}
          progress={nav.progress}
          rerouting={nav.rerouting}
          accuracy={fix?.accuracy ?? null}
          walkedM={walkedSinceNav}
          elapsedMs={now - nav.session.startedAt}
          speedMps={speedMps}
          onRecenter={() => setRecenter((n) => n + 1)}
          onCancel={() => {
            setDemoRunning(false);
            cancelVisit();
          }}
          demo={{ available: isDemo, running: demoRunning, onToggle: () => setDemoRunning((r) => !r) }}
        />
      )}
    </>
  );

  const panelTop = (
    <>
      {nav.selected && !nav.isActive && (
        <RoutePreview destination={nav.selected} route={nav.route} status={nav.status} error={nav.error} origin={fix?.coords ?? null} onRetry={nav.retry}
          onDemoWalk={
            isDemo
              ? () => {
                  if (!nav.selected) return;
                  changeViewMode("third");
                  startVisit(nav.selected);
                  setDemoRunning(true);
                }
              : undefined
          }
        />
      )}
      <WalkPanel
        game={game}
        session={walk.session}
        elapsedMs={walkElapsed}
        notice={walk.notice}
        saving={walk.saving}
        saveError={walk.saveError}
        onStart={walk.start}
        onPause={walk.pause}
        onResume={walk.resume}
        onEnd={() => void walk.end()}
      />
    </>
  );

  return (
    <section className={nav.isActive ? "explore explore--navigating bleed" : "explore bleed"} aria-label="Explore World">
      <h1 className="sr-only">Explore World</h1>
      <div className="explore-map">
        <MapPage
          onArrived={handleArrived}
          onFix={setFix}
          locationOverride={demoGeo}
          viewMode={viewMode}
          route={nav.route?.coordinates ?? null}
          renderUser={renderUser}
          renderMarker={renderMarker}
          overlay={overlay}
          panelTop={panelTop}
          recenterRequest={recenter}
        />
      </div>
      {encounter && <EncounterModal encounter={encounter} onClose={() => encounter.status !== "claiming" && setEncounter(null)} />}
    </section>
  );
}
