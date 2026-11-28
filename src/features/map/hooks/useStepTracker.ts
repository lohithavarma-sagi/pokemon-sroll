import { useCallback, useEffect, useRef, useState } from "react";
import { createStepDetector, motionPermissionApi, pushAcceleration, strideDistanceKm, STRIDE_M } from "../lib/steps";

const STEPS_KEY = "scrollies:steps:v1";

export type MotionStatus = "unknown" | "granted" | "denied" | "unsupported";

function todayKey(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function readSteps(): number {
  try {
    const raw = localStorage.getItem(STEPS_KEY);
    if (!raw) return 0;
    const saved = JSON.parse(raw) as { day?: string; steps?: number };
    if (saved.day !== todayKey() || typeof saved.steps !== "number" || saved.steps < 0) return 0;
    return Math.floor(saved.steps);
  } catch {
    return 0;
  }
}

function writeSteps(steps: number) {
  localStorage.setItem(STEPS_KEY, JSON.stringify({ day: todayKey(), steps }));
}

/**
 * Counts steps from the device motion sensor while tracking is on.
 * There is no hardware pedometer in the browser, so this is a motion estimate.
 * It never converts GPS distance into steps. A refresh restores today's saved count.
 */
export function useStepTracker(active: boolean) {
  const [steps, setSteps] = useState(readSteps);
  const [motion, setMotion] = useState<MotionStatus>(() => (typeof DeviceMotionEvent === "undefined" ? "unsupported" : "unknown"));
  const detector = useRef(createStepDetector());

  const allowMotion = useCallback(async () => {
    const ask = motionPermissionApi();
    if (typeof DeviceMotionEvent === "undefined") {
      setMotion("unsupported");
      return "unsupported" as const;
    }
    if (!ask) {
      setMotion("granted");
      return "granted" as const;
    }
    try {
      const result = await ask();
      const next = result === "granted" ? "granted" : "denied";
      setMotion(next);
      return next;
    } catch {
      setMotion("denied");
      return "denied" as const;
    }
  }, []);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === STEPS_KEY) setSteps(readSteps());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    if (!active || motion === "denied" || motion === "unsupported") return;
    if (typeof DeviceMotionEvent === "undefined") {
      setMotion("unsupported");
      return;
    }
    const onMotion = (event: DeviceMotionEvent) => {
      const acc = event.accelerationIncludingGravity;
      if (!acc || acc.x === null || acc.y === null || acc.z === null) return;
      const magnitude = Math.hypot(acc.x, acc.y, acc.z);
      const result = pushAcceleration(detector.current, magnitude, event.timeStamp || performance.now());
      detector.current = result.state;
      if (!result.step) return;
      setSteps((current) => {
        const next = current + 1;
        writeSteps(next);
        return next;
      });
    };
    window.addEventListener("devicemotion", onMotion);
    return () => window.removeEventListener("devicemotion", onMotion);
  }, [active, motion]);

  return {
    steps,
    strideM: STRIDE_M,
    strideKm: strideDistanceKm(steps),
    motion,
    allowMotion,
  };
}
