// Loch Ness mystery Short, 2D version: layered paper-cut style illustration drawn on a canvas (no WebGL).
const W = 1080, H = 1920, LEAD = 0.4, HZ = 1050;
const EPISODE = { n: 4, title: 'LOCH NESS' };
const GOLD = '#d4af5f', HILITE = '#ffd84a', CYAN = '#5ef2e6', RED = '#ff3b30';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
const mix = (a, b, u) => a + (b - a) * u;
const win = (t, a, b, f = 0.35) => smooth(a, a + f, t) * (1 - smooth(b - f, b, t));
function rng(seed) { let a = seed; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const R = rng(31);
const noise = (x) => (Math.sin(x * 1.7) + Math.sin(x * 0.63 + 1.3) * 0.8 + Math.sin(x * 2.9 + 4) * 0.35) / 2.15;
const cv = document.createElement('canvas'); cv.width = W; cv.height = H; document.body.style.margin = 0; document.body.appendChild(cv);
const ctx = cv.getContext('2d');
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

// ---------- static layers ----------
function mountains(seed, base, amp, col, fogCol, w = 1900) {
  const c = mk(w, 700), g = c.getContext('2d'), r = rng(seed);
  const ph = [r() * 9, r() * 9, r() * 9]; g.beginPath(); g.moveTo(0, 700);
  for (let x = 0; x <= w; x += 6) { const n = (Math.sin(x * 0.004 + ph[0]) + Math.sin(x * 0.011 + ph[1]) * 0.5 + Math.sin(x * 0.027 + ph[2]) * 0.25) / 1.75; g.lineTo(x, 700 - base - (n * 0.5 + 0.5) * amp); }
  g.lineTo(w, 700); g.closePath();
  const gr = g.createLinearGradient(0, 700 - base - amp, 0, 700); gr.addColorStop(0, col); gr.addColorStop(1, fogCol); g.fillStyle = gr; g.fill(); return c;
}
const M1 = mountains(3, 170, 330, '#1c2d44', '#223a52'), M2 = mountains(8, 90, 250, '#122033', '#1a2c42'), M3 = mountains(5, 30, 170, '#0a1422', '#0f1c2e');
function forest(seed, w, dens, hmin, hmax, col) {
  const c = mk(w, 420), g = c.getContext('2d'), r = rng(seed); g.fillStyle = col;
  for (let x = 0; x < w; x += dens * (0.6 + r() * 0.8)) { const h = hmin + r() * (hmax - hmin), bw = h * 0.28; g.beginPath(); g.moveTo(x, 420); for (let k = 0; k < 4; k++) { const yy = 420 - h * (k + 1) / 4, ww = bw * (1 - k * 0.2); g.lineTo(x - ww, yy + h * 0.1); g.lineTo(x - ww * 0.4, yy + h * 0.1); } g.lineTo(x, 420 - h - 8); for (let k = 3; k >= 0; k--) { const yy = 420 - h * (k + 1) / 4, ww = bw * (1 - k * 0.2); g.lineTo(x + ww * 0.4, yy + h * 0.1); g.lineTo(x + ww, yy + h * 0.1); } g.closePath(); g.fill(); }
  g.fillRect(0, 410, w, 10); return c;
}
const F1 = forest(4, 1900, 22, 70, 150, '#08111b'), F2 = forest(9, 1900, 30, 110, 230, '#050b12');
const castleC = (() => { const c = mk(520, 420), g = c.getContext('2d'); g.fillStyle = '#060b12';
  const tower = (x, w, h, bt) => { g.fillRect(x, 420 - h, w, h); for (let i = 0; i < 4; i++) if (i !== bt) g.fillRect(x + i * w / 4, 420 - h - 20, w / 6, 20); g.beginPath(); g.moveTo(x - 6, 420 - h); g.lineTo(x + w + 6, 420 - h); g.lineTo(x + w + 2, 420 - h + 10); g.lineTo(x - 2, 420 - h + 10); g.fill(); };
  tower(60, 130, 300, 2); tower(280, 100, 200, 1); g.fillRect(190, 300, 90, 120); g.fillRect(380, 340, 120, 80); g.fillRect(0, 380, 520, 40);
  g.fillStyle = 'rgba(255,196,110,.95)'; [[100, 160, 14, 26], [130, 230, 12, 22], [315, 280, 12, 22], [220, 345, 14, 22]].forEach(([x, y, w, h]) => { g.fillRect(x, 420 - (420 - y), w, h); }); return c; })();
const stars = Array.from({ length: 180 }, () => ({ x: R() * W, y: R() * 760, r: 0.6 + R() * 1.8, p: R() * 6.28 }));
const motes = Array.from({ length: 90 }, () => ({ x: R() * W, y: R() * H, s: 0.2 + R() * 0.8, p: R() * 6.28 }));

// ---------- base world ----------
function moonAt(x, y, a = 1) {
  const g = ctx.createRadialGradient(x, y, 20, x, y, 330); g.addColorStop(0, `rgba(190,210,255,${0.45 * a})`); g.addColorStop(1, 'rgba(120,150,230,0)'); ctx.fillStyle = g; ctx.fillRect(x - 340, y - 340, 680, 680);
  ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#f3ecd2'; ctx.beginPath(); ctx.arc(x, y, 118, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(190,175,150,.45)'; [[-34, -22, 26], [30, 10, 18], [-10, 42, 14], [42, -40, 10]].forEach(([dx, dy, r]) => { ctx.beginPath(); ctx.arc(x + dx, y + dy, r, 0, 7); ctx.fill(); }); ctx.restore();
}
function drawWorld(t, cx, dim = 1, mood = 0) {
  const sky = ctx.createLinearGradient(0, 0, 0, HZ); sky.addColorStop(0, mix(0, 3, 0) ? '#02040b' : '#02040b'); sky.addColorStop(0.55, '#0b1a30'); sky.addColorStop(1, '#25435e'); ctx.fillStyle = sky; ctx.fillRect(0, 0, W, HZ + 2);
  stars.forEach((s) => { ctx.globalAlpha = (0.35 + 0.65 * Math.abs(Math.sin(t * 1.4 + s.p))) * (1 - s.y / 900); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc((s.x - cx * 0.03 + W) % W, s.y, s.r, 0, 7); ctx.fill(); }); ctx.globalAlpha = 1;
  const mx = 770 - cx * 0.05; moonAt(mx, 470);
  // drifting cloud streaks over the moon
  for (let i = 0; i < 4; i++) { const x = ((i * 380 + t * 14) % 1700) - 300, y = 380 + i * 70; const g = ctx.createLinearGradient(x, 0, x + 520, 0); g.addColorStop(0, 'rgba(20,35,60,0)'); g.addColorStop(0.5, 'rgba(18,32,56,.75)'); g.addColorStop(1, 'rgba(20,35,60,0)'); ctx.fillStyle = g; ctx.fillRect(x, y, 520, 22); }
  [[M1, 0.12, HZ - 700 + 40], [M2, 0.22, HZ - 700 + 30], [M3, 0.34, HZ - 700 + 12]].forEach(([m, p, y]) => ctx.drawImage(m, -150 - cx * p, y));
  ctx.drawImage(F1, -150 - cx * 0.42, HZ - 410); ctx.drawImage(F2, -150 - cx * 0.6, HZ - 400);
  // lake
  const lk = ctx.createLinearGradient(0, HZ, 0, H); lk.addColorStop(0, '#1b3a53'); lk.addColorStop(0.35, '#0c2236'); lk.addColorStop(1, '#030a12'); ctx.fillStyle = lk; ctx.fillRect(0, HZ, W, H - HZ);
  for (let i = 0; i < 46; i++) { const k = i / 45, y = HZ + 6 + Math.pow(k, 1.7) * (H - HZ), a = 0.06 + 0.16 * (1 - k), wob = Math.sin(t * 0.8 + i) * 14; const g = ctx.createLinearGradient(0, 0, W, 0); const mxp = mx + wob; ctx.fillStyle = `rgba(150,185,235,${a})`; const wd = 60 + k * 380; ctx.fillRect(mxp - wd / 2 + Math.sin(t + i * 1.3) * 30, y, wd, 2 + k * 5); ctx.fillStyle = `rgba(90,130,190,${a * 0.5})`; ctx.fillRect(((i * 211 + t * (10 + i)) % (W + 300)) - 150, y + 8, 220 + k * 160, 2 + k * 3); }
  for (let i = 0; i < 5; i++) { const y = HZ - 30 + i * 36, x = ((i * 313 + t * (8 + i * 3)) % (W + 700)) - 350; const g = ctx.createLinearGradient(0, y - 40, 0, y + 40); g.addColorStop(0, 'rgba(170,195,225,0)'); g.addColorStop(0.5, `rgba(170,195,225,${0.16 - i * 0.02})`); g.addColorStop(1, 'rgba(170,195,225,0)'); ctx.fillStyle = g; ctx.fillRect(x, y - 40, 700, 80); }
  if (dim < 1) { ctx.fillStyle = `rgba(0,0,8,${1 - dim})`; ctx.fillRect(0, 0, W, H); }
}
function ripple(x, y, t, n = 3, sc = 1, a = 0.5, per = 2.2) { ctx.save(); ctx.lineWidth = 3; for (let i = 0; i < n; i++) { const p = ((t / per) + i / n) % 1; ctx.strokeStyle = `rgba(190,215,255,${(1 - p) * a})`; ctx.beginPath(); ctx.ellipse(x, y, (30 + p * 220) * sc, (8 + p * 55) * sc, 0, 0, 7); ctx.stroke(); } ctx.restore(); }

// ---------- Nessie (2D) ----------
function nessie(x, y, u, t, flip = 1, sc = 1, rim = true) {
  if (u <= 0.01) return; ctx.save(); ctx.translate(x, y); ctx.scale(flip * sc, sc);
  const H1 = 330 * u, pts = [];
  for (let i = 0; i <= 18; i++) { const s = i / 18; pts.push([-Math.pow(s, 1.9) * 150 + Math.sin(t * 0.8 + s * 3) * 10 * s, -H1 * Math.pow(s, 0.7), 34 - 18 * s]); }
  const body = (ox, oy, col) => { ctx.fillStyle = col;
    [[150, 0, 70, 24], [330, 0, 58, 20], [480, 0, 44, 16]].forEach(([hx, , rx, ry], i) => { const hu = Math.max(0, u - 0.05); ctx.beginPath(); ctx.ellipse(hx + ox, oy + 12 - hu * ry * 1.7 * (0.9 + 0.1 * Math.sin(t + i)), rx, ry * hu * 1.9 + 1, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); });
    pts.forEach(([px, py, r]) => { ctx.beginPath(); ctx.arc(px + ox, py + oy, r, 0, 7); ctx.fill(); });
    const hp = pts[pts.length - 1]; ctx.beginPath(); ctx.ellipse(hp[0] + ox - 30, hp[1] + oy - 6, 46, 24, -0.25, 0, 7); ctx.fill(); [-1, 1].forEach((s) => { ctx.beginPath(); ctx.ellipse(hp[0] + ox - 22 + s * 14, hp[1] + oy - 30, 5, 13, 0, 0, 7); ctx.fill(); }); };
  if (rim) body(-5, -4, 'rgba(160,190,255,.55)'); body(0, 0, '#050a10');
  const hp = pts[pts.length - 1]; ctx.fillStyle = `rgba(255,190,90,${0.35 * u})`; ctx.beginPath(); ctx.arc(hp[0] - 44, hp[1] - 8, 4, 0, 7); ctx.fill();
  ctx.restore();
}
const waterline = (y, cx = 0) => { ctx.save(); const g = ctx.createLinearGradient(0, y, 0, y + 90); g.addColorStop(0, 'rgba(14,36,56,.92)'); g.addColorStop(1, 'rgba(14,36,56,0)'); ctx.fillStyle = g; ctx.fillRect(0, y, W, 90); ctx.restore(); };

// ---------- scene props ----------
function boat(x, y, t) { ctx.save(); ctx.translate(x, y + Math.sin(t * 1.2) * 4); ctx.rotate(Math.sin(t * 0.9) * 0.03); ctx.fillStyle = '#04080e'; ctx.beginPath(); ctx.moveTo(-120, 0); ctx.quadraticCurveTo(0, 46, 120, 0); ctx.lineTo(100, -12); ctx.lineTo(-100, -12); ctx.closePath(); ctx.fill(); ctx.fillRect(-80, -86, 5, 76); const f = 1 + 0.08 * Math.sin(t * 13);
  const g = ctx.createRadialGradient(-78, -92, 2, -78, -92, 120 * f); g.addColorStop(0, 'rgba(255,230,160,.95)'); g.addColorStop(0.25, 'rgba(255,170,70,.5)'); g.addColorStop(1, 'rgba(255,120,30,0)'); ctx.fillStyle = g; ctx.fillRect(-220, -220, 300, 300); ctx.fillStyle = '#ffe3a0'; ctx.fillRect(-84, -100, 12, 14);
  const rg = ctx.createLinearGradient(0, 20, 0, 260); rg.addColorStop(0, 'rgba(255,170,70,.35)'); rg.addColorStop(1, 'rgba(255,170,70,0)'); ctx.fillStyle = rg; for (let i = 0; i < 12; i++) ctx.fillRect(-100 + Math.sin(t * 2 + i) * 14 - 14 * i * 0.3, 24 + i * 20, 44 - i * 2, 4); ctx.restore(); }
function monk(x, y, t) { ctx.save(); ctx.translate(x, y); ctx.fillStyle = '#050a10'; ctx.beginPath(); ctx.moveTo(-46, 0); ctx.lineTo(-24, -170); ctx.quadraticCurveTo(0, -200, 24, -170); ctx.lineTo(46, 0); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.arc(0, -198, 24, 0, 7); ctx.fill(); ctx.fillRect(66, -250, 7, 262);
  ctx.save(); ctx.translate(-34, -150); ctx.rotate(-1.0 + Math.sin(t * 1.4) * 0.05); ctx.fillRect(-4, -92, 11, 96); ctx.restore();
  const g = ctx.createRadialGradient(-20, -270, 4, -20, -270, 120); g.addColorStop(0, 'rgba(255,230,160,.8)'); g.addColorStop(1, 'rgba(255,200,100,0)'); ctx.fillStyle = g; ctx.fillRect(-150, -390, 260, 260); ctx.restore(); }

// ---------- timeline ----------
let ST = [], EN = [], HX = 0, CTA = {}, PH = [];
const sceneOf = (t) => { let k = 0; for (let i = 0; i < ST.length; i++) if (t >= ST[i] - 0.3) k = i; return k; };
function paperCard(cx, cy, w, h, rot, draw) { ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot); ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 20; draw(w, h); ctx.restore(); }
function newspaper(t) {
  const a = smooth(ST[2] - 0.2, ST[2] + 0.7, t), y = mix(1500, 960, a), rot = mix(-0.35, -0.045, a) + Math.sin(t) * 0.004;
  paperCard(W / 2, y, 800, 960, rot, (w, h) => { ctx.fillStyle = '#d9cfaa'; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.shadowColor = 'transparent'; ctx.fillStyle = 'rgba(120,90,40,.12)'; for (let i = 0; i < 40; i++) ctx.fillRect(-w / 2 + (i * 73) % w, -h / 2 + (i * 131) % h, 90, 40);
    ctx.fillStyle = '#1b160d'; ctx.font = "900 72px 'DejaVu Serif', Georgia, serif"; ctx.textAlign = 'center'; ctx.fillText('THE LOCAL NEWS', 0, -h / 2 + 100); ctx.fillRect(-w / 2 + 40, -h / 2 + 124, w - 80, 6);
    ctx.font = "900 84px 'DejaVu Serif', Georgia, serif"; ['STRANGE', 'CREATURE', 'SEEN IN', 'LOCH NESS'].forEach((l, i) => ctx.fillText(l, 0, -h / 2 + 250 + i * 96));
    ctx.fillStyle = 'rgba(27,22,13,.55)'; for (let i = 0; i < 9; i++) ctx.fillRect(-w / 2 + 60, 190 + i * 30, w - 120 - (i % 3) * 120, 10);
    ctx.fillStyle = '#2b2a28'; ctx.fillRect(-w / 2 + 60, 70, 300, 200); ctx.fillStyle = '#555'; ctx.fillRect(-w / 2 + 60, 190, 300, 80); ctx.fillStyle = '#0a0a0a'; ctx.beginPath(); ctx.arc(-w / 2 + 210, 170, 22, 0, 7); ctx.fill(); ctx.fillRect(-w / 2 + 200, 170, 14, 60); });
}
function surgeonPhoto(t, off = 0, tilt = 0) {
  const a = smooth(ST[3] - 0.2, ST[3] + 0.8, t), y = mix(1500, 930, a) + off, rot = mix(0.3, -0.035, a) + tilt;
  paperCard(W / 2, y, 800, 640, rot, (w, h) => { ctx.fillStyle = '#e9e2cc'; ctx.fillRect(-w / 2 - 26, -h / 2 - 26, w + 52, h + 120); ctx.shadowColor = 'transparent';
    ctx.save(); ctx.beginPath(); ctx.rect(-w / 2, -h / 2, w, h); ctx.clip(); const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2); g.addColorStop(0, '#b9a97f'); g.addColorStop(0.5, '#8d7d57'); g.addColorStop(1, '#4a4128'); ctx.fillStyle = g; ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.fillStyle = 'rgba(60,48,26,.5)'; ctx.fillRect(-w / 2, -h / 2 + 300, w, h); for (let i = 0; i < 30; i++) { ctx.fillStyle = `rgba(255,248,220,${0.05 + 0.05 * Math.sin(t * 2 + i)})`; ctx.fillRect(-w / 2 + (i * 97) % w, -h / 2 + 305 + (i * 41) % 320, 120, 3); }
    ctx.translate(-30, -h / 2 + 312); ctx.scale(0.8, 0.8); const rise = smooth(ST[3] + 0.4, ST[3] + 2.6, t) * (1 - smooth(HX - 0.1, HX + 0.5, t)); if (rise > 0.01) { ctx.fillStyle = '#17120a'; const px = [[0, 0], [20, -60], [40, -130], [30, -200], [-10, -250], [-60, -270]]; ctx.beginPath(); px.forEach(([x, yy], i) => { ctx.lineTo(x, yy * rise); }); for (let i = px.length - 1; i >= 0; i--) ctx.lineTo(px[i][0] - 34 + i * 4, px[i][1] * rise); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.ellipse(-80, -272 * rise, 42, 20, -0.2, 0, 7); ctx.fill(); ripple(0, 8, t, 2, 0.8, 0.35); }
    ctx.restore(); ctx.fillStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < 600; i++) ctx.fillRect(-w / 2 + ((i * 7919) % w), -h / 2 + ((i * 104729 + Math.floor(t * 20) * 13) % h), 2, 2);
    ctx.fillStyle = '#2a2418'; ctx.font = "italic 900 50px 'DejaVu Serif', Georgia, serif"; ctx.textAlign = 'center'; ctx.fillText('April 1934', 0, h / 2 + 62); });
}
function toySub(t) {
  const a = smooth(HX - 0.1, HX + 0.5, t) * (1 - smooth(ST[5] + 0.7, ST[5] + 1.3, t)); if (a <= 0.01) return;
  ctx.save(); ctx.globalAlpha = a; const bob = Math.sin(t * 1.5) * 6;
  const wy = 1030; ctx.fillStyle = 'rgba(8,28,44,.88)'; ctx.fillRect(0, wy, W, 400); ctx.fillStyle = 'rgba(120,170,220,.5)'; ctx.fillRect(0, wy, W, 4);
  for (let i = 0; i < 12; i++) { ctx.strokeStyle = 'rgba(160,200,240,.25)'; ctx.beginPath(); ctx.moveTo(i * 100 + Math.sin(t + i) * 20, wy + 40 + (i % 4) * 60); ctx.lineTo(i * 100 + 80 + Math.sin(t + i) * 20, wy + 40 + (i % 4) * 60); ctx.stroke(); }
  ctx.translate(560, wy + 36 + bob); ctx.fillStyle = '#6c757d'; ctx.beginPath(); ctx.roundRect(-190, -40, 380, 80, 40); ctx.fill(); ctx.fillStyle = '#4a525a'; ctx.fillRect(-190, 4, 380, 10); ctx.fillStyle = '#7b858d'; ctx.fillRect(10, -78, 90, 44);
  ctx.strokeStyle = '#6b4f2f'; ctx.lineWidth = 22; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(60, -70); ctx.bezierCurveTo(60, -190, 130, -220, 60, -310); ctx.stroke(); ctx.fillStyle = '#6b4f2f'; ctx.beginPath(); ctx.ellipse(34, -318, 44, 22, -0.3, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = "900 46px 'DejaVu Sans', Arial, sans-serif"; ctx.textAlign = 'left'; ctx.fillText('TOY SUBMARINE', -170, 150); ctx.fillStyle = '#d8b878'; ctx.fillText('+ SCULPTED HEAD', -170, 205); ctx.restore();
}
function crossSection(t) {
  const a = smooth(ST[5] + 0.4, ST[5] + 1.0, t) * (1 - smooth(ST[7] - 0.3, ST[7] + 0.4, t)); if (a <= 0.01) return;
  ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#040b14'; ctx.fillRect(0, 0, W, H);
  const top = 560, bot = 1440, dep = clamp((t - ST[6] + 0.2) / (EN[6] - ST[6] + 0.8)), my = mix(top, bot, smooth(0, 1, dep));
  ctx.beginPath(); ctx.moveTo(0, top - 80); ctx.lineTo(150, top - 20); ctx.lineTo(220, top); ctx.lineTo(300, bot - 140); ctx.lineTo(420, bot); ctx.lineTo(680, bot); ctx.lineTo(780, bot - 160); ctx.lineTo(860, top); ctx.lineTo(1000, top - 40); ctx.lineTo(W, top - 90); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fillStyle = '#10151c'; ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.moveTo(220, top); ctx.lineTo(300, bot - 140); ctx.lineTo(420, bot); ctx.lineTo(680, bot); ctx.lineTo(780, bot - 160); ctx.lineTo(860, top); ctx.closePath(); ctx.clip(); const g = ctx.createLinearGradient(0, top, 0, bot); g.addColorStop(0, '#1f6f86'); g.addColorStop(0.5, '#0d3d52'); g.addColorStop(1, '#03141c'); ctx.fillStyle = g; ctx.fillRect(0, top, W, bot - top);
  for (let i = 0; i < 40; i++) { ctx.fillStyle = 'rgba(210,245,240,.35)'; ctx.beginPath(); ctx.arc(260 + ((i * 97 + t * 14 * (0.3 + (i % 5) * 0.2)) % 560), top + 30 + ((i * 193 - t * 18) % (bot - top - 30) + (bot - top - 30)) % (bot - top - 30), 2 + (i % 3), 0, 7); ctx.fill(); }
  const sh = smooth(0.7, 1, dep); if (sh > 0) { ctx.globalAlpha = a * sh * 0.55; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(540 + Math.sin(t * 0.7) * 30, bot - 120, 190, 36, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(380 + Math.sin(t * 0.7) * 30, bot - 160, 34, 0, 7); ctx.fill(); ctx.globalAlpha = a; }
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 4; ctx.fillStyle = '#fff'; ctx.font = "900 44px 'DejaVu Sans', Arial, sans-serif"; ctx.textAlign = 'left';
  [0, 250, 500, 755].forEach((f) => { const yy = mix(top, bot, f / 755); ctx.beginPath(); ctx.moveTo(80, yy); ctx.lineTo(180, yy); ctx.stroke(); ctx.fillText(`${f}`, 24, yy - 12); });
  ctx.fillStyle = '#ffd84a'; ctx.beginPath(); ctx.moveTo(190, my); ctx.lineTo(250, my - 26); ctx.lineTo(250, my + 26); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(255,216,74,.5)'; ctx.setLineDash([16, 14]); ctx.beginPath(); ctx.moveTo(250, my); ctx.lineTo(860, my); ctx.stroke(); ctx.setLineDash([]); ctx.restore();
  return dep;
}
function helix2d(cx, cy, t, s, a) {
  ctx.save(); ctx.globalAlpha = a; for (let i = 0; i < 40; i++) { const y = cy + (i - 20) * 30 * s, ang = i * 0.5 + t * 1.6, x1 = cx + Math.cos(ang) * 150 * s, x2 = cx - Math.cos(ang) * 150 * s, z = Math.sin(ang);
    ctx.strokeStyle = `rgba(255,255,255,${0.25 + 0.2 * Math.abs(z)})`; ctx.lineWidth = 5 * s; ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x2, y); ctx.stroke();
    ctx.fillStyle = '#40f0ff'; ctx.beginPath(); ctx.arc(x1, y, (15 + 5 * z) * s, 0, 7); ctx.fill(); ctx.fillStyle = '#ff4fd8'; ctx.beginPath(); ctx.arc(x2, y, (15 - 5 * z) * s, 0, 7); ctx.fill(); } ctx.restore();
}
function eel(x, y, len, t, sc, a, dir = 1) { ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = CYAN; ctx.shadowColor = CYAN; ctx.shadowBlur = 24; ctx.lineCap = 'round'; for (let i = 0; i < len; i++) { const s = i / len, px = x - dir * i * 18 * sc, py = y + Math.sin(i * 0.5 - t * 4) * 18 * sc; ctx.lineWidth = (26 - 18 * s) * sc; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - dir * 18 * sc, y + Math.sin((i + 1) * 0.5 - t * 4) * 18 * sc); ctx.stroke(); } ctx.restore(); }
function results(t) {
  const rows = [['REPTILE', false], ['SHARK', false], ['CATFISH', false], ['STURGEON', false], ['EEL', true]], a0 = ST[8] + 0.2;
  rows.forEach(([n, yes], i) => { const u = smooth(a0 + i * 0.55, a0 + i * 0.55 + 0.35, t), al = u * (1 - smooth(EN[8] + 0.3, EN[8] + 0.7, t)); if (al <= 0) return; const y = 760 + i * 130;
    ctx.save(); ctx.globalAlpha = al; ctx.translate(mix(-200, 0, u), 0); ctx.fillStyle = yes ? 'rgba(20,110,100,.85)' : 'rgba(30,38,52,.85)'; ctx.beginPath(); ctx.roundRect(120, y - 52, 840, 104, 24); ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = yes ? CYAN : 'rgba(255,255,255,.2)'; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = "900 58px 'DejaVu Sans', Arial, sans-serif"; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(n, 170, y + 4); ctx.font = "900 70px 'DejaVu Sans', Arial, sans-serif"; ctx.textAlign = 'right'; ctx.fillStyle = yes ? '#7dffa8' : RED; ctx.fillText(yes ? 'DNA FOUND' : 'NO MATCH', 920, y + 4); ctx.restore(); });
}

// ---------- text / captions ----------
const FONT = "900 124px 'DejaVu Sans', Arial, sans-serif";
function buildPhrases(timings) {
  const WEAK = new Set(['a', 'an', 'the', 'of', 'to', 'and', 'or', 'in', 'on', 'at', 'for', 'with', 'that', 'it', 'he', 'was', 'were', 'is', 'by', 'as']); const out = [];
  timings.forEach((s) => { let chunks = [], cur = [];
    s.text.split(/\s+/).forEach((w) => { cur.push(w); const weak = WEAK.has(w.toLowerCase().replace(/[,.:;!?]/g, '')); if ((cur.length >= 3 && !weak) || cur.length >= 5 || /[,:;.!?]$/.test(w)) { chunks.push(cur); cur = []; } });
    if (cur.length) chunks.push(cur); if (chunks.length > 1 && chunks[chunks.length - 1].length === 1 && chunks[chunks.length - 2].length < 5) { const o = chunks.pop(); chunks[chunks.length - 1] = chunks[chunks.length - 1].concat(o); }
    const tot = chunks.reduce((a, c) => a + c.join(' ').length, 0); let a = s.start + LEAD;
    chunks.forEach((c) => { const d = (s.end - s.start) * c.join(' ').length / tot, wl = c.reduce((q, w) => q + w.length, 0); let wt = a; const words = c.map((w) => { const wd = d * w.length / wl, r = { w, a: wt, b: wt + wd }; wt += wd; return r; }); out.push({ a, b: a + d, words }); a += d; }); });
  return out;
}
function drawCaption(t) {
  const ph = PH.find((p) => t >= p.a && t < p.b + 0.04); if (!ph) return;
  ctx.font = FONT; { const wd = Math.max(...ph.words.map((w) => ctx.measureText(w.w).width)); if (wd > 940) ctx.font = `900 ${Math.floor(124 * 940 / wd)}px 'DejaVu Sans', Arial, sans-serif`; }
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; const sp = ctx.measureText(' ').width, lines = []; let cur = [], wsum = 0;
  ph.words.forEach((w) => { w.mw = ctx.measureText(w.w).width; if (cur.length && wsum + sp + w.mw > 980) { lines.push({ ws: cur, w: wsum }); cur = []; wsum = 0; } wsum += (cur.length ? sp : 0) + w.mw; cur.push(w); }); lines.push({ ws: cur, w: wsum });
  const lh = 142, y0 = 1560 - (lines.length - 1) * lh / 2;
  lines.forEach((ln, li) => { let x = (W - ln.w) / 2; const y = y0 + li * lh; ln.ws.forEach((w) => { const act = t >= w.a && t < w.b, pop = act ? 1 + 0.16 * Math.sin(clamp((t - w.a) / 0.14) * Math.PI) : 1; ctx.save(); ctx.translate(x + w.mw / 2, y); ctx.scale(pop, pop); ctx.lineWidth = 22; ctx.strokeStyle = '#000'; ctx.strokeText(w.w, -w.mw / 2, 0); ctx.fillStyle = act ? HILITE : '#fff'; ctx.fillText(w.w, -w.mw / 2, 0); ctx.restore(); x += w.mw + sp; }); });
}
function tag(text, y, a, size = 78, color = '#fff', x = W / 2) {
  if (a <= 0) return; ctx.save(); ctx.globalAlpha = a; ctx.font = `900 ${size}px 'DejaVu Serif', Georgia, serif`; { const mw = ctx.measureText(text).width; if (mw > 960) { size = Math.floor(size * 960 / mw); ctx.font = `900 ${size}px 'DejaVu Serif', Georgia, serif`; } }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = 16; ctx.strokeStyle = '#000'; const yy = y + (1 - a) * 24; ctx.strokeText(text, x, yy); ctx.fillStyle = color; ctx.fillText(text, x, yy); ctx.restore();
}
function bellPath(c) { c.beginPath(); c.moveTo(-60, 52); c.bezierCurveTo(-60, -8, -54, -62, 0, -62); c.bezierCurveTo(54, -62, 60, -8, 60, 52); c.lineTo(82, 74); c.lineTo(-82, 74); c.closePath(); }
function thumbPath(c) { c.beginPath(); c.moveTo(-32, 0); c.lineTo(-10, -45); c.bezierCurveTo(-4, -64, 24, -60, 18, -36); c.lineTo(10, -8); c.lineTo(56, -8); c.bezierCurveTo(74, -8, 78, 6, 71, 22); c.lineTo(61, 62); c.bezierCurveTo(57, 75, 49, 77, 40, 77); c.lineTo(-32, 77); c.closePath(); }
function endCard(t) {
  const a0 = ST[11] - 0.2; if (t < a0) return; const al = smooth(a0, a0 + 0.5, t); ctx.save(); ctx.globalAlpha = al * 0.3; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); ctx.restore();
  const pop = (at) => { const u = t - at; return u < 0 ? 1 : u < 0.25 ? 1 + 0.35 * Math.sin(u / 0.25 * Math.PI) : 1; }, sp = pop(CTA.subscribe), on = t > CTA.subscribe + 0.5;
  ctx.save(); ctx.globalAlpha = al; ctx.translate(W / 2, 540); ctx.scale(sp, sp); ctx.fillStyle = on ? '#3b3b40' : '#ff1f3d'; ctx.beginPath(); ctx.roundRect(-290, -75, 580, 150, 75); ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.stroke(); ctx.fillStyle = '#fff'; ctx.font = "900 68px 'DejaVu Sans', Arial, sans-serif"; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(on ? 'SUBSCRIBED' : 'SUBSCRIBE', 0, 4); ctx.restore();
  const lp = pop(CTA.like), liked = t > CTA.like; ctx.save(); ctx.globalAlpha = al; ctx.translate(300, 800); ctx.scale(2 * lp, 2 * lp); ctx.rotate(liked ? -0.12 : 0); thumbPath(ctx); ctx.fillStyle = liked ? '#4aa3ff' : '#fff'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = '#000'; ctx.stroke(); ctx.fillStyle = liked ? '#2a6fc0' : '#ccc'; ctx.fillRect(-70, -8, 30, 85); ctx.restore(); tag('LIKE', 960, al, 64, liked ? '#4aa3ff' : '#fff', 300);
  const bu = t - CTA.bell, swing = bu < 0 ? 0 : Math.sin(bu * 14) * 0.5 * Math.exp(-bu * 1.4), bp = bu < 0 ? 1 : 1 + 0.2 * Math.exp(-bu * 4); ctx.save(); ctx.globalAlpha = al; ctx.translate(780, 760); ctx.scale(2 * bp, 2 * bp); ctx.rotate(swing); bellPath(ctx); ctx.fillStyle = '#ffd84a'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = '#000'; ctx.stroke(); ctx.beginPath(); ctx.arc(0, 88, 15, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore(); tag('BELL', 960, al, 64, '#ffd84a', 780);
  if (bu > 0 && bu < 1.6) { ctx.save(); ctx.strokeStyle = `rgba(255,216,74,${0.6 * (1 - bu / 1.6)})`; ctx.lineWidth = 8; [0, 0.25].forEach((o) => { const r = 140 + (bu + o) * 180; ctx.beginPath(); ctx.arc(780, 760, r, -2.2, -0.9); ctx.stroke(); }); ctx.restore(); }
  tag('@torunoniworld', 1050, al * smooth(ST[12], ST[12] + 0.8, t), 64, GOLD);
}
function overlays(t, dep) {
  tag('THE REAL MONSTER', 120, 1, 46, GOLD); tag(`EP. ${EPISODE.n}  ·  ${EPISODE.title}`, 192, 1, 64);
  tag('LOCH NESS · SCOTLAND', 330, win(t, 0.8, EN[0] + 0.3), 60, GOLD);
  let y = win(t, ST[1] + 0.4, EN[1] - 0.2); tag('565 A.D.', 330, y, 150, HILITE); tag('ST. COLUMBA · RIVER NESS', 450, y, 60);
  y = win(t, ST[2] + 0.5, EN[2]); tag('1933', 330, y, 150, HILITE); tag('THE LEGEND BEGINS', 440, y, 62);
  y = win(t, ST[3] + 0.5, EN[3] + 0.8); tag('1934', 330, y, 150, HILITE); tag('THE SURGEON’S PHOTO', 440, y, 62);
  const a = t - HX; if (a >= 0 && t < ST[5] + 0.2) { const sc = a < 0.2 ? mix(2.4, 1, a / 0.2) : 1, al = win(t, HX, ST[5] + 0.2, 0.15); ctx.save(); ctx.globalAlpha = al; ctx.translate(W / 2, 520); ctx.rotate(-0.14); ctx.scale(sc, sc); ctx.lineWidth = 14; ctx.strokeStyle = RED; ctx.strokeRect(-250, -90, 500, 180); ctx.fillStyle = RED; ctx.font = "900 150px 'DejaVu Sans', Arial, sans-serif"; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('HOAX', 0, 4); ctx.restore(); tag('CONFESSION · 1994', 660, al, 56, '#ffb3ad'); }
  y = win(t, ST[5], EN[5] + 0.2); tag('THE LOCH IS REAL', 340, y, 84, '#fff');
  y = win(t, ST[6] - 0.1, ST[7] + 0.2, 0.3); if (dep !== undefined) { tag('DEPTH', 300, y, 56, GOLD); tag(`${Math.round(clamp(dep) * 755)} FT`, 395, y, 150, CYAN); }
  y = win(t, ST[7] + 0.2, EN[7] + 0.2); tag('2018', 330, y, 150, HILITE); tag('200+ WATER SAMPLES', 450, y, 60);
  y = win(t, ST[8], EN[8] + 0.3); tag('eDNA RESULT', 330, y, 60, GOLD);
  y = win(t, ST[9], EN[9] + 0.2); { const p = 1 + 0.06 * Math.sin(t * 6); ctx.save(); ctx.globalAlpha = y; ctx.translate(W / 2, 440); ctx.scale(p, p); ctx.font = "900 420px 'DejaVu Serif', Georgia, serif"; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 26; ctx.strokeStyle = '#000'; ctx.strokeText('?', 0, 0); ctx.fillStyle = CYAN; ctx.fillText('?', 0, 0); ctx.restore(); } tag('UNPROVEN', 700, y, 64, GOLD);
  y = win(t, ST[10], EN[10] + 0.6, 0.25); tag('WHAT IS DOWN THERE?', 400, y, 90, '#fff', W / 2 + (Math.random() < 0.12 ? (Math.random() - 0.5) * 24 : 0));
  endCard(t);
}
const grainC = mk(256, 256); { const g = grainC.getContext('2d'), im = g.createImageData(256, 256); for (let i = 0; i < 65536; i++) { const v = 128 + (Math.random() - 0.5) * 150; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; } g.putImageData(im, 0, 0); }
const grainPat = ctx.createPattern(grainC, 'repeat');
function finish(t, end) {
  ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = 0.1; const k = Math.floor(t * 30); ctx.translate((k * 53) % 256, (k * 97) % 256); ctx.fillStyle = grainPat; ctx.fillRect(-256, -256, W + 512, H + 512); ctx.restore();
  const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.72); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,8,.78)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const f = Math.max(1 - smooth(0, 0.8, t), smooth(end - 0.8, end, t)); if (f > 0) { ctx.fillStyle = `rgba(0,0,0,${f})`; ctx.fillRect(0, 0, W, H); }
}

// ---------- frame ----------
function drawFrame(t, end) {
  const sc = sceneOf(t); let dep;
  const cx = Math.sin(t * 0.12) * 60 + (sc >= 1 && sc <= 1 ? -260 * smooth(ST[1], EN[1], t) : 0);
  const night = sc >= 7 && sc <= 9;
  drawWorld(t, cx, night ? 0.25 : sc === 2 || sc === 3 || sc === 4 ? 0.55 : 1);
  if (sc === 0) { boat(330 - cx * 0.7, 1190, t); ripple(780 - cx * 0.5, 1300, t, 3, 1.4, 0.3, 3); }
  if (sc === 1) { ctx.drawImage(castleC, 70 - cx * 0.5, HZ - 395, 520, 420); monk(830, 1230, t); const hu = win(t, ST[1] + 2, EN[1] - 1, 1.5); ripple(520, 1190, t, 3, 1.1, 0.5, 2); nessie(520, 1200, hu * 0.22, t, -1, 0.7, true); waterline(1195); }
  if (sc === 2) newspaper(t);
  if (sc === 3 || sc === 4) surgeonPhoto(t, 1500 * smooth(HX - 0.1, HX + 0.5, t), 0.5 * smooth(HX - 0.1, HX + 0.5, t));
  toySub(t); dep = crossSection(t);
  if (sc === 7) { const a = smooth(ST[7] + 0.1, ST[7] + 0.9, t); ctx.fillStyle = `rgba(4,20,30,${0.9 * a})`; ctx.fillRect(0, 0, W, H); helix2d(W / 2, 960, t, 1.35 * a, a); for (let i = 0; i < 22; i++) { ctx.fillStyle = `rgba(190,245,240,${0.4 * a})`; ctx.beginPath(); ctx.arc((i * 137 + t * 10) % W, 600 + ((i * 211 - t * 40) % 900 + 900) % 900, 3 + i % 4, 0, 7); ctx.fill(); } }
  if (sc === 8) { ctx.fillStyle = 'rgba(4,20,30,.92)'; ctx.fillRect(0, 0, W, H); helix2d(W / 2 + 330, 520, t, 0.55, 0.45); for (let i = 0; i < 4; i++) eel(mix(-200, 1300, ((t * 0.12 + i * 0.27) % 1)), 560 + i * 90, 14, t + i, 0.7, 0.4, 1); results(t); }
  if (sc === 9) { ctx.fillStyle = 'rgba(2,12,20,.95)'; ctx.fillRect(0, 0, W, H); const x = mix(-500, 1700, smooth(ST[9] - 0.1, EN[9] + 0.3, t)); eel(x, 1050, 28, t, 1.6, 0.9, 1); for (let i = 0; i < 30; i++) { ctx.fillStyle = 'rgba(190,245,240,.3)'; ctx.beginPath(); ctx.arc((i * 151) % W, (i * 233 + t * 30) % H, 3, 0, 7); ctx.fill(); } }
  if (sc === 10) { const e = win(t, ST[10] - 0.1, EN[11] + 3, 0.5), blink = 1 - 0.95 * Math.pow(Math.max(0, Math.sin(t * 1.3)), 60); ctx.fillStyle = 'rgba(0,0,8,.55)'; ctx.fillRect(0, 0, W, H); [-1, 1].forEach((s) => { const x = 540 + s * 110, y = 1190; const g = ctx.createRadialGradient(x, y, 2, x, y, 120 * e); g.addColorStop(0, 'rgba(255,220,140,.95)'); g.addColorStop(0.3, 'rgba(255,140,50,.5)'); g.addColorStop(1, 'rgba(255,100,20,0)'); ctx.fillStyle = g; ctx.fillRect(x - 130, y - 130, 260, 260); ctx.fillStyle = '#ffd890'; ctx.beginPath(); ctx.ellipse(x, y, 22 * e, Math.max(1, 20 * e * blink), 0, 0, 7); ctx.fill(); }); ripple(540, 1215, t, 3, 1.5, 0.4 * e, 2.6); }
  if (sc >= 11) { const u = smooth(ST[11] - 0.4, ST[11] + 1.2, t); nessie(700, 1310, u * 0.95, t, -1, 0.85, true); waterline(1300); ripple(700, 1335, t, 3, 1.4, 0.5 * u, 2.4); }
  overlays(t, dep); drawCaption(t); finish(t, end);
  return cv.toDataURL('image/jpeg', 0.93);
}
window.init = (timings, cta) => { ST = timings.map((s) => s.start + LEAD); EN = timings.map((s) => s.end + LEAD); HX = ST[4] + (EN[4] - ST[4]) * 0.62; CTA = cta; PH = buildPhrases(timings); window.TOTAL = EN[EN.length - 1] + 1.2; return window.TOTAL; };
window.renderFrame = (t) => drawFrame(t, window.TOTAL);
window.ready = true;
