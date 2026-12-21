// Rajni Hope — Mauli village 3D reel. Deterministic: window.renderAt(t) draws the frame at time t (seconds).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const params = new URLSearchParams(location.search);
const LAND = params.get('ar') === '169';
const W = LAND ? 1920 : 1080, H = LAND ? 1080 : 1920;
if (LAND) { document.body.classList.add('land'); const st = document.getElementById('stage'); st.style.width = W + 'px'; st.style.height = H + 'px'; }
const SCALE = parseFloat(params.get('scale') || '1');

// ---------------- helpers ----------------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeOut = t => 1 - Math.pow(1 - t, 3);
const easeOutBack = t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const srgb = (r, g, b) => new THREE.Color().setRGB(r, g, b, THREE.SRGBColorSpace);
const hex = h => new THREE.Color(h);

// simplex noise 2D
const perm = new Uint8Array(512); { const r = rng(1337); const p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) perm[i] = p[i & 255]; }
const G2 = [[1,1],[-1,1],[1,-1],[-1,-1],[1,0],[-1,0],[0,1],[0,-1]];
function noise(xin, yin) {
  const F2 = 0.5 * (Math.sqrt(3) - 1), G = (3 - Math.sqrt(3)) / 6;
  const s = (xin + yin) * F2, i = Math.floor(xin + s), j = Math.floor(yin + s);
  const t = (i + j) * G, x0 = xin - (i - t), y0 = yin - (j - t);
  const i1 = x0 > y0 ? 1 : 0, j1 = x0 > y0 ? 0 : 1;
  const x1 = x0 - i1 + G, y1 = y0 - j1 + G, x2 = x0 - 1 + 2 * G, y2 = y0 - 1 + 2 * G;
  const ii = i & 255, jj = j & 255; let n = 0;
  const c = (x, y, g) => { let tt = 0.5 - x * x - y * y; if (tt < 0) return 0; tt *= tt; const gr = G2[g & 7]; return tt * tt * (gr[0] * x + gr[1] * y); };
  n += c(x0, y0, perm[ii + perm[jj]]); n += c(x1, y1, perm[ii + i1 + perm[jj + j1]]); n += c(x2, y2, perm[ii + 1 + perm[jj + 1]]);
  return 70 * n;
}
function fbm(x, z, oct = 5) { let a = 1, f = 1, s = 0, n = 0; for (let o = 0; o < oct; o++) { n += a * noise(x * f + o * 31.7, z * f - o * 17.3); s += a; a *= 0.5; f *= 2.02; } return n / s; }
function ridged(x, z, oct = 6) { let a = 1, f = 1, s = 0, n = 0; for (let o = 0; o < oct; o++) { let v = 1 - Math.abs(noise(x * f + o * 13.1, z * f + o * 7.7)); v *= v; n += a * v; s += a; a *= 0.5; f *= 2.05; } return n / s; }

// ---------------- world layout ----------------
const VIL = new THREE.Vector2(-430, 470);           // Mauli village centre (x,z)
function rawH(x, z) {
  const d2 = x * x + z * z;
  let h = ridged(x * 0.00042, z * 0.00042) * 640 - 170;
  h += fbm(x * 0.0021, z * 0.0021, 5) * 70;
  h += fbm(x * 0.008, z * 0.008, 3) * 9;
  h += 230 * Math.exp(-d2 / (520 * 520)) * (0.85 + 0.3 * fbm(x * 0.003 + 9, z * 0.003, 3));             // the temple hill
  // gentle shelf for the village
  const dv = Math.hypot(x - VIL.x, z - VIL.y);
  return h;
}
const HTOP = rawH(0, 0) + 1;
const KP = new THREE.Vector2(-330, 330);   // terrace ledge where the girl & dadi are
function terrainH(x, z) {
  const h0 = terrainBase(x, z), dk = Math.hypot(x - KP.x, z - KP.y);
  return dk < 48 ? lerp(HK, h0, smooth(20, 46, dk)) : h0;
}
function terrainBase(x, z) {
  let h = rawH(x, z);
  const d = Math.hypot(x, z);
  h = lerp(HTOP, h, smooth(38, 120, d));              // flat hilltop for the temple
  const dv = Math.hypot(x - VIL.x, z - VIL.y);
  const m = smooth(300, 170, dv);
  if (m > 0) {                                        // terraced fields
    const step = 6.5, q = h / step, fl = Math.floor(q), fr = q - fl;
    const ter = (fl + smooth(0.82, 1.0, fr)) * step;
    h = lerp(h, ter, m);
  }
  return h;
}
var HK; HK = terrainBase(KP.x, KP.y);
const TEMPLE = new THREE.Vector3(0, HTOP, 0);
const KPOS = new THREE.Vector3(KP.x, HK, KP.y);
const villageY = terrainH(VIL.x, VIL.y);

// ---------------- renderer ----------------
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(SCALE);
renderer.setSize(W, H);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.domElement.style.position = 'absolute';
renderer.domElement.style.left = '0'; renderer.domElement.style.top = '0';
document.getElementById('stage').prepend(renderer.domElement);

const pmrem = new THREE.PMREMGenerator(renderer);
const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

// ================= WORLD SCENE =================
const world = new THREE.Scene();
world.environment = envTex;
world.environmentIntensity = 0.25;
world.fog = new THREE.FogExp2(0xbcd3e6, 0.00011);
const cam = new THREE.PerspectiveCamera(55, W / H, 1, 60000);

// --- sky dome ---
const skyU = {
  top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunCol: { value: new THREE.Color() },
  sunDir: { value: new THREE.Vector3(0, 1, 0) }, stars: { value: 0 }, sunSize: { value: 1 },
};
const sky = new THREE.Mesh(new THREE.SphereGeometry(30000, 48, 24), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform vec3 top, hor, sunCol, sunDir; uniform float stars, sunSize; varying vec3 vDir;
    float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
    void main(){ vec3 d = normalize(vDir); float e = clamp(d.y,0.,1.);
      vec3 c = mix(hor, top, pow(e, 0.55));
      c = mix(c, hor*0.85, smoothstep(0.0,-0.25,d.y));
      float sd = max(dot(d, normalize(sunDir)), 0.);
      c += sunCol * (pow(sd, 900.0/sunSize)*6.0 + pow(sd, 12.)*0.35 + pow(sd, 3.)*0.12);
      if (stars > 0.0) { vec2 uv = vec2(atan(d.z,d.x)*180., d.y*260.); vec2 g = floor(uv); float r = h21(g);
        float s = step(0.992, r) * smoothstep(0.5, 0.0, length(fract(uv)-0.5)) * smoothstep(0.02,0.25,d.y);
        c += vec3(s) * stars * (0.6 + 0.8*h21(g+3.1)); }
      gl_FragColor = vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
}));
sky.renderOrder = -10;
world.add(sky);

// --- lights ---
const sun = new THREE.DirectionalLight(0xffffff, 3);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 10, far: 900 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.6;
world.add(sun, sun.target);
const hemi = new THREE.HemisphereLight(0xbfd8ff, 0x6b5a3a, 1.0);
world.add(hemi);

// --- terrain (non-uniform grid: fine near the hill & village, coarse far away) ---
function buildTerrain() {
  const N = 420, SPAN = 7000, CX = -180, CZ = 220;
  const map = u => SPAN * (0.22 * u + 0.78 * u * u * u);
  const pos = new Float32Array((N + 1) * (N + 1) * 3), col = new Float32Array((N + 1) * (N + 1) * 3);
  const dry = srgb(0.56, 0.48, 0.32), dry2 = srgb(0.46, 0.39, 0.26), grass = srgb(0.33, 0.40, 0.20), forest = srgb(0.16, 0.24, 0.11),
    rock = srgb(0.47, 0.44, 0.40), field1 = srgb(0.45, 0.58, 0.20), field2 = srgb(0.80, 0.68, 0.24), soil = srgb(0.52, 0.38, 0.24), tmp = new THREE.Color();
  let k = 0;
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
    const x = CX + map(i / N * 2 - 1), z = CZ + map(j / N * 2 - 1), y = terrainH(x, z);
    pos[k] = x; pos[k + 1] = y; pos[k + 2] = z;
    const e = 2.5, sl = Math.hypot(terrainH(x + e, z) - terrainH(x - e, z), terrainH(x, z + e) - terrainH(x, z - e)) / (2 * e);
    const fm = fbm(x * 0.004, z * 0.004, 3), fm2 = fbm(x * 0.03, z * 0.03, 2);
    tmp.copy(dry).lerp(dry2, clamp(0.5 + fm2));
    tmp.lerp(grass, clamp(0.35 + fm * 0.9));
    tmp.lerp(forest, smooth(0.05, 0.35, forestMask(x, z)) * 0.85);
    tmp.lerp(rock, smooth(0.9, 1.6, sl) * 0.8);
    const dv = Math.hypot(x - VIL.x, z - VIL.y), m = smooth(300, 180, dv);
    if (m > 0) { const band = Math.floor(y / 6.5); const fr = (y / 6.5) - band;
      const fc = (band % 3 === 0) ? field2 : (band % 3 === 1 ? field1 : grass); tmp.lerp(fr > 0.82 ? soil : fc, m * 0.9); }
    const dt = Math.hypot(x, z); tmp.lerp(dry, smooth(130, 60, dt) * 0.9);
    col[k] = tmp.r; col[k + 1] = tmp.g; col[k + 2] = tmp.b; k += 3;
  }
  const idx = []; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 }));
  m.receiveShadow = true; return m;
}
function forestMask(x, z) {
  const dt = Math.hypot(x, z), dv = Math.hypot(x - VIL.x, z - VIL.y);
  let f = fbm(x * 0.0016 + 4, z * 0.0016 - 2, 4) + 0.12;
  f -= smooth(160, 60, dt) * 2; f -= smooth(340, 200, dv) * 2; f -= smooth(70, 35, Math.hypot(x - KP.x, z - KP.y)) * 2;
  // pine forest on the hill behind the temple (north side), like in the photo
  f += Math.exp(-((x) ** 2 + (z + 330) ** 2) / (300 * 300)) * 0.5;
  return f;
}
world.add(buildTerrain());

// distant snow range (Himalaya)
function buildRange() {
  const g = new THREE.PlaneGeometry(36000, 6000, 360, 60); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  const snow = srgb(0.95, 0.96, 1.0), rk = srgb(0.36, 0.38, 0.44);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i) - 13000; const zz = (p.getZ(i) + 3000) / 6000; // 0 near .. 1 far edge
    let h = ridged(x * 0.00022, z * 0.0003, 6) * 4600 * Math.sin(Math.PI * clamp(zz * 1.05)) - 600;
    p.setXYZ(i, x, h, z);
    c.copy(rk).lerp(snow, smooth(1300, 2000, h + fbm(x * 0.002, z * 0.002, 3) * 500)); col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }));
}
world.add(buildRange());

// --- pine trees ---
{
  const N = 16000, cone = new THREE.ConeGeometry(3.2, 13, 7); cone.translate(0, 7.5, 0);
  const cone2 = new THREE.ConeGeometry(2.4, 8, 7); cone2.translate(0, 12.5, 0);
  const geo = mergeGeos([cone, cone2]);
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.9 }), N);
  const r = rng(7), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
  let n = 0, tries = 0;
  while (n < N && tries < 400000) {
    tries++;
    const ang = r() * Math.PI * 2, rad = Math.pow(r(), 0.85) * 2300;
    const x = -150 + Math.cos(ang) * rad, z = 150 + Math.sin(ang) * rad;
    const f = forestMask(x, z); if (f < -0.05 + r() * 0.3) continue;
    const y = terrainH(x, z); p.set(x, y - 1, z);
    const sc = 1.1 + r() * 1.2; s.set(sc, sc * (0.9 + r() * 0.4), sc);
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6.28);
    m4.compose(p, q, s); mesh.setMatrixAt(n, m4);
    c.copy(srgb(0.11 + r() * 0.05, 0.22 + r() * 0.08, 0.10 + r() * 0.04)); mesh.setColorAt(n, c); n++;
  }
  mesh.count = n; world.add(mesh);
}
function mergeGeos(list) {
  const out = new THREE.BufferGeometry(); const pos = [], nor = [], idx = []; let off = 0;
  for (const g0 of list) { const g = g0.index ? g0 : g0; const p = g.attributes.position, nn = g.attributes.normal;
    for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(nn.getX(i), nn.getY(i), nn.getZ(i)); }
    const ix = g.index.array; for (let i = 0; i < ix.length; i++) idx.push(ix[i] + off); off += p.count; }
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); out.setIndex(idx); return out;
}

// --- Mauli village houses (Garhwali stone houses with slate roofs) ---
const housePositions = [];
{
  const r = rng(21), N = 70;
  const wall = new THREE.BoxGeometry(1, 1, 1); wall.translate(0, 0.5, 0);
  const roof = new THREE.CylinderGeometry(0, 0.75, 1, 4, 1); roof.rotateY(Math.PI / 4); roof.translate(0, 0.5, 0);
  const walls = new THREE.InstancedMesh(wall, new THREE.MeshStandardMaterial({ roughness: 0.85 }), N);
  const roofs = new THREE.InstancedMesh(roof, new THREE.MeshStandardMaterial({ roughness: 0.7 }), N);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
  let n = 0, tries = 0;
  while (n < N && tries < 5000) {
    tries++;
    const a = r() * 6.28, rad = Math.sqrt(r()) * 165, x = VIL.x + Math.cos(a) * rad, z = VIL.y + Math.sin(a) * rad;
    if (housePositions.some(h => Math.hypot(h.x - x, h.z - z) < 17) || Math.hypot(x - KP.x, z - KP.y) < 30) continue;
    const w = 9 + r() * 5, d = 7 + r() * 3, hh = 5 + r() * 4, y = terrainH(x, z) - 0.5, rot = Math.atan2(-z + VIL.y + 600, -x + VIL.x) + (r() - 0.5) * 0.5;
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rot);
    m4.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(w, hh, d)); walls.setMatrixAt(n, m4);
    c.copy([srgb(0.93, 0.90, 0.82), srgb(0.80, 0.72, 0.60), srgb(0.62, 0.58, 0.52), srgb(0.95, 0.93, 0.88)][Math.floor(r() * 4)]); walls.setColorAt(n, c);
    m4.compose(new THREE.Vector3(x, y + hh, z), q, new THREE.Vector3(w * 1.25, 3.2 + r() * 1.5, d * 1.35)); roofs.setMatrixAt(n, m4);
    c.copy(r() < 0.75 ? srgb(0.40, 0.41, 0.45) : srgb(0.55, 0.22, 0.16)); roofs.setColorAt(n, c);
    housePositions.push({ x, y, z }); n++;
  }
  walls.count = roofs.count = n; walls.castShadow = roofs.castShadow = true;
  world.add(walls, roofs);
}

// --- canvas textures ---
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
const glowTex = canvasTex(128, 128, (g, w) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.2, 'rgba(255,230,170,0.8)'); gr.addColorStop(1, 'rgba(255,160,40,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
const cloudTex = canvasTex(256, 256, (g) => {
  const r = rng(99);
  for (let i = 0; i < 40; i++) { const x = 128 + (r() - 0.5) * 130, y = 128 + (r() - 0.5) * 70, rad = 30 + r() * 60;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }
});

// --- clouds ---
const clouds = [];
{
  const r = rng(5);
  for (let i = 0; i < 150; i++) {
    const m = new THREE.SpriteMaterial({ map: cloudTex, transparent: true, depthWrite: false, fog: true, opacity: 0.75, color: 0xffffff });
    const s = new THREE.Sprite(m); const sz = 500 + r() * 700;
    s.scale.set(sz, sz * 0.6, 1);
    { const pc = Math.floor(r() * 9), pa = pc * 2.4, pr = 700 + (pc % 3) * 700; s.position.set(-200 + Math.cos(pa) * pr + (r() - 0.5) * 700, 1300 + r() * 380, 700 + Math.sin(pa) * pr + (r() - 0.5) * 700); }
    s.userData.base = s.position.clone(); s.userData.drift = 4 + r() * 6;
    world.add(s); clouds.push(s);
  }
  // valley mist
  for (let i = 0; i < 40; i++) {
    const m = new THREE.SpriteMaterial({ map: cloudTex, transparent: true, depthWrite: false, fog: true, opacity: 0.2 });
    const s = new THREE.Sprite(m); const sz = 300 + r() * 400; s.scale.set(sz, sz * 0.35, 1);
    const a = r() * 6.28, rad = 1100 + r() * 1600, x = Math.cos(a) * rad, z = Math.sin(a) * rad;
    s.position.set(x, terrainH(x, z) + 40 + r() * 60, z); s.userData.base = s.position.clone(); s.userData.drift = 3; s.userData.mist = true;
    world.add(s); clouds.push(s);
  }
}

// --- TEMPLE (built to match the photo: white & red shikhara, pillared mandap, golden kalash; red-white gate with 3 golden domes) ---
const matWhite = new THREE.MeshStandardMaterial({ color: srgb(0.90, 0.89, 0.87), roughness: 0.6 });
const matRed = new THREE.MeshStandardMaterial({ color: srgb(0.80, 0.08, 0.12), roughness: 0.5 });
const matGold = new THREE.MeshStandardMaterial({ color: srgb(1.0, 0.76, 0.25), metalness: 1.0, roughness: 0.22, envMapIntensity: 2.2 });
const matStone = new THREE.MeshStandardMaterial({ color: srgb(0.55, 0.52, 0.48), roughness: 0.95 });
const stripeTex = canvasTex(512, 64, (g, w, h) => { g.fillStyle = '#f7f5f0'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#c8141e'; for (let f = 0; f < 4; f++) { const x0 = f * w / 4; g.fillRect(x0 + w / 4 * 0.05, 0, w / 4 * 0.14, h); g.fillRect(x0 + w / 4 * 0.81, 0, w / 4 * 0.14, h); } });
const matShikhara = new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.5 });

const templeParts = []; // {obj, order}
const templeRoot = new THREE.Group(); templeRoot.position.copy(TEMPLE); world.add(templeRoot);
function part(mesh, order, parent = templeRoot) { mesh.castShadow = true; mesh.receiveShadow = true; const g = new THREE.Group(); g.position.copy(mesh.position); mesh.position.set(0, 0, 0); g.add(mesh); g.userData.base = g.position.clone(); parent.add(g); templeParts.push({ obj: g, order }); return g; }
function box(w, h, d, mat, x, y, z) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); return m; }
function shikharaGeo(baseR, height, power = 1.5) {
  const g = new THREE.CylinderGeometry(1, 1, height, 4, 24, false); g.rotateY(Math.PI / 4); g.translate(0, height / 2, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / height; const r = baseR * (1 - Math.pow(y, power) * 0.86) * (1 + 0.04 * Math.sin(y * 60)); const x = p.getX(i), z = p.getZ(i), l = Math.hypot(x, z) || 1; p.setX(i, x / l * r); p.setZ(i, z / l * r); }
  g.computeVertexNormals(); return g;
}
function kalash(scale = 1) {
  const g = new THREE.Group();
  const amalaka = new THREE.Mesh(new THREE.TorusGeometry(0.9 * scale, 0.35 * scale, 10, 20), matGold); amalaka.rotation.x = Math.PI / 2;
  const pot = new THREE.Mesh(new THREE.SphereGeometry(0.75 * scale, 20, 14), matGold); pot.position.y = 0.8 * scale; pot.scale.y = 1.1;
  const pot2 = new THREE.Mesh(new THREE.SphereGeometry(0.5 * scale, 16, 12), matGold); pot2.position.y = 1.75 * scale;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.25 * scale, 1.4 * scale, 12), matGold); tip.position.y = 2.6 * scale;
  g.add(amalaka, pot, pot2, tip); g.traverse(o => { o.castShadow = true; }); return g;
}
function dome(scale = 1) { // golden onion dome like on the gate
  const pts = []; for (let i = 0; i <= 20; i++) { const t = i / 20; const r = Math.sin(Math.PI * Math.pow(t, 0.75)) * (1 - t * 0.3) * scale; pts.push(new THREE.Vector2(Math.max(0.02, r), t * 2.2 * scale)); }
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 24), matGold); const g = new THREE.Group(); g.add(m);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.12 * scale, 1.2 * scale, 8), matGold); tip.position.y = 2.6 * scale; g.add(tip);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.85 * scale, 0.85 * scale, 0.25 * scale, 20), matWhite); g.add(ring);
  g.traverse(o => { o.castShadow = true; }); return g;
}
{
  const TX = -9, TZ = -4; // main temple offset on the hilltop
  // plinth
  part(box(19, 1.4, 15, matWhite, TX, 0.7, TZ), 0);
  part(box(19.2, 0.35, 15.2, matRed, TX, 1.25, TZ), 0);
  // steps
  for (let s = 0; s < 4; s++) part(box(5, 0.35, 1.2, matWhite, TX + 2, 0.18 + s * 0.35, TZ + 8.3 - s * 0.6), 0);
  // pillars of mandap
  let order = 1;
  for (let i = 0; i < 5; i++) for (const zz of [TZ + 6.3, TZ - 6.3]) part((() => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.38, 3.6, 12), matWhite); m.position.set(TX - 8 + i * 4, 1.4 + 1.8, zz); return m; })(), 1 + i * 0.15);
  for (const xx of [TX - 8, TX + 8]) for (let i = 1; i < 3; i++) part((() => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.38, 3.6, 12), matWhite); m.position.set(xx, 3.2, TZ - 6.3 + i * 4.2); return m; })(), 1.4);
  // inner sanctum
  part(box(7, 3.8, 6.5, matWhite, TX + 1, 3.3, TZ - 1.5), 1.6);
  part(box(1.6, 2.4, 0.2, new THREE.MeshStandardMaterial({ color: srgb(0.35, 0.18, 0.08) }), TX + 1, 2.6, TZ + 1.8), 1.8);
  // roof slab + red scalloped border
  part(box(18.6, 0.45, 15, matWhite, TX, 5.25, TZ), 2.2);
  part(box(18.9, 0.75, 15.3, matRed, TX, 4.75, TZ), 2.2);
  for (let i = 0; i < 18; i++) { part(box(0.55, 0.45, 0.2, matWhite, TX - 8.6 + i * 1.02, 4.6, TZ + 7.7), 2.3); part(box(0.55, 0.45, 0.2, matWhite, TX - 8.6 + i * 1.02, 4.6, TZ - 7.7), 2.3); }
  // tall shikhara (behind, over the sanctum)
  const sh = new THREE.Mesh(shikharaGeo(4.4, 14, 1.9), matShikhara); sh.position.set(TX + 1, 5.45, TZ - 2);
  part(sh, 3);
  const k1 = kalash(1.1); k1.position.set(TX + 1, 5.45 + 14 - 0.4, TZ - 2); part(k1, 4);
  // small stepped shikhara over the front (red & white tiers)
  for (let s = 0; s < 6; s++) { const w = 6 - s * 0.85; part(box(w, 0.55, w, s % 2 ? matRed : matWhite, TX - 4.5, 5.75 + s * 0.55, TZ + 2.5), 3.2 + s * 0.1); }
  const k2 = kalash(0.6); k2.position.set(TX - 4.5, 5.75 + 6 * 0.55 - 0.2, TZ + 2.5); part(k2, 4);
  // bell (ghanti) pole
  part(box(0.15, 3, 0.15, matGold, TX + 9.2, 3, TZ + 7), 4);

  // ---- the gate (toran dwar), to the right/front ----
  const GX = 11, GZ = 9;
  part(box(1.5, 7.2, 1.5, matWhite, GX - 5.2, 3.6, GZ), 5);
  part(box(1.5, 7.2, 1.5, matWhite, GX + 5.2, 3.6, GZ), 5);
  part(box(11.9, 1.7, 1.4, matRed, GX, 6.4, GZ), 5.4);
  part(box(8.6, 0.6, 1.45, matWhite, GX, 5.7, GZ), 5.4);
  part(box(14.5, 0.35, 3.6, srgb(0.98, 0.93, 0.80) instanceof THREE.Color ? new THREE.MeshStandardMaterial({ color: srgb(0.98, 0.93, 0.80), roughness: 0.6 }) : matWhite, GX, 7.45, GZ), 5.6);
  for (const [dx, sc] of [[-4.6, 0.8], [0, 1.05], [4.6, 0.8]]) {
    part(box(2.4 * sc, 1.0 * sc, 2.4 * sc, matWhite, GX + dx, 7.62 + 0.5 * sc, GZ), 6);
    part(box(2.6 * sc, 0.45 * sc, 2.6 * sc, matRed, GX + dx, 7.62 + 1.2 * sc, GZ), 6.1);
    part(box(1.9 * sc, 0.5 * sc, 1.9 * sc, matWhite, GX + dx, 7.62 + 1.65 * sc, GZ), 6.2);
    const d = dome(0.8 * sc); d.position.set(GX + dx, 7.62 + 1.9 * sc, GZ); part(d, 6.5);
  }
  // path from gate to temple
  part(box(3, 0.2, 18, matWhite, GX, 0.1, GZ + 9), 0.5);
  part(box(14, 0.2, 3, matWhite, GX - 7, 0.1, GZ - 1), 0.5);
  // stone retaining wall
  part(box(16, 1.4, 1.2, matStone, TX - 2, -0.4, TZ + 10.5), 0.2);
}
// old small shrine (shown before the renovation)
const oldShrine = new THREE.Group();
{
  const b = box(3.2, 2.6, 3.2, new THREE.MeshStandardMaterial({ color: srgb(0.75, 0.70, 0.62), roughness: 0.95 }), 0, 1.3, 0);
  const r = new THREE.Mesh(new THREE.ConeGeometry(2.4, 2.2, 4), new THREE.MeshStandardMaterial({ color: srgb(0.45, 0.42, 0.40), roughness: 0.9 })); r.position.y = 3.7; r.rotation.y = Math.PI / 4;
  const f = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.9, 8), new THREE.MeshStandardMaterial({ color: srgb(0.85, 0.3, 0.1) })); f.position.y = 5.2;
  oldShrine.add(b, r, f); oldShrine.traverse(o => o.castShadow = true); oldShrine.position.set(TEMPLE.x - 8, TEMPLE.y, TEMPLE.z - 4); world.add(oldShrine);
}
// flags on the hill (prayer flags string)
{
  const r = rng(77); const cols = [0xd81b1b, 0xffc400, 0x1e88e5, 0xffffff, 0x43a047];
  for (let i = 0; i < 26; i++) { const t = i / 25; const x = TEMPLE.x + 18 + t * 26, z = TEMPLE.z - 12 + t * 10, y = TEMPLE.y + 7 - Math.sin(t * Math.PI) * 2.5;
    const f = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.7), new THREE.MeshStandardMaterial({ color: cols[i % 5], side: THREE.DoubleSide, roughness: 0.9 })); f.position.set(x, y - 0.4, z); f.rotation.y = 0.4; world.add(f); }
}


// ================= CHARACTERS: little girl & dadi (grandmother) =================
const skin = new THREE.MeshStandardMaterial({ color: srgb(0.74, 0.52, 0.38), roughness: 0.7 });
const hairM = new THREE.MeshStandardMaterial({ color: srgb(0.06, 0.05, 0.05), roughness: 0.6 });
const M = (c, r = 0.8) => new THREE.MeshStandardMaterial({ color: srgb(...c), roughness: r, side: THREE.DoubleSide });
function mesh(geo, mat, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m; }
function limb(len, r, mat, handMat) { const g = new THREE.Group(); const c = mesh(new THREE.CylinderGeometry(r, r * 0.85, len, 10), mat, 0, -len / 2, 0); g.add(c); if (handMat) g.add(mesh(new THREE.SphereGeometry(r * 1.15, 10, 8), handMat, 0, -len, 0)); return g; }
function makeGirl() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const frock = M([0.86, 0.22, 0.45], 0.7), trim = M([1.0, 0.78, 0.2], 0.5);
  const legL = limb(0.5, 0.04, skin), legR = limb(0.5, 0.04, skin); legL.position.set(-0.07, 0.56, 0); legR.position.set(0.07, 0.56, 0);
  legL.add(mesh(new THREE.BoxGeometry(0.08, 0.05, 0.14), M([0.3, 0.1, 0.1]), 0, -0.5, 0.03)); legR.add(mesh(new THREE.BoxGeometry(0.08, 0.05, 0.14), M([0.3, 0.1, 0.1]), 0, -0.5, 0.03));
  g.add(legL, legR);
  const skirt = mesh(new THREE.CylinderGeometry(0.11, 0.29, 0.46, 18, 1, true), frock, 0, 0.7, 0); body.add(skirt);
  body.add(mesh(new THREE.TorusGeometry(0.285, 0.018, 6, 24), trim, 0, 0.48, 0)).children.at(-1).rotation.x = Math.PI / 2;
  body.add(mesh(new THREE.CylinderGeometry(0.105, 0.115, 0.26, 14), frock, 0, 1.02, 0));
  body.add(mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.06, 8), skin, 0, 1.17, 0));
  const head = new THREE.Group(); head.position.set(0, 1.28, 0); body.add(head);
  head.add(mesh(new THREE.SphereGeometry(0.115, 20, 16), skin));
  const hair = mesh(new THREE.SphereGeometry(0.123, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.62), hairM, 0, 0.01, -0.012); hair.rotation.x = -0.35; head.add(hair);
  for (const sx of [-1, 1]) { const br = new THREE.Group(); br.position.set(sx * 0.09, -0.02, -0.06); br.rotation.set(0.25, 0, sx * 0.18);
    br.add(mesh(new THREE.CylinderGeometry(0.026, 0.02, 0.3, 8), hairM, 0, -0.15, 0)); br.add(mesh(new THREE.SphereGeometry(0.035, 8, 6), M([0.9, 0.1, 0.1]), 0, -0.3, 0)); head.add(br); }
  head.add(mesh(new THREE.SphereGeometry(0.012, 6, 4), M([0.8, 0.05, 0.1]), 0, 0.05, 0.112)); // bindi
  for (const sx of [-1, 1]) head.add(mesh(new THREE.SphereGeometry(0.014, 6, 4), hairM, sx * 0.04, 0.01, 0.105));
  const armL = limb(0.4, 0.032, frock, skin), armR = limb(0.4, 0.032, frock, skin); armL.position.set(-0.14, 1.12, 0); armR.position.set(0.14, 1.12, 0); body.add(armL, armR);
  g.userData = { body, legL, legR, armL, armR, head };
  return g;
}
function makeDadi() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const ghagra = M([0.45, 0.10, 0.16], 0.85), angra = M([0.16, 0.34, 0.22], 0.85), scarf = M([0.92, 0.88, 0.78], 0.9), gold = matGold;
  const footL = mesh(new THREE.BoxGeometry(0.1, 0.06, 0.2), M([0.25, 0.15, 0.1]), -0.09, 0.03, 0.03), footR = footL.clone(); footR.position.x = 0.09; g.add(footL, footR);
  body.add(mesh(new THREE.CylinderGeometry(0.2, 0.37, 0.82, 20, 1, true), ghagra, 0, 0.45, 0));
  body.add(mesh(new THREE.TorusGeometry(0.365, 0.025, 6, 28), gold, 0, 0.08, 0)).children.at(-1).rotation.x = Math.PI / 2;
  body.add(mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.08, 16), M([0.85, 0.6, 0.2]), 0, 0.86, 0)); // waist cloth
  const upper = new THREE.Group(); upper.position.y = 0.9; upper.rotation.x = 0.16; body.add(upper);
  upper.add(mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.38, 16), angra, 0, 0.19, 0));
  upper.add(mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.07, 8), skin, 0, 0.42, 0));
  const head = new THREE.Group(); head.position.set(0, 0.54, 0.02); upper.add(head);
  head.add(mesh(new THREE.SphereGeometry(0.115, 20, 16), skin));
  head.add(mesh(new THREE.SphereGeometry(0.13, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.6), scarf, 0, 0.0, -0.02)).children.at(-1).rotation.x = -0.4;
  const tail = mesh(new THREE.PlaneGeometry(0.26, 0.4), scarf, 0, -0.18, -0.11); tail.rotation.x = 0.25; head.add(tail);
  const nath = mesh(new THREE.TorusGeometry(0.03, 0.005, 6, 16), gold, 0.03, -0.03, 0.105); head.add(nath);
  head.add(mesh(new THREE.SphereGeometry(0.012, 6, 4), M([0.8, 0.05, 0.1]), 0, 0.05, 0.112));
  // bundle of grass (ghaas ka gattha) on the head
  const bundle = new THREE.Group(); bundle.position.set(0, 0.2, 0); head.add(bundle);
  bundle.add(mesh(new THREE.SphereGeometry(1, 16, 12), M([0.42, 0.52, 0.18], 0.95))).children.at(-1).scale.set(0.42, 0.17, 0.3);
  const r = rng(3); for (let i = 0; i < 26; i++) { const c = mesh(new THREE.ConeGeometry(0.025, 0.32, 4), M([0.5 + r() * 0.2, 0.58 + r() * 0.1, 0.2], 0.95), (r() - 0.5) * 0.7, (r() - 0.3) * 0.12, (r() - 0.5) * 0.4); c.rotation.set((r() - 0.5) * 1.5, r() * 3, Math.PI / 2 + (r() - 0.5) * 0.8); bundle.add(c); }
  bundle.add(mesh(new THREE.TorusGeometry(0.2, 0.015, 6, 20), M([0.55, 0.4, 0.2]), 0, 0, 0)).children.at(-1).rotation.x = Math.PI / 2;
  const armL = limb(0.48, 0.038, angra, skin), armR = limb(0.48, 0.038, angra, skin); armL.position.set(-0.19, 0.34, 0); armR.position.set(0.19, 0.34, 0); upper.add(armL, armR);
  armL.rotation.z = -2.7; armL.rotation.x = -0.15; // left hand steadies the bundle
  for (const a of [armL, armR]) a.add(mesh(new THREE.TorusGeometry(0.04, 0.008, 6, 14), gold, 0, -0.42, 0)).children.at(-1).rotation.x = Math.PI / 2;
  g.userData = { body, footL, footR, armL, armR, head, upper };
  return g;
}
const girl = makeGirl(), dadi = makeDadi();
world.add(girl, dadi);
function walkGirl(phase, amp = 1) { const u = girl.userData; u.legL.rotation.x = Math.sin(phase) * 0.5 * amp; u.legR.rotation.x = -Math.sin(phase) * 0.5 * amp; u.armR.rotation.x = -Math.sin(phase) * 0.45 * amp; u.body.position.y = Math.abs(Math.cos(phase)) * 0.025 * amp; }
function walkDadi(phase, amp = 1) { const u = dadi.userData; u.footL.position.z = 0.03 + Math.sin(phase) * 0.12 * amp; u.footR.position.z = 0.03 - Math.sin(phase) * 0.12 * amp; u.body.position.y = Math.abs(Math.cos(phase)) * 0.02 * amp; u.body.rotation.z = Math.sin(phase) * 0.03 * amp; }
function place(obj, x, z, yaw) { obj.position.set(x, terrainH(x, z), z); obj.rotation.y = yaw; obj.visible = true; }

// sparkles around the temple during construction & lanterns rising from the village
function makeGlowSprites(n, color, size) { const arr = []; for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); s.scale.setScalar(size); s.visible = false; world.add(s); arr.push(s); } return arr; }
const sparkles = makeGlowSprites(160, 0xffd27a, 1.4);
const lanterns = makeGlowSprites(140, 0xffb347, 9);
const orb = makeGlowSprites(1, 0xffe3a0, 40)[0];
const orbTrail = makeGlowSprites(60, 0xffd080, 10);
const diyaLights = makeGlowSprites(48, 0xffa640, 7); // warm house lights at dusk
housePositions.forEach((h, i) => { if (diyaLights[i]) diyaLights[i].position.set(h.x, h.y + 3, h.z); });

// ---------------- CITY (night) ----------------
const CITY = new THREE.Vector3(0, 0, -60000);
const cityGroup = new THREE.Group(); cityGroup.position.copy(CITY); world.add(cityGroup);
const cityU = { night: { value: 1 }, fogCol: { value: new THREE.Color() }, fogD: { value: 0.0004 } };
{
  const r = rng(404), boxG = new THREE.BoxGeometry(1, 1, 1); boxG.translate(0, 0.5, 0);
  const N = 1700, mesh = new THREE.InstancedMesh(boxG, new THREE.ShaderMaterial({
    uniforms: cityU,
    vertexShader: `varying vec3 vW; varying vec3 vN; varying vec3 vL; varying float vId; varying vec3 vS;
      void main(){ vec4 w = modelMatrix * instanceMatrix * vec4(position,1.); vW = w.xyz; vL = position;
        vS = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
        vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal); vId = float(gl_InstanceID);
        gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float night; uniform vec3 fogCol; uniform float fogD; varying vec3 vW; varying vec3 vN; varying vec3 vL; varying float vId; varying vec3 vS;
      float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1)))*45758.5453); }
      void main(){
        vec3 base = mix(vec3(0.05,0.06,0.09), vec3(0.32,0.34,0.40), 1.0-night);
        float lit = 0.35 + 0.65*max(dot(vN, normalize(vec3(0.4,0.7,0.3))),0.);
        vec3 c = base * lit;
        if (abs(vN.y) < 0.5) {
          float u = (abs(vN.x) > 0.5 ? vL.z*vS.z : vL.x*vS.x);
          vec2 cell = vec2(floor(u/3.2), floor(vL.y*vS.y/3.6));
          vec2 f = vec2(fract(u/3.2), fract(vL.y*vS.y/3.6));
          float win = step(0.18,f.x)*step(f.x,0.82)*step(0.25,f.y)*step(f.y,0.8);
          float on = step(0.66, h(cell + vId*1.7));
          vec3 wc = mix(vec3(1.0,0.78,0.45), vec3(0.65,0.85,1.0), step(0.75, h(cell*1.3+vId)));
          c += win * on * wc * (1.05*night + 0.05);
          c += win * (1.0-on) * vec3(0.05,0.07,0.1)*(1.0-night)*2.0;
        } else { c = base*0.7; }
        // top aircraft-warning glow
        float d = length(vW - cameraPosition);
        float fogF = 1.0 - exp(-fogD*fogD*d*d);
        c = mix(c, fogCol, fogF);
        gl_FragColor = vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }), N);
  const m4 = new THREE.Matrix4(); let n = 0;
  const BL = 70, ST = 18;
  for (let bx = -14; bx <= 14 && n < N; bx++) for (let bz = -40; bz <= 6 && n < N; bz++) {
    if (bx === 0) continue; // main avenue along z (camera flies here)
    const cx = bx * BL, cz = bz * BL, cityDist = Math.hypot(bx, (bz + 12) * 0.6);
    const sub = r() < 0.5 ? 1 : 2;
    for (let i = 0; i < sub; i++) for (let j = 0; j < sub && n < N; j++) {
      const s = (BL - ST) / sub, x = cx - (BL - ST) / 2 + s * (i + 0.5), z = cz - (BL - ST) / 2 + s * (j + 0.5);
      const hgt = (20 + Math.pow(r(), 2.2) * 260) * (1.3 - clamp(cityDist / 22)) + 10;
      m4.compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion(), new THREE.Vector3(s * (0.75 + r() * 0.2), hgt, s * (0.75 + r() * 0.2))); mesh.setMatrixAt(n++, m4);
    }
  }
  mesh.count = n; mesh.frustumCulled = false; cityGroup.add(mesh);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), new THREE.MeshBasicMaterial({ color: 0x07080c, fog: true })); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.2; cityGroup.add(ground);
  // traffic + street lights (points)
  const M = 9000, pos = new Float32Array(M * 3), seed = new Float32Array(M * 4);
  for (let i = 0; i < M; i++) {
    const alongZ = r() < 0.6, lane = (alongZ && r() < 0.3) ? 0 : Math.floor((r() - 0.5) * 29) * BL + BL / 2, off = (r() - 0.5) * 12;
    const kind = r(); // 0..0.4 street lamp, else car
    pos.set([0, 0, 0], i * 3); seed.set([alongZ ? 1 : 0, lane + off * (kind < 0.4 ? 0.9 : 0.4), r() * 3300, kind], i * 4);
  }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pg.setAttribute('seed', new THREE.BufferAttribute(seed, 4));
  const pts = new THREE.Points(pg, new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 }, night: cityU.night }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec4 seed; uniform float time; varying vec3 vC; varying float vA;
      void main(){ float along = seed.x; float lane = seed.y; float s = seed.z; float kind = seed.w;
        float L = 3300.0; float sp = kind < 0.4 ? 0.0 : (kind < 0.7 ? 28.0 : -28.0);
        float t = mod(s + time*sp, L) - 2800.0;
        vec3 p = along > 0.5 ? vec3(lane + (sp>0.?3.:-3.), 1.2, t) : vec3(t, 1.2, lane);
        if (kind < 0.4) { p.y = 9.0; p.xz = along > 0.5 ? vec2(lane + 8.0, floor(t/30.)*30.) : vec2(floor(t/30.)*30., lane+8.0); }
        vC = kind < 0.4 ? vec3(1.0,0.72,0.35) : (sp > 0. ? vec3(1.0,0.95,0.85) : vec3(1.0,0.15,0.1));
        vec4 mv = modelViewMatrix * vec4(p,1.); vA = 1.0;
        gl_PointSize = (kind < 0.4 ? 260.0 : 160.0) / -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float night; varying vec3 vC; varying float vA; void main(){ float d = length(gl_PointCoord-0.5); float a = smoothstep(0.5,0.0,d); gl_FragColor = vec4(vC*a*1.6*night, a*night); }`,
  }));
  pts.frustumCulled = false; cityGroup.add(pts); cityGroup.userData.pts = pts;
}

// ================= PHOTO SCENES (2.5D depth parallax) =================
const loader = new THREE.TextureLoader();
const loadTex = url => new Promise(res => loader.load(url, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; res(t); }));
const loadLin = url => new Promise(res => loader.load(url, t => res(t)));
function photoScene(tex, depth, bg, aspect) {
  const sc = new THREE.Scene(); sc.background = new THREE.Color(0x000000);
  const c = new THREE.PerspectiveCamera(40, W / H, 0.1, 100);
  const bgm = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: bg, toneMapped: false }));
  bgm.position.z = -6; const bh = 2 * Math.tan(THREE.MathUtils.degToRad(20)) * 16 * 1.25; bgm.scale.set(bh * W / H * 1.5, bh * 1.2, 1); bgm.position.z = -10; sc.add(bgm);
  const U = { map: { value: tex }, depth: { value: depth }, amount: { value: 0.55 }, sweep: { value: -1 }, alpha: { value: 1 }, inset: { value: 0.0 }, warm: { value: 0 } };
  const card = new THREE.Mesh(new THREE.PlaneGeometry(aspect * 2, 2, 300, Math.round(300 / aspect)), new THREE.ShaderMaterial({
    uniforms: U, transparent: true,
    vertexShader: `uniform sampler2D depth; uniform float amount, inset; varying vec2 vUv; varying float vD;
      void main(){ vUv = mix(vec2(inset), vec2(1.0-inset), uv); float d = texture2D(depth, vUv).r; vD = d;
        vec3 p = position; p.z += d * amount; gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.); }`,
    fragmentShader: `uniform sampler2D map; uniform float sweep, alpha, warm; varying vec2 vUv; varying float vD;
      void main(){ vec4 c = texture2D(map, vUv);
        float band = exp(-pow((vUv.x + (1.0-vUv.y)*0.6 - sweep)*7.0, 2.0));
        c.rgb += vec3(1.0,0.86,0.55) * band * 0.45;
        c.rgb = mix(c.rgb, c.rgb*vec3(1.08,1.0,0.88), warm);
        vec2 e = min(vUv, 1.0-vUv); float edge = smoothstep(0.0, 0.025, min(e.x,e.y));
        gl_FragColor = vec4(c.rgb, alpha*edge);
        #include <colorspace_fragment>
      }`,
  }));
  sc.add(card);
  // golden frame glow behind the card
  const frame = new THREE.Mesh(new THREE.PlaneGeometry(aspect * 2 + 0.08, 2.08), new THREE.MeshBasicMaterial({ color: 0xffc04a, transparent: true, opacity: 0.85, toneMapped: false }));
  frame.position.z = -0.05; sc.add(frame);
  // floating golden dust
  const dust = []; const r = rng(31);
  for (let i = 0; i < 70; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffd28a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); const z = -3 + r() * 5.5; s.userData = { x: (r() - 0.5) * 4, y: (r() - 0.5) * 7, z, sp: 0.05 + r() * 0.12, ph: r() * 6.28, sz: 0.02 + r() * 0.06 }; sc.add(s); dust.push(s); }
  return { sc, c, card, frame, U, dust, bgm };
}

// ================= POST PIPELINE =================
const rtOpts = { type: THREE.HalfFloatType, samples: 4 };
const rtA = new THREE.WebGLRenderTarget(W * SCALE, H * SCALE, rtOpts), rtB = new THREE.WebGLRenderTarget(W * SCALE, H * SCALE, rtOpts);
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W * SCALE, H * SCALE, { type: THREE.HalfFloatType }));
composer.setPixelRatio(1); composer.setSize(W * SCALE, H * SCALE);
const mixPass = new ShaderPass({
  uniforms: { tA: { value: rtA.texture }, tB: { value: rtB.texture }, k: { value: 0 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D tA, tB; uniform float k; varying vec2 vUv; void main(){ gl_FragColor = mix(texture2D(tA,vUv), texture2D(tB,vUv), k); }`,
}, null);
mixPass.uniforms.tA.value = rtA.texture; mixPass.uniforms.tB.value = rtB.texture;
composer.addPass(mixPass);
const bloom = new UnrealBloomPass(new THREE.Vector2(W * SCALE / 2, H * SCALE / 2), 0.35, 0.45, 1.05);
composer.addPass(bloom);
composer.addPass(new OutputPass());
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, sepia: { value: 0 }, vig: { value: 0.35 }, flash: { value: 0 }, time: { value: 0 }, warm: { value: 0 }, fade: { value: 0 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float sepia, vig, flash, time, warm, fade; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
    void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb;
      float l = dot(c, vec3(0.299,0.587,0.114)); vec3 sp = vec3(l*1.07, l*0.9, l*0.68);
      c = mix(c, sp, sepia);
      c *= mix(vec3(1.), vec3(1.06,1.0,0.9), warm);
      vec2 q = vUv - 0.5; q.x *= 0.5625; c *= 1.0 - vig * smoothstep(0.18, 0.62, length(q)*1.3);
      c += (h(vUv*vec2(1080.,1920.) + time*37.0) - 0.5) * 0.012;
      c = mix(c, vec3(1.0,0.97,0.9), flash);
      c *= 1.0 - fade;
      gl_FragColor = vec4(c,1.); }`,
});
composer.addPass(grade);

// ================= ENVIRONMENT PRESETS =================
const PRESETS = {
  morning: { top: '#3f7fc7', hor: '#f3d9b0', sun: '#ffd59a', sunI: 2.4, sunEl: 14, sunAz: 120, hemiSky: '#bcd4ff', hemiGnd: '#6a5536', hemiI: 0.7, fog: '#d9d2c4', fogD: 0.000105, exp: 1.0, stars: 0 },
  day:     { top: '#2f6fc0', hor: '#cfe0ef', sun: '#fff2dc', sunI: 2.6, sunEl: 40, sunAz: 140, hemiSky: '#cfe2ff', hemiGnd: '#6b5a3a', hemiI: 1.0, fog: '#c8d9ea', fogD: 0.0001, exp: 1.0, stars: 0 },
  golden:  { top: '#4a78b8', hor: '#ffcf8a', sun: '#ffb860', sunI: 2.6, sunEl: 11, sunAz: 235, hemiSky: '#ffd9a8', hemiGnd: '#5a4326', hemiI: 0.65, fog: '#e6c9a0', fogD: 0.00011, exp: 0.95, stars: 0 },
  dusk:    { top: '#1b2550', hor: '#e9875a', sun: '#ff8a4a', sunI: 1.4, sunEl: 2, sunAz: 250, hemiSky: '#6a6fa8', hemiGnd: '#3a2a22', hemiI: 0.55, fog: '#8a6a78', fogD: 0.00012, exp: 1.0, stars: 0.6 },
  night:   { top: '#03050d', hor: '#1a2140', sun: '#334', sunI: 0.15, sunEl: 30, sunAz: 200, hemiSky: '#2a3560', hemiGnd: '#0a0a10', hemiI: 0.25, fog: '#141a30', fogD: 0.00035, exp: 1.0, stars: 1.0 },
  dawnCity:{ top: '#24346a', hor: '#f0a070', sun: '#ffb070', sunI: 1.6, sunEl: 3, sunAz: 90, hemiSky: '#8a90c0', hemiGnd: '#2a2228', hemiI: 0.6, fog: '#a07a80', fogD: 0.0003, exp: 1.0, stars: 0.2 },
  sunrise: { top: '#3d6fb5', hor: '#ffc78e', sun: '#ffc27a', sunI: 2.5, sunEl: 10, sunAz: 100, hemiSky: '#ffe0bd', hemiGnd: '#5d4a2e', hemiI: 0.7, fog: '#e8d0b0', fogD: 0.0001, exp: 0.95, stars: 0 },
};
const _c1 = new THREE.Color(), _c2 = new THREE.Color();
function mixCol(a, b, k) { return _c1.set(a).lerp(_c2.set(b), k).clone(); }
function applyEnv(aName, bName = aName, k = 0) {
  const A = PRESETS[aName], B = PRESETS[bName], L = (x, y) => lerp(x, y, k);
  skyU.top.value.copy(mixCol(A.top, B.top, k)); skyU.hor.value.copy(mixCol(A.hor, B.hor, k)); skyU.sunCol.value.copy(mixCol(A.sun, B.sun, k));
  const el = THREE.MathUtils.degToRad(L(A.sunEl, B.sunEl)), az = THREE.MathUtils.degToRad(L(A.sunAz, B.sunAz));
  const dir = new THREE.Vector3(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)).normalize();
  skyU.sunDir.value.copy(dir); skyU.stars.value = L(A.stars, B.stars);
  sun.color.copy(mixCol(A.sun, B.sun, k)); sun.intensity = L(A.sunI, B.sunI);
  sun.target.position.copy(shadowCenter); sun.position.copy(shadowCenter).addScaledVector(dir, 400);
  hemi.color.copy(mixCol(A.hemiSky, B.hemiSky, k)); hemi.groundColor.copy(mixCol(A.hemiGnd, B.hemiGnd, k)); hemi.intensity = L(A.hemiI, B.hemiI);
  world.fog.color.copy(mixCol(A.fog, B.fog, k)); world.fog.density = L(A.fogD, B.fogD);
  renderer.toneMappingExposure = L(A.exp, B.exp);
  cityU.fogCol.value.copy(world.fog.color);
}

let shadowCenter = TEMPLE.clone();
function setShadow(c, half) { shadowCenter.copy(c); const sc = sun.shadow.camera; sc.left = sc.bottom = -half; sc.right = sc.top = half; sc.updateProjectionMatrix(); }
// ================= CAMERA UTIL =================
const _m = new THREE.Matrix4();
function lookQuat(pos, target, roll = 0) { _m.lookAt(pos, target, new THREE.Vector3(0, 1, 0)); const q = new THREE.Quaternion().setFromRotationMatrix(_m); if (roll) q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), roll)); return q; }
function setCam(pos, target, fov = 55, roll = 0) { cam.position.copy(pos); cam.quaternion.copy(lookQuat(pos, target, roll)); cam.fov = fov; cam.updateProjectionMatrix(); }
function above(v, clear) { const g = terrainH(v.x, v.z); if (v.y < g + clear) v.y = g + clear; return v; }
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
function spline(pts, t) { return new THREE.CatmullRomCurve3(pts, false, 'centripetal').getPoint(clamp(t)); }

// ================= WORLD STATE PER FRAME =================
function resetWorld(t) {
  templeParts.forEach(p => { p.obj.visible = true; p.obj.scale.set(1, 1, 1); p.obj.position.copy(p.obj.userData.base); });
  oldShrine.visible = false;
  sparkles.forEach(s => s.visible = false); lanterns.forEach(s => s.visible = false); orbTrail.forEach(s => s.visible = false); orb.visible = false;
  diyaLights.forEach(s => s.visible = false);
  clouds.forEach(s => { s.visible = true; s.position.copy(s.userData.base); s.position.x += t * s.userData.drift; s.material.opacity = s.userData.mist ? 0.2 : 0.75; });
  cityGroup.visible = false; cityGroup.userData.pts.material.uniforms.time.value = t;
  sun.castShadow = true;
  girl.visible = false; dadi.visible = false; girl.rotation.set(0, 0, 0); setShadow(TEMPLE, 70);
  const gu = girl.userData; gu.armL.rotation.set(0, 0, 0); gu.armR.rotation.set(0, 0, 0); gu.head.rotation.set(0, 0, 0); walkGirl(0, 0); walkDadi(0, 0);
}
function templeBuild(p, t) { // p: 0 => old shrine, 1 => new temple complete
  const span = 6.6; // max order
  templeParts.forEach(pt => { const k = clamp((p * (span + 1.2) - pt.order) / 1.0); pt.obj.visible = k > 0.001;
    const e = easeOutBack(k); pt.obj.scale.set(Math.max(0.001, e), Math.max(0.001, e), Math.max(0.001, e)); pt.obj.position.copy(pt.obj.userData.base); pt.obj.position.y += (1 - easeOut(k)) * 12; });
  oldShrine.visible = p < 0.18; oldShrine.scale.setScalar(Math.max(0.001, 1 - smooth(0.02, 0.18, p)));
  // sparkles spiral up around the temple while building
  const r = rng(9);
  sparkles.forEach((s, i) => { const ph = r(), sp = 0.5 + r(); const life = (t * 0.6 * sp + ph) % 1; const a = r() * 6.28 + t * 0.8;
    const rad = 6 + r() * 16; s.visible = p > 0.02 && p < 1.05; s.position.set(TEMPLE.x - 2 + Math.cos(a) * rad, TEMPLE.y + life * 28, TEMPLE.z + Math.sin(a) * rad);
    s.material.opacity = Math.sin(life * Math.PI) * clamp(1.2 - p) * 1.0; s.scale.setScalar(0.8 + r() * 1.6); });
}

// ================= PHOTO SCENES (built after textures load) =================
let PT, PP;

// ================= TIMELINE =================
// shots: [start, end, fn(localT 0..1, t) => {scene, camera, post}]
const baseShots = [];
function shot(a, b, fn) { baseShots.push({ a, b, fn }); }
const shots = [];

// S1: top-down above the clouds -> descend through clouds -> reveal the hills of Mauli
shot(0, 5.7, (u, t) => {
  applyEnv('morning');
  templeBuild(0, t);
  const e = ease(u);
  const pos = V3(lerp(-250, -420, e), lerp(2300, HK + 260, ease(clamp(u * 1.05))), lerp(700, 640, e));
  above(pos, 120);
  const qDown = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2 + 0.001, 0.0 + u * 0.6, 0, 'YXZ'));
  const target = V3(KP.x, HK, KP.y);
  const qLook = lookQuat(pos, target);
  clouds.forEach((c, i) => { if (!c.userData.mist) { c.visible = i % 3 === 0; c.material.opacity *= 0.55; } });
  cam.position.copy(pos); cam.quaternion.copy(qDown).slerp(qLook, smooth(0.25, 0.85, u)); cam.fov = lerp(60, 50, e); cam.updateProjectionMatrix();
  return { scene: world, camera: cam, post: { bloom: 0.2, vig: 0.4, warm: 0.15 } };
});
// A: the little girl on the terrace edge, looking at the mountains and the temple hill
const toTemple = (() => { let best = null, bh = 1e9; for (let i = 0; i < 32; i++) { const a = i / 32 * Math.PI * 2, v = new THREE.Vector3(Math.sin(a), 0, Math.cos(a));
  let hsum = 0; for (const d of [60, 150, 300, 600]) hsum += terrainH(KP.x + v.x * d, KP.y + v.z * d); if (hsum < bh) { bh = hsum; best = v; } } return best; })(); // most open view into the valley
const sideDir = new THREE.Vector3(-toTemple.z, 0, toTemple.x);
const gYaw = Math.atan2(toTemple.x, toTemple.z);
shot(5.0, 9.9, (u, t) => {
  applyEnv('morning'); templeBuild(0, t);
  const gp = KPOS.clone().addScaledVector(toTemple, 8);
  place(girl, gp.x, gp.z, gYaw); setShadow(gp, 12);
  const gu = girl.userData; gu.head.rotation.y = Math.sin(t * 0.6) * 0.25; gu.armL.rotation.z = -0.15; gu.armR.rotation.z = 0.15;
  girl.userData.body.rotation.z = Math.sin(t * 1.3) * 0.01;
  const e = ease(u);
  const back = lerp(2.6, 6.0, e), up = lerp(1.25, 2.6, e), side = lerp(-0.6, 1.2, e);
  const pos = gp.clone().addScaledVector(toTemple, -back).addScaledVector(sideDir, side); pos.y = gp.y + up;
  const target = gp.clone().addScaledVector(toTemple, lerp(6, 30, e)); target.y = gp.y + lerp(1.0, -0.5, e);
  setCam(pos, target, lerp(45, 52, e));
  return { scene: world, camera: cam, post: { bloom: 0.25, vig: 0.45, warm: 0.2 } };
});
// B: dadi carries a bundle of grass, the girl walks holding her hand (memories)
shot(9.4, 16.2, (u, t) => {
  applyEnv('golden'); templeBuild(0, t);
  const dir = sideDir.clone(), walk = lerp(-4.5, 3.5, u);
  const dp = KPOS.clone().addScaledVector(dir, walk).addScaledVector(toTemple, 6);
  const yaw = Math.atan2(dir.x, dir.z);
  place(dadi, dp.x, dp.z, yaw);
  const gp = dp.clone().addScaledVector(toTemple, -0.62).addScaledVector(dir, 0.1); place(girl, gp.x, gp.z, yaw);
  const ph = t * 5.2; walkDadi(ph); walkGirl(ph * 1.25);
  dadi.userData.armR.rotation.set(-0.15, 0, 0.42); girl.userData.armR.rotation.set(-0.1, 0, 0.55); girl.userData.head.rotation.y = 0.5 + Math.sin(t * 0.8) * 0.15;
  setShadow(dp, 10);
  const e = ease(u);
  const ang = lerp(0.9, 0.35, e), dist = lerp(4.8, 3.6, e);
  const off = dir.clone().multiplyScalar(Math.cos(ang) * dist).addScaledVector(toTemple, -Math.sin(ang) * dist);
  const mid = dp.clone().addScaledVector(toTemple, -0.3);
  const pos = mid.clone().add(off); pos.y = mid.y + lerp(1.6, 1.25, e);
  const target = mid.clone(); target.y += lerp(1.0, 1.1, e);
  setCam(pos, target, 42);
  return { scene: world, camera: cam, post: { bloom: 0.3, vig: 0.55, sepia: 0.38, warm: 0.4 } };
});
// C: a dream is born — dusk, the girl raises her hands and a light rises into the sky
shot(15.7, 19.9, (u, t) => {
  applyEnv('golden', 'dusk', smooth(0, 0.7, u)); templeBuild(0, t);
  const gp = KPOS.clone().addScaledVector(toTemple, 8);
  place(girl, gp.x, gp.z, gYaw); setShadow(gp, 12);
  const gu = girl.userData, raise = smooth(0.0, 0.3, u);
  gu.armL.rotation.set(-2.6 * raise, 0, -0.25 * raise); gu.armR.rotation.set(-2.6 * raise, 0, 0.25 * raise); gu.head.rotation.x = -0.5 * smooth(0.2, 0.6, u);
  const start = gp.clone().add(V3(0, 1.75, 0)).addScaledVector(toTemple, 0.15);
  const rise = Math.pow(smooth(0.18, 1.0, u), 1.6);
  const op = start.clone().add(V3(0, rise * 180, 0)).addScaledVector(toTemple, rise * 40);
  orb.visible = true; orb.position.copy(op); orb.scale.setScalar(lerp(0.6, 30, smooth(0.15, 0.9, u)) + Math.sin(t * 6) * 0.1);
  orbTrail.forEach((sp, i) => { const k = i / orbTrail.length; sp.visible = u > 0.2; sp.position.copy(start).lerp(op, 1 - k * 0.7); sp.position.x += Math.sin(i * 1.7 + t * 2) * 2 * k; sp.material.opacity = (1 - k) * 0.5; sp.scale.setScalar(lerp(0.3, 8, smooth(0.2, 0.9, u)) * (1 - k) + 0.2); });
  diyaLights.forEach(sp => { sp.visible = true; sp.material.opacity = smooth(0.1, 0.6, u) * 0.9; });
  const e = ease(u);
  const pos = gp.clone().addScaledVector(toTemple, -lerp(3.0, 5.0, e)).addScaledVector(sideDir, lerp(1.2, 2.0, e)); pos.y = gp.y + lerp(0.7, 0.5, e);
  const target = gp.clone().addScaledVector(toTemple, 2); target.y = lerp(gp.y + 1.4, op.y * 0.8 + gp.y * 0.2, smooth(0.25, 1, u));
  setCam(pos, target, lerp(48, 60, e));
  return { scene: world, camera: cam, post: { bloom: 0.75, vig: 0.5, warm: 0.3 } };
});
// S4: the city — study, hard work, standing on her own feet (night)
shot(19.5, 26.2, (u, t) => {
  applyEnv('night'); cityGroup.visible = true; cityU.night.value = 1; cityU.fogD.value = 0.0007; sun.castShadow = false;
  const z = lerp(600, -1500, u); const y = lerp(28, 170, ease(u));
  const pos = V3(CITY.x + Math.sin(u * 3) * 6, y, CITY.z + z);
  const target = V3(CITY.x + Math.sin(u * 3 + 0.4) * 30, y + lerp(-6, -60, u), CITY.z + z - 400);
  setCam(pos, target, lerp(62, 56, u), Math.sin(u * 4) * 0.04);
  return { scene: world, camera: cam, post: { bloom: 1.0, vig: 0.5, warm: 0 } };
});
// S5: success in the city, but she never forgot her soil — dawn above the skyline
shot(25.8, 30.4, (u, t) => {
  applyEnv('night', 'dawnCity', smooth(0, 0.9, u)); cityGroup.visible = true; cityU.night.value = 1 - smooth(0.2, 1, u) * 0.6; cityU.fogD.value = 0.0004; sun.castShadow = false;
  const ang = lerp(-0.6, 0.5, ease(u));
  const pos = V3(CITY.x + Math.sin(ang) * 900, lerp(420, 520, u), CITY.z - 900 + Math.cos(ang) * 900);
  const target = V3(CITY.x, 80, CITY.z - 900);
  setCam(pos, target, 52);
  return { scene: world, camera: cam, post: { bloom: 0.8, vig: 0.5, warm: 0.1 } };
});
// S6: she returns — fast flight over the ridges to Mauli at sunrise
shot(30.0, 35.8, (u, t) => {
  applyEnv('sunrise');
  templeBuild(0, t);
  const e = ease(u);
  const pos = spline([V3(1400, 950, 4200), V3(700, 760, 2600), V3(260, 520, 1300), V3(140, TEMPLE.y + 140, 520)], e);
  above(pos, 60);
  const target = spline([V3(200, 300, 1500), V3(0, TEMPLE.y, 300), V3(-150, TEMPLE.y - 30, 150), V3(-120, TEMPLE.y - 10, 60)], e);
  setCam(pos, target, lerp(58, 50, e), lerp(-0.12, 0, e));
  return { scene: world, camera: cam, post: { bloom: 0.45, vig: 0.4, warm: 0.3 } };
});
// S7: the temple is rebuilt — orbit while it assembles, golden hour
shot(35.4, 40.4, (u, t) => {
  applyEnv('golden');
  templeBuild(smooth(0.02, 0.62, u), t);
  const ang = lerp(0.35, 1.75, ease(u)), rad = lerp(70, 48, ease(u));
  const pos = V3(TEMPLE.x + Math.sin(ang) * rad, TEMPLE.y + lerp(26, 14, u), TEMPLE.z + Math.cos(ang) * rad);
  const target = V3(TEMPLE.x, TEMPLE.y + lerp(7, 9, u), TEMPLE.z);
  setCam(pos, target, 50);
  return { scene: world, camera: cam, post: { bloom: 0.55, vig: 0.45, warm: 0.25 } };
});
// S8: the real temple photo, in 3D depth
shot(40.0, 44.4, (u, t) => photoShot(PT, u, t, { warm: 0.15, sweep: true }));
// S9: Rajni's photo, in 3D depth
shot(44.0, 48.4, (u, t) => photoShot(PP, u, t, { warm: 0.2, sweep: false }));
// S10: HOPE — sunrise above Mauli, lanterns of hope rise from the village
shot(48.0, 60.0, (u, t) => {
  applyEnv('sunrise');
  const e = ease(clamp(u * 1.1));
  const pos = spline([V3(VIL.x - 120, villageY + 30, VIL.y + 330), V3(VIL.x - 60, villageY + 160, VIL.y + 620), V3(VIL.x + 60, villageY + 380, VIL.y + 980), V3(VIL.x + 180, villageY + 560, VIL.y + 1350)], e);
  above(pos, 25);
  const target = V3(lerp(VIL.x, -120, e), lerp(villageY + 60, TEMPLE.y + 120, e), lerp(VIL.y, 150, e));
  setCam(pos, target, lerp(50, 56, e));
  const r = rng(55);
  lanterns.forEach((s) => { const hp = housePositions[Math.floor(r() * housePositions.length)]; const delay = r() * 5, sp = 18 + r() * 14; const age = (t - 48.3 - delay);
    s.visible = age > 0; if (!s.visible) return; s.position.set(hp.x + Math.sin(age * 0.7 + r() * 6) * 8 + age * 4, hp.y + 8 + age * sp, hp.z + Math.cos(age * 0.5) * 8 - age * 3);
    s.material.opacity = smooth(0, 0.8, age) * 0.95; s.scale.setScalar(9 + Math.sin(age * 9 + delay * 7) * 0.8); });
  return { scene: world, camera: cam, post: { bloom: 0.6, vig: 0.4, warm: 0.3 } };
});


// ================= EDIT: short cuts (2–3 s each), each with its own camera angle =================
const [S1, SA, SB, SC, S4, S5, S6, S7, S8, S9, S10] = baseShots;
function cut(a, b, base, u0, u1, camFn) {
  shots.push({ a, b, fn: (u, t) => { const uu = lerp(u0, u1, u); const r = base.fn(uu, t); if (camFn) camFn(u, t, uu, r); return r; } });
}
const gPos = () => KPOS.clone().addScaledVector(toTemple, 8);
const dPos = uu => KPOS.clone().addScaledVector(sideDir, lerp(-4.5, 3.5, uu)).addScaledVector(toTemple, 6);
cut(0.0, 2.8, S1, 0.0, 0.42);
cut(2.8, 5.3, S1, 0.55, 1.0);
cut(5.0, 7.4, SA, 0.0, 0.4);
cut(7.4, 9.9, SA, 0.5, 1.0, (u) => { const gp = gPos(); const pos = gp.clone().addScaledVector(toTemple, lerp(2.6, 2.2, u)).addScaledVector(sideDir, 0.9); pos.y = gp.y + 0.55;
  const tg = gp.clone(); tg.y = gp.y + 1.0; setCam(pos, tg, 44); girl.userData.head.rotation.y = 0.15; });
cut(9.5, 12.0, SB, 0.0, 0.38);
cut(12.0, 14.0, SB, 0.38, 0.68, (u, t, uu) => { const dp = dPos(uu); const pos = dp.clone().addScaledVector(sideDir, lerp(2.6, 2.3, u)).addScaledVector(toTemple, 0.5); pos.y = dp.y + 0.45;
  const tg = dp.clone(); tg.y += 1.55; setCam(pos, tg, 50); });
cut(14.0, 16.2, SB, 0.68, 1.0, (u, t, uu) => { const dp = dPos(uu); const pos = dp.clone().addScaledVector(sideDir, -lerp(5.0, 6.0, u)).addScaledVector(toTemple, -1.2); pos.y = dp.y + 2.6;
  const tg = dp.clone().addScaledVector(sideDir, 6); tg.y += 0.4; setCam(pos, tg, 50); });
cut(15.8, 17.9, SC, 0.0, 0.5);
cut(17.9, 19.9, SC, 0.5, 1.0, (u, t) => { const gp = gPos(); const pos = gp.clone().addScaledVector(toTemple, -12).addScaledVector(sideDir, 3.5); pos.y = gp.y + 0.8;
  const tg = gp.clone().addScaledVector(toTemple, 30); tg.y = gp.y + lerp(30, 70, u); setCam(pos, tg, 62); orb.scale.setScalar(9); orbTrail.forEach(sp => sp.scale.multiplyScalar(0.4)); clouds.forEach(c => { c.visible = false; }); });
cut(19.5, 21.9, S4, 0.0, 0.42);
cut(21.9, 24.0, S4, 0.42, 0.7, (u) => { const z = CITY.z - lerp(420, 520, u); const pos = V3(CITY.x + 18, 5, z); setCam(pos, V3(CITY.x + 70, 260, z - 90), 72, 0.1); });
cut(24.0, 26.2, S4, 0.7, 1.0);
cut(25.8, 28.1, S5, 0.0, 0.45);
cut(28.1, 30.4, S5, 0.6, 1.0, (u) => { const pos = V3(CITY.x - 160, lerp(230, 260, u), CITY.z - 700 + u * 40); setCam(pos, V3(CITY.x + 500, 330, CITY.z - 1500), 55); });
cut(30.0, 32.9, S6, 0.0, 0.5);
cut(32.9, 35.8, S6, 0.55, 1.0);
cut(35.4, 37.9, S7, 0.0, 0.5);
cut(37.9, 40.4, S7, 0.5, 1.0, (u) => { const pos = TEMPLE.clone().add(V3(lerp(17, 13, u), 2.0, lerp(24, 20, u))); setCam(pos, TEMPLE.clone().add(V3(-6, lerp(9, 12, u), -4)), 44); });
cut(40.0, 42.2, S8, 0.0, 0.5);
cut(42.2, 44.4, S8, 0.5, 1.0, (u) => { if (LAND) { PT.c.position.set(lerp(0.8, 0.5, u), 0.3, lerp(5.6, 5.0, u)); PT.c.lookAt(0.2, 0.2, 0.4); } else { PT.c.position.set(lerp(1.0, 0.7, u), 0.55, lerp(3.4, 3.0, u)); PT.c.lookAt(0.25, 0.45, 0.4); } });
cut(44.0, 46.2, S9, 0.0, 0.5);
cut(46.2, 48.4, S9, 0.5, 1.0, (u) => { if (LAND) { PP.c.position.set(lerp(-0.2, 0.0, u), 0.2, lerp(6.0, 5.5, u)); PP.c.lookAt(0.2, 0.15, 0.3); } else { PP.c.position.set(lerp(-0.4, -0.25, u), 0.5, lerp(4.2, 3.8, u)); PP.c.lookAt(0, 0.45, 0.3); } });
cut(48.0, 51.0, S10, 0.0, 0.25);
cut(51.0, 53.9, S10, 0.25, 0.55, (u, t) => { const pos = V3(VIL.x + 60, villageY + 6, VIL.y + 110); above(pos, 6); setCam(pos, V3(VIL.x - 20, villageY + lerp(90, 160, u), VIL.y - 40), 64); });
cut(53.9, 56.5, S10, 0.55, 0.8);
cut(56.5, 60.0, S10, 0.8, 1.0);

function photoShot(P, u, t, o) {
  const e = ease(u);
  const ang = lerp(-0.22, 0.22, e), dist = lerp(6.4, 5.0, e);
  P.c.position.set(Math.sin(ang) * dist, lerp(0.35, -0.15, e), Math.cos(ang) * dist);
  P.c.lookAt(0, lerp(0.05, -0.05, e), 0.3); P.c.updateProjectionMatrix();
  P.card.rotation.set(lerp(0.05, -0.03, e), lerp(0.06, -0.06, e), 0);
  P.frame.rotation.copy(P.card.rotation);
  P.U.sweep.value = o.sweep ? lerp(-0.4, 2.0, smooth(0.2, 0.85, u)) : -2;
  P.U.warm.value = o.warm;
  P.dust.forEach(s => { const d = s.userData; s.position.set(d.x + Math.sin(t * d.sp * 3 + d.ph) * 0.2, d.y + t * d.sp, d.z); s.position.y = ((s.position.y + 3.5) % 7 + 7) % 7 - 3.5; s.scale.setScalar(d.sz); s.material.opacity = 0.6 + 0.4 * Math.sin(t * 2 + d.ph); });
  P.bgm.position.x = Math.sin(ang) * -1.2;
  return { scene: P.sc, camera: P.c, post: { bloom: 0.3, vig: 0.45, warm: o.warm, exp: 1.35 } };
}

// ---------------- DOM overlays ----------------
const $ = id => document.getElementById(id);
const CAPS = [
  [0.15, 4.1, 'पौड़ी गढ़वाल के <span class=hl>मोली गाँव</span> में एक छोटी सी बच्ची ने'],
  [4.1, 6.4, 'बचपन से ही पहाड़ों की खूबसूरती के साथ'],
  [6.4, 9.0, 'यहाँ की जिंदगी का <span class=hl>संघर्ष</span> भी देखा था।'],
  [9.45, 11.75, 'जब भी वो अपने परिवार के साथ गाँव आती,'],
  [11.75, 15.7, 'अपनी <span class=hl>दादी</span> के साथ उस कठिन जीवन को करीब से महसूस करती।'],
  [15.85, 19.2, 'शायद तभी उसके मन में एक <span class=hl>सपना</span> जन्म लेने लगा था।'],
  [19.5, 22.0, 'वक्त बीता, वो पहाड़ों से बाहर आई,'],
  [22.0, 25.55, '<span class=hl>पढ़ाई</span> की, <span class=hl>मेहनत</span> की और अपने पैरों पर खड़ी हुई।'],
  [25.65, 29.8, 'लेकिन शहर में सफलता पाने के बाद भी वो अपनी <span class=hl>मिट्टी</span> को नहीं भूली।'],
  [29.95, 31.35, 'वो लौटी अपने गाँव,'],
  [31.4, 35.35, 'उसी <span class=hl>मोली</span> में, जहाँ उसके सपनों ने पहली बार जन्म लिया था।'],
  [35.4, 37.6, 'उसने गाँव के <span class=hl>विकास</span> की शुरुआत की,'],
  [37.6, 40.2, 'एक छोटे से मंदिर को <span class=hl>भव्य स्वरूप</span> दिया'],
  [40.2, 41.8, 'और अपनी जन्मभूमि के लिए'],
  [41.8, 43.95, 'कुछ कर गुजरने की <span class=hl>मिसाल</span> कायम की।'],
  [44.05, 47.8, 'आज वही रजनी नेगी, <span class=hl>रजनी होप</span> के नाम से जानी जाती हैं।'],
  [47.9, 50.0, '<span class=hl>HOPE</span> सिर्फ एक नाम नहीं,'],
  [50.0, 52.6, 'बल्कि एक सोच है, एक विश्वास है,'],
  [52.6, 55.3, 'एक ऐसी <span class=hl>उम्मीद</span> है जो पहाड़ों से उठी'],
  [55.3, 58.5, 'और आज दूसरों के सपनों को भी <span class=hl>नई उड़ान</span> दे रही है।'],
];
function show(el, op, ty = 0, sc = 1, extra = '') { el.style.opacity = op.toFixed(3); el.style.transform = `translateY(${ty.toFixed(1)}px) scale(${sc.toFixed(4)}) ${extra}`; el.style.visibility = op > 0.003 ? 'visible' : 'hidden'; }
const win = (t, a, b, fi = 0.35, fo = 0.35) => smooth(a, a + fi, t) * (1 - smooth(b - fo, b, t));
let lastCap = -1;
function overlays(t) {
  // caption
  let ci = CAPS.findIndex(c => t >= c[0] && t < c[1]);
  const capEl = $('cap');
  if (ci !== lastCap) { capEl.innerHTML = ci >= 0 ? CAPS[ci][2] : ''; lastCap = ci; }
  if (ci >= 0) { const [a, b] = CAPS[ci]; const k = smooth(a, a + 0.18, t); const o = 1 - smooth(b - 0.12, b, t) * (ci + 1 < CAPS.length && Math.abs(CAPS[ci + 1][0] - b) < 0.2 ? 0 : 1);
    show(capEl, k * o * (1 - smooth(58.6, 59.1, t)), (1 - easeOut(k)) * 26, 0.96 + 0.04 * easeOut(k)); } else show(capEl, 0);
  // opening titles
  const o1 = win(t, 1.2, 8.8, 0.8, 0.7);
  $('kicker').textContent = 'उत्तराखंड · पौड़ी गढ़वाल'; show($('kicker'), o1, (1 - smooth(1.2, 2.2, t)) * 30);
  $('title').textContent = 'मोली गाँव'; show($('title'), win(t, 1.8, 8.8, 0.9, 0.7), (1 - easeOut(smooth(1.8, 3, t))) * 40, 0.92 + 0.08 * easeOut(smooth(1.8, 3, t)) + (t - 1.8) * 0.004);
  $('sub').textContent = 'एक सपना · एक संघर्ष · एक उम्मीद'; show($('sub'), win(t, 3.0, 8.8, 0.8, 0.7), 0);
  // section words
  let wtxt = '', wop = 0, wsc = 1;
  const W_ = [[10.2, 15.4, 'यादें'], [16.6, 19.3, 'एक सपना'], [20.2, 21.9, 'पढ़ाई'], [22.3, 23.9, 'मेहनत'], [24.0, 25.6, 'आत्मनिर्भर'], [26.6, 29.7, 'अपनी मिट्टी'], [30.2, 33.2, 'घर वापसी'], [36.0, 39.9, 'नव निर्माण']];
  for (const [a, b, s] of W_) { const o = win(t, a, b, 0.3, 0.35); if (o > 0) { wtxt = s; wop = o; wsc = 0.9 + 0.1 * easeOutBack(smooth(a, a + 0.5, t)) + (t - a) * 0.01; } }
  if ($('words').textContent !== wtxt) $('words').textContent = wtxt; show($('words'), wop, 0, wsc);
  // name reveal on the portrait
  const nk = smooth(45.2, 45.5, t);
  $('name').textContent = t < 45.9 ? 'रजनी नेगी' : 'रजनी होप';
  const swap = 1 - Math.min(smooth(45.6, 45.9, t), 1 - smooth(45.9, 46.2, t));
  show($('name'), win(t, 44.4, 48.1, 0.4, 0.3) * swap, (1 - easeOut(smooth(44.4, 45, t))) * 30);
  $('nameSub').textContent = 'पहाड़ की बेटी · HOPE की सोच'; show($('nameSub'), win(t, 46.3, 48.1, 0.4, 0.3), 0);
  // HOPE
  const hk = smooth(48.2, 49.2, t);
  show($('hope'), hk * (1 - smooth(55.0, 55.6, t)), (1 - easeOut(hk)) * 60, 0.8 + 0.2 * easeOut(hk) + (t - 48.2) * 0.006);
  $('hope').style.letterSpacing = `${lerp(80, 26, easeOut(hk))}px`;
  const subs = [[50.0, 51.3, 'एक सोच'], [51.3, 52.6, 'एक विश्वास'], [52.6, 55.2, 'एक उम्मीद']];
  let st = '', so = 0; for (const [a, b, s] of subs) { const o = win(t, a, b, 0.25, 0.25); if (o > 0) { st = s; so = o; } }
  if ($('hopeSub').textContent !== st) $('hopeSub').textContent = st; show($('hopeSub'), so, 0, 0.95 + so * 0.05);
  // end card
  show($('endTitle'), win(t, 55.6, 60.5, 0.8, 0.5), (1 - easeOut(smooth(55.6, 56.6, t))) * 30, 1 + (t - 55.6) * 0.008);
  show($('endSub'), win(t, 56.3, 60.5, 0.7, 0.5), 0);
  show($('endTag'), win(t, 56.8, 60.5, 0.7, 0.5), 0);
  $('black').style.opacity = (smooth(0, 0.6, -t + 0.6) + smooth(59.0, 59.8, t)).toFixed(3);
}

// ---------------- render ----------------
function renderShot(s, t, target) {
  const u = clamp((t - s.a) / (s.b - s.a));
  resetWorld(t);
  renderer.toneMappingExposure = 1;
  const r = s.fn(u, t);
  if (r.scene === world) {
    cam.rotateZ(noise(t * 0.35, 4.1) * 0.006); cam.rotateX(noise(t * 0.4, 8.7) * 0.004); cam.rotateY(noise(t * 0.3, 2.9) * 0.004);
    sky.position.copy(r.camera.position);
    clouds.forEach(c => { const d = c.position.distanceTo(r.camera.position); c.material.opacity *= smooth(c.scale.x * 0.35, c.scale.x * 1.4, d); });
  }
  r.post.exp = r.post.exp ?? renderer.toneMappingExposure;
  renderer.setRenderTarget(target); renderer.clear(); renderer.render(r.scene, r.camera);
  return r.post;
}
function renderAt(t) {
  const act = shots.filter(s => t >= s.a && t < s.b);
  if (!act.length) act.push(shots[shots.length - 1]);
  const A = act[0], B = act[1];
  const pA = renderShot(A, t, rtA);
  let k = 0, pB = pA;
  if (B) { pB = renderShot(B, t, rtB); k = smooth(B.a, A.b, t); }
  renderer.setRenderTarget(null);
  mixPass.uniforms.k.value = k;
  const P = (key, d = 0) => lerp(pA[key] ?? d, pB[key] ?? d, k);
  bloom.strength = P('bloom', 0.3);
  grade.uniforms.sepia.value = P('sepia'); grade.uniforms.vig.value = P('vig', 0.4); grade.uniforms.warm.value = P('warm');
  grade.uniforms.time.value = t;
  renderer.toneMappingExposure = P('exp', 1);
  // flash transitions (into the city, and the return home)
  grade.uniforms.flash.value = Math.max(0, 1 - Math.abs(t - 19.65) / 0.3) * 0.8 + Math.max(0, 1 - Math.abs(t - 30.15) / 0.3) * 0.7 + Math.max(0, 1 - Math.abs(t - 48.1) / 0.35) * 0.6;
  grade.uniforms.fade.value = 0;
  composer.render();
  overlays(t);
}

(async () => {
  const [tT, tTd, tTb, tP, tPd, tPb] = await Promise.all([loadTex('assets/temple.jpg'), loadLin('assets/temple_depth.png'), loadTex('assets/temple_bg.jpg'), loadTex('assets/portrait.jpg'), loadLin('assets/portrait_depth.png'), loadTex('assets/portrait_bg.jpg')]);
  PT = photoScene(tT, tTd, tTb, 1.0); PT.U.inset.value = 0.035;
  PP = photoScene(tP, tPd, tPb, 1976 / 1648); PP.U.amount.value = 0.35;
  PP.card.scale.setScalar(0.82); PP.frame.scale.setScalar(0.82);
  PT.card.position.y = 0.25; PT.frame.position.y = 0.25; PP.card.position.y = 0.55; PP.frame.position.y = 0.55;
  if (LAND) {
    PT.card.scale.setScalar(1.45); PT.frame.scale.setScalar(1.45); PT.card.position.y = PT.frame.position.y = 0.12;
    PP.card.scale.setScalar(1.15); PP.frame.scale.setScalar(1.15); PP.card.position.set(-1.3, 0.12, 0); PP.frame.position.set(-1.3, 0.12, -0.05);
  }
  await document.fonts.load('400 100px Rozha', 'मोली'); await document.fonts.load('800 60px Mukta', 'मोली HOPE'); await document.fonts.load('600 60px Mukta', 'मोली'); await document.fonts.load('700 100px Cinzel', 'HOPE');
  await document.fonts.ready;
  window.renderAt = renderAt;
  renderAt(parseFloat(params.get('t') || '3'));
  window.__ready = true;
})();
