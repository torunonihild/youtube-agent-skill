// Loch Ness photographic version.  node render5.js test <t...>   |   node render5.js full <workers>
// Serves scene_photo.js plus ../build/img2/*.jpg; frames go to frames5/ (git-ignored).
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = __dirname, FPS = 30, OUT = path.join(ROOT, 'frames5');
const AUD = path.join(ROOT, '..', 'build', 'audio'), IMGDIR = path.join(ROOT, '..', 'build', 'img2');
const timings = JSON.parse(fs.readFileSync(path.join(AUD, 'loch_timings.json'), 'utf8')).loch;
const cta = JSON.parse(fs.readFileSync(path.join(AUD, 'loch_cta.json'), 'utf8'));
const HTML = '<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:#000}</style></head><body><script src="/scene_photo.js"></script></body></html>';
const server = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  if (u === '/' ) { r.writeHead(200, { 'Content-Type': 'text/html' }); return r.end(HTML); }
  let f;
  if (u.startsWith('/img2/')) f = path.join(IMGDIR, path.basename(u)); else if (u === '/scene_photo.js') f = path.join(ROOT, 'scene_photo.js');
  if (!f || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': f.endsWith('.js') ? 'text/javascript' : 'image/jpeg' }); fs.createReadStream(f).pipe(r);
});
async function page(browser, port) {
  const p = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on('pageerror', (e) => console.error('PAGEERR', e.message)); p.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('404')) console.error('CONSOLE', m.text()); });
  await p.goto(`http://127.0.0.1:${port}/`); await p.waitForFunction('window.ready === true', null, { timeout: 120000 });
  const total = await p.evaluate(([t, c]) => window.init(t, c), [timings, cta]); return { p, total };
}
(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r)); const port = server.address().port;
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const mode = process.argv[2];
  if (mode === 'test') {
    const { p, total } = await page(browser, port); console.log('total', total);
    for (const t of process.argv.slice(3).map(Number)) {
      const s = Date.now(); const d = await p.evaluate((x) => window.renderFrame(x), t);
      fs.writeFileSync(path.join(OUT, `test_${t}.jpg`), Buffer.from(d.split(',')[1], 'base64')); console.log('t', t, (Date.now() - s) + 'ms');
    }
  } else {
    const nw = Number(process.argv[3] || 3); const probe = await page(browser, port); const total = probe.total; await probe.p.close();
    const N = Math.ceil(total * FPS); console.log('frames', N, 'workers', nw); let next = 0, done = 0; const t0 = Date.now();
    const worker = async () => {
      const { p } = await page(browser, port);
      while (true) {
        const i = next++; if (i >= N) break; const f = path.join(OUT, `f_${String(i).padStart(5, '0')}.jpg`);
        if (fs.existsSync(f)) { done++; continue; }
        const d = await p.evaluate((x) => window.renderFrame(x), i / FPS); fs.writeFileSync(f, Buffer.from(d.split(',')[1], 'base64')); done++;
        if (done % 100 === 0) console.log(`${done}/${N} ${((Date.now() - t0) / 1000).toFixed(0)}s`);
      }
    };
    await Promise.all(Array.from({ length: nw }, worker)); console.log('done', N);
  }
  await browser.close(); server.close();
})();
