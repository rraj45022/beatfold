// Usage: node test/phone.cjs <folder of .mp4 clips> [decoders, 3] [seconds, 15]
// Refuses every video past the limit, counting <video> elements and WebCodecs decoders together, as phones do.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), root = path.join(__dirname, '..'), dir = process.argv[2], MAX = +(process.argv[3] || 3), len = process.argv[4] || 15;
const srv = http.createServer((q, r) => { const f = path.join(root, q.url === '/' ? 'index.html' : q.url.split('?')[0]); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(0);
(async () => {
  const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage(), files = fs.readdirSync(dir).filter(f => f.endsWith('.mp4')).slice(0, 8).map(f => path.join(dir, f));
  await p.addInitScript(MAX => {
    const live = new Set(), d = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'src'), full = x => live.size >= MAX && !live.has(x), ra = Element.prototype.removeAttribute, VD = VideoDecoder;
    Object.defineProperty(HTMLMediaElement.prototype, 'src', { get() { return d.get.call(this); }, set(v) { if (this instanceof HTMLVideoElement) { if (full(this)) return void setTimeout(() => this.dispatchEvent(new Event('error')), 30); live.add(this); } d.set.call(this, v); } });
    Element.prototype.removeAttribute = function (n) { if (n === 'src') setTimeout(() => live.delete(this), 60); return ra.call(this, n); };
    window.VideoDecoder = class extends VD { configure(x) { if (full(this)) throw new DOMException('no decoder', 'OperationError'); live.add(this); super.configure(x); } close() { live.delete(this); super.close(); } };
  }, MAX);
  await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => window.beatfold?.project); await p.setInputFiles('#remix-files', files); await p.waitForFunction(() => !document.getElementById('wait').open && (beatfold.st.clips.length || !document.getElementById('clipmsg').hidden), null, { timeout: 120000 });
  const got = await p.evaluate(() => ({ opened: beatfold.st.clips.length, scanned: beatfold.st.clips.filter(c => c.scan).length, message: document.getElementById('clipmsg').textContent }));
  await p.click('#step-song'); await p.check('#len' + len, { force: true }); await p.click('#export'); await p.waitForFunction(() => !document.getElementById('done').hidden || !document.getElementById('msg').hidden, null, { timeout: 240000 });
  const made = await p.evaluate(() => !document.getElementById('done').hidden), ok = got.opened === files.length && got.scanned === files.length && made; console.log(ok ? 'ok  ' : 'FAIL', MAX, 'decoders', got, 'video made:', made);
  await b.close(); srv.close(); process.exit(ok ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
