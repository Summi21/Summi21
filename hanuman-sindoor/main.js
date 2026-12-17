// हनुमान जी और सिंदूर — 3D toy-cartoon reel, 1080x1920, deterministic render(t)
import * as THREE from 'three';
import { makePost } from '/core/three/post.js';

const W = innerWidth, H = innerHeight;
const DUR = 39;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, u) => a + (b - a) * u;
const ss = u => { u = clamp(u); return u * u * (3 - 2 * u); };
const seg = (t, a, b) => clamp((t - a) / (b - a));
const eio = u => { u = clamp(u); return u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);

const LIP = await (await fetch('lipsync.json')).json();

// ---------- renderer ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, W / H, .05, 400);
const post = makePost(renderer, scene, camera, W, H, { ssaa: 1, ao: false });
post.bloom.strength = .35; post.bloom.threshold = .9; post.bloom.radius = .5;
post.vig.uniforms.amt.value = .45; post.vig.uniforms.warm.value = .35; post.vig.uniforms.contrast.value = .18; post.vig.uniforms.sat.value = 1.12;

const ov = document.getElementById('ov'); ov.width = W; ov.height = H; const ox = ov.getContext('2d');

// ---------- helpers ----------
const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: o.r ?? .6, metalness: o.m ?? 0, emissive: o.e ?? 0x000000, emissiveIntensity: o.ei ?? 1, ...(o.x || {}) });
const GOLD = M(0xe0a33a, { r: .3, m: .85 });
function mesh(geo, mat, parent, x = 0, y = 0, z = 0, cast = true) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; parent && parent.add(m); return m;
}
const sph = r => new THREE.SphereGeometry(r, 32, 20);
const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 8, 16);
function canvasTex(w, h, draw, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  t.anisotropy = 8; return t;
}

// ---------- lights ----------
const hemi = new THREE.HemisphereLight(0xffe7c4, 0x5a3a22, 1.1); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffd59a, 3.2); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .02;
Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: .5, far: 60 });
scene.add(sun, sun.target);
const fill = new THREE.PointLight(0xffb070, 6, 8, 2); scene.add(fill);

// ---------- sky domes ----------
const skyDay = mesh(new THREE.SphereGeometry(180, 32, 16), new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, map: canvasTex(8, 512, (x, w, h) => {
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#6aa6d8'); g.addColorStop(.45, '#bfd8e6'); g.addColorStop(.5, '#ffe2b0'); g.addColorStop(1, '#e0b57a'); x.fillStyle = g; x.fillRect(0, 0, w, h);
}) }), scene, 0, 0, 0, false);
const skyDusk = mesh(new THREE.SphereGeometry(180, 32, 16), new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, map: canvasTex(8, 512, (x, w, h) => {
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#141a3c'); g.addColorStop(.35, '#3b2f6b'); g.addColorStop(.48, '#d0603a'); g.addColorStop(.52, '#f0a050'); g.addColorStop(1, '#2a1a14'); x.fillStyle = g; x.fillRect(0, 0, w, h);
}) }), scene, 0, 0, 0, false);
scene.fog = new THREE.Fog(0xf2d3a0, 12, 60);

// ---------- textures ----------
const marbleTex = canvasTex(512, 512, (x, w, h) => {
  x.fillStyle = '#efe2cc'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 60; i++) { x.strokeStyle = `rgba(190,165,130,${.05 + hash(i) * .12})`; x.lineWidth = 1 + hash(i + 9) * 2; x.beginPath(); let px = hash(i + 1) * w, py = hash(i + 2) * h; x.moveTo(px, py); for (let k = 0; k < 6; k++) { px += (hash(i * 7 + k) - .5) * 120; py += (hash(i * 5 + k) - .3) * 90; x.lineTo(px, py); } x.stroke(); }
  x.strokeStyle = 'rgba(150,110,70,.35)'; x.lineWidth = 3; x.strokeRect(0, 0, w, h);
}, [6, 6]);
const carpetTex = canvasTex(256, 512, (x, w, h) => {
  x.fillStyle = '#9e1b22'; x.fillRect(0, 0, w, h); x.fillStyle = '#e3a73c'; x.fillRect(0, 0, 18, h); x.fillRect(w - 18, 0, 18, h);
  x.fillStyle = 'rgba(240,180,70,.5)'; for (let y = 30; y < h; y += 64) { x.beginPath(); x.moveTo(w / 2, y); x.lineTo(w / 2 + 30, y + 26); x.lineTo(w / 2, y + 52); x.lineTo(w / 2 - 30, y + 26); x.fill(); }
}, [1, 4]);
const sindoorTex = canvasTex(256, 256, (x, w, h) => {
  x.fillStyle = '#ff4a12'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 1400; i++) { x.fillStyle = `rgba(${200 + hash(i) * 55 | 0},${40 + hash(i + 3) * 60 | 0},10,.5)`; x.fillRect(hash(i + 1) * w, hash(i + 2) * h, 2, 2); }
});

// ---------- characters ----------
// pose: {x,y,z,ry, armL:[flex,abd], armR, legL, legR, headYaw, headTilt, headPitch, mouth, blink, lean, smile, wide}
function makeChar(o) {
  const root = new THREE.Group(); scene.add(root);
  const body = new THREE.Group(); root.add(body);
  const skinM = M(o.skin, { r: .55 }), bodyM = M(o.body ?? o.skin, { r: o.furR ?? .75 }), faceM = M(o.face ?? o.skin, { r: .5 });
  const legH = o.legH ?? .42, hipY = legH + .08;
  const legs = [];
  if (!o.skirt) for (const s of [-1, 1]) {
    const p = new THREE.Group(); p.position.set(s * .12, hipY, 0); body.add(p);
    mesh(cap(.075, legH - .1), bodyM, p, 0, -(legH) / 2, 0);
    mesh(sph(.1), skinM, p, 0, -legH + .02, .05).scale.set(1, .6, 1.5);
    legs.push(p);
  }
  const torso = new THREE.Group(); torso.position.y = hipY; body.add(torso);
  mesh(cap(.24, .26), o.torsoM ? o.torsoM : bodyM, torso, 0, .27, 0).scale.set(1, 1, .85);
  if (o.belly) mesh(sph(.2), faceM, torso, 0, .22, .09).scale.set(.9, 1.1, .6);
  if (o.dhoti) { mesh(new THREE.CylinderGeometry(.25, .3, .32, 24), o.dhoti, torso, 0, .02, 0); mesh(new THREE.TorusGeometry(.255, .025, 8, 32), GOLD, torso, 0, .17, 0).rotation.x = Math.PI / 2; }
  if (o.skirt) { mesh(new THREE.CylinderGeometry(.24, .44, legH + .14, 32), o.skirt, torso, 0, -legH / 2 + .02, 0); mesh(new THREE.TorusGeometry(.43, .03, 8, 40), GOLD, torso, 0, -legH - .04, 0).rotation.x = Math.PI / 2; }
  if (o.pallu) { const p = mesh(new THREE.BoxGeometry(.16, .62, .05), o.pallu, torso, .06, .3, .2); p.rotation.z = .55; }
  if (o.necklace) { const n = mesh(new THREE.TorusGeometry(.17, .022, 8, 32), GOLD, torso, 0, .48, .05); n.rotation.x = 1.2; }
  // arms
  const arms = [];
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(s * .27, .46, 0); torso.add(sh);
    mesh(cap(.07, .28), o.armM ?? bodyM, sh, 0, -.2, 0);
    mesh(sph(.085), skinM, sh, 0, -.4, 0);
    if (o.bangles) mesh(new THREE.TorusGeometry(.075, .018, 8, 20), GOLD, sh, 0, -.32, 0).rotation.x = Math.PI / 2;
    arms.push(sh);
  }
  // head
  const neck = new THREE.Group(); neck.position.y = .62; torso.add(neck);
  const head = new THREE.Group(); head.position.y = .3; neck.add(head);
  const hr = o.headR ?? .33;
  mesh(sph(hr), o.headM ?? (o.headBody ? bodyM : faceM), head);
  let mouthParent = head, mouthZ = hr * .93, mouthY = -.13;
  if (o.muzzle) {
    mesh(sph(.2), faceM, head, 0, -.08, .17).scale.set(1.25, .85, .85);
    mouthZ = .34; mouthY = -.12;
    mesh(sph(.045), M(0x3a2216, { r: .3 }), head, 0, -.01, .33).scale.set(1.3, .8, 1);
  }
  if (o.ears) for (const s of [-1, 1]) { const e = mesh(sph(.1), bodyM, head, s * .34, .03, -.02); e.scale.set(.5, 1, .9); mesh(sph(.06), faceM, e, s * .02, 0, .02); }
  // eyes
  const eyes = [], irisM = M(o.iris ?? 0x5a3416, { r: .25 }), whiteM = M(0xffffff, { r: .2 }), hiM = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const lidM = o.lidM ?? (o.headBody ? bodyM : faceM);
  for (const s of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(s * .12, .05, hr * .8); head.add(e);
    mesh(sph(.095), whiteM, e).scale.set(1, 1.15, .6);
    mesh(sph(.058), irisM, e, 0, -.005, .04).scale.set(1, 1.1, .6);
    mesh(sph(.03), M(0x0a0604, { r: .1 }), e, 0, -.005, .065).scale.set(1, 1.1, .5);
    mesh(sph(.016), hiM, e, s * -.018 + .015, .025, .08, false);
    const lid = mesh(new THREE.SphereGeometry(.1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), lidM, e, 0, 0, 0, false);
    lid.scale.set(1.02, 1.2, .66);
    const brow = mesh(cap(.018, .09), M(o.brow ?? 0x2a1608), head, s * .12, .19, hr * .86, false); brow.rotation.z = Math.PI / 2 + s * .12;
    if (o.lashes) { const l = mesh(new THREE.BoxGeometry(.13, .012, .02), M(0x111111), e, s * .02, .1, .03, false); l.rotation.z = -s * .25; }
    eyes.push({ g: e, lid, brow, s });
  }
  const mouthM = M(0x5a1414, { r: .4 });
  const mouth = mesh(sph(.06), mouthM, mouthParent, 0, mouthY, mouthZ, false); mouth.scale.set(1.3, .25, .5);
  const smileM = mesh(new THREE.TorusGeometry(.06, .012, 8, 24, Math.PI), mouthM, mouthParent, 0, mouthY + .02, mouthZ - .005, false); smileM.rotation.z = Math.PI;
  // extras
  if (o.crown) { mesh(new THREE.CylinderGeometry(hr * .62, hr * .72, .12, 24), GOLD, head, 0, hr * .78, 0); mesh(new THREE.ConeGeometry(hr * .45, o.crown, 24), GOLD, head, 0, hr * .78 + .06 + o.crown / 2, 0); mesh(sph(.04), M(0xd01830, { r: .2, e: 0x400008 }), head, 0, hr * .78, hr * .62); }
  if (o.hair) {
    mesh(sph(hr * 1.04), o.hair, head, 0, .045, -.05).scale.set(1, 1, 1);
    const fr = mesh(sph(hr * 1.02), o.hair, head, 0, .1, .02); fr.scale.set(1.02, .72, 1);
    mesh(sph(.16), o.hair, head, 0, -.05, -.34);
    mesh(cap(.07, .6), o.hair, head, 0, -.5, -.3).rotation.x = .15;
    { const g = new THREE.Group(); g.position.y = .045; g.rotation.y = -Math.PI / 2; head.add(g); const a = mesh(new THREE.TorusGeometry(hr * 1.045, .014, 8, 24, .75), M(0xd01010, { r: .4, e: 0x500000 }), g, 0, 0, 0, false); a.rotation.z = .95; }
    for (const s of [-1, 1]) mesh(new THREE.TorusGeometry(.035, .012, 8, 16), GOLD, head, s * hr * .98, -.14, .02, false);
  }
  if (o.bindi) mesh(sph(.025), M(0xd40f1a, { r: .3, e: 0x500000 }), head, 0, .16, hr * .97, false);
  if (o.tilak) mesh(new THREE.BoxGeometry(.03, .11, .02), M(0xff6a10, { e: 0x802000 }), head, 0, .17, hr * .96, false);
  let tail = null;
  if (o.tail) {
    const c = new THREE.CatmullRomCurve3([V(0, .05, -.18), V(0, -.05, -.45), V(.1, .2, -.7), V(.15, .7, -.7), V(.02, .95, -.5), V(-.12, .85, -.38)]);
    tail = mesh(new THREE.TubeGeometry(c, 48, .045, 10), bodyM, torso);
    mesh(sph(.06), bodyM, torso, -.12, .85, -.38);
  }
  const ch = { root, body, torso, neck, head, arms, legs, eyes, mouth, smile: smileM, tail, mats: { skinM, bodyM, faceM }, base: { skin: new THREE.Color(o.skin), body: new THREE.Color(o.body ?? o.skin), face: new THREE.Color(o.face ?? o.skin) } };
  ch.pose = p => {
    root.visible = p.vis ?? true;
    root.position.set(p.x ?? 0, p.y ?? 0, p.z ?? 0); root.rotation.y = p.ry ?? 0;
    root.scale.setScalar(p.scale ?? 1);
    body.rotation.x = p.lean ?? 0; body.rotation.z = p.side ?? 0; body.position.y = p.bob ?? 0;
    const A = [p.armL ?? [0, .15], p.armR ?? [0, .15]];
    arms.forEach((a, i) => { const s = i ? 1 : -1; a.rotation.set(0, 0, 0); a.rotation.order = 'ZXY'; a.rotation.z = s * A[i][1]; a.rotation.x = -A[i][0]; });
    const L = [p.legL ?? 0, p.legR ?? 0]; legs.forEach((l, i) => l.rotation.x = L[i]);
    neck.rotation.set(p.headPitch ?? 0, p.headYaw ?? 0, p.headTilt ?? 0);
    const bl = p.blink ?? 0, wide = p.wide ?? 0;
    eyes.forEach(e => { e.lid.rotation.x = lerp(-1.25 - wide * .25, .05, bl); e.g.scale.setScalar(1 + wide * .12); e.brow.position.y = .19 + wide * .04 + (p.browUp ?? 0) * .03; });
    const mo = p.mouth ?? 0, sm = p.smile ?? 0;
    mouth.scale.set(1.3 - mo * .3, .18 + mo * 1.0, .5); mouth.visible = mo > .05 || sm < .3;
    ch.smile.visible = sm >= .3 && mo <= .05;
    if (tail) tail.rotation.z = Math.sin((p.tt ?? 0) * 2.2) * .12;
    if (p.sindoor != null) {
      const u = p.sindoor, S = new THREE.Color(0xff4f14);
      ch.mats.bodyM.color.copy(ch.base.body).lerp(S, u); ch.mats.faceM.color.copy(ch.base.face).lerp(new THREE.Color(0xff7a3a), u); ch.mats.skinM.color.copy(ch.base.skin).lerp(S, u);
      ch.mats.bodyM.map = u > .5 ? sindoorTex : null; ch.mats.bodyM.needsUpdate = true;
      ch.mats.bodyM.emissive.setRGB(.25 * u, .05 * u, 0); ch.mats.faceM.emissive.setRGB(.12 * u, .03 * u, 0);
    }
  };
  return ch;
}

const hanuman = makeChar({ skin: 0x8b5a2b, body: 0x8b5a2b, face: 0xf0c99a, headBody: true, muzzle: true, ears: true, belly: true, iris: 0xd08a1a, crown: .2, tail: true, dhoti: M(0xc0202a, { r: .6 }), necklace: true, tilak: true, legH: .38 });
const hanumanIdol = makeChar({ skin: 0xff4f14, body: 0xff4f14, face: 0xff7a3a, headM: M(0xff4f14, { r: .5, e: 0x401000 }), lidM: M(0xff4f14), muzzle: true, ears: true, belly: true, iris: 0xd08a1a, crown: .26, tail: true, dhoti: M(0xd0a020, { r: .4, m: .3 }), necklace: true, tilak: true, legH: .38 });
const sitaSkin = 0xd39a74;
const sita = makeChar({ skin: sitaSkin, body: sitaSkin, torsoM: M(0xb3122a, { r: .5 }), armM: M(sitaSkin, { r: .55 }), skirt: M(0xb3122a, { r: .45, x: { sheen: 1 } }), pallu: M(0xe0a020, { r: .35, m: .4 }), hair: M(0x16100c, { r: .45 }), bindi: true, lashes: true, bangles: true, necklace: true, iris: 0x4a2810, headR: .32, brow: 0x160c06 });
const ram = makeChar({ skin: 0x4f7fd8, body: 0x4f7fd8, armM: M(0x4f7fd8, { r: .5 }), dhoti: M(0xf1c232, { r: .45, m: .1 }), crown: .42, necklace: true, tilak: true, iris: 0x2a1608, legH: .5 });
const courtiers = [];
const CC = [0x2e6b4f, 0x6b2e5a, 0x2e4a8a, 0x8a5a2e, 0x4f2e6b, 0x7a2e2e];
for (let i = 0; i < 6; i++) courtiers.push(makeChar({ skin: 0xc08a64, body: 0xc08a64, torsoM: M(CC[i]), armM: M(CC[i]), dhoti: M(0xf0e8d8), iris: 0x2a1608, crown: i % 2 ? 0 : .0001, legH: .45 }));

// ---------- SET A: Sita's chamber + corridor (origin) ----------
const setA = new THREE.Group(); scene.add(setA);
const marbleM = M(0xffffff, { r: .35, x: { map: marbleTex } });
mesh(new THREE.PlaneGeometry(30, 30), marbleM, setA, 0, 0, 0, false).rotation.x = -Math.PI / 2;
const wallM = M(0xf3dcb8, { r: .8 });
mesh(new THREE.BoxGeometry(30, 8, .4), wallM, setA, 0, 4, -4.5);
function pillar(parent, x, z, h = 4.2, r = .32) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  mesh(new THREE.BoxGeometry(r * 2.6, .3, r * 2.6), M(0xead6b4, { r: .5 }), g, 0, .15, 0);
  const pts = []; for (let i = 0; i <= 20; i++) { const v = i / 20; pts.push(new THREE.Vector2(r * (1 - .1 * v) + .03 * Math.sin(v * 60), v * h)); }
  mesh(new THREE.LatheGeometry(pts, 32), M(0xf6ead6, { r: .35 }), g, 0, .3, 0);
  mesh(new THREE.CylinderGeometry(r * 1.5, r * .95, .35, 32), M(0xe8c88e, { r: .4, m: .3 }), g, 0, h + .45, 0);
  mesh(new THREE.TorusGeometry(r * .97, .04, 8, 32), GOLD, g, 0, 1.2, 0).rotation.x = Math.PI / 2;
  return g;
}
for (const x of [-6, -3.3, 3.3, 6]) pillar(setA, x, -3.4);
pillar(setA, -3.2, 1.6);
// arches on back wall
for (const x of [-4.6, 0, 4.6]) { const a = mesh(new THREE.CircleGeometry(1.2, 32, 0, Math.PI), M(0x9cc4dc, { r: 1, e: 0xc8e0f0, ei: .6 }), setA, x, 4.1, -4.28, false); mesh(new THREE.PlaneGeometry(2.4, 2.2), a.material, setA, x, 3, -4.28, false); }
// low table + bowl
const table = new THREE.Group(); table.position.set(.1, 0, .75); setA.add(table);
mesh(new THREE.BoxGeometry(1.3, .08, .6), M(0x6b3a1e, { r: .45 }), table, 0, .55, 0);
for (const [a, b] of [[-.55, -.22], [.55, -.22], [-.55, .22], [.55, .22]]) mesh(new THREE.CylinderGeometry(.04, .03, .55, 12), M(0x5a2e16), table, a, .275, b);
const bowlPts = []; for (let i = 0; i <= 16; i++) { const v = i / 16; bowlPts.push(new THREE.Vector2(.02 + Math.sin(v * Math.PI * .5) * .14, v * .1)); }
const bowl = mesh(new THREE.LatheGeometry(bowlPts, 40), new THREE.MeshStandardMaterial({ color: 0xd8d8e0, metalness: 1, roughness: .2, side: THREE.DoubleSide }), table, .32, .59, .05);
mesh(new THREE.CylinderGeometry(.135, .135, .01, 32), M(0xff3a0a, { r: .9, e: 0x601000, ei: .6, x: { map: sindoorTex } }), table, .32, .675, .05);
mesh(new THREE.TorusGeometry(.142, .012, 8, 40), GOLD, table, .32, .69, .05).rotation.x = Math.PI / 2;
mesh(new THREE.CylinderGeometry(.04, .05, .14, 16), M(0xe8d090, { r: .3, m: .6 }), table, -.3, .66, 0);
// mirror frame (foreground in shot 3)
const mirror = new THREE.Group(); mirror.position.set(.05, 1.25, 2.2); setA.add(mirror);
const mf = mesh(new THREE.TorusGeometry(.95, .07, 12, 48), M(0x7a4520, { r: .35, m: .2 }), mirror); mf.scale.set(.8, 1.15, 1);
mesh(new THREE.TorusGeometry(.95, .02, 8, 48), GOLD, mirror, 0, 0, .05).scale.set(.83, 1.18, 1);
// stool
mesh(new THREE.CylinderGeometry(.35, .3, .42, 24), M(0x8a2030, { r: .7 }), setA, 0, .21, -.15);

// ---------- SET B: balcony + storeroom (x = 12) ----------
const setB = new THREE.Group(); setB.position.x = 12; scene.add(setB);
mesh(new THREE.PlaneGeometry(14, 10), marbleM, setB, 0, 0, 0, false).rotation.x = -Math.PI / 2;
for (let i = -6; i <= 6; i++) { mesh(new THREE.CylinderGeometry(.06, .07, .9, 12), M(0xf3e6cc, { r: .4 }), setB, i * .5, .45, -1.6); }
mesh(new THREE.BoxGeometry(7, .12, .3), M(0xe8d4b0, { r: .4 }), setB, 0, .95, -1.6);
pillar(setB, -3.4, -1.6); pillar(setB, 3.4, -1.6);
// distant city domes
for (let i = 0; i < 9; i++) { const x = -18 + i * 4.5 + hash(i) * 2, z = -22 - hash(i + 4) * 14, s = 1.2 + hash(i + 8) * 2.4; mesh(new THREE.CylinderGeometry(s * .7, s * .8, s * 1.6, 16), M(0xf0d8b0, { r: .9 }), setB, x, s * .8, z, false); mesh(sph(s * .72), M(0xe8b860, { r: .5, m: .2 }), setB, x, s * 1.6, z, false); mesh(new THREE.ConeGeometry(.15, s * .8, 8), GOLD, setB, x, s * 2.5, z, false); }
// trees
for (let i = 0; i < 8; i++) { const x = -14 + i * 4 + hash(i + 30) * 2, z = -9 - hash(i + 40) * 5; mesh(new THREE.CylinderGeometry(.12, .18, 2, 8), M(0x5a3a20), setB, x, -1, z, false); mesh(sph(1.3 + hash(i) * .6), M(0x4f7a2e, { r: .9 }), setB, x, 1, z, false); }
// pots
const potPts = []; for (let i = 0; i <= 24; i++) { const v = i / 24; potPts.push(new THREE.Vector2(.05 + Math.sin(v * Math.PI) * .32 + (v > .85 ? (v - .85) * 1.2 : 0), v * .7)); }
const potGeo = new THREE.LatheGeometry(potPts, 40), potM = M(0xb05a2a, { r: .8, x: { side: THREE.DoubleSide } });
const bigPot = new THREE.Group(); scene.add(bigPot);
mesh(potGeo, potM, bigPot, 0, 0, 0);
const potFill = mesh(new THREE.CircleGeometry(.24, 32), M(0xff3a0a, { r: .9, e: 0x701800, x: { map: sindoorTex } }), bigPot, 0, .66, 0, false); potFill.rotation.x = -Math.PI / 2;
mesh(new THREE.TorusGeometry(.2, .03, 8, 24), M(0xe8d0a0, { r: .5 }), bigPot, 0, .45, 0).rotation.x = Math.PI / 2;
for (const [x, z, s] of [[2.6, -.9, .8], [3.0, -.3, .6], [2.2, -1.2, .7]]) { const p = mesh(potGeo, potM, setB, x, 0, z); p.scale.setScalar(s); }

// ---------- SET C: royal court (x = 40) ----------
const setC = new THREE.Group(); setC.position.x = 40; scene.add(setC);
mesh(new THREE.PlaneGeometry(16, 30), marbleM, setC, 0, 0, -4, false).rotation.x = -Math.PI / 2;
mesh(new THREE.PlaneGeometry(1.8, 16), M(0xffffff, { r: .95, x: { map: carpetTex } }), setC, 0, .012, -4, false).rotation.x = -Math.PI / 2;
for (let z = 4; z >= -12; z -= 3.2) { pillar(setC, -3.2, z, 5.2, .36); pillar(setC, 3.2, z, 5.2, .36); }
mesh(new THREE.BoxGeometry(16, 10, .4), M(0xe9cfa4, { r: .8 }), setC, 0, 5, -14.2);
mesh(new THREE.BoxGeometry(5, .35, 2.4), M(0xd8b878, { r: .4, m: .3 }), setC, 0, .175, -12.2);
mesh(new THREE.BoxGeometry(4, .25, 1.8), M(0x9e1b22, { r: .8 }), setC, 0, .47, -12.3);
const throne = new THREE.Group(); throne.position.set(0, .6, -12.6); setC.add(throne);
mesh(new THREE.BoxGeometry(1.4, .5, .9), GOLD, throne, 0, .25, 0); mesh(new THREE.BoxGeometry(1.4, 1.8, .2), GOLD, throne, 0, 1.1, -.4);
mesh(new THREE.CircleGeometry(.9, 40), GOLD, throne, 0, 2.2, -.45).scale.set(1, 1.1, 1);
mesh(new THREE.BoxGeometry(1.1, .12, .7), M(0xb01826, { r: .7 }), throne, 0, .55, .05);
// banners
for (const x of [-2.4, 2.4]) mesh(new THREE.PlaneGeometry(1, 3.2), M(0xd8421a, { r: .8, x: { side: THREE.DoubleSide } }), setC, x, 4.4, -13.9, false);
// sun beams
const beamM = new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: .07, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide });
for (let i = 0; i < 5; i++) { const b = mesh(new THREE.CylinderGeometry(.5, 1.6, 12, 16, 1, true), beamM, setC, 5 - i * .4, 5, -10 + i * 3.4, false); b.rotation.z = .6; b.castShadow = false; }
// courtier spots
const COURT = [[-2, 1.5], [2, 1.5], [-2, -2], [2, -2], [-2, -5.5], [2, -5.5]];

// ---------- SET D: temple at dusk (x = 80) ----------
const setD = new THREE.Group(); setD.position.x = 80; scene.add(setD);
mesh(new THREE.PlaneGeometry(20, 20), M(0x6a4a3a, { r: .9 }), setD, 0, 0, 0, false).rotation.x = -Math.PI / 2;
const shrine = new THREE.Group(); setD.add(shrine);
mesh(new THREE.BoxGeometry(3.4, .5, 2.6), M(0xd8c0a0, { r: .7 }), shrine, 0, .25, -.4);
mesh(new THREE.BoxGeometry(2.8, 3.4, .3), M(0xe0b080, { r: .8 }), shrine, 0, 2.2, -1.6);
for (const x of [-1.3, 1.3]) mesh(new THREE.CylinderGeometry(.15, .17, 3, 16), M(0xf0e0c8, { r: .5 }), shrine, x, 2, -.2);
mesh(new THREE.ConeGeometry(1.9, 3.2, 4), M(0xd89a50, { r: .7 }), shrine, 0, 5.2, -.8).rotation.y = Math.PI / 4;
mesh(sph(.25), GOLD, shrine, 0, 6.9, -.8);
mesh(new THREE.BoxGeometry(1.2, .6, .9), M(0xc8a880, { r: .6 }), shrine, 0, .8, -.7);
// garland on idol
const garland = new THREE.Group(); setD.add(garland);
for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2; mesh(sph(.045), M(i % 2 ? 0xffa010 : 0xffd020, { r: .6 }), garland, Math.cos(a) * .3, Math.sin(a) * .42 * (a > Math.PI ? 1.4 : .3), Math.sin(a) * .1 + .05, false); }
// bell
const bell = new THREE.Group(); bell.position.set(1.1, 3.2, .3); setD.add(bell);
mesh(new THREE.CylinderGeometry(.005, .005, .5, 4), M(0x333333), bell, 0, .25, 0);
mesh(new THREE.ConeGeometry(.16, .26, 24, 1, true), M(0xc89a3a, { r: .3, m: .9, x: { side: THREE.DoubleSide } }), bell, 0, -.1, 0);
// diyas
const diyas = [], flameM = new THREE.MeshBasicMaterial({ color: 0xffc860, fog: false });
const diyaPos = [[-1.2, .5, .6], [1.2, .5, .6], [-.6, .5, .85], [.6, .5, .85], [-2.4, 0, 1.8], [2.4, 0, 1.8], [-1.6, 0, 2.6], [1.6, 0, 2.6], [0, 0, 3.0], [-3, 0, .4], [3, 0, .4]];
for (const [x, y, z] of diyaPos) {
  const g = new THREE.Group(); g.position.set(x, y, z); setD.add(g);
  mesh(new THREE.SphereGeometry(.09, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M(0x9a4a20, { r: .8 }), g, 0, .08, 0).scale.set(1.3, .8, 1);
  const f = mesh(new THREE.SphereGeometry(.03, 12, 8), flameM, g, 0, .12, 0, false); f.scale.set(1, 2.2, 1);
  diyas.push(f);
}
const diyaLights = [[-1, 1, 1.2], [1, 1, 1.2], [0, .6, 2.8]].map(([x, y, z]) => { const l = new THREE.PointLight(0xffa040, 0, 6, 1.6); l.position.set(80 + x, y, z); scene.add(l); return l; });

// ---------- particles ----------
const dotTex = canvasTex(64, 64, (x, w) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.4, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); });
function makePoints(n, color, size, blend = THREE.NormalBlending) {
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const m = new THREE.PointsMaterial({ color, size, map: dotTex, transparent: true, depthWrite: false, blending: blend, sizeAttenuation: true, fog: false });
  const p = new THREE.Points(geo, m); p.frustumCulled = false; scene.add(p); return p;
}
const dust = makePoints(500, 0xff9a40, .035, THREE.AdditiveBlending);
const boom = makePoints(5000, 0xff5a1a, .22);
const boom2 = makePoints(2500, 0xff8a30, .5);

function setDust(t, cx, cy, cz, spread, rise, op) {
  const a = dust.geometry.attributes.position.array;
  for (let i = 0; i < 500; i++) {
    const r = hash(i) * spread, th = hash(i + 1000) * Math.PI * 2, sp = .05 + hash(i + 2000) * .12;
    const y = ((hash(i + 3000) + t * sp * rise) % 1) * spread * 1.2;
    a[i * 3] = cx + Math.cos(th + t * .1) * r + Math.sin(t * .7 + i) * .03; a[i * 3 + 1] = cy + y; a[i * 3 + 2] = cz + Math.sin(th + t * .1) * r * .6;
  }
  dust.geometry.attributes.position.needsUpdate = true; dust.material.opacity = op; dust.visible = op > 0;
}
function setBoom(t, o) {
  const dt = t - 23.9;
  for (const [P, n, k] of [[boom, 5000, 1], [boom2, 2500, 1.6]]) {
    const a = P.geometry.attributes.position.array;
    for (let i = 0; i < n; i++) {
      const u = hash(i * 3 + k), v = hash(i * 7 + 11 * k), w = hash(i * 13 + 5 * k);
      const th = u * Math.PI * 2, ph = Math.acos(2 * v - 1), sp = (1.2 + w * 3.2) * k;
      const d = sp * (1 - Math.exp(-dt * 2.2));
      a[i * 3] = o.x + Math.sin(ph) * Math.cos(th) * d; a[i * 3 + 1] = o.y + Math.cos(ph) * d * .7 - dt * dt * .3 * w + .2 * dt; a[i * 3 + 2] = o.z + Math.sin(ph) * Math.sin(th) * d;
    }
    P.geometry.attributes.position.needsUpdate = true;
    P.visible = dt > 0 && dt < 2.4; P.material.opacity = clamp(1 - (dt - 1.2) / 1.1) * (k > 1 ? .5 : .95);
  }
}

// ---------- lip sync ----------
function talk(who, t) {
  for (const L of Object.values(LIP)) { if (L.who !== who) continue; const i = Math.floor((t - L.t0) * 24); if (i >= 0 && i < L.env.length) { const e = L.env[i], e2 = L.env[Math.min(L.env.length - 1, i + 1)]; return clamp(lerp(e, e2, (t - L.t0) * 24 - i) * 1.25); } }
  return 0;
}
const blinkAt = (t, seed) => { const p = (t + seed) % 3.7; return p < .12 ? Math.sin(p / .12 * Math.PI) : 0; };

// ---------- shots ----------
const SH = [0, 5.2, 8.8, 13.4, 16.4, 23.0, 25.0, 30.0, 33.4, 39];
const shotOf = t => { for (let i = SH.length - 2; i >= 0; i--) if (t >= SH[i]) return i + 1; return 1; };

function cam(p, tg, fov = 40, focus) { camera.position.copy(p); camera.lookAt(tg); camera.fov = fov; camera.updateProjectionMatrix(); post.dof.focus = focus ?? p.distanceTo(tg); }
function setDOF(aper) { if (post.dof && 'aper' in post.dof) post.dof.aper = aper; }

function hideAll() { for (const c of [hanuman, hanumanIdol, sita, ram, ...courtiers]) c.root.visible = false; bigPot.visible = false; }

function render(t) {
  hideAll();
  const s = shotOf(t), ls = t - SH[s - 1];
  skyDay.visible = s < 9; skyDusk.visible = s === 9;
  skyDay.position.copy(camera.position); skyDusk.position.copy(camera.position);
  scene.fog.color.set(s === 9 ? 0x2a1c2a : 0xf2d3a0); scene.fog.near = s === 9 ? 6 : 14; scene.fog.far = s === 9 ? 30 : 70;
  hemi.intensity = s === 9 ? .35 : 1.1; sun.intensity = s === 9 ? .25 : 3.2; sun.color.set(s === 9 ? 0x8070c0 : 0xffd59a);
  renderer.toneMappingExposure = s === 9 ? .95 : 1.05;
  diyaLights.forEach((l, i) => l.intensity = s === 9 ? 4.5 + Math.sin(t * 13 + i * 2) * 1.5 + Math.sin(t * 7.3 + i) * 1 : 0);
  fill.intensity = 0;
  dust.visible = false; boom.visible = boom2.visible = false;
  let focusPt = V(0, 1, 0);
  const tt = t;

  if (s === 1) { // the bowl, the question
    const u = eio(seg(t, 0, 5.2));
    const bw = V(.42, .7, .8);
    cam(V(lerp(1.5, .95, u), lerp(1.25, 1.0, u), lerp(2.5, 1.65, u)), V(lerp(.25, .4, u), lerp(.75, .7, u), .8), 32);
    setDust(t, bw.x, bw.y, bw.z, .35, 1.4, .9);
    sun.position.set(4, 7, 5); sun.target.position.set(0, 0, 0);
    fill.position.set(.6, 1.2, 1.4); fill.intensity = 3;
    sita.pose({ x: 0, y: -.18, z: -.15, ry: 0, armR: [.6, .2], armL: [.3, .15], blink: blinkAt(t, 0), smile: 1, headPitch: .15 });
  }
  if (s === 2) { // Hanuman peeks from the pillar
    const u = ss(seg(ls, 0, .7));
    hanuman.pose({ x: lerp(-3.35, -2.82, u), z: 1.05, ry: .5, side: lerp(0, -.28, u), headTilt: lerp(0, .3, ss(seg(ls, .5, 1.2))), headYaw: -.15, armR: [1.4, .3], armL: [.2, .2], mouth: talk('hanuman', t), blink: blinkAt(t, 1), wide: .4, browUp: 1, tt, sindoor: 0, bob: Math.sin(ls * 6) * .01 });
    cam(V(-2.1 + ls * .04, 1.15, 4.9), V(-3.0, 1.0, 1.3), 34);
    sun.position.set(-1, 8, 6); sun.target.position.set(-3, 0, 1.5);
    fill.position.set(-2.2, 1.6, 3); fill.intensity = 4;
  }
  if (s === 3) { // Sita at the mirror, answers
    const up = ss(seg(ls, .1, .7)) * (1 - ss(seg(ls, 1.4, 2.0)));
    const turn = ss(seg(ls, 1.6, 2.4));
    sita.pose({ x: 0, y: -.18, z: -.15, ry: lerp(0, -.25, turn), armR: [lerp(.3, 2.75, up), lerp(.2, -.35, up)], armL: [lerp(.2, .9, turn), lerp(.15, .05, turn)], headYaw: lerp(0, -.35, turn), headTilt: lerp(.05, -.08, turn), headPitch: lerp(-.05, .05, up), mouth: talk('sita', t), blink: blinkAt(t, 2), smile: 1 });
    const u = eio(seg(ls, 0, 4.6));
    cam(V(lerp(.15, -.45, u), 1.32, lerp(3.4, 3.05, u)), V(lerp(0, -.08, u), 1.22, -.15), 30, lerp(3.55, 3.2, u));
    sun.position.set(3, 7, 6); sun.target.position.set(0, 0, 0);
    fill.position.set(-.5, 1.6, 1.4); fill.intensity = 3.5;
    setDust(t, 0, .9, .4, 1.2, .5, .35);
  }
  if (s === 4) { // Hanuman thinks on the balcony
    const idea = ss(seg(ls, 2.2, 2.6));
    hanuman.pose({ x: 12, z: -.6, ry: -.25, armR: [lerp(2.1, .6, idea), lerp(-.55, .4, idea)], armL: [lerp(.9, .5, idea), .2], headTilt: lerp(.22, 0, idea), headPitch: lerp(.1, -.1, idea), headYaw: lerp(-.25, 0, idea), wide: idea, browUp: idea, blink: idea > 0 ? 0 : blinkAt(t, 3), bob: Math.sin(seg(ls, 2.5, 3) * Math.PI) * .12, tt, sindoor: 0, smile: idea });
    const u = eio(seg(ls, 0, 3));
    cam(V(lerp(13.5, 12.75, u), lerp(1.45, 1.25, u), lerp(3.6, 2.5, u)), V(12.05, 1.1, -.6), 34);
    sun.position.set(18, 6, 6); sun.target.position.set(12, 0, 0);
    fill.position.set(13, 1.5, 1.2); fill.intensity = 2;
  }
  if (s === 5) { // the idea! then run to the pot
    const run = seg(ls, 5.2, 6.4);
    const hop = Math.abs(Math.sin(seg(ls, 0, .6) * Math.PI)) * .35 + (ls > .6 && ls < 5.2 ? Math.abs(Math.sin(ls * 5)) * .05 : 0);
    const g = Math.sin(ls * 3.1), g2 = Math.sin(ls * 2.3 + 1);
    const px = lerp(12, 13.55, ss(run)), pz = lerp(-.6, -.35, run);
    const stride = run > 0 && run < 1 ? Math.sin(ls * 16) : 0;
    hanuman.pose({ x: px, z: pz, y: hop, ry: lerp(-.1, Math.PI / 2, ss(seg(ls, 5.0, 5.4))), armL: run > 0 ? [stride * .9, .2] : [1.5 + g * .6, .5 + g2 * .4], armR: run > 0 ? [-stride * .9, .2] : [1.7 - g * .5, .7 + g * .3], legL: stride * .6, legR: -stride * .6, mouth: talk('hanuman', t), wide: .6, browUp: 1, blink: blinkAt(t, 4), headYaw: Math.sin(ls * 1.7) * .15, headTilt: Math.sin(ls * 2.2) * .1, tt: tt * 2, sindoor: 0, lean: run > 0 && run < 1 ? .2 : 0 });
    bigPot.visible = true; bigPot.position.set(14.2, 0, -.35); bigPot.rotation.set(0, 0, 0);
    const a = lerp(.4, 1.3, eio(seg(ls, 0, 6.6)));
    cam(V(12.8 + Math.sin(a) * 2.6, 1.15, -.5 + Math.cos(a) * 2.6), V(lerp(12.1, 13.4, ss(run)), 1.0, -.5), 36);
    sun.position.set(18, 7, 5); sun.target.position.set(13, 0, 0);
    fill.position.set(13.5, 1.6, 1.5); fill.intensity = 2.5;
  }
  if (s === 6) { // pour + sindoor explosion
    const lift = eio(seg(ls, 0, .45)), tip = eio(seg(ls, .5, .85)), su = ss(seg(t, 24.0, 24.5));
    const hx = 13.55, hz = -.35;
    hanuman.pose({ x: hx, z: hz, ry: .25, armL: [lerp(.8, 3.0, lift), lerp(.3, .15, lift)], armR: [lerp(.8, 3.0, lift), lerp(.3, .15, lift)], headPitch: lerp(0, -.35, lift), wide: 1, browUp: 1, mouth: t > 24 ? 0 : .6 * tip, smile: t > 24.3 ? 1 : 0, blink: t > 23.85 && t < 24.4 ? 1 : 0, tt, sindoor: su });
    bigPot.visible = t < 24.6; bigPot.position.set(hx + .05, lerp(.0, 1.75, lift), hz + .1); bigPot.rotation.set(0, 0, Math.PI * tip * .95); bigPot.scale.setScalar(.85);
    potFill.visible = tip < .6;
    setBoom(t, V(hx, 1.6, hz + .1));
    const shake = t > 23.9 && t < 24.6 ? (1 - seg(t, 23.9, 24.6)) * .05 : 0;
    cam(V(hx - .9 + Math.sin(t * 60) * shake, .45 + Math.cos(t * 71) * shake, hz + 2.6), V(hx, 1.45, hz), 42);
    sun.position.set(18, 7, 5); sun.target.position.set(13, 0, 0);
    fill.position.set(hx - .5, 1, hz + 1.4); fill.intensity = 3 + (t > 23.9 ? 10 * (1 - seg(t, 23.9, 24.8)) : 0);
  }
  if (s === 7) { // orange Hanuman walks into the court
    const u = seg(ls, 0, 5), hz = lerp(-1.6, -8.6, u);
    const step = Math.sin(ls * 9);
    hanuman.pose({ x: 40, z: hz, ry: Math.PI, legL: step * .45, legR: -step * .45, armL: [-step * .5, .25], armR: [step * .5, .25], bob: Math.abs(step) * .04, smile: 1, blink: blinkAt(t, 5), wide: .2, tt, sindoor: 1, headPitch: -.05 });
    courtiers.forEach((c, i) => { const [cx, cz] = COURT[i]; const look = Math.atan2(40 - (40 + cx), hz - cz); c.pose({ x: 40 + cx, z: cz, ry: cx < 0 ? Math.PI / 2 : -Math.PI / 2, headYaw: clamp(look - (cx < 0 ? Math.PI / 2 : -Math.PI / 2), -1, 1) * .7, wide: .8, browUp: 1, mouth: .25, blink: blinkAt(t, i) }); });
    cam(V(40.5, .75, hz - 2.8), V(40, 1.0, hz + .2), 44);
    sun.position.set(48, 9, -4); sun.target.position.set(40, 0, hz);
    fill.position.set(40.5, 1.4, hz - 1.4); fill.intensity = 3;
  }
  if (s === 8) { // Ram embraces Hanuman; Sita smiles
    const walk = seg(ls, .3, 1.3), open = ss(seg(ls, .7, 1.2)), hug = ss(seg(ls, 1.3, 1.8));
    const step = walk > 0 && walk < 1 ? Math.sin(ls * 10) : 0;
    const rz = lerp(-11.5, -9.95, ss(walk));
    ram.pose({ x: 40, z: rz, y: lerp(.6, 0, ss(seg(ls, .2, 1.1))), ry: 0, armL: [lerp(lerp(.2, 1.5, open), 1.55, hug), lerp(.15, 1.2, open) * (1 - hug) + hug * -.55], armR: [lerp(lerp(.2, 1.5, open), 1.55, hug), lerp(.15, 1.2, open) * (1 - hug) + hug * -.55], legL: step * .4, legR: -step * .4, smile: 1, blink: blinkAt(t, 6), headTilt: hug * .15 });
    hanuman.pose({ x: 40, z: -9.35, ry: Math.PI, armL: [lerp(.3, 1.7, hug), lerp(.2, -.4, hug)], armR: [lerp(.3, 1.7, hug), lerp(.2, -.4, hug)], smile: 1, blink: hug > .5 ? 1 : blinkAt(t, 7), tt, sindoor: 1, headTilt: -hug * .2, headPitch: -.1 });
    sita.pose({ x: 41.35, z: -11.2, y: .35, ry: -.35, armL: [1.2, -.45], armR: [1.2, -.45], smile: 1, blink: blinkAt(t, 8), headTilt: .12 });
    const u = eio(seg(ls, 0, 3.4));
    cam(V(lerp(43.4, 42.7, u), lerp(1.55, 1.35, u), lerp(-6.4, -7.2, u)), V(40.25, 1.0, -10.0), 40);
    setDust(t, 40, .4, -9.7, 1, .8, .5);
    sun.position.set(46, 9, -3); sun.target.position.set(40, 0, -10);
    fill.position.set(41.5, 1.6, -8.6); fill.intensity = 3;
  }
  if (s === 9) { // today: the temple at dusk
    const u = eio(seg(ls, 0, 5.6));
    hanumanIdol.pose({ x: 80, y: 1.1, z: -.7, ry: 0, armL: [.1, .35], armR: [2.2, .1], smile: 1, scale: 1, wide: .1, tt: 0 });
    garland.position.set(0, 1.1 + 1.1, -.7 + .3);
    cam(V(lerp(80.6, 80, u), lerp(.65, 2.4, u), lerp(4.2, 5.6, u)), V(80, lerp(1.6, 1.9, u), -.6), 40);
    diyas.forEach((f, i) => { f.scale.set(1 + Math.sin(t * 17 + i) * .15, 2.2 + Math.sin(t * 11 + i * 3) * .4, 1); });
    bell.rotation.z = Math.sin(t * 3) * .25 * Math.exp(-ls * .3);
    setDust(t, 80, .3, .8, 2.2, .6, .8); dust.material.color.set(0xffc060);
    sun.position.set(84, 8, 6); sun.target.position.set(80, 0, 0);
  } else dust.material.color.set(0xff9a40);
  setDOF(s === 1 ? 22 : s === 9 ? 8 : 12);

  post.composer.render();

  // overlay: fades and flashes
  ox.clearRect(0, 0, W, H);
  let blk = 0; if (t < .5) blk = 1 - t / .5; if (t > 38.2) blk = seg(t, 38.2, 39);
  // cut dips
  for (const c of [5.2, 13.4, 25.0]) { const d = Math.abs(t - c); if (d < .12) blk = Math.max(blk, (1 - d / .12) * .6); }
  const org = t > 24.0 && t < 25.3 ? Math.sin(seg(t, 24.0, 25.3) * Math.PI) * .92 : 0;
  if (org > 0) { const g = ox.createRadialGradient(W / 2, H * .45, 0, W / 2, H * .45, H * .7); g.addColorStop(0, `rgba(255,120,40,${org})`); g.addColorStop(1, `rgba(220,60,10,${org})`); ox.fillStyle = g; ox.fillRect(0, 0, W, H); }
  const fl = t > 33.0 && t < 33.9 ? Math.sin(seg(t, 33.0, 33.9) * Math.PI) : 0;
  if (fl > 0) { ox.fillStyle = `rgba(255,214,150,${fl})`; ox.fillRect(0, 0, W, H); }
  if (blk > 0) { ox.fillStyle = `rgba(0,0,0,${blk})`; ox.fillRect(0, 0, W, H); }
}

window.DUR = DUR;
window.render = render;
window.EV = [{ t: 23.9, type: 'boom' }, { t: 24.0, type: 'whoosh' }, { t: 23.0, type: 'lift' }, { t: 33.4, type: 'bell' }, { t: 34.6, type: 'bell' }, { t: 0.3, type: 'shimmer' }, { t: 16.45, type: 'hop' }, { t: 31.4, type: 'hug' }];
render(0);
window.READY = true;
