"use client";

import { Component, Suspense, useLayoutEffect, useMemo, type ReactNode } from "react";
import { Canvas } from "@react-three/fiber";
import { ContactShadows, OrbitControls, RoundedBox, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import type { Avatar } from "@/lib/avatar";

const SKIN = "#f4d0c2";
const TANK = "#a9d7f0";
const DENIM = "#6d90b8";
const HEM = "#f6f3ec";

type StageProps = { avatar: Avatar };

export function TrainerStage({ avatar }: StageProps) {
  return (
    <div className="absolute inset-0 cursor-grab touch-none active:cursor-grabbing">
      <WebglBoundary>
        <Canvas
          camera={{ position: [0.7, 1.02, 4.45], fov: 34 }}
          dpr={[1, 2]}
          gl={{ antialias: true, alpha: true }}
        >
          <hemisphereLight args={["#fff4ea", "#c5d9a4", 0.55]} />
          <directionalLight position={[2.4, 4.2, 3.2]} intensity={1.15} />
          <directionalLight position={[-2.2, 1.6, -1.2]} intensity={0.22} color="#f3e2d4" />
          <Suspense fallback={null}>
            <Trainer avatar={avatar} />
          </Suspense>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, 0]}>
            <circleGeometry args={[0.95, 40]} />
            <meshStandardMaterial color="#b6e39a" roughness={1} />
          </mesh>
          <ContactShadows position={[0, 0, 0]} opacity={0.28} scale={5} blur={2.4} far={2} />
          <OrbitControls
            enablePan={false}
            enableZoom={false}
            enableDamping
            dampingFactor={0.08}
            minPolarAngle={0.9}
            maxPolarAngle={1.55}
            target={[0, 1, 0]}
          />
        </Canvas>
      </WebglBoundary>
    </div>
  );
}

function Trainer({ avatar }: StageProps) {
  const hairId = avatar.hair;
  const topId = avatar.top;
  const bottomId = avatar.bottom;
  const extraId = avatar.accessory;
  const dress = topId === "plaid";
  const tee = topId === "tee";
  const hoodie = topId === "hoodie";
  const joggers = bottomId === "joggers" && !dress;
  const skirt = bottomId === "skirt" && !dress;
  const tankColor = tee || hoodie ? (avatar.colors.top ?? (hoodie ? "#c9ced4" : "#d7dbdf")) : (avatar.colors.top ?? TANK);
  const shortsColor = avatar.colors.bottom ?? DENIM;

  return (
    <group>
      <group position={[0, 1, 0]}>
        <BaseMesh tint={avatar.colors.body ?? null} />
        <group position={[0, 0.64, 0]} scale={0.62}>
          <Hair id={hairId} tint={avatar.colors.hair ?? null} />
          {extraId === "glasses" && (
            <group position={[0, -0.08, 0.62]}>
              <Glasses color={avatar.colors.accessory ?? null} />
            </group>
          )}
          {extraId === "bow" && <Bow color={avatar.colors.accessory ?? null} />}
        </group>
        <group position={[0.56, -0.3, 0.12]} scale={0.65}>
          {extraId === "dango" && <DangoStick color={avatar.colors.accessory ?? null} />}
          {extraId === "naruto" && <SwirlCandy color={avatar.colors.accessory ?? null} />}
        </group>
        {extraId === "backpack" && (
          <group position={[0, 0.02, -0.28]} scale={0.7}>
            <Backpack color={avatar.colors.accessory ?? null} />
          </group>
        )}
      </group>
      <group position={[0, 0.2, 0]}>
        {tee && <Tee color={tankColor} />}
        {hoodie && <Hoodie color={tankColor} />}
        {dress && <PlaidDress tint={avatar.colors.top ?? null} />}
        {joggers && <Joggers color={shortsColor} />}
        {skirt && <Skirt color={avatar.colors.bottom ?? "#d5d3cf"} />}
      </group>
    </group>
  );
}

function BaseMesh({ tint }: { tint: string | null }) {
  const { scene } = useGLTF("/models/trainer-base.glb");
  const model = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.geometry = mesh.geometry.clone();
      mesh.geometry.computeVertexNormals();
    });
    return clone;
  }, [scene]);

  useLayoutEffect(() => {
    const created: THREE.Material[] = [];
    model.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      const material = new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.82,
        metalness: 0,
        color: tint ?? "#ffffff",
      });
      mesh.material = material;
      created.push(material);
    });
    return () => {
      created.forEach((material) => material.dispose());
    };
  }, [model, tint]);

  return <primitive object={model} />;
}

useGLTF.preload("/models/trainer-base.glb");

function Clay({ color }: { color: string }) {
  return <meshStandardMaterial color={color} roughness={0.72} metalness={0.02} />;
}

function Head({
  skin,
  hair,
  hairTint,
  extra,
  extraTint,
}: {
  skin: string;
  hair: string | null;
  hairTint: string | null;
  extra: string | null;
  extraTint: string | null;
}) {
  return (
    <group position={[0, 1.86, 0]}>
      <RoundedBox args={[1.16, 1.08, 1.1]} radius={0.4} smoothness={10} creaseAngle={Math.PI} bevelSegments={8}>
        <Clay color={skin} />
      </RoundedBox>
      <Face extra={extra} extraTint={extraTint} />
      <Hair id={hair} tint={hairTint} />
    </group>
  );
}

function Face({ extra, extraTint }: { extra: string | null; extraTint: string | null }) {
  const spiral = useSpiralTexture();
  return (
    <group position={[0, -0.14, 0.52]}>
      {[-0.26, 0.26].map((x) => (
        <group key={x} position={[x, 0.02, 0]}>
          <mesh>
            <sphereGeometry args={[0.11, 20, 16]} />
            <meshStandardMaterial color="#1a1a1a" roughness={0.35} />
          </mesh>
          <mesh position={[0.035, 0.035, 0.08]}>
            <sphereGeometry args={[0.026, 8, 8]} />
            <meshStandardMaterial color="#ffffff" roughness={0.2} />
          </mesh>
          {[-0.05, 0, 0.045].map((ox, index) => (
            <mesh key={ox} position={[ox + (x < 0 ? -0.02 : 0.02), 0.1, 0.04]} rotation={[0.15, 0, x < 0 ? -0.55 + index * 0.5 : 0.55 - index * 0.5]}>
              <capsuleGeometry args={[0.008, 0.045, 3, 6]} />
              <meshStandardMaterial color="#1a1a1a" />
            </mesh>
          ))}
        </group>
      ))}
      {[-0.38, 0.38].map((x) => (
        <mesh key={x} position={[x, -0.12, 0.02]} rotation={[0, x > 0 ? -0.5 : 0.5, 0]}>
          <planeGeometry args={[0.14, 0.14]} />
          <meshStandardMaterial map={spiral} transparent depthWrite={false} roughness={1} />
        </mesh>
      ))}
      <mesh position={[0, -0.2, 0.04]}>
        <torusGeometry args={[0.042, 0.01, 8, 12, Math.PI * 0.7]} />
        <meshStandardMaterial color="#4a403c" />
      </mesh>
      {extra === "glasses" && <Glasses color={extraTint} />}
      {extra === "bow" && <Bow color={extraTint} />}
    </group>
  );
}

function useSpiralTexture() {
  return useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = 64;
    const g = canvas.getContext("2d");
    if (!g) return null;
    g.clearRect(0, 0, 64, 64);
    g.strokeStyle = "#e7a0b4";
    g.lineWidth = 3.5;
    g.lineCap = "round";
    g.beginPath();
    for (let a = 0; a < Math.PI * 3.4; a += 0.22) {
      const r = 3 + a * 2.35;
      const x = 32 + Math.cos(a) * r;
      const y = 32 + Math.sin(a) * r;
      if (a === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }, []);
}

function Hair({ id, tint }: { id: string | null; tint: string | null }) {
  if (id === "sunny") return <Sunny color={tint ?? "#f3d98a"} />;
  if (id === "dango") return <DangoBuns color={tint ?? "#f0c0cc"} />;
  if (id === "softserve") return <SoftServe color={tint ?? "#f7f7f7"} />;
  if (id === "jagged") return <Jagged color={tint ?? "#f3c9d6"} />;
  if (id === "swirl") return <SwirlEars color={tint ?? "#f6f3f4"} />;
  if (id === "beret") return <Beret color={tint ?? "#f3ead8"} />;
  return null;
}

function Sunny({ color }: { color: string }) {
  return (
    <group>
      <mesh position={[0, 0.34, -0.08]} scale={[1.05, 0.62, 0.92]}>
        <sphereGeometry args={[0.64, 16, 12]} />
        <Clay color={color} />
      </mesh>
      <mesh position={[0, 0.18, -0.28]} scale={[0.95, 0.85, 0.55]}>
        <sphereGeometry args={[0.58, 14, 12]} />
        <Clay color={color} />
      </mesh>
      <mesh position={[0, 0.32, 0.38]} scale={[1.15, 0.22, 0.22]}>
        <sphereGeometry args={[0.38, 12, 8]} />
        <Clay color={color} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.5, -0.18, 0.02]}>
          <mesh position={[0, 0.12, 0.08]}>
            <sphereGeometry args={[0.16, 12, 10]} />
            <Clay color={color} />
          </mesh>
          <mesh position={[side * 0.08, -0.16, 0.02]} rotation={[0.4, 0, side * 0.5]}>
            <capsuleGeometry args={[0.07, 0.16, 3, 8]} />
            <Clay color={color} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function DangoBuns({ color }: { color: string }) {
  return (
    <group>
      <mesh position={[0, 0.26, -0.02]} scale={[1.05, 0.7, 1]}>
        <sphereGeometry args={[0.62, 16, 12]} />
        <Clay color={color} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh position={[side * 0.28, 0.58, 0.02]}>
            <sphereGeometry args={[0.2, 14, 12]} />
            <Clay color={color} />
          </mesh>
          <group position={[side * 0.68, 0.05, 0.12]} rotation={[0, 0, side * 0.4]}>
            <mesh>
              <cylinderGeometry args={[0.012, 0.012, 0.28, 6]} />
              <meshStandardMaterial color="#e6d3a8" />
            </mesh>
            <mesh position={[0, 0.06, 0]}>
              <sphereGeometry args={[0.055, 10, 8]} />
              <Clay color="#f3b7c6" />
            </mesh>
            <mesh position={[0, 0.14, 0]}>
              <sphereGeometry args={[0.055, 10, 8]} />
              <Clay color="#f7f4ee" />
            </mesh>
            <mesh position={[0, 0.22, 0]}>
              <sphereGeometry args={[0.05, 10, 8]} />
              <Clay color="#d5e3b8" />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  );
}

function SoftServe({ color }: { color: string }) {
  const waffle = useWaffleTexture();
  return (
    <group>
      <mesh position={[0, 0.3, -0.06]} scale={[1.02, 0.62, 0.9]}>
        <sphereGeometry args={[0.66, 16, 12]} />
        <Clay color={color} />
      </mesh>
      <mesh position={[0, 0.22, 0.36]} scale={[1.2, 0.2, 0.18]}>
        <sphereGeometry args={[0.36, 10, 8]} />
        <Clay color={color} />
      </mesh>
      <mesh position={[0, 0.78, -0.02]} rotation={[0.15, 0, 0]}>
        <coneGeometry args={[0.16, 0.42, 8]} />
        <meshStandardMaterial map={waffle ?? undefined} color="#e2b07a" roughness={0.75} />
      </mesh>
      <mesh position={[0, 0.58, 0]} scale={[1.15, 0.45, 1.15]}>
        <sphereGeometry args={[0.28, 14, 10]} />
        <Clay color={color} />
      </mesh>
      {[
        [-0.16, 0.34, 0.42, "#e23b4a"],
        [-0.02, 0.38, 0.46, "#3a9a4a"],
        [0.12, 0.34, 0.42, "#f2c14d"],
        [0.22, 0.3, 0.36, "#6eb4de"],
        [-0.24, 0.28, 0.34, "#d44770"],
      ].map(([x, y, z, sprinkle]) => (
        <mesh key={`${x}-${sprinkle}`} position={[Number(x), Number(y), Number(z)]} rotation={[0.6, 0, 0.8]}>
          <capsuleGeometry args={[0.012, 0.05, 2, 5]} />
          <meshStandardMaterial color={String(sprinkle)} />
        </mesh>
      ))}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.52, -0.22, 0.06]}>
          <mesh position={[0, 0.08, 0]}>
            <sphereGeometry args={[0.06, 8, 8]} />
            <meshStandardMaterial color="#c4545c" roughness={0.45} />
          </mesh>
          <mesh position={[side * 0.06, -0.16, 0]} rotation={[0.5, 0, side * 0.4]}>
            <capsuleGeometry args={[0.055, 0.16, 3, 6]} />
            <Clay color={color} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function useWaffleTexture() {
  return useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = 64;
    const g = canvas.getContext("2d");
    if (!g) return null;
    g.fillStyle = "#e7c08a";
    g.fillRect(0, 0, 64, 64);
    g.strokeStyle = "#c4925a";
    g.lineWidth = 2;
    for (let i = -64; i < 128; i += 8) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i + 64, 64);
      g.stroke();
      g.beginPath();
      g.moveTo(i, 64);
      g.lineTo(i + 64, 0);
      g.stroke();
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }, []);
}

function Jagged({ color }: { color: string }) {
  const spikes: Array<[number, number, number, number]> = [
    [0, 0.62, 0.08, 0],
    [0.32, 0.5, 0.12, -0.45],
    [-0.32, 0.5, 0.12, 0.45],
    [0.18, 0.58, -0.2, 0.3],
    [-0.18, 0.58, -0.2, -0.3],
  ];
  return (
    <group>
      <mesh position={[0, 0.2, -0.02]} scale={[1.02, 0.55, 0.98]}>
        <sphereGeometry args={[0.6, 12, 10]} />
        <Clay color={color} />
      </mesh>
      {spikes.map(([x, y, z, tilt], index) => (
        <mesh key={index} position={[x, y, z]} rotation={[0.2, 0, tilt]}>
          <coneGeometry args={[0.14, 0.32, 5]} />
          <Clay color={color} />
        </mesh>
      ))}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.58, -0.28, 0.04]} rotation={[0.1, 0, side * 0.18]}>
          <capsuleGeometry args={[0.09, 0.48, 3, 8]} />
          <Clay color={color} />
        </mesh>
      ))}
    </group>
  );
}

function SwirlEars({ color }: { color: string }) {
  const ear = useSpiralTexture();
  return (
    <group>
      <mesh position={[0, 0.22, -0.06]} scale={[1.08, 0.78, 1.05]}>
        <sphereGeometry args={[0.64, 16, 12]} />
        <Clay color={color} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.46, 0.48, 0.08]} rotation={[0.5, 0, side * 0.5]}>
          <mesh>
            <torusGeometry args={[0.16, 0.045, 8, 16]} />
            <Clay color="#f3b7c8" />
          </mesh>
          <mesh>
            <circleGeometry args={[0.15, 16]} />
            <meshStandardMaterial map={ear} color={color} side={THREE.DoubleSide} />
          </mesh>
        </group>
      ))}
      {[-1, 1].map((side) =>
        [-0.04, 0, 0.04].map((lift) => (
          <mesh key={`${side}-${lift}`} position={[side * 0.62, -0.02 + lift, 0.42]} rotation={[0, 0, side * 0.15]}>
            <boxGeometry args={[0.16, 0.012, 0.012]} />
            <meshStandardMaterial color="#2a2a2a" />
          </mesh>
        )),
      )}
      <mesh position={[0.42, 0.12, 0.48]} rotation={[0, 0, 0.2]}>
        <octahedronGeometry args={[0.07, 0]} />
        <meshStandardMaterial color="#f2c14d" roughness={0.4} />
      </mesh>
    </group>
  );
}

function Beret({ color }: { color: string }) {
  return (
    <group>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.42, -0.02, 0.08]} scale={[0.85, 1.1, 0.8]}>
          <sphereGeometry args={[0.22, 12, 10]} />
          <Clay color={color} />
        </mesh>
      ))}
      <mesh position={[0, 0.16, -0.08]}>
        <sphereGeometry args={[0.5, 14, 12]} />
        <Clay color={color} />
      </mesh>
      <mesh position={[0, 0.58, 0.02]} rotation={[0.2, 0.2, 0.15]}>
        <cylinderGeometry args={[0.46, 0.4, 0.1, 18]} />
        <Clay color="#f7f7f5" />
      </mesh>
      <mesh position={[0, 0.52, 0]} rotation={[0.2, 0.2, 0.15]}>
        <cylinderGeometry args={[0.5, 0.5, 0.03, 18]} />
        <Clay color="#f7f7f5" />
      </mesh>
      <mesh position={[0.12, 0.7, 0.08]}>
        <sphereGeometry args={[0.07, 10, 8]} />
        <meshStandardMaterial color="#d94b55" roughness={0.45} />
      </mesh>
    </group>
  );
}

function Tank({ color }: { color: string }) {
  return (
    <group>
      <RoundedBox args={[0.46, 0.32, 0.24]} position={[0, 0.98, 0]} radius={0.1} smoothness={5} creaseAngle={Math.PI}>
        <Clay color={color} />
      </RoundedBox>
      {[-0.11, 0.11].map((x) => (
        <mesh key={x} position={[x, 1.16, 0]}>
          <capsuleGeometry args={[0.028, 0.1, 4, 8]} />
          <Clay color={color} />
        </mesh>
      ))}
    </group>
  );
}

function Tee({ color }: { color: string }) {
  return (
    <RoundedBox args={[0.64, 0.5, 0.36]} position={[0, 0.8, 0]} radius={0.08} smoothness={3}>
      <Clay color={color} />
    </RoundedBox>
  );
}

function Hoodie({ color }: { color: string }) {
  return (
    <group>
      <RoundedBox args={[0.7, 0.52, 0.4]} position={[0, 0.82, 0]} radius={0.1} smoothness={3}>
        <Clay color={color} />
      </RoundedBox>
      <mesh position={[0, 1.95, -0.12]}>
        <sphereGeometry args={[0.58, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
        <Clay color={color} />
      </mesh>
    </group>
  );
}

function PlaidDress({ tint }: { tint: string | null }) {
  const map = usePlaidTexture(tint);
  const cloth = tint ?? "#ffffff";
  return (
    <group>
      <RoundedBox args={[0.62, 0.34, 0.36]} position={[0, 0.9, 0]} radius={0.08} smoothness={3}>
        <meshStandardMaterial map={map ?? undefined} color={cloth} roughness={0.82} />
      </RoundedBox>
      {[-0.34, 0.34].map((x) => (
        <mesh key={x} position={[x, 0.98, 0]} rotation={[0, 0, x > 0 ? -0.4 : 0.4]}>
          <capsuleGeometry args={[0.07, 0.08, 3, 8]} />
          <meshStandardMaterial map={map ?? undefined} color={cloth} roughness={0.82} />
        </mesh>
      ))}
      <mesh position={[0, 0.58, 0]}>
        <cylinderGeometry args={[0.32, 0.58, 0.46, 12]} />
        <meshStandardMaterial map={map ?? undefined} color={cloth} roughness={0.82} />
      </mesh>
    </group>
  );
}

function usePlaidTexture(tint: string | null) {
  return useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 128;
    const g = canvas.getContext("2d");
    if (!g) return null;
    g.fillStyle = tint ?? "#d7b48a";
    g.fillRect(0, 0, 128, 128);
    g.strokeStyle = tint ? "rgba(0,0,0,0.28)" : "#8d6240";
    g.lineWidth = 7;
    for (let i = -128; i < 256; i += 24) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i + 128, 128);
      g.stroke();
      g.beginPath();
      g.moveTo(i, 128);
      g.lineTo(i + 128, 0);
      g.stroke();
    }
    g.strokeStyle = tint ? "rgba(255,255,255,0.35)" : "#f3e2c4";
    g.lineWidth = 3;
    for (let i = -128; i < 256; i += 24) {
      g.beginPath();
      g.moveTo(i + 8, 0);
      g.lineTo(i + 136, 128);
      g.stroke();
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(2, 2);
    return texture;
  }, [tint]);
}

function Shorts({ color, peek }: { color: string; peek?: boolean }) {
  const y = peek ? 0.4 : 0.66;
  return (
    <group>
      <RoundedBox args={[0.58, peek ? 0.14 : 0.22, 0.3]} position={[0, y, 0]} radius={0.08} smoothness={5} creaseAngle={Math.PI}>
        <Clay color={color} />
      </RoundedBox>
      {!peek &&
        [-0.14, 0.14].map((x) => (
          <RoundedBox key={x} args={[0.13, 0.09, 0.025]} position={[x, y + 0.01, 0.16]} radius={0.02}>
            <Clay color="#5a7ea4" />
          </RoundedBox>
        ))}
      {[-0.22, -0.11, 0, 0.11, 0.22].map((x) => (
        <mesh key={x} position={[x, y - 0.12, 0.13]} scale={[1, 0.7, 0.55]}>
          <sphereGeometry args={[0.045, 8, 6]} />
          <Clay color={HEM} />
        </mesh>
      ))}
    </group>
  );
}

function Joggers({ color }: { color: string }) {
  return (
    <group>
      {[-0.15, 0.15].map((x) => (
        <mesh key={x} position={[x, 0.28, 0]}>
          <capsuleGeometry args={[0.1, 0.42, 4, 8]} />
          <Clay color={color} />
        </mesh>
      ))}
    </group>
  );
}

function Skirt({ color }: { color: string }) {
  return (
    <mesh position={[0, 0.42, 0]}>
      <cylinderGeometry args={[0.32, 0.5, 0.34, 12]} />
      <Clay color={color} />
    </mesh>
  );
}

function Legs({ skin, short }: { skin: string; short?: boolean }) {
  return (
    <group>
      {[-0.14, 0.14].map((x) => (
        <mesh key={x} position={[x, short ? 0.28 : 0.4, 0]}>
          <capsuleGeometry args={[0.055, short ? 0.12 : 0.22, 4, 8]} />
          <Clay color={skin} />
        </mesh>
      ))}
    </group>
  );
}

function Feet({ skin }: { skin: string }) {
  return (
    <group>
      {[-0.15, 0.15].map((x) => (
        <RoundedBox key={x} args={[0.32, 0.3, 0.44]} position={[x, 0.16, 0.05]} radius={0.12} smoothness={5} creaseAngle={Math.PI}>
          <Clay color={skin} />
        </RoundedBox>
      ))}
    </group>
  );
}

function Arm({
  side,
  skin,
  sleeve,
  children,
}: {
  side: "left" | "right";
  skin: string;
  sleeve: string | null;
  children?: ReactNode;
}) {
  const dir = side === "right" ? -1 : 1;
  return (
    <group position={[dir * 0.24, 1.08, 0]} rotation={[-0.2, 0, dir * 1.02]}>
      <mesh position={[0, -0.34, 0]}>
        <capsuleGeometry args={[sleeve ? 0.08 : 0.05, 0.4, 6, 12]} />
        <Clay color={sleeve ?? skin} />
      </mesh>
      <group position={[0, -0.62, 0]}>
        <mesh scale={[1.05, 0.85, 1.15]}>
          <sphereGeometry args={[0.09, 16, 12]} />
          <Clay color={skin} />
        </mesh>
        <group position={[0, -0.1, 0.06]} rotation={[0.7, dir * 0.3, 0]}>
          {children}
        </group>
      </group>
    </group>
  );
}

function DangoStick({ color }: { color: string | null }) {
  const pink = color ?? "#f3b7c6";
  const white = color ?? "#f7f4ee";
  const green = color ?? "#d5e3b8";
  return (
    <group>
      <mesh position={[0, 0.16, 0]}>
        <cylinderGeometry args={[0.014, 0.014, 0.62, 6]} />
        <meshStandardMaterial color="#e6d3a8" roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.18, 0]}>
        <sphereGeometry args={[0.08, 14, 12]} />
        <Clay color={pink} />
      </mesh>
      <mesh position={[0, 0.32, 0]}>
        <sphereGeometry args={[0.08, 14, 12]} />
        <Clay color={white} />
      </mesh>
      <mesh position={[0, 0.46, 0]}>
        <sphereGeometry args={[0.075, 14, 12]} />
        <Clay color={green} />
      </mesh>
    </group>
  );
}

function SwirlCandy({ color }: { color: string | null }) {
  const map = useCandyTexture(color);
  const shell = color ?? "#fbfbfb";
  return (
    <mesh rotation={[0.2, 0.4, 0.5]}>
      <cylinderGeometry args={[0.16, 0.16, 0.045, 24]} />
      <meshStandardMaterial map={map ?? undefined} color={shell} roughness={0.42} />
    </mesh>
  );
}

function useCandyTexture(tint: string | null) {
  return useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 128;
    const g = canvas.getContext("2d");
    if (!g) return null;
    g.fillStyle = tint ?? "#fbfbfb";
    g.fillRect(0, 0, 128, 128);
    g.strokeStyle = tint ? "rgba(40,20,30,0.45)" : "#f0a3b8";
    g.lineWidth = 9;
    g.lineCap = "round";
    g.beginPath();
    for (let a = 0.3; a < Math.PI * 6.4; a += 0.16) {
      const r = a * 2.7;
      const x = 64 + Math.cos(a) * r;
      const y = 64 + Math.sin(a) * r;
      if (a === 0.3) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }, [tint]);
}

function Glasses({ color }: { color: string | null }) {
  const frame = color ?? "#2a2a2a";
  return (
    <group position={[0, 0.06, 0.1]}>
      {[-0.22, 0.22].map((x) => (
        <mesh key={x} position={[x, 0, 0]}>
          <torusGeometry args={[0.115, 0.014, 8, 20]} />
          <meshStandardMaterial color={frame} roughness={0.35} />
        </mesh>
      ))}
      <mesh>
        <boxGeometry args={[0.1, 0.016, 0.016]} />
        <meshStandardMaterial color={frame} />
      </mesh>
    </group>
  );
}

function Bow({ color }: { color: string | null }) {
  const dye = color ?? "#d4536a";
  return (
    <group position={[0.48, 0.28, 0.02]}>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.07, 0, 0]} rotation={[0, 0, side * 0.6]} scale={[0.7, 1, 0.45]}>
          <sphereGeometry args={[0.07, 8, 6]} />
          <Clay color={dye} />
        </mesh>
      ))}
      <mesh>
        <sphereGeometry args={[0.035, 8, 6]} />
        <Clay color={dye} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={`tail-${side}`} position={[side * 0.04, -0.08, 0]} rotation={[0, 0, side * -0.4]}>
          <boxGeometry args={[0.03, 0.1, 0.015]} />
          <Clay color={dye} />
        </mesh>
      ))}
    </group>
  );
}

function Backpack({ color }: { color: string | null }) {
  const dye = color ?? "#c5b8a4";
  return (
    <group position={[0, 0.82, -0.28]}>
      <RoundedBox args={[0.46, 0.5, 0.2]} radius={0.06} smoothness={3}>
        <Clay color={dye} />
      </RoundedBox>
      {[-0.16, 0.16].map((x) => (
        <mesh key={x} position={[x, 0.05, 0.12]}>
          <boxGeometry args={[0.04, 0.42, 0.02]} />
          <Clay color={dye} />
        </mesh>
      ))}
    </group>
  );
}

class WebglBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (this.state.failed) {
      return (
        <p className="grid h-full place-items-center px-6 text-center text-sm text-[#3d5644]">
          This browser could not start the 3D trainer.
        </p>
      );
    }
    return this.props.children;
  }
}
