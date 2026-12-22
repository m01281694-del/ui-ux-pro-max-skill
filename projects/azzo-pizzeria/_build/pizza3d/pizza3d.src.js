/*
 * AZZO PIZZERIA — pizza 3D pilotée par le défilement (hero).
 * Rendu temps réel (three.js), aucune image externe : pâte, sauce tomate,
 * fromage fondu, olives et origan sont générés en procédural.
 * Toutes les pizzas AZZO portent des olives dénoyautées et de l'origan (carte).
 *
 * Bundlé et minifié par _build/pizza3d/bundle.sh -> assets/js/pizza3d.js
 */
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, Shape, ExtrudeGeometry,
  RingGeometry, TorusGeometry, SphereGeometry, CylinderGeometry, CircleGeometry, PlaneGeometry,
  MeshStandardMaterial, MeshPhysicalMaterial, ShadowMaterial, CanvasTexture,
  DirectionalLight, HemisphereLight, PMREMGenerator, Vector3, Quaternion,
  SRGBColorSpace, ACESFilmicToneMapping, PCFSoftShadowMap, RepeatWrapping, MathUtils
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const hero = document.getElementById('accueil');
const canvas = document.getElementById('pizza3d');
// démarrage après le chargement de la page, quand le navigateur est libre (ne retarde pas l'affichage)
const go = () => (window.requestIdleCallback || (f => setTimeout(f, 300)))(start, { timeout: 2500 });
if (hero && canvas) (document.readyState === 'complete' ? go() : addEventListener('load', go, { once: true }));

function start() {
  /* ---------- utilitaires ---------- */
  let seed = 20240917;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const R = (a, b) => a + (b - a) * rnd();
  const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const vnoise = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  const fbm = (x, y) => vnoise(x, y) * .5 + vnoise(x * 2.1, y * 2.1) * .27 + vnoise(x * 4.3, y * 4.3) * .15 + vnoise(x * 8.7, y * 8.7) * .08;
  const clamp01 = x => Math.min(1, Math.max(0, x));
  const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => a + (b - a) * t;

  const small = Math.min(innerWidth, innerHeight) < 700;
  const TEX = small ? 1024 : 2048;
  const Q = small ? .55 : 1; // densité de détails (moins de calcul sur téléphone)
  const N = 8;                     // parts
  const RAD = 1;                   // rayon de la pizza
  const CHEESE_R = .9;

  /* ---------- texture du dessus (sauce + fromage + origan) ---------- */
  const mk = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const top = mk(TEX), bump = mk(TEX);
  const tc = top.getContext('2d'), bc = bump.getContext('2d');
  const S = TEX, C = S / 2, toPx = r => r / RAD * C;

  // sauce tomate
  tc.fillStyle = '#7a1c0e'; tc.fillRect(0, 0, S, S);
  let g = tc.createRadialGradient(C, C, 0, C, C, toPx(RAD));
  g.addColorStop(0, '#b3361a'); g.addColorStop(.85, '#a52c14'); g.addColorStop(1, '#7d2210');
  tc.fillStyle = g; tc.beginPath(); tc.arc(C, C, toPx(RAD), 0, 7); tc.fill();
  for (let i = 0; i < 1400 * Q; i++) {
    const a = R(0, 6.283), r = Math.sqrt(rnd()) * RAD;
    tc.fillStyle = `rgba(${rnd() < .5 ? '70,12,4' : '205,80,34'},${R(.05, .16)})`;
    tc.beginPath(); tc.arc(C + Math.cos(a) * toPx(r), C + Math.sin(a) * toPx(r), R(2, 14) * S / 1024, 0, 7); tc.fill();
  }
  bc.fillStyle = '#3a3a3a'; bc.fillRect(0, 0, S, S);

  // fromage fondu : nappes douces
  const cheeseCols = ['236,196,118', '230,184,98', '242,208,140', '226,176,86', '238,200,124', '244,216,156'];
  const blob = (ctx, x, y, r, col, a) => {
    const gg = ctx.createRadialGradient(x, y, 0, x, y, r);
    gg.addColorStop(0, `rgba(${col},${a})`); gg.addColorStop(.62, `rgba(${col},${a * .92})`); gg.addColorStop(1, `rgba(${col},0)`);
    ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  };
  for (let i = 0; i < 2600 * Q; i++) {
    const a = R(0, 6.283), r = Math.pow(rnd(), .62) * CHEESE_R;
    if (r > CHEESE_R * .93 && rnd() < .55) continue;               // bords irréguliers : un peu de sauce visible
    const x = C + Math.cos(a) * toPx(r), y = C + Math.sin(a) * toPx(r), rr = R(14, 52) * S / 1024;
    blob(tc, x, y, rr, cheeseCols[(rnd() * cheeseCols.length) | 0], R(.55, .95));
    blob(bc, x, y, rr * 1.1, '255,255,255', R(.12, .3));
  }
  // huile / gras orangé
  for (let i = 0; i < 160; i++) {
    const a = R(0, 6.283), r = Math.sqrt(rnd()) * CHEESE_R * .95;
    blob(tc, C + Math.cos(a) * toPx(r), C + Math.sin(a) * toPx(r), R(10, 34) * S / 1024, '214,118,36', R(.22, .42));
  }
  // gratiné : cloques dorées et brunies (plus nombreuses vers le bord)
  for (let i = 0; i < 1500 * Q; i++) {
    const a = R(0, 6.283), r = mix(.08, CHEESE_R, Math.pow(rnd(), .5));
    const x = C + Math.cos(a) * toPx(r), y = C + Math.sin(a) * toPx(r), rr = R(3, 17) * S / 1024;
    const cl = fbm(Math.cos(a) * r * 3.1 + 11, Math.sin(a) * r * 3.1 + 5);
    if (cl < .46 && rnd() < .75) continue;          // gratiné par zones, pas en pois réguliers
    const dark = rnd() < .25 + cl * .4;
    tc.save(); tc.translate(x, y); tc.rotate(R(0, 3.14)); tc.scale(1, R(.45, 1));
    blob(tc, 0, 0, rr * 2.4, '200,128,52', R(.25, .45));
    blob(tc, R(-rr, rr) * .3, 0, rr, dark ? '98,50,18' : '150,84,30', R(.5, .92));
    tc.restore();
    blob(bc, x, y, rr * 1.6, '255,255,255', .35);
  }
  // dorure générale, basse fréquence (multiplication)
  const lo = mk(256), lc = lo.getContext('2d'), id = lc.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const n = fbm(x / 256 * 5 + 2, y / 256 * 5 + 8), r = Math.hypot(x - 128, y - 128) / 128;
    const k = clamp01((n - .42) * 2.2) * .55 + smooth(.55, .95, r) * .35;
    const o = (y * 256 + x) * 4;
    id.data[o] = 255 - 60 * k; id.data[o + 1] = 255 - 120 * k; id.data[o + 2] = 255 - 170 * k; id.data[o + 3] = 255;
  }
  lc.putImageData(id, 0, 0);
  tc.globalCompositeOperation = 'multiply'; tc.drawImage(lo, 0, 0, S, S); tc.globalCompositeOperation = 'source-over';
  // origan
  for (let i = 0; i < 2200 * Q; i++) {
    const a = R(0, 6.283), r = Math.sqrt(rnd()) * CHEESE_R * .97;
    const x = C + Math.cos(a) * toPx(r), y = C + Math.sin(a) * toPx(r);
    tc.save(); tc.translate(x, y); tc.rotate(R(0, 3.14));
    tc.fillStyle = ['#3d4a1c', '#55652a', '#2c3514', '#6b7a35'][(rnd() * 4) | 0];
    tc.globalAlpha = R(.6, .95);
    const s = R(1.2, 3.6) * S / 1024; tc.fillRect(-s, -s * .45, s * 2, s * .9);
    tc.restore();
  }
  // grain fin pour le relief
  bc.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6000 * Q; i++) {
    bc.fillStyle = `rgba(255,255,255,${R(.02, .07)})`;
    bc.beginPath(); bc.arc(R(0, S), R(0, S), R(1, 4) * S / 1024, 0, 7); bc.fill();
  }

  const topTex = new CanvasTexture(top); topTex.colorSpace = SRGBColorSpace; topTex.anisotropy = 8;
  const bumpTex = new CanvasTexture(bump);

  /* ---------- texture de la croûte ---------- */
  const crust = mk(1024, 256), cc = crust.getContext('2d');
  g = cc.createLinearGradient(0, 0, 0, 256);
  // v = 0 extérieur, .25 dessus, .5 intérieur, .75 dessous
  g.addColorStop(0, '#b56d2c'); g.addColorStop(.16, '#9a5420'); g.addColorStop(.27, '#7e3f16');
  g.addColorStop(.4, '#a8621f'); g.addColorStop(.5, '#c4843c'); g.addColorStop(.62, '#d6a060');
  g.addColorStop(.75, '#ddb070'); g.addColorStop(.88, '#c98c45'); g.addColorStop(1, '#b56d2c');
  cc.fillStyle = g; cc.fillRect(0, 0, 1024, 256);
  for (let i = 0; i < 900; i++) {
    const y = R(10, 120), x = R(0, 1024);
    const gg = cc.createRadialGradient(x, y, 0, x, y, R(4, 18));
    gg.addColorStop(0, `rgba(${rnd() < .45 ? '70,32,10' : '118,60,22'},${R(.4, .85)})`); gg.addColorStop(1, 'rgba(140,78,30,0)');
    cc.fillStyle = gg; cc.fillRect(x - 20, y - 20, 40, 40);
  }
  for (let i = 0; i < 700; i++) { // farine
    cc.fillStyle = `rgba(255,246,226,${R(.1, .45)})`;
    cc.beginPath(); cc.arc(R(0, 1024), R(140, 250), R(.8, 2.4), 0, 7); cc.fill();
  }
  const crustTex = new CanvasTexture(crust); crustTex.colorSpace = SRGBColorSpace; crustTex.wrapS = RepeatWrapping;

  const crumb = mk(256), cr = crumb.getContext('2d');
  cr.fillStyle = '#e4c48c'; cr.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 500; i++) {
    cr.fillStyle = `rgba(${rnd() < .5 ? '196,160,104' : '252,238,210'},${R(.3, .8)})`;
    cr.beginPath(); cr.ellipse(R(0, 256), R(0, 256), R(1, 5), R(1, 3), R(0, 3), 0, 7); cr.fill();
  }
  const crumbTex = new CanvasTexture(crumb); crumbTex.colorSpace = SRGBColorSpace;
  crumbTex.wrapS = crumbTex.wrapT = RepeatWrapping; crumbTex.repeat.set(3, 3);

  /* ---------- matériaux ---------- */
  const cheeseMat = new MeshPhysicalMaterial({
    map: topTex, bumpMap: bumpTex, bumpScale: 2.6, roughness: .5,
    clearcoat: .35, clearcoatRoughness: .42, sheen: .25, sheenColor: 0xffd28a, sheenRoughness: .6
  });
  const crustMat = new MeshStandardMaterial({ map: crustTex, bumpMap: crustTex, bumpScale: 1.4, roughness: .78 });
  const crumbMat = new MeshStandardMaterial({ map: crumbTex, bumpMap: crumbTex, bumpScale: 2, roughness: .95 });
  const oliveMat = new MeshPhysicalMaterial({ color: 0x14100e, roughness: .22, clearcoat: .8, clearcoatRoughness: .2 });
  const strandMat = new MeshPhysicalMaterial({ color: 0xf0cf8a, roughness: .42, clearcoat: .3, sheen: .5, sheenColor: 0xfff0c8 });

  /* ---------- géométrie : 8 parts ---------- */
  const pizza = new Group();
  const slices = [];
  const step = Math.PI * 2 / N;
  const CRUST_R = .915, TUBE = .1, SQUASH = .78, DOUGH_T = .07;

  // olives (dénoyautées) réparties sur la pizza
  const olives = [];
  for (let i = 0; i < 9; i++) {
    let a, r, ok, tries = 0;
    do {
      a = R(0, Math.PI * 2); r = R(.22, .74); ok = true;
      for (const o of olives) if (Math.hypot(Math.cos(a) * r - Math.cos(o.a) * o.r, Math.sin(a) * r - Math.sin(o.a) * o.r) < .26) ok = false;
      const local = (a % step) / step; if (local < .14 || local > .86) ok = false; // pas sur une coupe
    } while (!ok && ++tries < 80);
    olives.push({ a, r, rot: R(0, 3.14) });
  }
  const oliveGeo = new SphereGeometry(1, 24, 16);

  for (let i = 0; i < N; i++) {
    const t0 = i * step, t1 = t0 + step, gap = .004;
    const slice = new Group();

    // pâte (épaisseur, visible sur les coupes)
    const sh = new Shape();
    sh.moveTo(0, 0);
    sh.absarc(0, 0, CRUST_R, t0 + gap, t1 - gap, false);
    sh.lineTo(0, 0);
    const dough = new ExtrudeGeometry(sh, { depth: DOUGH_T, bevelEnabled: true, bevelThickness: .012, bevelSize: .01, bevelSegments: 2, curveSegments: 24 });
    dough.translate(0, 0, -DOUGH_T - .006);
    const doughMesh = new Mesh(dough, crumbMat);
    slice.add(doughMesh);

    // fromage : maillage polaire dense, relief irrégulier
    const ch = new RingGeometry(.0001, CHEESE_R + .02, small ? 28 : 44, small ? 34 : 54, t0 + gap, step - gap * 2);
    const p = ch.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const x = p.getX(k), y = p.getY(k), r = Math.hypot(x, y);
      const edge = smooth(CHEESE_R - .06, CHEESE_R + .02, r);
      const h = .018 + fbm(x * 3.2 + 9, y * 3.2 + 4) * .035 + vnoise(x * 14, y * 14) * .008;
      p.setZ(k, mix(h, -.004, edge));
    }
    ch.computeVertexNormals();
    const cheese = new Mesh(ch, cheeseMat);
    slice.add(cheese);

    // bord (corniche) : tore partiel bosselé
    const cr = new TorusGeometry(CRUST_R, TUBE, small ? 14 : 20, small ? 22 : 36, step - gap * 2);
    cr.rotateZ(t0 + gap);
    const cp = cr.attributes.position, cen = new Vector3(), v = new Vector3();
    for (let k = 0; k < cp.count; k++) {
      v.set(cp.getX(k), cp.getY(k), cp.getZ(k));
      const ang = Math.atan2(v.y, v.x);
      cen.set(Math.cos(ang) * CRUST_R, Math.sin(ang) * CRUST_R, 0);
      const n = v.clone().sub(cen);
      const tubeAng = Math.atan2(n.z, n.length() * Math.sign(n.x * Math.cos(ang) + n.y * Math.sin(ang)));
      const lump = (fbm(ang * 5 + 3, tubeAng * 1.3 + 7) - .5) * .05 + (vnoise(ang * 22, tubeAng * 3) - .5) * .012;
      n.multiplyScalar(1 + lump / TUBE);
      n.z *= SQUASH;
      v.copy(cen).add(n);
      cp.setXYZ(k, v.x, v.y, v.z - .005);
    }
    cr.computeVertexNormals();
    const crustMesh = new Mesh(cr, crustMat);
    slice.add(crustMesh);

    // bouts de corniche (mie visible à la coupe)
    for (const [ang, flip] of [[t0 + gap, 1], [t1 - gap, -1]]) {
      const cap = new Mesh(new CircleGeometry(TUBE * .96, 18), crumbMat);
      cap.scale.set(1, SQUASH, 1);
      cap.position.set(Math.cos(ang) * CRUST_R, Math.sin(ang) * CRUST_R, -.005);
      cap.rotation.set(Math.PI / 2, 0, 0);
      cap.rotateOnWorldAxis(new Vector3(0, 0, 1), ang + (flip > 0 ? Math.PI : 0));
      // le disque est dans le plan XZ local : on l'oriente dans le plan de coupe
      slice.add(cap);
    }

    // olives de cette part
    for (const o of olives) {
      const ai = ((o.a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      if (ai < t0 || ai >= t1) continue;
      const ol = new Mesh(oliveGeo, oliveMat);
      ol.scale.set(.052, .04, .034);
      ol.position.set(Math.cos(o.a) * o.r, Math.sin(o.a) * o.r, .038);
      ol.rotation.z = o.rot;
      slice.add(ol);
    }

    slice.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });

    // passage du plan XY (construction) au plan horizontal XZ
    const holder = new Group();
    slice.rotation.x = -Math.PI / 2;
    holder.add(slice);
    const mid = t0 + step / 2;
    holder.userData = { dir: new Vector3(Math.cos(mid), 0, -Math.sin(mid)), t0, t1 };
    pizza.add(holder);
    slices.push(holder);
  }

  /* ---------- fils de fromage entre la part soulevée et ses voisines ---------- */
  const strandGeo = new CylinderGeometry(1, 1, 1, 8, 1, true);
  const strands = [];
  for (let side = 0; side < 2; side++) for (let k = 0; k < (small ? 5 : 8); k++) {
    const m = new Mesh(strandGeo, strandMat);
    m.visible = false; m.castShadow = true;
    strands.push({ m, side, r: R(.16, .82), h: R(.02, .045), max: R(.35, 1.25), w: R(.6, 1.3) });
  }

  /* ---------- scène ---------- */
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.75 : 2));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = .92;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
  scene.environmentIntensity = .32;

  const camera = new PerspectiveCamera(30, 1, .1, 60);
  camera.position.set(0, 2.9, 5.6);
  camera.lookAt(0, 0, 0);

  const key = new DirectionalLight(0xffd3a0, 2.8);
  key.position.set(-3.2, 5.5, 2.6);
  key.castShadow = true;
  key.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -2.6, right: 2.6, top: 2.6, bottom: -2.6, near: .5, far: 14 });
  key.shadow.bias = -.0004; key.shadow.normalBias = .02; key.shadow.radius = 5;
  scene.add(key);
  const rim = new DirectionalLight(0xff9a4a, 2.2); rim.position.set(3.5, 2.2, -4); scene.add(rim);
  const fill = new DirectionalLight(0x9fb7ff, .35); fill.position.set(4, 1.5, 4); scene.add(fill);
  scene.add(new HemisphereLight(0xffe0bc, 0x140c06, .3));

  const root = new Group(), tilt = new Group(), spin = new Group();
  root.add(tilt); tilt.add(spin); spin.add(pizza);
  scene.add(root);

  const ground = new Mesh(new PlaneGeometry(9, 9), new ShadowMaterial({ opacity: .5 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -.2; ground.receiveShadow = true;
  root.add(ground);

  /* ---------- mise en page / défilement ---------- */
  const caps = [...hero.querySelectorAll('[data-cap]')];
  const text = hero.querySelector('.hero__text');
  const hint = hero.querySelector('.scroll-hint');
  const textCtl = text ? [...text.querySelectorAll('.hero__ctas, .hours-chip')] : [];
  let W = 1, H = 1, halfW = 1, halfH = 1, mobile = false;
  const resize = () => {
    W = canvas.clientWidth; H = canvas.clientHeight;
    renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.updateProjectionMatrix();
    const d = camera.position.length();
    halfH = Math.tan(MathUtils.degToRad(camera.fov / 2)) * d; halfW = halfH * camera.aspect;
    mobile = W / H < .9;
  };
  resize();
  addEventListener('resize', resize);

  // poses clés : [progression, x (en demi-largeurs), y (en demi-hauteurs), échelle, inclinaison, éclatement, part soulevée]
  const DESK = [
    [0, .5, -.02, 1.0, .1, 0, 0],
    [.26, .36, -.06, 1.06, .5, .1, 0],
    [.4, .36, -.08, 1.06, .52, .12, 0],
    [.56, -.3, .1, .98, .5, .08, 1],
    [.68, -.3, .1, .98, .5, .08, 1],
    [.84, .4, -.04, 1.0, .28, .02, 0],
    [1, .44, -.02, .98, .22, 0, 0]
  ];
  const MOB = [
    [0, 0, .42, .74, .14, 0, 0],
    [.26, 0, .24, .92, .54, .1, 0],
    [.4, 0, .22, .94, .56, .12, 0],
    [.56, 0, .32, .84, .5, .08, 1],
    [.68, 0, .32, .84, .5, .08, 1],
    [.84, 0, .3, .86, .3, .02, 0],
    [1, 0, .32, .84, .24, 0, 0]
  ];
  const pose = p => {
    const K = mobile ? MOB : DESK;
    let i = 0; while (i < K.length - 2 && p > K[i + 1][0]) i++;
    const a = K[i], b = K[i + 1], t = smooth(a[0], b[0], p);
    return a.map((v, j) => mix(v, b[j], t));
  };
  const capWin = [[.2, .44], [.5, .74], [.8, 1.01]];

  let kick = null;
  let progress = 0, target = 0, visible = true, raf = 0, last = performance.now(), clock = 0, liftIdx = 0;
  let born = performance.now(), eco = false, slowSum = 0, slowN = 0;
  const readScroll = () => {
    const r = hero.getBoundingClientRect();
    const span = Math.max(1, r.height - innerHeight);
    target = clamp01(-r.top / span);
  };
  addEventListener('scroll', () => { readScroll(); kick && kick(); }, { passive: true });
  readScroll(); progress = target;

  const tmpA = new Vector3(), tmpB = new Vector3(), up = new Vector3(0, 1, 0), q = new Quaternion(), dirW = new Vector3();
  const strandPoint = (holder, ang, r, h, out) => {
    out.set(Math.cos(ang) * r, h, -Math.sin(ang) * r);
    return holder.localToWorld(out);
  };

  const frame = now => {
    raf = 0;
    const raw = now - last;
    const dt = Math.min(.05, raw / 1000); last = now; if (!eco) clock += dt;
    // appareil lent (pas de GPU) : résolution réduite, rendu uniquement pendant le défilement
    if (!eco && now - born > 400 && raw < 4000) {
      slowSum += raw; slowN++;
      if (slowN >= 4) {
        if (slowSum / slowN > 50) { eco = true; born = now - 5000; renderer.setPixelRatio(1); resize(); }
        slowSum = slowN = 0;
      }
    }
    progress += (target - progress) * (1 - Math.pow(.0009, dt)); // lissage
    const P = progress;
    const [, px, py, sc, tl, ex, liftRaw] = pose(P);
    const intro = smooth(0, 1, (now - born) / 1700);

    root.position.set(px * halfW, py * halfH - (1 - intro) * .6, 0);
    root.scale.setScalar(sc * (mobile ? Math.min(1, halfW / 1.25) : Math.min(1.25, halfH / 1.55)) * mix(.82, 1, intro));
    tilt.rotation.x = tl + (1 - intro) * .5;
    tilt.rotation.z = mobile ? 0 : -.08;
    const lift = smooth(0, 1, liftRaw);
    spin.rotation.y = -1.1 + clock * .08 * (1 - lift * .85) + P * 3.4 + (1 - intro) * -1.2;

    // part à soulever : celle qui fait face à la caméra au moment où l'on commence
    if (lift < .001) {
      let best = -2;
      slices.forEach((s, i) => {
        dirW.copy(s.userData.dir).applyAxisAngle(up, spin.rotation.y);
        if (dirW.z > best) { best = dirW.z; liftIdx = i; }
      });
    }

    slices.forEach((s, i) => {
      const d = s.userData.dir;
      s.position.copy(d).multiplyScalar(ex);
      s.rotation.set(0, 0, 0);
      if (i === liftIdx && lift > 0) {
        // sortie vers la caméra (repère monde -> repère pizza), puis montée et bascule
        dirW.set(0, 0, 1).applyAxisAngle(up, -spin.rotation.y);
        s.position.addScaledVector(dirW, lift * .62).addScaledVector(up, lift * .46);
        const axis = new Vector3(-d.z, 0, d.x).normalize();
        s.quaternion.setFromAxisAngle(axis, -lift * .42);
      }
    });

    // fils de fromage
    scene.updateMatrixWorld();
    const L = slices[liftIdx], prev = slices[(liftIdx + N - 1) % N], next = slices[(liftIdx + 1) % N];
    for (const st of strands) {
      if (lift < .02) { st.m.visible = false; continue; }
      const angL = st.side ? L.userData.t1 : L.userData.t0;
      strandPoint(L, angL, st.r, st.h, tmpA);
      strandPoint(st.side ? next : prev, angL, st.r * mix(1, .92, lift), st.h * .6, tmpB);
      const len = tmpA.distanceTo(tmpB);
      const lim = st.max * root.scale.x;
      if (len > lim || len < .004) { st.m.visible = false; continue; }
      const thin = Math.max(.003, .02 * st.w * Math.sqrt(.05 / Math.max(len, .05)) * (1 - .6 * len / lim)) * root.scale.x;
      st.m.visible = true;
      st.m.position.copy(tmpA).add(tmpB).multiplyScalar(.5);
      q.setFromUnitVectors(up, tmpB.sub(tmpA).normalize());
      st.m.quaternion.copy(q);
      st.m.scale.set(thin, len, thin);
    }

    // texte du hero et légendes
    if (text) {
      const f = 1 - smooth(.08, .22, P);
      text.style.opacity = f.toFixed(3);
      text.style.transform = `translate3d(0,${(-(1 - f) * 40).toFixed(1)}px,0)`;
      text.style.pointerEvents = f < .5 ? 'none' : '';
      for (const el of textCtl) el.style.visibility = f < .01 ? 'hidden' : '';
    }
    if (hint) hint.style.display = P > .05 ? 'none' : '';
    caps.forEach((c, i) => {
      const [a, b] = capWin[i];
      const o = Math.min(smooth(a, a + .07, P), 1 - smooth(b - .06, b, P));
      c.style.opacity = o.toFixed(3);
      c.style.transform = `translate3d(0,${((1 - o) * 26).toFixed(1)}px,0)`;
      c.style.visibility = o < .01 ? 'hidden' : 'visible';
    });

    renderer.render(scene, camera);
    const busy = !eco || Math.abs(target - progress) > .0004 || now - born < 1800;
    if (visible && !document.hidden && busy) raf = requestAnimationFrame(frame);
  };
  kick = () => { if (!raf && visible && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  new IntersectionObserver(es => { visible = es[0].isIntersecting; kick(); }).observe(hero);
  document.addEventListener('visibilitychange', kick);

  // shaders compilés en arrière-plan, puis premier rendu : la 3D remplace la photo
  const first = () => { born = last = performance.now(); frame(born); hero.classList.add('is-3d-ready'); kick(); };
  (renderer.compileAsync ? renderer.compileAsync(scene, camera).catch(() => {}) : Promise.resolve()).then(first);
}
