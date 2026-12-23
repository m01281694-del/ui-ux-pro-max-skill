/*
 * AZZO PIZZERIA — pizza 3D pilotée par le défilement (hero).
 *
 * Rendu temps réel (three.js) d'une vraie pizza AZZO, « La Végétarienne » (photo publiée par la
 * pizzeria sur Instagram). La photo, prise de biais dans sa boîte, a été redressée en vue de dessus ;
 * les parties qu'elle ne montre pas (bord gauche hors cadre, croûte avant cachée par la boîte) ont été
 * complétées avec des morceaux de cette même photo (voir _build/pizza3d/textures/README.md).
 * Elle est plaquée sur un relief calculé à partir de l'image (corniche bombée, olives en volume,
 * fromage gratiné, brillance du fromage et des légumes). La part que l'on tire est prise à l'avant
 * droit : sa garniture vient telle quelle de la photo, sa croûte (cachée par la boîte sur la photo)
 * est la croûte droite de la même pizza, tournée. Ses faces de coupe montrent la mie, la sauce et le
 * fromage, et des fils de fromage s'étirent puis cassent.
 *
 * Données : _build/pizza3d/pizza-data.js (généré par _build/pizza3d/textures/).
 * Performance : 5 maillages pour la pizza, pas d'ombres temps réel (ombres de contact
 * précalculées), résolution adaptative, rendu ralenti à l'arrêt, pause hors écran.
 *
 * Bundlé et minifié par _build/pizza3d/bundle.sh -> assets/js/pizza3d.js
 */
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, BufferGeometry, BufferAttribute, Float32BufferAttribute, DoubleSide,
  CylinderGeometry, PlaneGeometry, MeshStandardMaterial, MeshBasicMaterial, SpriteMaterial, Sprite, CanvasTexture, Texture,
  DirectionalLight, HemisphereLight, PMREMGenerator, ShaderChunk, Vector2, Vector3, Matrix4, Quaternion,
  SRGBColorSpace, NeutralToneMapping, RepeatWrapping, AdditiveBlending, MathUtils
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import D from './pizza-data.js';

const hero = document.getElementById('accueil');
const canvas = document.getElementById('pizza3d');
// démarrage après le chargement de la page, quand le navigateur est libre (ne retarde pas l'affichage)
const go = () => (window.requestIdleCallback || (f => setTimeout(f, 300)))(() => start().catch(() => {}), { timeout: 2500 });
if (hero && canvas) (document.readyState === 'complete' ? go() : addEventListener('load', go, { once: true }));

const ASSETS = new URL('../img/pizza3d/', import.meta.url);

/* image -> ImageBitmap décodée hors du fil principal (repli <img>) */
async function loadImage(name) {
  const r = await fetch(new URL(name, ASSETS));
  if (!r.ok) throw new Error(r.status);
  const b = await r.blob();
  if (window.createImageBitmap) return createImageBitmap(b);
  return new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = URL.createObjectURL(b); });
}

async function start() {
  /* ---------- utilitaires ---------- */
  let seed = 20240917;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const R = (a, b) => a + (b - a) * rnd();
  const clamp01 = x => Math.min(1, Math.max(0, x));
  const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => a + (b - a) * t;
  const mk = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  // rend la main au navigateur entre deux étapes lourdes (aucune longue tâche au démarrage)
  const pause = () => new Promise(r => setTimeout(r, 0));

  const small = Math.min(innerWidth, innerHeight) < 700;
  const F = D.files;

  /* ---------- textures de la photo (AVIF, repli WebP) ---------- */
  const albedoName = small ? 'top-1024' : 'top-2048';
  const [albedoImg, hgtImg, roughImg, bumpImg] = await Promise.all([
    loadImage(F[albedoName + '.avif']).catch(() => loadImage(F[albedoName + '.webp'])),
    loadImage(F['hgt.png']),
    loadImage(F['rough.png']),
    loadImage(F[small ? 'bump-512.webp' : 'bump-1024.webp'])
  ]);

  // relief (lu sur le processeur pour construire le maillage)
  const HS = hgtImg.width;
  const hc = mk(HS).getContext('2d', { willReadFrequently: true });
  hc.drawImage(hgtImg, 0, 0);
  const hpx = hc.getImageData(0, 0, HS, HS).data;
  const HMAX = D.HMAX;
  const hAt = (u, v) => {
    const x = Math.min(HS - 1.001, Math.max(0, u * HS - .5)), y = Math.min(HS - 1.001, Math.max(0, v * HS - .5));
    const xi = x | 0, yi = y | 0, fx = x - xi, fy = y - yi, o = (yi * HS + xi) * 4, o2 = o + HS * 4;
    const a = hpx[o] + (hpx[o + 4] - hpx[o]) * fx, b = hpx[o2] + (hpx[o2 + 4] - hpx[o2]) * fx;
    return (a + (b - a) * fy) / 255 * HMAX;
  };

  const tex = (img, srgb) => {
    const t = new Texture(img); t.flipY = false; t.needsUpdate = true;
    if (srgb) t.colorSpace = SRGBColorSpace;
    return t;
  };
  const albedo = tex(albedoImg, true), roughTex = tex(roughImg, false), bumpTex = tex(bumpImg, false);

  /* ---------- géométrie : surface en relief + parois ---------- */
  // repère photo (u, v) -> monde : x à droite, z vers le spectateur, rayon de la pizza ≈ 1
  const K = D.k, JU = D.J[0], JV = D.J[1];
  const rimAt = phi => {
    let d = phi * 180 / Math.PI % 360; if (d < 0) d += 360;
    const f = d * 2, i = Math.floor(f), t = f - i;
    return D.rim[i % 720] + (D.rim[(i + 1) % 720] - D.rim[i % 720]) * t;
  };
  const seam = (arr, s) => { const f = s * 48, i = Math.min(47, Math.floor(f)), t = f - i; return arr[i] + (arr[i + 1] - arr[i]) * t; };
  const phiA = s => seam(D.A, s), phiB = s => seam(D.B, s);

  // rangées du maillage (plus serrées vers le bord, là où la corniche se bombe)
  const SG = [];
  for (let i = 0; i <= 28; i++) SG.push(.84 * i / 28);
  for (let i = 1; i <= 20; i++) SG.push(.84 + .14 * i / 20);
  for (const s of [.985, .99, .994, .997, 1]) SG.push(s);
  const NS = SG.length;

  const pointAt = (s, phi) => {
    const rho = s * rimAt(phi), u = JU + Math.cos(phi) * rho, v = JV + Math.sin(phi) * rho;
    return [u, v, (u - .5) * K, hAt(u, v), (v - .5) * K];
  };

  // région angulaire [p0(s), p1(s)] autour de la jonction des coupes
  function buildRegion(p0, p1, nA, withBottom) {
    const pos = [], uv = [], col = [], idx = [];
    const ring = [];
    for (let i = 0; i < NS; i++) {
      const s = SG[i], a0 = p0(s), a1 = p1(s);
      for (let j = 0; j <= nA; j++) {
        const [u, v, x, y, z] = pointAt(s, a0 + (a1 - a0) * j / nA);
        pos.push(x, y, z); uv.push(u, v); col.push(1, 1, 1);
      }
    }
    const W = nA + 1;
    for (let i = 0; i < NS - 1; i++) for (let j = 0; j < nA; j++) {
      const a = i * W + j, b = a + 1, c = a + W, d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
    // bord de la corniche jusqu'à la planche : arrondi, avec la couleur de la croûte
    // (la photo est lue juste à l'intérieur du bord, de plus en plus loin vers le bas : pas de stries)
    const top0 = (NS - 1) * W, base = pos.length / 3;
    for (let j = 0; j <= nA; j++) {
      const t = (top0 + j) * 3, tu = (top0 + j) * 2;
      const x = pos[t], y = pos[t + 1], z = pos[t + 2];
      const ou = uv[tu] - .5, ov = uv[tu + 1] - .5, ol = Math.hypot(ou, ov) || 1, du = ou / ol, dv = ov / ol;
      pos.push(x, y, z, x * 1.004, y * .55, z * 1.004, x * .996, .0005, z * .996);
      uv.push(uv[tu] - du * .004, uv[tu + 1] - dv * .004, uv[tu] - du * .014, uv[tu + 1] - dv * .014, uv[tu] - du * .026, uv[tu + 1] - dv * .026);
      col.push(.95, .95, .95, .84, .8, .76, .6, .54, .48);
    }
    for (let j = 0; j < nA; j++) {
      const a0 = base + j * 3, a1 = a0 + 3;
      idx.push(a0, a1, a0 + 1, a1, a1 + 1, a0 + 1, a0 + 1, a1 + 1, a0 + 2, a1 + 1, a1 + 2, a0 + 2);
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
    g.setAttribute('color', new Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();

    // faces de coupe le long des deux traits de coupe (mie, sauce, fromage)
    const cpos = [], cuv = [], cidx = [];
    const wall = (j, outwardPlus) => {
      const b0 = cpos.length / 3;
      for (let i = 0; i < NS; i++) {
        const t = (i * W + j) * 3;
        const x = pos[t], y = pos[t + 1], z = pos[t + 2];
        cpos.push(x, y, z, x, .0005, z);
        cuv.push(SG[i], y / .13, SG[i], .004);
      }
      for (let i = 0; i < NS - 1; i++) {
        const a = b0 + i * 2, c = a + 2;
        if (outwardPlus) cidx.push(a, a + 1, c, c, a + 1, c + 1);
        else cidx.push(a, c, a + 1, c, c + 1, a + 1);
      }
    };
    wall(0, false); wall(nA, true);
    const cg = new BufferGeometry();
    cg.setAttribute('position', new Float32BufferAttribute(cpos, 3));
    cg.setAttribute('uv', new Float32BufferAttribute(cuv, 2));
    cg.setIndex(cidx);
    cg.computeVertexNormals();

    // dessous (seulement pour la part que l'on soulève)
    let bg = null;
    if (withBottom) {
      const bpos = [], buv = [], bidx = [];
      for (let i = 0; i < NS; i++) for (let j = 0; j <= nA; j++) {
        const t = (i * W + j) * 3, tu = (i * W + j) * 2;
        bpos.push(pos[t], .0012, pos[t + 2]); buv.push(uv[tu] * 3, uv[tu + 1] * 3);
      }
      for (let i = 0; i < NS - 1; i++) for (let j = 0; j < nA; j++) {
        const a = i * W + j, b = a + 1, c = a + W, d = c + 1;
        bidx.push(a, c, b, b, c, d);
      }
      bg = new BufferGeometry();
      bg.setAttribute('position', new Float32BufferAttribute(bpos, 3));
      bg.setAttribute('uv', new Float32BufferAttribute(buv, 2));
      bg.setIndex(bidx);
      bg.computeVertexNormals();
    }
    return { g, cg, bg, pos, W };
  }

  const TAU = Math.PI * 2;
  const sliceR = buildRegion(phiB, phiA, small ? 30 : 40, true);                 // la part tirée
  const restR = buildRegion(phiA, s => phiB(s) + TAU, small ? 220 : 300, false);  // le reste de la pizza
  await pause();

  /* ---------- textures procédurales : coupe, dessous, ardoise, ombres ---------- */
  // face de coupe : x = distance au centre (0 -> bord), y = hauteur (bas = planche)
  const cut = mk(1024, 256), cc = cut.getContext('2d');
  const YM = .13, Y = y => 256 - y / YM * 256;
  const SC = .89;   // début de la corniche le long des coupes
  cc.fillStyle = '#e4c58e'; cc.fillRect(0, 0, 1024, 256);
  for (let i = 0; i < 2600; i++) {                     // alvéoles de la mie
    const x = R(0, 1024), crustZ = x / 1024 > SC - .02;
    const y = R(Y(crustZ ? .11 : .04), 256);
    cc.fillStyle = `rgba(${rnd() < .6 ? '176,132,78' : '250,236,204'},${R(.25, .7)})`;
    cc.beginPath(); cc.ellipse(x, y, R(1, crustZ ? 7 : 4), R(.7, crustZ ? 4 : 2.4), R(-.4, .4), 0, 7); cc.fill();
  }
  let gr = cc.createLinearGradient(0, Y(0), 0, Y(.012));  // dessous cuit
  gr.addColorStop(0, '#8d5526'); gr.addColorStop(1, 'rgba(176,118,58,0)');
  cc.fillStyle = gr; cc.fillRect(0, Y(.012), 1024, Y(0) - Y(.012));
  const prof = xc => {   // même profil que la corniche du relief (xc : 0 bord -> 1 début de la garniture)
    const k = [[0, .012], [.05, .045], [.12, .075], [.25, .096], [.42, .105], [.6, .099], [.8, .082], [1, .064], [1.25, .054], [1.6, .05]];
    if (xc >= 1.6) return .05;
    let i = 0; while (xc > k[i + 1][0]) i++;
    const t = (xc - k[i][0]) / (k[i + 1][0] - k[i][0]);
    return k[i][1] + (k[i + 1][1] - k[i][1]) * t * t * (3 - 2 * t);
  };
  for (let x = 0; x < 1024; x++) {
    const s = x / 1024, xc = (1 - s) / .107, top = prof(xc), inCrust = xc < 1.05;
    // sauce puis fromage fondu au-dessus de la pâte (s'amincissent contre la corniche)
    if (!inCrust) {
      cc.globalAlpha = .92 * smooth(1.05, 1.25, xc);
      cc.fillStyle = '#b53a1c'; cc.fillRect(x, Y(.044 + Math.sin(x * .07) * .0015), 1, Y(.035) - Y(.044));
      cc.fillStyle = '#f2deac'; cc.fillRect(x, Y(top + .003), 1, Y(.043) - Y(top + .003));
      cc.fillStyle = '#d99a4d'; cc.fillRect(x, Y(top + .003), 1, 2);
      cc.globalAlpha = 1;
    }
    if (inCrust || xc < 1.1) {   // peau dorée de la corniche
      cc.fillStyle = '#b8732f'; cc.fillRect(x, Y(top + .002), 1, 5);
      cc.fillStyle = 'rgba(205,140,70,.6)'; cc.fillRect(x, Y(top + .002) + 5, 1, 4);
    }
  }
  const cutTex = new CanvasTexture(cut); cutTex.colorSpace = SRGBColorSpace; cutTex.anisotropy = 4;
  await pause();

  // dessous de la pâte : doré, tacheté, fariné
  const und = mk(256), uc = und.getContext('2d');
  uc.fillStyle = '#c98b4a'; uc.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 500; i++) { uc.fillStyle = `rgba(${rnd() < .5 ? '120,66,26' : '92,48,16'},${R(.15, .5)})`; uc.beginPath(); uc.arc(R(0, 256), R(0, 256), R(1, 6), 0, 7); uc.fill(); }
  for (let i = 0; i < 700; i++) { uc.fillStyle = `rgba(255,246,228,${R(.1, .45)})`; uc.fillRect(R(0, 256), R(0, 256), R(.6, 2), R(.6, 2)); }
  const undTex = new CanvasTexture(und); undTex.colorSpace = SRGBColorSpace; undTex.wrapS = undTex.wrapT = RepeatWrapping;

  // planche en ardoise sombre
  const slate = mk(512), sc = slate.getContext('2d');
  sc.fillStyle = '#1b1815'; sc.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4000; i++) {
    sc.fillStyle = `rgba(${rnd() < .5 ? '255,240,220' : '0,0,0'},${R(.015, .06)})`;
    sc.fillRect(R(0, 512), R(0, 512), R(1, 3), R(1, 3));
  }
  const slateTex = new CanvasTexture(slate); slateTex.colorSpace = SRGBColorSpace;

  // ombres de contact (dégradés flous précalculés) et trace laissée sur la planche
  const PL = K;   // côté des plans d'ombre = emprise de la photo
  const JX = (JU - .5) * K, JZ = (JV - .5) * K;      // jonction des coupes, repère monde
  const SP = sliceR.pos, SW = sliceR.W;
  // contour de la part dans un canevas couvrant un plan de côté `size` centré sur la pizza
  const slicePath = (x, n, size, ext = 0) => {
    const P = (px, pz) => [(px / size + .5) * n, (pz / size + .5) * n];
    x.beginPath();
    if (ext) {   // secteur prolongé au-delà du bord (pour découper l'ombre de la corniche)
      x.moveTo(...P(JX, JZ));
      for (let j = 0; j < SW; j++) { const t = ((NS - 1) * SW + j) * 3; x.lineTo(...P(JX + (SP[t] - JX) * ext, JZ + (SP[t + 2] - JZ) * ext)); }
    } else {
      for (let j = 0; j < SW; j++) { const t = ((NS - 1) * SW + j) * 3; j ? x.lineTo(...P(SP[t], SP[t + 2])) : x.moveTo(...P(SP[t], SP[t + 2])); }
      for (let i = NS - 1; i >= 0; i--) { const t = i * SW * 3; x.lineTo(...P(SP[t], SP[t + 2])); }
      for (let i = 0; i < NS; i++) { const t = (i * SW + SW - 1) * 3; x.lineTo(...P(SP[t], SP[t + 2])); }
    }
    x.closePath();
  };
  const soft = (size, blur, draw) => { const c = mk(size), x = c.getContext('2d'); x.filter = `blur(${blur}px)`; draw(x, size); x.filter = 'none'; return c; };
  const RING = PL * 1.1;
  const ringCanvas = keep => soft(512, 6, (x, n) => {   // ombre au pied de la corniche
    const u = n / RING, g = x.createRadialGradient(n / 2, n / 2, .94 * u, n / 2, n / 2, 1.13 * u);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.18, 'rgba(0,0,0,.7)'); g.addColorStop(.42, 'rgba(0,0,0,.45)'); g.addColorStop(.65, 'rgba(0,0,0,.18)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, n, n);
    x.filter = 'none'; x.globalCompositeOperation = keep ? 'destination-in' : 'destination-out';
    slicePath(x, n, RING, 1.3); x.fill();
  });
  const ringRestTex = new CanvasTexture(ringCanvas(false)), ringSliceTex = new CanvasTexture(ringCanvas(true));
  const sliceShadowTex = new CanvasTexture(soft(256, 7, (x, n) => { slicePath(x, n, PL); x.fillStyle = '#000'; x.fill(); }));
  const discTex = new CanvasTexture(soft(256, 12, x => { const g = x.createRadialGradient(128, 128, 30, 128, 128, 116); g.addColorStop(0, 'rgba(0,0,0,.9)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); }));
  // trace sous la part : léger gras, farine et miettes (visible quand on soulève la part)
  const imprint = soft(512, 3, (x, n) => {
    slicePath(x, n, PL); x.fillStyle = 'rgba(58,30,12,.28)'; x.fill();
    x.filter = 'none'; x.save(); slicePath(x, n, PL); x.clip();
    for (let i = 0; i < 220; i++) { x.fillStyle = `rgba(250,240,222,${R(.12, .5)})`; x.beginPath(); x.arc(R(0, n), R(0, n), R(.4, 1.3), 0, 7); x.fill(); }
    for (let i = 0; i < 70; i++) { x.fillStyle = rnd() < .6 ? `rgba(196,130,62,${R(.5, .9)})` : `rgba(150,40,18,${R(.4, .7)})`; x.beginPath(); x.ellipse(R(0, n), R(0, n), R(.8, 2.6), R(.6, 1.8), R(0, 3), 0, 7); x.fill(); }
    x.restore();
  });
  const imprintTex = new CanvasTexture(imprint); imprintTex.colorSpace = SRGBColorSpace;
  await pause();

  /* ---------- matériaux ---------- */
  const maxAniso = 8;
  albedo.anisotropy = maxAniso; roughTex.anisotropy = 4; bumpTex.anisotropy = 4;
  // relief fin (olives, poivrons, fromage) : carte de relief lue pixel par pixel. La formule de three.js
  // normalise la pente pour qu'elle ne dépende pas de l'échelle ; ici on garde la pente réelle (hauteur en
  // unités du monde), sinon le relief se renforcerait quand la pizza rapetisse à l'écran.
  const realBump = sh => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <bumpmap_pars_fragment>', ShaderChunk.bumpmap_pars_fragment
      .replace('normalize( dFdx( surf_pos.xyz ) )', 'dFdx( surf_pos.xyz )').replace('normalize( dFdy( surf_pos.xyz ) )', 'dFdy( surf_pos.xyz )'));
  };
  const topMat = new MeshStandardMaterial({ map: albedo, roughnessMap: roughTex, roughness: 1, vertexColors: true, bumpMap: bumpTex, bumpScale: D.HB });
  topMat.onBeforeCompile = realBump;
  topMat.customProgramCacheKey = () => 'azzo-bump';
  const cutMat = new MeshStandardMaterial({ map: cutTex, roughness: .82 });
  const underMat = new MeshStandardMaterial({ map: undTex, roughness: .9 });
  // fromage étiré : crème brillant, légèrement translucide (émissif chaud)
  const CHEESE = { color: 0xf8e8c4, roughness: .3, emissive: 0x5c3c12 };
  const strandMat = new MeshStandardMaterial(CHEESE);
  // la part tenue par la croûte fléchit : sa pointe s'affaisse (déformation dans le shader)
  const droopU = { value: 0 }, bendJ = { value: new Vector2() }, bendD = { value: new Vector2() }, bendL = { value: 1 };
  const bend = m => {
    m.onBeforeCompile = sh => {
      if (m.bumpMap) realBump(sh);
      Object.assign(sh.uniforms, { uDroop: droopU, uJ: bendJ, uD: bendD, uL: bendL });
      sh.vertexShader = 'uniform float uDroop; uniform vec2 uJ, uD; uniform float uL;\n' + sh.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n  float tt = 1. - clamp(dot(transformed.xz - uJ, uD) / uL, 0., 1.);\n  transformed.y -= uDroop * tt * tt;');
    };
    m.customProgramCacheKey = () => m.bumpMap ? 'azzo-bend-bump' : 'azzo-bend';
    return m;
  };
  const slateMat = new MeshStandardMaterial({ map: slateTex, roughness: .72 });
  const shadowMat = (t, o) => new MeshBasicMaterial({ map: t, color: 0x000000, transparent: true, depthWrite: false, opacity: o });
  const sliceTopMat = bend(topMat.clone()), sliceCutMat = bend(cutMat.clone());
  bend(underMat);

  /* ---------- assemblage ---------- */
  const pizza = new Group();          // repère de la planche (le dessus de la planche est à SHADOW_Y)
  const SHADOW_Y = -.078;
  const content = new Group(); content.position.y = SHADOW_Y; pizza.add(content);

  const rest = new Group();
  rest.add(new Mesh(restR.g, topMat), new Mesh(restR.cg, cutMat));
  content.add(rest);

  const holder = new Group(); holder.matrixAutoUpdate = false;
  holder.add(new Mesh(sliceR.g, sliceTopMat), new Mesh(sliceR.cg, sliceCutMat), new Mesh(sliceR.bg, underMat));
  content.add(holder);
  // axe de la part (de la jonction vers la croûte), longueur et point de prise (la croûte)
  const sDir = new Vector3();
  for (let q = 0; q < SP.length; q += 3) { sDir.x += SP[q] - JX; sDir.z += SP[q + 2] - JZ; }
  sDir.y = 0; sDir.normalize();
  let sLen = 0;
  for (let q = 0; q < SP.length; q += 3) sLen = Math.max(sLen, (SP[q] - JX) * sDir.x + (SP[q + 2] - JZ) * sDir.z);
  bendJ.value.set(JX, JZ); bendD.value.set(sDir.x, sDir.z); bendL.value = sLen;
  const droopAt = (x, z) => { const t = 1 - clamp01(((x - JX) * sDir.x + (z - JZ) * sDir.z) / sLen); return droopU.value * t * t; };
  const pivot = new Vector3(JX + sDir.x * sLen, .045, JZ + sDir.z * sLen);
  const pitchAxis = new Vector3(sDir.z, 0, -sDir.x);   // horizontal, perpendiculaire à la part

  // planche + ombres douces
  const board = new Mesh(new CylinderGeometry(1.14, 1.15, .05, small ? 64 : 96), slateMat);
  board.position.y = SHADOW_Y - .0255;
  pizza.add(board);
  const boardShadow = new Mesh(new PlaneGeometry(3.4, 3.4), shadowMat(discTex, .7));
  boardShadow.rotation.x = -Math.PI / 2; boardShadow.position.y = SHADOW_Y - .06;
  pizza.add(boardShadow);
  const flat = (size, mat, y, order) => { const m = new Mesh(new PlaneGeometry(size, size), mat); m.rotation.x = -Math.PI / 2; m.position.y = y; m.renderOrder = order; pizza.add(m); return m; };
  flat(PL, new MeshStandardMaterial({ map: imprintTex, transparent: true, depthWrite: false, roughness: .4 }), SHADOW_Y + .0004, 0);
  flat(RING, shadowMat(ringRestTex, .62), SHADOW_Y + .0008, 1);
  const ringSlice = flat(RING, shadowMat(ringSliceTex, .62), SHADOW_Y + .0008, 1);
  const sliceShadow = new Mesh(new PlaneGeometry(PL, PL), shadowMat(sliceShadowTex, 0));
  sliceShadow.rotation.x = -Math.PI / 2; sliceShadow.position.y = SHADOW_Y + .001; sliceShadow.renderOrder = 2;
  pizza.add(sliceShadow);

  /* ---------- fromage filant : voiles qui se déchirent + fils (recalculés à chaque image) ---------- */
  // point du bord coupé de la part (colonne 0 = côté A, dernière colonne = côté B) à la distance s du centre
  const edgeAt = (col, sv, out) => {
    let i = 0; while (i < NS - 2 && SG[i + 1] < sv) i++;
    const f = (sv - SG[i]) / (SG[i + 1] - SG[i]), a = (i * SW + col) * 3, b = a + SW * 3;
    return out.set(SP[a] + (SP[b] - SP[a]) * f, SP[a + 1] + (SP[b + 1] - SP[a + 1]) * f, SP[a + 2] + (SP[b + 2] - SP[a + 2]) * f);
  };
  // fils : épais aux attaches, fins au milieu, ils s'amincissent en s'étirant puis cassent
  const NSEG = 12, NRAD = 6, anchors = [];
  for (const col of [0, SW - 1]) for (let q = 0; q < (small ? 6 : 9); q++) {
    const p = edgeAt(col, R(.08, .78), new Vector3()); p.y -= R(-.002, .014);
    anchors.push({ a: p, max: R(.2, .85), w: R(.006, .019), sag: R(.04, .34), ph: R(0, 6.28), sw: R(.004, .03), tw: R(1.5, 4.5), off: new Vector3(R(-.04, .04), 0, R(-.04, .04)) });
  }
  const nStr = anchors.length, VPS = (NSEG + 1) * NRAD;
  const sPos = new Float32Array(nStr * VPS * 3), sNor = new Float32Array(nStr * VPS * 3), sIdx = [];
  for (let k = 0; k < nStr; k++) for (let i = 0; i < NSEG; i++) for (let r = 0; r < NRAD; r++) {
    const a = k * VPS + i * NRAD + r, b = k * VPS + i * NRAD + (r + 1) % NRAD;
    sIdx.push(a, b, a + NRAD, b, b + NRAD, a + NRAD);
  }
  const strandGeo = new BufferGeometry();
  strandGeo.setAttribute('position', new BufferAttribute(sPos, 3));
  strandGeo.setAttribute('normal', new BufferAttribute(sNor, 3));
  strandGeo.setIndex(sIdx);
  const strandMesh = new Mesh(strandGeo, strandMat);
  strandMesh.frustumCulled = false; strandMesh.visible = false;
  content.add(strandMesh);

  // voiles de fromage entre la part et la pizza : fibres (alphaMap) qui se déchirent selon l'étirement
  const fib = mk(256, 128), fx = fib.getContext('2d');
  fx.fillStyle = '#464646'; fx.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 400; i++) { const v = R(56, 84) | 0; fx.fillStyle = `rgb(${v},${v},${v})`; fx.fillRect(R(0, 256), R(0, 128), R(2, 9), R(4, 18)); }
  for (let i = 0; i < 240; i++) {
    const v = R(110, 255) | 0, x0 = R(-4, 260), w = R(.4, 1.9), a = R(.6, 1.6);
    fx.strokeStyle = `rgb(${v},${v},${v})`; fx.lineWidth = w; fx.beginPath(); fx.moveTo(x0, -2);
    for (let y = 8; y <= 132; y += 8) fx.lineTo(x0 + Math.sin(y * .04 + i) * a, y);
    fx.stroke();
  }
  const fibTex = new CanvasTexture(fib); fibTex.wrapS = RepeatWrapping;
  const webMat = new MeshStandardMaterial({ ...CHEESE, alphaMap: fibTex, side: DoubleSide });
  webMat.onBeforeCompile = sh => {
    sh.vertexShader = 'attribute float aTear; varying float vTear;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vTear = aTear;');
    sh.fragmentShader = 'varying float vTear;\n' + sh.fragmentShader.replace('#include <alphamap_fragment>', '#include <alphamap_fragment>\n  if (diffuseColor.a < vTear) discard;');
  };
  webMat.customProgramCacheKey = () => 'azzo-web';
  const WS = small ? 14 : 22, WV = 9, wPts = [];
  for (const col of [0, SW - 1]) for (let i = 0; i < WS; i++) { const p = edgeAt(col, mix(.08, .6, i / (WS - 1)), new Vector3()); p.y -= .006; wPts.push(p); }
  const wPos = new Float32Array(wPts.length * WV * 3), wUv = new Float32Array(wPts.length * WV * 2), wTear = new Float32Array(wPts.length * WV), wIdx = [];
  for (let sd = 0; sd < 2; sd++) for (let i = 0; i < WS; i++) for (let j = 0; j < WV; j++) {
    const k = (sd * WS + i) * WV + j;
    wUv[k * 2] = sd * .5 + .5 * i / (WS - 1); wUv[k * 2 + 1] = j / (WV - 1);
    if (i < WS - 1 && j < WV - 1) wIdx.push(k, k + 1, k + WV, k + 1, k + WV + 1, k + WV);
  }
  const webGeo = new BufferGeometry();
  webGeo.setAttribute('position', new BufferAttribute(wPos, 3));
  webGeo.setAttribute('uv', new BufferAttribute(wUv, 2));
  webGeo.setAttribute('aTear', new BufferAttribute(wTear, 1));
  webGeo.setIndex(wIdx);
  const webMesh = new Mesh(webGeo, webMat);
  webMesh.frustumCulled = false; webMesh.visible = false;
  content.add(webMesh);

  /* ---------- vapeur légère ---------- */
  const steamC = mk(128), stx = steamC.getContext('2d');
  const sg = stx.createRadialGradient(64, 64, 0, 64, 64, 64);
  sg.addColorStop(0, 'rgba(255,240,220,.9)'); sg.addColorStop(1, 'rgba(255,240,220,0)');
  stx.fillStyle = sg; stx.fillRect(0, 0, 128, 128);
  const steamTex = new CanvasTexture(steamC);
  const steam = [];
  for (let i = 0; i < (small ? 4 : 6); i++) {
    const s = new Sprite(new SpriteMaterial({ map: steamTex, transparent: true, depthWrite: false, blending: AdditiveBlending, opacity: 0 }));
    s.userData = { x: R(-.4, .4), z: R(-.4, .4), ph: i / (small ? 4 : 6), sp: R(.07, .11) };
    steam.push(s); pizza.add(s);
  }

  /* ---------- scène ---------- */
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  const DPR_MAX = Math.min(devicePixelRatio || 1, small ? 1.6 : 1.75);
  let dpr = DPR_MAX;
  renderer.setPixelRatio(dpr);
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping;   // garde les couleurs de la photo
  renderer.toneMappingExposure = 1;
  albedo.anisotropy = Math.min(maxAniso, renderer.capabilities.getMaxAnisotropy());

  await pause();
  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
  pmrem.dispose();
  scene.environmentIntensity = .4;
  await pause();
  renderer.initTexture(albedo);   // envoi de la photo à la carte graphique, dans sa propre tâche
  await pause();

  const camera = new PerspectiveCamera(30, 1, .1, 60);
  camera.position.set(0, 2.9, 5.6);
  camera.lookAt(0, 0, 0);

  const key = new DirectionalLight(0xfff0dc, 1.26); key.position.set(-2.6, 6, 3); scene.add(key);
  const rim = new DirectionalLight(0xffb070, 1.2); rim.position.set(3.5, 2.2, -4); scene.add(rim);
  const fill = new DirectionalLight(0xb8c8ff, .18); fill.position.set(4, 1.5, 4); scene.add(fill);
  scene.add(new HemisphereLight(0xfff1de, 0x1a110a, .32));

  const root = new Group(), tilt = new Group(), spin = new Group();
  root.add(tilt); tilt.add(spin); spin.add(pizza);
  scene.add(root);

  /* ---------- mise en page / défilement ---------- */
  const caps = [...hero.querySelectorAll('[data-cap]')];
  const text = hero.querySelector('.hero__text');
  const hint = hero.querySelector('.scroll-hint');
  const textCtl = text ? [...text.querySelectorAll('.hero__ctas, .hours-chip')] : [];
  let W = 0, H = 0, halfW = 1, halfH = 1, mobile = false;
  const resize = force => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    // sur mobile, la barre d'adresse qui apparaît/disparaît ne déclenche pas de redimensionnement
    if (!force && w === W && Math.abs(h - H) < (small ? 140 : 1)) return;
    W = w; H = h;
    renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.updateProjectionMatrix();
    const d = camera.position.length();
    halfH = Math.tan(MathUtils.degToRad(camera.fov / 2)) * d; halfW = halfH * camera.aspect;
    mobile = W / H < .9;
  };
  resize(true);
  addEventListener('resize', () => { resize(false); kick && kick(); });

  // poses clés : [progression, x (demi-largeurs), y (demi-hauteurs), échelle, inclinaison, part tirée]
  const DESK = [
    [0, .48, -.02, 1.0, .16, 0],
    [.26, .34, -.04, 1.1, .6, 0],
    [.42, .34, -.04, 1.1, .62, 0],
    [.56, -.3, .06, 1.02, .36, 1],
    [.7, -.3, .06, 1.02, .36, 1],
    [.86, .42, -.03, 1.0, .26, 0],
    [1, .44, -.02, .98, .22, 0]
  ];
  const MOB = [
    [0, 0, .42, .74, .18, 0],
    [.26, 0, .24, .92, .6, 0],
    [.42, 0, .22, .94, .62, 0],
    [.56, 0, .3, .86, .4, 1],
    [.7, 0, .3, .86, .4, 1],
    [.86, 0, .3, .86, .3, 0],
    [1, 0, .32, .84, .24, 0]
  ];
  const pose = pp => {
    const KF = mobile ? MOB : DESK;
    let i = 0; while (i < KF.length - 2 && pp > KF[i + 1][0]) i++;
    const a = KF[i], b = KF[i + 1], t = smooth(a[0], b[0], pp);
    return a.map((x, j) => mix(x, b[j], t));
  };
  const capWin = [[.2, .44], [.5, .74], [.8, 1.01]];
  // rotation qui présente la part de trois-quarts au spectateur (on voit sa tranche et le fromage filer)
  const faceCam = Math.atan2(-sDir.x, sDir.z);

  let kick = null;
  let progress = 0, target = 0, visible = true, raf = 0, last = performance.now(), clock = 0;
  let born = performance.now(), eco = false, acc = 0, cnt = 0, lowered = false, skip = false;
  const readScroll = () => {
    const r = hero.getBoundingClientRect();
    target = clamp01(-r.top / Math.max(1, r.height - innerHeight));
  };
  addEventListener('scroll', () => { readScroll(); kick && kick(); }, { passive: true });
  readScroll(); progress = target;

  const up = new Vector3(0, 1, 0);
  const A = new Vector3(), B = new Vector3(), C = new Vector3(), T = new Vector3(), N1 = new Vector3(), N2 = new Vector3(), P = new Vector3();
  const qa = new Quaternion(), qb = new Quaternion(), mR = new Matrix4(), mT = new Matrix4();
  // point de la part (repère « content », avant soulèvement) -> position actuelle (flexion + prise en main)
  const carry = (p, out) => { out.copy(p); out.y -= droopAt(p.x, p.z); return out.applyMatrix4(holder.matrix); };

  const updateCheese = (lift, gone) => {
    const on = lift > .012 && gone < 1;
    strandMesh.visible = webMesh.visible = on;
    if (!on) return;
    // fils
    anchors.forEach((st, k) => {
      carry(st.a, A); B.copy(st.a);
      const len = A.distanceTo(B);
      const fade = (1 - smooth(st.max * .72, st.max, len)) * (1 - gone);
      const thin = Math.sqrt(.04 / Math.max(len, .04));             // s'amincit en s'étirant
      for (let i = 0; i <= NSEG; i++) {
        const t = i / NSEG, bell = 4 * t * (1 - t);
        const sag = len * st.sag;
        P.lerpVectors(A, B, t); P.y -= sag * bell;                    // pend sous son poids
        P.x += (Math.sin(st.ph + t * st.tw) * st.sw + st.off.x) * bell; P.z += (Math.cos(st.ph * 1.3 + t * st.tw) * st.sw + st.off.z) * bell;
        const t2 = Math.min(1, t + .05), t1 = Math.max(0, t - .05);
        T.lerpVectors(A, B, t2); T.y -= sag * 4 * t2 * (1 - t2);
        C.lerpVectors(A, B, t1); C.y -= sag * 4 * t1 * (1 - t1);
        T.sub(C).normalize();
        N1.crossVectors(T, up); if (N1.lengthSq() < 1e-6) N1.set(1, 0, 0); N1.normalize();
        N2.crossVectors(T, N1).normalize();
        // épais aux attaches (goutte), fin au milieu
        const r = fade * (st.w * mix(1, thin * .5, Math.pow(bell, .6)) + .0009);
        for (let q = 0; q < NRAD; q++) {
          const ang = q / NRAD * TAU, cs = Math.cos(ang), sn = Math.sin(ang);
          const o = (k * VPS + i * NRAD + q) * 3;
          const nx = N1.x * cs + N2.x * sn, ny = N1.y * cs + N2.y * sn, nz = N1.z * cs + N2.z * sn;
          sPos[o] = P.x + nx * r; sPos[o + 1] = P.y + ny * r; sPos[o + 2] = P.z + nz * r;
          sNor[o] = nx; sNor[o + 1] = ny; sNor[o + 2] = nz;
        }
      }
    });
    strandGeo.attributes.position.needsUpdate = true;
    strandGeo.attributes.normal.needsUpdate = true;
    // voiles : se tendent, pendent, puis se déchirent en fibres là où ils sont le plus étirés
    wPts.forEach((p0, i) => {
      carry(p0, A); B.copy(p0);
      const len = A.distanceTo(B), tear = smooth(.03, .42, len);
      for (let j = 0; j < WV; j++) {
        const t = j / (WV - 1), bell = 4 * t * (1 - t), k = i * WV + j;
        P.lerpVectors(A, B, t); P.y -= len * .2 * bell;
        wPos[k * 3] = P.x; wPos[k * 3 + 1] = P.y; wPos[k * 3 + 2] = P.z;
        wTear[k] = Math.max(gone, Math.min(1, .3 + .7 * tear * (.35 + .75 * bell)));   // déjà effiloché en fibres
      }
    });
    webGeo.attributes.position.needsUpdate = true;
    webGeo.attributes.aTear.needsUpdate = true;
    webGeo.computeVertexNormals();
  };

  const frame = now => {
    raf = 0;
    const raw = now - last;
    const moving = Math.abs(target - progress) > .0004 || now - born < 1900;
    // à l'arrêt : 30 images/s suffisent pour la rotation lente
    if (!moving && !eco && (skip = !skip)) { if (visible && !document.hidden) raf = requestAnimationFrame(frame); return; }
    const dt = Math.min(.05, raw / 1000); last = now; if (!eco) clock += dt;

    // résolution adaptative : on garde la fluidité avant la finesse
    if (moving && now - born > 1200 && raw < 400) {
      acc += raw; cnt++;
      if (cnt >= 24) {
        const avg = acc / cnt;
        if (avg > 21 && dpr > 1) { dpr = Math.max(1, dpr - .25); lowered = true; renderer.setPixelRatio(dpr); resize(true); }
        else if (avg < 13 && dpr < DPR_MAX && !lowered) { dpr = Math.min(DPR_MAX, dpr + .25); renderer.setPixelRatio(dpr); resize(true); }
        else if (avg > 45 && dpr <= 1) eco = true;   // très lent : rendu seulement pendant le défilement
        acc = cnt = 0;
      }
    }

    progress += (target - progress) * (1 - Math.pow(.002, dt));
    const Pg = progress;
    const [, px, py, scl, tl, liftRaw] = pose(Pg);
    const intro = smooth(0, 1, (now - born) / 1800);

    root.position.set(px * halfW, py * halfH - (1 - intro) * .5, 0);
    root.scale.setScalar(scl * (mobile ? Math.min(1, halfW / 1.3) : Math.min(1.2, halfH / 1.6)) * mix(.86, 1, intro));
    topMat.bumpScale = sliceTopMat.bumpScale = D.HB * root.scale.x;
    tilt.rotation.x = tl + (1 - intro) * .45;
    tilt.rotation.z = mobile ? 0 : -.06;
    const lift = liftRaw;

    // rotation : léger balancement + rotation liée au défilement, toujours autour du point de vue de la
    // photo (l'arrière de la pizza, moins net sur la photo, reste à l'arrière), puis part vers la caméra
    const free = -1.1 + Math.sin(clock * .16) * .22 + Pg * 1.2 + (1 - intro) * .9;
    const align = smooth(.4, .54, Pg) * (1 - smooth(.72, .86, Pg));
    const goal = faceCam + (mobile ? -.5 : -.62);
    const diff = Math.atan2(Math.sin(goal - free), Math.cos(goal - free));
    spin.rotation.y = free + diff * align;

    // la part est prise par la croûte : elle monte, recule un peu, sa pointe s'affaisse et traîne
    qa.setFromAxisAngle(pitchAxis, -.3 * lift);
    qb.setFromAxisAngle(sDir, .1 * lift).multiply(qa);
    mR.makeRotationFromQuaternion(qb);
    mT.makeTranslation(-pivot.x, -pivot.y, -pivot.z);
    holder.matrix.makeTranslation(pivot.x + sDir.x * .3 * lift, pivot.y + .48 * lift, pivot.z + sDir.z * .3 * lift).multiply(mR).multiply(mT);
    holder.matrixWorldNeedsUpdate = true;
    droopU.value = .085 * lift;
    sliceShadow.position.x = sDir.x * .42 * lift; sliceShadow.position.z = sDir.z * .42 * lift;
    sliceShadow.material.opacity = .5 * Math.sin(Math.min(1, lift * 1.4) * Math.PI / 2) * (1 - lift * .45);
    sliceShadow.scale.setScalar(1 + lift * .08);
    ringSlice.material.opacity = .62 * (1 - smooth(0, .12, lift));
    updateCheese(lift, smooth(.7, .76, Pg));

    // vapeur : monte doucement au-dessus de la pizza
    const steamOn = (1 - smooth(.2, .35, Pg)) * intro;
    for (const s of steam) {
      const u = s.userData, t = (clock * u.sp + u.ph) % 1;
      s.position.set(u.x + Math.sin(t * 5 + u.ph * 9) * .08, .12 + t * 1.1, u.z);
      s.scale.setScalar(.35 + t * .7);
      s.material.opacity = Math.sin(t * Math.PI) * .07 * steamOn;
      s.visible = s.material.opacity > .002;
    }

    // texte du hero et légendes
    if (text) {
      const f = 1 - smooth(.08, .22, Pg);
      text.style.opacity = f.toFixed(3);
      text.style.transform = `translate3d(0,${(-(1 - f) * 40).toFixed(1)}px,0)`;
      text.style.pointerEvents = f < .5 ? 'none' : '';
      for (const el of textCtl) el.style.visibility = f < .01 ? 'hidden' : '';
    }
    if (hint) hint.style.display = Pg > .05 ? 'none' : '';
    caps.forEach((c, i) => {
      const [a, b] = capWin[i];
      const o = Math.min(smooth(a, a + .07, Pg), 1 - smooth(b - .06, b, Pg));
      c.style.opacity = o.toFixed(3);
      c.style.transform = `translate3d(0,${((1 - o) * 26).toFixed(1)}px,0)`;
      c.style.visibility = o < .01 ? 'hidden' : 'visible';
    });

    renderer.render(scene, camera);
    if (visible && !document.hidden && (!eco || moving)) raf = requestAnimationFrame(frame);
  };
  kick = () => { if (!raf && visible && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  new IntersectionObserver(es => { visible = es[0].isIntersecting; kick(); }).observe(hero);
  document.addEventListener('visibilitychange', kick);

  // shaders compilés en arrière-plan, puis premier rendu : la 3D remplace la photo
  const first = () => { born = last = performance.now(); frame(born); hero.classList.add('is-3d-ready'); kick(); };
  (renderer.compileAsync ? renderer.compileAsync(scene, camera).catch(() => {}) : Promise.resolve()).then(first);
}
