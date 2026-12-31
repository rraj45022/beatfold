// Trip Film: many clips in, one short film out. It casts the clips itself: the steadiest good-looking
// part of each, in the order given, with the best-looking clip saved for slow motion on the drop.
// It is dressed as a road sign, and the place name opens up into the footage.
import { W, H, wide, tall, out, inout, clamp, on } from './render.js';
import { panAt, mainPart } from './scan.js';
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

const TITLE = 4, BYE = 4, MOST = 120; // beats for the opening and closing signs, and the longest film in seconds
const even = x => 2 * Math.round(x / 2), sum = a => a.reduce((x, y) => x + y, 0);
// Beats a clip would like: its main part, or half speed for the big moment. The first and last also play behind the signs.
function wish(c, per, hero, edge) {
  const secs = c.kind === 'image' ? hero ? 5 : 3.5 : c.kind === 'demo' ? 5 : hero ? Math.min(5.5, mainPart(c, 2.5) / .5) : mainPart(c), most = isFinite(c.dur) ? (c.dur / (hero ? .5 : 1) - .1) / per - (edge ? 2.5 : .5) : 99;
  return Math.max(2, Math.min(even(secs / per), 2 * Math.floor(most / 2)));
}
function choose(clips) {
  let hero = clips.find(c => c.star), rest = clips; if (clips.length < 2) return { hero: clips[0], rest: [] };
  if (!hero) { const from = clips.length > 3 ? clips.slice(1) : clips; hero = from.reduce((m, c) => look(c) > look(m) + 1e-6 ? c : m); } rest = clips.filter(c => c !== hero);
  const good = rest.filter(c => worthOf(c) > .06); return { hero, rest: good.length >= 3 ? good : rest }; // only clips with almost nothing to see are left out
}
/** Beats for a film where every clip gets its main part. */
export function natural(clips, per) { const { hero, rest } = choose(clips), n = TITLE + BYE + wish(hero, per, true) + sum(rest.map((c, i) => wish(c, per, false, !i || i === rest.length - 1))); return Math.max(12, Math.min(4 * Math.floor(MOST / per / 4), 4 * Math.round(n / 4))); }
/** Which clip goes where, for n beats of `per` seconds. cue: the beat the song's drop can fall on at the latest. */
export function cast(clips, n, per = .5, cue = 0) {
  const least = Math.max(4, even(2 / per)), body = n - TITLE - BYE, room = Math.max(1, Math.floor(body / least)); let { hero, rest } = choose(clips);
  if (rest.length > room - 1) { const keep = new Set([...rest].sort((a, b) => worthOf(b) - worthOf(a)).slice(0, room - 1)); rest = rest.filter(c => keep.has(c)); } // a short film shows fewer clips, not shorter glimpses
  let list = [...rest], w = list.map((c, i) => wish(c, per, false, !i || i === list.length - 1)), hw = wish(hero, per, true);
  while (list.length && list.length + 1 < room && sum(w) + hw < body * .8) { const c = rest[list.length % rest.length]; list.push(c); w.push(wish(c, per)); } // few clips in a long film: show other parts of them
  // the big moment starts on the bar nearest the drop, or a little past half way
  const goal = cue || n * .5; let k = 0, best = 1e9; for (let i = Math.min(1, list.length), at = TITLE + sum(w.slice(0, i)); i <= Math.max(1, list.length - 1) && i <= list.length; at += w[i] || 0, i++) { const d = Math.abs(at - goal) + (cue && at > cue ? 100 : 0); if (d < best) { best = d; k = i; } }
  list.splice(k, 0, hero); w.splice(k, 0, hw);
  // share out the beats so that they add up, two at a time, and the big moment starts a bar
  const all = sum(w), f = body / all, len = w.map(x => Math.max(Math.min(least, body), 2 * Math.floor(x * f / 2))); let left = body - sum(len), i = 0; const by = [...w.keys()].sort((a, b) => (w[b] * f - len[b]) - (w[a] * f - len[a]));
  while (left > 0) { len[by[i++ % by.length]] += 2; left -= 2; } while (left < 0) { const m = len.indexOf(Math.max(...len)); len[m] -= 2; left += 2; }
  if (k && sum(len.slice(0, k)) % 4) { const m = len.indexOf(Math.max(...len.slice(0, k))); if (len[m] > 2) { len[m] -= 2; len[k] += 2; } else { len[m] += 2; len[k] -= 2; } }
  let at = TITLE; const shots = list.map((clip, j) => { const s = { clip, from: at, to: at += len[j], hero: j === k }; return s; }); return { shots, land: shots[k].from, hero, end: n - BYE, left: clips.length - new Set(list).size };
}

export const tripfilm = {
  id: 'tripfilm', film: true, name: 'Trip Film', use: 'Trips, road trips, weekends away', song: 'midnightturn',
  cover: () => 1.6, natural, cast,
  about: 'Your clips become one film: the place name opens up, the best part of each clip plays out in full, and the best shot goes into slow motion on the drop.', quiet: { line: '' },
  demo: ['sea', 'ridge', 'dunes', 'balloons', 'drive', 'cup', 'dusk'], accents: ['#0b6b4b', '#1552a8', '#f6b912', '#c8371f'], fonts: ['Barlow Condensed'],
  fields: [['title', 'Where was it?', 'COAST ROAD'], ['line', 'Small line', 'Five days, no plan'], ['end', 'Closing words', 'TAKE ME BACK']],
  caption(K, ph, i, u, A) { // spoken words, set on a road sign
    const c = K.c, ink = on(A), px = 118, sp = 28; c.font = SIGN.replace('$', px); const ws = ph.map(w => c.measureText(w.w).width), rows = [[]]; let x = 0; ph.forEach((w, k) => { if (x + ws[k] > 820 && rows.at(-1).length) { rows.push([]); x = 0; } rows.at(-1).push(k); x += ws[k] + sp; });
    const wide = r => r.reduce((s, k) => s + ws[k] + sp, -sp), w = Math.max(...rows.map(wide)) + 110, h = rows.length * 122 + 62, e = out((u - ph[0].a + .1) * 6), k = Math.min(1, 980 / w); c.translate(W / 2, 1400); c.scale(k * (.9 + .1 * e), k * (.9 + .1 * e)); c.globalAlpha = clamp(e * 2);
    c.fillStyle = A; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 30); c.fill(); c.strokeStyle = ink; c.lineWidth = 6; c.beginPath(); c.roundRect(-w / 2 + 11, -h / 2 + 11, w - 22, h - 22, 21); c.stroke(); c.fillStyle = ink; c.textAlign = 'left'; c.textBaseline = 'middle';
    rows.forEach((r, j) => { let px = -wide(r) / 2; for (const q of r) { c.globalAlpha = q <= i ? 1 : .3; c.fillText(ph[q].w, px, (j - (rows.length - 1) / 2) * 122 + 6); px += ws[q] + sp; } });
  },
  build(P) {
    const { n, F, accent: A } = P, { shots, land, end } = cast(P.clips, n, P.per, P.cue), S = .9; // S: beats a change of shot takes
    const title = F.title.toUpperCase(), bye = F.end.toUpperCase(), bar = () => H * (tall() ? .085 : wide() ? .1 : .06), grade = K => { K.fill('#ff9a4a', .16, 'soft-light'); K.fill('#0a2a4a', .12, 'lighten'); };
    const bars = (K, a) => { if (a > 0) { K.fill('#000', 1, 'source-over', 0, 0, W, bar() * a); K.fill('#000', 1, 'source-over', 0, H - bar() * a, W, bar() * a); } };
    // sideways, up or into the next shot, going the way the camera was already moving
    let turn = 0; const way = (a, b) => { const p = a.clip.kind === 'video' ? panAt(a.clip, a.in + (a.t1 - a.t0) * a.speed) : [0, 0], v = Math.abs(p[0]) > Math.abs(p[1]); turn++; return Math.hypot(...p) > .012 ? { kind: v ? 'side' : 'up', d: Math.sign(v ? p[0] : p[1]) || 1 } : { kind: ['side', 'strips', 'in', 'up'][turn % 4], d: turn % 2 ? -1 : 1 }; };
    const smear = (K, px) => { if (px < 2) return; const s = K.copy(), k = K.cv.width / W; K.raw(c => { for (let j = 1; j <= 6; j++) { c.globalAlpha = 1 / (j + 1); c.drawImage(s, 0, (j / 6 - .5) * px * k); } }); };
    const go = (K, a, b, q, { kind, d }, z) => { // a leaves and b arrives in the first S beats
      const e = inout(q / S), v = Math.sin(Math.PI * clamp(q / S)), c = K.c; if (e >= 1) { K.img(b, 0, 0, W, H, { z }); return grade(K); }
      if (kind === 'in') { K.img(a, 0, 0, W, H, { z: 1.1 + 1.5 * e * e }); K.img(b, 0, 0, W, H, { z: z + .5 * (1 - e), a: clamp((e - .35) * 3) }); grade(K); return K.rush(.5 * v); }
      if (kind === 'strips') { // the next shot slides in as three strips that meet
        K.img(a, 0, 0, W, H, { z: 1.1 }); for (let j = 0; j < 3; j++) { const u = out((q / S - j * .16) / .68, 4), x = Math.round(W * j / 3); c.save(); c.translate(0, (j % 2 ? 1 : -1) * d * H * (1 - u)); c.beginPath(); c.rect(x, 0, Math.ceil(W / 3) + 1, H); c.clip(); K.img(b, 0, 0, W, H, { z }); c.restore(); } return grade(K);
      }
      const x = kind === 'side' ? W : 0, y = kind === 'up' ? H : 0; c.save(); c.translate(x * d * e, y * d * e); K.img(a, 0, 0, W, H, { z: 1.1 }); c.restore(); c.save(); c.translate(x * d * (e - 1), y * d * (e - 1)); K.img(b, 0, 0, W, H, { z }); c.restore(); grade(K); kind === 'side' ? K.streak(W * .3 * v, 8) : smear(K, H * .22 * v);
    };

    // One shot per clip, long enough to watch. The first also plays inside the title and the last behind the closing words.
    const many = shots.length, S0 = shots.map((s, j) => { const a = j ? s.from : 0, z = j === many - 1 ? n : s.to + S, v = s.hero ? .5 : 1, d = s.clip.dur; return P.shot(a, z, isFinite(d) ? Math.min(v, Math.max(v * .6, (d - .1) / (P.at(z) - P.at(a)))) : v, s.clip); }); S0.forEach(s => { s.hold = true; });
    const zoom = (j, q, len) => { const k = clamp(q / len); return S0[j].clip.kind === 'image' ? 1.08 : j % 2 ? 1.04 + .08 * k : 1.12 - .08 * k; }; // a slow drift in or out
    const film = (K, q) => { // every shot draws through here, q in beats from the start
      const j = shots.findLastIndex((s, i) => !i || q >= s.from), s = shots[j], u = q - (j ? s.from : 0), len = (j === many - 1 ? n : s.to) - (j ? s.from : 0), z = zoom(j, u, len);
      if (!j) { K.img(S0[0], 0, 0, W, H, { z }); grade(K); } else if (s.hero) { const e = out(u * .8, 4); K.img(S0[j], 0, 0, W, H, { z: z + .45 * (1 - e) }); grade(K); K.leak(.3 * Math.exp(-u * .5)); K.rush(.45 * Math.exp(-u * 5)); K.fill('#fff', .85 * Math.exp(-u * 5)); } else go(K, S0[j - 1], S0[j], u, ways[j], z);
      bars(K, q < land ? 1 : 1 - out((q - land) * 1.6));
    };
    const ways = shots.map((s, j) => j && way(S0[j - 1], S0[j]));
    P.scene(0, TITLE, (K, q) => { film(K, q); if (title) K.fill('#fff', .2 * clamp((3.4 - q) * 2), 'soft-light'), K.fill('#fff', .14 * clamp((3.4 - q) * 2)); sign(K, title || ' ', F.line, A, { open: title ? clamp((q - 2) / 1.9) ** 1.7 : 1, glass: clamp((q - 1) * 1.4), reveal: j => out((q + .35 - j * .3) * 2.2), smallA: clamp((q - .5) * 3) * (1 - clamp((q - 2.3) * 2)) }); K.grain(.12); });
    P.scene(TITLE, end, (K, q) => { film(K, q + TITLE); K.grain(.1); });
    // day signs, when every clip says when it was filmed
    if (shots.every(s => s.clip.taken)) { const zero = Math.min(...P.clips.filter(c => c.taken).map(c => dayOf(c.taken))), marks = []; let day = -1; for (const s of shots) { const d = dayOf(s.clip.taken) - zero + 1; if (!s.hero && d > day && d < 100) { marks.push([s.from, d]); day = d; } } if (marks.length > 1) for (const [at, d] of marks) P.scene(at, at + 4, (K, q) => plate(K, `DAY ${d}`, A, q - .3, 3.7)); }
    P.scene(end, n, (K, q) => { film(K, q + end); if (bye) K.fill('#fff', .16 * clamp(q - .5)), sign(K, bye, title, A, { open: (1 - clamp((q - .4) / 1.5)) ** 1.7, glass: 1 - clamp((q - 2.2) * 2), smallA: clamp((q - 2) * 2.5) }); K.grain(.1); });
  }
};
