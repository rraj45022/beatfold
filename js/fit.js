// How one photo or clip has been moved, zoomed and turned by hand. It is kept on the clip as
// fit = { z, x, y, turn, tilt, flip, ar }: z zoom (1 fills its frame), x and y the point kept in the middle (shares of the
// turned picture), turn in quarter turns, tilt in degrees, ar the shape of the frame it was set in.
// The change is made to the picture itself, before any style sees it, so it holds in all of them and in the export.
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }, lim = (v, a, b) => Math.max(a, Math.min(b, v));
export const START = { z: 1, x: .5, y: .5, turn: 0, tilt: 0, flip: false, ar: 1 };
export const same = f => !f || (Math.abs(f.z - 1) < .004 && Math.abs(f.x - .5) < .003 && Math.abs(f.y - .5) < .003 && !f.turn && !f.tilt && !f.flip);
const mark = f => same(f) ? '' : [f.z, f.x, f.y, f.turn, f.tilt, f.flip, f.ar].join();
export const turned = (w, h, f) => f && f.turn % 2 ? [h, w] : [w, h];
// Half of what its frame shows, in shares of the turned picture, for a picture w x h in a frame of shape ar.
export const view = (w, h, z, ar) => { const s = Math.max(ar / w, 1 / h) * z; return [ar / (2 * s * w), 1 / (2 * s * h)]; };
export const least = (w, h, ar) => Math.min(ar / w, 1 / h) / Math.max(ar / w, 1 / h); // the zoom at which all of it shows
// Keeps the zoom in range and the picture over its whole frame.
export function keep(f, w0, h0) {
  const [w, h] = turned(w0, h0, f), z = lim(f.z, least(w, h, f.ar), 5), [a, b] = view(w, h, z, f.ar); return { ...f, z, x: a < .5 ? lim(f.x, a, 1 - a) : .5, y: b < .5 ? lim(f.y, b, 1 - b) : .5, tilt: lim(f.tilt, -45, 45), turn: ((f.turn % 4) + 4) % 4 };
}
// The part of the turned picture to keep: half its width and height, as shares.
const part = (f, w, h) => f.z < 1 ? view(w, h, f.z, f.ar) : [Math.min(f.x, 1 - f.x, .5 / f.z), Math.min(f.y, 1 - f.y, .5 / f.z)];
function paint(cv, src, w0, h0, f, back) {
  const c = cv.getContext('2d'), [w, h] = turned(w0, h0, f), [a] = part(f, w, h), a1 = Math.abs(f.tilt) * Math.PI / 180, grow = Math.cos(a1) + Math.sin(a1) * Math.max(w / h, h / w), k = cv.width / (2 * a * w);
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.imageSmoothingQuality = 'high';
  if (back && f.z < 1) { const s = mk(20, 20), q = s.getContext('2d'); q.translate(10, 10); q.rotate(f.turn * Math.PI / 2); q.drawImage(src, -10, -10, 20, 20); c.drawImage(s, -cv.width * .1, -cv.height * .1, cv.width * 1.2, cv.height * 1.2); c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(0, 0, cv.width, cv.height); } // a soft copy behind a picture that does not reach the edges
  c.translate(cv.width / 2, cv.height / 2); c.scale(k, k); c.translate((.5 - f.x) * w, (.5 - f.y) * h); c.scale(f.flip ? -grow : grow, grow); c.rotate(f.turn * Math.PI / 2 + a1 * Math.sign(f.tilt)); c.drawImage(src, -w0 / 2, -h0 / 2, w0, h0); return c.getTransform();
}
export function outSize(w0, h0, f, max) { const [w, h] = turned(w0, h0, f), [a, b] = part(f, w, h), W = 2 * a * w, H = 2 * b * h, k = Math.min(1, max / Math.max(W, H)); return [Math.max(2, Math.round(W * k)), Math.max(2, Math.round(H * k))]; }
/** A still picture as it has been set. */
export function fitStill(src, f) { if (same(f)) return src; const cv = mk(...outSize(src.width, src.height, f, 1400)); paint(cv, src, src.width, src.height, f, true); return cv; }
/** Width and height of a clip once turned. */
export const sizeOf = clip => { const v = clip.kind === 'image' ? clip.view : clip.poster || clip; return turned(v.width || v.w || 3, v.height || v.h || 4, clip.fit); };
// One frame of a shot, with whatever was found in it, as it has been set.
const kept = new WeakMap();
export function fitFrame(r, shot, t, max) {
  const f = shot.clip.fit; if (!r || same(f)) return r; const key = mark(f), still = shot.clip.kind === 'image', [w, h] = outSize(r.w, r.h, f, max); let o = kept.get(shot); if (!o) kept.set(shot, o = {});
  if (!(o.key === key && o.from === r.src && o.w === w && o.h === h && (still || o.t === t) && o.mask === r.mask)) {
    const fresh = (c, a, b) => { if (!c) return mk(a, b); if (c.width !== a || c.height !== b) { c.width = a; c.height = b; } return c; };
    o.pic = fresh(o.pic, w, h); const m = paint(o.pic, r.src, r.w, r.h, f, true), side = (name, src) => { const k = Math.min(1, 420 / Math.max(w, h)), c = o[name] = fresh(o[name], Math.max(2, Math.round(w * k)), Math.max(2, Math.round(h * k))); paint(c, src, r.w, r.h, f); return c; };
    o.out = { src: o.pic, w, h }; if (r.front) { o.front = fresh(o.front, w, h); paint(o.front, r.front, r.w, r.h, f); o.out.front = o.front; }
    if (r.mask) { const { all, person, box, kind } = r.mask; o.out.mask = { kind, all: all && side('all', all), person: person && side('person', person), box: box && (() => { const q = [[0, 1], [2, 1], [2, 3], [0, 3]].map(([i, j]) => m.transformPoint({ x: (box[i] - .5) * r.w, y: (box[j] - .5) * r.h })), X = q.map(p => lim(p.x / w, 0, 1)), Y = q.map(p => lim(p.y / h, 0, 1)); return [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)]; })() }; }
    Object.assign(o, { key, from: r.src, w, h, t, mask: r.mask });
  }
  return o.out;
}
export const fitMark = clip => mark(clip.fit);
