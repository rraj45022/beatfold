// Usage: node test/scan.cjs <folder of 8 s .mp4 clips that are only good between 3 s and 5 s>
// Make one from any steady clip with ffmpeg: crop it with a fast sin() offset before 2.9 s, and add eq=brightness=-0.75 or gblur=sigma=14 from 5.1 s.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), dir = process.argv[2], root = path.join(__dirname, '..');
const srv = http.createServer((q, r) => { const f = q.url.startsWith('/m/') ? path.join(dir, path.basename(q.url)) : path.join(root, q.url === '/' ? 'index.html' : q.url.split('?')[0]); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(0);
(async () => {
  const b = await chromium.launch(), p = await b.newPage(); await p.goto(`http://localhost:${srv.address().port}/`); let bad = 0;
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.mp4'))) { const at = await p.evaluate(async f => { const S = await import('/js/scan.js'), r = await S.scanVideo(await (await fetch('/m/' + f)).blob()); return r.scan && S.bestIn({ dur: 8, scan: r.scan }, 1); }, f), ok = at !== null && at >= 2.9 && at <= 4.1; if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', f, at); }
  await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
