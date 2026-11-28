import { describe, expect, it } from "vitest";
import { AVATAR_CAMERAS, cameraFrame, markerFacing } from "./camera";

const POINT = { lat: 43.65, lng: -79.38 };

describe("cameraFrame", () => {
  it("places the overhead camera straight above the trainer", () => {
    const frame = cameraFrame("overhead", POINT, 90);
    expect(frame.pitch).toBe(0);
    expect(frame.bearing).toBe(0);
    expect(frame.center).toEqual([POINT.lng, POINT.lat]);
    expect(frame.padding).toEqual({ top: 0, bottom: 0, left: 0, right: 0 });
    expect(frame.zoom).toBeGreaterThan(17);
  });

  it("keeps the chase camera behind the trainer, turned along the heading", () => {
    const frame = cameraFrame("chase", POINT, 90);
    expect(frame.pitch).toBeGreaterThan(40);
    expect(frame.pitch).toBeLessThan(70);
    expect(frame.bearing).toBe(90);
    expect(frame.padding.top).toBeGreaterThan(frame.padding.bottom);
    expect(frame.center).toEqual([POINT.lng, POINT.lat]);
  });
});

describe("avatar cameras", () => {
  it("keeps the overhead camera above the head and the first-person camera behind it", () => {
    expect(AVATAR_CAMERAS.overhead.position[1]).toBeGreaterThan(AVATAR_CAMERAS.overhead.target[1] + 3);
    expect(AVATAR_CAMERAS.first.position[2]).toBeLessThan(-1);
    expect(AVATAR_CAMERAS.first.target[2]).toBeGreaterThan(AVATAR_CAMERAS.first.position[2]);
  });
});

describe("markerFacing", () => {
  it("turns the overhead icon with travel and lets the chase map turn instead", () => {
    expect(markerFacing("overhead", 90)).toBe(90);
    expect(markerFacing("chase", 90)).toBe(0);
    expect(markerFacing("overhead", null)).toBe(0);
  });
});
