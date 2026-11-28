// Loch Ness Short, photographic version: real freely licensed photos with slow camera moves,
// drifting fog, dust and grain, a "Highland noir" grade (moss, slate, mist, amber), and boxed subtitles.
const W = 1080, H = 1920, LEAD = 0.4;
const EPISODE = { n: 4, title: 'LOCH NESS' };
const P = { ink: '#0e1513', slate: '#2d3b36', mist: '#d7dfdb', sage: '#9fb8a8', amber: '#e8a33d', red: '#c8412b', paper: '#e2d9c1' };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
const mix = (a, b, u) => a + (b - a) * u;
const win = (t, a, b, f = 0.35) => smooth(a, a + f, t) * (1 - smooth(b - f, b, t));
function rng(seed) { let a = seed; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const R = rng(41);
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const cv = mk(W, H); document.body.appendChild(cv); const ctx = cv.getContext('2d');

// ---------- images ----------
const KEYS = ['p_hook', 'p_castle', 'p_vita', 'p_1933', 'p_mist', 'p_view', 'p_water', 'p_eel1', 'p_eel2', 'p_dark', 'p_end'];
const IMG = {};
const loadAll = Promise.all(KEYS.map((k) => fetch(`/img2/${k}.jpg`).then((r) => (r.ok ? r.blob() : null)).then((b) => (b ? createImageBitmap(b) : null)).then((im) => { IMG[k] = im; }).catch(() => { IMG[k] = null; })));
const img = (k, ...fb) => IMG[k] || fb.map((f) => IMG[f]).find(Boolean) || IMG.p_castle || IMG.p_hook;

// ---------- textures ----------
const fogC = (() => { const c = mk(2400, 900), g = c.getContext('2d'); for (let i = 0; i < 70; i++) { const x = R() * 2400, y = 300 + R() * 400, r = 120 + R() * 260; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(215,225,220,.22)'); gr.addColorStop(1, 'rgba(215,225,220,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); } return c; })();
const grainC = mk(256, 256); { const g = grainC.getContext('2d'), im = g.createImageData(256, 256); for (let i = 0; i < 65536; i++) { const v = 128 + (Math.random() - 0.5) * 160; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; } g.putImageData(im, 0, 0); }
const grainPat = ctx.createPattern(grainC, 'repeat');
const paperC = (() => { const c = mk(800, 1000), g = c.getContext('2d'); g.fillStyle = P.paper; g.fillRect(0, 0, 800, 1000); for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${90 + R() * 40},${70 + R() * 30},${30 + R() * 20},${R() * 0.08})`; g.fillRect(R() * 800, R() * 1000, 2 + R() * 6, 2 + R() * 6); } const v = g.createRadialGradient(400, 500, 200, 400, 500, 640); v.addColorStop(0, 'rgba(120,90,40,0)'); v.addColorStop(1, 'rgba(110,80,35,.35)'); g.fillStyle = v; g.fillRect(0, 0, 800, 1000); g.fillStyle = 'rgba(90,70,40,.18)'; g.fillRect(0, 498, 800, 3); return c; })();
const dust = Array.from({ length: 70 }, () => ({ x: R() * W, y: R() * H, s: 0.3 + R(), p: R() * 6.28 }));

// ---------- camera on photos ----------
function cover(im, zoom, px, py, filter, alpha = 1) {
  if (!im) return; const s = Math.max(W / im.width, H / im.height) * zoom, dw = im.width * s, dh = im.height * s;
  const x = (W - dw) / 2 + px * (dw - W) / 2, y = (H - dh) / 2 + py * (dh - H) / 2;
  ctx.save(); ctx.globalAlpha = alpha; ctx.filter = filter; ctx.drawImage(im, x, y, dw, dh); ctx.restore();
}
let SHOTS = [];
function buildShots() {
  // [image, start, zoom from, zoom to, pan x from, pan x to, pan y from, pan y to, filter]
  const F = 'saturate(0.55) contrast(1.15) brightness(0.78)', D = 'saturate(0.45) contrast(1.2) brightness(0.5) blur(2px)';
  SHOTS = [
    ['p_hook', 0, 1.18, 1.04, 0.6, -0.2, 0, 0, F],
    ['p_castle', ST[1] - 0.2, 1.05, 1.3, -0.1, 0.25, 0.1, 0, F],
    ['p_1933', ST[2] - 0.2, 1.1, 1.0, 0.2, -0.2, 0, 0, D],
    ['p_mist', ST[3] - 0.2, 1.05, 1.15, 0, 0.1, 0, 0, D],
    ['p_view', ST[5] - 0.1, 1.0, 1.12, 0, 0, -0.5, 0.4, F],
    ['p_view', ST[6] - 0.1, 1.12, 1.25, 0, 0, 0.4, 0.8, D],
    ['p_water', ST[7] - 0.1, 1.2, 1.05, -0.3, 0.3, 0.2, 0, F],
    ['p_eel2', ST[8] - 0.1, 1.1, 1.2, 0, 0, 0, 0, D],
    ['p_eel1', ST[9] - 0.1, 1.05, 1.35, 0.2, 0.0, 0, 0, 'saturate(0.5) contrast(1.25) brightness(0.55)'],
    ['p_dark', ST[10] - 0.1, 1.05, 1.2, 0, 0, 0.2, 0.4, 'saturate(0.4) contrast(1.25) brightness(0.55)'],
    ['p_end', ST[11] - 0.3, 1.2, 1.0, 0.3, -0.1, 0, 0, F],
  ].map(([k, s, z0, z1, x0, x1, y0, y1, f], i, a) => ({ k, s, z0, z1, x0, x1, y0, y1, f }));
  SHOTS.forEach((s, i) => { s.e = i + 1 < SHOTS.length ? SHOTS[i + 1].s : TOTAL; });
}
function drawShot(s, t, alpha) { const u = clamp((t - s.s) / Math.max(s.e - s.s + 0.6, 0.1)), e = u * u * (3 - 2 * u); cover(img(s.k, s.k === 'p_end' ? 'p_castle' : 'p_hook'), mix(s.z0, s.z1, e), mix(s.x0, s.x1, e), mix(s.y0, s.y1, e), s.f, alpha); }
function photos(t) {
  ctx.fillStyle = P.ink; ctx.fillRect(0, 0, W, H);
  let i = 0; for (let k = 0; k < SHOTS.length; k++) if (t >= SHOTS[k].s) i = k;
  const cur = SHOTS[i], fa = smooth(cur.s, cur.s + 0.7, t);
  if (i > 0 && fa < 1) drawShot(SHOTS[i - 1], t, 1);
  drawShot(cur, t, i === 0 ? 1 : fa);
}
function grade(t) {
  ctx.save(); ctx.globalCompositeOperation = 'soft-light'; const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(60,95,85,.85)'); g.addColorStop(0.6, 'rgba(45,59,54,.6)'); g.addColorStop(1, 'rgba(140,95,40,.45)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
  ctx.save(); ctx.globalCompositeOperation = 'screen'; [[0.6, 0.35, 760], [1.0, 0.22, 980], [1.6, 0.16, 640]].forEach(([sp, a, y]) => { ctx.globalAlpha = a; const x = -((t * 18 * sp) % 1200); ctx.drawImage(fogC, x, y, 2400, 900); ctx.drawImage(fogC, x + 2400, y, 2400, 900); }); ctx.restore();
  ctx.save(); dust.forEach((d) => { ctx.globalAlpha = 0.25 + 0.25 * Math.sin(t * 1.3 + d.p); ctx.fillStyle = '#e9efe9'; ctx.beginPath(); ctx.arc((d.x + t * 6 * d.s) % W, (d.y - t * 10 * d.s + H) % H, 1.2 + d.s, 0, 7); ctx.fill(); }); ctx.restore();
}

// ---------- graphic inserts ----------
function card(cx, cy, rot, draw) { ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot); ctx.shadowColor = 'rgba(0,0,0,.7)'; ctx.shadowBlur = 50; ctx.shadowOffsetY = 26; draw(); ctx.restore(); }
function manuscript(t) {
  const a = win(t, ST[1] + 3.2, EN[1] + 0.1, 0.5), im = IMG.p_vita; if (a <= 0 || !im) return;
  const h = 720, w = h * im.width / im.height; card(W / 2 + mix(120, 0, a), 880, mix(0.12, 0.04, a), () => { ctx.globalAlpha = a; ctx.fillStyle = '#d9cfb4'; ctx.fillRect(-w / 2 - 18, -h / 2 - 18, w + 36, h + 36); ctx.shadowColor = 'transparent'; ctx.filter = 'sepia(0.4) contrast(1.1)'; ctx.drawImage(im, -w / 2, -h / 2, w, h); ctx.filter = 'none'; });
}
function newspaper(t) {
  const a = smooth(ST[2] - 0.1, ST[2] + 0.8, t), out = smooth(EN[2] - 0.2, EN[2] + 0.4, t), y = mix(1650, 920, a) - out * 1200, rot = mix(-0.3, -0.04, a);
  card(W / 2, y, rot, () => { const w = 800, h = 1000; ctx.drawImage(paperC, -w / 2, -h / 2); ctx.shadowColor = 'transparent';
    ctx.fillStyle = '#1d1810'; ctx.textAlign = 'center'; ctx.font = "900 30px 'DejaVu Serif', Georgia, serif"; ctx.fillText('THE  LOCAL  NEWS', 0, -h / 2 + 64); ctx.fillRect(-w / 2 + 40, -h / 2 + 82, w - 80, 4); ctx.font = "italic 26px 'DejaVu Serif', Georgia, serif"; ctx.fillText('Tuesday, 2 May 1933', 0, -h / 2 + 116); ctx.fillRect(-w / 2 + 40, -h / 2 + 134, w - 80, 2);
    ctx.font = "900 88px 'DejaVu Serif', Georgia, serif"; ['A STRANGE', 'SPECTACLE'].forEach((l, i) => ctx.fillText(l, 0, -h / 2 + 240 + i * 96)); ctx.font = "italic 900 44px 'DejaVu Serif', Georgia, serif"; ctx.fillText('on Loch Ness', 0, -h / 2 + 400);
    const ph = img('p_1933'); if (ph) { ctx.save(); ctx.beginPath(); ctx.rect(-w / 2 + 50, -60, 380, 260); ctx.clip(); ctx.filter = 'grayscale(1) contrast(1.4) brightness(0.85)'; ctx.drawImage(ph, -w / 2 + 50, -60, 380, 380 * ph.height / ph.width); ctx.restore(); }
    ctx.fillStyle = 'rgba(29,24,16,.6)'; for (let i = 0; i < 9; i++) ctx.fillRect(-w / 2 + 460, -56 + i * 30, 290 - (i % 3) * 40, 9); for (let i = 0; i < 7; i++) ctx.fillRect(-w / 2 + 50, 240 + i * 30, w - 100 - (i % 4) * 90, 9); });
}
function photo1934(t) {
  const a = smooth(ST[3] - 0.1, ST[3] + 0.8, t), gone = smooth(HX - 0.1, HX + 0.5, t); if (a <= 0 || gone >= 1) return;
  card(W / 2, mix(1650, 900, a) + gone * 1400, mix(0.25, -0.03, a) + gone * 0.5, () => { const w = 820, h = 600; ctx.fillStyle = '#ece6d4'; ctx.fillRect(-w / 2 - 28, -h / 2 - 28, w + 56, h + 128); ctx.shadowColor = 'transparent';
    ctx.save(); ctx.beginPath(); ctx.rect(-w / 2, -h / 2, w, h); ctx.clip(); const im = img('p_mist', 'p_hook'); ctx.filter = 'grayscale(1) sepia(0.55) contrast(1.35) brightness(0.9)'; if (im) { const s = Math.max(w / im.width, h / im.height) * 1.15; ctx.drawImage(im, -im.width * s / 2, -im.height * s / 2 + 40, im.width * s, im.height * s); } ctx.filter = 'none';
    const rise = smooth(ST[3] + 0.5, ST[3] + 2.8, t); ctx.translate(40, 140); ctx.fillStyle = 'rgba(18,14,8,.92)'; ctx.beginPath(); const pts = [[0, 0], [16, -50], [30, -110], [22, -170], [-6, -215], [-46, -232]]; pts.forEach(([x, y]) => ctx.lineTo(x, y * rise)); for (let i = pts.length - 1; i >= 0; i--) ctx.lineTo(pts[i][0] - 26 + i * 3, pts[i][1] * rise); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.ellipse(-62, -234 * rise, 34, 15, -0.2, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(235,225,200,.35)'; ctx.lineWidth = 2; for (let i = 0; i < 3; i++) { const p = ((t / 2.4) + i / 3) % 1; ctx.beginPath(); ctx.ellipse(-10, 4, 30 + p * 160, 6 + p * 26, 0, 0, 7); ctx.stroke(); } ctx.restore();
    ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = 0.35; ctx.fillStyle = grainPat; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    ctx.fillStyle = '#3a3224'; ctx.font = "italic 900 46px 'DejaVu Serif', Georgia, serif"; ctx.textAlign = 'center'; ctx.fillText('April 1934', 0, h / 2 + 64); });
}
function toySub(t) {
  const a = smooth(HX - 0.1, HX + 0.5, t) * (1 - smooth(ST[5] + 0.0, ST[5] + 0.6, t)); if (a <= 0.01) return;
  ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = 'rgba(14,21,19,.82)'; ctx.fillRect(0, 0, W, H);
  card(W / 2, 960, -0.02, () => { const w = 860, h = 640; ctx.fillStyle = '#ece6d4'; ctx.fillRect(-w / 2 - 24, -h / 2 - 24, w + 48, h + 110); ctx.shadowColor = 'transparent'; ctx.fillStyle = '#56706a'; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.fillStyle = '#1f3530'; ctx.fillRect(-w / 2, 40, w, h / 2 - 40);
    ctx.fillStyle = 'rgba(220,235,230,.35)'; ctx.fillRect(-w / 2, 38, w, 3); const bob = Math.sin(t * 1.5) * 5; ctx.translate(40, 60 + bob);
    const tin = ctx.createLinearGradient(0, -40, 0, 40); tin.addColorStop(0, '#9aa3a8'); tin.addColorStop(1, '#4b5358'); ctx.fillStyle = tin; ctx.beginPath(); ctx.roundRect(-190, -36, 380, 72, 36); ctx.fill(); ctx.fillStyle = '#7d868b'; ctx.fillRect(20, -70, 80, 40);
    ctx.strokeStyle = '#5e4429'; ctx.lineWidth = 20; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(60, -64); ctx.bezierCurveTo(62, -170, 120, -200, 58, -280); ctx.stroke(); ctx.fillStyle = '#5e4429'; ctx.beginPath(); ctx.ellipse(32, -288, 40, 20, -0.3, 0, 7); ctx.fill();
    ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = 0.3; ctx.fillStyle = grainPat; ctx.fillRect(-w, -h, 2 * w, 2 * h); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    ctx.fillStyle = '#2a2a24'; ctx.font = "900 38px 'DejaVu Sans', Arial, sans-serif"; ctx.textAlign = 'center'; ctx.fillText('TOY SUBMARINE  +  SCULPTED HEAD', -40, h / 2 + 30); });
  ctx.restore();
}
function crossSection(t) {
  const a = smooth(ST[6] - 0.2, ST[6] + 0.4, t) * (1 - smooth(ST[7] - 0.3, ST[7] + 0.3, t)); if (a <= 0.01) return 0;
  const top = 640, bot = 1300, dep = clamp((t - ST[6] + 0.1) / (EN[6] - ST[6] + 0.6)), my = mix(top, bot, smooth(0, 1, dep));
  ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = 'rgba(14,21,19,.55)'; ctx.fillRect(0, 0, W, H);
  ctx.beginPath(); ctx.moveTo(0, top - 60); ctx.lineTo(210, top); ctx.lineTo(300, bot - 130); ctx.lineTo(420, bot); ctx.lineTo(680, bot); ctx.lineTo(790, bot - 150); ctx.lineTo(870, top); ctx.lineTo(W, top - 70); ctx.lineTo(W, bot + 120); ctx.lineTo(0, bot + 120); ctx.closePath(); ctx.fillStyle = 'rgba(20,28,25,.95)'; ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.moveTo(210, top); ctx.lineTo(300, bot - 130); ctx.lineTo(420, bot); ctx.lineTo(680, bot); ctx.lineTo(790, bot - 150); ctx.lineTo(870, top); ctx.closePath(); ctx.clip(); const g = ctx.createLinearGradient(0, top, 0, bot); g.addColorStop(0, 'rgba(80,120,105,.9)'); g.addColorStop(1, 'rgba(8,16,13,.98)'); ctx.fillStyle = g; ctx.fillRect(0, top, W, bot - top); ctx.restore();
  ctx.strokeStyle = 'rgba(215,223,219,.75)'; ctx.lineWidth = 3; ctx.fillStyle = P.mist; ctx.font = "700 36px 'DejaVu Sans', Arial, sans-serif"; ctx.textAlign = 'left';
  [0, 250, 500, 755].forEach((f) => { const yy = mix(top, bot, f / 755); ctx.beginPath(); ctx.moveTo(70, yy); ctx.lineTo(170, yy); ctx.stroke(); ctx.fillText(`${f} ft`, 30, yy - 12); });
  ctx.fillStyle = P.amber; ctx.beginPath(); ctx.moveTo(180, my); ctx.lineTo(236, my - 24); ctx.lineTo(236, my + 24); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(232,163,61,.55)'; ctx.setLineDash([14, 12]); ctx.beginPath(); ctx.moveTo(236, my); ctx.lineTo(870, my); ctx.stroke(); ctx.setLineDash([]); ctx.restore();
  return dep;
}
function helix(cx, cy, t, s, a) { ctx.save(); ctx.globalAlpha = a; for (let i = 0; i < 36; i++) { const y = cy + (i - 18) * 28 * s, ang = i * 0.5 + t * 1.5, x1 = cx + Math.cos(ang) * 130 * s, x2 = cx - Math.cos(ang) * 130 * s, z = Math.sin(ang); ctx.strokeStyle = `rgba(215,223,219,${0.2 + 0.2 * Math.abs(z)})`; ctx.lineWidth = 4 * s; ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x2, y); ctx.stroke(); ctx.fillStyle = P.amber; ctx.beginPath(); ctx.arc(x1, y, (13 + 4 * z) * s, 0, 7); ctx.fill(); ctx.fillStyle = P.sage; ctx.beginPath(); ctx.arc(x2, y, (13 - 4 * z) * s, 0, 7); ctx.fill(); } ctx.restore(); }
function results(t) {
  const rows = [['REPTILE', false], ['SHARK', false], ['CATFISH', false], ['STURGEON', false], ['EEL', true]], a0 = ST[8] + 0.2;
  rows.forEach(([n, yes], i) => { const u = smooth(a0 + i * 0.55, a0 + i * 0.55 + 0.35, t), al = u * (1 - smooth(EN[8] + 0.3, EN[8] + 0.7, t)); if (al <= 0) return; const y = 700 + i * 124;
    ctx.save(); ctx.globalAlpha = al; ctx.translate(mix(-160, 0, u), 0); ctx.fillStyle = yes ? 'rgba(232,163,61,.22)' : 'rgba(14,21,19,.82)'; ctx.beginPath(); ctx.roundRect(110, y - 50, 860, 100, 18); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = yes ? P.amber : 'rgba(159,184,168,.45)'; ctx.stroke();
    ctx.fillStyle = P.mist; ctx.font = "700 52px 'DejaVu Sans', Arial, sans-serif"; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(n, 150, y + 3); ctx.font = "900 50px 'DejaVu Sans', Arial, sans-serif"; ctx.textAlign = 'right'; ctx.fillStyle = yes ? P.amber : '#d9776a'; ctx.fillText(yes ? 'DNA FOUND' : 'NO MATCH', 930, y + 3); ctx.restore(); });
}
function ripples(x, y, t, a) { ctx.save(); ctx.lineWidth = 2.5; for (let i = 0; i < 3; i++) { const p = ((t / 2.8) + i / 3) % 1; ctx.strokeStyle = `rgba(215,223,219,${(1 - p) * a})`; ctx.beginPath(); ctx.ellipse(x, y, 40 + p * 300, 9 + p * 60, 0, 0, 7); ctx.stroke(); } ctx.restore(); }

// ---------- text ----------
function tag(text, y, a, size = 78, color = P.mist, x = W / 2, serif = true) {
  if (a <= 0) return; ctx.save(); ctx.globalAlpha = a; const fam = serif ? "'DejaVu Serif', Georgia, serif" : "'DejaVu Sans', Arial, sans-serif"; ctx.font = `900 ${size}px ${fam}`; { const mw = ctx.measureText(text).width; if (mw > 960) { size = Math.floor(size * 960 / mw); ctx.font = `900 ${size}px ${fam}`; } }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.shadowColor = 'rgba(0,0,0,.85)'; ctx.shadowBlur = 18; ctx.fillStyle = color; ctx.fillText(text, x, y + (1 - a) * 20); ctx.restore();
}
let PH = [];
function buildPhrases(timings) {
  const WEAK = new Set(['a', 'an', 'the', 'of', 'to', 'and', 'or', 'in', 'on', 'at', 'for', 'with', 'that', 'it', 'he', 'was', 'were', 'is', 'by', 'as']); const out = [];
  timings.forEach((s) => { let chunks = [], cur = [];
    s.text.split(/\s+/).forEach((w) => { cur.push(w); const weak = WEAK.has(w.toLowerCase().replace(/[,.:;!?]/g, '')); if ((cur.length >= 4 && !weak) || cur.length >= 6 || /[,:;.!?]$/.test(w)) { chunks.push(cur); cur = []; } });
    if (cur.length) chunks.push(cur); if (chunks.length > 1 && chunks[chunks.length - 1].length === 1 && chunks[chunks.length - 2].length < 6) { const o = chunks.pop(); chunks[chunks.length - 1] = chunks[chunks.length - 1].concat(o); }
    const tot = chunks.reduce((a, c) => a + c.join(' ').length, 0); let a = s.start + LEAD;
    chunks.forEach((c) => { const d = (s.end - s.start) * c.join(' ').length / tot, wl = c.reduce((q, w) => q + w.length, 0); let wt = a; const words = c.map((w) => { const wd = d * w.length / wl, r = { w, a: wt, b: wt + wd }; wt += wd; return r; }); out.push({ a, b: a + d, words }); a += d; }); });
  return out;
}
function caption(t) {
  const ph = PH.find((p) => t >= p.a && t < p.b + 0.04); if (!ph) return;
  const fam = "'DejaVu Sans', Arial, sans-serif"; let fs = 84; ctx.font = `800 ${fs}px ${fam}`; const maxW = 860;
  const widest = Math.max(...ph.words.map((w) => ctx.measureText(w.w).width)); if (widest > maxW) { fs = Math.floor(fs * maxW / widest); ctx.font = `800 ${fs}px ${fam}`; }
  const sp = ctx.measureText(' ').width, lines = []; let cur = [], wsum = 0;
  ph.words.forEach((w) => { w.mw = ctx.measureText(w.w).width; if (cur.length && wsum + sp + w.mw > maxW) { lines.push({ ws: cur, w: wsum }); cur = []; wsum = 0; } wsum += (cur.length ? sp : 0) + w.mw; cur.push(w); }); lines.push({ ws: cur, w: wsum });
  const lh = fs * 1.22, bw = Math.max(...lines.map((l) => l.w)) + 80, bh = lines.length * lh + 52, cy = 1450, by = cy - bh / 2, bx = (W - bw) / 2;
  const ap = smooth(ph.a, ph.a + 0.12, t); ctx.save(); ctx.globalAlpha = ap; ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 30; ctx.fillStyle = 'rgba(10,16,14,.8)'; ctx.beginPath(); ctx.roundRect(bx, by + (1 - ap) * 14, bw, bh, 24); ctx.fill(); ctx.shadowColor = 'transparent'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(232,163,61,.75)'; ctx.stroke();
  ctx.fillStyle = P.amber; ctx.fillRect(bx + 28, by + (1 - ap) * 14 - 2, 90, 5);
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  lines.forEach((ln, li) => { let x = (W - ln.w) / 2; const y = by + 26 + lh * (li + 0.5) + (1 - ap) * 14; ln.ws.forEach((w) => { const act = t >= w.a && t < w.b; ctx.fillStyle = act ? P.amber : '#f1f4f2'; ctx.fillText(w.w, x, y); x += w.mw + sp; }); });
  ctx.restore();
}
function bellPath(c) { c.beginPath(); c.moveTo(-60, 52); c.bezierCurveTo(-60, -8, -54, -62, 0, -62); c.bezierCurveTo(54, -62, 60, -8, 60, 52); c.lineTo(82, 74); c.lineTo(-82, 74); c.closePath(); }
function thumbPath(c) { c.beginPath(); c.moveTo(-32, 0); c.lineTo(-10, -45); c.bezierCurveTo(-4, -64, 24, -60, 18, -36); c.lineTo(10, -8); c.lineTo(56, -8); c.bezierCurveTo(74, -8, 78, 6, 71, 22); c.lineTo(61, 62); c.bezierCurveTo(57, 75, 49, 77, 40, 77); c.lineTo(-32, 77); c.closePath(); }
function endCard(t) {
  const a0 = ST[11] - 0.1; if (t < a0) return; const al = smooth(a0, a0 + 0.5, t);
  ctx.save(); ctx.globalAlpha = al * 0.35; ctx.fillStyle = P.ink; ctx.fillRect(0, 0, W, H); ctx.restore();
  const pop = (at) => { const u = t - at; return u < 0 ? 1 : u < 0.25 ? 1 + 0.3 * Math.sin(u / 0.25 * Math.PI) : 1; };
  const sp = pop(CTA.subscribe), on = t > CTA.subscribe + 0.5; ctx.save(); ctx.globalAlpha = al; ctx.translate(W / 2, 600); ctx.scale(sp, sp); ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 30; ctx.fillStyle = on ? '#3a4440' : '#cc1f2f'; ctx.beginPath(); ctx.roundRect(-280, -70, 560, 140, 70); ctx.fill(); ctx.shadowColor = 'transparent'; ctx.fillStyle = '#fff'; ctx.font = "800 62px 'DejaVu Sans', Arial, sans-serif"; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(on ? 'SUBSCRIBED ✓' : 'SUBSCRIBE', 0, 3); ctx.restore();
  const lp = pop(CTA.like), liked = t > CTA.like; ctx.save(); ctx.globalAlpha = al; ctx.translate(330, 860); ctx.scale(1.8 * lp, 1.8 * lp); thumbPath(ctx); ctx.fillStyle = liked ? P.amber : P.mist; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = P.ink; ctx.stroke(); ctx.fillStyle = liked ? '#b97a22' : '#9aa6a0'; ctx.fillRect(-70, -8, 30, 85); ctx.restore(); tag('LIKE', 1020, al, 52, liked ? P.amber : P.mist, 330, false);
  const bu = t - CTA.bell, swing = bu < 0 ? 0 : Math.sin(bu * 14) * 0.5 * Math.exp(-bu * 1.4); ctx.save(); ctx.globalAlpha = al; ctx.translate(750, 820); ctx.scale(1.8, 1.8); ctx.rotate(swing); bellPath(ctx); ctx.fillStyle = bu > 0 ? P.amber : P.mist; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = P.ink; ctx.stroke(); ctx.beginPath(); ctx.arc(0, 88, 14, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore(); tag('BELL', 1020, al, 52, bu > 0 ? P.amber : P.mist, 750, false);
  if (bu > 0 && bu < 1.6) { ctx.save(); ctx.strokeStyle = `rgba(232,163,61,${0.6 * (1 - bu / 1.6)})`; ctx.lineWidth = 6; [0, 0.25].forEach((o) => { const r = 130 + (bu + o) * 170; ctx.beginPath(); ctx.arc(750, 820, r, -2.2, -0.9); ctx.stroke(); }); ctx.restore(); }
  tag('@torunoniworld', 1130, al * smooth(ST[12], ST[12] + 0.8, t), 54, P.amber);
}
function overlays(t, dep) {
  ctx.save(); ctx.fillStyle = 'rgba(10,16,14,.62)'; ctx.beginPath(); ctx.roundRect(W / 2 - 360, 84, 720, 132, 22); ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(232,163,61,.45)'; ctx.stroke(); ctx.restore();
  tag('THE REAL MONSTER', 118, 1, 40, P.amber); tag(`EP. ${EPISODE.n}  ·  ${EPISODE.title}`, 180, 1, 58, P.mist);
  tag('LOCH NESS · SCOTLAND', 420, win(t, 0.8, EN[0] + 0.3), 56, P.amber);
  let y = win(t, ST[1] + 0.3, ST[1] + 3.3); tag('565 A.D.', 400, y, 150, P.amber); tag('ST. COLUMBA · RIVER NESS', 520, y, 52, P.mist);
  y = win(t, ST[1] + 3.4, EN[1] - 0.1); tag('A 7TH-CENTURY BIOGRAPHY', 330, y, 52, P.amber);
  y = win(t, ST[2] + 0.4, EN[2]); tag('1933', 300, y, 130, P.amber);
  y = win(t, ST[3] + 0.4, HX - 0.2); tag('1934', 300, y, 130, P.amber); tag('THE “SURGEON’S PHOTO”', 400, y, 52, P.mist);
  const a = t - HX; if (a >= 0 && t < ST[5] + 0.3) { const sc = a < 0.2 ? mix(2.2, 1, a / 0.2) : 1, al = win(t, HX, ST[5] + 0.3, 0.15); ctx.save(); ctx.globalAlpha = al * 0.92; ctx.translate(W / 2, 420); ctx.rotate(-0.12); ctx.scale(sc, sc); ctx.lineWidth = 12; ctx.strokeStyle = P.red; ctx.strokeRect(-240, -84, 480, 168); ctx.fillStyle = P.red; ctx.font = "900 140px 'DejaVu Sans', Arial, sans-serif"; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('HOAX', 0, 4); ctx.restore(); tag('CONFESSION MADE PUBLIC · 1994', 560, al, 44, '#f0c2b8', W / 2, false); }
  y = win(t, ST[5] + 0.1, EN[5] + 0.2); tag('THE LOCH IS REAL', 420, y, 80, P.mist);
  y = win(t, ST[6] - 0.1, ST[7] + 0.1, 0.3); tag('MAXIMUM DEPTH', 330, y, 44, P.amber, W / 2, false); tag(`${Math.round(clamp(dep) * 755)} FT`, 430, y, 140, P.mist);
  y = win(t, ST[7] + 0.2, EN[7] + 0.2); tag('2018', 300, y, 130, P.amber); tag('200+ WATER SAMPLES', 410, y, 54, P.mist);
  y = win(t, ST[8], EN[8] + 0.3); tag('ENVIRONMENTAL DNA', 430, y, 54, P.amber, W / 2, false);
  y = win(t, ST[9], EN[9] + 0.2); tag('A GIANT EEL?', 400, y, 110, P.mist); tag('UNPROVEN', 520, y, 54, P.amber, W / 2, false);
  y = win(t, ST[10], EN[10] + 0.6, 0.3); tag('WHAT IS DOWN THERE?', 420, y, 84, P.mist);
  endCard(t);
}
function finish(t) {
  ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = 0.12; const k = Math.floor(t * 24); ctx.translate((k * 53) % 256, (k * 97) % 256); ctx.fillStyle = grainPat; ctx.fillRect(-256, -256, W + 512, H + 512); ctx.restore();
  const g = ctx.createRadialGradient(W / 2, H * 0.46, H * 0.26, W / 2, H * 0.5, H * 0.75); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(5,9,8,.82)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const top = ctx.createLinearGradient(0, 0, 0, 300); top.addColorStop(0, 'rgba(5,9,8,.75)'); top.addColorStop(1, 'rgba(5,9,8,0)'); ctx.fillStyle = top; ctx.fillRect(0, 0, W, 300);
}
function fade(t) { const f = Math.max(1 - smooth(0, 0.9, t), smooth(TOTAL - 0.9, TOTAL, t)); if (f > 0) { ctx.fillStyle = `rgba(0,0,0,${f})`; ctx.fillRect(0, 0, W, H); } }

// ---------- frame ----------
let ST = [], EN = [], HX = 0, CTA = {}, TOTAL = 0;
function drawFrame(t) {
  photos(t); grade(t);
  manuscript(t); if (t > ST[2] - 0.3 && t < EN[2] + 0.5) newspaper(t); photo1934(t); toySub(t); const dep = crossSection(t);
  if (t > ST[7] && t < EN[7] + 0.4) helix(870, 980, t, 0.75, 0.55 * win(t, ST[7] + 0.3, EN[7] + 0.4));
  if (t > ST[8] - 0.2 && t < EN[8] + 0.8) results(t);
  if (t > ST[10] - 0.2 && t < ST[11]) ripples(540, 1180, t, 0.45 * win(t, ST[10], ST[11]));
  finish(t); overlays(t, dep); caption(t); fade(t);
  return cv.toDataURL('image/jpeg', 0.93);
}
window.init = (timings, cta) => { ST = timings.map((s) => s.start + LEAD); EN = timings.map((s) => s.end + LEAD); HX = ST[4] + (EN[4] - ST[4]) * 0.62; CTA = cta; PH = buildPhrases(timings); TOTAL = EN[EN.length - 1] + 1.2; buildShots(); window.TOTAL = TOTAL; return TOTAL; };
window.renderFrame = (t) => drawFrame(t);
loadAll.then(() => { window.ready = true; });
