import { ArrowUp, ArrowUpLeft, ArrowUpRight, CornerUpLeft, CornerUpRight, Crosshair, FlaskConical, Flag, RotateCcw, Satellite, Square, X } from "lucide-react";
import ProgressBar from "../../../components/ProgressBar";
import { formatEta, formatMeters, type RouteProgress } from "../routeMath";
import type { RouteStep } from "../routing";
import type { NavigationSession } from "../useNavigation";
import { gpsQuality } from "../gps";

function ManeuverIcon({ step }: { step: RouteStep | null }) {
  const size = 26;
  if (!step || step.type === "arrive") return <Flag size={size} />;
  if (step.modifier === "uturn") return <RotateCcw size={size} />;
  if (step.modifier === "left" || step.modifier === "sharp left") return <CornerUpLeft size={size} />;
  if (step.modifier === "right" || step.modifier === "sharp right") return <CornerUpRight size={size} />;
  if (step.modifier === "slight left") return <ArrowUpLeft size={size} />;
  if (step.modifier === "slight right") return <ArrowUpRight size={size} />;
  return <ArrowUp size={size} />;
}

function formatDuration(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

interface NavHudProps {
  session: NavigationSession;
  progress: RouteProgress | null;
  rerouting: boolean;
  accuracy: number | null;
  walkedM: number | null;
  elapsedMs: number;
  speedMps: number | null;
  onRecenter: () => void;
  onCancel: () => void;
  demo: { available: boolean; running: boolean; onToggle: () => void };
}

/** Compact turn-by-turn overlay: next instruction on top, trip status at the bottom of the map. */
export default function NavHud({ session, progress, rerouting, accuracy, walkedM, elapsedMs, speedMps, onRecenter, onCancel, demo }: NavHudProps) {
  const gps = gpsQuality(accuracy);
  const step = progress?.nextStep ?? null;
  const eta = progress ? formatEta(progress.remainingM, speedMps) : null;

  return (
    <>
      <div className="nav-banner hud" role="status" aria-live="polite">
        <span className="nav-banner__icon">
          <ManeuverIcon step={step} />
        </span>
        <div className="nav-banner__text">
          <span className="nav-banner__distance num">{progress ? formatMeters(progress.distanceToNextM) : "—"}</span>
          <span className="nav-banner__instruction">
            {rerouting ? "Finding a new route…" : step ? step.instruction : "Arrive at the checkpoint"}
          </span>
        </div>
      </div>

      <div className="nav-bar hud">
        <div className="nav-bar__head">
          <div className="nav-bar__dest">
            <span className="caps">Checkpoint</span>
            <strong>{session.destinationName}</strong>
          </div>
          <span className={`gps-chip gps-chip--${gps.tone}`}>
            <Satellite size={13} aria-hidden="true" /> {gps.label}
          </span>
        </div>

        <div className="nav-bar__stats">
          <div>
            <span className="caps">Remaining</span>
            <span className="num">{progress ? formatMeters(progress.remainingM) : "—"}</span>
          </div>
          <div>
            <span className="caps">Arrive</span>
            <span className="num">{eta ? eta.clock : "—"}</span>
            {eta && <small>{eta.minutes} min</small>}
          </div>
          <div>
            <span className="caps">Walked</span>
            <span className="num">{walkedM !== null ? formatMeters(walkedM) : "—"}</span>
            <small>{formatDuration(elapsedMs)}</small>
          </div>
        </div>

        <div className="nav-bar__progress">
          <ProgressBar
            percent={progress?.percent ?? 0}
            color="var(--color-action)"
            label="Checkpoint progress"
            valueText={progress ? `${Math.round(progress.percent)}% of ${formatMeters(session.originalDistanceM)}` : undefined}
          />
          <span className="nav-bar__percent">
            {progress ? `${Math.round(progress.percent)}%` : "—"} <small>of {formatMeters(session.originalDistanceM)}</small>
          </span>
        </div>

        {gps.tone === "weak" && <p className="nav-bar__warning">GPS is imprecise. Move to open sky for a fresh reading before arrival can be confirmed.</p>}

        <div className="nav-bar__actions">
          <button type="button" className="btn btn--sm btn--secondary" onClick={onRecenter}>
            <Crosshair size={14} aria-hidden="true" /> Recenter
          </button>
          {demo.available && (
            <button type="button" className={demo.running ? "btn btn--sm btn--gold" : "btn btn--sm btn--secondary"} onClick={demo.onToggle}>
              {demo.running ? <Square size={13} aria-hidden="true" /> : <FlaskConical size={14} aria-hidden="true" />}
              {demo.running ? "Stop demo walk" : "Demo walk"}
            </button>
          )}
          <button type="button" className="btn btn--sm btn--danger" onClick={onCancel}>
            <X size={14} aria-hidden="true" /> Cancel
          </button>
        </div>
        {demo.running && <p className="nav-bar__demo">Demo walk: simulated movement along the real route. Demo data only.</p>}
      </div>
    </>
  );
}
