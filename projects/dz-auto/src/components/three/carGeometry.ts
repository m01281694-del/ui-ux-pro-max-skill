import * as THREE from "three";

/**
 * Véhicule conceptuel GÉNÉRIQUE construit procéduralement (aucun modèle de marque).
 * Repère : x = longueur (avant en +x), y = hauteur, z = largeur. Unités ≈ mètres.
 *
 * La carrosserie est une surface paramétrique : pour chaque abscisse t (0 = arrière,
 * 1 = avant), une section en « super-ellipse » est interpolée entre un profil bas,
 * un profil haut et une demi-largeur. Les passages de roue sont creusés dans le profil bas.
 */

export const CAR = {
  length: 4.56,
  wheelBase: 2.78,
  wheelRadius: 0.355,
  wheelWidth: 0.255,
  track: 0.83, // demi-voie (centre de roue en z)
};

type Pt = [number, number];

/** Interpolation monotone (Fritsch–Carlson) : courbes lisses sans dépassement. */
function monotone(points: Pt[]) {
  const n = points.length;
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const d: number[] = [];
  const m: number[] = [];
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
  m.push(d[0]);
  for (let i = 1; i < n - 1; i++) m.push(d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2);
  m.push(d[n - 2]);
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) {
      m[i] = 0;
      m[i + 1] = 0;
      continue;
    }
    const a = m[i] / d[i];
    const b = m[i + 1] / d[i];
    const s = a * a + b * b;
    if (s > 9) {
      const t = 3 / Math.sqrt(s);
      m[i] = t * a * d[i];
      m[i + 1] = t * b * d[i];
    }
  }
  return (x: number) => {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];
    let i = 0;
    while (x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i];
    const t = (x - xs[i]) / h;
    const t2 = t * t;
    const t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1];
  };
}

// Profils de la caisse (t : 0 arrière → 1 avant)
const bodyTop = monotone([
  [0, 0.64],
  [0.025, 0.8],
  [0.07, 0.9],
  [0.16, 0.95],
  [0.32, 0.965],
  [0.6, 0.955],
  [0.7, 0.93],
  [0.8, 0.865],
  [0.9, 0.78],
  [0.965, 0.69],
  [1, 0.57],
]);
const bodyBottomBase = monotone([
  [0, 0.42],
  [0.03, 0.3],
  [0.08, 0.235],
  [0.5, 0.2],
  [0.93, 0.23],
  [0.975, 0.3],
  [1, 0.4],
]);
const bodyHalfWidth = monotone([
  [0, 0.74],
  [0.03, 0.86],
  [0.1, 0.94],
  [0.25, 0.975],
  [0.5, 0.95],
  [0.75, 0.97],
  [0.9, 0.93],
  [0.97, 0.84],
  [1, 0.68],
]);

// Pavillon vitré « fastback »
const CABIN_T0 = 0.13;
const CABIN_T1 = 0.715;
const cabinTop = monotone([
  [CABIN_T0, 0.93],
  [0.2, 1.04],
  [0.3, 1.19],
  [0.42, 1.285],
  [0.5, 1.3],
  [0.56, 1.285],
  [0.63, 1.18],
  [0.68, 1.06],
  [CABIN_T1, 0.93],
]);
const cabinHalfWidth = monotone([
  [CABIN_T0, 0.6],
  [0.25, 0.76],
  [0.45, 0.79],
  [0.6, 0.78],
  [CABIN_T1, 0.7],
]);

export const wheelCentersX = [-CAR.wheelBase / 2, CAR.wheelBase / 2];
const ARCH_R = CAR.wheelRadius + 0.075;

function archLift(x: number) {
  let lift = 0;
  for (const cx of wheelCentersX) {
    const dx = Math.abs(x - cx);
    if (dx < ARCH_R) lift = Math.max(lift, CAR.wheelRadius + Math.sqrt(ARCH_R * ARCH_R - dx * dx) * 0.98);
  }
  return lift;
}

const xAt = (t: number) => (t - 0.5) * CAR.length;

/** Signe-puissance pour la super-ellipse. */
const spow = (v: number, p: number) => Math.sign(v) * Math.pow(Math.abs(v), p);

/**
 * Construit une surface fermée en tube : section(t, a) renvoie [y, z] pour un angle a.
 */
function tubeGeometry(
  segU: number,
  segV: number,
  t0: number,
  t1: number,
  section: (t: number, a: number) => [number, number],
  capEnds = true,
) {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  // Répartition plus dense aux extrémités (courbures fortes)
  const tAt = (i: number) => {
    const u = i / segU;
    const eased = 0.5 - 0.5 * Math.cos(Math.PI * u);
    const mixed = u * 0.55 + eased * 0.45;
    return t0 + (t1 - t0) * mixed;
  };
  for (let i = 0; i <= segU; i++) {
    const t = tAt(i);
    const x = xAt(t);
    for (let j = 0; j <= segV; j++) {
      const a = (j / segV) * Math.PI * 2;
      const [y, z] = section(t, a);
      positions.push(x, y, z);
      uvs.push(i / segU, j / segV);
    }
  }
  const row = segV + 1;
  for (let i = 0; i < segU; i++) {
    for (let j = 0; j < segV; j++) {
      const a = i * row + j;
      const b = (i + 1) * row + j;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  if (capEnds) {
    for (const [i, flip] of [
      [0, true],
      [segU, false],
    ] as [number, boolean][]) {
      const t = tAt(i);
      let cy = 0;
      let cz = 0;
      for (let j = 0; j < segV; j++) {
        const [y, z] = section(t, (j / segV) * Math.PI * 2);
        cy += y;
        cz += z;
      }
      const center = positions.length / 3;
      positions.push(xAt(t), cy / segV, cz / segV);
      uvs.push(0.5, 0.5);
      for (let j = 0; j < segV; j++) {
        const a = i * row + j;
        if (flip) indices.push(center, a, a + 1);
        else indices.push(center, a + 1, a);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

export function createBodyGeometry(segU = 180, segV = 56) {
  return tubeGeometry(segU, segV, 0, 1, (t, a) => {
    const x = xAt(t);
    const top = bodyTop(t);
    const bottom = Math.max(bodyBottomBase(t), archLift(x));
    const hw = bodyHalfWidth(t);
    const c = Math.cos(a);
    const s = Math.sin(a);
    const yn = spow(s, 2 / 5.2); // section très « carrée » aux arêtes adoucies
    const zn = spow(c, 2 / 4.2);
    const mid = (top + bottom) / 2;
    const half = (top - bottom) / 2;
    const shoulder = yn > 0 ? 1 - 0.13 * yn * yn : 1 - 0.06 * yn * yn; // galbe
    return [mid + yn * half, zn * hw * shoulder];
  });
}

export function createCabinGeometry(segU = 120, segV = 40) {
  return tubeGeometry(segU, segV, CABIN_T0, CABIN_T1, (t, a) => {
    const base = bodyTop(t) - 0.05;
    const top = Math.max(cabinTop(t), base + 0.005);
    const hw = cabinHalfWidth(t);
    const c = Math.cos(a);
    const s = Math.sin(a);
    // Moitié haute = verrière bombée ; moitié basse aplatie dans la caisse
    const yn = s >= 0 ? Math.pow(s, 2 / 3.2) : -0.12 * Math.pow(-s, 0.5);
    const zn = spow(c, 2 / 3.0);
    const taper = 1 - 0.3 * Math.max(0, yn);
    return [base + Math.max(yn, -0.12) * (top - base), zn * hw * taper];
  });
}

/** Pneu : profil de révolution (flanc arrondi). Axe = y, à faire pivoter. */
export function createTireGeometry(segments = 48) {
  const r = CAR.wheelRadius;
  const w = CAR.wheelWidth / 2;
  const inner = r * 0.7;
  const pts: THREE.Vector2[] = [];
  const steps = 10;
  pts.push(new THREE.Vector2(inner, -w * 0.92));
  for (let i = 0; i <= steps; i++) {
    const a = -Math.PI / 2 + (i / steps) * Math.PI;
    pts.push(new THREE.Vector2(r - 0.045 + Math.cos(a) * 0.045, Math.sin(a) * w));
  }
  pts.push(new THREE.Vector2(inner, w * 0.92));
  return new THREE.LatheGeometry(pts, segments);
}

/** Jante à 5 branches doubles : géométries fusionnées en une seule pour limiter les appels de rendu. */
export function createRimGeometry(segments = 40) {
  const r = CAR.wheelRadius * 0.69;
  const parts: THREE.BufferGeometry[] = [];
  const lip = new THREE.TorusGeometry(r, 0.018, 8, segments);
  parts.push(lip);
  const barrel = new THREE.CylinderGeometry(r * 0.98, r * 0.98, CAR.wheelWidth * 0.8, segments, 1, true);
  barrel.rotateX(Math.PI / 2);
  barrel.translate(0, 0, -CAR.wheelWidth * 0.4);
  parts.push(barrel);
  const hub = new THREE.CylinderGeometry(0.06, 0.07, 0.05, 20);
  hub.rotateX(Math.PI / 2);
  parts.push(hub);
  for (let k = 0; k < 10; k++) {
    const spoke = new THREE.BoxGeometry(0.022, r * 0.92, 0.03);
    spoke.translate(0, r * 0.5, -0.005);
    const ang = (Math.floor(k / 2) / 5) * Math.PI * 2 + (k % 2 ? 0.11 : -0.11);
    spoke.rotateZ(ang);
    parts.push(spoke);
  }
  return mergeGeometries(parts);
}

function mergeGeometries(geos: THREE.BufferGeometry[]) {
  const nonIndexed = geos.map((g) => (g.index ? g.toNonIndexed() : g));
  let count = 0;
  for (const g of nonIndexed) count += g.getAttribute("position").count;
  const pos = new Float32Array(count * 3);
  const nor = new Float32Array(count * 3);
  let off = 0;
  for (const g of nonIndexed) {
    g.computeVertexNormals();
    const p = g.getAttribute("position");
    const n = g.getAttribute("normal");
    pos.set(p.array as Float32Array, off * 3);
    nor.set(n.array as Float32Array, off * 3);
    off += p.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  out.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  return out;
}

/** Bandeau lumineux arrière qui épouse la poupe (signature orange). */
export function createLightBarGeometry(front: boolean) {
  const t = front ? 0.992 : 0.012;
  const y = front ? 0.635 : 0.75;
  const hw = bodyHalfWidth(t) * (front ? 0.83 : 0.95);
  const x = xAt(t) + (front ? -0.035 : 0.035);
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(x + (front ? -0.16 : 0.16), y + (front ? 0.02 : 0), -hw * 1.03),
    new THREE.Vector3(x + (front ? -0.02 : 0.02), y, -hw * 0.55),
    new THREE.Vector3(x, y, 0),
    new THREE.Vector3(x + (front ? -0.02 : 0.02), y, hw * 0.55),
    new THREE.Vector3(x + (front ? -0.16 : 0.16), y + (front ? 0.02 : 0), hw * 1.03),
  ]);
  return new THREE.TubeGeometry(curve, 64, front ? 0.012 : 0.02, 8, false);
}

/** Ligne de caisse lumineuse fine (accent latéral). */
export function createSideLineGeometry(side: 1 | -1) {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 40; i++) {
    const t = 0.24 + (i / 40) * 0.5;
    const x = xAt(t);
    const y = 0.42 + 0.02 * Math.sin(i / 6);
    const bottom = Math.max(bodyBottomBase(t), archLift(x));
    if (y < bottom + 0.02) continue;
    pts.push(new THREE.Vector3(x, 0.43, side * (bodyHalfWidth(t) * 0.975 + 0.004)));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.006, 6, false);
}

/** Texture d'ombre portée douce (dégradé radial) — moins coûteuse qu'une ombre temps réel. */
export function createShadowTexture() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, "rgba(0,0,0,0.92)");
  g.addColorStop(0.45, "rgba(0,0,0,0.6)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
