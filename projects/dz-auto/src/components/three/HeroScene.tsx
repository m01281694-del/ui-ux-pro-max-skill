"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, MeshReflectorMaterial } from "@react-three/drei";
import { useCallback, useEffect, useMemo, useRef, type MutableRefObject } from "react";
import * as THREE from "three";
import { CarModel, type CarHandles, type Quality } from "./CarModel";
import { CAR, createShadowTexture } from "./carGeometry";

export type ScenePhase = "intro" | "settled" | "static";
export type SceneLayout = "desktop" | "mobile";
export type RenderPreset = "hero-desktop" | "hero-mobile" | "profile" | "rear" | "front" | "detail" | "top";

export interface HeroSceneProps {
  quality: Quality;
  phase: ScenePhase;
  layout: SceneLayout;
  /** Démarre la cinématique quand la valeur passe à true. */
  playRef: MutableRefObject<boolean>;
  /** Progression du défilement dans le héros (0 → 1). */
  scrollRef: MutableRefObject<number>;
  active: boolean;
  onReady?: () => void;
  onIntroDone?: () => void;
  onContextLost?: () => void;
  /** Rendu figé pour générer les visuels (scripts/render-visuals.mjs). */
  preset?: RenderPreset;
  /** Rotation demandée au clavier / par bouton (radians), consommée par la scène. */
  nudgeRef?: MutableRefObject<number>;
}

const INTRO_DURATION = 4.4;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const easeOutQuart = (t: number) => 1 - Math.pow(1 - t, 4);
const seg = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));

/**
 * Recul de caméra nécessaire pour que la voiture tienne en largeur, quel que soit le format
 * de l'écran (le champ de vision vertical est fixe : un écran étroit réduit le champ horizontal).
 */
function fitView(fov: number, aspect: number, layout: SceneLayout) {
  const ref = layout === "mobile" ? 0.36 : 0.5; // tan(champ horizontal / 2) visé
  const half = Math.tan(THREE.MathUtils.degToRad(fov / 2));
  const needed = Math.max(1, ref / (half * aspect));
  // On recule un peu (l'éclairage studio reste proche), puis on élargit l'objectif.
  const dist = Math.min(needed, 1.4);
  const wider = Math.min(THREE.MathUtils.radToDeg(2 * Math.atan(half * (needed / dist))), 72);
  return { dist, fov: wider };
}

/** Poses de caméra finales (position, cible, décalage d'image x/y en fraction de l'écran). */
const POSES: Record<SceneLayout, { pos: THREE.Vector3; target: THREE.Vector3; shift: [number, number]; fov: number }> = {
  desktop: { pos: new THREE.Vector3(5.8, 1.42, 6.9), target: new THREE.Vector3(0.2, 0.5, 0), shift: [-0.17, 0.03], fov: 30 },
  mobile: { pos: new THREE.Vector3(5.6, 1.7, 7.4), target: new THREE.Vector3(0.1, 0.55, 0), shift: [0, -0.2], fov: 34 },
};

const PRESETS: Record<RenderPreset, { pos: [number, number, number]; target: [number, number, number]; shift: [number, number]; fov: number; rot?: number }> = {
  "hero-desktop": { pos: [5.8, 1.42, 6.9], target: [0.2, 0.5, 0], shift: [-0.17, 0.03], fov: 30 },
  "hero-mobile": { pos: [5.6, 1.7, 7.4], target: [0.1, 0.55, 0], shift: [0, -0.2], fov: 34 },
  profile: { pos: [0, 0.75, 8.2], target: [0, 0.62, 0], shift: [0, 0], fov: 30 },
  rear: { pos: [-5.2, 1.25, 3.4], target: [0, 0.6, 0], shift: [0, 0], fov: 30 },
  front: { pos: [5.9, 0.62, 0.9], target: [0, 0.62, 0], shift: [0, 0], fov: 26 },
  detail: { pos: [2.55, 0.5, 2.1], target: [1.25, 0.45, 0.7], shift: [0, 0], fov: 28 },
  top: { pos: [1.2, 7.5, 3.6], target: [0, 0.4, 0], shift: [0, 0], fov: 30 },
};

function Rig({
  phase,
  layout,
  playRef,
  scrollRef,
  onReady,
  onIntroDone,
  preset,
  nudgeRef,
  carRef,
  handles,
  spotRef,
}: Pick<HeroSceneProps, "phase" | "layout" | "playRef" | "scrollRef" | "onReady" | "onIntroDone" | "preset" | "nudgeRef"> & {
  carRef: MutableRefObject<THREE.Group | null>;
  handles: MutableRefObject<CarHandles | null>;
  spotRef: MutableRefObject<THREE.SpotLight | null>;
}) {
  const { camera, scene, size, gl, invalidate } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const state = useRef({
    frames: 0,
    ready: false,
    introStart: -1,
    introDone: phase !== "intro",
    pointer: new THREE.Vector2(),
    smoothPointer: new THREE.Vector2(),
    dragging: false,
    lastX: 0,
    userRot: 0,
    rotVel: 0,
    carX: phase === "intro" ? -1.1 : 0,
    lastCarX: phase === "intro" ? -1.1 : 0,
    nudge: 0,
    tmpPos: new THREE.Vector3(),
    tmpTarget: new THREE.Vector3(),
  });

  // Chemin caméra de la cinématique : gros plan sur l'optique → plan trois-quarts.
  const path = useMemo(() => {
    const end = POSES[layout].pos;
    return new THREE.CatmullRomCurve3([
      new THREE.Vector3(2.85, 0.48, 1.55),
      new THREE.Vector3(3.9, 0.7, 2.9),
      new THREE.Vector3(end.x * 1.05, end.y * 0.95, end.z * 0.92),
      end.clone(),
    ]);
  }, [layout]);

  // Interactions : parallaxe au curseur (ordinateur) et rotation au glisser.
  useEffect(() => {
    if (preset) return;
    const el = gl.domElement;
    const s = state.current;
    const fine = window.matchMedia("(pointer: fine)").matches;
    const onMove = (e: PointerEvent) => {
      if (fine) s.pointer.set((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
      if (s.dragging) {
        const dx = e.clientX - s.lastX;
        s.lastX = e.clientX;
        s.rotVel = dx * 0.0065;
        s.userRot += s.rotVel;
        invalidate();
      }
    };
    const onDown = (e: PointerEvent) => {
      if (e.pointerType === "touch") return; // sur mobile, le geste sert au défilement
      s.dragging = true;
      s.lastX = e.clientX;
      el.setPointerCapture(e.pointerId);
      el.style.cursor = "grabbing";
    };
    const onUp = (e: PointerEvent) => {
      s.dragging = false;
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
      el.style.cursor = "";
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
    };
  }, [gl, invalidate, preset]);

  useFrame((frameState, delta) => {
    const s = state.current;
    const dt = Math.min(delta, 1 / 20);
    const now = frameState.clock.elapsedTime;
    const car = carRef.current;
    const h = handles.current;
    const pose = POSES[layout];

    // ----- Rendu figé (génération des visuels)
    if (preset) {
      const p = PRESETS[preset];
      cam.position.set(...p.pos);
      if (preset.startsWith("hero-")) {
        const tgt = new THREE.Vector3(...p.target);
        const f = fitView(p.fov, size.width / size.height, preset === "hero-mobile" ? "mobile" : "desktop");
        cam.position.sub(tgt).multiplyScalar(f.dist).add(tgt);
        cam.fov = f.fov;
      } else cam.fov = p.fov;
      cam.updateProjectionMatrix();
      cam.setViewOffset(size.width, size.height, p.shift[0] * size.width, p.shift[1] * size.height, size.width, size.height);
      cam.lookAt(...p.target);
      scene.environmentIntensity = 1;
      if (car) car.rotation.y = p.rot ?? 0;
      if (spotRef.current) spotRef.current.intensity = 60;
      s.frames++;
      if (s.frames === 4) onReady?.();
      return;
    }

    let envI = 1;
    let headI = 1;
    let tailI = 1;
    let spotI = 60;
    let introT = 1;

    if (phase === "intro" && !s.introDone) {
      if (s.introStart < 0 && playRef.current) s.introStart = now;
      if (s.introStart < 0) {
        // En attente de la fin du rideau : scène dans le noir, voiture hors champ.
        envI = 0;
        headI = 0;
        tailI = 0;
        spotI = 0;
        introT = 0;
      } else {
        const t = now - s.introStart;
        introT = clamp01(t / INTRO_DURATION);
        headI = easeOutCubic(seg(t, 0.15, 0.55));
        tailI = easeOutCubic(seg(t, 0.35, 0.9));
        envI = easeOutCubic(seg(t, 0.9, 3.4));
        spotI = 60 * easeOutCubic(seg(t, 0.2, 1.6));
        s.carX = -1.1 * (1 - easeOutQuart(seg(t, 0, 3.2)));
        if (t >= INTRO_DURATION) {
          s.introDone = true;
          onIntroDone?.();
        }
      }
    }

    // Roue qui tourne quand la voiture avance
    const dx = s.carX - s.lastCarX;
    s.lastCarX = s.carX;
    if (h && dx !== 0) for (const w of h.wheels) w.rotation.z -= (dx / CAR.wheelRadius) * (w.userData.side ?? 1);

    // ----- Caméra
    const scroll = clamp01(scrollRef.current);
    const k = easeInOutCubic(introT);
    if (phase === "intro" && !s.introDone && introT < 1) {
      path.getPointAt(k, s.tmpPos);
      const startTarget = new THREE.Vector3(1.75, 0.5, 0.55);
      s.tmpTarget.copy(startTarget).lerp(pose.target, easeInOutCubic(seg(introT, 0.05, 0.9)));
    } else {
      s.tmpPos.copy(pose.pos);
      s.tmpTarget.copy(pose.target);
    }
    const fit = fitView(pose.fov, size.width / size.height, layout);
    if (fit.dist !== 1) s.tmpPos.sub(s.tmpTarget).multiplyScalar(fit.dist).add(s.tmpTarget);

    // Parallaxe curseur (amortie)
    if (phase !== "static") s.smoothPointer.lerp(s.pointer, 1 - Math.pow(0.0025, dt));
    const par = s.smoothPointer;
    s.tmpPos.x += -par.x * 0.32;
    s.tmpPos.z += par.x * 0.28;
    s.tmpPos.y += par.y * 0.16;

    // Réaction au défilement : la caméra plonge et se rapproche
    s.tmpPos.multiplyScalar(1 - 0.22 * scroll);
    s.tmpPos.y += 0.9 * scroll;
    cam.position.copy(s.tmpPos);
    cam.fov = fit.fov;
    cam.updateProjectionMatrix();
    cam.setViewOffset(size.width, size.height, pose.shift[0] * size.width, pose.shift[1] * size.height * (1 - scroll), size.width, size.height);
    cam.lookAt(s.tmpTarget);

    // ----- Voiture : balancement lent + rotation à la souris (inertie)
    if (nudgeRef && nudgeRef.current !== 0) {
      s.nudge += nudgeRef.current;
      nudgeRef.current = 0;
    }
    if (Math.abs(s.nudge) > 0.0005) {
      const step = s.nudge * (1 - Math.pow(0.002, dt));
      s.nudge -= step;
      s.userRot += step;
      invalidate();
    }
    if (car) {
      if (!s.dragging) {
        s.rotVel *= Math.pow(0.04, dt);
        s.userRot += s.rotVel * (phase === "static" ? 0 : 1);
      }
      const sway = phase === "static" || !s.introDone ? 0 : Math.sin(now * 0.22) * 0.11;
      car.rotation.y = s.userRot + sway + scroll * 0.75;
      car.position.x = s.carX;
    }

    // ----- Lumières
    scene.environmentIntensity = envI * (1 - 0.45 * scroll);
    if (h) {
      h.headMaterial.color.setRGB(2.4 * headI, 2.4 * headI, 2.35 * headI);
      h.tailMaterial.color.setRGB(2.2 * tailI * 1.0, 2.2 * tailI * 0.416, 0);
    }
    if (spotRef.current) {
      spotRef.current.intensity = spotI;
      if (phase === "intro" && !s.introDone && s.introStart >= 0) {
        const t = now - s.introStart;
        spotRef.current.position.x = THREE.MathUtils.lerp(4.5, 0.6, easeInOutCubic(seg(t, 0, 3.6)));
      } else spotRef.current.position.x = 0.6;
    }

    s.frames++;
    if (!s.ready && s.frames >= 3) {
      s.ready = true;
      onReady?.();
    }
  });

  return null;
}

function Studio({ quality, spotRef }: { quality: Quality; spotRef: MutableRefObject<THREE.SpotLight | null> }) {
  const shadow = useMemo(() => createShadowTexture(), []);
  const target = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(0, 0, 0);
    return o;
  }, []);
  useEffect(() => () => shadow.dispose(), [shadow]);
  return (
    <>
      <color attach="background" args={["#08090B"]} />
      <fog attach="fog" args={["#08090B", 9, 24]} />
      <Environment resolution={quality === "high" ? 256 : 128} frames={1} environmentIntensity={0}>
        {/* Boîte à lumière zénithale : bande de reflet sur le pavillon et le capot */}
        <Lightformer form="rect" intensity={2.4} position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[12, 2.2, 1]} />
        <Lightformer form="rect" intensity={1.1} position={[0, 6, -2.2]} rotation-x={Math.PI / 2} scale={[12, 0.6, 1]} />
        {/* Bandes latérales : arêtes de caisse */}
        <Lightformer form="rect" intensity={2.2} position={[-6, 1.4, 0]} rotation-y={Math.PI / 2} scale={[14, 0.55, 1]} />
        <Lightformer form="rect" intensity={1.6} position={[6, 1.0, 0]} rotation-y={-Math.PI / 2} scale={[14, 0.45, 1]} />
        <Lightformer form="rect" intensity={1.6} position={[0, 1.6, 7]} rotation-y={Math.PI} scale={[10, 0.35, 1]} />
        {/* Lumière clé avant-gauche : lisibilité du flanc */}
        <Lightformer form="rect" intensity={1.3} position={[5, 2.4, 6]} scale={[5, 3, 1]} onUpdate={(self) => self.lookAt(0, 0.6, 0)} />
        {/* Signature orange discrète dans les reflets */}
        <Lightformer form="ring" color="#FF6A00" intensity={0.65} position={[-5, 1.2, -7]} scale={2.2} onUpdate={(self) => self.lookAt(0, 0, 0)} />
        <Lightformer form="rect" color="#FF8A24" intensity={0.7} position={[-7, 0.5, 3]} rotation-y={Math.PI / 2.4} scale={[3, 0.2, 1]} />
      </Environment>

      <spotLight
        ref={spotRef}
        position={[0.6, 6.2, 1.2]}
        angle={0.55}
        penumbra={0.85}
        intensity={0}
        distance={14}
        decay={1.6}
        color="#fff4ea"
        target={target}
      />
      <primitive object={target} />
      <pointLight position={[-4.5, 0.9, -2.5]} intensity={6} distance={9} color="#FF6A00" />

      {/* Ombre de contact douce */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.004, 0]} scale={[CAR.length * 1.18, 2.55, 1]} renderOrder={1}>
        <planeGeometry />
        <meshBasicMaterial map={shadow} transparent depthWrite={false} opacity={0.95} />
      </mesh>

      <mesh rotation-x={-Math.PI / 2} position={[0, 0, 0]}>
        <planeGeometry args={[60, 60]} />
        {quality === "high" ? (
          <MeshReflectorMaterial
            blur={[320, 90]}
            resolution={512}
            mixBlur={1}
            mixStrength={22}
            roughness={0.92}
            depthScale={1.1}
            minDepthThreshold={0.35}
            maxDepthThreshold={1.35}
            color="#0d0e11"
            metalness={0.55}
            mirror={0.6}
          />
        ) : (
          <meshStandardMaterial color="#0d0e11" roughness={0.55} metalness={0.45} />
        )}
      </mesh>
    </>
  );
}

export default function HeroScene(props: HeroSceneProps) {
  const { quality, phase, layout, active, preset, onContextLost } = props;
  const carRef = useRef<THREE.Group | null>(null);
  const handles = useRef<CarHandles | null>(null);
  const spotRef = useRef<THREE.SpotLight | null>(null);
  const onHandles = useCallback((h: CarHandles) => {
    handles.current = h;
  }, []);
  const hi = quality === "high";
  const frameloop = preset ? "always" : !active ? "never" : phase === "static" ? "demand" : "always";

  return (
    <Canvas
      frameloop={frameloop}
      dpr={preset ? [2, 2] : hi ? [1, 1.75] : [1, 1.3]}
      camera={{ position: POSES[layout].pos.toArray(), fov: POSES[layout].fov, near: 0.1, far: 60 }}
      gl={{ antialias: true, powerPreference: hi ? "high-performance" : "default", stencil: false, preserveDrawingBuffer: Boolean(preset) }}
      onCreated={({ gl }) => {
        gl.toneMappingExposure = 1.05;
        gl.domElement.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
          onContextLost?.();
        });
      }}
      aria-hidden="true"
      tabIndex={-1}
    >
      <Studio quality={quality} spotRef={spotRef} />
      <CarModel ref={carRef} quality={quality} onHandles={onHandles} />
      <Rig {...props} carRef={carRef} handles={handles} spotRef={spotRef} />
    </Canvas>
  );
}
