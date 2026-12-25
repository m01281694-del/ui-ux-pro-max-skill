'use client'

import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer, PerformanceMonitor, useTexture } from '@react-three/drei'
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, type MutableRefObject } from 'react'
import * as THREE from 'three'
import { GROUPS, LAYER_Z, PHASE, PIECES, PIZZA_ELLIPSE, type GroupId, type PieceDef } from '@/data/anatomy'
import { SPRITES, type SpriteName } from '@/data/sprites'

/** Refs shared between the DOM section and the scene (read and written every frame, never re-rendered). */
export type BurstBridge = {
  /** 0 → 1 scroll progress of the pinned section */
  progressRef: MutableRefObject<number>
  /** label elements, positioned every frame over their anchor piece */
  labelsRef: MutableRefObject<Partial<Record<GroupId, HTMLElement | null>>>
  /** extra yaw from a mouse drag (radians) */
  dragRef: MutableRefObject<number>
  /** group under the pointer, written by the scene */
  hoveredRef: MutableRefObject<GroupId | null>
  /** called when the hovered group changes */
  onHover?: (g: GroupId | null) => void
}

const CAM_Z = 10
const FOV = 34
const TAN = Math.tan(THREE.MathUtils.degToRad(FOV / 2))
const CAM_TARGET = new THREE.Vector3(0, 0.15, 0)

/** a visible label's pill, in stage pixels, for the overlap pass */
type PillSlot = { g: GroupId; left: number; top: number; w: number; h: number; dy: number }
/** measured once per size change (ResizeObserver), never read during a frame */
type PillBox = { el: HTMLElement; w: number; h: number; offX: number; offY: number }
const PILL_GAP = 6
const PILL_MAX_SHIFT = 64

/**
 * Pushes overlapping pills apart vertically, half each way, a few passes (7 labels at most).
 * Only the pills move: the dots stay on their ingredient.
 */
function separatePills(slots: PillSlot[], n: number) {
  for (let pass = 0; pass < 4; pass++) {
    let moved = false
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const a = slots[i]!
        const b = slots[j]!
        if (a.left >= b.left + b.w + PILL_GAP || b.left >= a.left + a.w + PILL_GAP) continue
        const [up, down] = a.top + a.dy <= b.top + b.dy ? [a, b] : [b, a]
        const overlap = up.top + up.dy + up.h + PILL_GAP - (down.top + down.dy)
        if (overlap <= 0) continue
        up.dy -= overlap / 2
        down.dy += overlap / 2
        moved = true
      }
    }
    if (!moved) break
  }
  for (let i = 0; i < n; i++) {
    const s = slots[i]!
    s.dy = Math.max(-PILL_MAX_SHIFT, Math.min(PILL_MAX_SHIFT, s.dy))
  }
}

function shiftPill(box: PillBox, px: number) {
  box.el.style.translate = `0 ${px.toFixed(1)}px`
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x))
const range = (x: number, a: number, b: number) => clamp01((x - a) / (b - a))
const smooth = (x: number) => x * x * (3 - 2 * x)
const easeOutCubic = (x: number) => 1 - Math.pow(1 - x, 3)
const easeOutQuart = (x: number) => 1 - Math.pow(1 - x, 4)
const easeInCubic = (x: number) => x * x * x

/** deterministic pseudo-random */
function rng(seed: number) {
  let s = seed % 2147483647
  if (s <= 0) s += 2147483646
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}

type Piece = PieceDef & {
  i: number
  origin: THREE.Vector3
  target: THREE.Vector3
  scale: number
  aspect: number
  delay: number
  arc: number
  spin: number
  tilt: number
  seed: number
}

/* ---------------------------------- shaders --------------------------------- */

const spriteVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
// Depth of field: sample a blurrier mip level the further the piece is from the focus plane.
const spriteFragment = /* glsl */ `
  uniform sampler2D map;
  uniform float uBias;
  uniform float uOpacity;
  uniform float uLift;
  varying vec2 vUv;
  void main() {
    vec4 c = texture2D(map, vUv, uBias);
    if (c.a < 0.004) discard;
    // warm oven light grade + a touch of lift on hover
    c.rgb *= vec3(1.06, 1.0, 0.92) * (1.0 + uLift * 0.18);
    gl_FragColor = vec4(c.rgb, c.a * uOpacity);
    #include <colorspace_fragment>
  }
`

const particleVertex = /* glsl */ `
  uniform float uBurst;
  uniform float uGather;
  uniform float uTime;
  uniform float uPixelRatio;
  attribute vec3 aDir;
  attribute float aSeed;
  attribute float aSize;
  attribute float aKind;
  varying float vAlpha;
  varying float vKind;
  varying float vSeed;
  void main() {
    float e = 1.0 - pow(1.0 - uBurst, 3.0);
    vec3 p = position + aDir * e;
    // drift and gentle fall after the burst
    p.y -= (aKind < 0.5 ? 0.35 : 0.1) * e * e;
    p.x += sin(uTime * (0.4 + aSeed) + aSeed * 30.0) * 0.12 * e;
    p.y += cos(uTime * (0.3 + aSeed * 0.5) + aSeed * 12.0) * 0.08 * e;
    p = mix(p, position, uGather * uGather);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float life = smoothstep(0.0, 0.08, uBurst) * (1.0 - smoothstep(0.6, 1.0, uGather));
    vAlpha = life * (aKind > 1.5 ? (1.0 - smoothstep(0.35, 0.9, uBurst)) : 1.0);
    vKind = aKind;
    vSeed = aSeed;
    gl_PointSize = aSize * uPixelRatio * (10.0 / -mv.z);
  }
`
const particleFragment = /* glsl */ `
  varying float vAlpha;
  varying float vKind;
  varying float vSeed;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float a;
    vec3 col;
    if (vKind < 0.5) {
      // oregano flake: irregular dark-green chip
      float ang = vSeed * 6.2831;
      vec2 r = mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * c;
      float d = max(abs(r.x) * 1.6, abs(r.y) * (2.2 + vSeed * 1.4));
      a = 1.0 - smoothstep(0.32, 0.38, d);
      col = mix(vec3(0.20, 0.24, 0.09), vec3(0.36, 0.33, 0.14), vSeed);
    } else if (vKind < 1.5) {
      // flour / steam puff
      a = smoothstep(0.5, 0.0, length(c)) * 0.22;
      col = vec3(1.0, 0.96, 0.9);
    } else {
      // ember
      a = pow(smoothstep(0.5, 0.0, length(c)), 1.8);
      col = mix(vec3(1.0, 0.4, 0.08), vec3(1.0, 0.82, 0.45), vSeed);
    }
    a *= vAlpha;
    if (a < 0.004) discard;
    gl_FragColor = vec4(col, a);
  }
`

/* ---------------------------------- layout ---------------------------------- */

function buildPieces(aspect: number, compact: boolean): Piece[] {
  const r = rng(20260424)
  const portrait = aspect < 0.9
  // pizza ellipse in normalised screen space (cover-fit of the background frame)
  const cover = aspect > PIZZA_ELLIPSE.imageAspect ? aspect / PIZZA_ELLIPSE.imageAspect : 1
  const coverX = aspect > PIZZA_ELLIPSE.imageAspect ? 1 : PIZZA_ELLIPSE.imageAspect / aspect
  const ex = Math.min(0.92, PIZZA_ELLIPSE.rx * 2 * coverX)
  const ey = PIZZA_ELLIPSE.ry * 2 * cover
  const ecy = -PIZZA_ELLIPSE.cy * 2 * cover
  const halfH0 = CAM_Z * TAN
  const list = compact ? PIECES.filter((p, i) => p.layer !== 'far' || i % 2 === 0) : PIECES
  return list.map((def, i) => {
    const z = LAYER_Z[def.layer]
    const halfH = (CAM_Z - z) * TAN
    const halfW = halfH * aspect
    let u = def.u
    let v = def.v
    if (portrait) {
      if (def.pu !== undefined && def.pv !== undefined) {
        u = def.pu
        v = def.pv
      } else {
        // tall screens: tighten horizontally, spread vertically
        u = def.u * 0.82
        v = def.v * 1.08 + (def.layer === 'near' ? 0 : 0.04)
      }
    }
    const target = new THREE.Vector3(u * halfW, v * halfH, z)
    // start somewhere on the pizza surface (plane z = 0)
    const a = r() * Math.PI * 2
    const rr = Math.sqrt(r()) * 0.82
    const ox = Math.cos(a) * rr * ex * halfH0 * aspect
    const oy = (ecy + Math.sin(a) * rr * ey) * halfH0
    const origin = new THREE.Vector3(ox, oy, 0)
    const sizeScale = portrait ? 0.78 : 1
    const sprite = def.sprite === 'olive' ? null : SPRITES[def.sprite as SpriteName]
    return {
      ...def,
      i,
      origin,
      target,
      scale: def.size * 2 * halfH * sizeScale,
      aspect: sprite ? sprite.w / sprite.h : 1,
      delay: (def.layer === 'near' ? 0.12 : def.layer === 'far' ? 0.04 : 0) + r() * 0.16,
      arc: 0.6 + r() * 1.4,
      spin: (r() - 0.5) * 2.4,
      tilt: (r() - 0.5) * 0.7,
      seed: r(),
    }
  })
}

/* ---------------------------------- pieces ---------------------------------- */

const planeGeo = new THREE.PlaneGeometry(1, 1)

function oliveGeometry() {
  // whole pitted black olive: an ovoid with the pit hole at the top
  const pts: THREE.Vector2[] = []
  const N = 28
  for (let k = 0; k <= N; k++) {
    const t = k / N
    const y = -1.25 + t * 2.4
    const r = Math.sqrt(Math.max(0, 1 - Math.pow((y + 0.08) / 1.24, 2))) * 0.98
    pts.push(new THREE.Vector2(Math.max(0.001, r), y))
  }
  // rim and hole
  pts.push(new THREE.Vector2(0.3, 1.16), new THREE.Vector2(0.2, 1.08), new THREE.Vector2(0.16, 0.7), new THREE.Vector2(0.001, 0.55))
  const g = new THREE.LatheGeometry(pts, 48)
  g.computeVertexNormals()
  return g
}

function Scene({ progressRef, labelsRef, dragRef, hoveredRef, onHover, compact }: BurstBridge & { compact: boolean }) {
  const { camera, size, gl, pointer } = useThree()
  const aspect = size.width / size.height
  const pieces = useMemo(() => buildPieces(aspect, compact), [aspect, compact])

  const textures = useTexture(Object.fromEntries(Object.entries(SPRITES).map(([k, v]) => [k, v.src])) as Record<SpriteName, string>)
  useLayoutEffect(() => {
    const maxAniso = gl.capabilities.getMaxAnisotropy()
    for (const t of Object.values(textures)) {
      t.colorSpace = THREE.SRGBColorSpace
      t.anisotropy = Math.min(4, maxAniso)
      t.generateMipmaps = true
      t.minFilter = THREE.LinearMipmapLinearFilter
      t.needsUpdate = true
    }
  }, [textures, gl])

  const olive = useMemo(() => oliveGeometry(), [])
  const oliveMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#1b1214'),
        roughness: 0.3,
        metalness: 0,
        clearcoat: 1,
        clearcoatRoughness: 0.14,
        sheen: 0.35,
        sheenColor: new THREE.Color('#5a3a48'),
        envMapIntensity: 1.25,
        transparent: true,
      }),
    [],
  )

  const materials = useMemo(
    () =>
      pieces.map((p) =>
        p.sprite === 'olive'
          ? null
          : new THREE.ShaderMaterial({
              vertexShader: spriteVertex,
              fragmentShader: spriteFragment,
              uniforms: {
                map: { value: textures[p.sprite as SpriteName] },
                uBias: { value: 0 },
                uOpacity: { value: 0 },
                uLift: { value: 0 },
              },
              transparent: true,
              depthWrite: false,
            }),
      ),
    [pieces, textures],
  )

  const refs = useRef<(THREE.Object3D | null)[]>([])
  const oliveMats = useMemo(() => pieces.map((p) => (p.sprite === 'olive' ? oliveMat.clone() : null)), [pieces, oliveMat])

  // burst particles: oregano (0), flour (1), embers (2)
  const particles = useMemo(() => {
    const count = compact ? 260 : 560
    const r = rng(77)
    const pos = new Float32Array(count * 3)
    const dir = new Float32Array(count * 3)
    const seed = new Float32Array(count)
    const sz = new Float32Array(count)
    const kind = new Float32Array(count)
    const halfH0 = CAM_Z * TAN
    for (let k = 0; k < count; k++) {
      const a = r() * Math.PI * 2
      const rr = Math.sqrt(r()) * 0.8
      pos[k * 3] = Math.cos(a) * rr * halfH0 * aspect * 0.8
      pos[k * 3 + 1] = (-0.08 + Math.sin(a) * rr * 0.5) * halfH0
      pos[k * 3 + 2] = (r() - 0.5) * 0.6
      const kd = r()
      const kk = kd < 0.62 ? 0 : kd < 0.8 ? 1 : 2
      kind[k] = kk
      const up = 0.5 + r() * 0.5
      const spread = 1.4 + r() * 3.2
      const th = r() * Math.PI * 2
      dir[k * 3] = Math.cos(th) * spread * (aspect > 1 ? 1.4 : 0.8)
      dir[k * 3 + 1] = up * (2.4 + r() * 3.6)
      dir[k * 3 + 2] = (r() - 0.3) * 5.5
      seed[k] = r()
      sz[k] = kk === 0 ? 5 + r() * 7 : kk === 1 ? 30 + r() * 50 : 2 + r() * 4
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('aDir', new THREE.BufferAttribute(dir, 3))
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1))
    g.setAttribute('aSize', new THREE.BufferAttribute(sz, 1))
    g.setAttribute('aKind', new THREE.BufferAttribute(kind, 1))
    return g
  }, [compact, aspect])
  const particleUniforms = useMemo(
    () => ({ uBurst: { value: 0 }, uGather: { value: 0 }, uTime: { value: 0 }, uPixelRatio: { value: Math.min(gl.getPixelRatio(), 2) } }),
    [gl],
  )

  const points = useRef<THREE.Points>(null)
  const smoothP = useRef(0)
  const smoothPointer = useRef(new THREE.Vector2())
  const dragYaw = useRef(0)
  const time = useRef(0)
  const hoverLift = useRef<number[]>([])
  const pillBoxes = useRef<Partial<Record<GroupId, PillBox>>>({})
  const pillShift = useRef<Partial<Record<GroupId, number>>>({})
  const pillSlots = useRef<PillSlot[]>(GROUPS.map((g) => ({ g: g.id, left: 0, top: 0, w: 0, h: 0, dy: 0 })))

  // pill sizes and offsets from their dot, re-measured whenever a pill changes size (fonts, breakpoint)
  useEffect(() => {
    const byEl = new Map<Element, GroupId>()
    const measure = (g: GroupId, el: HTMLElement) => {
      const w = el.offsetWidth
      const left = el.offsetLeft
      // pills sit right of the dot (left ≥ 0) or left of it (left = −gap − w): keep the gap either way
      pillBoxes.current[g] = { el, w, h: el.offsetHeight, offX: left >= 0 ? left : -left - w, offY: el.offsetTop }
    }
    const ro = new ResizeObserver((entries) => {
      for (const en of entries) {
        const g = byEl.get(en.target)
        if (g) measure(g, en.target as HTMLElement)
      }
    })
    for (const g of GROUPS) {
      const pill = labelsRef.current[g.id]?.querySelector<HTMLElement>('.anatomy-pill')
      if (!pill) continue
      byEl.set(pill, g.id)
      measure(g.id, pill)
      ro.observe(pill)
    }
    return () => ro.disconnect()
  }, [labelsRef])
  const tmp = useMemo(
    () => ({
      v: new THREE.Vector3(),
      q: new THREE.Quaternion(),
      q2: new THREE.Quaternion(),
      e: new THREE.Euler(),
      z: new THREE.Vector3(0, 0, 1),
      y: new THREE.Vector3(0, 1, 0),
      proj: new THREE.Vector3(),
    }),
    [],
  )

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05)
    time.current += dt
    const t = time.current
    // ease the scroll value so trackpad steps never jump
    smoothP.current += (progressRef.current - smoothP.current) * Math.min(1, dt * 5)
    const p = smoothP.current
    smoothPointer.current.lerp(pointer, Math.min(1, dt * 3))
    dragYaw.current += (dragRef.current - dragYaw.current) * Math.min(1, dt * 6)

    const burst = range(p, PHASE.burst[0], PHASE.burst[1])
    const orbit = smooth(range(p, PHASE.orbit[0], PHASE.orbit[1]))
    const gather = range(p, PHASE.gather[0], PHASE.gather[1])

    // camera: dolly in during the burst, orbit around the constellation, back out when it gathers
    const dist = CAM_Z - 2.3 * smooth(range(p, 0.06, 0.5)) + 2.3 * smooth(gather)
    const yaw = (-0.2 + 0.4 * orbit) * (1 - smooth(gather)) + smoothPointer.current.x * 0.07 + dragYaw.current
    const pitch = 0.04 + smoothPointer.current.y * 0.045 - 0.05 * orbit * (1 - gather)
    camera.position.set(
      CAM_TARGET.x + Math.sin(yaw) * Math.cos(pitch) * dist,
      CAM_TARGET.y + Math.sin(pitch) * dist,
      CAM_TARGET.z + Math.cos(yaw) * Math.cos(pitch) * dist,
    )
    camera.lookAt(CAM_TARGET)
    const focus = dist - LAYER_Z.mid

    // hover: nearest piece to the pointer (screen space)
    let best = -1
    let bestD = 0.11
    const asp = size.width / size.height
    let nSlots = 0

    for (const pc of pieces) {
      const obj = refs.current[pc.i]
      if (!obj) continue
      const local = clamp01((burst - pc.delay) / (1 - pc.delay))
      const e = easeOutQuart(local)
      const g = easeInCubic(clamp01((gather - (0.3 - pc.delay) * 0.5) / 0.7))
      // position: ballistic pop from the pizza to its place, floating, then falls back
      const v = tmp.v.lerpVectors(pc.origin, pc.target, e)
      v.y += Math.sin(e * Math.PI) * pc.arc * (1 - e * 0.5)
      const float = e * (1 - g)
      v.x += Math.sin(t * 0.55 + pc.seed * 20) * 0.07 * float
      v.y += Math.cos(t * 0.7 + pc.seed * 11) * 0.1 * float
      v.z += Math.sin(t * 0.4 + pc.seed * 7) * 0.12 * float
      v.lerp(pc.origin, g)
      obj.position.copy(v)

      const appear = smooth(clamp01(local * 6))
      const lift = (hoverLift.current[pc.i] ??= 0)
      const s = pc.scale * (0.3 + 0.7 * easeOutCubic(local)) * (1 - 0.7 * g) * (1 + lift * 0.12)
      const spin = (pc.rot ?? 0) + pc.spin * (1 - e) + (p - 0.42) * pc.spin * 0.5 + Math.sin(t * 0.3 + pc.seed * 9) * 0.05 * float

      if (pc.sprite === 'olive') {
        obj.scale.setScalar(s / 2.4)
        obj.rotation.set(0.6 + t * 0.25 * (0.5 + pc.seed) + p * 4, pc.seed * 6 + p * 3, spin)
        const m = (obj as THREE.Mesh).material as THREE.MeshPhysicalMaterial
        m.opacity = appear * (1 - smooth(clamp01((g - 0.6) / 0.4)))
      } else {
        obj.scale.set(s * pc.aspect, s, 1)
        // billboard facing the camera, with in-plane spin and a slight tilt
        obj.quaternion.copy(camera.quaternion)
        tmp.q.setFromAxisAngle(tmp.z, spin)
        obj.quaternion.multiply(tmp.q)
        tmp.q2.setFromAxisAngle(tmp.y, pc.tilt * Math.sin(t * 0.5 + pc.seed * 5) * float)
        obj.quaternion.multiply(tmp.q2)
        const m = (obj as THREE.Mesh).material as THREE.ShaderMaterial | undefined
        if (m?.uniforms) {
          const d = Math.abs(camera.position.distanceTo(obj.position) - focus)
          m.uniforms.uBias!.value = Math.min(5.5, Math.max(0, (d - 1.1) * 0.95))
          m.uniforms.uOpacity!.value = appear * (1 - smooth(clamp01((g - 0.55) / 0.45))) * (pc.layer === 'near' ? 0.92 : 1)
          m.uniforms.uLift!.value = lift
        }
      }

      // project for hover + labels
      tmp.proj.copy(obj.position).project(camera)
      if (e > 0.6 && g < 0.2 && pc.layer !== 'near') {
        const dx = (tmp.proj.x - pointer.x) * asp
        const dy = tmp.proj.y - pointer.y
        const dd = Math.hypot(dx, dy)
        if (dd < bestD) {
          bestD = dd
          best = pc.i
        }
      }
      if (pc.anchor) {
        const el = labelsRef.current[pc.group]
        if (el) {
          const gi = GROUPS.findIndex((gr) => gr.id === pc.group)
          const show =
            smooth(range(p, PHASE.labels[0] + gi * 0.022, PHASE.labels[0] + gi * 0.022 + 0.05)) *
            (1 - smooth(range(p, PHASE.labels[1], PHASE.labels[1] + 0.04)))
          const x = (tmp.proj.x * 0.5 + 0.5) * size.width
          const y = (-tmp.proj.y * 0.5 + 0.5) * size.height
          el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`
          el.style.opacity = show.toFixed(3)
          const visible = String(show > 0.5)
          if (el.dataset.visible !== visible) el.dataset.visible = visible
          // pill on the roomier side of its dot (with hysteresis, so it never flickers)
          const side = el.dataset.side === 'left' ? (x < size.width * 0.42 ? 'right' : 'left') : x > size.width * 0.58 ? 'left' : 'right'
          if (el.dataset.side !== side) el.dataset.side = side
          const box = pillBoxes.current[pc.group]
          if (box && show > 0.02 && nSlots < pillSlots.current.length) {
            const slot = pillSlots.current[nSlots++]!
            slot.g = pc.group
            slot.w = box.w
            slot.h = box.h
            slot.left = side === 'left' ? x - box.offX - box.w : x + box.offX
            slot.top = y + box.offY
            slot.dy = 0
          }
        }
      }
    }

    // labels: overlapping pills move apart (eased, so a pair never snaps), the others settle back
    separatePills(pillSlots.current, nSlots)
    for (const gr of GROUPS) {
      let target = 0
      for (let k = 0; k < nSlots; k++) if (pillSlots.current[k]!.g === gr.id) target = pillSlots.current[k]!.dy
      const cur = pillShift.current[gr.id] ?? 0
      const next = Math.abs(target - cur) < 0.05 ? target : cur + (target - cur) * Math.min(1, dt * 7)
      if (next !== cur || pillShift.current[gr.id] === undefined) {
        pillShift.current[gr.id] = next
        const box = pillBoxes.current[gr.id]
        if (box) shiftPill(box, next)
      }
    }

    // hover state (smoothed lift per piece)
    const hoveredGroup = best >= 0 ? pieces[best]?.group ?? null : null
    if (hoveredRef.current !== hoveredGroup) {
      hoveredRef.current = hoveredGroup
      onHover?.(hoveredGroup)
    }
    for (const pc of pieces) {
      const targetLift = hoveredGroup && pc.group === hoveredGroup ? (pc.i === best ? 1 : 0.45) : 0
      hoverLift.current[pc.i] = (hoverLift.current[pc.i] ?? 0) + (targetLift - (hoverLift.current[pc.i] ?? 0)) * Math.min(1, dt * 8)
    }

    const pu = (points.current?.material as THREE.ShaderMaterial | undefined)?.uniforms
    if (pu) {
      pu.uBurst!.value = burst
      pu.uGather!.value = gather
      pu.uTime!.value = t
    }
  })

  return (
    <>
      <ambientLight intensity={0.35} />
      <directionalLight position={[-4, 6, 6]} intensity={2.2} color="#ffd9a8" />
      <pointLight position={[3, -2, -3]} intensity={30} color="#ff7a2a" distance={18} />
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={2.5} color="#ffe2b8" position={[-3, 4, 4]} scale={[6, 3, 1]} />
        <Lightformer form="rect" intensity={1.6} color="#ff8a3d" position={[4, -1, -2]} scale={[4, 4, 1]} />
        <Lightformer form="ring" intensity={1.2} color="#ffffff" position={[0, 5, -4]} scale={3} />
      </Environment>
      {pieces.map((pc) =>
        pc.sprite === 'olive' ? (
          <mesh
            key={pc.i}
            ref={(o) => {
              refs.current[pc.i] = o
            }}
            geometry={olive}
            material={oliveMats[pc.i] ?? oliveMat}
          />
        ) : (
          <mesh
            key={pc.i}
            ref={(o) => {
              refs.current[pc.i] = o
            }}
            geometry={planeGeo}
            material={materials[pc.i] ?? undefined}
            renderOrder={pc.layer === 'near' ? 3 : pc.layer === 'mid' ? 2 : 1}
          />
        ),
      )}
      <points ref={points} geometry={particles} frustumCulled={false} renderOrder={2}>
        <shaderMaterial vertexShader={particleVertex} fragmentShader={particleFragment} uniforms={particleUniforms} transparent depthWrite={false} />
      </points>
    </>
  )
}

export default function IngredientBurst({ bridge, active, compact }: { bridge: BurstBridge; active: boolean; compact: boolean }) {
  // sharpness follows the device: up to 1.75 (desktop) / 1.5 (phone) while frames hold, down to 1 when they drop
  const top = compact ? 1.5 : 1.75
  const [dpr, setDpr] = useState(compact ? 1.25 : 1.5)
  return (
    <Canvas
      className="!absolute inset-0"
      dpr={[1, dpr]}
      flat
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      camera={{ position: [0, 0, CAM_Z], fov: FOV, near: 0.1, far: 60 }}
      frameloop={active ? 'always' : 'never'}
      eventSource={typeof document !== 'undefined' ? document.body : undefined}
      eventPrefix="client"
      aria-hidden="true"
    >
      <PerformanceMonitor flipflops={3} onIncline={() => setDpr(top)} onDecline={() => setDpr(1)} onFallback={() => setDpr(1)} />
      <Suspense fallback={null}>
        <Scene {...bridge} compact={compact} />
      </Suspense>
    </Canvas>
  )
}
