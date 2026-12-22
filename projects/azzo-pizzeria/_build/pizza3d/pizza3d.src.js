/*
 * AZZO PIZZERIA — pizza 3D pilotée par le défilement (hero).
 * Rendu temps réel (three.js), aucune image externe : pâte, sauce tomate,
 * fromage fondu, olives et origan sont générés en procédural.
 * Toutes les pizzas AZZO portent des olives dénoyautées et de l'origan (carte).
 *
 * Performance : géométries fusionnées (≈ 4 appels de dessin par part), pas d'ombres
 * temps réel (ombres de contact précalculées), résolution adaptative selon l'appareil,
 * rendu ralenti à l'arrêt, pause hors écran.
 *
 * Bundlé et minifié par _build/pizza3d/bundle.sh -> assets/js/pizza3d.js
 */
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, Object3D, Shape, ExtrudeGeometry,
  RingGeometry, TorusGeometry, SphereGeometry, CylinderGeometry, CircleGeometry, PlaneGeometry,
  MeshStandardMaterial, MeshBasicMaterial, SpriteMaterial, Sprite, CanvasTexture,
  DirectionalLight, HemisphereLight, PMREMGenerator, Vector3, Quaternion, Matrix4,
  SRGBColorSpace, ACESFilmicToneMapping, RepeatWrapping, DoubleSide, AdditiveBlending, MathUtils
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const hero = document.getElementById('accueil');
const canvas = document.getElementById('pizza3d');
// démarrage après le chargement de la page, quand le navigateur est libre (ne retarde pas l'affichage)
const go = () => (window.requestIdleCallback || (f => setTimeout(f, 300)))(start, { timeout: 2500 });
if (hero && canvas) (document.readyState === 'complete' ? go() : addEventListener('load', go, { once: true }));

async function start() {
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
  const mk = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

  const small = Math.min(innerWidth, innerHeight) < 700;
  const TEX = small ? 1024 : 2048;
  const BASE = small ? 512 : 1024;     // résolution du calcul « pixel par pixel »
  const N = 8;                        // parts
  const CHEESE_R = .88;
  const CRUST_R = .905, TUBE = .1, SQUASH = .74, DOUGH_T = .06;
  const step = Math.PI * 2 / N;

  /* ---------- texture du dessus : calculée dans un thread séparé (pas de blocage) ---------- */
  const baked = await bake(BASE, CHEESE_R);
  const base = mk(BASE), hgt = mk(BASE), rgh = mk(BASE);
  base.getContext('2d').putImageData(new ImageData(baked.c, BASE), 0, 0);
  hgt.getContext('2d').putImageData(new ImageData(baked.h, BASE), 0, 0);
  rgh.getContext('2d').putImageData(new ImageData(baked.r, BASE), 0, 0);
  await new Promise(r => setTimeout(r, 0));

  // 2) agrandissement lissé + détails fins à pleine résolution
  const top = mk(TEX), tc = top.getContext('2d');
  tc.imageSmoothingQuality = 'high'; tc.drawImage(base, 0, 0, TEX, TEX);
  const k = TEX / 1024, C = TEX / 2;
  const sprites = {};
  const dot = (x, y, r, col, a) => {
    let sp = sprites[col];
    if (!sp) {
      sp = sprites[col] = mk(48); const sx = sp.getContext('2d'), g = sx.createRadialGradient(24, 24, 0, 24, 24, 24);
      g.addColorStop(0, `rgba(${col},1)`); g.addColorStop(.55, `rgba(${col},.85)`); g.addColorStop(1, `rgba(${col},0)`);
      sx.fillStyle = g; sx.fillRect(0, 0, 48, 48);
    }
    tc.globalAlpha = a; tc.drawImage(sp, x - r, y - r, r * 2, r * 2); tc.globalAlpha = 1;
  };
  // petites cloques grillées (regroupées là où le fromage a doré)
  for (let i = 0; i < 5200 * (small ? .55 : 1); i++) {
    const a = R(0, 6.283), r = Math.sqrt(rnd()) * CHEESE_R * .96;
    const u = Math.cos(a) * r, v = Math.sin(a) * r;
    const wx = u * 2.6 + 1.6 * fbm(u * 1.8 + 3, v * 1.8 + 1), wy = v * 2.6 + 1.6 * fbm(u * 1.8 + 7, v * 1.8 + 5);
    if (fbm(wx * 1.7 + 20, wy * 1.7 + 3) < .36 + rnd() * .1) continue;
    const x = C + u * C, y = C + v * C, s = Math.pow(rnd(), 2) * 6 * k + 1.2 * k;
    dot(x, y, s * 2, '186,112,40', R(.35, .55));
    dot(x, y, s * 1.15, rnd() < .45 ? '92,44,14' : '132,70,24', R(.6, .9));
    if (s > 3 * k) dot(x - s * .25, y - s * .25, s * .35, '255,226,170', .35);
  }
  // reflets gras
  for (let i = 0; i < 260 * (small ? .6 : 1); i++) {
    const a = R(0, 6.283), r = Math.sqrt(rnd()) * CHEESE_R * .9;
    dot(C + Math.cos(a) * r * C, C + Math.sin(a) * r * C, R(2, 5) * k, '255,238,190', R(.12, .3));
  }
  // origan
  for (let i = 0; i < 2400 * (small ? .6 : 1); i++) {
    const a = R(0, 6.283), r = Math.sqrt(rnd()) * CHEESE_R;
    tc.save(); tc.translate(C + Math.cos(a) * r * C, C + Math.sin(a) * r * C); tc.rotate(R(0, 3.14));
    tc.fillStyle = ['#3d4a1c', '#55652a', '#2c3514', '#68763a'][(rnd() * 4) | 0];
    tc.globalAlpha = R(.55, .95);
    const s = R(1, 3) * k; tc.fillRect(-s, -s * .45, s * 2, s * .9);
    tc.restore();
  }
  const topTex = new CanvasTexture(top); topTex.colorSpace = SRGBColorSpace; topTex.anisotropy = 8;
  const hgtTex = new CanvasTexture(hgt), rghTex = new CanvasTexture(rgh);

  /* ---------- croûte : dorée, tachetée « léopard », farinée en dessous ---------- */
  const crust = mk(1024, 256), cc = crust.getContext('2d');
  let g = cc.createLinearGradient(0, 0, 0, 256);
  // v = 0 extérieur, .25 dessus, .5 intérieur, .75 dessous
  g.addColorStop(0, '#b06a2a'); g.addColorStop(.15, '#97521d'); g.addColorStop(.27, '#7f4216');
  g.addColorStop(.4, '#a05c22'); g.addColorStop(.5, '#c08040'); g.addColorStop(.62, '#d9a466');
  g.addColorStop(.75, '#e0b678'); g.addColorStop(.88, '#cf954f'); g.addColorStop(1, '#c07a34');
  cc.fillStyle = g; cc.fillRect(0, 0, 1024, 256);
  for (let i = 0; i < 1600; i++) {
    const x = R(0, 1024), y = R(6, 130);
    if (vnoise(x / 60, y / 40) < .45) continue;
    const r = R(1.5, 7), gg = cc.createRadialGradient(x, y, 0, x, y, r);
    gg.addColorStop(0, `rgba(${rnd() < .5 ? '46,20,6' : '86,40,12'},${R(.5, .9)})`); gg.addColorStop(1, 'rgba(86,40,12,0)');
    cc.fillStyle = gg; cc.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 900; i++) {
    cc.fillStyle = `rgba(255,246,226,${R(.12, .5)})`;
    cc.beginPath(); cc.arc(R(0, 1024), R(150, 250), R(.7, 2.2), 0, 7); cc.fill();
  }
  const crustTex = new CanvasTexture(crust); crustTex.colorSpace = SRGBColorSpace; crustTex.wrapS = RepeatWrapping;

  const crumb = mk(256), cr = crumb.getContext('2d');
  cr.fillStyle = '#e2c189'; cr.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 600; i++) {
    cr.fillStyle = `rgba(${rnd() < .55 ? '170,128,74' : '250,234,200'},${R(.3, .8)})`;
    cr.beginPath(); cr.ellipse(R(0, 256), R(0, 256), R(1, 5), R(.8, 3), R(0, 3), 0, 7); cr.fill();
  }
  const crumbTex = new CanvasTexture(crumb); crumbTex.colorSpace = SRGBColorSpace;
  crumbTex.wrapS = crumbTex.wrapT = RepeatWrapping; crumbTex.repeat.set(4, 4);

  // planche en ardoise sombre
  const slate = mk(512), sc = slate.getContext('2d');
  sc.fillStyle = '#1b1815'; sc.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4000; i++) {
    sc.fillStyle = `rgba(${rnd() < .5 ? '255,240,220' : '0,0,0'},${R(.015, .06)})`;
    sc.fillRect(R(0, 512), R(0, 512), R(1, 3), R(1, 3));
  }
  const slateTex = new CanvasTexture(slate); slateTex.colorSpace = SRGBColorSpace;

  // ombres de contact (dégradés flous précalculés)
  const softShadow = (draw) => { const c = mk(256), x = c.getContext('2d'); x.filter = 'blur(12px)'; draw(x); return new CanvasTexture(c); };
  const wedgeTex = softShadow(x => {
    x.fillStyle = '#000'; x.beginPath(); x.moveTo(128, 128);
    x.arc(128, 128, 104, -step / 2, step / 2); x.closePath(); x.fill();
  });
  const discTex = softShadow(x => { const gg = x.createRadialGradient(128, 128, 30, 128, 128, 116); gg.addColorStop(0, 'rgba(0,0,0,.9)'); gg.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gg; x.fillRect(0, 0, 256, 256); });

  /* ---------- matériaux ---------- */
  const cheeseMat = new MeshStandardMaterial({ map: topTex, bumpMap: hgtTex, bumpScale: 3, roughnessMap: rghTex, roughness: 1 });
  const crustMat = new MeshStandardMaterial({ map: crustTex, bumpMap: crustTex, bumpScale: 1.6, roughness: .8 });
  const crumbMat = new MeshStandardMaterial({ map: crumbTex, bumpMap: crumbTex, bumpScale: 2.5, roughness: .95, side: DoubleSide });
  const oliveMat = new MeshStandardMaterial({ color: 0x17110f, roughness: .2, metalness: 0 });
  const strandMat = new MeshStandardMaterial({ color: 0xe3b866, roughness: .4 });
  const slateMat = new MeshStandardMaterial({ map: slateTex, roughness: .72 });
  const shadowMat = t => new MeshBasicMaterial({ map: t, color: 0x000000, transparent: true, depthWrite: false, opacity: .55 });

  /* ---------- géométrie : 8 parts (géométries fusionnées) ---------- */
  const pizza = new Group();
  const slices = [];
  const olives = [];
  for (let i = 0; i < 9; i++) {
    let a, r, ok, tries = 0;
    do {
      a = R(0, Math.PI * 2); r = R(.24, .72); ok = true;
      for (const o of olives) if (Math.hypot(Math.cos(a) * r - Math.cos(o.a) * o.r, Math.sin(a) * r - Math.sin(o.a) * o.r) < .27) ok = false;
      const local = (a % step) / step; if (local < .16 || local > .84) ok = false;
    } while (!ok && ++tries < 80);
    olives.push({ a, r, rot: R(0, 3.14) });
  }
  const zAxis = new Vector3(0, 0, 1), m4 = new Matrix4(), tmp = new Object3D();

  const SHADOW_Y = -.078;  // dessus de la planche (repère pizza)
  for (let i = 0; i < N; i++) {
    const t0 = i * step, t1 = t0 + step, gap = .004;
    const slice = new Group();

    // pâte + bouts de corniche (mie) : un seul maillage
    const sh = new Shape();
    sh.moveTo(0, 0); sh.absarc(0, 0, CRUST_R, t0 + gap, t1 - gap, false); sh.lineTo(0, 0);
    const parts = [];
    const dough = new ExtrudeGeometry(sh, { depth: DOUGH_T, bevelEnabled: true, bevelThickness: .01, bevelSize: .008, bevelSegments: 2, curveSegments: small ? 14 : 22 });
    dough.translate(0, 0, -DOUGH_T - .006);
    parts.push(dough.index ? dough.toNonIndexed() : dough);
    for (const [ang, end] of [[t0 + gap, false], [t1 - gap, true]]) {
      const rd = new Vector3(Math.cos(ang), Math.sin(ang), 0), tg = new Vector3(-Math.sin(ang), Math.cos(ang), 0);
      const cap = new CircleGeometry(TUBE * .97, 16).toNonIndexed();
      cap.scale(1, SQUASH, 1);
      m4.makeBasis(end ? rd.clone().negate() : rd, zAxis, end ? tg : tg.clone().negate());
      cap.applyMatrix4(m4);
      cap.translate(rd.x * CRUST_R, rd.y * CRUST_R, -.005);
      parts.push(cap);
    }
    slice.add(new Mesh(mergeGeometries(parts), crumbMat));

    // fromage : maillage polaire, relief, raccord propre aux coupes et au bord
    const ch = new RingGeometry(.0001, CHEESE_R + .03, small ? 22 : 34, small ? 30 : 46, t0 + gap, step - gap * 2);
    const p = ch.attributes.position, uv = ch.attributes.uv;
    for (let q = 0; q < p.count; q++) {
      const x = p.getX(q), y = p.getY(q), r = Math.hypot(x, y);
      let ang = Math.atan2(y, x); if (ang < 0) ang += Math.PI * 2;
      const toCut = Math.min(Math.abs(ang - t0), Math.abs(t1 - ang)) * r;
      const edge = smooth(CHEESE_R - .05, CHEESE_R + .03, r);
      const h = (.02 + fbm(x * 3.2 + 9, y * 3.2 + 4) * .03) * smooth(0, .035, toCut);
      p.setZ(q, mix(h, -.002, edge));
      uv.setXY(q, x / 2 + .5, y / 2 + .5);
    }
    ch.computeVertexNormals();
    slice.add(new Mesh(ch, cheeseMat));

    // corniche : tore partiel bosselé
    const crg = new TorusGeometry(CRUST_R, TUBE, small ? 12 : 18, small ? 18 : 30, step - gap * 2);
    crg.rotateZ(t0 + gap);
    const cp = crg.attributes.position, cen = new Vector3(), v = new Vector3(), n = new Vector3();
    for (let q = 0; q < cp.count; q++) {
      v.set(cp.getX(q), cp.getY(q), cp.getZ(q));
      const ang = Math.atan2(v.y, v.x);
      cen.set(Math.cos(ang) * CRUST_R, Math.sin(ang) * CRUST_R, 0);
      n.copy(v).sub(cen);
      const tubeAng = Math.atan2(n.z, Math.hypot(n.x, n.y) * Math.sign(n.x * Math.cos(ang) + n.y * Math.sin(ang)));
      const lump = (fbm(ang * 5 + 3, tubeAng * 1.3 + 7) - .5) * .055 + (vnoise(ang * 22, tubeAng * 3) - .5) * .012;
      n.multiplyScalar(1 + lump / TUBE); n.z *= SQUASH;
      v.copy(cen).add(n);
      cp.setXYZ(q, v.x, v.y, v.z - .005);
    }
    crg.computeVertexNormals();
    slice.add(new Mesh(crg, crustMat));

    // olives de cette part (fusionnées)
    const og = [];
    for (const o of olives) {
      const ai = ((o.a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      if (ai < t0 || ai >= t1) continue;
      const s = new SphereGeometry(1, small ? 14 : 20, small ? 10 : 14);
      tmp.position.set(Math.cos(o.a) * o.r, Math.sin(o.a) * o.r, .036);
      tmp.rotation.set(0, 0, o.rot); tmp.scale.set(.05, .037, .03); tmp.updateMatrix();
      s.applyMatrix4(tmp.matrix); og.push(s);
    }
    if (og.length) slice.add(new Mesh(mergeGeometries(og), oliveMat));

    // passage du plan XY (construction) au plan horizontal XZ
    const holder = new Group();
    slice.rotation.x = -Math.PI / 2;
    holder.add(slice);
    const mid = t0 + step / 2;
    holder.userData = { dir: new Vector3(Math.cos(mid), 0, -Math.sin(mid)), t0, t1 };
    pizza.add(holder);
    slices.push(holder);

    // ombre de contact de la part, posée sur la planche
    const shd = new Mesh(new PlaneGeometry(2.3, 2.3), shadowMat(wedgeTex));
    shd.rotation.set(-Math.PI / 2, 0, mid);
    shd.position.y = SHADOW_Y;
    shd.renderOrder = 1;
    holder.userData.shadow = shd;
    pizza.add(shd);
  }

  // planche + ombre portée douce sous la planche
  const board = new Mesh(new CylinderGeometry(1.14, 1.15, .05, small ? 64 : 96), slateMat);
  board.position.y = SHADOW_Y - .0265;
  pizza.add(board);
  const boardShadow = new Mesh(new PlaneGeometry(3.4, 3.4), shadowMat(discTex));
  boardShadow.material.opacity = .7;
  boardShadow.rotation.x = -Math.PI / 2; boardShadow.position.y = SHADOW_Y - .06;
  pizza.add(boardShadow);

  /* ---------- fils de fromage ---------- */
  const strandGeo = new CylinderGeometry(1, 1, 1, 6, 1, true);
  const strands = [];
  for (let side = 0; side < 2; side++) for (let q = 0; q < (small ? 5 : 7); q++) {
    const m = new Mesh(strandGeo, strandMat);
    m.visible = false;
    strands.push({ m, side, r: R(.18, .8), h: R(.02, .04), max: R(.3, 1.1), w: R(.6, 1.3) });
    pizza.add(m);
  }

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
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = .9;

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
  pmrem.dispose();
  scene.environmentIntensity = .42;

  const camera = new PerspectiveCamera(30, 1, .1, 60);
  camera.position.set(0, 2.9, 5.6);
  camera.lookAt(0, 0, 0);

  const key = new DirectionalLight(0xffd6a6, 2.35); key.position.set(-3.2, 5.5, 2.6); scene.add(key);
  const rim = new DirectionalLight(0xff9a4a, 2.4); rim.position.set(3.5, 2.4, -4); scene.add(rim);
  const fill = new DirectionalLight(0xa9bdff, .3); fill.position.set(4, 1.5, 4); scene.add(fill);
  scene.add(new HemisphereLight(0xffe0bc, 0x140c06, .35));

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

  // poses clés : [progression, x (demi-largeurs), y (demi-hauteurs), échelle, inclinaison, écartement, part tirée]
  const DESK = [
    [0, .48, -.02, 1.0, .14, 0, 0],
    [.26, .34, -.04, 1.1, .6, .035, 0],
    [.42, .34, -.04, 1.1, .62, .035, 0],
    [.56, -.3, .06, 1.0, .52, .03, 1],
    [.7, -.3, .06, 1.0, .52, .03, 1],
    [.86, .42, -.03, 1.0, .26, 0, 0],
    [1, .44, -.02, .98, .22, 0, 0]
  ];
  const MOB = [
    [0, 0, .42, .74, .16, 0, 0],
    [.26, 0, .24, .92, .6, .035, 0],
    [.42, 0, .22, .94, .62, .035, 0],
    [.56, 0, .32, .84, .52, .03, 1],
    [.7, 0, .32, .84, .52, .03, 1],
    [.86, 0, .3, .86, .3, 0, 0],
    [1, 0, .32, .84, .24, 0, 0]
  ];
  const pose = pp => {
    const K = mobile ? MOB : DESK;
    let i = 0; while (i < K.length - 2 && pp > K[i + 1][0]) i++;
    const a = K[i], b = K[i + 1], t = smooth(a[0], b[0], pp);
    return a.map((x, j) => mix(x, b[j], t));
  };
  const capWin = [[.2, .44], [.5, .74], [.8, 1.01]];

  let kick = null;
  let progress = 0, target = 0, visible = true, raf = 0, last = performance.now(), clock = 0, liftIdx = 0;
  let born = performance.now(), eco = false, acc = 0, cnt = 0, lowered = false, skip = false;
  const readScroll = () => {
    const r = hero.getBoundingClientRect();
    target = clamp01(-r.top / Math.max(1, r.height - innerHeight));
  };
  addEventListener('scroll', () => { readScroll(); kick && kick(); }, { passive: true });
  readScroll(); progress = target;

  const tmpA = new Vector3(), tmpB = new Vector3(), up = new Vector3(0, 1, 0), q = new Quaternion(), dirW = new Vector3(), axis = new Vector3();
  const inv = new Matrix4();
  const strandPoint = (holder, ang, r, h, out) => { out.set(Math.cos(ang) * r, h, -Math.sin(ang) * r); return holder.localToWorld(out); };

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
    const P = progress;
    const [, px, py, sc, tl, ex, liftRaw] = pose(P);
    const intro = smooth(0, 1, (now - born) / 1800);

    root.position.set(px * halfW, py * halfH - (1 - intro) * .5, 0);
    root.scale.setScalar(sc * (mobile ? Math.min(1, halfW / 1.3) : Math.min(1.2, halfH / 1.6)) * mix(.86, 1, intro));
    tilt.rotation.x = tl + (1 - intro) * .45;
    tilt.rotation.z = mobile ? 0 : -.06;
    const lift = smooth(0, 1, liftRaw);
    spin.rotation.y = -1.1 + clock * .05 * (1 - lift) + P * 1.5 - (1 - intro) * .9;

    // part tirée : celle qui fait face à la caméra au moment où l'on commence
    if (lift < .001) {
      let best = -2;
      slices.forEach((s, i) => { dirW.copy(s.userData.dir).applyAxisAngle(up, spin.rotation.y); if (dirW.z > best) { best = dirW.z; liftIdx = i; } });
    }
    dirW.set(0, 0, 1).applyAxisAngle(up, -spin.rotation.y);
    slices.forEach((s, i) => {
      const d = s.userData.dir, shd = s.userData.shadow;
      s.position.copy(d).multiplyScalar(ex);
      s.quaternion.identity();
      let l = 0;
      if (i === liftIdx && lift > 0) {
        l = lift;
        s.position.addScaledVector(dirW, l * .55).addScaledVector(up, l * .42);
        axis.set(-d.z, 0, d.x).normalize();
        s.quaternion.setFromAxisAngle(axis, -l * .38);
      }
      shd.position.x = s.position.x; shd.position.z = s.position.z;
      shd.material.opacity = .55 * (1 - l * .65);
      shd.scale.setScalar(1 + l * .35);
    });

    // fils de fromage (repère pizza)
    pizza.updateMatrixWorld(true);
    inv.copy(pizza.matrixWorld).invert();
    const L = slices[liftIdx], prev = slices[(liftIdx + N - 1) % N], next = slices[(liftIdx + 1) % N];
    for (const st of strands) {
      if (lift < .02) { st.m.visible = false; continue; }
      const angL = st.side ? L.userData.t1 : L.userData.t0;
      strandPoint(L, angL, st.r, st.h, tmpA).applyMatrix4(inv);
      strandPoint(st.side ? next : prev, angL, st.r * mix(1, .93, lift), st.h * .6, tmpB).applyMatrix4(inv);
      const len = tmpA.distanceTo(tmpB);
      if (len > st.max || len < .004) { st.m.visible = false; continue; }
      const thin = Math.max(.003, .016 * st.w * Math.sqrt(.05 / Math.max(len, .05)) * (1 - .6 * len / st.max));
      st.m.visible = true;
      st.m.position.copy(tmpA).add(tmpB).multiplyScalar(.5);
      q.setFromUnitVectors(up, tmpB.sub(tmpA).normalize());
      st.m.quaternion.copy(q);
      st.m.scale.set(thin, len, thin);
    }

    // vapeur : monte doucement au-dessus de la pizza
    const steamOn = (1 - smooth(.2, .35, P)) * intro;
    for (const s of steam) {
      const u = s.userData, t = (clock * u.sp + u.ph) % 1;
      s.position.set(u.x + Math.sin(t * 5 + u.ph * 9) * .08, .12 + t * 1.1, u.z);
      s.scale.setScalar(.35 + t * .7);
      s.material.opacity = Math.sin(t * Math.PI) * .07 * steamOn;
      s.visible = s.material.opacity > .002;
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
    if (visible && !document.hidden && (!eco || moving)) raf = requestAnimationFrame(frame);
  };
  kick = () => { if (!raf && visible && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  new IntersectionObserver(es => { visible = es[0].isIntersecting; kick(); }).observe(hero);
  document.addEventListener('visibilitychange', kick);

  // shaders compilés en arrière-plan, puis premier rendu : la 3D remplace la photo
  const first = () => { born = last = performance.now(); frame(born); hero.classList.add('is-3d-ready'); kick(); };
  (renderer.compileAsync ? renderer.compileAsync(scene, camera).catch(() => {}) : Promise.resolve()).then(first);
}

/* Calcul pixel par pixel de la surface (sauce, nappes de fromage, gratiné, brillance).
 * Fonction autonome : exécutée dans un Web Worker (repli sur le thread principal). */
function bakeTop(B, CR) {
  const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const vn = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  const fbm = (x, y) => vn(x, y) * .5 + vn(x * 2.1, y * 2.1) * .27 + vn(x * 4.3, y * 4.3) * .15 + vn(x * 8.7, y * 8.7) * .08;
  const cl = x => x < 0 ? 0 : x > 1 ? 1 : x;
  const sm = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const out = { c: new Uint8ClampedArray(B * B * 4), h: new Uint8ClampedArray(B * B * 4), r: new Uint8ClampedArray(B * B * 4) };
  const SD = [104, 22, 8], SL = [160, 44, 18], CA = [238, 200, 124], CB = [220, 166, 80];
  const GO = [204, 136, 52], BR = [146, 78, 28], CH = [70, 34, 10], OI = [214, 112, 30];
  for (let y = 0; y < B; y++) for (let x = 0; x < B; x++) {
    const u = x / B * 2 - 1, v = y / B * 2 - 1, r = Math.hypot(u, v), o = (y * B + x) * 4;
    const wx = u * 2.6 + 1.6 * fbm(u * 1.8 + 3, v * 1.8 + 1), wy = v * 2.6 + 1.6 * fbm(u * 1.8 + 7, v * 1.8 + 5);
    const cov = fbm(wx, wy);
    const th = .25 + sm(.62, .9, r) * .2;                      // plus de sauce visible vers le bord
    const cheese = sm(th - .035, th + .035, cov) * (1 - sm(CR - .02, CR + .03, r));
    const brown = sm(.44, .62, fbm(wx * 1.7 + 20, wy * 1.7 + 3)) * cheese;
    const char = sm(.6, .74, fbm(wx * 3.6 + 40, wy * 3.6 + 9)) * brown;
    const rim = cl(1 - Math.abs(cov - th) / .07) * cheese;     // bord caramélisé des nappes
    const oil = sm(.55, .75, fbm(wx * 2.4 + 60, wy * 2.4 + 2)) * (1 - cheese * .7) * (r < CR ? 1 : 0);
    const ts = fbm(u * 9, v * 9), tc = fbm(wx * 3, wy * 3) * .8 + vn(u * 70, v * 70) * .2;
    const fine = vn(u * 90, v * 90) - .5;
    for (let i = 0; i < 3; i++) {
      let c = SD[i] + (SL[i] - SD[i]) * ts;
      let h = CA[i] + (CB[i] - CA[i]) * tc;
      h += (GO[i] - h) * (rim * .7 + brown * .45); h += (BR[i] - h) * char * .55;
      c += (h - c) * cheese; c += (OI[i] - c) * oil * .35;
      out.c[o + i] = c;
    }
    const hh = 60 + cheese * 120 + fine * 26 * cheese + brown * 40;
    const ro = 255 * cl(.62 + (.42 - .62) * cheese + brown * .18 - oil * .3);
    out.h[o] = out.h[o + 1] = out.h[o + 2] = hh;
    out.r[o] = out.r[o + 1] = out.r[o + 2] = ro;
    out.c[o + 3] = out.h[o + 3] = out.r[o + 3] = 255;
  }
  return out;
}
function bake(B, CR) {
  return new Promise(resolve => {
    try {
      const src = `self.onmessage=e=>{const o=(${bakeTop.toString()})(e.data[0],e.data[1]);postMessage(o,[o.c.buffer,o.h.buffer,o.r.buffer])}`;
      const url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
      const w = new Worker(url);
      w.onmessage = e => { resolve(e.data); w.terminate(); URL.revokeObjectURL(url); };
      w.onerror = () => { w.terminate(); resolve(bakeTop(B, CR)); };
      w.postMessage([B, CR]);
    } catch (e) { resolve(bakeTop(B, CR)); }
  });
}
