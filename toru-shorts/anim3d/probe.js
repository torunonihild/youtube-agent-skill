const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-webgl'] });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  const r = await p.evaluate(() => { const c=document.createElement('canvas'); const g=c.getContext('webgl2'); if(!g) return 'no webgl2'; const d=g.getExtension('WEBGL_debug_renderer_info'); return g.getParameter(d?d.UNMASKED_RENDERER_WEBGL:g.RENDERER); });
  console.log('renderer:', r);
  await b.close();
})();
