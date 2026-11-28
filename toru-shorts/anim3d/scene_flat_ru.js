// Loch Ness "case file" Short in the reference style: flat vector illustration on a navy night sky,
// yellow label tags, red stamps, a typewritten case-file folder, a DNA scanner panel, sample cards,
// left-aligned condensed captions with a yellow active word, and a subscribe end card with a cursor.
const W = 1080, H = 1920, LEAD = 0.3;
const C = { y: '#f5c518', red: '#d63a2f', ink: '#101418', navy: '#121d30', navy2: '#1b2a44', navy3: '#26395a', mist: '#c9d6e8', manila: '#b98a42', paper: '#efe6cf', type: '#2b2b2b' };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
const easeOut = (u) => 1 - Math.pow(1 - clamp(u), 3);
const mix = (a, b, u) => a + (b - a) * u;
const win = (t, a, b, f = 0.25) => smooth(a, a + f, t) * (1 - smooth(b - f, b, t));
function rng(seed) { let a = seed; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const R = rng(7);
const cv = document.createElement('canvas'); cv.width = W; cv.height = H; document.body.appendChild(cv); const ctx = cv.getContext('2d');
const ANTON = "'Oswald', 'DejaVu Sans', sans-serif", ELITE = "'PT Mono', monospace", COURIER = "'PT Mono', monospace";
const fontsReady = Promise.all([['Oswald', 'Oswald-var.ttf'], ['PT Mono', 'PTM55FT.ttf']].map(([n, f]) => new FontFace(n, `url(/fonts/${f})`, { weight: n === 'Oswald' ? '200 700' : 'normal' }).load().then((ff) => document.fonts.add(ff))));
const stars = Array.from({ length: 160 }, () => ({ x: R() * W, y: R() * H, r: 0.8 + R() * 1.8, p: R() * 6.28 }));
const flakes = Array.from({ length: 90 }, () => ({ x: R() * W, y: R() * H, r: 1 + R() * 2.5, v: 20 + R() * 40, p: R() * 6.28 }));
let ST = [], EN = [], CUE = {}, TOTAL = 0, PH = [];

// ---------- helpers ----------
function rr(x, y, w, h, r, fill, stroke, lw = 4) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); } }
function slideIn(t, t0, dx = 220) { const u = easeOut((t - t0) / 0.35); return { a: clamp((t - t0) / 0.2), dx: (1 - u) * dx }; }
function tagBox(text, x, y, t, t0, t1, bg = C.y, fg = C.ink, size = 62, rot = -0.03) {
  const a = win(t, t0, t1, 0.15); if (a <= 0) return; const s = t - t0 < 0.18 ? mix(1.25, 1, (t - t0) / 0.18) : 1;
  ctx.save(); ctx.globalAlpha = a; ctx.font = `700 ${size}px ${ANTON}`; const w = ctx.measureText(text).width + 44, h = size * 1.32;
  ctx.translate(x + w / 2, y); ctx.rotate(rot); ctx.scale(s, s); ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 6; ctx.fillStyle = bg; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.shadowColor = 'transparent';
  ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 0, 4); ctx.restore();
}
function label(text, x, y, a) { if (a <= 0) return; ctx.save(); ctx.globalAlpha = a; ctx.font = `30px ${COURIER}`; const w = ctx.measureText(text).width + 30; ctx.fillStyle = 'rgba(10,14,20,.85)'; ctx.fillRect(x, y - 24, w, 48); ctx.fillStyle = '#e8edf5'; ctx.textBaseline = 'middle'; ctx.fillText(text, x + 15, y + 2); ctx.restore(); }
function stamp(text, x, y, t, t0, t1, size = 130, rot = -0.12) {
  const a = win(t, t0, t1, 0.1); if (a <= 0) return; const s = t - t0 < 0.16 ? mix(2.2, 1, (t - t0) / 0.16) : 1;
  ctx.save(); ctx.globalAlpha = a * 0.95; ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s); ctx.font = `700 ${size}px ${ANTON}`; const w = ctx.measureText(text).width + 60, h = size * 1.25;
  ctx.lineWidth = 12; ctx.strokeStyle = C.red; ctx.strokeRect(-w / 2, -h / 2, w, h); ctx.fillStyle = C.red; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 0, 6);
  ctx.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 60; i++) { ctx.fillRect(-w / 2 + ((i * 97) % w), -h / 2 + ((i * 53) % h), 6, 3); } ctx.restore();
}
function nessieIcon(x, y, s, col) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = col;
  [[40, 0, 46, 24], [140, 0, 36, 18], [222, 0, 26, 12]].forEach(([hx, , rx, ry]) => { ctx.beginPath(); ctx.ellipse(hx, 0, rx, ry, 0, Math.PI, 0); ctx.fill(); });
  ctx.beginPath(); ctx.moveTo(-14, 0); ctx.bezierCurveTo(-14, -70, -30, -120, -62, -150); ctx.lineTo(-48, -160); ctx.bezierCurveTo(-8, -130, 10, -80, 12, 0); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.ellipse(-70, -158, 30, 15, -0.25, 0, 7); ctx.fill(); ctx.restore();
}

// ---------- backdrop ----------
function sky(t) {
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0b1424'); g.addColorStop(0.55, C.navy); g.addColorStop(1, '#0a111c'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  stars.forEach((s) => { ctx.globalAlpha = 0.25 + 0.6 * Math.abs(Math.sin(t * 1.2 + s.p)); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 7); ctx.fill(); }); ctx.globalAlpha = 1;
}
function flakesDraw(t) { ctx.save(); flakes.forEach((f) => { ctx.globalAlpha = 0.35; ctx.fillStyle = '#e6eef8'; ctx.beginPath(); ctx.arc((f.x + Math.sin(t * 0.7 + f.p) * 20 + W) % W, (f.y + t * f.v) % H, f.r, 0, 7); ctx.fill(); }); ctx.restore(); }
function loch(t, horizon = 1080, zoom = 1) {
  ctx.save(); ctx.translate(W / 2, horizon); ctx.scale(zoom, zoom); ctx.translate(-W / 2, -horizon); const MY = Math.min(horizon - 560, 560);
  ctx.fillStyle = '#e9e4cf'; ctx.beginPath(); ctx.arc(770, MY, 86, 0, 7); ctx.fill(); const mg = ctx.createRadialGradient(770, MY, 80, 770, MY, 260); mg.addColorStop(0, 'rgba(220,230,255,.25)'); mg.addColorStop(1, 'rgba(220,230,255,0)'); ctx.fillStyle = mg; ctx.fillRect(500, MY - 270, 540, 540);
  [[C.navy3, 300, 0.0], ['#1f3150', 210, 1.7], ['#16243b', 130, 3.1]].forEach(([col, hh, ph]) => { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-20, horizon); for (let x = -20; x <= W + 20; x += 120) ctx.lineTo(x, horizon - hh * (0.55 + 0.45 * Math.abs(Math.sin(x * 0.006 + ph)))); ctx.lineTo(W + 20, horizon); ctx.closePath(); ctx.fill(); });
  ctx.fillStyle = '#9fb3cf'; [[260, 300], [600, 210]].forEach(([x, hh]) => { ctx.beginPath(); ctx.moveTo(x - 40, horizon - hh + 50); ctx.lineTo(x, horizon - hh - 6); ctx.lineTo(x + 40, horizon - hh + 50); ctx.closePath(); ctx.globalAlpha = 0.6; ctx.fill(); ctx.globalAlpha = 1; });
  const wg = ctx.createLinearGradient(0, horizon, 0, H); wg.addColorStop(0, '#2a3f60'); wg.addColorStop(1, '#0b1422'); ctx.fillStyle = wg; ctx.fillRect(0, horizon, W, H - horizon);
  for (let i = 0; i < 14; i++) { const y = horizon + 20 + i * i * 4.2, w = 60 + i * 26; ctx.fillStyle = `rgba(220,230,255,${0.32 - i * 0.02})`; ctx.fillRect(770 - w / 2 + Math.sin(t * 1.4 + i) * 12, y, w, 4 + i * 0.4); }
  ctx.fillStyle = 'rgba(200,215,235,.10)'; for (let i = 0; i < 4; i++) { const x = ((t * (14 + i * 6) + i * 300) % (W + 600)) - 300; ctx.fillRect(x, horizon - 30 + i * 22, 600, 26); }
  ctx.restore();
}
function ripples(x, y, t, a, sc = 1) { ctx.save(); ctx.lineWidth = 3; for (let i = 0; i < 3; i++) { const p = ((t / 1.8) + i / 3) % 1; ctx.strokeStyle = `rgba(220,230,255,${(1 - p) * a})`; ctx.beginPath(); ctx.ellipse(x, y, (40 + p * 230) * sc, (8 + p * 40) * sc, 0, 0, 7); ctx.stroke(); } ctx.restore(); }

// ---------- scenes ----------
function scene0(t) {
  loch(t, 1080, 1 + 0.03 * t / 5);
  const u = smooth(2.2, 3.0, t) * (1 - smooth(4.0, 4.8, t)); if (u > 0) { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, 1196); ctx.clip(); nessieIcon(420, 1196 + (1 - u) * 170, 1.05, '#05090f'); ctx.restore(); ripples(470, 1200, t, 0.6 * u); }
  tagBox('ЛОХ-НЕСС?', 70, 330, t, 0.7, ST[1] - 0.1);
}
function scene1(t) {
  const a = slideIn(t, ST[1] - 0.2); ctx.save(); ctx.globalAlpha = a.a; ctx.translate(a.dx, 0);
  loch(t, 1080, 1.05);
  const cx = 240; ctx.fillStyle = '#d7dbe2'; ctx.fillRect(cx - 120, 860, 240, 200); ctx.fillStyle = '#8f98a6'; ctx.beginPath(); ctx.moveTo(cx - 140, 870); ctx.lineTo(cx, 760); ctx.lineTo(cx + 140, 870); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d7dbe2'; ctx.fillRect(cx - 10, 640, 20, 130); ctx.fillRect(cx - 50, 680, 100, 20); ctx.lineWidth = 8; ctx.strokeStyle = '#d7dbe2'; ctx.beginPath(); ctx.arc(cx, 690, 30, 0, 7); ctx.stroke();
  ctx.fillStyle = C.y; [[cx - 60, 920], [cx + 40, 920]].forEach(([x, y]) => ctx.fillRect(x, y, 26, 40)); ctx.fillStyle = '#3a2a1a'; ctx.fillRect(cx - 18, 975, 36, 85);
  ctx.fillStyle = '#05090f'; const mx = 720; ctx.beginPath(); ctx.moveTo(mx - 40, 1080); ctx.lineTo(mx - 20, 930); ctx.quadraticCurveTo(mx, 900, mx + 20, 930); ctx.lineTo(mx + 40, 1080); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.arc(mx, 905, 22, 0, 7); ctx.fill(); ctx.fillRect(mx + 54, 860, 7, 225);
  ctx.save(); ctx.translate(mx - 30, 960); ctx.rotate(-1.05 + Math.sin(t * 2) * 0.05); ctx.fillRect(-5, -80, 12, 84); ctx.restore();
  const bu = win(t, ST[1] + 1.5, EN[1] + 0.3, 0.6); if (bu > 0) { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, 1250); ctx.clip(); nessieIcon(470, 1250 + (1 - bu) * 120, 0.8, '#05090f'); ctx.restore(); ripples(470, 1252, t, 0.55 * bu, 0.8); }
  ctx.restore();
  tagBox('565 ГОД', 70, 330, t, ST[1] + 0.1, EN[1] + 0.1); label('СВ. КОЛУМБА · РЕКА НЕСС', 70, 430, win(t, ST[1] + 0.4, EN[1] + 0.1));
}
function newspaper(t) {
  const a = slideIn(t, ST[2] - 0.1, 300); ctx.save(); ctx.globalAlpha = a.a; ctx.translate(540 + a.dx, 690); ctx.rotate(-0.05); ctx.scale(0.85, 0.85);
  ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 14; ctx.fillStyle = C.paper; ctx.fillRect(-330, -300, 660, 600); ctx.shadowColor = 'transparent';
  ctx.fillStyle = C.type; ctx.textAlign = 'center'; ctx.font = `30px ${COURIER}`; ctx.fillText('МЕСТНЫЕ  НОВОСТИ  ·  МАЙ 1933', 0, -250); ctx.fillRect(-300, -232, 600, 4);
  ctx.font = `700 86px ${ANTON}`; ctx.fillText('СТРАННОЕ', 0, -140); ctx.fillText('ЗРЕЛИЩЕ', 0, -50); ctx.font = `700 44px ${ANTON}`; ctx.fillText('НА ЛОХ-НЕССЕ', 0, 10);
  ctx.fillStyle = '#9aa7b8'; ctx.fillRect(-300, 50, 260, 200); ctx.fillStyle = '#5b6b80'; ctx.fillRect(-300, 170, 260, 80); nessieIcon(-210, 172, 0.42, '#1a2230');
  ctx.fillStyle = 'rgba(43,43,43,.55)'; for (let i = 0; i < 8; i++) ctx.fillRect(-10, 60 + i * 26, 300 - (i % 3) * 50, 9); ctx.restore();
}
function polaroid(t, cx, cy, rot, scale, flash) {
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot); ctx.scale(scale, scale); ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 14; ctx.fillStyle = '#f4f1e8'; ctx.fillRect(-290, -280, 580, 620); ctx.shadowColor = 'transparent';
  const g = ctx.createLinearGradient(0, -250, 0, 230); g.addColorStop(0, '#d9c9a3'); g.addColorStop(0.45, '#a8956c'); g.addColorStop(1, '#5b4d33'); ctx.fillStyle = g; ctx.fillRect(-260, -250, 520, 480);
  ctx.fillStyle = '#7a6a49'; ctx.beginPath(); ctx.moveTo(-260, -60); for (let x = -260; x <= 260; x += 40) ctx.lineTo(x, -60 - 30 * Math.abs(Math.sin(x * 0.01 + 1))); ctx.lineTo(260, -60); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,245,220,.25)'; for (let i = 0; i < 8; i++) ctx.fillRect(-240 + (i * 61) % 460, -20 + i * 26, 120, 3);
  ctx.save(); ctx.beginPath(); ctx.rect(-260, -250, 520, 480); ctx.clip(); ctx.translate(40, 120); ctx.scale(0.9, 0.9); ctx.fillStyle = '#16110a'; ctx.beginPath(); ctx.moveTo(-14, 0); ctx.bezierCurveTo(-14, -70, -30, -120, -62, -150); ctx.lineTo(-48, -160); ctx.bezierCurveTo(-8, -130, 10, -80, 12, 0); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.ellipse(-70, -158, 30, 15, -0.25, 0, 7); ctx.fill(); ctx.restore();
  ctx.fillStyle = '#3a3428'; ctx.font = `40px ${ELITE}`; ctx.textAlign = 'center'; ctx.fillText('ЛОХ-НЕСС · 1934', 0, 300);
  if (flash > 0) { ctx.fillStyle = `rgba(255,255,255,${flash})`; ctx.fillRect(-300, -290, 600, 640); } ctx.restore();
}
function toySub(t) {
  const a = slideIn(t, CUE.hoax - 0.25, 260); ctx.save(); ctx.globalAlpha = a.a; ctx.translate(560 + a.dx, 800 + Math.sin(t * 2) * 6);
  ctx.fillStyle = 'rgba(80,110,150,.25)'; ctx.fillRect(-380, 40, 760, 8); const g = ctx.createLinearGradient(0, -40, 0, 40); g.addColorStop(0, '#aab4bd'); g.addColorStop(1, '#5a646d'); ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(-230, -44, 460, 88, 44); ctx.fill(); ctx.fillStyle = '#8e99a3'; ctx.fillRect(10, -88, 100, 48);
  ctx.fillStyle = '#c9d2da'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(-150 + i * 70, 0, 12, 0, 7); ctx.fill(); }
  ctx.strokeStyle = '#7a5530'; ctx.lineWidth = 24; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(70, -80); ctx.bezierCurveTo(72, -200, 140, -230, 70, -330); ctx.stroke(); ctx.fillStyle = '#7a5530'; ctx.beginPath(); ctx.ellipse(40, -340, 46, 22, -0.3, 0, 7); ctx.fill();
  ctx.restore(); label('ИГРУШЕЧНАЯ ПОДЛОДКА + ЛЕПНАЯ ГОЛОВА', 70, 930, a.a * win(t, CUE.hoax, EN[4] + 0.2));
}
function scanner(t) {
  const a = slideIn(t, ST[5] - 0.1, 240); if (a.a <= 0) return; ctx.save(); ctx.globalAlpha = a.a * (1 - smooth(EN[5] - 0.1, EN[5] + 0.2, t)); ctx.translate(a.dx, 0);
  const x = 90, y = 470, w = 900, h = 470; ctx.fillStyle = 'rgba(8,14,24,.82)'; ctx.fillRect(x, y, w, h); ctx.strokeStyle = C.y; ctx.lineWidth = 6; [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]].forEach(([px, py, sx, sy]) => { ctx.beginPath(); ctx.moveTo(px, py + sy * 60); ctx.lineTo(px, py); ctx.lineTo(px + sx * 60, py); ctx.stroke(); });
  for (let i = 0; i < 16; i++) { const yy = y + 50 + i * 24, ang = i * 0.55 + t * 3, x1 = x + 150 + Math.cos(ang) * 70, x2 = x + 150 - Math.cos(ang) * 70; ctx.strokeStyle = 'rgba(230,236,245,.35)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x1, yy); ctx.lineTo(x2, yy); ctx.stroke(); ctx.fillStyle = C.y; ctx.beginPath(); ctx.arc(x1, yy, 8, 0, 7); ctx.fill(); ctx.fillStyle = '#e8edf5'; ctx.beginPath(); ctx.arc(x2, yy, 8, 0, 7); ctx.fill(); }
  const lines = ['ПРОБА: ВОДА ОЗЕРА', 'МЕСТО: ЛОХ-НЕСС', 'ГОД: 2018', 'ПРОБ: 200+', 'МЕТОД: эДНК'], tt = t - ST[5] - 0.2;
  ctx.fillStyle = '#e8edf5'; ctx.font = `34px ${COURIER}`; lines.forEach((l, i) => { const n = Math.floor(clamp((tt - i * 0.45) * 26, 0, l.length)); ctx.fillText(l.slice(0, n), x + 300, y + 80 + i * 60); });
  ctx.fillStyle = 'rgba(232,237,245,.2)'; ctx.fillRect(x + 300, y + h - 70, 520, 18); ctx.fillStyle = C.y; ctx.fillRect(x + 300, y + h - 70, 520 * clamp(tt / 4.2), 18); ctx.restore();
}
function sampleGrid(t) {
  const a = slideIn(t, ST[6] - 0.15, 200); if (a.a <= 0) return; const out = 1 - smooth(EN[7] - 0.1, EN[7] + 0.2, t); ctx.save(); ctx.globalAlpha = a.a * out; ctx.translate(a.dx, 0);
  const cards = [['РЕПТИЛИЯ', 'reptiles'], ['АКУЛА', 'sharks'], ['ОСЁТР', 'sturgeon'], ['СОМ', null], ['УГОРЬ', 'eel'], ['ФОРЕЛЬ', null]];
  cards.forEach(([n, cue], i) => { const cx = 90 + (i % 3) * 305, cy = 450 + Math.floor(i / 3) * 270, isEel = n === 'УГОРЬ', on = isEel && t >= CUE.eel, pop = on && t - CUE.eel < 0.2 ? 1 + 0.12 * Math.sin((t - CUE.eel) / 0.2 * Math.PI) : 1;
    ctx.save(); ctx.translate(cx + 135, cy + 120); ctx.scale(pop, pop); rr(-135, -120, 270, 240, 16, on ? C.y : 'rgba(14,22,36,.9)', on ? C.y : '#33476a', 4);
    ctx.strokeStyle = on ? C.ink : '#c9d6e8'; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(-20, -90, 40, 110, 14); ctx.stroke(); ctx.fillStyle = on ? C.ink : C.y; ctx.fillRect(-14, -20, 28, 36);
    if (isEel && on) { ctx.strokeStyle = C.ink; ctx.lineWidth = 8; ctx.beginPath(); for (let k = 0; k <= 20; k++) ctx.lineTo(-90 + k * 9, 50 + Math.sin(k * 0.6 - t * 6) * 8); ctx.stroke(); }
    ctx.fillStyle = on ? C.ink : '#e8edf5'; ctx.font = `700 44px ${ANTON}`; ctx.textAlign = 'center'; ctx.fillText(n, 0, 95);
    if (cue && cue !== 'eel' && t >= CUE[cue]) { const u = clamp((t - CUE[cue]) / 0.15); ctx.strokeStyle = C.red; ctx.lineWidth = 14; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-90, -90); ctx.lineTo(-90 + 180 * u, -90 + 180 * u); ctx.moveTo(90, -90); ctx.lineTo(90 - 180 * u, -90 + 180 * u); ctx.stroke(); }
    ctx.restore(); });
  ctx.restore(); label('200+ ПРОБ · ЛОХ-НЕСС · 2018', 90, 410, a.a * out);
}
function giantEel(t) {
  const a = smooth(ST[8] - 0.1, ST[8] + 0.3, t); if (a <= 0) return; ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = 'rgba(6,10,18,.75)'; ctx.fillRect(0, 0, W, H);
  const gl = ctx.createRadialGradient(540, 860, 40, 540, 860, 600); gl.addColorStop(0, 'rgba(90,120,170,.35)'); gl.addColorStop(1, 'rgba(90,120,170,0)'); ctx.fillStyle = gl; ctx.fillRect(0, 300, W, 1200);
  const x0 = mix(1150, -1000, clamp((t - ST[8]) / (EN[8] - ST[8] + 1.4)));
  ctx.fillStyle = '#04070c'; ctx.strokeStyle = 'rgba(150,180,230,.5)'; ctx.lineWidth = 3; ctx.beginPath(); const top = [], bot = [];
  for (let i = 0; i <= 60; i++) { const s = i / 60, x = x0 + i * 26, y = 800 + Math.sin(i * 0.28 - t * 5) * 70 * (0.3 + s), w = 90 * (1 - s * 0.85) + 4; top.push([x, y - w]); bot.push([x, y + w]); }
  top.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); bot.reverse().forEach(([x, y]) => ctx.lineTo(x, y)); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = C.y; ctx.beginPath(); ctx.arc(x0 + 30, 780 + Math.sin(-t * 5) * 21, 11, 0, 7); ctx.fill(); ctx.restore();
  tagBox('ГИГАНТСКИЙ УГОРЬ?', 70, 330, t, ST[8] + 0.05, EN[8] + 0.4, C.red, '#fff'); stamp('НЕ ДОКАЗАНО', 640, 560, t, ST[8] + 1.0, EN[8] + 0.4, 100, -0.1);
}
function caseFile(t) {
  const show = smooth(ST[2] + 0.2, ST[2] + 0.7, t) * (1 - smooth(EN[7], EN[7] + 0.4, t)); if (show <= 0) return;
  const ex = t < ST[3] ? ['УЛИКА 1: ЗАМЕТКА В ГАЗЕТЕ', 'ИСТОЧНИК: ИНВЕРНЕСС, МАЙ 1933', 'СТАТУС: НАБЛЮДЕНИЕ', ST[2] + 0.6] : t < ST[5] ? ['УЛИКА 2: ФОТОГРАФИЯ', 'ИСТОЧНИК: ЛОХ-НЕСС, 1934', t >= CUE.hoax ? 'СТАТУС: ФЕЙК (1994)' : 'СТАТУС: ЗНАМЕНИТОЕ', ST[3]] : ['УЛИКА 3: ПРОБЫ ВОДЫ', 'ИСТОЧНИК: ЛОХ-НЕСС, 2018', t >= CUE.eel ? 'СТАТУС: ДНК УГРЯ' : 'СТАТУС: АНАЛИЗ', ST[5]];
  ctx.save(); ctx.translate(0, (1 - easeOut(show)) * 500); ctx.translate(80, 1400); ctx.rotate(-0.015);
  ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 30; ctx.fillStyle = C.manila; ctx.beginPath(); ctx.roundRect(0, 40, 940, 700, 18); ctx.fill(); ctx.beginPath(); ctx.roundRect(330, 0, 260, 70, 14); ctx.fill(); ctx.shadowColor = 'transparent';
  ctx.fillStyle = C.paper; ctx.fillRect(330, 12, 260, 34); ctx.fillStyle = C.type; ctx.font = `24px ${COURIER}`; ctx.textAlign = 'center'; ctx.fillText('ДЕЛО · НЕССИ', 460, 37); ctx.textAlign = 'left';
  ctx.fillStyle = C.paper; ctx.fillRect(40, 90, 600, 380); ctx.fillStyle = 'rgba(0,0,0,.08)'; ctx.fillRect(40, 90, 600, 6);
  const tt = t - ex[3]; ctx.fillStyle = C.type; ctx.font = `28px ${ELITE}`; ex.slice(0, 3).forEach((l, i) => { const n = Math.floor(clamp((tt - i * 0.35) * 30, 0, l.length)); ctx.fillStyle = l.includes('ФЕЙК') ? C.red : C.type; ctx.fillText(l.slice(0, n), 70, 160 + i * 56); });
  ctx.save(); ctx.translate(700, 120); ctx.rotate(0.07); ctx.fillStyle = '#f4f1e8'; ctx.fillRect(0, 0, 200, 240); ctx.fillStyle = '#1a2436'; ctx.fillRect(14, 14, 172, 170); nessieIcon(90, 150, 0.34, '#c9d6e8'); ctx.restore();
  ctx.strokeStyle = '#8c949e'; ctx.lineWidth = 7; ctx.beginPath(); ctx.roundRect(780, 90, 36, 110, 18); ctx.stroke(); ctx.restore();
}
function endCard(t) {
  const a = smooth(ST[9] - 0.2, ST[9] + 0.3, t); if (a <= 0) return; ctx.save(); ctx.globalAlpha = a;
  const pr = 1 + 0.05 * Math.sin(t * 4); ctx.save(); ctx.translate(540, 640); ctx.scale(pr, pr); ctx.fillStyle = '#0d1626'; ctx.beginPath(); ctx.arc(0, 0, 120, 0, 7); ctx.fill(); ctx.lineWidth = 12; ctx.strokeStyle = C.y; ctx.stroke(); nessieIcon(10, 46, 0.38, '#f1f4f8'); ctx.restore();
  ctx.font = `700 76px ${ANTON}`; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.fillText('БОЛЬШЕ ЗАГАДОК', 540, 860); ctx.fillStyle = C.y; ctx.fillText('НА МОЁМ КАНАЛЕ', 540, 950);
  const sub = t >= CUE.subscribe, sp = sub && t - CUE.subscribe < 0.2 ? 0.93 : 1; ctx.save(); ctx.translate(440, 1080); ctx.scale(sp, sp); rr(-225, -52, 450, 104, 52, sub ? '#3b4250' : '#e0262f'); ctx.fillStyle = '#fff'; ctx.font = `700 48px ${ANTON}`; ctx.textBaseline = 'middle'; ctx.fillText(sub ? 'ВЫ ПОДПИСАНЫ' : 'ПОДПИСАТЬСЯ', sub ? 24 : 0, 4); if (sub) { const bu = t - CUE.bell, sw = bu > 0 ? Math.sin(bu * 14) * 0.5 * Math.exp(-bu * 1.6) : 0; ctx.save(); ctx.translate(-185, 0); ctx.rotate(sw); ctx.fillStyle = bu > 0 ? C.y : '#fff'; ctx.beginPath(); ctx.moveTo(-18, 14); ctx.bezierCurveTo(-18, -4, -16, -20, 0, -20); ctx.bezierCurveTo(16, -20, 18, -4, 18, 14); ctx.lineTo(24, 20); ctx.lineTo(-24, 20); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.arc(0, 25, 5, 0, 7); ctx.fill(); ctx.restore(); } ctx.restore();
  const lk = t >= CUE.like, lp = lk && t - CUE.like < 0.2 ? 0.9 : 1; ctx.save(); ctx.translate(720, 1080); ctx.scale(lp, lp); ctx.fillStyle = lk ? C.y : '#2b3445'; ctx.beginPath(); ctx.arc(0, 0, 52, 0, 7); ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#4a5568'; ctx.stroke(); ctx.fillStyle = lk ? C.ink : '#fff'; ctx.save(); ctx.scale(0.42, 0.42); ctx.translate(-20, -20); ctx.beginPath(); ctx.moveTo(-32, 0); ctx.lineTo(-10, -45); ctx.bezierCurveTo(-4, -64, 24, -60, 18, -36); ctx.lineTo(10, -8); ctx.lineTo(56, -8); ctx.bezierCurveTo(74, -8, 78, 6, 71, 22); ctx.lineTo(61, 62); ctx.bezierCurveTo(57, 75, 49, 77, 40, 77); ctx.lineTo(-32, 77); ctx.closePath(); ctx.fill(); ctx.fillRect(-70, -8, 30, 85); ctx.restore(); ctx.restore();
  const path = [[900, 1600, ST[9]], [470, 1100, CUE.subscribe], [470, 1100, CUE.subscribe + 0.25], [730, 1105, CUE.like], [730, 1105, CUE.like + 0.3], [860, 1500, CUE.bell + 0.6]]; let px = path[0][0], py = path[0][1];
  for (let i = 0; i < path.length - 1; i++) { const [x0, y0, t0] = path[i], [x1, y1, t1] = path[i + 1]; if (t >= t0) { const u = easeOut((t - t0) / Math.max(t1 - t0, 0.01)); px = mix(x0, x1, u); py = mix(y0, y1, u); } }
  const click = [CUE.subscribe, CUE.like].some((c) => t >= c && t < c + 0.15) ? 0.85 : 1; ctx.save(); ctx.translate(px, py); ctx.scale(1.6 * click, 1.6 * click); ctx.fillStyle = '#fff'; ctx.strokeStyle = '#000'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 34); ctx.lineTo(9, 26); ctx.lineTo(15, 40); ctx.lineTo(21, 37); ctx.lineTo(15, 24); ctx.lineTo(26, 24); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  ctx.font = `44px ${COURIER}`; ctx.fillStyle = '#c9d6e8'; ctx.textAlign = 'center'; ctx.fillText('@torunoniworld', 540, 1220); ctx.restore();
}

// ---------- captions ----------
function buildPhrases(timings) {
  const WEAK = new Set(['и', 'в', 'на', 'с', 'что', 'а', 'о', 'по', 'за', 'к', 'не', 'из', 'про', 'a', 'an', 'the', 'of', 'to', 'and', 'or', 'in', 'on', 'at', 'for', 'with', 'that', 'it', 'was', 'is', 'by', 'as']); const out = [];
  timings.forEach((s) => { let chunks = [], cur = [];
    s.text.split(/\s+/).forEach((w) => { cur.push(w); const weak = WEAK.has(w.toLowerCase().replace(/[,.:;!?]/g, '')); if ((cur.length >= 3 && !weak) || cur.length >= 4 || /[,:;.!?]$/.test(w)) { chunks.push(cur); cur = []; } });
    if (cur.length) chunks.push(cur); if (chunks.length > 1 && chunks[chunks.length - 1].length === 1 && chunks[chunks.length - 2].length < 4) { const o = chunks.pop(); chunks[chunks.length - 1] = chunks[chunks.length - 1].concat(o); }
    const tot = chunks.reduce((a, c) => a + c.join(' ').length, 0); let a = s.start + LEAD;
    chunks.forEach((c) => { const d = (s.end - s.start) * c.join(' ').length / tot, wl = c.reduce((q, w) => q + w.length, 0); let wt = a; const words = c.map((w) => { const wd = d * w.length / wl, r = { w: w.toUpperCase(), a: wt, b: wt + wd }; wt += wd; return r; }); out.push({ a, b: a + d, words }); a += d; }); });
  return out;
}
function caption(t) {
  const ph = PH.find((p) => t >= p.a && t < p.b + 0.03); if (!ph || t > ST[9] - 0.1) return;
  let fs = 118; ctx.font = `700 ${fs}px ${ANTON}`; const maxW = 900, sp = ctx.measureText(' ').width; const lines = []; let cur = [], ws = 0;
  ph.words.forEach((w) => { w.mw = ctx.measureText(w.w).width; if (cur.length && ws + sp + w.mw > maxW) { lines.push(cur); cur = []; ws = 0; } ws += (cur.length ? sp : 0) + w.mw; cur.push(w); }); lines.push(cur);
  const y0 = 1150 - (lines.length - 1) * 66, u = easeOut((t - ph.a) / 0.15);
  ctx.save(); ctx.textBaseline = 'middle'; ctx.shadowColor = 'rgba(0,0,0,.7)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 4;
  lines.forEach((ln, li) => { let x = 70 - (1 - u) * 30; ln.forEach((w) => { const act = t >= w.a && t < w.b, past = t >= w.b; ctx.globalAlpha = u; ctx.fillStyle = act ? C.y : '#ffffff'; ctx.fillText(w.w, x, y0 + li * 132); x += w.mw + sp; }); });
  ctx.restore();
}

// ---------- frame ----------
function drawFrame(t) {
  sky(t);
  const sc = (() => { let k = 0; for (let i = 0; i < ST.length; i++) if (t >= ST[i] - 0.2) k = i; return k; })();
  if (sc === 0) scene0(t);
  if (sc === 1) scene1(t);
  if (sc === 2) { loch(t, 1240, 1); newspaper(t); tagBox('1933', 70, 330, t, ST[2] + 0.1, EN[2] + 0.1); }
  if (sc === 3 || sc === 4) { loch(t, 1240, 1); const fl = Math.max(0, 1 - (t - ST[3] - 0.05) / 0.35) * (t >= ST[3] ? 1 : 0), a = easeOut((t - ST[3] + 0.2) / 0.4), off = smooth(CUE.hoax - 0.3, CUE.hoax + 0.2, t);
    polaroid(t, 540 + (1 - a) * 300 - off * 900, 660, -0.04 - off * 0.4, 0.85, fl * 0.9); tagBox('ФОТО ХИРУРГА', 70, 330, t, ST[3] + 0.1, CUE.hoax - 0.1); if (t > CUE.hoax - 0.3) { toySub(t); stamp('ФЕЙК', 690, 520, t, CUE.hoax + 0.05, EN[4] + 0.3); tagBox('ПРИЗНАНИЕ 1994', 70, 330, t, CUE.hoax, EN[4] + 0.3, C.red, '#fff'); } }
  if (sc === 5) { loch(t, 1300, 1); scanner(t); tagBox('ТЕСТ ДНК', 70, 330, t, ST[5] + 0.05, EN[5] + 0.2); }
  if (sc === 6 || sc === 7) { sampleGrid(t); tagBox('НЕТ СОВПАДЕНИЙ', 70, 330, t, ST[6] + 0.05, CUE.eel - 0.05, C.red, '#fff'); tagBox('ДНК УГРЯ!', 70, 330, t, CUE.eel, EN[7] + 0.2); }
  if (sc === 8) { loch(t, 1240, 1.1); giantEel(t); }
  if (sc >= 9) { loch(t, 1500, 1); endCard(t); }
  flakesDraw(t); caseFile(t); caption(t);
  const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.75); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,8,.55)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const f = Math.max(1 - smooth(0, 0.4, t), smooth(TOTAL - 0.5, TOTAL, t)); if (f > 0) { ctx.fillStyle = `rgba(0,0,0,${f})`; ctx.fillRect(0, 0, W, H); }
  return cv.toDataURL('image/jpeg', 0.92);
}
window.init = (timings, cues) => { ST = timings.map((s) => s.start + LEAD); EN = timings.map((s) => s.end + LEAD); CUE = cues; PH = buildPhrases(timings); TOTAL = EN[EN.length - 1] + 1.2; window.TOTAL = TOTAL; return TOTAL; };
window.renderFrame = (t) => drawFrame(t);
fontsReady.then(() => { window.ready = true; }, (e) => { console.error('font load failed', e); window.ready = true; });
