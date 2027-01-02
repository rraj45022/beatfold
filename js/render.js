// Drawing kit shared by every template. The stage is 1080 x 1920 unless another shape is chosen.
// W and H follow the project being built or drawn, so scenes that use them fill any shape.
import { bestIn } from './scan.js';
import { fitFrame, fitStill, fitMark } from './fit.js';
import { maskNow, maskSoon, photoMask, boxOf } from './subject.js';
export let W = 1080, H = 1920;
export const shapes = { tall: [1080, 1920], wide: [1920, 1080], square: [1080, 1080], feed: [1080, 1350] };
const stage = ([w, h]) => { W = w; H = h; };
export const tall = () => W / H < .65, wide = () => W > H * 1.2, vy = y => y * H / 1920; // vy: a height on the upright stage, scaled to this one
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const out = (x, p = 4) => 1 - (1 - clamp(x)) ** p;          // fast start, soft landing
export const inout = x => (x = clamp(x), x < .5 ? 8 * x ** 4 : 1 - (-2 * x + 2) ** 4 / 2);
export const back = x => { x = clamp(x) - 1; return 1 + 2.7 * x ** 3 + 1.7 * x * x; }; // overshoots a little
export const hash = i => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5453; return s - Math.floor(s); };
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

export const words = s => String(s).split(/[,\n]/).map(x => x.trim()).filter(Boolean);
export const lum = h => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255); return .3 * r + .59 * g + .11 * b; };
export const on = h => lum(h) > .55 ? '#141013' : '#ffffff';

// Small stills of every clip, for scenes that show many pictures at once. Videos give several moments each.
const kept = new WeakMap(), drawn = new Map();
const fitTo = (src, max) => { if (Math.max(src.width, src.height) <= max) return src; const w = src.width, h = src.height, k = Math.min(1, max / Math.max(w, h)), c = mk(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, c.width, c.height); return c; };
export function stills(clips) {
  const all = clips.map((clip, of) => {
    const bank = clip.kind === 'demo' ? drawn : kept, key = clip.kind === 'demo' ? clip.id : clip; const set = fitMark(clip), had = bank.get(key); if (had?.set === set) return had.map(s => ({ ...s, of }));
    const src = clip.kind === 'image' ? [clip.view] : clip.kind === 'video' ? [clip.poster, ...(clip.frames || [])] : [1, 3.4, 5.8].map(t => { const c = mk(clip.w * 1.5, clip.h * 1.5), x = c.getContext('2d'); x.scale(1.5, 1.5); clip.draw(x, t); return c; });
    const r = src.filter(Boolean).map(s => fitStill(s, clip.fit)).map(s => ({ big: fitTo(s, 1100), sm: fitTo(s, 220) })); r.set = set; bank.set(key, r); return r.map(s => ({ ...s, of }));
  }), out = [];
  for (let i = 0; i < 8; i++) for (const a of all) if (a[i]) out.push(a[i]); // different clips next to each other
  return out;
}

let grainTile;
function grain() {
  if (grainTile) return grainTile;
  grainTile = mk(256, 256); const c = grainTile.getContext('2d'), d = c.createImageData(256, 256);
  for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = 60 + Math.random() * 135; d.data[i + 3] = 255; }
  c.putImageData(d, 0, 0); return grainTile;
}

// With many clips one shot shows several in turn, changing on the beat. This finds the current one.
const part = (shot, t) => { if (!shot.parts) return shot; let r = shot.parts[0]; for (const p of shot.parts) if (t >= p.t0 - 1e-6) r = p; return r; };

// While a frame is drawn inside record(), every string and every clip on it is noted with its place, as shares of the picture.
let REC = null;
const spotOf = (c, x0, y0, x1, y1) => { const m = c.getTransform(), { width: w, height: h } = c.canvas; return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => [(m.a * x + m.c * y + m.e) / w, (m.b * x + m.d * y + m.f) / h]); };
export function record(kit, draw) {
  const P = CanvasRenderingContext2D.prototype, { fillText, drawImage } = P, r = { texts: [], pics: [], subjects: new Map() }, mine = c => c.canvas.width === kit.cv.width && c.canvas.height === kit.cv.height; REC = r;
  P.fillText = function (s, x, y, ...o) { fillText.call(this, s, x, y, ...o); if (kit.deco || !mine(this) || !String(s).trim()) return; const m = this.measureText(s), q = spotOf(this, x - m.actualBoundingBoxLeft, y - m.actualBoundingBoxAscent, x + m.actualBoundingBoxRight, y + m.actualBoundingBoxDescent), X = q.map(p => p[0]), Y = q.map(p => p[1]); r.texts.push({ s: String(s), whole: kit.whole, field: kit.field, voice: kit.voiced, a: this.globalAlpha * (kit.seen ?? 1), box: [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)] }); };
  P.drawImage = function (src, ...o) { drawImage.call(this, src, ...o); const s = r.subjects.get(src); if (s && o.length === 4 && mine(this)) { const [x, y, w, h] = o, b = s.box; r.pics.push({ clip: s.clip, a: this.globalAlpha, q: spotOf(this, x + b[0] * w, y + b[1] * h, x + b[2] * w, y + b[3] * h) }); } };
  try { draw(); } finally { P.fillText = fillText; P.drawImage = drawImage; REC = null; } return r;
}
export class Kit {
  constructor(canvas) { this.cv = canvas; this.c = canvas.getContext('2d', { alpha: false }); this.tmp = {}; }
  // Draws the words of s, or part of them. seen: how much of them has been uncovered so far. field: the box they were typed in, when s is not the same as what was typed.
  says(s, fn, seen = 1, field) { const was = [this.whole, this.seen, this.field]; this.whole ??= s; this.seen = (this.seen ?? 1) * clamp(seen); this.field ??= field; try { return fn(); } finally { [this.whole, this.seen, this.field] = was; } }
  see(clip, x, y, w, h, a = 1) { const c = this.c; if (REC && clip && c.canvas.width === this.cv.width && c.canvas.height === this.cv.height) REC.pics.push({ clip, a: c.globalAlpha * a, q: spotOf(c, x, y, x + w, y + h) }); }
  layer(name) { // scratch canvas at the output size
    const { width: w, height: h } = this.cv; let l = this.tmp[name];
    if (!l || l.width !== w || l.height !== h) { l = this.tmp[name] = mk(w, h); }
    const c = l.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.clearRect(0, 0, w, h);
    c.setTransform(w / W, 0, 0, h / H, 0, 0); return c;
  }
  draw(project, t, frame) {
    stage(project.size); const { c, cv } = this; this.clips = project.clips; this.t = t; this.g = project.grid; this.frame = (s, at) => fitFrame(frame(s, at), s, at, Math.max(cv.width, cv.height) * 1.3);
    c.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
    const p = this.g.pos(t); this.p = p; this.hit = Math.exp(-(t - this.g.at(Math.floor(p))) * 9); // 1 on the beat, then decays
    this.said = this.saying(project, t);
    for (const s of project.scenes) if (p >= s.from && p < s.to) { c.save(); s.draw(this, p - s.from, s.to - s.from); c.restore(); }
    const v = project.voice, u = v && t - v.at;
    if (v && u >= 0 && project.tpl.caption) { const ph = v.phrases.findLast(x => u >= x[0].a - .06); if (ph && u < ph.end) { this.voiced = true; c.save(); const mid = project.tpl.middle; this.at(mid ? [0, 760, 1080, 400] : [0, 1190, 1080, 430], [0, .62, 1, .36], mid ? [0, .3, 1, .4] : [0, .6, 1, .38], () => project.tpl.caption(this, ph, ph.findLastIndex(w => u >= w.a - .06), u, project.accent, v.phrases.indexOf(ph))); c.restore(); this.voiced = false; } }
  }
  // The phrase being spoken, for templates that build their scenes around it: its words, and how long ago each was said.
  saying(project, t) { const v = project.voice; if (!v) return null; const u = t - v.at, ph = v.phrases.findLast(x => u >= x[0].a - .06); return ph && u < ph.end ? { words: ph.map(w => w.w), ago: ph.map(w => u - w.a + .06), n: v.phrases.indexOf(ph) } : { words: [], ago: [], n: -1 }; }
  // Draws fn, laid out for the upright stage, so that its box d = [x, y, w, h] fits a box of a wide or a squarer stage (shares of the stage).
  at(d, w, other, fn) {
    if (tall()) return fn(); const was = [W, H], c = this.c, b = wide() ? w : other, s = Math.min(b[2] * W / d[2], b[3] * H / d[3]); c.save(); c.translate(b[0] * W + (b[2] * W - d[2] * s) / 2, b[1] * H + (b[3] * H - d[3] * s) / 2); c.scale(s, s); c.translate(-d[0], -d[1]); stage(shapes.tall);
    try { return fn(); } finally { stage(was); c.restore(); }
  }
  // Kinetic type: every line fills the width, and share[] says how tall each one is.
  stretch(L, ...a) { return this.says(L.join(' '), () => this.stretch1(L, ...a)); }
  stretch1(L, x, y, w, h, font, col, share, o = {}) {
    const c = o.ctx || this.c, gap = o.gap ?? 24, tot = share.reduce((a, b) => a + b, 0) || 1, H1 = h - gap * (L.length - 1); let yy = y; c.save(); c.font = font.replace('$', 200); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillStyle = col;
    L.forEach((s, i) => { const m = c.measureText(s), hh = H1 * share[i] / tot; if (hh > 2) { c.save(); c.translate(x, yy + hh); c.scale(w / Math.max(1, m.actualBoundingBoxRight + m.actualBoundingBoxLeft), hh / Math.max(1, m.actualBoundingBoxAscent)); c.fillText(s, m.actualBoundingBoxLeft, 0); c.restore(); } yy += hh + gap; }); c.restore();
  }
  // The clip as a printed halftone: one ink, one paper.
  dots(shot, ink, paper, step = 24, z = 1.15) {
    shot = part(shot, this.t); this.see(shot.clip, 0, 0, W, H); const f = this.frame(shot, this.t), c = this.c, nx = Math.ceil(W / step) + 1, ny = Math.ceil(H / step) + 1; this.fill(paper); if (!f) return; let s = this.tmp.dot; if (!s || s.width !== nx) { s = this.tmp.dot = mk(nx, ny); s.getContext('2d', { willReadFrequently: true }); }
    const q = s.getContext('2d'), k = Math.max(nx / f.w, ny / f.h) * z; q.drawImage(f.src, (nx - f.w * k) / 2, (ny - f.h * k) / 2, f.w * k, f.h * k); const d = q.getImageData(0, 0, nx, ny).data; let lo = 1, hi = 0; for (let i = 0; i < d.length; i += 4) { const l = (d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11) / 255; lo = Math.min(lo, l); hi = Math.max(hi, l); } hi = Math.max(hi, lo + .15); c.fillStyle = ink; c.beginPath();
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const i = (y * nx + x) * 4, l = (((d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11) / 255 - lo) / (hi - lo)) ** .6, r = step * .74 * Math.sqrt(clamp(1.08 - l * 1.15)); if (r > 1) { const X = x * step + (y % 2) * step / 2 - step / 2, Y = y * step; c.moveTo(X + r, Y); c.arc(X, Y, r, 0, 6.3); } } c.fill();
  }
  // A picture broken into triangles that fly apart as e goes 0 to 1.
  shards(shot, e, o = {}) {
    if (e >= 1) return; const main = this.c; this.c = this.layer('shard'); this.img(shot, 0, 0, W, H, o); this.c = main; const c = main, nx = wide() ? 7 : 4, ny = tall() ? 7 : wide() ? 4 : 5, pt = (i, j) => [i / nx * W + (i % nx ? (hash(i * 31 + j) - .5) * 210 : 0), j / ny * H + (j % ny ? (hash(i * 17 + j * 5 + 9) - .5) * 210 : 0)];
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) for (const T of [[pt(i, j), pt(i + 1, j), pt(i, j + 1)], [pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1)]]) {
      const x = (T[0][0] + T[1][0] + T[2][0]) / 3, y = (T[0][1] + T[1][1] + T[2][1]) / 3, h = hash(x + y), g = Math.max(0, e), d = g * (700 + 1100 * h); c.save(); c.translate(x + (x - W / 2) / (W / 2) * d, y + (y - H / 2) / (H / 2) * d + 900 * g * g); c.rotate((h - .5) * 7 * g); const z = 1 + g * (h > .6 ? 1.6 : -.5); c.scale(z, z); c.translate(-x, -y);
      c.beginPath(); T.forEach(p => c.lineTo(p[0], p[1])); c.closePath(); c.save(); c.clip(); c.drawImage(this.tmp.shard, 0, 0, W, H); if (g) { c.fillStyle = h > .5 ? '#ffffff' : '#000000'; c.globalAlpha = .28 * clamp(g * 4) * h; c.fillRect(0, 0, W, H); } c.restore(); if (o.crack) { c.strokeStyle = '#fff'; c.globalAlpha = o.crack; c.lineWidth = 3; c.stroke(); } c.restore();
    }
  }
  fill(col, a = 1, mode = 'source-over', x = 0, y = 0, w = W, h = H) { const c = this.c; c.save(); c.globalAlpha *= a; c.globalCompositeOperation = mode; c.fillStyle = col; c.fillRect(x, y, w, h); c.restore(); }
  size(shot, f, w, h, o) { // how large a clip is drawn in a box
    const k = clamp((this.t - shot.t0) / (shot.t1 - shot.t0)), z = (o.z ?? 1) * (shot.clip.kind === 'image' ? 1.02 + .1 * k : 1), fit = Math.min(w / f.w, h / f.h), fill = Math.max(w / f.w, h / f.h), loose = !tall() && !o.full && w > 300 && fit / fill < .5;
    return { loose, s: (loose ? Math.min(fill, fit * 1.25) : fill) * z };
  }
  // Only the subject of a clip, on nothing: { src, w, h, box, kind }, or null if it has none. person: leave out the land below
  // the sky. ring: a paper edge that wide (stage units at scale 1). mono, tint and punch as in img().
  subject(shot, o = {}) {
    shot = part(shot, this.t); const f = this.frame(shot, this.t); if (!f) return null;
    const m = f.front || (o.person && f.mask?.person) || f.mask?.all; if (!m) return null;
    const k = Math.min(1, Math.max(this.cv.width, this.cv.height) * 1.1 / Math.max(f.w, f.h)), w = Math.max(2, Math.round(f.w * k)), h = Math.max(2, Math.round(f.h * k)), name = 'cut' + (o.key || ''); let l = this.tmp[name]; if (!l || l.width !== w || l.height !== h) l = this.tmp[name] = mk(w, h);
    const c = l.getContext('2d'); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.clearRect(0, 0, w, h); c.imageSmoothingQuality = 'high'; c.drawImage(f.src, 0, 0, w, h);
    if (o.punch) { c.globalAlpha = o.punch; c.globalCompositeOperation = 'soft-light'; c.drawImage(f.src, 0, 0, w, h); c.globalAlpha = 1; }
    if (o.mono) { c.globalCompositeOperation = 'saturation'; c.fillStyle = '#808080'; c.fillRect(0, 0, w, h); }
    if (o.tint) { c.globalCompositeOperation = o.tint[1]; c.globalAlpha = o.tint[2] ?? 1; c.fillStyle = o.tint[0]; c.fillRect(0, 0, w, h); c.globalAlpha = 1; }
    c.globalCompositeOperation = 'destination-in'; c.drawImage(m, 0, 0, w, h); c.globalCompositeOperation = 'source-over';
    if (o.ring) { let r = this.tmp.ring; const rw = Math.min(w, 420), rh = Math.round(rw * h / w), d = o.ring * rw / W; if (!r || r.width !== rw || r.height !== rh) r = this.tmp.ring = mk(rw, rh); const q = r.getContext('2d'); q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, rw, rh); for (let i = 0; i < 18; i++) { const a = i * Math.PI / 9, z = d * (.72 + .4 * hash(i)); q.drawImage(m, Math.cos(a) * z, Math.sin(a) * z, rw, rh); } q.globalCompositeOperation = 'source-in'; q.fillStyle = o.edge || '#fffdf6'; q.fillRect(0, 0, rw, rh); c.globalCompositeOperation = 'destination-over'; c.drawImage(r, 0, 0, w, h); c.globalCompositeOperation = 'source-over'; }
    REC?.subjects.set(l, { clip: shot.clip, box: shot.box ||= f.front ? (shot.clip.box ||= boxOf(m)) : f.mask.box });
    shot.box ||= f.front ? (shot.clip.box ||= boxOf(m)) : f.mask.box; return { src: l, w: f.w, h: f.h, box: shot.box, kind: f.front ? shot.clip.land ? 'sky' : 'person' : f.mask.kind }; // the box stays put for the whole shot, so words do not jitter
  }
  // The subject drawn exactly over where img() put it with the same numbers. Gives back the subject, or null.
  cut(shot, x = 0, y = 0, w = W, h = H, o = {}) {
    const s = this.subject(shot, o); if (!s) return null; const p = part(shot, this.t), { s: k } = this.size(p, s, w, h, o), c = this.c; c.save(); c.globalAlpha *= o.a ?? 1; if (o.clip) { c.beginPath(); c.rect(x, y, w, h); c.clip(); } c.translate(x + w / 2 + (o.dx || 0), y + h / 2 + (o.dy || 0)); c.rotate(o.r || 0); if (o.flip) c.scale(-1, 1); c.drawImage(s.src, -s.w * k / 2, -s.h * k / 2, s.w * k, s.h * k); c.restore(); return s;
  }
  // Where the subject is on the stage once img() has drawn the clip with these numbers: { top, left, right, kind }, or null.
  spot(shot, x = 0, y = 0, w = W, h = H, o = {}) {
    const p = part(shot, this.t), f = this.frame(p, this.t), box = p.box || f?.mask?.box || (f?.front && (p.clip.box ||= boxOf(f.front))); if (!box || !f) return null; const { s } = this.size(p, f, w, h, { ...o, z: o.z0 ?? o.z }), X = v => x + w / 2 + (v - .5) * f.w * s, Y = v => y + h / 2 + (v - .5) * f.h * s;
    return { top: Y(box[1]), left: X(o.flip ? 1 - box[2] : box[0]), right: X(o.flip ? 1 - box[0] : box[2]), kind: f.front ? p.clip.land ? 'sky' : 'person' : f.mask?.kind };
  }
  // A clip cropped to fill a box (full: always, even when little of it shows). z zoom, dx/dy pan, r tilt, mono, punch (contrast), tint [colour, mode, alpha]
  img(shot, x = 0, y = 0, w = W, h = H, o = {}) {
    shot = part(shot, this.t); o.flip ? this.see(shot.clip, x + w, y, -w, h, o.a) : this.see(shot.clip, x, y, w, h, o.a); const f = this.frame(shot, this.t), c = this.c; c.save(); c.globalAlpha *= o.a ?? 1;
    c.beginPath(); o.rad ? c.roundRect(x, y, w, h, o.rad) : c.rect(x, y, w, h); c.clip();
    if (f) {
      const { loose, s } = this.size(shot, f, w, h, o);
      if (loose) { // an upright picture in a wide box: show nearly all of it, over a soft copy of itself
        const b = this.tmp.soft ||= mk(48, 48); const q = b.getContext('2d'); q.imageSmoothingQuality = 'high'; const cw = Math.min(f.w, f.h * w / h), ch = cw * h / w; q.drawImage(f.src, (f.w - cw) / 2, (f.h - ch) / 2, cw, ch, 0, 0, 48, 48); const b2 = this.tmp.softer ||= mk(9, 9), q2 = b2.getContext('2d'); q2.imageSmoothingQuality = 'high'; q2.drawImage(b, 0, 0, 9, 9); q.drawImage(b2, 0, 0, 48, 48); c.imageSmoothingQuality = 'high'; c.drawImage(b, x - w * .06, y - h * .06, w * 1.12, h * 1.12); c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(x, y, w, h);
      }
      const put = () => c.drawImage(f.src, -f.w * s / 2, -f.h * s / 2, f.w * s, f.h * s);
      c.save(); c.translate(x + w / 2 + (o.dx || 0), y + h / 2 + (o.dy || 0)); c.rotate(o.r || 0); if (o.flip) c.scale(-1, 1); put();
      if (o.punch) { c.globalAlpha *= o.punch; c.globalCompositeOperation = 'soft-light'; put(); } c.restore();
    } else { c.fillStyle = '#222'; c.fillRect(x, y, w, h); }
    if (o.mono) this.fill('#808080', o.mono === true ? 1 : o.mono, 'saturation', x, y, w, h);
    if (o.tint) this.fill(o.tint[0], o.tint[2] ?? 1, o.tint[1], x, y, w, h);
    c.restore();
  }
  pic(p, x, y, w, h) { // one still, cropped to fill
    this.see(this.clips?.[p.of], x, y, w, h);
    const s = Math.max(w, h) * this.cv.width / W > 200 ? p.big : p.sm, k = Math.max(w / s.width, h / s.height), sw = w / k, sh = h / k; this.c.drawImage(s, (s.width - sw) / 2, (s.height - sh) / 2, sw, sh, x, y, w, h);
  }
  copy() { const l = this.layer('copy'); l.setTransform(1, 0, 0, 1, 0, 0); l.drawImage(this.cv, 0, 0); return this.tmp.copy; }
  raw(fn) { const c = this.c; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); fn(c, this.cv.width, this.cv.height); c.restore(); }
  split(px) { // red and cyan pulled apart
    if (px < 1) return; const src = this.copy(), k = this.cv.width / W;
    const part = (n, col) => { const l = this.layer(n); l.setTransform(1, 0, 0, 1, 0, 0); l.drawImage(src, 0, 0); l.globalCompositeOperation = 'multiply'; l.fillStyle = col; l.fillRect(0, 0, src.width, src.height); return this.tmp[n]; };
    const r = part('r', '#f00'), b = part('b', '#0ff');
    this.raw((c, w, h) => { c.globalAlpha = 1; c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'lighter'; c.drawImage(r, -px * k, 0); c.drawImage(b, px * k, 0); });
  }
  streak(px, n = 6) { // sideways motion blur
    if (px < 2) return; const s = this.copy(), k = this.cv.width / W; this.raw(c => { for (let i = 1; i <= n; i++) { c.globalAlpha = 1 / (i + 1); c.drawImage(s, (i / n - .5) * px * k, 0); } });
  }
  rush(a, n = 5) { // zoom blur
    if (a < .01) return; const s = this.copy(); this.raw((c, w, h) => { for (let i = 1; i <= n; i++) { const z = 1 + a * i / n; c.globalAlpha = 1 / (i + 1); c.drawImage(s, w / 2 - w * z / 2, h / 2 - h * z / 2, w * z, h * z); } });
  }
  shake(px) { const i = Math.floor(this.t * 30); this.c.translate((hash(i) - .5) * px * 2, (hash(i + 500) - .5) * px * 2); }
  grain(a = .16) { const i = Math.floor(this.t * 24), c = this.c; c.save(); c.globalAlpha = a; c.globalCompositeOperation = 'overlay'; for (let y = -512 * hash(i); y < H; y += 512) for (let x = -512 * hash(i + 77); x < W; x += 512) c.drawImage(grain(), x, y, 512, 512); c.restore(); }
  leak(a = .5) { const c = this.c, x = W * (.5 + .7 * Math.sin(this.t * .9)), g = c.createRadialGradient(x, 200, 0, x, 200, 1100); g.addColorStop(0, '#ff8a3c'); g.addColorStop(.5, '#d6452f66'); g.addColorStop(1, '#00000000'); this.fill(g, a, 'screen'); }
  shade(a = .6) { const g = this.c.createLinearGradient(0, H * .5, 0, H); g.addColorStop(0, '#0000'); g.addColorStop(1, '#000'); this.fill(g, a); }
  text(s, ...a) { return this.says(s, () => this.text1(s, ...a)); }
  text1(s, x, y, font, px, col, o = {}) { // one line, shrunk to fit o.max
    const c = this.c; c.save(); c.font = font.replace('$', px); const w = c.measureText(s).width; if (o.max && w > o.max) c.font = font.replace('$', px * o.max / w);
    c.textAlign = o.align || 'center'; c.textBaseline = o.base || 'alphabetic'; c.fillStyle = col; c.translate(x, y); c.rotate(o.r || 0); c.scale(o.s ?? 1, o.s ?? 1); c.globalAlpha *= o.a ?? 1; c.fillText(s, 0, 0); c.restore(); return Math.min(w, o.max || w);
  }
  // Poster block: each line is stretched to the full width, the block is centred in the box.
  stack(str, ...a) { return this.says(str, () => this.stack1(str, ...a)); }
  stack1(str, x, y, w, h, font, col, o = {}) {
    const c = o.ctx || this.c, L = lines(str); c.save(); c.textBaseline = 'alphabetic'; c.textAlign = 'left';
    const rows = L.map(s => { c.font = font.replace('$', 100); const m = c.measureText(s), px = Math.min(100 * w / Math.max(1, m.width), h * (wide() ? .9 : .62) / Math.max(.4, m.actualBoundingBoxAscent / 100)); return { s, px, w: m.width * px / 100, h: m.actualBoundingBoxAscent * px / 100 }; });
    const gap = o.gap ?? 26, tot = rows.reduce((a, r) => a + r.h, 0), k = Math.min(1, (h - gap * (rows.length - 1)) / tot); let yy = y + (h - tot * k - gap * (rows.length - 1)) / 2;
    rows.forEach((r, i) => { yy += r.h * k; const e = o.reveal ? o.reveal(i, rows.length) : 1; if (e > 0) { c.save(); c.translate(x + w / 2, yy - r.h * k / 2); const z = o.reveal ? 1 + (1 - e) * .6 : 1; c.scale(z, z); c.globalAlpha *= clamp(e * 3); c.font = font.replace('$', r.px * k); c.fillStyle = col; c.fillText(r.s, -r.w * k / 2, r.h * k / 2); c.restore(); } yy += gap; });
    c.restore(); return rows.length;
  }
}
export function lines(str) {
  const flat = wide(); // fewer, longer lines on a wide stage
  const w = String(str).trim().split(/\s+/).filter(Boolean); for (let i = 0; i < w.length - 1; i++) if (w[i].length === 1 && w.length > 2) w.splice(i, 2, w[i] + ' ' + w[i + 1]); // a lone letter would fill the whole width
  if (w.length <= (flat ? 2 : 3)) return w;
  const n = flat ? Math.min(3, Math.max(2, Math.ceil(w.join(' ').length / 14))) : Math.min(5, Math.ceil(w.length / 2)), goal = w.join(' ').length / n, r = [''];
  for (const x of w) { if (r.at(-1) && r.at(-1).length + x.length / 2 > goal && r.length < n) r.push(x); else r[r.length - 1] = (r.at(-1) + ' ' + x).trim(); }
  return r;
}

// Voice-over words are grouped into phrases at pauses and full stops.
export function phrases(words) {
  const r = [[]]; for (const w of words) { const p = r.at(-1), l = p.at(-1); if (l && (/[.!?,]$/.test(l.w) || w.a - l.b > .4 || p.length >= 5)) r.push([w]); else p.push(w); }
  if (!words.length) return [];
  r.forEach((p, i) => { p.end = Math.min(p.at(-1).b + .55, r[i + 1] ? r[i + 1][0].a - .06 : 1e9); }); return r;
}
// Song plus voice, with the song pulled down while the voice speaks. Used by the preview and the export.
export function mix(ctx, dest, { song, voice, project }, when, from = 0) {
  const { grid } = project, dur = grid.dur, s = ctx.createBufferSource(), g = ctx.createGain(), nodes = [s]; s.buffer = song; s.connect(g).connect(dest); const at = t => when + t - from, low = .34;
  const v = voice && project.voice, a = v?.at, z = v && a + voice.duration, L = v?.land ? a + v.land : z, hi = v?.land ? .62 : low; // a line that lands on the drop lets the song through
  g.gain.setValueAtTime(v && from > a - .2 && from < z ? (from < L ? low : hi) : 1, when);
  if (v) { if (from < a - .2) { g.gain.setValueAtTime(1, at(a - .2)); g.gain.linearRampToValueAtTime(low, at(a)); } if (L < z && from < L - .03) { g.gain.setValueAtTime(low, at(L - .03)); g.gain.linearRampToValueAtTime(hi, at(L)); } if (from < z) { g.gain.setValueAtTime(hi, at(z)); g.gain.linearRampToValueAtTime(1, at(Math.min(z + (v.land ? .15 : .5), dur - .55))); } }
  if (from < dur - .5) g.gain.setValueAtTime(1, at(dur - .5)); g.gain.linearRampToValueAtTime(0, at(dur)); s.start(when, grid.t0 + from, dur - from);
  if (v && from < z) { const n = ctx.createBufferSource(), h = ctx.createGain(); n.buffer = voice; h.gain.value = 1.3; n.connect(h).connect(dest); n.start(at(Math.max(a, from)), Math.max(0, from - a)); nodes.push(n); } return nodes;
}

export const cutout = s => { for (const p of s.parts || [s]) p.cut = true; return s; }; // asks for the subject of a shot
export function build(tpl, clips, grid, text, accent, voice, size = shapes.tall, cue = 0) {
  stage(size);
  if (voice) text = { ...text, ...tpl.quiet }; // the template's own running text makes room for the captions
  let shots = [], scenes = [], used = new Map(), n = 0, slot = Infinity, slots = [];
  const P = {
    n: grid.n, at: x => grid.at(x), per: grid.dur / grid.n, cue, F: text, accent, clips, get pics() { return stills(clips); },
    shot(from, to, speed = 1, clip) { // clip: a chosen one, or the next in line
      if (clip) return P.one(from, to, speed, clip);
      slots.push(to >= grid.n ? 0 : to - Math.max(0, from)); const m = to >= grid.n ? 1 : Math.max(1, Math.floor((to - Math.max(0, from)) / slot + .01)); if (m === 1) return P.one(from, to, speed);
      const a = Math.max(0, from), cut = i => i === 0 ? from : i === m ? to : Math.round((a + (to - a) * i / m) * 2) / 2, parts = []; for (let i = 0; i < m; i++) parts.push(P.one(cut(i), cut(i + 1), speed)); return { parts, t0: parts[0].t0, t1: parts.at(-1).t1 };
    },
    one(from, to, speed, clip = clips[n++ % clips.length]) {
      const past = used.get(clip) || []; used.set(clip, past);
      const t0 = Math.max(0, grid.at(from)), t1 = grid.at(to), need = (t1 - t0) * speed, room = Math.max(0, clip.dur - need - .1);
      const at = clip.scan?.curve ? bestIn(clip, need, past, past.length ? 0 : clip.skip) : ((past.length * .618 + .08) % 1) * room; past.push([at, at + need]); // the best part not shown yet, or spread out if the clip was not scanned
      const s = { key: shots.length, clip, t0, t1, speed, in: at }; shots.push(s); return s;
    },
    scene(from, to, draw) { scenes.push({ from, to, draw }); }
  };
  tpl.build(P);
  if (!tpl.many && !tpl.film && clips.length > shots.length) { // more clips than shots: build again with each shot shared out, no faster than one clip a beat
    const room = z => slots.reduce((r, b) => r + Math.max(1, Math.floor(b / z + .01)), 0); slot = [4, 3, 2, 1.5].find(z => room(z) >= clips.length) || 1; shots = []; scenes = []; used = new Map(); n = 0; slots = []; tpl.build(P);
  }
  return { tpl, grid, size, clips, shown: tpl.many ? clips.length : new Set(shots.map(s => s.clip)).size, shots, scenes, accent, voice: voice && { phrases: phrases(voice.words), land: tpl.land && voice.land, at: Math.max(.1, Math.min(voice.land && tpl.land ? grid.beats[tpl.land(grid.n)] - voice.land : grid.at(4), grid.dur - voice.dur - .3)) } };
}
const srcTime = (s, t) => { const x = s.in + Math.max(0, t - s.t0) * s.speed, d = s.clip.dur; if (s.hold && isFinite(d)) return Math.min(x, Math.max(0, d - .06)); return isFinite(d) && d > 0 ? x % d : x; };

// ---- frame sources: live preview ----
const few = matchMedia('(pointer: coarse)').matches; // phones can only decode a few videos at once
export class Live {
  constructor(res = 360) { this.res = res; this.els = new Map(); this.demo = new Map(); this.free = []; this.playing = false; }
  // The words changed but the shots did not: keep the videos that are already open.
  adopt(old, now) { const a = old?.shots, b = now.shots; if (!a || a.length !== b.length || a.some((s, i) => s.clip !== b[i].clip || Math.abs(s.in - b[i].in) > .001 || Math.abs(s.t0 - b[i].t0) > .001)) return this.drop(); for (const [s, v] of [...this.els]) { const i = a.indexOf(s); this.els.delete(s); b[i].mask = s.mask; b[i].box = s.box; this.els.set(b[i], v); } }
  still(s, t) {
    const { clip } = s;
    if (clip.kind === 'image') { if (s.cut) photoMask(clip); return { src: clip.view, w: clip.view.width, h: clip.view.height, mask: s.cut && clip.cutout }; }
    let d = this.demo.get(clip.id); if (!d) { d = mk(this.res, Math.round(this.res * clip.h / clip.w)); this.demo.set(clip.id, d); }
    const c = d.getContext('2d'), k = this.res / clip.w; c.setTransform(k, 0, 0, k, 0, 0); clip.draw(c, srcTime(s, t)); if (!s.cut || !clip.front) return { src: d, w: d.width, h: d.height };
    let e = this.demo.get(clip.id + '/front'); if (!e) { e = mk(d.width, d.height); this.demo.set(clip.id + '/front', e); } const q = e.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, e.width, e.height); q.setTransform(k, 0, 0, k, 0, 0); clip.front(q, srcTime(s, t)); return { src: d, w: d.width, h: d.height, front: e };
  }
  sync(project, t, playing) { // get the video elements that are about to be needed in place
    const want = project.shots.filter(s => s.clip.kind === 'video' && t > s.t0 - (few ? .7 : 1.1) && t < s.t1 + .02).slice(0, few ? 3 : 8);
    for (const [s, v] of this.els) if (!want.includes(s)) { v.pause(); this.els.delete(s); this.free.push(v); }
    for (const s of want) {
      let v = this.els.get(s);
      if (!v) {
        const i = this.free.findIndex(f => f.dataset.id === s.clip.id); v = i >= 0 ? this.free.splice(i, 1)[0] : null;
        if (!v) { while (this.free.length && (few ? this.els.size + this.free.length >= 3 : this.free.length > 3)) { const o = this.free.shift(); o.removeAttribute('src'); o.load(); } v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = s.clip.url; v.dataset.id = s.clip.id; }
        v.currentTime = srcTime(s, t); this.els.set(s, v);
      }
      const on = playing && t >= s.t0, goal = srcTime(s, t);
      if (on) { v.playbackRate = s.speed; if (v.paused) v.play().catch(() => {}); if (!v.seeking && Math.abs(v.currentTime - goal) > .3) v.currentTime = goal; }
      else { if (!v.paused) v.pause(); if (!v.seeking && Math.abs(v.currentTime - goal) > .04) v.currentTime = goal; }
    }
  }
  frame = (s, t) => {
    if (s.clip.kind !== 'video') return this.still(s, t);
    const v = this.els.get(s); if (v && v.readyState >= 2 && v.videoWidth) { if (s.cut && !v.seeking) maskSoon(s, v, v.videoWidth, v.videoHeight); return { src: v, w: v.videoWidth, h: v.videoHeight, mask: s.mask }; }
    return s.clip.poster && { src: s.clip.poster, w: s.clip.poster.width, h: s.clip.poster.height };
  };
  drop() { for (const v of [...this.els.values(), ...this.free]) { v.pause(); v.removeAttribute('src'); v.load(); } this.els.clear(); this.free = []; }
}

// ---- frame sources: export, exact to the frame ----
export class Exact extends Live {
  constructor(mb, project, fps) { super(1080); this.mb = mb; this.project = project; this.fps = fps; this.open = new Map(); this.now = new Map(); this.inputs = new Map(); this.found = new Map(); }
  async track(clip) {
    if (!this.inputs.has(clip)) this.inputs.set(clip, (async () => {
      try {
        const input = new this.mb.Input({ source: new this.mb.BlobSource(clip.file), formats: this.mb.ALL_FORMATS }), tr = await input.getPrimaryVideoTrack();
        if (!tr || !await tr.canDecode()) { input.dispose(); return null; }
        const w = await tr.getDisplayWidth(), h = await tr.getDisplayHeight(), k = Math.min(1, 1920 / Math.max(w, h) * (w > h ? 1.6 : 1));
        return { input, first: await tr.getFirstTimestamp(), sink: new this.mb.CanvasSink(tr, { width: Math.round(w * k / 2) * 2, height: Math.round(h * k / 2) * 2, fit: 'fill', poolSize: 3 }) };
      } catch { return null; }
    })());
    return this.inputs.get(clip);
  }
  // Holds a shot on its last frame and gives its decoder back. The oldest one is already being covered by newer shots.
  async hold(s) { const o = this.open.get(s); if (!o?.it) return; const it = o.it; o.it = null; o.held = true; const n = this.now.get(s); if (n) { const c = mk(n.w, n.h); c.getContext('2d').drawImage(n.src, 0, 0); this.now.set(s, { src: c, w: n.w, h: n.h }); } try { await it.return?.(); } catch { } }
  async room(max, but) { const on = [...this.open].filter(([s, o]) => o.it && s !== but).map(([s]) => s); while (on.length >= max) await this.hold(on.shift()); }
  async prepare(t) {
    for (const s of this.project.shots) {
      if (s.clip.full) { // photos are opened at full size only while they are on screen
        const near = t > s.t0 - .05 && t < s.t1 + 1; if (near && !this.now.has(s)) { const b = await createImageBitmap(s.clip.full); this.now.set(s, { src: b, w: b.width, h: b.height }); } else if (!near && this.now.has(s)) { this.now.get(s).src.close(); this.now.delete(s); }
      }
      if (s.clip.kind !== 'video') continue;
      if (t > s.t1 + .02) { const o = this.open.get(s); if (o) { await o.it?.return?.(); o.v?.removeAttribute('src'); this.open.delete(s); this.now.delete(s); } continue; }
      if (t < s.t0 - 1e-6) continue;
      let o = this.open.get(s);
      if (!o) {
        const tr = await this.track(s.clip), { fps } = this; let i = Math.round(t * fps);
        if (tr) { if (few) await this.room(3); o = { from: j => tr.sink.canvasesAtTimestamps((function* () { for (let was = -1; j / fps <= s.t1 + .1; j++) { const x = srcTime(s, j / fps); if (x === was) return; was = x; yield tr.first + x; } })()) }; o.it = o.from(i); }
        else { const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = s.clip.url; await new Promise((r, j) => { v.onloadeddata = r; v.onerror = () => j(new Error(`${s.clip.name} could not be read`)); }); o = { v }; }
        this.open.set(s, o);
      }
      if (o.held) continue;
      if (o.it) {
        let r; try { r = (await o.it.next()).value; } catch (e) { // refused: free the others, try once more, then settle for a still
          console.warn('decoder lost', e); try { await this.room(1, s); await new Promise(k => setTimeout(k, 150)); o.it = o.from(Math.round(t * this.fps)); r = (await o.it.next()).value; } catch { o.it = null; o.held = true; const p = s.clip.poster; if (!this.now.has(s) && p) this.now.set(s, { src: p, w: p.width, h: p.height }); }
        }
        if (r) this.now.set(s, { src: r.canvas, w: r.canvas.width, h: r.canvas.height });
      }
      else { const { v } = o; await new Promise(r => { const done = () => { clearTimeout(k); r(); }, k = setTimeout(done, 1500); v.onseeked = done; v.currentTime = srcTime(s, t) + .001; }); this.now.set(s, { src: v, w: v.videoWidth, h: v.videoHeight }); }
    }
    for (const s of this.project.shots) if (s.cut && t > s.t0 - .05 && t < s.t1 + .05) { // the subject of every shot that needs one, found on this exact frame
      if (s.clip.kind === 'image') await photoMask(s.clip); const n = s.clip.kind === 'video' && this.now.get(s); if (!n || n.mask) continue; n.mask = this.found.get(s)?.src === n.src && this.open.get(s)?.held ? this.found.get(s).mask : await maskNow(n.src, n.w, n.h, this.found.get(s)?.mask); this.found.set(s, { src: n.src, mask: n.mask });
    }
  }
  frame = (s, t) => { if (s.clip.kind === 'video') return this.now.get(s); const n = this.now.get(s); return n ? { ...n, mask: s.cut && s.clip.cutout } : this.still(s, t); };
  async close() { for (const o of this.open.values()) await o.it?.return?.(); for (const p of this.inputs.values()) (await p)?.input.dispose(); }
}

// Rounds off the few samples too loud for the file, which would crackle if they were cut flat.
const soften = b => { for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); if (v > .7) d[i] = Math.sign(d[i]) * (.7 + .2 * Math.tanh((v - .7) / .2)); } } return b; };
// The finished video again with the song taken out: the picture is copied as it is, and a voice-over is kept.
export async function withoutSong(blob, { project, voice, acodec }) {
  const mb = await import('../vendor/mediabunny.js'), input = new mb.Input({ source: new mb.BlobSource(blob), formats: mb.ALL_FORMATS });
  try {
    const track = await input.getPrimaryVideoTrack(), output = new mb.Output({ format: new mb.Mp4OutputFormat({ fastStart: 'in-memory' }), target: new mb.BufferTarget() });
    const video = new mb.EncodedVideoPacketSource(track.codec), audio = voice && acodec && new mb.AudioBufferSource({ codec: acodec, bitrate: 192e3 }); output.addVideoTrack(video); if (audio) output.addAudioTrack(audio); await output.start();
    if (audio) { const oc = new OfflineAudioContext(2, Math.ceil(project.grid.dur * 48000), 48000), hush = oc.createBuffer(1, 48000, 48000); mix(oc, oc.destination, { song: hush, voice, project }, 0); await audio.add(soften(await oc.startRendering())); audio.close(); }
    const meta = { decoderConfig: await track.getDecoderConfig() }; for await (const p of new mb.EncodedPacketSink(track).packets()) await video.add(p, meta);
    await output.finalize(); return new Blob([output.target.buffer], { type: 'video/mp4' });
  } finally { input.dispose(); }
}
export async function exportVideo({ project, song, voice, fps = 30, onProgress, signal }) {
  const mb = await import('../vendor/mediabunny.js');
  if (!('VideoEncoder' in window)) throw new Error('This browser cannot make video files. Use a current version of Chrome, Edge or Safari.');
  const [w, h] = project.size, q = { width: w, height: h, bitrate: project.grid.dur > 60 ? 8e6 : 10e6 }, vcodec = await mb.getFirstEncodableVideoCodec(['avc', 'hevc', 'vp9', 'av1'], q);
  if (!vcodec) throw new Error('This device has no video encoder the browser can use. Try Chrome on a computer.');
  const aq = { numberOfChannels: 2, sampleRate: 48000, bitrate: 192e3 };
  let extra = false; if (!await mb.canEncodeAudio('aac', aq)) try { extra = true; (await import('../vendor/aac-encoder.js')).registerAacEncoder(); } catch { }
  const run = async acodecs => {
    const acodec = await mb.getFirstEncodableAudioCodec(acodecs, aq);
    const cv = mk(w, h), kit = new Kit(cv), src = new Exact(mb, project, fps), dur = project.grid.dur;
    const output = new mb.Output({ format: new mb.Mp4OutputFormat({ fastStart: 'in-memory' }), target: new mb.BufferTarget() });
    const video = new mb.CanvasSource(cv, { codec: vcodec, bitrate: q.bitrate }); output.addVideoTrack(video, { frameRate: fps });
    const audio = acodec && new mb.AudioBufferSource({ codec: acodec, bitrate: aq.bitrate }); if (audio) output.addAudioTrack(audio);
    try {
      await output.start();
      if (audio) { // the chosen stretch of the song, with a short fade at the end
        const oc = new OfflineAudioContext(2, Math.ceil(dur * 48000), 48000), lim = oc.createDynamicsCompressor(); lim.threshold.value = -3; lim.ratio.value = 12; lim.connect(oc.destination); mix(oc, lim, { song, voice, project }, 0); await audio.add(soften(await oc.startRendering())); audio.close();
      }
      const n = Math.floor(dur * fps);
      for (let i = 0; i < n; i++) {
        if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
        const t = i / fps; await src.prepare(t); kit.draw(project, t, src.frame); await video.add(t, 1 / fps); onProgress?.(i / n);
        if (i % 6 === 5) await new Promise(r => setTimeout(r));
      }
      await output.finalize(); onProgress?.(1);
      return { blob: new Blob([output.target.buffer], { type: 'video/mp4' }), vcodec, acodec };
    } catch (e) { await output.cancel().catch(() => { }); throw e; } finally { await src.close(); }
  };
  try { return await run(['aac', 'opus']); } catch (e) { if (e.name === 'AbortError' || !extra) throw e; return run(['opus']); } // some sites block the add-on AAC encoder
}
