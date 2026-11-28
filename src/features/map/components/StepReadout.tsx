import { formatKm } from "../../../services/walkingService";
import type { MotionStatus } from "../hooks/useStepTracker";

interface StepReadoutProps {
  steps: number;
  strideKm: number;
  strideM: number;
  gpsMetres: number;
  motion: MotionStatus;
  tracking: boolean;
}

/** Steps from the motion sensor, and GPS distance kept as its own measurement. */
export function StepReadout({ steps, strideKm, strideM, gpsMetres, motion, tracking }: StepReadoutProps) {
  const gpsKm = gpsMetres / 1000;
  const motionNote =
    motion === "unsupported"
      ? "This browser has no step sensor. Steps stay at 0 instead of being guessed from GPS."
      : motion === "denied"
        ? "Motion permission is off, so steps are not being counted."
        : tracking
          ? `Steps come from the motion sensor, not a hardware pedometer. Stride is ${strideM} m.`
          : "Start tracking to count steps. Nothing is counted in the background.";

  return (
    <section className="step-readout" aria-label="Step tracker">
      <div className="step-readout__row">
        <span>
          <strong>{steps}</strong> steps today
        </span>
        <span>{formatKm(strideKm)} km from steps</span>
      </div>
      <div className="step-readout__row">
        <span>GPS walk</span>
        <span>{formatKm(gpsKm)} km</span>
      </div>
      <p className="muted small">{motionNote}</p>
    </section>
  );
}
