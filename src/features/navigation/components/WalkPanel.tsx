import { Footprints, Pause, Play, Square } from "lucide-react";
import ProgressBar from "../../../components/ProgressBar";
import { formatKm, progressPercent } from "../../../services/walkingService";
import { formatMeters } from "../routeMath";
import type { GameState } from "../../../types";
import type { WalkNotice, WalkSession } from "../useWalkTracker";

interface WalkPanelProps {
  game: GameState;
  session: WalkSession;
  elapsedMs: number;
  notice: WalkNotice;
  saving: boolean;
  saveError: string | null;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onEnd: () => void;
}

const NOTICES: Record<Exclude<WalkNotice, null>, string> = {
  "weak-signal": "Waiting for a precise GPS reading — imprecise readings aren't counted.",
  "too-fast": "Moving faster than walking pace — that stretch wasn't counted.",
  gap: "Location updates paused (screen off or app in background). That time wasn't counted.",
};

function clock(ms: number): string {
  const total = Math.floor(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${m}:${String(s).padStart(2, "0")}`;
}

function GoalLine({ label, value, goal }: { label: string; value: number; goal: number }) {
  const percent = progressPercent(value, goal);
  const remaining = Math.max(0, goal - value);
  return (
    <div className="walk-goal">
      <div className="walk-goal__top">
        <span className="caps">{label}</span>
        <span className="walk-goal__value">
          <strong>{formatKm(value)}</strong> / {formatKm(goal)} km · {Math.round(percent)}%
        </span>
      </div>
      <ProgressBar percent={percent} color="var(--color-terrain)" label={`${label} goal`} />
      <span className="walk-goal__left">{remaining > 0 ? `${formatKm(remaining)} km to go` : "Goal reached"}</span>
    </div>
  );
}

/** Walk tracking controls and goal progress. Independent of Scrollie rewards. */
export default function WalkPanel({ game, session, elapsedMs, notice, saving, saveError, onStart, onPause, onResume, onEnd }: WalkPanelProps) {
  const liveKm = session.status === "idle" ? 0 : session.distanceM / 1000;
  const speedKmh = elapsedMs > 10_000 ? session.distanceM / 1000 / (elapsedMs / 3_600_000) : null;

  return (
    <section className="walk-panel" aria-label="Walk tracker">
      <div className="walk-panel__head">
        <span className="caps">
          <Footprints size={13} aria-hidden="true" /> Walk tracker
        </span>
        {session.status !== "idle" && <span className={`walk-panel__state walk-panel__state--${session.status}`}>{session.status === "active" ? "Recording" : "Paused"}</span>}
      </div>

      {session.status !== "idle" && (
        <dl className="walk-panel__stats">
          <div>
            <dt>Distance</dt>
            <dd className="num">{formatMeters(session.distanceM)}</dd>
          </div>
          <div>
            <dt>Time</dt>
            <dd className="num">{clock(elapsedMs)}</dd>
          </div>
          <div>
            <dt>Pace</dt>
            <dd className="num">{speedKmh !== null ? `${speedKmh.toFixed(1)} km/h` : "—"}</dd>
          </div>
        </dl>
      )}
      {notice && session.status === "active" && <p className="walk-panel__notice">{NOTICES[notice]}</p>}
      {saveError && <p className="walk-panel__error">{saveError}</p>}

      <div className="walk-panel__actions">
        {session.status === "idle" && (
          <button type="button" className="btn btn--sm btn--secondary" onClick={onStart}>
            <Play size={14} aria-hidden="true" /> Start walk
          </button>
        )}
        {session.status === "active" && (
          <button type="button" className="btn btn--sm btn--secondary" onClick={onPause}>
            <Pause size={14} aria-hidden="true" /> Pause
          </button>
        )}
        {session.status === "paused" && (
          <button type="button" className="btn btn--sm btn--secondary" onClick={onResume}>
            <Play size={14} aria-hidden="true" /> Resume
          </button>
        )}
        {session.status !== "idle" && (
          <button type="button" className="btn btn--sm btn--secondary" onClick={onEnd} disabled={saving}>
            <Square size={13} aria-hidden="true" /> {saving ? "Saving…" : "End walk"}
          </button>
        )}
      </div>

      <GoalLine label="Today" value={game.dailyDistance + liveKm} goal={game.dailyGoal} />
      <GoalLine label="This week" value={game.weeklyDistance + liveKm} goal={game.weeklyGoal} />
      <p className="walk-panel__lifetime">
        Lifetime <strong>{formatKm(game.totalDistance + liveKm)} km</strong>
        {session.status !== "idle" && <span> · includes this walk (saved when you end it)</span>}
      </p>
    </section>
  );
}
