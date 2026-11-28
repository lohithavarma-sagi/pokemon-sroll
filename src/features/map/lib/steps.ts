/** A comfortable walking stride. Used only to turn counted steps into a distance. */
export const STRIDE_M = 0.78;
/** Ignore a second peak this soon after a counted step. */
export const MIN_STEP_GAP_MS = 320;
/** Linear acceleration, in m/s², that counts as a footfall. */
export const STEP_THRESHOLD = 1.2;

export interface StepDetectorState {
  lastStepAt: number;
  gravity: number;
  /** Armed only after the signal falls, so a startup spike is not a step. */
  armed: boolean;
}

export function createStepDetector(): StepDetectorState {
  return { lastStepAt: 0, gravity: 9.81, armed: false };
}

/**
 * One motion sample. `magnitude` is the length of accelerationIncludingGravity.
 * A step is a rise above the threshold, then the detector waits until the
 * signal falls before it can count another.
 */
export function pushAcceleration(
  state: StepDetectorState,
  magnitude: number,
  at: number,
): { state: StepDetectorState; step: boolean } {
  if (!Number.isFinite(magnitude) || !Number.isFinite(at)) return { state, step: false };
  const gravity = state.gravity * 0.92 + magnitude * 0.08;
  const linear = magnitude - gravity;
  let step = false;
  let armed = state.armed;
  let lastStepAt = state.lastStepAt;
  if (linear > STEP_THRESHOLD && armed && at - lastStepAt >= MIN_STEP_GAP_MS) {
    step = true;
    armed = false;
    lastStepAt = at;
  } else if (linear < 0.45) {
    armed = true;
  }
  return { state: { lastStepAt, gravity, armed }, step };
}

export function strideDistanceKm(steps: number, strideM = STRIDE_M): number {
  if (!Number.isFinite(steps) || steps <= 0) return 0;
  return (steps * strideM) / 1000;
}

export function motionPermissionApi(): (() => Promise<PermissionState>) | null {
  if (typeof DeviceMotionEvent === "undefined") return null;
  const ask = (DeviceMotionEvent as unknown as { requestPermission?: () => Promise<PermissionState> }).requestPermission;
  return typeof ask === "function" ? ask.bind(DeviceMotionEvent) : null;
}
