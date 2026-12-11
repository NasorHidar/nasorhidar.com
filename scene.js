/**
 * scene.js — cel-shaded (toon) anime world for the portfolio.
 *
 * Shared world: gradient anime sky with sun/moon + stars, drifting toon clouds,
 * falling sakura petals, twinkling sparkles, day/night transition.
 * Per-page set pieces (picked via <body data-scene="...">):
 *   home         → floating sakura island, torii gate, lantern + a waving chibi Nasor
 *   projects     → five mini sky-islands, one per project
 *   open-source  → giant torii gate + git-branch ribbons + rising paper lanterns
 *   achievements → golden trophy, gyroscope rings, orbiting stars, fireworks
 *
 * Every set piece is anchored to the page's `.hero-visual` element so it scrolls
 * away with the page naturally, in true perspective.
 */
import * as THREE from 'three';
import { mergeVertices } from './vendor/BufferGeometryUtils.js';

const canvas = document.getElementById('stage');
const sceneType = document.body.dataset.scene || 'home';
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isMobile = innerWidth < 760 || matchMedia('(pointer: coarse)').matches;
const rand = (a, b) => a + Math.random() * (b - a);
const lerp = THREE.MathUtils.lerp;

/* ───────────────────────── palettes (day ↔ night) ───────────────────────── */
const PAL = {
  day:   { top: 0x5fb0ff, mid: 0xc4bcff, bot: 0xffc9e0, fog: 0xf3cdea, sun: 0xfff3c8, hemiSky: 0xffffff, hemiGround: 0xffb9dc, key: 0xfff0d4, cloud: 0xffffff, cloudEm: 0xffe3f1, hemiI: 2.4, keyI: 2.6 },
  night: { top: 0x0b0836, mid: 0x3b2b8e, bot: 0x9a4aa0, fog: 0x4a2f94, sun: 0xeae6ff, hemiSky: 0x9aa8ff, hemiGround: 0x7a45a8, key: 0xaebcff, cloud: 0xb7a8ff, cloudEm: 0x3c2f86, hemiI: 1.6, keyI: 1.4 }
};
const cur = {};
for (const k of ['top', 'mid', 'bot', 'fog', 'sun', 'hemiSky', 'hemiGround', 'key', 'cloud', 'cloudEm']) cur[k] = new THREE.Color(PAL.day[k]);
let night = document.documentElement.dataset.theme === 'night' ? 1 : 0;
let nightTarget = night;
addEventListener('themechange', e => { nightTarget = e.detail.night ? 1 : 0; });

/* ───────────────────────── renderer / scene / camera ───────────────────────── */
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: !isMobile, alpha: false, powerPreference: 'high-performance' });
} catch (err) {
  console.warn('WebGL unavailable — falling back to CSS sky.', err);
  document.documentElement.classList.add('no-webgl');
  throw err;
}
renderer.setPixelRatio(Math.min(devicePixelRatio, isMobile ? 1.5 : 1.75));
renderer.toneMapping = THREE.NoToneMapping;
renderer.setClearColor(0xc4bcff);

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(cur.fog.clone(), 24, 70);
const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.1, 400);
camera.position.set(0, 0, 16);

const hemi = new THREE.HemisphereLight(PAL.day.hemiSky, PAL.day.hemiGround, PAL.day.hemiI);
const key = new THREE.DirectionalLight(PAL.day.key, PAL.day.keyI);
key.position.set(-6, 9, 8);
scene.add(hemi, key);

/* ───────────────────────── toon helpers ───────────────────────── */
const GRAD = new THREE.DataTexture(new Uint8Array([120, 190, 255]), 3, 1, THREE.RedFormat);
GRAD.minFilter = GRAD.magFilter = THREE.NearestFilter; GRAD.needsUpdate = true;

const toonCache = new Map();
function toon(color, opts = {}) {
  const id = color + JSON.stringify(opts);
  if (!toonCache.has(id)) toonCache.set(id, new THREE.MeshToonMaterial({ color, gradientMap: GRAD, ...opts }));
  return toonCache.get(id);
}
const INK = new THREE.Color(0x2a1f4d);
const outlineMats = new Map();
function outlineMat(t) {
  const k = t.toFixed(4);
  if (!outlineMats.has(k)) outlineMats.set(k, new THREE.ShaderMaterial({
    uniforms: { uThick: { value: t }, uColor: { value: INK } },
    vertexShader: 'uniform float uThick; void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position + normal * uThick, 1.0); }',
    fragmentShader: 'uniform vec3 uColor; void main(){ gl_FragColor = vec4(uColor, 1.0);\n#include <colorspace_fragment>\n}',
    side: THREE.BackSide
  }));
  return outlineMats.get(k);
}
const hullCache = new Map();
function hullGeo(g) {
  if (!hullCache.has(g)) {
    const b = new THREE.BufferGeometry();
    b.setAttribute('position', g.attributes.position.clone());
    if (g.index) b.setIndex(g.index.clone());
    const h = mergeVertices(b, 1e-4); h.computeVertexNormals();
    hullCache.set(g, h);
  }
  return hullCache.get(g);
}
/** build a toon mesh with optional inverted-hull ink outline `o` (parent units) */
function mk(geo, color, { o = 0.04, pos, rot, scl, flat = false, mat } = {}) {
  if (flat) { geo = geo.toNonIndexed(); geo.computeVertexNormals(); } // faceted look
  const m = new THREE.Mesh(geo, mat || toon(color));
  if (pos) m.position.set(...pos);
  if (rot) m.rotation.set(...rot);
  let s = 1;
  if (scl) { const a = Array.isArray(scl) ? scl : [scl, scl, scl]; m.scale.set(...a); s = (a[0] + a[1] + a[2]) / 3; }
  if (o > 0) m.add(new THREE.Mesh(hullGeo(geo), outlineMat(o / s)));
  return m;
}
const G = {
  sphere: new THREE.SphereGeometry(1, 24, 16),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 20),
  cone: new THREE.ConeGeometry(1, 1, 16),
  box: new THREE.BoxGeometry(1, 1, 1),
  torus: (r, t, arc = Math.PI * 2) => new THREE.TorusGeometry(r, t, 10, 28, arc)
};
const group = (...kids) => { const g = new THREE.Group(); kids.forEach(k => g.add(k)); return g; };
const glowMats = []; // materials that glow brighter at night
function glow(color, base = 0.5) {
  const m = new THREE.MeshToonMaterial({ color, gradientMap: GRAD, emissive: color, emissiveIntensity: base });
  m.userData.base = base; glowMats.push(m); return m;
}

/* ───────────────────────── sky dome ───────────────────────── */
const skyMat = new THREE.ShaderMaterial({
  depthWrite: false, depthTest: false, side: THREE.BackSide, fog: false,
  uniforms: {
    uTop: { value: cur.top }, uMid: { value: cur.mid }, uBot: { value: cur.bot }, uSun: { value: cur.sun },
    uSunDir: { value: new THREE.Vector3(-0.5, 0.2, -0.84).normalize() }, uNight: { value: 0 }, uTime: { value: 0 }, uShift: { value: 0 }
  },
  vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `
    uniform vec3 uTop, uMid, uBot, uSun, uSunDir; uniform float uNight, uTime, uShift; varying vec3 vDir;
    float hash(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    void main(){
      vec3 d = normalize(vDir); float h = d.y + uShift;
      vec3 col = mix(uBot, uMid, smoothstep(-0.34, 0.02, h));
      col = mix(col, uTop, smoothstep(0.0, 0.36, h));
      float band = floor((h + 1.0) * 14.0) / 14.0;            /* subtle cel banding */
      col = mix(col, col * (0.97 + 0.06 * fract(band * 3.1)), 0.5);
      vec3 sd = normalize(uSunDir + vec3(0.0, uShift * 0.9, 0.0));
      float dd = dot(d, sd);
      float disc = smoothstep(0.9972, 0.9980, dd);
      float halo = pow(max(dd, 0.0), 90.0) * 0.55 + pow(max(dd, 0.0), 10.0) * 0.22;
      col += uSun * halo; col = mix(col, uSun, disc);
      if (uNight > 0.01) {
        vec3 q = floor(d * 170.0); float s = hash(q);
        float tw = 0.55 + 0.45 * sin(uTime * 2.2 + s * 60.0);
        float sr = length(fract(d * 170.0) - 0.5);
        col += vec3(step(0.9945, s) * tw * smoothstep(0.34, 0.04, sr)) * uNight * smoothstep(-0.1, 0.35, h);
      }
      gl_FragColor = vec4(col, 1.0);
      #include <colorspace_fragment>
    }`
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(200, 32, 16), skyMat);
sky.renderOrder = -10; sky.frustumCulled = false;
scene.add(sky);

/* ───────────────────────── clouds ───────────────────────── */
const cloudMat = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: GRAD, emissive: 0xffe3f1, emissiveIntensity: 0.55 });
function makeCloud(w = 1) {
  const g = new THREE.Group();
  const n = 5 + ((Math.random() * 3) | 0);
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), r = (0.9 + Math.sin(t * Math.PI) * 0.9) * rand(0.8, 1.15);
    const s = new THREE.Mesh(G.sphere, cloudMat);
    s.scale.set(r, r * 0.82, r * 0.9);
    s.position.set((t - 0.5) * 4.6 * w, r * 0.55 - 0.3 + rand(-0.1, 0.2), rand(-0.4, 0.4));
    g.add(s);
  }
  return g;
}
const clouds = [];
const cloudCount = isMobile ? 9 : 15;
for (let i = 0; i < cloudCount; i++) {
  const c = makeCloud(rand(0.8, 1.5));
  const far = Math.random();
  const z = -8 - far * 40;
  const s = 0.75 + (-z) * 0.045;
  c.scale.setScalar(s);
  c.position.set(rand(-60, 60), rand(-13, 11) * (0.7 + far * 0.9), z);
  c.userData.speed = rand(0.12, 0.4) * (0.5 + far);
  scene.add(c); clouds.push(c);
}
const seaClouds = [];
for (let i = 0; i < 9; i++) { // foreground cloud sea along the bottom of the viewport
  const c = makeCloud(rand(1.4, 2.2));
  c.scale.setScalar(rand(1.1, 1.7));
  c.position.set(-34 + i * 8.5 + rand(-2, 2), -9.4 + rand(-0.6, 0.6), rand(-6, 2));
  c.userData.speed = rand(0.05, 0.12); c.userData.sea = true;
  scene.add(c); clouds.push(c); seaClouds.push(c);
}

/* ───────────────────────── sakura petals ───────────────────────── */
const PETALS = isMobile ? 45 : 110;
const petalShape = new THREE.Shape();
petalShape.moveTo(0, -0.5); petalShape.bezierCurveTo(0.55, -0.2, 0.5, 0.45, 0.12, 0.5); petalShape.lineTo(0, 0.37);
petalShape.lineTo(-0.12, 0.5); petalShape.bezierCurveTo(-0.5, 0.45, -0.55, -0.2, 0, -0.5);
const petalGeo = new THREE.ShapeGeometry(petalShape, 6); petalGeo.scale(0.34, 0.34, 0.34);
const petalMesh = new THREE.InstancedMesh(petalGeo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, fog: false }), PETALS);
const petalCols = [0xffb3d3, 0xff95c2, 0xffcfe3, 0xffffff, 0xff7eb6].map(c => new THREE.Color(c));
const petals = Array.from({ length: PETALS }, (_, i) => {
  petalMesh.setColorAt(i, petalCols[(Math.random() * petalCols.length) | 0]);
  return { x: rand(-17, 17), y: rand(-10, 10), z: rand(-10, 9), vy: rand(0.35, 0.95), ph: rand(0, 6.28), rs: rand(0.6, 2.2), sc: rand(0.7, 1.5) };
});
petalMesh.frustumCulled = false;
scene.add(petalMesh);
const dummy = new THREE.Object3D();

/* ───────────────────────── sparkles ───────────────────────── */
const SP = isMobile ? 40 : 90;
const spPos = new Float32Array(SP * 3), spPh = new Float32Array(SP), spSz = new Float32Array(SP);
for (let i = 0; i < SP; i++) { spPos.set([rand(-16, 16), rand(-9, 9), rand(-8, 7)], i * 3); spPh[i] = rand(0, 6.28); spSz[i] = rand(14, 38); }
const spGeo = new THREE.BufferGeometry();
spGeo.setAttribute('position', new THREE.BufferAttribute(spPos, 3));
spGeo.setAttribute('aPh', new THREE.BufferAttribute(spPh, 1));
spGeo.setAttribute('aSz', new THREE.BufferAttribute(spSz, 1));
const spMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
  uniforms: { uTime: { value: 0 }, uCol: { value: new THREE.Color(0xfff3b0) }, uPx: { value: renderer.getPixelRatio() } },
  vertexShader: `attribute float aPh; attribute float aSz; uniform float uTime, uPx; varying float vA;
    void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
      vA = pow(0.5 + 0.5 * sin(uTime * 1.6 + aPh * 5.0), 3.0); gl_PointSize = aSz * uPx * (10.0 / -mv.z); }`,
  fragmentShader: `uniform vec3 uCol; varying float vA;
    void main(){ vec2 p = gl_PointCoord - 0.5; float r = length(p);
      float glow = smoothstep(0.5, 0.0, r) * 0.45; float cr = smoothstep(0.05, 0.0, min(abs(p.x), abs(p.y))) * smoothstep(0.5, 0.05, r);
      float a = (glow + cr) * vA; gl_FragColor = vec4(uCol, a);
#include <colorspace_fragment>
    }`
});
const sparkles = new THREE.Points(spGeo, spMat); sparkles.frustumCulled = false; scene.add(sparkles);

/* ───────────────────────── reusable builders ───────────────────────── */
function makeTorii(scale = 1, red = 0xff4d5e) {
  const g = new THREE.Group();
  const post = x => mk(G.cyl, red, { pos: [x, 1.25, 0], scl: [0.15, 2.5, 0.15], o: 0.035 });
  g.add(post(-1.05), post(1.05));
  g.add(mk(G.box, red, { pos: [0, 2.2, 0], scl: [2.9, 0.2, 0.3], o: 0.04 }));                // nuki-ish upper beam
  g.add(mk(G.box, 0x2a1f4d, { pos: [0, 2.55, 0], scl: [3.5, 0.2, 0.42], rot: [0, 0, 0], o: 0.035 })); // kasagi cap
  g.add(mk(G.box, red, { pos: [0, 1.7, 0], scl: [2.1, 0.13, 0.2], o: 0.03 }));
  g.add(mk(G.box, 0x2a1f4d, { pos: [0, 2.35, 0], scl: [0.35, 0.22, 0.34], o: 0.03 }));
  [-1.05, 1.05].forEach(x => g.add(mk(G.cyl, 0x2a1f4d, { pos: [x, 0.08, 0], scl: [0.22, 0.16, 0.22], o: 0.03 })));
  g.scale.setScalar(scale);
  return g;
}
function makeIslandBase(r = 3.2, depth = 3.4, grass = 0x93e58f, rock = 0xb3a4e8) {
  const g = new THREE.Group();
  g.add(mk(G.cyl, grass, { pos: [0, -0.28, 0], scl: [r, 0.56, r], o: 0.05 }));
  g.add(mk(G.cyl, 0xcf966f, { pos: [0, -0.84, 0], scl: [r * 0.97, 0.56, r * 0.97], o: 0.05 }));
  const cone = mk(new THREE.ConeGeometry(1, 1, 9), rock, { pos: [0, -1.12 - depth / 2, 0], rot: [Math.PI, 0.3, 0], scl: [r * 0.88, depth, r * 0.88], flat: true, o: 0.05 });
  g.add(cone);
  return g;
}
function grassTufts(g, r, n) {
  for (let i = 0; i < n; i++) {
    const a = rand(0, 6.28), d = r * rand(0.55, 0.95);
    g.add(mk(G.cone, 0x6bd56e, { pos: [Math.cos(a) * d, 0.17, Math.sin(a) * d], scl: [0.09, 0.34, 0.09], rot: [rand(-0.2, 0.2), 0, rand(-0.2, 0.2)], o: 0.015 }));
  }
}

/* ═══════════════════════ SET PIECE: HOME ═══════════════════════ */
function buildHome() {
  const rig = new THREE.Group(), isl = new THREE.Group();
  rig.add(isl);
  isl.add(makeIslandBase(3.3, 2.5));
  // hanging crystals
  [[0.6, -3.1, 0.2, 0.34, 1.2, 0x7ee8d0], [-0.9, -2.9, -0.5, 0.26, 0.9, 0xff9ccb], [1.2, -2.7, 0.6, 0.22, 0.75, 0x9ad8ff]].forEach(([x, y, z, r, h, c]) =>
    isl.add(mk(G.cone, 0, { mat: glow(c, 0.45), pos: [x, y, z], rot: [Math.PI, 0, 0], scl: [r, h, r], o: 0.025 })));
  grassTufts(isl, 3.3, 16);
  // flowers
  for (let i = 0; i < 9; i++) { const a = rand(0, 6.28), d = rand(1.4, 3.0); isl.add(mk(G.sphere, [0xffffff, 0xffe27a, 0xff9ccb][i % 3], { pos: [Math.cos(a) * d, 0.12, Math.sin(a) * d], scl: 0.09, o: 0.015 })); }
  // stepping stones
  for (let i = 0; i < 4; i++) isl.add(mk(G.cyl, 0xefe8ff, { pos: [0.35 + i * 0.12 - 0.25, 0.03, 2.4 - i * 0.78], scl: [0.34, 0.07, 0.34], o: 0.02 }));

  // sakura tree
  const tree = new THREE.Group(); tree.position.set(-1.95, 0, -0.8); isl.add(tree);
  const trunk = mk(new THREE.CylinderGeometry(0.2, 0.34, 2.5, 10), 0x8b5a4a, { pos: [0, 1.25, 0], rot: [0, 0, 0.07], o: 0.045 }); tree.add(trunk);
  tree.add(mk(new THREE.CylinderGeometry(0.07, 0.12, 1.2, 8), 0x8b5a4a, { pos: [0.55, 2.35, 0], rot: [0, 0, -0.9], o: 0.03 }));
  tree.add(mk(new THREE.CylinderGeometry(0.06, 0.1, 1.0, 8), 0x8b5a4a, { pos: [-0.5, 2.2, 0.1], rot: [0, 0, 0.95], o: 0.03 }));
  const blossoms = [];
  [[0, 3.3, 0, 1.55, 0xffb3d3], [-1.05, 2.85, 0.3, 1.1, 0xff95c2], [1.1, 2.95, -0.2, 1.2, 0xffcfe3], [0.15, 4.25, 0.1, 1.1, 0xff95c2], [-0.7, 3.9, -0.8, 0.9, 0xffcfe3], [0.95, 3.85, 0.8, 0.95, 0xffb3d3], [-0.3, 3.0, 1.0, 0.85, 0xffb3d3]].forEach(([x, y, z, r, c], i) => {
    const b = mk(G.sphere, c, { pos: [x, y, z], scl: r, o: 0.05 }); b.userData = { by: y, ph: i * 1.3 }; tree.add(b); blossoms.push(b);
  });

  // torii + lantern
  const torii = makeTorii(0.82); torii.position.set(2.1, 0, -1.3); isl.add(torii);
  const lan = new THREE.Group(); lan.position.set(-2.5, 0, 1.6); isl.add(lan);
  lan.add(mk(G.cyl, 0xcfc6e8, { pos: [0, 0.1, 0], scl: [0.3, 0.2, 0.3], o: 0.025 }), mk(G.cyl, 0xcfc6e8, { pos: [0, 0.55, 0], scl: [0.12, 0.7, 0.12], o: 0.025 }));
  lan.add(mk(G.box, 0, { mat: glow(0xffd36b, 0.8), pos: [0, 1.05, 0], scl: [0.46, 0.4, 0.46], o: 0.03 }), mk(G.cone, 0xcfc6e8, { pos: [0, 1.4, 0], scl: [0.46, 0.3, 0.46], rot: [0, Math.PI / 4, 0], o: 0.03 }));

  // floating rocks
  const rocks = [];
  [[-4.2, 1.2, -0.5, 0.42], [4.3, -0.6, -1.2, 0.5], [-3.8, -2.2, 0.8, 0.3]].forEach(([x, y, z, r], i) => {
    const m = mk(new THREE.DodecahedronGeometry(1, 0), 0xb3a4e8, { pos: [x, y, z], scl: r, flat: true, o: 0.04 }); m.userData = { by: y, ph: i * 2 }; rig.add(m); rocks.push(m);
  });

  /* ── chibi Nasor ── */
  const chibi = new THREE.Group(); chibi.position.set(0.15, 0, 1.75); chibi.rotation.y = -0.2; chibi.scale.setScalar(1.38); isl.add(chibi);
  const skin = 0xd29a6e, hairC = 0x1d1830;
  const plaid = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    x.fillStyle = '#a9afbd'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#eef0f7';
    [0, 64].forEach(p => { x.fillRect(p, 0, 4, 128); x.fillRect(0, p, 128, 4); });
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 1.2); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const blazer = new THREE.MeshToonMaterial({ map: plaid, gradientMap: GRAD });
  const body = new THREE.Group(); chibi.add(body);
  [-1, 1].forEach(s => {
    body.add(mk(G.cyl, 0x2d3250, { pos: [s * 0.17, 0.3, 0], scl: [0.14, 0.5, 0.14], o: 0.025 }));
    body.add(mk(G.box, 0xffffff, { pos: [s * 0.17, 0.06, 0.06], scl: [0.22, 0.13, 0.34], o: 0.025 }));
  });
  body.add(mk(new THREE.CylinderGeometry(0.33, 0.39, 0.78, 20), 0, { mat: blazer, pos: [0, 0.86, 0], o: 0.035 }));
  body.add(mk(G.box, 0xffffff, { pos: [0, 0.9, 0.355], scl: [0.17, 0.6, 0.05], o: 0.015 }));
  const pin = new THREE.Mesh(new THREE.CircleGeometry(0.05, 14), new THREE.MeshBasicMaterial({ color: 0x2f55d4 })); pin.position.set(0.22, 1.02, 0.372); pin.rotation.y = 0.5; body.add(pin);
  const mkArm = s => { // shoulder pivot
    const p = new THREE.Group(); p.position.set(s * 0.43, 1.12, 0);
    p.add(mk(new THREE.CapsuleGeometry(0.1, 0.38, 6, 12), 0, { mat: blazer, pos: [0, -0.3, 0], o: 0.025 }), mk(G.sphere, skin, { pos: [0, -0.66, 0], scl: 0.12, o: 0.02 }));
    body.add(p); return p;
  };
  const armL = mkArm(-1), armR = mkArm(1); // armR waves
  const head = new THREE.Group(); head.position.set(0, 1.86, 0); head.scale.setScalar(1.16); body.add(head);
  head.add(mk(G.sphere, skin, { scl: 0.58, o: 0.035 }));
  [-1, 1].forEach(s => head.add(mk(G.sphere, skin, { pos: [s * 0.575, -0.04, 0], scl: [0.09, 0.13, 0.09], o: 0.02 })));
  // hair
  head.add(mk(new THREE.SphereGeometry(1, 28, 18, 0, Math.PI * 2, 0, 1.28), hairC, { pos: [0, 0.03, -0.04], scl: 0.625, rot: [-0.32, 0, 0], o: 0.035 }));
  [[0, 0.62, 0.22, -0.55], [0.2, 0.6, 0.12, -0.45], [-0.2, 0.6, 0.1, -0.5], [0.08, 0.66, -0.1, -0.2]].forEach(([x, y, z, r]) =>
    head.add(mk(G.cone, hairC, { pos: [x, y, z], rot: [r, 0, x * -0.9], scl: [0.17, 0.42, 0.17], o: 0.025 })));
  [-1, 1].forEach(s => head.add(mk(G.box, hairC, { pos: [s * 0.52, 0.12, 0.04], scl: [0.07, 0.3, 0.2], o: 0.015 })));
  // face
  const eyes = [];
  [-1, 1].forEach(s => {
    const eye = new THREE.Group(); eye.position.set(s * 0.215, -0.01, 0.5);
    eye.add(mk(G.sphere, 0x3a2418, { scl: [0.1, 0.135, 0.05], o: 0 }), mk(G.sphere, 0x0e0a1a, { pos: [0, -0.01, 0.03], scl: [0.058, 0.085, 0.03], o: 0 }));
    eye.add(mk(G.sphere, 0xffffff, { pos: [0.035, 0.05, 0.06], scl: 0.032, o: 0, mat: new THREE.MeshBasicMaterial({ color: 0xffffff }) }));
    eye.add(mk(G.sphere, 0xffffff, { pos: [-0.03, -0.04, 0.06], scl: 0.016, o: 0, mat: new THREE.MeshBasicMaterial({ color: 0xffffff }) }));
    head.add(eye); eyes.push(eye);
    const ring = mk(G.torus(0.165, 0.026), 0x2b2b3a, { pos: [s * 0.215, -0.01, 0.545], o: 0.012 }); head.add(ring);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.165, 20), new THREE.MeshBasicMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.16, depthWrite: false })); lens.position.set(s * 0.215, -0.01, 0.545); head.add(lens);
    head.add(mk(G.cyl, 0x2b2b3a, { pos: [s * 0.46, 0, 0.3], rot: [Math.PI / 2, 0, 0.0], scl: [0.018, 0.5, 0.018], o: 0 }));
    head.add(mk(G.box, hairC, { pos: [s * 0.22, 0.2, 0.545], rot: [0, 0, s * -0.12], scl: [0.17, 0.034, 0.03], o: 0 }));
    const bl = new THREE.Mesh(new THREE.CircleGeometry(0.095, 16), new THREE.MeshBasicMaterial({ color: 0xff6f95, transparent: true, opacity: 0.5, depthWrite: false }));
    bl.scale.set(1.3, 0.7, 1); bl.position.set(s * 0.34, -0.17, 0.455); bl.rotation.y = s * 0.7; head.add(bl);
  });
  head.add(mk(G.cyl, 0x2b2b3a, { pos: [0, 0.02, 0.56], rot: [0, 0, Math.PI / 2], scl: [0.016, 0.1, 0.016], o: 0 }));
  head.add(mk(G.torus(0.085, 0.016, Math.PI), 0x7a2f2f, { pos: [0, -0.2, 0.53], rot: [0, 0, Math.PI], o: 0 }));

  return { rig, nominal: [9.6, 9.6], fit: 1.0, offsetY: -0.75, chibi, interactive: [chibi], blossoms, rocks, update(t, dt, m) {
    isl.position.y = Math.sin(t * 0.9) * 0.16;
    blossoms.forEach(b => { b.position.y = b.userData.by + Math.sin(t * 1.1 + b.userData.ph) * 0.05; });
    rocks.forEach(r => { r.position.y = r.userData.by + Math.sin(t * 0.8 + r.userData.ph) * 0.25; r.rotation.y += dt * 0.4; r.rotation.x += dt * 0.2; });
    // chibi life
    const j = this.jump > 0 ? Math.abs(Math.sin((1 - this.jump) * Math.PI * 2)) * 0.9 * this.jump : 0;
    this.jump = Math.max(0, this.jump - dt * 1.3);
    body.position.y = Math.sin(t * 2.4) * 0.025 + j;
    body.rotation.z = Math.sin(t * 1.2) * 0.02;
    armR.rotation.z = 2.55 + Math.sin(t * 7) * 0.32 + (this.jump > 0 ? Math.sin(t * 20) * 0.2 : 0);
    armL.rotation.z = -0.16 + Math.sin(t * 2.4) * 0.03;
    head.rotation.y = lerp(head.rotation.y, m.x * 0.55 - 0.1, 0.08);
    head.rotation.x = lerp(head.rotation.x, -m.y * 0.3, 0.08);
    head.rotation.z = Math.sin(t * 1.4) * 0.04;
    const blink = (t % 4.2) < 0.13 ? 0.1 : 1; eyes.forEach(e => { e.scale.y = lerp(e.scale.y, blink, 0.6); });
  }, jump: 0 };
}

/* ═══════════════════════ SET PIECE: PROJECTS ═══════════════════════ */
function miniIsland(prop, pos) {
  const g = new THREE.Group(); g.position.set(...pos);
  g.add(makeIslandBase(1.15, 1.5, 0x93e58f, 0xb3a4e8));
  grassTufts(g, 1.15, 5); g.add(prop); g.userData = { by: pos[1], ph: rand(0, 6) };
  return g;
}
function buildProjects() {
  const rig = new THREE.Group(), islands = [], spin = [];
  // 1 Krishi Bondhu: wheat + orbiting satellite
  const wheat = new THREE.Group();
  for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28, d = 0.55; const s = new THREE.Group(); s.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); s.rotation.z = Math.cos(a) * 0.15;
    s.add(mk(G.cyl, 0xe2c25a, { pos: [0, 0.5, 0], scl: [0.025, 1, 0.025], o: 0.01 }), mk(G.sphere, 0xffd24d, { pos: [0, 1.05, 0], scl: [0.09, 0.26, 0.09], o: 0.015 })); wheat.add(s); }
  const sat = new THREE.Group(); sat.add(mk(G.box, 0xeaeaf5, { scl: [0.22, 0.22, 0.22], o: 0.02 }), mk(G.box, 0x4aa3ff, { pos: [0.34, 0, 0], scl: [0.4, 0.02, 0.2], o: 0.012 }), mk(G.box, 0x4aa3ff, { pos: [-0.34, 0, 0], scl: [0.4, 0.02, 0.2], o: 0.012 }));
  wheat.add(sat); spin.push((t) => { sat.position.set(Math.cos(t * 1.1) * 1.2, 1.6 + Math.sin(t * 2) * 0.12, Math.sin(t * 1.1) * 1.2); sat.rotation.y = t; });
  islands.push(miniIsland(wheat, [-3.0, 1.6, 0.4]));
  // 2 ChatNest: speech bubble + lock
  const chat = new THREE.Group();
  chat.add(mk(G.box, 0xff95c2, { pos: [0, 1.0, 0], scl: [1.2, 0.8, 0.3], o: 0.04 }), mk(G.cone, 0xff95c2, { pos: [-0.35, 0.5, 0], rot: [0, 0, Math.PI], scl: [0.26, 0.3, 0.2], o: 0.03 }));
  [-0.3, 0, 0.3].forEach(x => chat.add(mk(G.sphere, 0xffffff, { pos: [x, 1.0, 0.17], scl: 0.075, o: 0 })));
  const lock = group(mk(G.box, 0xffc93c, { pos: [0, 0, 0], scl: [0.4, 0.32, 0.18], o: 0.025 }), mk(G.torus(0.13, 0.04, Math.PI), 0xb8b8d0, { pos: [0, 0.16, 0], o: 0.015 }));
  lock.position.set(0.85, 0.45, 0.5); chat.add(lock); spin.push(t => { chat.rotation.y = Math.sin(t * 0.8) * 0.4; });
  islands.push(miniIsland(chat, [0.4, 2.7, -0.8]));
  // 3 SkillCurrency: spinning coin
  const coin = new THREE.Group(); coin.add(mk(G.cyl, 0xffc93c, { scl: [0.55, 0.12, 0.55], o: 0.03 }), mk(G.cyl, 0xffe27a, { pos: [0, 0.07, 0], scl: [0.38, 0.03, 0.38], o: 0 }));
  const coinH = new THREE.Group(); coinH.add(coin); coin.rotation.x = Math.PI / 2; coinH.position.y = 1.05; spin.push(t => { coinH.rotation.y = t * 1.8; coinH.position.y = 1.05 + Math.sin(t * 2) * 0.08; });
  islands.push(miniIsland(coinH, [3.1, 1.2, 0.6]));
  // 4 Mosquito detection: bug + bounding box
  const bug = new THREE.Group(); bug.position.y = 0.9;
  bug.add(mk(G.sphere, 0x3a2f55, { scl: [0.3, 0.14, 0.14], o: 0.02 }), mk(G.sphere, 0x3a2f55, { pos: [0.3, 0.03, 0], scl: 0.1, o: 0.02 }), mk(G.sphere, 0x3a2f55, { pos: [-0.33, 0, 0], scl: [0.16, 0.1, 0.1], o: 0.02 }));
  for (let i = 0; i < 6; i++) bug.add(mk(G.cyl, 0x3a2f55, { pos: [(i % 3 - 1) * 0.12, -0.17, (i < 3 ? 1 : -1) * 0.05], rot: [(i < 3 ? 1 : -1) * 0.5, 0, 0], scl: [0.012, 0.26, 0.012], o: 0 }));
  const wing = new THREE.MeshBasicMaterial({ color: 0xcdeeff, transparent: true, opacity: 0.7, side: THREE.DoubleSide });
  const w1 = new THREE.Mesh(new THREE.CircleGeometry(0.22, 12), wing), w2 = w1.clone(); w1.position.set(0, 0.16, 0.12); w2.position.set(0, 0.16, -0.12); w1.scale.set(1.5, 0.6, 1); w2.scale.set(1.5, 0.6, 1); bug.add(w1, w2);
  const bb = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.0, 0.7, 0.7)), new THREE.LineBasicMaterial({ color: 0x14c99c })); bug.add(bb);
  spin.push(t => { bug.position.y = 0.95 + Math.sin(t * 2.2) * 0.12; bug.position.x = Math.sin(t * 1.3) * 0.15; w1.rotation.x = w2.rotation.x = Math.sin(t * 40) * 0.5; bb.scale.setScalar(1 + Math.sin(t * 3) * 0.04); });
  islands.push(miniIsland(bug, [-1.8, -1.6, 1.2]));
  // 5 Queue simulator: gantt blocks
  const gantt = new THREE.Group();
  [[0xff95c2, 0.5, -0.3, 0.55], [0x5cc8ff, 0.7, 0.45, 0.55], [0xffc93c, 0.4, 1.0, 0.55], [0x4fd6b5, 0.6, -0.1, 0.95], [0xff95c2, 0.5, 0.75, 0.95]].forEach(([c, w, x, y], i) => {
    const b = mk(G.box, c, { pos: [x - 0.1, y, 0], scl: [w, 0.3, 0.3], o: 0.025 }); b.userData.ph = i; gantt.add(b);
  });
  gantt.position.x = -0.15; spin.push(t => { gantt.children.forEach(b => { b.position.z = Math.sin(t * 2 + b.userData.ph) * 0.1; }); gantt.rotation.y = Math.sin(t * 0.6) * 0.35; });
  islands.push(miniIsland(gantt, [2.0, -1.8, -0.2]));
  islands.forEach(i => rig.add(i));
  return { rig, nominal: [8.6, 8.4], fit: 1.0, offsetY: 0, update(t, dt, m) {
    islands.forEach(i => { i.position.y = i.userData.by + Math.sin(t * 0.9 + i.userData.ph) * 0.2; i.rotation.y = Math.sin(t * 0.4 + i.userData.ph) * 0.25; });
    spin.forEach(f => f(t)); rig.rotation.y += (m.x * 0.25 - rig.rotation.y) * 0.05;
  } };
}

/* ═══════════════════════ SET PIECE: OPEN SOURCE ═══════════════════════ */
function buildOpenSource() {
  const rig = new THREE.Group();
  const isl = makeIslandBase(2.6, 2.8); isl.position.y = -2.4; rig.add(isl);
  grassTufts(isl, 2.6, 10);
  const torii = makeTorii(1.35); torii.position.set(0, -2.4, -0.4); rig.add(torii);
  const ribbon = (pts, col) => mk(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), 40, 0.07, 8), col, { o: 0.02 });
  const main = [[0, -2.5, 1.0], [0, -1.0, 1.0], [0, 0.6, 1.0], [0, 2.2, 1.0], [0, 3.6, 1.0]];
  const feat = [[0, -1.0, 1.0], [0.9, -0.3, 1.0], [1.05, 0.5, 1.0], [0.4, 1.3, 1.0], [0, 2.2, 1.0]];
  rig.add(ribbon(main, 0xff7eb6), ribbon(feat, 0x5cc8ff));
  const commits = [];
  [[0, -1.0], [0, 0.6], [0, 2.2], [1.05, 0.5]].forEach(([x, y], i) => { const c = mk(G.sphere, i === 3 ? 0x5cc8ff : 0xffffff, { pos: [x, y, 1.0], scl: 0.17, o: 0.03 }); rig.add(c); commits.push(c); });
  const orbMat = glow(0x4fd6b5, 1.0), orb = mk(G.sphere, 0, { mat: orbMat, scl: 0.21, o: 0.03 }); rig.add(orb);
  const pathA = new THREE.CatmullRomCurve3(feat.map(p => new THREE.Vector3(...p))), pathB = new THREE.CatmullRomCurve3(main.slice(2).map(p => new THREE.Vector3(...p)));
  const lanterns = [];
  for (let i = 0; i < 6; i++) {
    const l = new THREE.Group();
    l.add(mk(G.sphere, 0, { mat: glow(i % 2 ? 0xffd36b : 0xff9ccb, 0.7), scl: [0.34, 0.42, 0.34], o: 0.03 }), mk(G.cyl, 0x2a1f4d, { pos: [0, 0.42, 0], scl: [0.18, 0.05, 0.18], o: 0 }), mk(G.cyl, 0x2a1f4d, { pos: [0, -0.42, 0], scl: [0.18, 0.05, 0.18], o: 0 }));
    l.userData = { x: (i % 2 ? 1 : -1) * rand(2.8, 4.2), y: rand(-4, 4), z: rand(-1, 2), sp: rand(0.18, 0.4), ph: rand(0, 6) }; rig.add(l); lanterns.push(l);
  }
  return { rig, nominal: [9, 10.5], fit: 1.0, offsetY: 0, update(t, dt, m) {
    isl.position.y = -2.4 + Math.sin(t * 0.9) * 0.1;
    lanterns.forEach(l => { const u = l.userData; u.y += u.sp * dt; if (u.y > 5.6) u.y = -5.6; l.position.set(u.x + Math.sin(t * 0.7 + u.ph) * 0.3, u.y, u.z); l.rotation.z = Math.sin(t + u.ph) * 0.1; });
    const k = (t * 0.22) % 2; const p = k < 1 ? pathA.getPoint(k) : pathB.getPoint(k - 1);
    orb.position.copy(p); orb.scale.setScalar(0.21 + Math.sin(t * 8) * 0.02);
    commits.forEach((c, i) => c.scale.setScalar(0.17 + Math.sin(t * 2 + i) * 0.015));
    rig.rotation.y += (m.x * 0.3 - rig.rotation.y) * 0.05;
  } };
}

/* ═══════════════════════ SET PIECE: ACHIEVEMENTS ═══════════════════════ */
function buildAchievements() {
  const rig = new THREE.Group();
  const isl = makeIslandBase(2.7, 3.0); isl.position.y = -2.6; rig.add(isl); grassTufts(isl, 2.7, 8);
  // pedestal
  [[1.3, 0xffd0e4], [1.0, 0xf1e6ff], [0.72, 0xffd0e4]].forEach(([r, c], i) => rig.add(mk(G.cyl, c, { pos: [0, -2.6 + 0.14 + i * 0.28, 0], scl: [r, 0.28, r], o: 0.035 })));
  // trophy
  const gold = glow(0xffc93c, 0.35); gold.side = THREE.DoubleSide;
  const profile = [[0.0, 0], [0.55, 0], [0.55, 0.14], [0.22, 0.3], [0.17, 0.85], [0.3, 1.05], [0.95, 1.95], [0.95, 2.05], [0.0, 2.05]].map(([x, y]) => new THREE.Vector2(x, y));
  const trophy = group(mk(new THREE.LatheGeometry(profile, 28), 0, { mat: gold, o: 0.05 }), mk(new THREE.CylinderGeometry(0.9, 0.9, 0.06, 24), 0xffe58a, { pos: [0, 2.0, 0], o: 0 }));
  [-1, 1].forEach(s => trophy.add(mk(G.torus(0.42, 0.075, Math.PI), 0xffc93c, { pos: [s * 0.95, 1.5, 0], rot: [0, 0, s > 0 ? -Math.PI / 2 : Math.PI / 2], o: 0.025 })));
  trophy.add(mk(G.sphere, 0xffe9a8, { pos: [0, 1.35, 0.8], scl: [0.22, 0.34, 0.1], o: 0 }));
  trophy.position.y = -1.76; trophy.scale.setScalar(1.25); rig.add(trophy);
  // gyroscope rings
  const rings = [0xff7eb6, 0x5cc8ff, 0xffc93c].map((c, i) => { const r = mk(G.torus(2.6 + i * 0.45, 0.045), c, { pos: [0, 0.3, 0], o: 0.015 }); rig.add(r); return r; });
  // orbiting stars
  const star = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 0.2 : 0.46; star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  const starGeo = new THREE.ExtrudeGeometry(star, { depth: 0.12, bevelEnabled: false }); starGeo.center();
  const stars = Array.from({ length: 6 }, (_, i) => { const s = mk(starGeo, 0, { mat: glow([0xffc93c, 0xff95c2, 0x7fdcff][i % 3], 0.6), o: 0.025 }); s.userData = { a: i / 6 * 6.28, r: 3.5 + (i % 2) * 0.6, y: rand(-1.5, 2.5) }; rig.add(s); return s; });
  // fireworks
  const FW = 360, fwPos = new Float32Array(FW * 3), fwCol = new Float32Array(FW * 3), fwA = new Float32Array(FW), fwVel = Array.from({ length: FW }, () => new THREE.Vector3()), fwLife = new Float32Array(FW);
  const fwGeo = new THREE.BufferGeometry();
  fwGeo.setAttribute('position', new THREE.BufferAttribute(fwPos, 3)); fwGeo.setAttribute('aCol', new THREE.BufferAttribute(fwCol, 3)); fwGeo.setAttribute('aA', new THREE.BufferAttribute(fwA, 1));
  const fw = new THREE.Points(fwGeo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, uniforms: { uPx: { value: renderer.getPixelRatio() } },
    vertexShader: 'attribute vec3 aCol; attribute float aA; varying vec3 vC; varying float vA; uniform float uPx; void main(){ vC = aCol; vA = aA; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * mv; gl_PointSize = 90.0 * uPx / -mv.z; }',
    fragmentShader: 'varying vec3 vC; varying float vA; void main(){ float r = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, r) * vA; gl_FragColor = vec4(vC, a);\n#include <colorspace_fragment>\n}'
  }));
  fw.frustumCulled = false; rig.add(fw); let fwNext = 0.6, fwHead = 0;
  const cols = [0xff7eb6, 0xffc93c, 0x5cc8ff, 0x4fd6b5, 0xffffff].map(c => new THREE.Color(c));
  const burstAt = (cx, cy, cz) => { const c = cols[(Math.random() * cols.length) | 0]; for (let i = 0; i < 48; i++) { const k = fwHead++ % FW; fwPos.set([cx, cy, cz], k * 3); fwCol.set([c.r, c.g, c.b], k * 3); fwLife[k] = 1; fwVel[k].randomDirection().multiplyScalar(rand(1.4, 3.4)); } };
  return { rig, nominal: [9.4, 10.6], fit: 1.0, offsetY: 0, update(t, dt, m) {
    isl.position.y = -2.6 + Math.sin(t * 0.9) * 0.1;
    trophy.position.y = -1.76 + Math.sin(t * 1.2) * 0.12; trophy.rotation.y = t * 0.6;
    rings.forEach((r, i) => { r.rotation.x = t * (0.35 + i * 0.18) + i; r.rotation.y = t * (0.25 - i * 0.12) + i * 2; });
    stars.forEach(s => { const u = s.userData; u.a += dt * 0.55; s.position.set(Math.cos(u.a) * u.r, u.y + Math.sin(t * 1.5 + u.a) * 0.3, Math.sin(u.a) * u.r); s.rotation.y = t * 2; s.rotation.z = Math.sin(t + u.a) * 0.4; });
    fwNext -= dt; if (fwNext < 0) { fwNext = rand(1.4, 2.6); burstAt(rand(-3.2, 3.2), rand(2.2, 4.6), rand(-1, 1)); }
    for (let i = 0; i < FW; i++) { if (fwLife[i] <= 0) { fwA[i] = 0; continue; } fwLife[i] -= dt * 0.7; fwVel[i].y -= dt * 2.2; fwPos[i * 3] += fwVel[i].x * dt; fwPos[i * 3 + 1] += fwVel[i].y * dt; fwPos[i * 3 + 2] += fwVel[i].z * dt; fwA[i] = Math.max(0, fwLife[i]); }
    fwGeo.attributes.position.needsUpdate = fwGeo.attributes.aA.needsUpdate = fwGeo.attributes.aCol.needsUpdate = true;
    rig.rotation.y += (m.x * 0.25 - rig.rotation.y) * 0.05;
  } };
}

/* ───────────────────────── assemble ───────────────────────── */
const piece = ({ home: buildHome, projects: buildProjects, 'open-source': buildOpenSource, achievements: buildAchievements }[sceneType] || buildHome)();
const anchor = new THREE.Group(); anchor.add(piece.rig); scene.add(anchor);
piece.rig.position.y = piece.offsetY || 0;
const visual = document.querySelector('.hero-visual');
anchor.position.set(visual && innerWidth > 960 ? 4 : 0, 0, 0); anchor.scale.setScalar(0.01);

const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
addEventListener('pointermove', e => { mouse.tx = (e.clientX / innerWidth) * 2 - 1; mouse.ty = -((e.clientY / innerHeight) * 2 - 1); }, { passive: true });

// chibi click interaction
if (piece.interactive) {
  const ray = new THREE.Raycaster(), v2 = new THREE.Vector2();
  addEventListener('click', e => {
    if (e.target.closest('a,button,input,textarea,label,.panel,.nav,.drawer')) return;
    v2.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    ray.setFromCamera(v2, camera);
    if (ray.intersectObjects(piece.interactive, true).length) {
      piece.jump = 1;
      window.dispatchEvent(new CustomEvent('chibi-click'));
      window.dispatchEvent(new CustomEvent('stage-burst', { detail: { x: e.clientX, y: e.clientY } }));
    }
  });
  addEventListener('pointermove', e => {
    if (e.target.closest('.panel,.nav,a,button')) { canvas.style.cursor = ''; document.body.style.cursor = ''; return; }
    v2.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(v2, camera);
    document.body.style.cursor = ray.intersectObjects(piece.interactive, true).length ? 'pointer' : '';
  }, { passive: true });
}

/* ───────────────────────── layout: anchor set piece to .hero-visual ───────────────────────── */
function layout() {
  if (!visual) { anchor.visible = true; anchor.scale.setScalar(1); return; }
  const r = visual.getBoundingClientRect();
  anchor.visible = r.bottom > -200 && r.top < innerHeight + 200;
  if (!anchor.visible) return;
  const D = camera.position.z, halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * D, halfW = halfH * camera.aspect;
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  const tx = ((cx / innerWidth) * 2 - 1) * halfW, ty = (1 - (cy / innerHeight) * 2) * halfH;
  const sc = Math.min((r.height / innerHeight) * 2 * halfH / piece.nominal[1], (r.width / innerWidth) * 2 * halfW / piece.nominal[0]) * piece.fit * 1.0;
  anchor.position.x += (tx - anchor.position.x) * 0.2; anchor.position.y += (ty - anchor.position.y) * 0.2;
  anchor.scale.setScalar(anchor.scale.x + (sc - anchor.scale.x) * 0.2 || sc);
  anchor.rotation.y = THREE.MathUtils.clamp((cy / innerHeight - 0.5) * -0.9, -0.9, 0.9);
}

function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

/* ───────────────────────── loop ───────────────────────── */
const clock = new THREE.Clock();
let running = true;
document.addEventListener('visibilitychange', () => { running = !document.hidden; if (running) clock.getDelta(); });
const tmp = new THREE.Color();

function frame() {
  requestAnimationFrame(frame);
  if (!running) return;
  const dt = Math.min(clock.getDelta(), 0.05) * (reduced ? 0.25 : 1), t = clock.elapsedTime * (reduced ? 0.25 : 1);

  // day ↔ night
  night += (nightTarget - night) * Math.min(1, dt * 3.2);
  if (Math.abs(nightTarget - night) < 0.001) night = nightTarget;
  for (const k of ['top', 'mid', 'bot', 'fog', 'sun', 'hemiSky', 'hemiGround', 'key', 'cloud', 'cloudEm']) cur[k].copy(tmp.set(PAL.day[k])).lerp(tmp.set(PAL.night[k]), night);
  scene.fog.color.copy(cur.fog); renderer.setClearColor(cur.mid);
  hemi.color.copy(cur.hemiSky); hemi.groundColor.copy(cur.hemiGround); hemi.intensity = lerp(PAL.day.hemiI, PAL.night.hemiI, night);
  key.color.copy(cur.key); key.intensity = lerp(PAL.day.keyI, PAL.night.keyI, night);
  cloudMat.color.copy(cur.cloud); cloudMat.emissive.copy(cur.cloudEm);
  glowMats.forEach(m => { m.emissiveIntensity = m.userData.base * (1 + night * 1.6); });
  spMat.uniforms.uCol.value.setHex(0xfff3b0).lerp(tmp.set(0xbfe9ff), night);
  skyMat.uniforms.uNight.value = night; skyMat.uniforms.uTime.value = t;
  const sMax = Math.max(1, document.documentElement.scrollHeight - innerHeight);
  skyMat.uniforms.uShift.value = -(scrollY / sMax) * 0.3;

  // camera parallax
  mouse.x += (mouse.tx - mouse.x) * 0.06; mouse.y += (mouse.ty - mouse.y) * 0.06;
  camera.position.x = mouse.x * 0.7; camera.position.y = mouse.y * 0.4; camera.lookAt(0, 0, 0);
  sky.position.copy(camera.position);

  // ambient world
  for (const c of clouds) { c.position.x += c.userData.speed * dt * 3; if (c.position.x > 65) c.position.x = -65; }
  const wind = 0.55 + mouse.x * 0.35;
  for (let i = 0; i < PETALS; i++) {
    const p = petals[i];
    p.y -= p.vy * dt; p.x += (Math.sin(t * 0.8 + p.ph) * 0.5 + wind) * dt * 1.2;
    if (p.y < -10.5) { p.y = 10.5; p.x = rand(-17, 17); } if (p.x > 18) p.x = -18;
    dummy.position.set(p.x, p.y, p.z); dummy.rotation.set(t * p.rs + p.ph, t * p.rs * 0.7, t * p.rs * 0.5); dummy.scale.setScalar(p.sc); dummy.updateMatrix();
    petalMesh.setMatrixAt(i, dummy.matrix);
  }
  petalMesh.instanceMatrix.needsUpdate = true;
  spMat.uniforms.uTime.value = t;

  layout();
  if (anchor.visible) piece.update(t, dt, mouse);
  renderer.render(scene, camera);
}
document.documentElement.classList.add('webgl-ready');
frame();
