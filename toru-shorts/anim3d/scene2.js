import * as THREE from 'three';

// Dark cinematic variant of the Cyclops scene: low-key moonlight with shadows, dense fog, light shafts,
// warm torch light, teal/orange grade, bloom and film grain.
const W = 1080, H = 1920, LEAD = 0.4;
const EPISODE = { n: 1, title: 'CYCLOPS' };
const GOLD = '#d4af5f', HILITE = '#ffd84a';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
const mix = (a, b, u) => a + (b - a) * u;
function rng(seed) { let a = seed; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const R0 = rng(11);
const noise2 = (x, y) => (Math.sin(x * 1.7 + Math.sin(y * 1.3) * 2) + Math.sin(y * 2.1 + Math.cos(x * 0.9) * 2) + Math.sin((x + y) * 0.9)) / 3;
const hTerrain = (x, z) => { const r = Math.hypot(x, z); return 5.2 * Math.exp(-Math.pow(r / 17, 2)) * (0.85 + 0.3 * noise2(x * 0.15, z * 0.15)) - 0.8 + 0.25 * noise2(x * 0.6, z * 0.6) * Math.exp(-Math.pow(r / 30, 2)); };
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
const glowTex = (stops) => canvasTex(128, 128, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); stops.forEach(([p, c]) => gr.addColorStop(p, c)); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
const V = (x, y, z) => new THREE.Vector3(x, y, z);

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const glc = renderer.domElement;
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x070b1a, 0.0105);
const camera = new THREE.PerspectiveCamera(55, W / H, 0.1, 1200);

// ---------- sky ----------
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { night: { value: 0.55 } },
  vertexShader: 'varying vec3 vP; void main(){ vP=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec3 vP; uniform float night;
    void main(){ float h=clamp(vP.y,0.,1.);
      vec3 hor=mix(vec3(.85,.34,.16),vec3(.15,.1,.22),night);
      vec3 mid=mix(vec3(.24,.12,.3),vec3(.035,.045,.15),night);
      vec3 top=mix(vec3(.03,.04,.16),vec3(.006,.01,.05),night);
      vec3 c=mix(hor,mid,smoothstep(0.,.22,h)); c=mix(c,top,smoothstep(.2,.9,h));
      c+=vec3(1.,.5,.2)*pow(max(0.,1.-abs(vP.y)*5.),3.)*(1.-night)*.5;
      gl_FragColor=vec4(c,1.); }`
});
scene.add(new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), skyMat));
const starsGeo = new THREE.BufferGeometry(); { const p = []; for (let i = 0; i < 1800; i++) { const u = R0() * 6.283, v = Math.acos(R0() * 0.95); p.push(Math.sin(v) * Math.cos(u) * 850, Math.cos(v) * 850, Math.sin(v) * Math.sin(u) * 850); } starsGeo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); }
const stars = new THREE.Points(starsGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 2.4, sizeAttenuation: false, transparent: true, fog: false, depthWrite: false }));
scene.add(stars);
const moonTex = canvasTex(256, 256, (g, w, h) => { const gr = g.createRadialGradient(128, 128, 20, 128, 128, 128); gr.addColorStop(0, 'rgba(255,248,225,1)'); gr.addColorStop(.38, 'rgba(255,244,214,1)'); gr.addColorStop(.42, 'rgba(190,200,255,.35)'); gr.addColorStop(1, 'rgba(120,140,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(190,175,150,.45)'; [[110, 105, 18], [150, 130, 13], [120, 150, 10], [140, 90, 8]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }); });
const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTex, fog: false, depthWrite: false })); moon.scale.set(190, 190, 1); moon.position.set(-330, 260, -520); scene.add(moon);

// ---------- lights ----------
scene.add(new THREE.HemisphereLight(0x4a5a90, 0x14141f, 0.32));
const fill = new THREE.DirectionalLight(0xa9bcff, 0.22); fill.position.set(80, 40, 80); scene.add(fill);
const moonLight = new THREE.DirectionalLight(0xa8c0ff, 1.5); scene.add(moonLight);
const rim = new THREE.DirectionalLight(0xff8a4a, 0.08); rim.position.set(300, 40, 300); scene.add(rim);

// ---------- sea ----------
const SEA = 320, SEG = 190;
const seaGeo = new THREE.PlaneGeometry(SEA, SEA, SEG, SEG); seaGeo.rotateX(-Math.PI / 2);
const seaPos = seaGeo.attributes.position, seaBase = Float32Array.from(seaPos.array);
const seaMat = new THREE.MeshStandardMaterial({ color: 0x07213b, roughness: 0.9, metalness: 0.0, emissive: 0x010a14 });
const sea = new THREE.Mesh(seaGeo, seaMat); scene.add(sea);
function updateSea(t) {
  const n = seaGeo.attributes.normal;
  for (let i = 0; i < seaPos.count; i++) {
    const x = seaBase[i * 3], z = seaBase[i * 3 + 2];
    const a = x * 0.35 + t * 1.3, b = z * 0.5 + t * 1.7, c = (x + z) * 0.8 + t * 2.3;
    seaPos.setY(i, 0.18 * Math.sin(a) + 0.12 * Math.sin(b) + 0.07 * Math.sin(c));
    const dx = 0.18 * 0.35 * Math.cos(a) + 0.07 * 0.8 * Math.cos(c), dz = 0.12 * 0.5 * Math.cos(b) + 0.07 * 0.8 * Math.cos(c);
    const l = Math.hypot(dx, 1, dz); n.setXYZ(i, -dx / l, 1 / l, -dz / l);
  }
  seaPos.needsUpdate = true; n.needsUpdate = true;
}

// ---------- island ----------
{
  const g = new THREE.PlaneGeometry(96, 96, 170, 170); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, col = [];
  const sand = new THREE.Color(0x8c7a58), grass = new THREE.Color(0x35432a), rock = new THREE.Color(0x4f4a44), wet = new THREE.Color(0x2e281f), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), h = hTerrain(x, z); p.setY(i, h);
    const n = noise2(x * 0.4, z * 0.4);
    if (h < 0.05) c.copy(wet); else if (h < 0.55) c.copy(sand).lerp(grass, smooth(0.35, 0.55, h)); else c.copy(grass).lerp(rock, clamp((h - 2.4) / 1.8 + n * 0.3));
    c.offsetHSL(0, 0, n * 0.04); col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  scene.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.96 })));
}
const rockMat = new THREE.MeshStandardMaterial({ color: 0x45413d, flatShading: true, roughness: 1 });
for (let i = 0; i < 70; i++) {
  const a = R0() * 6.283, r = 4 + R0() * 22, x = Math.cos(a) * r, z = Math.sin(a) * r, h = hTerrain(x, z); if (h < -0.2) continue;
  const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), rockMat); const s = 0.3 + R0() * 1.1; m.scale.set(s * (1 + R0()), s * (0.6 + R0() * 0.5), s * (1 + R0())); m.position.set(x, h, z); m.rotation.set(R0() * 3, R0() * 3, 0); scene.add(m);
}
const leaf = new THREE.MeshStandardMaterial({ color: 0x28352a, flatShading: true, roughness: 1 }), bark = new THREE.MeshStandardMaterial({ color: 0x2c2218, roughness: 1 });
for (let i = 0; i < 34; i++) {
  const a = R0() * 6.283, r = 2 + R0() * 15, x = Math.cos(a) * r, z = Math.sin(a) * r, h = hTerrain(x, z); if (h < 0.9) continue;
  const tr = new THREE.Group(); const k = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.18, 1.6, 6), bark); k.position.y = 0.8; tr.add(k);
  for (let j = 0; j < 3; j++) { const f = new THREE.Mesh(new THREE.IcosahedronGeometry(0.8 + R0() * 0.4, 0), leaf); f.position.set((R0() - 0.5) * 0.9, 1.7 + R0() * 0.5, (R0() - 0.5) * 0.9); tr.add(f); }
  tr.position.set(x, h, z); tr.rotation.y = R0() * 6; scene.add(tr);
}
const marble = new THREE.MeshStandardMaterial({ color: 0x8a857a, roughness: 0.85 });
for (let row = 0; row < 2; row++) for (let i = 0; i < 6; i++) {
  const x = -9 + i * 3.4, z = -6 + row * 6, h = hTerrain(x, z), ht = (i === 2 || i === 4) && row === 0 ? 3.2 : 5.4;
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.58, ht, 14), marble); col.position.set(x, h + ht / 2, z); scene.add(col);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.35, 1.5), marble); cap.position.set(x, h + ht + 0.15, z); if (ht > 5) scene.add(cap);
}
{ const h = hTerrain(-3.6, -3); const arch = new THREE.Mesh(new THREE.BoxGeometry(18, 0.9, 2.2), marble); arch.position.set(-3.6, h + 6.2, -6); scene.add(arch); const base = new THREE.Mesh(new THREE.BoxGeometry(22, 0.6, 13), marble); base.position.set(-3.6, h + 0.05, -3); scene.add(base); }

// ---------- dig site ----------
const A = Math.PI / 4, O = V(Math.sin(A), 0, Math.cos(A)), RT = V(O.z, 0, -O.x);
const SK = V(14.85, 0, 14.85); SK.y = hTerrain(SK.x, SK.z);
const mound = new THREE.Mesh(new THREE.SphereGeometry(3, 24, 12, 0, 6.283, 0, 1.2), new THREE.MeshStandardMaterial({ color: 0x5f5139, roughness: 1, flatShading: true })); mound.scale.set(1, 0.32, 1); mound.position.copy(SK).add(V(0, -0.3, 0)); scene.add(mound);
const toolM = new THREE.MeshStandardMaterial({ color: 0x4a3828, roughness: 1 }), iron = new THREE.MeshStandardMaterial({ color: 0x7a7f86, roughness: 0.5, metalness: 0.6 });
{ const pk = new THREE.Group(); const hd = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.6, 6), toolM); pk.add(hd); const hh = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 0.1), iron); hh.position.y = 0.75; pk.add(hh); pk.position.copy(SK).add(RT.clone().multiplyScalar(2.4)).add(O.clone().multiplyScalar(-1.2)); pk.position.y += 0.7; pk.rotation.set(0.3, 0.6, 0.6); scene.add(pk); }
const torches = [];
[-1, 1].forEach((s) => {
  const base = SK.clone().add(RT.clone().multiplyScalar(3.3 * s)).add(O.clone().multiplyScalar(0.3 * s)); base.y = hTerrain(base.x, base.z);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 2.4, 8), toolM); pole.position.copy(base).add(V(0, 1.2, 0)); scene.add(pole);
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.14, 0.3, 10), iron); bowl.position.copy(base).add(V(0, 2.45, 0)); scene.add(bowl);
  const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex([[0, 'rgba(255,250,200,1)'], [0.25, 'rgba(255,170,60,.95)'], [0.6, 'rgba(255,90,20,.35)'], [1, 'rgba(255,60,10,0)']]), blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  fl.position.copy(base).add(V(0, 2.95, 0)); scene.add(fl);
  const lt = new THREE.PointLight(0xff8a3a, 5, 24, 2); lt.position.copy(fl.position); scene.add(lt);
  torches.push({ fl, lt, s });
});

// ---------- skull ----------
const noiseTex = canvasTex(256, 256, (g, w, h) => { const im = g.createImageData(w, h); for (let i = 0; i < w * h; i++) { const x = i % w, y = (i / w) | 0, v = 128 + 70 * noise2(x * 0.09, y * 0.09) + 40 * (Math.random() - 0.5); im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; } g.putImageData(im, 0, 0); });
noiseTex.wrapS = noiseTex.wrapT = THREE.RepeatWrapping;
const bone = new THREE.MeshStandardMaterial({ color: 0xb4a98c, roughness: 0.9, metalness: 0, bumpMap: noiseTex, bumpScale: 2.2 });
const dark = new THREE.MeshBasicMaterial({ color: 0x050403 });
function bumpy(geo, amp, f) { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = noise2(x * f + z, y * f) * amp; const l = Math.hypot(x, y, z) || 1; p.setXYZ(i, x + x / l * n, y + y / l * n, z + z / l * n); } geo.computeVertexNormals(); return geo; }
const skull = new THREE.Group();
{
  const cr = new THREE.Mesh(bumpy(new THREE.SphereGeometry(1, 56, 40), 0.035, 3), bone); cr.scale.set(1.15, 1.0, 1.05); cr.position.y = 1.05; skull.add(cr);
  const fh = new THREE.Mesh(bumpy(new THREE.SphereGeometry(0.8, 40, 28), 0.03, 4), bone); fh.scale.set(1.05, 0.8, 0.9); fh.position.set(0, 1.7, 0.35); skull.add(fh);
  const mx = new THREE.Mesh(bumpy(new THREE.SphereGeometry(0.8, 36, 24), 0.03, 4), bone); mx.scale.set(0.85, 0.55, 0.7); mx.position.set(0, 0.35, 0.8); skull.add(mx);
  const rimM = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.1, 18, 56), bone); rimM.scale.set(1, 1.25, 1); rimM.position.set(0, 1.03, 1.0); skull.add(rimM);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.43, 40), dark); hole.scale.set(1, 1.25, 1); hole.position.set(0, 1.03, 0.97); skull.add(hole);
  [-1, 1].forEach((s) => {
    const pts = [V(0.33 * s, 0.25, 0.95), V(0.5 * s, 0.0, 1.5), V(0.62 * s, -0.12, 2.15), V(0.55 * s, 0.18, 2.75)];
    const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.13, 14), bone); skull.add(tube);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.4, 14), bone); tip.position.copy(pts[3]).add(V(-0.02 * s, 0.17, 0.12)); tip.rotation.x = 1.1; skull.add(tip);
    const eye = new THREE.Mesh(new THREE.CircleGeometry(0.17, 20), dark); eye.position.set(0.96 * s, 1.1, 0.5); eye.rotation.y = s * 1.2; skull.add(eye);
    const er = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.05, 10, 24), bone); er.position.copy(eye.position); er.rotation.y = s * 1.2; skull.add(er);
    const arch = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.07, 10, 26, Math.PI), bone); arch.position.set(0.98 * s, 0.6, 0.35); arch.rotation.set(0, Math.PI / 2, Math.PI); skull.add(arch);
    for (let k = 0; k < 3; k++) { const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.25, 0.3), bone); tooth.position.set(0.28 * s + k * 0.001, 0.02, 0.45 + k * 0.28); skull.add(tooth); }
  });
}
const eyeball = new THREE.Group();
{
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.36, 28, 20), new THREE.MeshBasicMaterial({ color: 0xe0903a })); eyeball.add(ball);
  const iris = new THREE.Mesh(new THREE.CircleGeometry(0.15, 24), new THREE.MeshBasicMaterial({ color: 0x1a0500 })); iris.position.z = 0.365; eyeball.add(iris);
  const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex([[0, 'rgba(255,200,100,.9)'], [0.4, 'rgba(255,130,30,.4)'], [1, 'rgba(255,90,10,0)']]), blending: THREE.AdditiveBlending, depthWrite: false })); gl.scale.set(1.6, 1.6, 1); gl.position.z = 0.2; eyeball.add(gl); eyeball.userData.gl = gl;
  eyeball.position.set(0, 1.03, 0.78); skull.add(eyeball);
}
const eyeLight = new THREE.PointLight(0xff9a40, 0, 12, 2); eyeLight.position.set(0, 1.03, 1.6); skull.add(eyeLight);
skull.scale.setScalar(1.05); skull.position.copy(SK).add(V(0, 0.15, 0)); skull.rotation.y = A; scene.add(skull);

// ---------- dwarf elephants ----------
function makeElephant(scale, tint) {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: tint, roughness: 0.92, flatShading: true });
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 14), m); body.scale.set(0.8, 0.75, 1.15); body.position.y = 1.15; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.52, 18, 14), m); head.position.set(0, 1.28, 1.2); g.add(head);
  const forehead = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 10), m); forehead.position.set(0, 1.62, 1.1); g.add(forehead);
  const ears = [-1, 1].map((s) => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), m); e.scale.set(0.12, 0.55, 0.5); const pv = new THREE.Group(); pv.position.set(0.5 * s, 1.35, 1.0); e.position.x = 0.1 * s; pv.add(e); g.add(pv); return { pv, s }; });
  const legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([sx, sz]) => { const pv = new THREE.Group(); pv.position.set(0.4 * sx, 0.8, 0.6 * sz); const l = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.8, 8), m); l.position.y = -0.4; pv.add(l); g.add(pv); return { pv, ph: (sx * sz > 0) ? 0 : Math.PI }; });
  const trunk = []; let par = g, py = 1.1, pz = 1.62;
  for (let i = 0; i < 6; i++) { const seg = new THREE.Group(); seg.position.set(0, i === 0 ? py : -0.2, i === 0 ? pz : 0.04); const cy = new THREE.Mesh(new THREE.CylinderGeometry(0.14 - i * 0.012, 0.16 - i * 0.012, 0.26, 8), m); cy.position.y = -0.12; seg.add(cy); par.add(seg); trunk.push(seg); par = seg; }
  [-1, 1].forEach((s) => { const t = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.5, 8), new THREE.MeshStandardMaterial({ color: 0xb9b09c, roughness: 0.6 })); t.position.set(0.22 * s, 1.0, 1.62); t.rotation.x = 1.9; g.add(t); const e = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), new THREE.MeshBasicMaterial({ color: 0x000000 })); e.position.set(0.4 * s, 1.42, 1.46); g.add(e); });
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.02, 0.6, 6), m); tail.position.set(0, 1.1, -1.25); tail.rotation.x = 0.4; g.add(tail);
  g.scale.setScalar(scale); g.userData = { legs, trunk, ears, body }; scene.add(g); return g;
}
const elephants = [{ m: makeElephant(0.62, 0x4f4a46), off: 0, side: 0 }, { m: makeElephant(0.54, 0x57514c), off: -3.0, side: 1.3 }, { m: makeElephant(0.32, 0x5f5953), off: -4.6, side: 0.4 }];
function elephantPose(e, t, t0) {
  const sp = 4.2, x = -16 + sp * (t - t0) + e.off, d = SK.clone().add(O.clone().multiplyScalar(-4 + e.side)).add(RT.clone().multiplyScalar(x));
  d.y = hTerrain(d.x, d.z); e.m.position.copy(d); e.m.rotation.y = Math.atan2(RT.x, RT.z) - 0.05;
  const ph = t * 5.2 + e.off, u = e.m.userData;
  u.legs.forEach((l) => { l.pv.rotation.x = Math.sin(ph + l.ph) * 0.55; });
  u.body.position.y = 1.15 + Math.abs(Math.sin(ph)) * 0.05;
  u.trunk.forEach((s, i) => { s.rotation.x = 0.15 + Math.sin(ph * 0.5 + i * 0.5) * 0.28; });
  u.ears.forEach((q) => { q.pv.rotation.y = q.s * (0.35 + Math.sin(ph * 0.5 + q.s) * 0.15); });
  e.m.visible = x > -22 && x < 22; return d;
}

// ---------- giant cyclops ----------
const giant = new THREE.Group();
const gmat = new THREE.MeshStandardMaterial({ color: 0x121830, roughness: 0.9, transparent: true, opacity: 0, emissive: 0x0b1226 });
{
  const add = (geo, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(geo, gmat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); giant.add(m); return m; };
  add(new THREE.SphereGeometry(1, 20, 16), 0, 17, 0, 10, 12, 6.5);
  add(new THREE.SphereGeometry(1, 20, 16), 0, 36, 0.5, 5.6, 6.2, 5.4);
  add(new THREE.SphereGeometry(1, 14, 12), -10, 25, 0, 4.2, 4.2, 4.2); add(new THREE.SphereGeometry(1, 14, 12), 10, 25, 0, 4.2, 4.2, 4.2);
  add(new THREE.CylinderGeometry(2.2, 2.6, 15, 12), -13.5, 33, 1, 1, 1, 1).rotation.z = -0.35;
  add(new THREE.CylinderGeometry(2.2, 2.6, 15, 12), 13.5, 17, 3, 1, 1, 1).rotation.z = 0.12;
  add(new THREE.IcosahedronGeometry(6, 1), -17, 44, 1);
  add(new THREE.BoxGeometry(8, 1.6, 2.6), 0, 38.8, 5, 1, 1, 1).rotation.x = -0.25;
  add(new THREE.ConeGeometry(3.2, 7, 10), 0, 29, 4.3, 1, 1, 0.8).rotation.x = Math.PI;
  const eyeG = new THREE.Mesh(new THREE.SphereGeometry(2.3, 24, 18), new THREE.MeshBasicMaterial({ color: 0xffb04a, transparent: true, opacity: 0 })); eyeG.position.set(0, 36.2, 5.2); giant.add(eyeG); giant.userData.eye = eyeG;
  const pup = new THREE.Mesh(new THREE.CircleGeometry(0.85, 20), new THREE.MeshBasicMaterial({ color: 0x1a0500, transparent: true, opacity: 0 })); pup.position.set(0, 36.2, 7.55); giant.add(pup); giant.userData.pup = pup;
  const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex([[0, 'rgba(255,200,110,1)'], [0.35, 'rgba(255,130,40,.5)'], [1, 'rgba(255,90,10,0)']]), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 })); gl.scale.set(42, 42, 1); gl.position.set(0, 36.2, 6); giant.add(gl); giant.userData.gl = gl;
}
giant.scale.setScalar(0.8); giant.position.copy(SK).add(O.clone().multiplyScalar(-50)); giant.position.y = -4; giant.rotation.y = A; scene.add(giant);
const mist = [];
for (let i = 0; i < 9; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex([[0, 'rgba(150,170,230,.5)'], [1, 'rgba(130,150,220,0)']]), depthWrite: false, transparent: true, opacity: 0, fog: false })); s.scale.set(48, 20, 1); s.position.copy(giant.position).add(V((i - 4) * 12, 4 + (i % 3) * 3, 8 + (i % 2) * 6)); scene.add(s); mist.push(s); }

// ---------- tusk teaser ----------
const tuskGeo = new THREE.ConeGeometry(0.55, 9, 28, 70, true); { const p = tuskGeo.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x) + y * 1.4, r = Math.hypot(x, z) * (1 + 0.08 * Math.sin(a * 3 + y * 3)); p.setXYZ(i, Math.cos(a) * r, y, Math.sin(a) * r); } tuskGeo.computeVertexNormals(); }
const tusk = new THREE.Mesh(tuskGeo, new THREE.MeshStandardMaterial({ color: 0xd9ceb4, roughness: 0.35, emissive: 0x2a2010, side: THREE.DoubleSide })); tusk.position.copy(SK).add(O.clone().multiplyScalar(34)); scene.add(tusk);
const tuskGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex([[0, 'rgba(255,235,190,.8)'], [1, 'rgba(255,200,120,0)']]), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 })); tuskGlow.scale.set(26, 26, 1); scene.add(tuskGlow);
const rings = [0, 1, 2].map(() => { const r = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 48), new THREE.MeshBasicMaterial({ color: 0xcfe6ff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })); r.rotation.x = -Math.PI / 2; scene.add(r); return r; });

// ---------- particles ----------
const NE = 380, emGeo = new THREE.BufferGeometry(); emGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(NE * 3), 3));
const emPts = new THREE.Points(emGeo, new THREE.PointsMaterial({ color: 0xffa24a, size: 0.22, map: glowTex([[0, 'rgba(255,255,255,1)'], [0.4, 'rgba(255,255,255,.6)'], [1, 'rgba(255,255,255,0)']]), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); scene.add(emPts);
const emSeed = Array.from({ length: NE }, () => ({ k: R0(), a: R0() * 6.283, r: R0(), s: Math.floor(R0() * 2), d: R0() }));
const NM = 260, mtGeo = new THREE.BufferGeometry(); mtGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(NM * 3), 3));
const mtPts = new THREE.Points(mtGeo, new THREE.PointsMaterial({ color: 0xd8e4ff, size: 0.1, map: glowTex([[0, 'rgba(255,255,255,1)'], [0.5, 'rgba(255,255,255,.4)'], [1, 'rgba(255,255,255,0)']]), transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false })); scene.add(mtPts);
const mtSeed = Array.from({ length: NM }, () => ({ x: (R0() - 0.5) * 22, y: R0() * 7, z: (R0() - 0.5) * 22, p: R0() * 6.28 }));
function updateParticles(t) {
  const ep = emGeo.attributes.position; emSeed.forEach((e, i) => {
    const life = ((t * 0.35 + e.k) % 1), tor = torches[e.s];
    ep.setXYZ(i, tor.fl.position.x + Math.sin(e.a + t * 0.6) * (0.2 + life * 1.1), tor.fl.position.y + life * 6.5 * (0.5 + e.d), tor.fl.position.z + Math.cos(e.a + t * 0.5) * (0.2 + life * 1.1));
  }); ep.needsUpdate = true;
  const mp = mtGeo.attributes.position; mtSeed.forEach((m, i) => mp.setXYZ(i, SK.x + m.x + Math.sin(t * 0.4 + m.p) * 0.6, SK.y + ((m.y + t * 0.15) % 7), SK.z + m.z + Math.cos(t * 0.3 + m.p) * 0.6)); mp.needsUpdate = true;
}

// ---------- dark cinematic extras: fog banks, light shafts, shadows ----------
const mistTex = glowTex([[0, 'rgba(120,140,190,.55)'], [1, 'rgba(90,110,170,0)']]);
const fogBanks = Array.from({ length: 16 }, () => { const a = R0() * 6.283, r = 8 + R0() * 26; const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: mistTex, transparent: true, opacity: 0.2, depthWrite: false })); sp.scale.set(36 + R0() * 30, 7 + R0() * 5, 1); sp.userData = { x: Math.cos(a) * r, z: Math.sin(a) * r, y: 0.8 + R0() * 2.2, p: R0() * 6.28 }; scene.add(sp); return sp; });
const rayTex = canvasTex(64, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(170,195,255,0)'); gr.addColorStop(0.25, 'rgba(170,195,255,.22)'); gr.addColorStop(1, 'rgba(170,195,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); const gx = g.createLinearGradient(0, 0, w, 0); gx.addColorStop(0, 'rgba(0,0,0,1)'); gx.addColorStop(0.5, 'rgba(0,0,0,0)'); gx.addColorStop(1, 'rgba(0,0,0,1)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = gx; g.fillRect(0, 0, w, h); });
const rays = Array.from({ length: 6 }, (_, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(9 + i * 2, 90), new THREE.MeshBasicMaterial({ map: rayTex, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.position.set(-34 + i * 11, 40, -50 + (i % 3) * 16); m.rotation.set(0.35, 0.5 + i * 0.1, 0.45); scene.add(m); return m; });
moonLight.castShadow = true; moonLight.shadow.mapSize.set(2048, 2048); moonLight.shadow.bias = -0.0006; moonLight.shadow.normalBias = 0.04;
{ const d = V(-330, 260, -520).normalize(); moonLight.position.copy(SK).add(d.multiplyScalar(90)); moonLight.target.position.copy(SK); scene.add(moonLight.target); const c = moonLight.shadow.camera; c.left = -24; c.right = 24; c.top = 24; c.bottom = -24; c.near = 5; c.far = 220; c.updateProjectionMatrix(); }
scene.traverse((o) => { if (o.isMesh && o.material !== skyMat && o.material !== seaMat && o !== tusk && !rays.includes(o)) { o.castShadow = true; o.receiveShadow = true; } });

// ---------- timeline ----------
let ST = [], EN = [];
function camKeys() {
  const at = (o, r, y) => SK.clone().add(O.clone().multiplyScalar(o)).add(RT.clone().multiplyScalar(r)).add(V(0, y, 0));
  const hole = SK.clone().add(V(0, 1.2, 0));
  return [
    { t: 0, p: at(62, 12, 16), l: at(0, 0, 3), f: 58 },
    { t: ST[1] - 0.2, p: at(15, 4.5, 4.6), l: at(0, 0, 1.6), f: 54 },
    { t: ST[2] + 0.6, p: at(8, 9, 3.2), l: at(0, 0, 1.3), f: 52 },
    { t: ST[3], p: at(7, -9.5, 1.5), l: null, f: 50 },
    { t: ST[3] + 2.0, p: at(7, -1.5, 1.7), l: null, f: 50 },
    { t: ST[4] - 0.1, p: at(4.2, 2.2, 1.9), l: hole, f: 46 },
    { t: ST[5] - 0.3, p: at(2.9, 0.4, 1.5), l: hole, f: 44 },
    { t: ST[5] + 1.8, p: at(6.5, 3.2, 2.3), l: hole.clone().add(V(0, 6.5, 0)), f: 58 },
    { t: ST[6] + 0.6, p: at(10, -2, 3.2), l: at(-8, 0, 7), f: 56 },
    { t: ST[7], p: at(3.6, -1.6, 0.55), l: hole.clone().add(V(0, 0.2, 0)), f: 50 },
    { t: ST[8] - 0.2, p: at(9, 1, 2.4), l: hole, f: 54 },
    { t: ST[9] + 0.2, p: at(18, 4, 7), l: at(34, 0, 3.5), f: 56 },
    { t: EN[9] + 1.4, p: at(15, 5, 9), l: at(34, 0, 4), f: 58 },
  ].map((k) => ({ ...k, eleLook: k.l === null }));
}
let KEYS = [];
function camAt(t) {
  let i = 0; while (i < KEYS.length - 2 && t > KEYS[i + 1].t) i++;
  const a = KEYS[i], b = KEYS[i + 1], u = smooth(0, 1, clamp((t - a.t) / Math.max(b.t - a.t, 1e-3)));
  const L = (k) => k.eleLook ? elephantPose(elephants[0], t, ST[3] - 3.5).clone().add(V(0, 0.7, 0)) : k.l;
  const pos = new THREE.CatmullRomCurve3([KEYS[Math.max(i - 1, 0)].p, a.p, b.p, KEYS[Math.min(i + 2, KEYS.length - 1)].p], false, 'centripetal').getPoint(0.333 + u * 0.334);
  const look = L(a).clone().lerp(L(b), u);
  return { pos, look, fov: mix(a.f, b.f, u) };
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
function tag(text, y, a, size = 78, color = '#fff') { if (a <= 0) return; ctx.save(); ctx.globalAlpha = a; ctx.font = `900 ${size}px 'DejaVu Serif', Georgia, serif`; { const mw = ctx.measureText(text).width; if (mw > 960) { size = Math.floor(size * 960 / mw); ctx.font = `900 ${size}px 'DejaVu Serif', Georgia, serif`; } } ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = 16; ctx.strokeStyle = '#000'; ctx.strokeText(text, W / 2, y + (1 - a) * 24); ctx.fillStyle = color; ctx.fillText(text, W / 2, y + (1 - a) * 24); ctx.restore(); }
const win = (t, a, b, f = 0.35) => smooth(a, a + f, t) * (1 - smooth(b - f, b, t));
function drawOverlay(t) {
  tag('THE REAL MONSTER', 120, 1, 46, GOLD); tag(`EP. ${EPISODE.n}  ·  ${EPISODE.title}`, 192, 1, 64);
  tag('MEDITERRANEAN ISLANDS', 400, win(t, ST[3] - 0.1, EN[3] + 1.2), 66, GOLD); tag('DWARF ELEPHANTS', 485, win(t, ST[3] - 0.1, EN[3] + 1.2), 92);
  const y = win(t, ST[5], EN[5] + 0.4); tag('1914', 470, y, 190, HILITE); tag('OTHENIO ABEL', 590, y, 78);
  tag('A HYPOTHESIS', 470, win(t, ST[6], EN[6] + 0.6), 108, HILITE); tag('NOT PROVEN', 575, win(t, ST[6] + 0.2, EN[6] + 0.6), 70, GOLD);
  const n = win(t, ST[8], EN[9] + 1.2, 0.5); tag('NEXT', 430, n, 80, GOLD); tag('THE UNICORN HORN', 530, n, 90);
}
const bc = document.createElement('canvas'); bc.width = 270; bc.height = 480; const bctx = bc.getContext('2d');
const grainC = document.createElement('canvas'); grainC.width = 256; grainC.height = 256; { const g = grainC.getContext('2d'), im = g.createImageData(256, 256); for (let i = 0; i < 65536; i++) { const v = 128 + (Math.random() - 0.5) * 150; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; } g.putImageData(im, 0, 0); }
const grainPat = ctx.createPattern(grainC, 'repeat');
function grade(t) {
  ctx.filter = 'contrast(1.14) saturate(0.8) brightness(0.97)'; ctx.drawImage(glc, 0, 0); ctx.filter = 'none';
  bctx.filter = 'brightness(0.8) contrast(2.0)'; bctx.drawImage(glc, 0, 0, 270, 480); bctx.filter = 'none';
  ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = 0.3; ctx.imageSmoothingEnabled = true; ctx.drawImage(bc, 0, 0, W, H); ctx.restore();
  ctx.save(); ctx.globalCompositeOperation = 'soft-light'; const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(25,70,110,.55)'); g.addColorStop(0.55, 'rgba(60,50,60,.1)'); g.addColorStop(1, 'rgba(90,60,40,.25)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
  ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = 0.1; const k = Math.floor(t * 30); ctx.translate((k * 53) % 256, (k * 97) % 256); ctx.fillStyle = grainPat; ctx.fillRect(-256, -256, W + 512, H + 512); ctx.restore();
}
function post(t, end) {
  const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.28, W / 2, H / 2, H * 0.72); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,8,.78)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const f = Math.max(1 - smooth(0, 0.7, t), smooth(end - 0.7, end, t)); if (f > 0) { ctx.fillStyle = `rgba(0,0,0,${f})`; ctx.fillRect(0, 0, W, H); }
}

// ---------- frame ----------
function renderFrame(t, end) {
  updateSea(t); updateParticles(t);
  skyMat.uniforms.night.value = 0.55 + 0.45 * smooth(0, end, t); stars.material.opacity = 0.5 + 0.5 * smooth(0, end, t) * (0.85 + 0.15 * Math.sin(t * 3));
  elephants.forEach((e) => elephantPose(e, t, ST[3] - 3.5));
  torches.forEach((q) => { const f = 1 + 0.18 * Math.sin(t * 17 + q.s * 3) + 0.1 * Math.sin(t * 29); q.lt.intensity = 5 * f; q.fl.scale.set(1.9 * f, 2.4 * f, 1); });
  const eyeA = smooth(ST[4] - 0.3, ST[4] + 1.3, t) * (1 - 0.55 * smooth(ST[8], ST[8] + 1, t));
  const blink = Math.pow(Math.max(0, Math.sin(t * 1.9)), 40);
  eyeball.scale.set(eyeA, Math.max(0.05, eyeA * (1 - 0.9 * blink)), eyeA); eyeball.visible = eyeA > 0.01; eyeLight.intensity = eyeA * 3 * (0.85 + 0.15 * Math.sin(t * 9));
  eyeball.userData.gl.material.opacity = 0.35 + 0.2 * Math.sin(t * 3);
  skull.rotation.y = A + Math.sin(t * 0.5) * 0.18 + smooth(ST[5] - 0.2, ST[5] + 2.2, t) * 0.12;
  const gA = smooth(ST[5] - 0.2, ST[5] + 1.2, t) * (1 - smooth(ST[6] + 0.4, ST[7], t)); gmat.opacity = gA * 0.93;
  giant.userData.eye.material.opacity = gA; giant.userData.pup.material.opacity = gA; giant.userData.gl.material.opacity = gA * (0.7 + 0.3 * Math.sin(t * 4));
  giant.position.y = mix(-26, -10, smooth(ST[5] - 0.2, ST[5] + 2.5, t)); giant.visible = gA > 0.01; mist.forEach((m) => { m.material.opacity = gA * 0.55; });
  const rise = smooth(ST[8] - 0.2, EN[9] - 0.5, t); tusk.position.y = mix(-6, 4.2, rise); tusk.rotation.y = t * 0.9; tusk.rotation.z = 0.12 * Math.sin(t * 0.8);
  tuskGlow.position.copy(tusk.position).add(V(0, 4, 0)); tuskGlow.material.opacity = rise * 0.8; tusk.visible = rise > 0.01;
  rings.forEach((r, i) => { const u = ((t * 0.5 + i / 3) % 1); r.position.set(tusk.position.x, 0.25, tusk.position.z); r.scale.setScalar(1 + u * 14); r.material.opacity = rise * (1 - u) * 0.6; });
  fogBanks.forEach((b) => { const u = b.userData; b.position.set(u.x + Math.sin(t * 0.15 + u.p) * 3, u.y, u.z + Math.cos(t * 0.12 + u.p) * 3); b.material.opacity = 0.16 + 0.07 * Math.sin(t * 0.4 + u.p); });
  rays.forEach((r, i) => { r.material.opacity = 0.35 + 0.2 * Math.sin(t * 0.5 + i); });
  const c = camAt(t), sh = 0.05 * (1 - smooth(0, 2, t) * 0.4);
  camera.position.copy(c.pos).add(V(Math.sin(t * 1.3) * sh, Math.sin(t * 1.7 + 1) * sh, Math.sin(t * 1.1 + 2) * sh)); camera.fov = c.fov; camera.updateProjectionMatrix(); camera.lookAt(c.look);
  camera.position.y = Math.max(camera.position.y, 0.5);
  renderer.render(scene, camera);
  grade(t); post(t, end); drawOverlay(t); drawCaption(t);
  return c2.toDataURL('image/jpeg', 0.93);
}

window.init = (timings) => { ST = timings.map((s) => s.start + LEAD); EN = timings.map((s) => s.end + LEAD); PH = buildPhrases(timings); KEYS = camKeys(); window.TOTAL = EN[EN.length - 1] + 1.0; return window.TOTAL; };
window.renderFrame = (t) => renderFrame(t, window.TOTAL);
window.ready = true;
