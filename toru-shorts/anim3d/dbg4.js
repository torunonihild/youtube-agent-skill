const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=__dirname, AUD=path.join(ROOT,'..','build','audio');
const timings=JSON.parse(fs.readFileSync(path.join(AUD,'loch_timings.json'))).loch, cta=JSON.parse(fs.readFileSync(path.join(AUD,'loch_cta.json')));
const server=http.createServer((q,r)=>{const f=path.join(ROOT,q.url.split('?')[0].replace(/^\/$/,'/index4.html'));if(!fs.existsSync(f)){r.writeHead(404);return r.end();}r.writeHead(200,{'Content-Type':f.endsWith('.html')?'text/html':'text/javascript'});fs.createReadStream(f).pipe(r);});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});
await p.goto(`http://127.0.0.1:${server.address().port}/index4.html`);await p.waitForFunction('window.ready===true');await p.evaluate(([t,c])=>window.init(t,c),[timings,cta]);
for(const t of [2,9,25]){console.log(t, await p.evaluate((x)=>{try{window.renderFrame(x);return 'ok'}catch(e){return e.stack.split('\n').slice(0,6).join(' | ')}},t));}
await b.close();server.close();})();
