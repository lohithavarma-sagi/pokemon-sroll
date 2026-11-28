import type { LatLng } from "../types";

/** Map cameras. Chase sits behind the trainer; overhead looks straight down. */
export type MapCameraView = "overhead" | "chase";

/** 3D trainer cameras. Portrait is the fitting-room orbit. */
export type AvatarCameraView = "portrait" | "overhead" | "first";

export interface MapCameraFrame {
  center: [number, number];
  zoom: number;
  pitch: number;
  bearing: number;
  padding: { top: number; bottom: number; left: number; right: number };
}

export interface AvatarCameraFrame {
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
}

export const AVATAR_CAMERAS: Record<AvatarCameraView, AvatarCameraFrame> = {
  // The trainer mesh is about 2 units tall and centered on y = 1. This distance fills the frame without cropping the head or feet.
  portrait: { position: [0.32, 1.05, 3.85], target: [0, 1, 0], fov: 32 },
  // Directly above the body, far enough that the head and feet both stay in frame.
  overhead: { position: [0, 7.2, 0.35], target: [0, 0.7, 0], fov: 36 },
  // Behind the trainer, looking the way they face. The head stays fully in frame.
  first: { position: [0.32, 1.85, -2.4], target: [0, 1.15, 0.35], fov: 36 },
};

export function mapToAvatarCamera(view: MapCameraView): AvatarCameraView {
  return view === "overhead" ? "overhead" : "first";
}

/** Screen-space rotation for the map marker. Chase turns the map instead of the icon. */
export function markerFacing(view: MapCameraView, heading: number | null): number {
  if (heading === null || view === "chase") return 0;
  return ((heading % 360) + 360) % 360;
}

/**
 * Frame the trainer.
 * Overhead is north-up and centered, so the camera sits above the head.
 * Chase keeps the trainer in the lower third, with the street ahead, and turns with travel.
 */
export function cameraFrame(view: MapCameraView, point: LatLng, heading: number | null): MapCameraFrame {
  const center: [number, number] = [point.lng, point.lat];
  if (view === "overhead") {
    return {
      center,
      zoom: 18,
      pitch: 0,
      bearing: 0,
      padding: { top: 0, bottom: 0, left: 0, right: 0 },
    };
  }
  return {
    center,
    zoom: 18.4,
    pitch: 55,
    bearing: heading === null ? 0 : ((heading % 360) + 360) % 360,
    padding: { top: 180, bottom: 56, left: 0, right: 0 },
  };
}
