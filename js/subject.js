// Finds what a shot is about, so words can go behind it: people, with a small model that runs in the browser,
// and the line where the sky ends. A mask is { all, person, box, kind }: canvases whose alpha is the subject, the
// size of the picture they came from (360 wide at most), and the box around it in shares of the picture.
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const base = new URL('../vendor/selfie/', import.meta.url).href;

let model; // loaded the first time a clip needs it. null when this browser cannot run it: skylines still work.
const load = () => model ||= (async () => {
  try {
    await new Promise((r, j) => { const s = document.createElement('script'); s.src = base + 'selfie_segmentation.js'; s.onload = r; s.onerror = () => j(new Error('not loaded')); document.head.append(s); });
    const m = new window.SelfieSegmentation({ locateFile: f => base + f }); m.setOptions({ modelSelection: 0, selfieMode: false }); let got = null; m.onResults(r => got?.(r.segmentationMask));
    const ask = img => new Promise((r, j) => { const k = setTimeout(() => j(new Error('slow')), 15000); got = x => { clearTimeout(k); r(x); }; m.send({ image: img }).catch(e => { clearTimeout(k); j(e); }); });
    await ask(mk(64, 64)); return ask;
  } catch (e) { console.warn('no people finder', e); return null; }
})();

// The row, in each column, where the sky stops. null when the top of the picture is not sky.
function skyline(d, w, h) {
  const r = new Float32Array(w), px = (x, y) => { const i = (y * w + x) * 4; return [d[i], d[i + 1], d[i + 2]]; }; let bright = 0;
  for (let x = 0; x < w; x++) {
    let [a, b, c] = px(x, 0), y = 1; bright += (a * .3 + b * .59 + c * .11) / w;
    for (let bad = 0; y < h && bad < 2; y++) { const [p, q, s] = px(x, y), off = Math.abs(p - a) + Math.abs(q - b) + Math.abs(s - c), dark = (a + b + c) - (p + q + s); if (off > 46 || dark > 34) bad++; else { bad = 0; a += (p - a) * .3; b += (q - b) * .3; c += (s - c) * .3; } }
    r[x] = y >= h ? h : y - 2;
  }
  const s = r.map((_, x) => { const k = []; for (let i = -2; i <= 2; i++) k.push(r[Math.max(0, Math.min(w - 1, x + i))]); return k.sort((a, b) => a - b)[2]; }), list = [...s].sort((a, b) => a - b), mid = list[w >> 1] / h;
  const ragged = s.reduce((n, v, x) => n + (x && Math.abs(v - s[x - 1]) > h * .12 ? 1 : 0), 0) / w;
  return bright < 70 || mid < .1 || mid > .8 || list[w >> 3] < h * .04 || ragged > .1 ? null : s;
}

async function find(src, sw, sh, was) {
  const w = Math.min(360, sw), h = Math.max(1, Math.round(w * sh / sw)), pic = mk(w, h), p = pic.getContext('2d', { willReadFrequently: true }); p.drawImage(src, 0, 0, w, h);
  let person = null; const ask = await load();
  if (ask) try {
    const m = mk(w, h), c = m.getContext('2d', { willReadFrequently: true }); c.drawImage(await ask(pic), 0, 0, w, h); const im = c.getImageData(0, 0, w, h), d = im.data; let n = 0;
    for (let i = 3; i < d.length; i += 4) { const a = Math.max(0, Math.min(1, (d[i] / 255 - .5) * 3.2 + .45)); d[i] = a * 255; n += a; } // firmer edges than the model gives
    if (n / (w * h) > .025 && n / (w * h) < .9) { c.putImageData(im, 0, 0); person = m; }
  } catch (e) { console.warn('people finder stopped', e); }
  const sm = mk(120, Math.round(120 * h / w)), q = sm.getContext('2d', { willReadFrequently: true }); q.imageSmoothingQuality = 'high'; q.drawImage(pic, 0, 0, sm.width, sm.height);
  let line = skyline(q.getImageData(0, 0, sm.width, sm.height).data, sm.width, sm.height); if (line) { line = line.map(v => v / sm.height); if (was?.line) line = line.map((v, i) => Math.abs(v - was.line[i]) < .06 ? was.line[i] * .7 + v * .3 : v); } // steady from frame to frame
  if (!person && !line) return { all: null, person: null };
  const all = mk(w, h), c = all.getContext('2d', { willReadFrequently: true });
  if (line) { c.beginPath(); c.moveTo(0, h); line.forEach((v, i) => c.lineTo(i / (line.length - 1) * w, v * h)); c.lineTo(w, h); c.fill(); }
  if (person) c.drawImage(person, 0, 0);
  return { all, person, line, kind: person ? 'person' : 'sky', box: boxOf(person || all) };
}
export function boxOf(cv) {
  const s = mk(48, 64), c = s.getContext('2d', { willReadFrequently: true }); c.drawImage(cv, 0, 0, 48, 64); const d = c.getImageData(0, 0, 48, 64).data; let x0 = 48, y0 = 64, x1 = 0, y1 = 0;
  for (let y = 0; y < 64; y++) { let n = 0; for (let x = 0; x < 48; x++) if (d[(y * 48 + x) * 4 + 3] > 128) { n++; x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); } if (n > 1) { y0 = Math.min(y0, y); y1 = y + 1; } }
  return x1 > x0 && y1 > y0 ? [x0 / 48, y0 / 64, x1 / 48, y1 / 64] : [0, 0, 1, 1];
}

// One picture at a time: the model keeps a single answer.
let line = Promise.resolve(), waiting = 0;
const queue = fn => { const r = line.then(fn); line = r.catch(() => { }); return r; };
export const maskNow = (src, w, h, was) => queue(() => find(src, w, h, was));
// A photo needs one mask, kept with it.
export const photoMask = clip => clip.mask ||= maskNow(clip.view, clip.view.width, clip.view.height).then(m => (clip.cutout = m), () => (clip.cutout = { all: null, person: null }));
// For the preview: start on this frame if nothing else is being worked on, and use the newest answer meanwhile.
export function maskSoon(shot, v, w, h) {
  if (waiting || shot.asking) return; waiting++; shot.asking = true;
  const c = mk(Math.min(360, w), Math.round(Math.min(360, w) * h / w)); c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
  maskNow(c, c.width, c.height, shot.mask).then(m => { shot.mask = m; }, () => { }).finally(() => { waiting--; shot.asking = false; });
}
