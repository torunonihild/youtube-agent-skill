// Loch Ness episode.  node render3.js test <t...>   |   node render3.js full <workers>
// Frames go to frames3/ (git-ignored).
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = __dirname, FPS = 30, OUT = path.join(ROOT, 'frames3');
const AUD = path.join(ROOT, '..', 'build', 'audio');
const timings = JSON.parse(fs.readFileSync(path.join(AUD, 'loch_timings.json'), 'utf8')).loch;
const cta = JSON.parse(fs.readFileSync(path.join(AUD, 'loch_cta.json'), 'utf8'));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const server = http.createServer((q, r) => {
  const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index3.html'));
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
async function page(browser, port) {
  const p = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on('pageerror', (e) => console.error('PAGEERR', e.message)); p.on('console', (m) => { if (m.type() === 'error') console.error('CONSOLE', m.text()); });
  await p.goto(`http://127.0.0.1:${port}/index3.html`); await p.waitForFunction('window.ready === true', null, { timeout: 120000 });
  const total = await p.evaluate(([t, c]) => window.init(t, c), [timings, cta]); return { p, total };
}
(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r)); const port = server.address().port;
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });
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
        if (done % 50 === 0) console.log(`${done}/${N} ${((Date.now() - t0) / 1000).toFixed(0)}s`);
      }
    };
    await Promise.all(Array.from({ length: nw }, worker)); console.log('done', N);
  }
  await browser.close(); server.close();
})();
