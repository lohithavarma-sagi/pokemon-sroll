import type { MapCameraView } from "../lib/camera";
import type { TrackStatus } from "../hooks/useTracking";

interface TrackingControlsProps {
  status: TrackStatus;
  error: string | null;
  accuracy: number | null;
  enabled: boolean;
  view: MapCameraView;
  onView: (view: MapCameraView) => void;
  onEnable: () => void;
  onDisable: () => void;
}

const STATUS_LABEL: Record<TrackStatus, string> = {
  off: "Tracking is off",
  locating: "Finding your location…",
  tracking: "Tracking is on",
  denied: "Location is blocked",
  unavailable: "Location is unavailable",
  stale: "GPS signal lost",
};

export function TrackingControls({ status, error, accuracy, enabled, view, onView, onEnable, onDisable }: TrackingControlsProps) {
  return (
    <div className="tracking-bar">
      <p className="tracking-bar__status">
        <span className={status === "tracking" ? "tracking-dot is-on" : "tracking-dot"} aria-hidden="true" />
        <strong>{STATUS_LABEL[status]}</strong>
        {status === "tracking" && accuracy !== null && (
          <span>
            {" "}
            · {accuracy > 25 ? "network estimate, " : ""}about {Math.round(accuracy)} m
          </span>
        )}
      </p>
      {error && status !== "tracking" && <p className="muted small">{error}</p>}
      <div className="tracking-bar__actions">
        {enabled ? (
          <button type="button" className="btn btn--sm" onClick={onDisable}>
            Stop tracking
          </button>
        ) : (
          <button type="button" className="btn btn--sm btn--primary" onClick={onEnable}>
            Start tracking
          </button>
        )}
        <div className="tracking-views" role="group" aria-label="Camera">
          <button type="button" className="btn btn--sm" aria-pressed={view === "chase"} onClick={() => onView("chase")}>
            Behind
          </button>
          <button type="button" className="btn btn--sm" aria-pressed={view === "overhead"} onClick={() => onView("overhead")}>
            Above
          </button>
        </div>
      </div>
    </div>
  );
}
