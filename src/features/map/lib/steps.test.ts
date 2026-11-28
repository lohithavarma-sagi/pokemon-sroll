import { describe, expect, it } from "vitest";
import { createStepDetector, pushAcceleration, strideDistanceKm } from "./steps";

describe("pushAcceleration", () => {
  it("counts one step for a footfall and ignores the next peak until the gap passes", () => {
    let state = createStepDetector();
    const settle = pushAcceleration(state, 9.81, 0);
    state = settle.state;
    const step = pushAcceleration(state, 12.4, 400);
    expect(step.step).toBe(true);
    const bounce = pushAcceleration(step.state, 12.4, 500);
    expect(bounce.step).toBe(false);
  });

  it("can count a later step after the signal falls", () => {
    let state = createStepDetector();
    state = pushAcceleration(state, 9.81, 0).state;
    state = pushAcceleration(state, 12.4, 400).state;
    state = pushAcceleration(state, 9.7, 700).state;
    const next = pushAcceleration(state, 12.5, 1100);
    expect(next.step).toBe(true);
  });

  it("does not invent a step from a quiet signal", () => {
    let state = createStepDetector();
    let steps = 0;
    for (let t = 0; t < 2000; t += 50) {
      const result = pushAcceleration(state, 9.8, t);
      state = result.state;
      if (result.step) steps += 1;
    }
    expect(steps).toBe(0);
  });
});

describe("strideDistanceKm", () => {
  it("uses the stride length and never invents distance for zero steps", () => {
    expect(strideDistanceKm(0)).toBe(0);
    expect(strideDistanceKm(1000)).toBeCloseTo(0.78, 5);
  });
});
