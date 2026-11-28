import { Component, Suspense, useMemo, useRef, type ReactNode } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { AvatarConfig } from "../../types";
import { Trainer } from "./aubrey/TrainerStage";
import { toTrainerAvatar } from "./trainerAvatar";
import "./trainer-figure.css";

export interface Trainer3DProps {
  avatar: AvatarConfig;
  /**
   * Direction the trainer faces on screen, degrees clockwise from "up/away from
   * the camera". null = facing the viewer.
   */
  facing?: number | null;
  /** Walking state: a light stride bob; idle uses Trainer Studio's own idle motion. */
  moving?: boolean;
  /** Camera framing: a full-body portrait, or a high third-person map view. */
  framing?: "portrait" | "map" | "face";
  className?: string;
}

/** Turns smoothly to face the travel direction and adds a stride while walking. */
function Pose({ facing, moving, children }: { facing: number | null; moving: boolean; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  // Model faces +Z (towards the camera). Screen-relative direction r → rotation π − r.
  const target = facing === null ? 0 : Math.PI - THREE.MathUtils.degToRad(facing);
  useFrame(({ clock }, delta) => {
    const group = ref.current;
    if (!group) return;
    let diff = target - group.rotation.y;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    group.rotation.y += diff * Math.min(1, delta * 8);
    const stride = moving ? Math.abs(Math.sin(clock.elapsedTime * 9)) * 0.06 : 0;
    group.position.y = THREE.MathUtils.damp(group.position.y, stride, 18, delta);
  });
  return <group ref={ref}>{children}</group>;
}

class WebGLGuard extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

const CAMERAS = {
  portrait: { position: [0.6, 1.05, 4.6] as [number, number, number], fov: 34, target: [0, 0.98, 0] as [number, number, number] },
  map: { position: [0, 3.1, 4.2] as [number, number, number], fov: 32, target: [0, 0.9, 0] as [number, number, number] },
  face: { position: [0, 1.55, 2.3] as [number, number, number], fov: 30, target: [0, 1.5, 0] as [number, number, number] },
};

/**
 * Trainer Studio's 3D trainer (same model, hair, clothes and colours as the
 * editor), for the dashboard and the map.
 */
export default function Trainer3D({ avatar, facing = null, moving = false, framing = "portrait", className }: Trainer3DProps) {
  const model = useMemo(() => toTrainerAvatar(avatar), [avatar]);
  const camera = CAMERAS[framing];
  return (
    <div className={["trainer-3d", className].filter(Boolean).join(" ")} role="img" aria-label="Your trainer">
      <WebGLGuard fallback={<div className="trainer-3d__fallback" />}>
        <Canvas
          camera={{ position: camera.position, fov: camera.fov }}
          dpr={[1, 2]}
          gl={{ antialias: true, alpha: true }}
          onCreated={({ camera: cam }) => cam.lookAt(...camera.target)}
          style={{ pointerEvents: "none" }}
        >
          <hemisphereLight args={["#fff8ee", "#e4d4f4", 0.75]} />
          <directionalLight position={[2.4, 4.2, 3.2]} intensity={1.15} />
          <directionalLight position={[-2.2, 1.6, -1.2]} intensity={0.25} color="#ffe7c2" />
          <Suspense fallback={null}>
            <Pose facing={facing} moving={moving}>
              <Trainer avatar={model} />
            </Pose>
          </Suspense>
        </Canvas>
      </WebGLGuard>
    </div>
  );
}
