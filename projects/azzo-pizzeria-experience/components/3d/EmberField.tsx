'use client'

import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'

/**
 * Embers rising from the oven + slow flour dust, drawn as soft additive points.
 * Everything moves in the vertex shader: one draw call, no per-frame CPU work.
 */
const vertex = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uHeight;
  uniform vec2 uPointer;
  attribute float aSeed;
  attribute float aSize;
  attribute float aSpeed;
  attribute float aKind;
  varying float vAlpha;
  varying float vKind;
  varying float vHeat;
  void main() {
    vec3 p = position;
    float life = fract(aSeed * 13.17 + uTime * aSpeed);
    // rise from the bottom, sway sideways
    p.y = mix(-uHeight * 0.62, uHeight * 0.62, life);
    p.x += sin(uTime * (0.35 + aSeed) + aSeed * 40.0) * (0.25 + aKind * 0.35) + uPointer.x * (0.3 + aSeed * 0.6);
    p.z += cos(uTime * 0.27 + aSeed * 17.0) * 0.4;
    p.y += uPointer.y * 0.25 * aSeed;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float flicker = 0.65 + 0.35 * sin(uTime * (6.0 + aSeed * 9.0) + aSeed * 90.0);
    float fade = smoothstep(0.0, 0.14, life) * (1.0 - smoothstep(0.62, 1.0, life));
    vAlpha = fade * mix(flicker, 0.55, aKind);
    vKind = aKind;
    vHeat = 1.0 - life;
    gl_PointSize = aSize * uPixelRatio * (8.0 / -mv.z) * mix(1.0, 0.55 + 0.45 * vHeat, 1.0 - aKind);
  }
`

const fragment = /* glsl */ `
  varying float vAlpha;
  varying float vKind;
  varying float vHeat;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    float core = smoothstep(0.5, 0.0, d);
    float glow = pow(core, mix(2.6, 1.3, vKind));
    vec3 ember = mix(vec3(1.0, 0.34, 0.06), vec3(1.0, 0.78, 0.42), vHeat * vHeat);
    vec3 flour = vec3(1.0, 0.95, 0.86);
    vec3 col = mix(ember, flour, vKind);
    float a = glow * vAlpha * mix(1.0, 0.16, vKind);
    if (a < 0.003) discard;
    gl_FragColor = vec4(col, a);
  }
`

function emberGeometry(count: number) {
  const g = new THREE.BufferGeometry()
  const pos = new Float32Array(count * 3)
  const seed = new Float32Array(count)
  const sz = new Float32Array(count)
  const speed = new Float32Array(count)
  const kind = new Float32Array(count)
  let s = 7
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  for (let i = 0; i < count; i++) {
    const flour = rnd() < 0.22
    pos[i * 3] = (rnd() - 0.5) * 16
    pos[i * 3 + 1] = 0
    pos[i * 3 + 2] = (rnd() - 0.5) * 6 - (flour ? 1.5 : 0)
    seed[i] = rnd()
    kind[i] = flour ? 1 : 0
    sz[i] = flour ? 10 + rnd() * 26 : 2.2 + Math.pow(rnd(), 3) * 9
    speed[i] = flour ? 0.012 + rnd() * 0.02 : 0.05 + rnd() * 0.09
  }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1))
  g.setAttribute('aSize', new THREE.BufferAttribute(sz, 1))
  g.setAttribute('aSpeed', new THREE.BufferAttribute(speed, 1))
  g.setAttribute('aKind', new THREE.BufferAttribute(kind, 1))
  return g
}

function Particles({ count, paused }: { count: number; paused: boolean }) {
  const mat = useRef<THREE.ShaderMaterial>(null)
  const { viewport, gl } = useThree()
  const pointer = useRef(new THREE.Vector2())

  const geometry = useMemo(() => emberGeometry(count), [count])

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(gl.getPixelRatio(), 2) },
      uHeight: { value: 8 },
      uPointer: { value: new THREE.Vector2() },
    }),
    [gl],
  )

  useFrame((state, dt) => {
    if (!mat.current || paused) return
    const u = mat.current.uniforms
    u.uTime!.value += Math.min(dt, 0.05)
    u.uHeight!.value = viewport.height
    pointer.current.lerp(state.pointer, 0.04)
    ;(u.uPointer!.value as THREE.Vector2).copy(pointer.current)
  })

  return (
    <points geometry={geometry} frustumCulled={false}>
      <shaderMaterial
        ref={mat}
        vertexShader={vertex}
        fragmentShader={fragment}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  )
}

export default function EmberField({ active, dense = true }: { active: boolean; dense?: boolean }) {
  return (
    <Canvas
      className="!absolute inset-0"
      dpr={[1, 1.75]}
      gl={{ antialias: false, alpha: true, powerPreference: 'high-performance' }}
      camera={{ position: [0, 0, 8], fov: 45 }}
      frameloop={active ? 'always' : 'never'}
      eventSource={typeof document !== 'undefined' ? document.body : undefined}
      eventPrefix="client"
      aria-hidden="true"
    >
      <Particles count={dense ? 1400 : 520} paused={!active} />
    </Canvas>
  )
}
