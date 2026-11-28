import { describe, expect, it } from "vitest";
import { dampHeading, filterGpsSample, type GpsSample, type TrackedFix } from "./locationFilter";

const HERE = { lat: 43.6532, lng: -79.3832 };

function sample(over: Partial<GpsSample> = {}): GpsSample {
  return {
    position: HERE,
    accuracy: 12,
    timestamp: 1_000,
    heading: null,
    speed: null,
    ...over,
  };
}

describe("filterGpsSample", () => {
  it("accepts a first accurate fix without adding distance", () => {
    const result = filterGpsSample(null, sample(), 1_000);
    expect(result.reason).toBe("first");
    expect(result.travelledM).toBe(0);
    expect(result.fix?.position).toEqual(HERE);
    expect(result.fix?.moving).toBe(false);
  });

  it("rejects a stale or outdated timestamp", () => {
    const first = filterGpsSample(null, sample({ timestamp: 5_000 }), 5_000).fix as TrackedFix;
    expect(filterGpsSample(first, sample({ timestamp: 4_000 }), 5_000).reason).toBe("stale");
    expect(filterGpsSample(first, sample({ timestamp: 1_000 }), 30_000).reason).toBe("stale");
  });

  it("holds position when the reading is too inaccurate", () => {
    const first = filterGpsSample(null, sample(), 1_000).fix as TrackedFix;
    const next = filterGpsSample(first, sample({ accuracy: 90, timestamp: 3_000, position: { lat: 43.654, lng: -79.3832 } }), 3_000);
    expect(next.reason).toBe("inaccurate");
    expect(next.fix?.position).toEqual(HERE);
    expect(next.travelledM).toBe(0);
  });

  it("does not move or add distance while the user is standing still", () => {
    const first = filterGpsSample(null, sample(), 1_000).fix as TrackedFix;
    const next = filterGpsSample(
      first,
      sample({ timestamp: 4_000, position: { lat: 43.65322, lng: -79.3832 } }),
      4_000,
    );
    expect(next.reason).toBe("still");
    expect(next.fix?.position).toEqual(HERE);
    expect(next.fix?.moving).toBe(false);
    expect(next.travelledM).toBe(0);
  });

  it("rejects a jump that is too fast to be walking", () => {
    const first = filterGpsSample(null, sample(), 1_000).fix as TrackedFix;
    const next = filterGpsSample(first, sample({ timestamp: 2_000, position: { lat: 43.66, lng: -79.3832 } }), 2_000);
    expect(next.reason).toBe("impossible");
    expect(next.fix?.position).toEqual(HERE);
  });

  it("moves along a real walking step and faces that direction", () => {
    const first = filterGpsSample(null, sample(), 1_000).fix as TrackedFix;
    const next = filterGpsSample(
      first,
      sample({ timestamp: 6_000, position: { lat: 43.65345, lng: -79.3832 }, speed: 1.2, heading: 0 }),
      6_000,
    );
    expect(next.reason).toBe("move");
    expect(next.travelledM).toBeGreaterThan(20);
    expect(next.fix?.moving).toBe(true);
    expect(next.fix?.heading).toBeCloseTo(0, 0);
    expect(next.fix?.position.lat).toBeGreaterThan(HERE.lat);
  });
});

describe("dampHeading", () => {
  it("limits a sudden spin", () => {
    expect(dampHeading(0, 180, 40)).toBe(40);
    expect(dampHeading(10, 20, 40)).toBe(20);
  });
});
