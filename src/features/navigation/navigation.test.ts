import { act, renderHook } from "@testing-library/react";
import { pointAlong, routeProgress } from "./routeMath";
import type { WalkingRoute } from "./routing";
import type { LocationFix } from "./types";
import { useWalkTracker } from "./useWalkTracker";

// A straight 200 m route due north, with a turn halfway.
const M_PER_DEG = 111_320;
const start = { lat: 43.65, lng: -79.38 };
const north = (m: number) => ({ lat: start.lat + m / M_PER_DEG, lng: start.lng });
const route: WalkingRoute = {
  coordinates: [0, 100, 200].map((m) => [north(m).lng, north(m).lat] as [number, number]),
  cumulativeM: [0, 100, 200],
  distanceM: 200,
  durationS: 150,
  steps: [
    { instruction: "Head north", type: "depart", modifier: null, startAlongM: 0, distanceM: 100, location: north(0) },
    { instruction: "Turn left", type: "turn", modifier: "left", startAlongM: 100, distanceM: 100, location: north(100) },
    { instruction: "Arrive at the checkpoint", type: "arrive", modifier: null, startAlongM: 200, distanceM: 0, location: north(200) },
  ],
};

describe("routeProgress", () => {
  it("measures progress along the route, not as the crow flies", () => {
    const p = routeProgress(north(60), route, 200);
    expect(p.remainingM).toBeCloseTo(140, 0);
    expect(p.percent).toBeCloseTo(30, 0);
    expect(p.nextStep?.instruction).toBe("Turn left");
    expect(p.distanceToNextM).toBeCloseTo(40, 0);
  });

  it("lets remaining distance grow when the walker heads away", () => {
    const behind = { lat: start.lat - 50 / M_PER_DEG, lng: start.lng };
    const p = routeProgress(behind, route, 200);
    expect(p.remainingM).toBeGreaterThan(200);
    expect(p.percent).toBe(0);
  });

  it("reports how far off the route the walker is", () => {
    const off = { lat: north(50).lat, lng: start.lng + 40 / (M_PER_DEG * Math.cos((start.lat * Math.PI) / 180)) };
    expect(routeProgress(off, route, 200).offRouteM).toBeCloseTo(40, 0);
  });

  it("interpolates points along the route for the demo walk", () => {
    const { point } = pointAlong(route, 150);
    expect(point.lat).toBeCloseTo(north(150).lat, 6);
  });
});

describe("useWalkTracker", () => {
  let t = 1_000_000;
  const fix = (m: number, accuracy = 5, dt = 5_000, simulated = false): LocationFix => {
    t += dt;
    return { coords: north(m), accuracy, heading: null, timestamp: t, simulated };
  };
  const setup = (allowSimulated = false) => {
    const onSave = vi.fn(async () => {});
    const hook = renderHook(({ f }) => useWalkTracker(f, { allowSimulated, onSave }), {
      initialProps: { f: null as LocationFix | null },
    });
    act(() => hook.result.current.start());
    return { hook, onSave };
  };

  beforeEach(() => localStorage.clear());

  it("counts real walking between valid readings", () => {
    const { hook } = setup();
    hook.rerender({ f: fix(0) });
    hook.rerender({ f: fix(7) });
    hook.rerender({ f: fix(14) });
    expect(hook.result.current.session.distanceM).toBeCloseTo(14, 0);
  });

  it("ignores stationary GPS drift", () => {
    const { hook } = setup();
    hook.rerender({ f: fix(0) });
    for (let i = 0; i < 10; i++) hook.rerender({ f: fix(i % 2 ? 2 : 0) });
    expect(hook.result.current.session.distanceM).toBe(0);
  });

  it("skips inaccurate readings", () => {
    const { hook } = setup();
    hook.rerender({ f: fix(0) });
    hook.rerender({ f: fix(50, 80) });
    expect(hook.result.current.session.distanceM).toBe(0);
    expect(hook.result.current.notice).toBe("weak-signal");
  });

  it("does not count vehicle-speed movement", () => {
    const { hook } = setup();
    hook.rerender({ f: fix(0) });
    hook.rerender({ f: fix(100, 5, 5_000) }); // 20 m/s
    expect(hook.result.current.session.distanceM).toBe(0);
    expect(hook.result.current.notice).toBe("too-fast");
  });

  it("does not invent distance across gaps in readings", () => {
    const { hook } = setup();
    hook.rerender({ f: fix(0) });
    hook.rerender({ f: fix(60, 5, 120_000) }); // two minutes of silence
    expect(hook.result.current.session.distanceM).toBe(0);
  });

  it("counts nothing while paused", () => {
    const { hook } = setup();
    hook.rerender({ f: fix(0) });
    act(() => hook.result.current.pause());
    hook.rerender({ f: fix(10) });
    expect(hook.result.current.session.distanceM).toBe(0);
  });

  it("ignores simulated readings unless allowed (demo mode)", () => {
    const { hook } = setup(false);
    hook.rerender({ f: fix(0, 5, 5_000, true) });
    hook.rerender({ f: fix(7, 5, 5_000, true) });
    expect(hook.result.current.session.distanceM).toBe(0);
  });

  it("saves the finished walk in kilometres", async () => {
    const { hook, onSave } = setup();
    hook.rerender({ f: fix(0) });
    hook.rerender({ f: fix(7) });
    hook.rerender({ f: fix(14) });
    await act(() => hook.result.current.end());
    expect(onSave).toHaveBeenCalledWith(0.014);
    expect(hook.result.current.session.status).toBe("idle");
  });
});
