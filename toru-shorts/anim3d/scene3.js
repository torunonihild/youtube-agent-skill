import * as THREE from 'three';

// Loch Ness mystery Short. Night loch, castle, lantern boat, Nessie silhouette, toy-submarine reveal,
// dive to the loch floor, eDNA helix and eels, glowing eyes, subscribe/like/bell end card.
const W = 1080, H = 1920, LEAD = 0.4;
const EPISODE = { n: 4, title: 'LOCH NESS' };
const GOLD = '#d4af5f', HILITE = '#ffd84a', CYAN = '#5ef2e6';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
const mix = (a, b, u) => a + (b - a) * u;
function rng(seed) { let a = seed; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const R0 = rng(23);
const noise2 = (x, y) => (Math.sin(x * 1.7 + Math.sin(y * 1.3) * 2) + Math.sin(y * 2.1 + Math.cos(x * 0.9) * 2) + Math.sin((x + y) * 0.9)) / 3;
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
const glowTex = (stops) => canvasTex(128, 128, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); stops.forEach(([p, c]) => gr.addColorStop(p, c)); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const additive = (map, extra = {}) => new THREE.SpriteMaterial({ map, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, ...extra });

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
const glc = renderer.domElement;
const scene = new THREE.Scene();
const FOG_AIR = new THREE.Color(0x172840), FOG_WATER = new THREE.Color(0x053a42);
scene.fog = new THREE.FogExp2(0x172840, 0.0085);
const camera = new THREE.PerspectiveCamera(52, W / H, 0.1, 1500);

// ---------- sky, stars, moon ----------
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uw: { value: 0 } },
  vertexShader: 'varying vec3 vP; void main(){ vP=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec3 vP; uniform float uw;
    void main(){ float h=clamp(vP.y,0.,1.);
      vec3 hor=vec3(.24,.34,.48); vec3 mid=vec3(.09,.13,.26); vec3 top=vec3(.02,.035,.1);
      vec3 c=mix(hor,mid,smoothstep(0.,.25,h)); c=mix(c,top,smoothstep(.2,.9,h));
      c+=vec3(.15,.25,.35)*pow(max(0.,1.-abs(vP.y)*6.),3.)*.35;
      c=mix(c,vec3(.015,.16,.19),uw); gl_FragColor=vec4(c,1.); }`
});
scene.add(new THREE.Mesh(new THREE.SphereGeometry(1200, 32, 16), skyMat));
const starsGeo = new THREE.BufferGeometry(); { const p = []; for (let i = 0; i < 1800; i++) { const u = R0() * 6.283, v = Math.acos(R0() * 0.95); p.push(Math.sin(v) * Math.cos(u) * 1100, Math.cos(v) * 1100, Math.sin(v) * Math.sin(u) * 1100); } starsGeo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); }
const stars = new THREE.Points(starsGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 2.4, sizeAttenuation: false, transparent: true, fog: false, depthWrite: false }));
scene.add(stars);
const MOON = V(-300, 230, -640);
const moonTex = canvasTex(256, 256, (g, w, h) => { const gr = g.createRadialGradient(128, 128, 20, 128, 128, 128); gr.addColorStop(0, 'rgba(255,250,235,1)'); gr.addColorStop(0.38, 'rgba(250,246,228,1)'); gr.addColorStop(0.42, 'rgba(170,195,255,.35)'); gr.addColorStop(1, 'rgba(110,140,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(170,165,150,.4)'; [[110, 105, 18], [150, 130, 13], [120, 150, 10], [140, 90, 8]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }); });
const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTex, fog: false, depthWrite: false })); moon.scale.set(260, 260, 1); moon.position.copy(MOON); scene.add(moon);

// ---------- lights ----------
scene.add(new THREE.HemisphereLight(0x5a78b0, 0x10161f, 1.25));
const moonLight = new THREE.DirectionalLight(0xa8c0ff, 3.4); moonLight.position.copy(MOON); scene.add(moonLight);
const backLight = new THREE.DirectionalLight(0x8fb0ff, 2.4); backLight.position.set(-40, 20, -120); scene.add(backLight);
const camLight = new THREE.PointLight(0x35e0d0, 0, 42, 2); scene.add(camLight);

// ---------- water ----------
const WG = new THREE.PlaneGeometry(130, 430, 56, 150); WG.rotateX(-Math.PI / 2); WG.translate(0, 0, -150);
const wPos = WG.attributes.position, wBase = Float32Array.from(wPos.array);
const waterMat = new THREE.MeshStandardMaterial({ color: 0x0b2d45, roughness: 0.36, metalness: 0.05, emissive: 0x04141f, side: THREE.DoubleSide });
scene.add(new THREE.Mesh(WG, waterMat));
const waveH = (x, z, t) => 0.07 * Math.sin(x * 0.5 + t * 1.1) + 0.05 * Math.sin(z * 0.4 + t * 1.4) + 0.03 * Math.sin((x + z) * 1.3 + t * 2);
function updateWater(t) {
  const n = WG.attributes.normal;
  for (let i = 0; i < wPos.count; i++) {
    const x = wBase[i * 3], z = wBase[i * 3 + 2];
    wPos.setY(i, waveH(x, z, t));
    const dx = 0.07 * 0.5 * Math.cos(x * 0.5 + t * 1.1) + 0.03 * 1.3 * Math.cos((x + z) * 1.3 + t * 2), dz = 0.05 * 0.4 * Math.cos(z * 0.4 + t * 1.4) + 0.03 * 1.3 * Math.cos((x + z) * 1.3 + t * 2);
    const l = Math.hypot(dx, 1, dz); n.setXYZ(i, -dx / l, 1 / l, -dz / l);
  }
  wPos.needsUpdate = true; n.needsUpdate = true;
}
const bed = new THREE.Mesh(new THREE.PlaneGeometry(400, 600).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x03161a })); bed.position.set(0, -72, -150); scene.add(bed);

// ---------- terrain ----------
const hT = (x, z) => { const ax = Math.abs(x); if (ax < 24) return -8; const b = smooth(24, 34, ax); const rise = Math.min(75, (ax - 24) * 0.95 * (0.75 + 0.25 * noise2(x * 0.08, z * 0.08))); const far = smooth(-300, -360, z) * 60; return -8 + b * (12 + rise + 5 * noise2(x * 0.3, z * 0.3)) + far; };
{
  const g = new THREE.PlaneGeometry(320, 430, 110, 150); g.rotateX(-Math.PI / 2); g.translate(0, 0, -150);
  const p = g.attributes.position, col = [], c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), h = hT(x, z); p.setY(i, h); c.setRGB(0.12, 0.17, 0.15).lerp(new THREE.Color(0.26, 0.31, 0.4), clamp(h / 70)).offsetHSL(0, 0, noise2(x * 0.2, z * 0.2) * 0.012); col.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  scene.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 })));
}
{
  const n = 520, trees = new THREE.InstancedMesh(new THREE.ConeGeometry(0.9, 3.4, 6), new THREE.MeshStandardMaterial({ color: 0x1a342c, roughness: 1, flatShading: true }), n), m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), pos = new THREE.Vector3();
  for (let i = 0; i < n; i++) { const side = R0() < 0.5 ? -1 : 1, x = side * (25 + R0() * 22), z = 50 - R0() * 260, y = hT(x, z); const k = 0.7 + R0() * 1.4; s.set(k, k * (0.9 + R0() * 0.8), k); pos.set(x, y + 1.6 * k, z); m.compose(pos, q, s); trees.setMatrixAt(i, m); }
  scene.add(trees);
}

// ---------- castle ruin ----------
const stone = new THREE.MeshStandardMaterial({ color: 0x4e565f, roughness: 1, flatShading: true });
const castle = new THREE.Group(); castle.position.set(-27, hT(-27, -26) + 0.5, -26);
{
  const tw = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3, 11, 10), stone); tw.position.y = 5.5; castle.add(tw);
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, b = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.1, 0.9), stone); b.position.set(Math.cos(a) * 2.5, 11.5, Math.sin(a) * 2.5); if (i % 3 !== 1) castle.add(b); }
  const t2 = new THREE.Mesh(new THREE.CylinderGeometry(2, 2.3, 7.5, 8), stone); t2.position.set(8, 3.7, 4); castle.add(t2);
  const wall = new THREE.Mesh(new THREE.BoxGeometry(9, 5, 1.2), stone); wall.position.set(4.2, 2.5, 2); wall.rotation.y = 0.45; castle.add(wall);
  const wl = new THREE.Mesh(new THREE.BoxGeometry(6, 3.2, 1.1), stone); wl.position.set(11, 1.6, 8); wl.rotation.y = 0.2; castle.add(wl);
  [[2.5, 7, 0.5], [-0.5, 5, 2.6], [8.2, 4.5, 5.7]].forEach(([x, y, z]) => { const w = new THREE.Sprite(additive(glowTex([[0, 'rgba(255,210,120,1)'], [0.4, 'rgba(255,150,50,.6)'], [1, 'rgba(255,120,20,0)']]))); w.scale.set(1.6, 1.6, 1); w.position.set(x, y, z); castle.add(w); });
  const lt = new THREE.PointLight(0xff9a40, 5, 26, 2); lt.position.set(1, 6, 4); castle.add(lt);
}
scene.add(castle);

// ---------- lantern boat ----------
const boat = new THREE.Group(); boat.position.set(5, 0, -10);
{
  const wood = new THREE.MeshStandardMaterial({ color: 0x2a1d12, roughness: 1 });
  const hull = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.45, 1), wood); hull.position.y = 0.05; boat.add(hull);
  [-1, 1].forEach((s) => { const e = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.9, 4), wood); e.rotation.z = -s * Math.PI / 2; e.rotation.y = Math.PI / 4; e.position.set(1.55 * s, 0.1, 0); boat.add(e); });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 6), wood); pole.position.set(-0.9, 1, 0); boat.add(pole);
  const lam = new THREE.Sprite(additive(glowTex([[0, 'rgba(255,240,190,1)'], [0.3, 'rgba(255,170,70,.8)'], [1, 'rgba(255,120,20,0)']]))); lam.scale.set(1.2, 1.2, 1); lam.position.set(-0.9, 1.75, 0); boat.add(lam);
  const pl = new THREE.PointLight(0xffa050, 3.5, 18, 2); pl.position.set(-0.9, 1.75, 0); boat.add(pl); boat.userData.lam = lam;
}
scene.add(boat);

// ---------- mist banks ----------
const mistTex = glowTex([[0, 'rgba(130,155,200,.5)'], [1, 'rgba(100,125,180,0)']]);
const mists = Array.from({ length: 22 }, () => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: mistTex, transparent: true, opacity: 0.2, depthWrite: false })); sp.scale.set(34 + R0() * 34, 6 + R0() * 6, 1); sp.userData = { x: (R0() - 0.5) * 70, z: 30 - R0() * 170, y: 0.6 + R0() * 2.4, p: R0() * 6.28 }; scene.add(sp); return sp; });

// ---------- Nessie ----------
const ness = new THREE.Group(); scene.add(ness);
const nessMat = new THREE.MeshStandardMaterial({ color: 0x405652, roughness: 0.5, metalness: 0.05, emissive: 0x0d1a1a });
const NN = 20, neck = Array.from({ length: NN }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), nessMat); ness.add(m); return m; });
const head = new THREE.Group(); { const hm = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), nessMat); hm.scale.set(0.4, 0.3, 0.62); head.add(hm); [-1, 1].forEach((s) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.3, 6), nessMat); o.position.set(0.14 * s, 0.3, -0.1); head.add(o); const e = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffb060 })); e.position.set(0.2 * s, 0.1, -0.32); head.add(e); }); ness.add(head); }
const humps = [[1.9, 1.0], [4.1, 0.85], [6.2, 0.66]].map(([z, r]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), nessMat); m.userData = { z, r }; ness.add(m); return m; });
const wakeTex = canvasTex(64, 64, (g, w, h) => { g.strokeStyle = 'rgba(190,215,255,0.9)'; g.lineWidth = 5; g.beginPath(); g.arc(32, 32, 26, 0, 7); g.stroke(); });
const wakes = Array.from({ length: 5 }, () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: wakeTex, transparent: true, opacity: 0, depthWrite: false })); scene.add(m); return m; });
function poseNess(u, t, pos) {
  ness.position.copy(pos); ness.rotation.y = Math.PI / 2; ness.visible = u > 0.01;
  let last = V(0, 0, 0);
  neck.forEach((m, i) => { const s = i / (NN - 1), r = 0.6 - 0.34 * s; m.position.set(Math.sin(t * 0.7 + s * 2.4) * 0.2 * s * u, -1.4 + 5.6 * u * Math.pow(s, 0.65), -2.3 * u * s * s); m.scale.setScalar(Math.max(0.01, r)); last.copy(m.position); });
  head.position.copy(last).add(V(0, -0.02, -0.5 * u)); head.rotation.x = 0.35 + 0.05 * Math.sin(t * 1.3); head.visible = u > 0.05;
  humps.forEach((m, i) => { const { z, r } = m.userData; m.position.set(0, -1.9 + 2.3 * u * (0.92 + 0.08 * Math.sin(t * 0.9 + i)), z); m.scale.set(r, r * 0.62, r * 1.5); });
  wakes.forEach((w, i) => { const ph = (t * 0.5 + i / 5) % 1, base = i === 0 ? V(0, 0, 0) : V(0, 0, humps[(i - 1) % 3].userData.z); const wp = base.applyAxisAngle(V(0, 1, 0), Math.PI / 2).add(pos); w.position.set(wp.x, 0.06, wp.z); w.scale.setScalar(1.5 + ph * 9); w.material.opacity = u * (1 - ph) * 0.4; });
}

// ---------- toy submarine (the Surgeon's Photo hoax) ----------
const toy = new THREE.Group(); toy.position.set(-0.9, 0.1, -16.5);
{
  const tin = new THREE.MeshStandardMaterial({ color: 0x59636b, roughness: 0.4, metalness: 0.6 }), plastic = new THREE.MeshStandardMaterial({ color: 0x6b4f2f, roughness: 0.8 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.5, 6, 12), tin); body.rotation.z = Math.PI / 2; toy.add(body);
  const tower = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.1), tin); tower.position.set(0.05, 0.12, 0); toy.add(tower);
  for (let i = 0; i < 7; i++) { const s = i / 6, m = new THREE.Mesh(new THREE.SphereGeometry(0.035 - 0.012 * s, 10, 8), plastic); m.position.set(0.05 - 0.05 * Math.sin(s * 2.4), 0.17 + 0.42 * Math.pow(s, 0.8), 0); toy.add(m); }
  const th = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), plastic); th.scale.set(1.5, 0.8, 0.8); th.position.set(-0.07, 0.62, 0); toy.add(th);
}
toy.scale.setScalar(2.4); { const tl = new THREE.PointLight(0xffe2b8, 3, 8, 2); tl.position.set(0.3, 0.8, 0.5); toy.add(tl); } scene.add(toy);

// ---------- underwater: snow, helix, eels, eyes ----------
const NS = 520, snowGeo = new THREE.BufferGeometry(); snowGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(NS * 3), 3));
const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({ color: 0xbfeee8, size: 0.09, map: glowTex([[0, 'rgba(255,255,255,1)'], [0.5, 'rgba(255,255,255,.35)'], [1, 'rgba(255,255,255,0)']]), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); scene.add(snow);
const snowSeed = Array.from({ length: NS }, () => ({ x: R0() * 40, y: R0() * 40, z: R0() * 40, v: 0.2 + R0() * 0.5 }));
const HELIX = V(0, -34, -40), helix = new THREE.Group(); helix.position.copy(HELIX); scene.add(helix);
{
  const sa = new THREE.MeshBasicMaterial({ color: 0x40f0ff }), sb = new THREE.MeshBasicMaterial({ color: 0xff4fd8 }), rung = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 });
  for (let i = 0; i < 44; i++) { const a = i * 0.42, y = (i - 22) * 0.34, A = V(Math.cos(a) * 0.8, y, Math.sin(a) * 0.8), B = V(-A.x, y, -A.z);
    [[A, sa], [B, sb]].forEach(([p, mt]) => { const s = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), mt); s.position.copy(p); helix.add(s); });
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.6, 5), rung); r.position.set(0, y, 0); r.rotation.z = Math.PI / 2; r.rotation.y = -a; helix.add(r); }
  const gl = new THREE.Sprite(additive(glowTex([[0, 'rgba(90,240,255,.55)'], [1, 'rgba(60,200,255,0)']]))); gl.scale.set(16, 16, 1); helix.add(gl); helix.userData.gl = gl;
}
const eelMat = new THREE.MeshBasicMaterial({ color: 0x5ef2e6, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
function makeEel(n) { const g = new THREE.Group(); g.userData.seg = Array.from({ length: n }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), eelMat); m.scale.setScalar(i === 0 ? 0.2 : 0.14 * (1 - 0.5 * i / n)); g.add(m); return m; }); scene.add(g); return g; }
const eels = Array.from({ length: 9 }, (_, i) => ({ g: makeEel(18), r: 4.5 + (i % 4) * 1.4, y: -37 + (i % 5) * 1.6, sp: 0.5 + (i % 3) * 0.18, ph: i * 0.9 }));
const giantEel = makeEel(26);
const eyes = [-1, 1].map((s) => { const g = new THREE.Group(); const sp = new THREE.Sprite(additive(glowTex([[0, 'rgba(255,200,110,1)'], [0.3, 'rgba(255,130,40,.55)'], [1, 'rgba(255,90,10,0)']]))); sp.scale.set(6.5, 6.5, 1); g.add(sp); const c = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffd080 })); g.add(c); g.position.set(2.4 * s, 0.6, -34); scene.add(g); return g; });
const eyeRipples = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: wakeTex, transparent: true, opacity: 0, depthWrite: false })); m.position.set(0, 0.08, -34); scene.add(m); return m; });

// ---------- timeline ----------
let ST = [], EN = [], HX = 0, CTA = {};
function camKeys() {
  return [
    { t: 0, p: V(2, 1.6, 18), l: V(-6, 3, -40), f: 52 },
    { t: ST[1], p: V(-4, 2.4, 8), l: V(-24, 9, -26), f: 50 },
    { t: ST[1] + 5, p: V(-8, 2.2, 2), l: V(-20, 8, -26), f: 48 },
    { t: ST[2], p: V(4, 1.4, -2), l: V(5, 1.4, -10), f: 50 },
    { t: ST[3] - 0.3, p: V(7, 1.5, -21), l: V(8, 2.5, -36), f: 46 },
    { t: ST[3] + 3.5, p: V(6, 1.3, -23), l: V(4.5, 2.8, -36), f: 44 },
    { t: HX - 0.2, p: V(1.0, 1.0, -15.3), l: V(-0.9, 0.5, -16.5), f: 42 },
    { t: ST[5], p: V(0.2, 2.5, -12), l: V(-0.9, 0.4, -16.5), f: 44 },
    { t: ST[5] + 1.6, p: V(0, 30, 12), l: V(0, 0, -70), f: 60 },
    { t: ST[6], p: V(0, 3, -30), l: V(0, -6, -46), f: 56 },
    { t: EN[6] + 0.2, p: V(0, -34, -30), l: V(0, -40, -50), f: 56 },
    { t: ST[7] + 0.3, p: V(0, -33, -26), l: V(0, -33, -40), f: 46 },
    { t: ST[8] + 1, p: V(8, -32, -32), l: V(0, -33, -40), f: 46 },
    { t: ST[9], p: V(3, -33, -30), l: V(-4, -33, -42), f: 58 },
    { t: EN[9] + 0.1, p: V(0, -22, -28), l: V(0, -10, -45), f: 56 },
    { t: ST[10], p: V(0, 0.5, -12), l: V(0, 0.9, -34), f: 54 },
    { t: EN[11], p: V(0, 1.0, -7), l: V(0, 0.8, -34), f: 50 },
    { t: EN[12] + 1.3, p: V(0, 20, 14), l: V(0, 2, -60), f: 58 },
  ];
}
let KEYS = [];
function camAt(t) {
  let i = 0; while (i < KEYS.length - 2 && t > KEYS[i + 1].t) i++;
  const a = KEYS[i], b = KEYS[i + 1], u = smooth(0, 1, clamp((t - a.t) / Math.max(b.t - a.t, 1e-3)));
  const pos = new THREE.CatmullRomCurve3([KEYS[Math.max(i - 1, 0)].p, a.p, b.p, KEYS[Math.min(i + 2, KEYS.length - 1)].p], false, 'centripetal').getPoint(0.333 + u * 0.334);
  return { pos, look: a.l.clone().lerp(b.l, u), fov: mix(a.f, b.f, u) };
}

// ---------- 2D composite ----------
const c2 = document.createElement('canvas'); c2.width = W; c2.height = H; const ctx = c2.getContext('2d');
let PH = [];
function buildPhrases(timings) {
  const WEAK = new Set(['a', 'an', 'the', 'of', 'to', 'and', 'or', 'in', 'on', 'at', 'for', 'with', 'that', 'it', 'he', 'was', 'were', 'is', 'by', 'as']);
  const out = [];
  timings.forEach((s) => {
    let chunks = [], cur = [];
    s.text.split(/\s+/).forEach((w) => { cur.push(w); const weak = WEAK.has(w.toLowerCase().replace(/[,.:;!?]/g, '')); if ((cur.length >= 3 && !weak) || cur.length >= 5 || /[,:;.!?]$/.test(w)) { chunks.push(cur); cur = []; } });
    if (cur.length) chunks.push(cur);
    if (chunks.length > 1 && chunks[chunks.length - 1].length === 1 && chunks[chunks.length - 2].length < 5) { const o = chunks.pop(); chunks[chunks.length - 1] = chunks[chunks.length - 1].concat(o); }
    const tot = chunks.reduce((a, c) => a + c.join(' ').length, 0); let a = s.start + LEAD;
    chunks.forEach((c) => { const d = (s.end - s.start) * c.join(' ').length / tot, wl = c.reduce((q, w) => q + w.length, 0); let wt = a; const words = c.map((w) => { const wd = d * w.length / wl, r = { w, a: wt, b: wt + wd }; wt += wd; return r; }); out.push({ a, b: a + d, words }); a += d; });
  });
  return out;
}
const FONT = "900 124px 'DejaVu Sans', Arial, sans-serif";
function drawCaption(t) {
  const ph = PH.find((p) => t >= p.a && t < p.b + 0.04); if (!ph) return;
  ctx.font = FONT; { const wd = Math.max(...ph.words.map((w) => ctx.measureText(w.w).width)); if (wd > 940) ctx.font = `900 ${Math.floor(124 * 940 / wd)}px 'DejaVu Sans', Arial, sans-serif`; }
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  const sp = ctx.measureText(' ').width, lines = []; let cur = [], wsum = 0;
  ph.words.forEach((w) => { w.mw = ctx.measureText(w.w).width; if (cur.length && wsum + sp + w.mw > 980) { lines.push({ ws: cur, w: wsum }); cur = []; wsum = 0; } wsum += (cur.length ? sp : 0) + w.mw; cur.push(w); });
  lines.push({ ws: cur, w: wsum });
  const lh = 142, y0 = 1400 - (lines.length - 1) * lh / 2;
  lines.forEach((ln, li) => {
    let x = (W - ln.w) / 2; const y = y0 + li * lh;
    ln.ws.forEach((w) => {
      const act = t >= w.a && t < w.b, pop = act ? 1 + 0.16 * Math.sin(clamp((t - w.a) / 0.14) * Math.PI) : 1;
      ctx.save(); ctx.translate(x + w.mw / 2, y); ctx.scale(pop, pop);
      ctx.lineWidth = 22; ctx.strokeStyle = '#000'; ctx.strokeText(w.w, -w.mw / 2, 0);
      ctx.fillStyle = act ? HILITE : '#fff'; ctx.fillText(w.w, -w.mw / 2, 0); ctx.restore(); x += w.mw + sp;
    });
  });
}
function tag(text, y, a, size = 78, color = '#fff', jitter = 0) {
  if (a <= 0) return; ctx.save(); ctx.globalAlpha = a; ctx.font = `900 ${size}px 'DejaVu Serif', Georgia, serif`;
  { const mw = ctx.measureText(text).width; if (mw > 960) { size = Math.floor(size * 960 / mw); ctx.font = `900 ${size}px 'DejaVu Serif', Georgia, serif`; } }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = 16; ctx.strokeStyle = '#000';
  const x = W / 2 + jitter, yy = y + (1 - a) * 24; ctx.strokeText(text, x, yy); ctx.fillStyle = color; ctx.fillText(text, x, yy); ctx.restore();
}
function tagAt(text, x, y, a, size, color) { if (a <= 0) return; ctx.save(); ctx.globalAlpha = a; ctx.font = `900 ${size}px 'DejaVu Serif', Georgia, serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = 14; ctx.strokeStyle = '#000'; ctx.strokeText(text, x, y); ctx.fillStyle = color; ctx.fillText(text, x, y); ctx.restore(); }
const win = (t, a, b, f = 0.35) => smooth(a, a + f, t) * (1 - smooth(b - f, b, t));
function stamp(t) {
  const a = t - HX; if (a < 0 || t > ST[5] + 0.4) return; const sc = a < 0.2 ? mix(2.4, 1, a / 0.2) : 1, al = win(t, HX, ST[5] + 0.4, 0.15);
  ctx.save(); ctx.globalAlpha = al; ctx.translate(W / 2, 560); ctx.rotate(-0.14); ctx.scale(sc, sc);
  ctx.lineWidth = 14; ctx.strokeStyle = '#ff3b30'; ctx.strokeRect(-250, -90, 500, 180); ctx.fillStyle = '#ff3b30'; ctx.font = "900 150px 'DejaVu Sans', Arial, sans-serif"; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('HOAX', 0, 4); ctx.restore();
  tag('CONFESSION · 1994', 705, al, 56, '#ffb3ad');
}
function bellPath(c) { c.beginPath(); c.moveTo(-60, 52); c.bezierCurveTo(-60, -8, -54, -62, 0, -62); c.bezierCurveTo(54, -62, 60, -8, 60, 52); c.lineTo(82, 74); c.lineTo(-82, 74); c.closePath(); }
function thumbPath(c) { c.beginPath(); c.moveTo(-32, 0); c.lineTo(-10, -45); c.bezierCurveTo(-4, -64, 24, -60, 18, -36); c.lineTo(10, -8); c.lineTo(56, -8); c.bezierCurveTo(74, -8, 78, 6, 71, 22); c.lineTo(61, 62); c.bezierCurveTo(57, 75, 49, 77, 40, 77); c.lineTo(-32, 77); c.closePath(); }
function endCard(t) {
  const a0 = ST[11] - 0.2; if (t < a0) return; const al = smooth(a0, a0 + 0.5, t);
  ctx.save(); ctx.globalAlpha = al * 0.35; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); ctx.restore();
  const pop = (at) => { const u = t - at; return u < 0 ? 0 : u < 0.25 ? 1 + 0.35 * Math.sin(u / 0.25 * Math.PI) : 1; };
  // subscribe button
  const sp = pop(CTA.subscribe), on = t > CTA.subscribe + 0.5;
  ctx.save(); ctx.globalAlpha = al; ctx.translate(W / 2, 640); ctx.scale(Math.max(sp, 0.001) > 0 ? sp || 1 : 1, sp || 1);
  ctx.fillStyle = on ? '#3b3b40' : '#ff1f3d'; ctx.beginPath(); ctx.roundRect(-290, -75, 580, 150, 75); ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = "900 68px 'DejaVu Sans', Arial, sans-serif"; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(on ? 'SUBSCRIBED' : 'SUBSCRIBE', 0, 4); ctx.restore();
  // like
  const lp = pop(CTA.like), liked = t > CTA.like;
  ctx.save(); ctx.globalAlpha = al; ctx.translate(300, 930); ctx.scale(2.0 * (lp || 1), 2.0 * (lp || 1)); ctx.rotate(liked ? -0.12 : 0); thumbPath(ctx); ctx.fillStyle = liked ? '#4aa3ff' : '#ffffff'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = '#000'; ctx.stroke(); ctx.fillStyle = liked ? '#2a6fc0' : '#cccccc'; ctx.fillRect(-70, -8, 30, 85); ctx.restore();
  tagAt('LIKE', 300, 1100, al, 64, liked ? '#4aa3ff' : '#fff');
  // bell
  const bu = t - CTA.bell, swing = bu < 0 ? 0 : Math.sin(bu * 14) * 0.5 * Math.exp(-bu * 1.4), bp = bu < 0 ? 1 : 1 + 0.2 * Math.exp(-bu * 4);
  ctx.save(); ctx.globalAlpha = al; ctx.translate(780, 880); ctx.scale(2.0 * bp, 2.0 * bp); ctx.rotate(swing); bellPath(ctx); ctx.fillStyle = '#ffd84a'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = '#000'; ctx.stroke(); ctx.beginPath(); ctx.arc(0, 88, 15, 0, 7); ctx.fillStyle = '#ffd84a'; ctx.fill(); ctx.stroke(); ctx.restore();
  if (bu > 0 && bu < 1.6) { ctx.save(); ctx.strokeStyle = `rgba(255,216,74,${0.6 * (1 - bu / 1.6)})`; ctx.lineWidth = 8; [0, 0.25].forEach((o) => { const r = 140 + (bu + o) * 180; ctx.beginPath(); ctx.arc(780, 880, r, -2.2, -0.9); ctx.stroke(); ctx.beginPath(); ctx.arc(780, 880, r, Math.PI + 0.9, Math.PI + 2.2 - Math.PI * 2 + Math.PI * 2 - 0.0); ctx.stroke(); }); ctx.restore(); }
  tagAt('BELL', 780, 1100, al, 64, '#ffd84a');
  tag('@torunoniworld', 1240, al * smooth(ST[12], ST[12] + 0.8, t), 70, GOLD);
}
function drawOverlay(t) {
  tag('THE REAL MONSTER', 120, 1, 46, GOLD); tag(`EP. ${EPISODE.n}  ·  ${EPISODE.title}`, 192, 1, 64);
  tag('LOCH NESS · SCOTLAND', 470, win(t, 0.8, EN[0] + 0.3), 60, GOLD);
  let y = win(t, ST[1] + 0.4, EN[1] - 0.2); tag('565 A.D.', 470, y, 150, HILITE); tag('ST. COLUMBA · RIVER NESS', 595, y, 60);
  y = win(t, ST[2] + 0.3, EN[2]); tag('1933', 470, y, 170, HILITE); tag('THE LEGEND BEGINS', 595, y, 66);
  y = win(t, ST[3] + 0.3, EN[3] + 0.8); tag('1934', 470, y, 170, HILITE); tag('THE SURGEON’S PHOTO', 595, y, 62);
  stamp(t);
  y = win(t, ST[5], EN[5] + 0.2); tag('THE LOCH IS REAL', 470, y, 84, '#fff');
  const cam = camAt(t).pos; const dep = clamp(-cam.y / 34) * 755; y = win(t, ST[6] - 0.1, ST[7] + 0.2, 0.3);
  tag(`${Math.round(dep)} FT`, 480, y, 160, CYAN); tag('DEPTH', 380, y, 56, GOLD);
  y = win(t, ST[7] + 0.9, EN[7] + 0.2); tag('2018', 470, y, 160, HILITE); tag('200+ WATER SAMPLES', 595, y, 60);
  y = win(t, ST[8], EN[8] + 0.2); tag('eDNA RESULT', 400, y, 56, GOLD); tag('NO REPTILE DNA', 490, y, 84, HILITE); tag('EEL DNA EVERYWHERE', 590, y, 66, CYAN);
  y = win(t, ST[9], EN[9] + 0.2); { const p = 1 + 0.06 * Math.sin(t * 6); ctx.save(); ctx.globalAlpha = y; ctx.translate(W / 2, 560); ctx.scale(p, p); ctx.font = "900 420px 'DejaVu Serif', Georgia, serif"; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 26; ctx.strokeStyle = '#000'; ctx.strokeText('?', 0, 0); ctx.fillStyle = CYAN; ctx.fillText('?', 0, 0); ctx.restore(); } tag('UNPROVEN', 820, y, 64, GOLD);
  y = win(t, ST[10], EN[10] + 0.6, 0.25); const j = Math.random() < 0.12 ? (Math.random() - 0.5) * 24 : 0; tag('WHAT IS DOWN THERE?', 520, y, 90, '#fff', j);
  endCard(t);
}
const bc = document.createElement('canvas'); bc.width = 270; bc.height = 480; const bctx = bc.getContext('2d');
const grainC = document.createElement('canvas'); grainC.width = 256; grainC.height = 256; { const g = grainC.getContext('2d'), im = g.createImageData(256, 256); for (let i = 0; i < 65536; i++) { const v = 128 + (Math.random() - 0.5) * 150; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; } g.putImageData(im, 0, 0); }
const grainPat = ctx.createPattern(grainC, 'repeat');
function grade(t, uw) {
  ctx.filter = 'contrast(1.12) saturate(0.85) brightness(0.98)'; ctx.drawImage(glc, 0, 0); ctx.filter = 'none';
  bctx.filter = 'brightness(0.8) contrast(2.0)'; bctx.drawImage(glc, 0, 0, 270, 480); bctx.filter = 'none';
  ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = 0.3; ctx.drawImage(bc, 0, 0, W, H); ctx.restore();
  ctx.save(); ctx.globalCompositeOperation = 'soft-light'; const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, uw > 0.5 ? 'rgba(10,90,100,.5)' : 'rgba(25,60,110,.55)'); g.addColorStop(1, 'rgba(60,50,60,.2)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
  ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = 0.1; const k = Math.floor(t * 30); ctx.translate((k * 53) % 256, (k * 97) % 256); ctx.fillStyle = grainPat; ctx.fillRect(-256, -256, W + 512, H + 512); ctx.restore();
}
function post(t, end) {
  const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.28, W / 2, H / 2, H * 0.72); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,8,.8)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const f = Math.max(1 - smooth(0, 0.8, t), smooth(end - 0.8, end, t)); if (f > 0) { ctx.fillStyle = `rgba(0,0,0,${f})`; ctx.fillRect(0, 0, W, H); }
}

// ---------- frame ----------
const eelPose = (e, t, c, rad, y, sp, ph) => { const seg = e.userData.seg; seg.forEach((m, i) => { const a = (t * sp + ph) - i * 0.07; m.position.set(c.x + Math.cos(a) * rad, y + Math.sin(i * 0.6 - t * 5 + ph) * 0.12, c.z + Math.sin(a) * rad); }); };
function renderFrame(t, end) {
  updateWater(t);
  const cam = camAt(t), uw = smooth(0.4, -0.6, cam.pos.y);
  scene.fog.color.copy(FOG_AIR).lerp(FOG_WATER, uw); scene.fog.density = mix(0.0085, 0.03, uw); skyMat.uniforms.uw.value = uw;
  stars.visible = uw < 0.5; moon.visible = uw < 0.5; camLight.intensity = 24 * uw; camLight.position.copy(cam.pos);
  boat.position.y = waveH(5, -10, t) + 0.05; boat.rotation.z = Math.sin(t * 1.1) * 0.05; boat.userData.lam.scale.setScalar(1.25 + 0.12 * Math.sin(t * 13) + 0.06 * Math.sin(t * 29));
  mists.forEach((m) => { const u = m.userData; m.position.set(u.x + Math.sin(t * 0.12 + u.p) * 4, u.y, u.z + Math.cos(t * 0.1 + u.p) * 4); m.material.opacity = (0.17 + 0.07 * Math.sin(t * 0.35 + u.p)) * (1 - uw); });
  // Nessie: a distant hump early, then the full reveal, then it sinks as the toy submarine appears
  const tease = win(t, ST[2] + 3.2, ST[2] + 6.0, 1.0) * 0.55;
  const main = smooth(ST[3] - 0.2, ST[3] + 2.4, t) * (1 - smooth(HX - 0.1, HX + 1.1, t));
  if (main > 0.01) poseNess(main, t, V(mix(8, -2, clamp((t - ST[3]) / 10)), 0, -36)); else poseNess(tease, t, V(14, 0, -58));
  const ty = smooth(HX - 0.3, HX + 0.2, t) * (1 - smooth(ST[5] + 1.0, ST[5] + 1.6, t)); toy.visible = ty > 0.5; toy.position.y = waveH(-0.9, -16.5, t) + 0.09; toy.rotation.z = Math.sin(t * 1.6) * 0.06; toy.rotation.y = 0.5;
  // underwater
  snow.material.opacity = 0.8 * uw; const sp = snowGeo.attributes.position; snowSeed.forEach((s, i) => sp.setXYZ(i, cam.pos.x - 20 + ((s.x + t * 0.15) % 40), cam.pos.y - 20 + ((s.y + t * s.v) % 40), cam.pos.z - 20 + ((s.z + t * 0.1) % 40))); sp.needsUpdate = true;
  const hs = smooth(ST[7] - 0.2, ST[7] + 1.0, t) * (1 - smooth(EN[9], EN[9] + 0.6, t)); helix.visible = hs > 0.01; helix.scale.setScalar(hs); helix.rotation.y = t * 0.7; helix.position.y = HELIX.y + Math.sin(t * 0.8) * 0.3;
  const es = smooth(ST[8] - 0.2, ST[8] + 0.8, t) * (1 - smooth(ST[9] + 0.3, ST[9] + 1.0, t)); eels.forEach((e) => { e.g.visible = es > 0.01; eelPose(e.g, t, HELIX, e.r, e.y, e.sp, e.ph); });
  const gs = smooth(ST[9] - 0.1, ST[9] + 0.4, t) * (1 - smooth(EN[9] - 0.2, EN[9] + 0.3, t)); giantEel.visible = gs > 0.01; { const x = mix(-40, 30, clamp((t - ST[9]) / (EN[9] - ST[9] + 0.2))); giantEel.userData.seg.forEach((m, i) => { m.scale.setScalar((i === 0 ? 1.0 : 0.8 * (1 - 0.55 * i / 26))); m.position.set(x - i * 1.2, -34 + Math.sin(i * 0.5 - t * 3) * 0.6, -36 + Math.sin(i * 0.35 - t * 2) * 1.2); }); }
  // eyes at the surface
  const ea = smooth(ST[10] - 0.1, ST[10] + 0.8, t) * (1 - smooth(EN[12] - 1.5, EN[12], t)), blink = 1 - 0.95 * Math.pow(Math.max(0, Math.sin(t * 1.3)), 60);
  eyes.forEach((e) => { e.visible = ea > 0.01; e.scale.set(ea, ea * blink, ea); });
  eyeRipples.forEach((r, i) => { const ph = (t * 0.45 + i / 3) % 1; r.scale.setScalar(2 + ph * 22); r.material.opacity = ea * (1 - ph) * 0.35; });
  camera.position.copy(cam.pos); const sh = 0.04 * (1 - uw * 0.5); camera.position.add(V(Math.sin(t * 1.3) * sh, Math.sin(t * 1.7 + 1) * sh, Math.sin(t * 1.1 + 2) * sh)); camera.fov = cam.fov; camera.updateProjectionMatrix(); camera.lookAt(cam.look);
  renderer.render(scene, camera);
  grade(t, uw); post(t, end); drawOverlay(t); drawCaption(t);
  return c2.toDataURL('image/jpeg', 0.93);
}

window.init = (timings, cta) => { ST = timings.map((s) => s.start + LEAD); EN = timings.map((s) => s.end + LEAD); HX = ST[4] + (EN[4] - ST[4]) * 0.62; CTA = cta; PH = buildPhrases(timings); KEYS = camKeys(); window.TOTAL = EN[EN.length - 1] + 1.2; return window.TOTAL; };
window.renderFrame = (t) => renderFrame(t, window.TOTAL);
window.ready = true;
