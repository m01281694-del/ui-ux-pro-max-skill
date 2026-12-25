'use client'

import { Environment, Lightformer, MeshReflectorMaterial, useGLTF } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, type RefObject } from 'react'
import * as THREE from 'three'
import { eclate, ecartRoue, jantes, lumieres, plans, reperes, teintes, type Choix } from './reglages'

const MODELE = '/models/voiture.glb'

/** État partagé avec l'interface, lu à chaque image sans repasser par React. */
export type Pilote = {
  /** Avancée du récit, de 0 à 3. */
  p: number
  /** Rotation ajoutée à la main, en degrés. */
  az: number
  el: number
  zoom: number
  relance?: () => void
}

const { clamp, lerp, smoothstep, degToRad, damp } = THREE.MathUtils
/** Palier sur chaque étape, passage entre les deux. */
const palier = (t: number) => smoothstep(t, 0.18, 0.82)
export const ouverture = (p: number) => smoothstep(p, 0.3, 0.9) * (1 - smoothstep(p, 1.2, 1.8))

function Voiture({ pilote, choix, etiquettes, pret }: { pilote: RefObject<Pilote>; choix: Choix; etiquettes: RefObject<HTMLElement | null>; pret: () => void }) {
  const { scene } = useGLTF(MODELE, false, true)
  const { camera, size, invalidate, gl, scene: monde } = useThree()
  const vu = useRef({ p: -1, az: 0, el: 0, zoom: 1 })
  const cible = useMemo(() => new THREE.Vector3(), [])

  const { pieces, peinture, jante, points } = useMemo(() => {
    const mats = new Map<string, THREE.MeshPhysicalMaterial>()
    scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return
      const m = o.material as THREE.MeshPhysicalMaterial
      mats.set(m.name, m)
      if (m.name === 'Glass') {
        o.material = new THREE.MeshPhysicalMaterial({ name: 'Vitre', color: '#050607', metalness: 0, roughness: 0.03, transparent: true, opacity: 0.62, clearcoat: 1, envMapIntensity: 1.5, depthWrite: false })
      }
    })
    for (const [nom, couleur, force] of [['Headlight', '#fff4e2', 1], ['Brakelight', '#ff1420', 1.4], ['Signallight', '#ff5a1c', 0.6]] as const) {
      const m = mats.get(nom)
      if (m) { m.emissive.set(couleur); m.emissiveIntensity = force; m.toneMapped = false }
    }
    const pieces = Object.entries(eclate).flatMap(([nom, v]) => {
      const o = scene.getObjectByName(nom)
      return o ? [{ o, base: o.userData.base ??= o.position.clone(), v: new THREE.Vector3(...v) }] : []
    })
    // Jante et pneu s'écartent davantage que le frein.
    for (const roue of ['WheelFrontL', 'WheelFrontR', 'WheelRearL', 'WheelRearR']) {
      const g = scene.getObjectByName(roue)
      g?.children.filter((c) => !c.name.includes('Brake')).forEach((o) =>
        pieces.push({ o, base: o.userData.base ??= o.position.clone(), v: new THREE.Vector3(roue.endsWith('L') ? ecartRoue : -ecartRoue, 0, 0) }))
    }
    scene.updateMatrixWorld(true)
    const points = reperes.map((r) => {
      const o = scene.getObjectByName(r.objet)
      const v = new THREE.Vector3()
      if (o) {
        const boite = new THREE.Box3().setFromObject(o)
        boite.getCenter(v)
        // Les deux phares forment un seul objet : on vise celui qui est face à la caméra.
        if (r.piece === 'electricite') v.x = lerp(boite.min.x, boite.max.x, 0.82)
        o.worldToLocal(v)
      }
      return { o, v }
    })
    return { pieces, peinture: mats.get('Paint 1 Carmine'), jante: mats.get('Rim1'), points }
  }, [scene])

  // Teinte et jantes : fondu plutôt que changement sec.
  const voulu = useMemo(() => {
    const t = teintes.find((x) => x.id === choix.teinte)!
    const j = jantes.find((x) => x.id === choix.jantes)!
    return { c: new THREE.Color(t.hex), metal: t.metal, rug: t.rugosite, j: new THREE.Color(j.hex), jr: j.rugosite }
  }, [choix.teinte, choix.jantes])
  const premiere = useRef(true)
  const reste = useRef(3)

  useEffect(() => {
    const P = pilote.current
    P.relance = invalidate
    invalidate()
    return () => { P.relance = undefined }
  }, [pilote, invalidate, voulu, choix.lumiere])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    const P = pilote.current
    const v = vu.current
    if (v.p < 0) Object.assign(v, { p: P.p, az: P.az, el: P.el, zoom: P.zoom })
    v.p = damp(v.p, P.p, 7, dt)
    v.az = damp(v.az, P.az, 9, dt)
    v.el = damp(v.el, P.el, 9, dt)
    v.zoom = damp(v.zoom, P.zoom, 6, dt)

    // Pièces
    const e = ouverture(v.p)
    for (const { o, base, v: d } of pieces) o.position.copy(base).addScaledVector(d, e)

    // Caméra
    const i = clamp(Math.floor(v.p), 0, plans.length - 2)
    const t = palier(clamp(v.p - i, 0, 1))
    const a = plans[i], b = plans[i + 1]
    const m = (k: 'az' | 'el' | 'd' | 'y' | 'recul') => lerp(a[k], b[k], t)
    const etroit = size.width / size.height < 0.9
    const main = smoothstep(v.p, 2.5, 2.95)
    const az = degToRad(m('az') + v.az * main)
    const el = degToRad(clamp(m('el') + v.el * main, 2, 38))
    const ratio = size.width / size.height
    const d = m('d') * lerp(1, v.zoom, main) * (etroit ? m('recul') * clamp(1.08 / ratio, 1, 2.6) : clamp(1.62 / ratio, 1, 1.6))
    cible.set(0, m('y') + e * 0.1, 0)
    camera.position.set(Math.sin(az) * Math.cos(el) * d, cible.y + Math.sin(el) * d, Math.cos(az) * Math.cos(el) * d)
    const cam = camera as THREE.PerspectiveCamera
    const [ax, ay] = etroit ? a.etroit : a.large
    const [bx, by] = etroit ? b.etroit : b.large
    const dx = lerp(ax, bx, t), dy = lerp(ay, by, t)
    if (etroit) cam.setViewOffset(size.width, size.height, 0, dy * size.height, size.width, size.height)
    else {
      // Décalage par déplacement : un cadrage décentré fausserait le reflet du sol.
      cam.clearViewOffset()
      const pas = 2 * d * Math.tan(degToRad(cam.fov / 2)) * ratio * dx
      const lx = -Math.cos(az) * pas, lz = Math.sin(az) * pas
      camera.position.x += lx; camera.position.z += lz
      cible.x += lx; cible.z += lz
    }
    camera.lookAt(cible)
    if (monde.fog instanceof THREE.Fog) {
      monde.fog.near = d + 2.6
      monde.fog.far = d + 17
    }

    // Les néons situés derrière la caméra ne se reflètent pas dans le sol.
    monde.children.forEach((o) => { if (o.userData.neon !== undefined) o.visible = Math.cos(degToRad(o.userData.neon) - az) > -0.1 })

    // Peinture
    let teinteEnCours = false
    if (peinture && jante) {
      const k = premiere.current ? 1 : 1 - Math.exp(-6 * dt)
      peinture.color.lerp(voulu.c, k)
      peinture.metalness = lerp(peinture.metalness, voulu.metal, k)
      peinture.roughness = lerp(peinture.roughness, voulu.rug, k)
      peinture.clearcoat = 1
      peinture.clearcoatRoughness = 0.04
      jante.color.lerp(voulu.j, k)
      jante.metalness = 0.95
      jante.roughness = lerp(jante.roughness, voulu.jr, k)
      const c = peinture.color, w = voulu.c
      teinteEnCours = Math.abs(c.r - w.r) + Math.abs(c.g - w.g) + Math.abs(c.b - w.b) + Math.abs(jante.color.r - voulu.j.r) > 0.004
    }

    // Repères de l'éclaté, posés sur les pièces
    const liste = etiquettes.current?.children
    if (liste) {
      etiquettes.current!.style.opacity = String(smoothstep(e, 0.75, 1))
      etiquettes.current!.style.visibility = e > 0.75 ? 'visible' : 'hidden'
      if (e > 0.7) {
        scene.updateWorldMatrix(true, true)
        camera.updateMatrixWorld()
        points.forEach(({ o, v: d }, n) => {
          const el = liste[n] as HTMLElement | undefined
          if (!o || !el) return
          cible.copy(d)
          o.localToWorld(cible).project(camera)
          el.style.transform = `translate3d(${((cible.x + 1) / 2) * size.width}px,${((1 - cible.y) / 2) * size.height}px,0)`
        })
      }
    }

    if (premiere.current) {
      premiere.current = false
      requestAnimationFrame(pret)
    }
    // Dessin à la demande : plus rien ne tourne une fois la scène posée.
    const bouge = teinteEnCours || Math.abs(v.p - P.p) > 0.0006 || Math.abs(v.az - P.az) > 0.03 || Math.abs(v.el - P.el) > 0.03 || Math.abs(v.zoom - P.zoom) > 0.001
    // Le reflet a une image de retard : on en dessine quelques-unes de plus à l'arrêt.
    if (bouge) reste.current = 3
    if (bouge || reste.current-- > 0) invalidate()
  })

  useEffect(() => () => { gl.setRenderTarget(null) }, [gl])
  return <primitive object={scene} />
}

/** Ombre portée au sol, dessinée une fois. */
function Ombre() {
  const carte = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = 256; c.height = 512
    const x = c.getContext('2d')!
    x.filter = 'blur(26px)'
    x.fillStyle = '#000'
    x.beginPath(); x.roundRect(62, 70, 132, 372, 46); x.fill()
    x.filter = 'blur(9px)'
    x.beginPath(); x.roundRect(76, 92, 104, 328, 30); x.fill()
    return new THREE.CanvasTexture(c)
  }, [])
  return (
    <mesh rotation-x={-Math.PI / 2} position-y={0.004}>
      <planeGeometry args={[4.1, 6.4]} />
      <meshBasicMaterial map={carte} transparent opacity={0.95} depthWrite={false} toneMapped={false} />
    </mesh>
  )
}

function Decor({ choix, riche }: { choix: Choix; riche: boolean }) {
  const l = lumieres.find((x) => x.id === choix.lumiere)!
  const halo = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = 128; c.height = 4
    const x = c.getContext('2d')!
    const g = x.createLinearGradient(0, 0, 128, 0)
    for (const [t, o] of [[0, 0], [0.25, 0.06], [0.42, 0.3], [0.5, 0.7], [0.58, 0.3], [0.75, 0.06], [1, 0]]) g.addColorStop(t, `rgba(255,255,255,${o})`)
    x.fillStyle = g; x.fillRect(0, 0, 128, 4)
    return new THREE.CanvasTexture(c)
  }, [])
  return (
    <>
      <color attach="background" args={[l.fond]} />
      <fog attach="fog" args={[l.fond, 9, 24]} />
      <Environment key={l.id} resolution={riche ? 512 : 256} frames={1} environmentIntensity={1}>
        <color attach="background" args={['#050506']} />
        {/* Rampes de studio */}
        <Lightformer form="rect" intensity={7 * l.cle} position={[0, 5.5, 0]} rotation-x={Math.PI / 2} scale={[2.2, 11, 1]} />
        <Lightformer form="rect" intensity={2.6 * l.cle} position={[4.6, 4, 0]} rotation={[0, -Math.PI / 2, 0]} scale={[12, 0.6, 1]} />
        <Lightformer form="rect" intensity={2.6 * l.cle} position={[-4.6, 4, 0]} rotation={[0, Math.PI / 2, 0]} scale={[12, 0.6, 1]} />
        <Lightformer form="rect" intensity={5 * l.cle} position={[6, 1.4, 4]} rotation={[0, -Math.PI / 1.7, 0]} scale={[3.5, 2.2, 1]} />
        <Lightformer form="rect" intensity={3 * l.cle} position={[-3, 1.8, 8]} rotation={[0, Math.PI, 0]} scale={[6, 1.2, 1]} />
        <Lightformer form="rect" intensity={3.4 * l.cle} position={[2, 2, -8]} scale={[7, 1.4, 1]} />
        {/* Bandes rouges de l'identité */}
        <Lightformer form="rect" color="#ff1a26" intensity={5 * l.rouge} position={[-7, 1.6, -3]} rotation={[0, Math.PI / 2.4, 0.24]} scale={[0.9, 6, 1]} />
        <Lightformer form="rect" color="#ff1a26" intensity={4 * l.rouge} position={[7, 1.6, -4]} rotation={[0, -Math.PI / 2.4, 0.24]} scale={[0.7, 6, 1]} />
      </Environment>
      {/* Sol */}
      <mesh rotation-x={-Math.PI / 2}>
        <circleGeometry args={[26, 64]} />
        {riche ? (
          <MeshReflectorMaterial resolution={768} blur={[180, 50]} mixBlur={0.7} mixStrength={22} mirror={0.7} depthScale={0.7} minDepthThreshold={0.3} maxDepthThreshold={1.25} color="#0d0d10" metalness={0.55} roughness={0.85} envMapIntensity={0.25} />
        ) : (
          <meshStandardMaterial color="#0f0f12" metalness={0.5} roughness={0.55} envMapIntensity={0.35} />
        )}
      </mesh>
      <Ombre />
      {/* Néons inclinés au fond, écho de la bande rouge */}
      {[0, 90, 180, 270].map((a) => (
        <group key={a} rotation-y={degToRad(a + 214)} userData-neon={a + 214}>
          {([[-2.6, 0.3, '#ff1f2b', 0.95], [-1.8, 0.07, '#ffffff', 0.45 * l.cle + 0.1], [4.2, 0.07, '#ff1f2b', 0.9]] as const).map(([x, w, c, o]) => (
            <group key={x} position={[x + 3.1, 16.2, -10.5]} rotation-z={-0.24}>
              <mesh>
                <planeGeometry args={[w, 34]} />
                <meshBasicMaterial color={c} toneMapped={false} fog={false} transparent opacity={o} />
              </mesh>
              <mesh position-z={-0.05}>
                <planeGeometry args={[w * 6 + 2.4, 34]} />
                <meshBasicMaterial map={halo} color={c} toneMapped={false} fog={false} transparent opacity={0.34 * o} blending={THREE.AdditiveBlending} depthWrite={false} />
              </mesh>
            </group>
          ))}
        </group>
      ))}
    </>
  )
}

export default function Scene(props: { pilote: RefObject<Pilote>; choix: Choix; etiquettes: RefObject<HTMLElement | null>; pret: () => void; perdu: () => void; riche: boolean }) {
  return (
    <Canvas
      frameloop="demand"
      dpr={[1, props.riche ? 1.75 : 1.5]}
      camera={{ fov: 32, near: 0.1, far: 60, position: [3.6, 1.1, 5.4] }}
      gl={{ antialias: true, powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
      onCreated={({ gl }) => gl.domElement.addEventListener('webglcontextlost', props.perdu, { once: true })}
      style={{ pointerEvents: 'none' }}
    >
      <Decor choix={props.choix} riche={props.riche} />
      <Voiture pilote={props.pilote} choix={props.choix} etiquettes={props.etiquettes} pret={props.pret} />
    </Canvas>
  )
}
