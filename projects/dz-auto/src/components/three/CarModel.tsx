"use client";

import { forwardRef, useEffect, useMemo } from "react";
import * as THREE from "three";
import {
  CAR,
  createBodyGeometry,
  createCabinGeometry,
  createLightBarGeometry,
  createRimGeometry,
  createSideLineGeometry,
  createTireGeometry,
  wheelCentersX,
} from "./carGeometry";

export type Quality = "high" | "low";

export interface CarHandles {
  wheels: THREE.Group[];
  tailMaterial: THREE.MeshBasicMaterial;
  headMaterial: THREE.MeshBasicMaterial;
}

/** Véhicule conceptuel générique — aucune marque, aucun véhicule réel du stock. */
export const CarModel = forwardRef<THREE.Group, { quality: Quality; onHandles?: (h: CarHandles) => void }>(function CarModel(
  { quality, onHandles },
  ref,
) {
  const hi = quality === "high";
  const geo = useMemo(
    () => ({
      body: createBodyGeometry(hi ? 200 : 130, hi ? 64 : 40),
      cabin: createCabinGeometry(hi ? 130 : 80, hi ? 44 : 28),
      tire: createTireGeometry(hi ? 56 : 32),
      rim: createRimGeometry(hi ? 48 : 28),
      tail: createLightBarGeometry(false),
      head: createLightBarGeometry(true),
      sideL: createSideLineGeometry(1),
      sideR: createSideLineGeometry(-1),
      disc: new THREE.CylinderGeometry(CAR.wheelRadius * 0.55, CAR.wheelRadius * 0.55, 0.03, 32).rotateX(Math.PI / 2),
      caliper: new THREE.BoxGeometry(0.085, 0.15, 0.06),
    }),
    [hi],
  );

  const mat = useMemo(
    () => ({
      paint: new THREE.MeshPhysicalMaterial({
        color: new THREE.Color("#30343b"),
        metalness: 0.68,
        roughness: 0.32,
        clearcoat: 1,
        clearcoatRoughness: 0.035,
        envMapIntensity: 1.25,
      }),
      glass: new THREE.MeshPhysicalMaterial({
        color: new THREE.Color("#07080a"),
        metalness: 0.25,
        roughness: 0.04,
        clearcoat: 1,
        clearcoatRoughness: 0.02,
        envMapIntensity: 1.6,
      }),
      tire: new THREE.MeshStandardMaterial({ color: "#151517", roughness: 0.78, metalness: 0, envMapIntensity: 0.6 }),
      rim: new THREE.MeshStandardMaterial({ color: "#9ea2aa", roughness: 0.18, metalness: 1, envMapIntensity: 1.8 }),
      disc: new THREE.MeshStandardMaterial({ color: "#4a4b4f", roughness: 0.45, metalness: 0.9 }),
      caliper: new THREE.MeshStandardMaterial({ color: "#FF6A00", roughness: 0.35, metalness: 0.2, emissive: "#3a1400" }),
      tail: new THREE.MeshBasicMaterial({ color: new THREE.Color("#FF6A00").multiplyScalar(2.2), toneMapped: false }),
      head: new THREE.MeshBasicMaterial({ color: new THREE.Color("#F5F5F3").multiplyScalar(2.4), toneMapped: false }),
      line: new THREE.MeshBasicMaterial({ color: new THREE.Color("#FF8A24").multiplyScalar(1.4), toneMapped: false }),
    }),
    [],
  );

  useEffect(
    () => () => {
      Object.values(geo).forEach((g) => g.dispose());
      Object.values(mat).forEach((m) => m.dispose());
    },
    [geo, mat],
  );

  const wheels = useMemo(() => [] as THREE.Group[], []);

  useEffect(() => {
    onHandles?.({ wheels, tailMaterial: mat.tail, headMaterial: mat.head });
  }, [onHandles, wheels, mat]);

  const wheelSlots: [number, number][] = [];
  for (const x of wheelCentersX) for (const side of [1, -1]) wheelSlots.push([x, side]);

  return (
    <group ref={ref} name="dz-concept">
      <mesh geometry={geo.body} material={mat.paint} castShadow={false} />
      <mesh geometry={geo.cabin} material={mat.glass} />
      <mesh geometry={geo.tail} material={mat.tail} />
      <mesh geometry={geo.head} material={mat.head} />
      <mesh geometry={geo.sideL} material={mat.line} />
      <mesh geometry={geo.sideR} material={mat.line} />
      {wheelSlots.map(([x, side], i) => (
        <group key={i} position={[x, CAR.wheelRadius, side * CAR.track]} rotation={[0, side === 1 ? 0 : Math.PI, 0]}>
          {/* Étrier fixe (ne tourne pas avec la roue) */}
          <mesh geometry={geo.caliper} material={mat.caliper} position={[x > 0 ? -0.16 : 0.16, 0.1, -0.03]} />
          <group
            ref={(g) => {
              if (g && !wheels.includes(g)) {
                g.userData.side = side;
                wheels.push(g);
              }
            }}
          >
            <mesh geometry={geo.tire} material={mat.tire} rotation={[Math.PI / 2, 0, 0]} />
            <mesh geometry={geo.rim} material={mat.rim} position={[0, 0, CAR.wheelWidth * 0.36]} />
            <mesh geometry={geo.disc} material={mat.disc} position={[0, 0, -0.02]} />
          </group>
        </group>
      ))}
    </group>
  );
});
