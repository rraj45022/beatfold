// Trip Film: many clips in, one short film out. It casts the clips itself: the steadiest good-looking
// part of each, in the order given, with the best-looking clip saved for slow motion on the drop.
// It is dressed as a road sign, and the place name opens up into the footage.
import { W, H, wide, tall, out, inout, clamp, on } from './render.js';
import { panAt } from './scan.js';
const SIGN = '800 $px "Barlow Condensed", "Arial Narrow", sans-serif', INFO = '600 $px "Barlow Condensed", "Arial Narrow", sans-serif';
const mk = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

const box = () => wide() ? [W * .1, H * .16, W * .8, H * .56] : [80, H * .24, W - 160, H * .44]; // where the big words sit
const big = (K, s, ctx, col, reveal) => K.stack(s, ...box(), SIGN, col, { ctx, reveal, gap: H * .022 });
// The middle of the thickest stroke of the lettering, which is where the camera flies through.
const holes = new Map();
function hole(K, s) {
  const key = [s, W, H, document.fonts.check(SIGN.replace('$', 20))].join('|'); if (holes.has(key)) return holes.get(key);
  const k = 6, w = Math.ceil(W / k), h = Math.ceil(H / k), x = mk(w, h).getContext('2d', { willReadFrequently: true }); x.setTransform(1 / k, 0, 0, 1 / k, 0, 0); big(K, s, x, '#fff');
  const d = x.getImageData(0, 0, w, h).data, m = new Float32Array(w * h); let r = { x: W / 2, y: H / 2, r: 0 }, top = 0;
  for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) if (d[(j * w + i) * 4 + 3] > 200) m[j * w + i] = 1 + Math.min(m[j * w + i - 1], m[(j - 1) * w + i], m[(j - 1) * w + i - 1], m[(j - 1) * w + i + 1]);
  for (let j = h - 2; j > 0; j--) for (let i = w - 2; i > 0; i--) { const q = j * w + i; if (m[q]) { m[q] = Math.min(m[q], 1 + Math.min(m[q + 1], m[q + w], m[q + w + 1], m[q + w - 1])); const v = m[q] * (1 - .35 * Math.hypot(i / w - .5, j / h - .5)); if (v > top) { top = v; r = { x: i * k, y: j * k, r: m[q] * k }; } } }
  if (holes.size > 40) holes.clear(); holes.set(key, r); return r;
}
// The sign. open: 0 is the whole sign, 1 has flown right through a letter. glass: how see-through the letters are.
function sign(K, s, small, A, { open = 0, glass = 1, reveal, smallA = 1, wipe = 1 } = {}) {
  if (open >= 1 || !s.trim()) return; const c = K.c, L = K.layer('sign'), f = hole(K, s), far = f.r ? 1.3 * Math.hypot(W, H) / f.r : 1, z = far ** open, ink = on(A), m = 34, r = 70, g = open; // the point aimed at drifts to the middle as it grows
  L.translate(f.x + (W / 2 - f.x) * g, f.y + (H / 2 - f.y) * g); L.scale(z, z); L.translate(-f.x, -f.y);
  L.fillStyle = A; L.fillRect(-W, -H, 3 * W, 3 * H); L.strokeStyle = ink; L.lineWidth = 12; L.beginPath(); L.roundRect(m, m, W - 2 * m, H - 2 * m, r); L.stroke();
  if (small && smallA > 0) { const y = wide() ? H * .87 : H * .79; K.c = L; K.text(small, W / 2, y, INFO, wide() ? 78 : 84, ink, { max: W - 240, a: smallA }); K.c = c; }
  L.globalCompositeOperation = 'destination-out'; big(K, s, L, '#000', reveal); L.globalCompositeOperation = 'source-over'; if (glass < 1) { L.globalAlpha = 1 - glass; big(K, s, L, ink, reveal); L.globalAlpha = 1; }
  c.save(); if (wipe < 1) { c.beginPath(); c.rect(0, H * (1 - wipe), W, H * wipe); c.clip(); } c.globalAlpha *= f.r ? clamp((1 - open) * 6) : 1 - open; c.drawImage(K.tmp.sign, 0, 0, W, H); c.restore();
}
// A small road sign that swings down from the top.
function plate(K, s, A, q, len) {
  const e = out(q * 2.6, 4), z = inout((q - len + .35) / .35), c = K.c, px = 88, top = tall() ? H * .13 : H * .1; if (z >= 1) return; c.save(); c.font = SIGN.replace('$', px); const w = c.measureText(s).width + 84, h = 138, x = 64;
  c.translate(x + w / 2, top - (h + top) * (1 - e) - (h + top) * z); c.rotate(Math.sin(q * 7) * .07 * Math.exp(-q * 2.2)); c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.roundRect(-w / 2 + 5, 9, w, h, 24); c.fill();
  c.fillStyle = A; c.beginPath(); c.roundRect(-w / 2, 0, w, h, 24); c.fill(); c.strokeStyle = on(A); c.lineWidth = 5; c.beginPath(); c.roundRect(-w / 2 + 9, 9, w - 18, h - 18, 17); c.stroke(); c.fillStyle = on(A); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, 0, h / 2 + 5); c.restore();
}
const dayOf = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return Math.round((d - d.getTimezoneOffset() * 6e4) / 864e5); };
const look = c => c.kind === 'demo' ? .5 : c.scan ? c.scan.look : .35, worthOf = c => c.kind === 'demo' ? .5 : c.scan ? c.scan.q : .35;

/** Which clip goes where. Exported for the tests. */
export function cast(clips, n) {
  const land = tripfilm.land(n), end = n - 4, bars = (land - 4) / 4, lens = [];
  for (let i = 0; i < bars; i++) lens.push(...(i === bars - 1 ? bars === 1 ? [2, 1, .5, .5] : [1, 1, .5, .5, .5, .5] : i % 3 === 0 ? [2, 2] : i % 3 === 1 ? [2, 1, 1] : [1, 1, 1, 1]));
  const after = []; for (let b = land + 4, i = 0; b < end; b += 4, i++) after.push(i % 2 ? 'cuts' : 'lanes');
  const slots = 1 + lens.length + after.length * 3 + 1; let hero = clips.find(c => c.star), rest = clips;
  if (clips.length > 1) { if (!hero) { const from = clips.length > 3 ? clips.slice(1) : clips; hero = from.reduce((m, c) => look(c) > look(m) + 1e-6 ? c : m); } rest = clips.filter(c => c !== hero); } else hero = clips[0];
  // leave out clips that are nearly all dark, blurred or shaky, as long as plenty remain
  const mid = rest.map(worthOf).sort((a, b) => a - b)[Math.floor(rest.length / 2)], good = rest.filter(c => worthOf(c) > Math.min(.22, mid * .5)); if (good.length >= 6) rest = good;
  if (rest.length > slots) { const keep = new Set([...rest].sort((a, b) => worthOf(b) - worthOf(a)).slice(0, slots)); rest = rest.filter(c => keep.has(c)); }
  return { land, end, lens, after, hero, rest };
}

export const tripfilm = {
  id: 'tripfilm', film: true, name: 'Trip Film', use: 'Trips, road trips, weekends away', song: 'midnightturn',
  cover: () => 1.6, land: n => Math.max(4, Math.min(32, n - 8, 4 * Math.round(n * .55 / 4))),
  about: 'Ten or twelve clips become a short film: the place name opens up, the days fly by, and the best shot plays in slow motion on the drop.', quiet: { line: '' },
  demo: ['sea', 'ridge', 'dunes', 'balloons', 'drive', 'cup', 'dusk'], accents: ['#0b6b4b', '#1552a8', '#f6b912', '#c8371f'], fonts: ['Barlow Condensed'],
  fields: [['title', 'Where was it?', 'COAST ROAD'], ['line', 'Small line', 'Five days, no plan'], ['end', 'Closing words', 'TAKE ME BACK']],
  caption(K, ph, i, u, A) { // spoken words, set on a road sign
    const c = K.c, ink = on(A), px = 118, sp = 28; c.font = SIGN.replace('$', px); const ws = ph.map(w => c.measureText(w.w).width), rows = [[]]; let x = 0; ph.forEach((w, k) => { if (x + ws[k] > 820 && rows.at(-1).length) { rows.push([]); x = 0; } rows.at(-1).push(k); x += ws[k] + sp; });
    const wide = r => r.reduce((s, k) => s + ws[k] + sp, -sp), w = Math.max(...rows.map(wide)) + 110, h = rows.length * 122 + 62, e = out((u - ph[0].a + .1) * 6), k = Math.min(1, 980 / w); c.translate(W / 2, 1400); c.scale(k * (.9 + .1 * e), k * (.9 + .1 * e)); c.globalAlpha = clamp(e * 2);
    c.fillStyle = A; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 30); c.fill(); c.strokeStyle = ink; c.lineWidth = 6; c.beginPath(); c.roundRect(-w / 2 + 11, -h / 2 + 11, w - 22, h - 22, 21); c.stroke(); c.fillStyle = ink; c.textAlign = 'left'; c.textBaseline = 'middle';
    rows.forEach((r, j) => { let px = -wide(r) / 2; for (const q of r) { c.globalAlpha = q <= i ? 1 : .3; c.fillText(ph[q].w, px, (j - (rows.length - 1) / 2) * 122 + 6); px += ws[q] + sp; } });
  },
  build(P) {
    const { n, F, accent: A } = P, { land, end, lens, after, hero, rest } = cast(P.clips, n), S = .4; let i = 0; const next = () => rest[i++ % rest.length];
    const title = F.title.toUpperCase(), bye = F.end.toUpperCase(), bar = () => H * (tall() ? .085 : wide() ? .1 : .06), grade = K => { K.fill('#ff9a4a', .16, 'soft-light'); K.fill('#0a2a4a', .12, 'lighten'); };
    const bars = (K, a) => { if (a > 0) { K.fill('#000', 1, 'source-over', 0, 0, W, bar() * a); K.fill('#000', 1, 'source-over', 0, H - bar() * a, W, bar() * a); } };
    // sideways, up or into the next shot, going the way the camera was already moving
    let turn = 0; const way = (a, b) => { const p = a.clip.kind === 'video' ? panAt(a.clip, a.in + (a.t1 - a.t0) * a.speed) : [0, 0], v = Math.abs(p[0]) > Math.abs(p[1]); turn++; return Math.hypot(...p) > .012 ? { kind: v ? 'side' : 'up', d: Math.sign(v ? p[0] : p[1]) || 1 } : { kind: ['side', 'in', 'up'][turn % 3], d: turn % 2 ? -1 : 1 }; };
    const smear = (K, px) => { if (px < 2) return; const s = K.copy(), k = K.cv.width / W; K.raw(c => { for (let j = 1; j <= 6; j++) { c.globalAlpha = 1 / (j + 1); c.drawImage(s, 0, (j / 6 - .5) * px * k); } }); };
    const go = (K, a, b, q, { kind, d }, z) => { // a leaves and b arrives in the first S beats
      const e = inout(q / S), v = Math.sin(Math.PI * clamp(q / S)), c = K.c; if (e >= 1) { K.img(b, 0, 0, W, H, { z }); return grade(K); }
      if (kind === 'in') { K.img(a, 0, 0, W, H, { z: 1.1 + 1.5 * e * e }); K.img(b, 0, 0, W, H, { z: z + .5 * (1 - e), a: clamp((e - .35) * 3) }); grade(K); return K.rush(.5 * v); }
      const x = kind === 'side' ? W : 0, y = kind === 'up' ? H : 0; c.save(); c.translate(x * d * e, y * d * e); K.img(a, 0, 0, W, H, { z: 1.1 }); c.restore(); c.save(); c.translate(x * d * (e - 1), y * d * (e - 1)); K.img(b, 0, 0, W, H, { z }); c.restore(); grade(K); kind === 'side' ? K.streak(W * .3 * v, 8) : smear(K, H * .22 * v);
    };

    // 1. The place name, then through it into the first shot
    let last = P.shot(0, 4 + S, .75, next()); const first = last, shown = [];
    P.scene(0, 4, (K, q) => { K.img(first, 0, 0, W, H, { z: 1.22 - .03 * q }); grade(K); if (title) K.fill('#fff', .2 * clamp((3.4 - q) * 2), 'soft-light'), K.fill('#fff', .14 * clamp((3.4 - q) * 2)); bars(K, 1); sign(K, title || ' ', F.line, A, { open: title ? clamp((q - 2) / 1.9) ** 1.7 : 1, glass: clamp((q - 1) * 1.4), reveal: j => out((q + .35 - j * .3) * 2.2), smallA: clamp((q - .5) * 3) * (1 - clamp((q - 2.3) * 2)) }); K.grain(.12); });
    // 2. The days go by, faster and faster
    let b = 4; for (const len of lens) {
      const clip = next(), a = last, s = P.shot(b, b + len + (len > .5 ? S : 0), len > 1 ? 1 : 1.1, clip), w = way(a, s), hard = len <= .5 || a.t1 - a.t0 < .01 || a.hard; s.hard = len <= .5; shown.push([b, clip]); last = s;
      P.scene(b, b + len, (K, q) => { if (hard) { K.img(s, 0, 0, W, H, { z: 1.3 - .16 * out(q * 3) }); grade(K); K.fill('#fff', .3 * Math.exp(-q * 12)); } else go(K, a, s, q, w, 1.12 - .02 * q); bars(K, 1); K.grain(.12); }); b += len;
    }
    // day signs, when every clip says when it was filmed
    if (rest.every(c => c.taken)) { const zero = Math.min(...P.clips.filter(c => c.taken).map(c => dayOf(c.taken))), marks = []; let day = -1; shown.forEach(([at, c], j) => { const d = dayOf(c.taken) - zero + 1; if (d > day && d < 100) { let k = j; while (shown[k + 1] && dayOf(shown[k + 1][1].taken) - zero + 1 === d) k++; marks.push([at, d, shown[k + 1]?.[0] ?? land]); day = d; } }); if (marks.length > 1) marks.forEach(([at, d, until]) => { const len = Math.min(3, until - at); if (len >= .5) P.scene(at, at + len, (K, q) => plate(K, `DAY ${d}`, A, q, len)); }); }
    // 3. The drop: the frame opens and the best shot plays slowly
    const h = P.shot(land, land + 4 + S, .5, hero); last = h;
    P.scene(land, land + 4, (K, q) => { const e = out(q * .8, 4); K.img(h, 0, 0, W, H, { z: 1.06 + .5 * (1 - e) + .02 * q }); grade(K); K.leak(.3 * Math.exp(-q * .5)); K.rush(.45 * Math.exp(-q * 5)); K.fill('#fff', .85 * Math.exp(-q * 5)); bars(K, 1 - out(q * 1.6)); K.grain(.1); });
    // 4. Everything else, wide open
    const lanes = b => {
      const L = [next(), next(), next()].map((c, j) => P.shot(b + j * .5, b + 4 + S, .8, c)), a = last, mid = L[1], flat = tall() || !wide(); last = mid; a.t1 = P.at(b + 1.8); // stays behind the strips until they have covered it
      P.scene(b, b + 4, (K, q) => { const c = K.c, grow = wide() ? 0 : inout((q - 2.6) / .9), gap = 14 * (1 - grow); K.img(a, 0, 0, W, H, { z: 1.08 }); grade(K);
        [0, 2, 1].forEach(j => { const e = out((q - j * .5) * 1.7, 4); if (q < j * .5) return; const w = W / 3, side = j - 1, x = j === 1 ? w * (1 - grow) : j * w + side * w * grow * 1.1, ww = j === 1 ? w + 2 * w * grow : w, off = (j % 2 ? 1 : -1) * H * (1 - e); c.save(); c.translate(0, off); K.fill('#fff', 1 - (j === 1 ? clamp(grow * 1.2 - .2) : 0), 'source-over', x, 0, ww, H); K.img(L[j], x + gap / 2, 0, ww - gap, H, { z: flat ? 1.06 : 1.1, full: true }); c.restore(); }); grade(K); K.grain(.1); });
    };
    const cuts = b => { for (const len of [2, 1, 1]) { const a = last, s = P.shot(b, b + len + S, len > 1 ? .8 : 1, next()), w = way(a, s); last = s; P.scene(b, b + len, (K, q) => { go(K, a, s, q, w, 1.12 - .02 * q); K.grain(.1); }); b += len; } };
    after.forEach((k, j) => (k === 'lanes' ? lanes : cuts)(land + 4 + j * 4));
    // 5. The last clip, seen through the closing words
    const z = P.shot(end, n, .6, rest.at(-1)), a = last, w = { kind: 'in', d: 1 };
    P.scene(end, n, (K, q) => { go(K, a, z, q, w, 1.1 + .02 * q); if (bye) K.fill('#fff', .16 * clamp(q - .5)), sign(K, bye, title, A, { open: (1 - clamp((q - .4) / 1.5)) ** 1.7, glass: 1 - clamp((q - 2.2) * 2), smallA: clamp((q - 2) * 2.5) }); K.grain(.1); });
  }
};
