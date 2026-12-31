// Looks at the footage itself, on the device: how light, sharp, steady, lively and colourful each part of a clip is.
// It measures pictures. It does not know what is in them.
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ramp = (x, a, b) => clamp((x - a) / (b - a));
const WIDE = 160;

/** Measures one small frame, given its pixels. */
export function measure({ data, width: w, height: h }) {
  const y = new Float32Array(w * h); let sum = 0, sq = 0, burnt = 0, rg = 0, yb = 0, rg2 = 0, yb2 = 0;
  for (let i = 0, p = 0; i < y.length; i++, p += 4) {
    const r = data[p], g = data[p + 1], b = data[p + 2], l = r * .299 + g * .587 + b * .114, u = r - g, v = (r + g) / 2 - b;
    y[i] = l; sum += l; sq += l * l; if (l > 250) burnt++; rg += u; yb += v; rg2 += u * u; yb2 += v * v;
  }
  const n = y.length, light = sum / n, spread = Math.sqrt(Math.max(0, sq / n - light * light)); rg /= n; yb /= n;
  let edge = 0, lap = 0; for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) { const k = j * w + i; lap += Math.abs(4 * y[k] - y[k - 1] - y[k + 1] - y[k - w] - y[k + w]); edge += Math.abs(y[k + 1] - y[k - 1]) + Math.abs(y[k + w] - y[k - w]); }
  // fine detail against broad edges: falls when a picture is blurred, whatever is in it
  const sharp = lap / (edge + n), colour = Math.sqrt(Math.max(0, rg2 / n - rg * rg) + Math.max(0, yb2 / n - yb * yb)) + .3 * Math.hypot(rg, yb);
  return { y, w, h, light, spread, burnt: burnt / n, sharp, colour, detail: edge / n };
}

// How far the whole picture moved between two frames, from the light in its columns and rows.
function slide(a, b) {
  const line = (f, across) => { const n = across ? f.w : f.h, m = across ? f.h : f.w, r = new Float32Array(n); for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < m; j++) s += f.y[across ? j * f.w + i : i * f.w + j]; r[i] = s / m; } const d = new Float32Array(n - 1); for (let i = 0; i < n - 1; i++) d[i] = r[i + 1] - r[i]; return d; };
  const find = across => { const p = line(a, across), q = line(b, across), n = p.length, R = Math.floor(n * .2), err = []; for (let s = -R; s <= R; s++) { let e = 0, c = 0; for (let i = Math.max(0, -s); i < Math.min(n, n - s); i++) { e += Math.abs(p[i] - q[i + s]); c++; } err.push(e / c + Math.abs(s) * 1e-4); } let k = 0; for (let i = 1; i < err.length; i++) if (err[i] < err[k]) k = i; let at = k - R; if (k > 0 && k < err.length - 1) { const l = err[k - 1], m = err[k], r = err[k + 1], d = l - 2 * m + r; if (d > 0) at += .5 * (l - r) / d; } return at; };
  const dx = find(true), dy = find(false), ix = Math.round(dx), iy = Math.round(dy); let e = 0, c = 0;
  for (let j = Math.max(0, -iy); j < Math.min(a.h, a.h - iy); j += 2) for (let i = Math.max(0, -ix); i < Math.min(a.w, a.w - ix); i += 2) { e += Math.abs(a.y[j * a.w + i] - b.y[(j + iy) * a.w + i + ix]); c++; }
  return { dx: dx / a.w, dy: dy / a.w, rest: e / c / (a.spread + 8) }; // rest: movement left over once the camera's own is taken out
}

const lit = m => ramp(m.light, 14, 52) * (1 - .7 * ramp(m.light, 205, 245)) * (1 - .6 * ramp(m.burnt, .15, .5)) * (.35 + .65 * ramp(m.spread, 8, 30)) * (.7 + .3 * ramp(m.detail, 2, 9)); // bare walls and floors lose a little
const looks = m => lit(m) * (.55 + .45 * ramp(m.colour, 8, 55)); // light and colour only

/** Turns measured triples [{ t, f: [a, b, c] }] into a curve of quality over time. */
export function judge(samples) {
  const best = samples.map(s => s.f[0].sharp).sort((a, b) => a - b).at(-1 - Math.floor(samples.length * .1)) || 1;
  const curve = samples.map(({ t, f }) => {
    const [a, b, c] = f, one = slide(a, b), two = c ? slide(b, c) : one;
    const pan = [(one.dx + two.dx) / 2, (one.dy + two.dy) / 2], jolt = Math.hypot(two.dx - one.dx, two.dy - one.dy), speed = Math.hypot(...pan), act = ramp((one.rest + two.rest) / 2, .04, .3);
    const steady = (1 - .85 * ramp(jolt, .008, .05)) * (1 - .6 * ramp(speed, .05, .14)), crisp = ramp(a.sharp / best, .5, .88) * .8 + .2;
    return { t, pan, act, q: lit(a) * steady * crisp * (.72 + .28 * act), look: looks(a) * steady * crisp };
  });
  return curve;
}

const read = (curve, t, key) => { let i = curve.findIndex(p => p.t >= t); if (i < 0) return curve.at(-1)[key]; if (!i) return curve[0][key]; const p = curve[i - 1], q = curve[i]; return p[key] + (q[key] - p[key]) * (t - p.t) / (q.t - p.t); };
/** The mean and worst quality of a stretch of the curve, blended. */
function worth(curve, a, b, key) { let s = 0, low = 1; const n = Math.max(4, Math.ceil((b - a) / .25)); for (let i = 0; i <= n; i++) { const v = read(curve, a + (b - a) * i / n, key); s += v; low = Math.min(low, v); } return .5 * s / (n + 1) + .5 * low; }
/** Where to start a stretch of `need` seconds: the best part of the clip not shown yet. skip takes the next best. */
export function bestIn(clip, need, used = [], skip = 0) {
  const room = Math.max(0, clip.dur - need - .05); if (!room) return 0; const curve = clip.scan.curve, tries = [], N = Math.min(80, Math.ceil(room / .15));
  for (let i = 0; i <= N; i++) { const a = room * i / N, b = a + need; let v = worth(curve, a, b, 'q') + .015; if (a < .25 || b > clip.dur - .3) v *= .85; for (const [x, z] of used) v *= 1 - .8 * clamp((Math.min(b, z) - Math.max(a, x)) / need); tries.push([v, a]); }
  let pick; for (let k = 0; k <= skip && tries.length; k++) { pick = tries.reduce((m, x) => x[0] > m[0] * 1.001 ? x : m); if (k < skip) { const far = tries.filter(x => Math.abs(x[1] - pick[1]) > Math.max(.5, need * .7)); if (!far.length) break; tries.splice(0, tries.length, ...far); } } return pick[1];
}
/** How many seconds of a clip are worth watching in one go: the longest stretch that stays close to its best, up to `hi`. */
export function mainPart(clip, lo = 3.5, hi = 6) {
  const top = Math.min(hi, clip.dur - .15), c = clip.scan?.curve; if (!c || top <= lo) return Math.max(.5, Math.min(top, 5.5));
  const at = n => { const a = bestIn(clip, n); return worth(c, a, a + n, 'q'); }, goal = at(2) * .72; for (let n = top; n > lo; n -= .5) if (at(n) >= goal) return n; return lo;
}
export const panAt = (clip, t) => { const c = clip.scan?.curve; return c ? c.reduce((m, p) => Math.abs(p.t - t) < Math.abs(m.t - t) ? p : m).pan : [0, 0]; };

const sane = d => d && d.getFullYear() > 1999 && d < Date.now() + 864e5 ? +d : null;
/** When a photo was taken, from the text dates cameras write near the start of the file. */
export async function photoDate(file) {
  const s = new TextDecoder('latin1').decode(await file.slice(0, 262144).arrayBuffer()), all = [...s.matchAll(/((?:19|20)\d\d):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)/g)].map(m => sane(new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +m[6]))).filter(Boolean);
  return all.length ? Math.min(...all) : null;
}
export function scanPhoto(view) {
  const w = WIDE, h = Math.max(8, Math.round(w * view.height / view.width)), c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(view, 0, 0, w, h);
  const m = measure(x.getImageData(0, 0, w, h)); return { q: lit(m) * .9, look: looks(m) * .85 }; // a moving shot wins a close call
}
/** Scans a video in about `budget` ms or less. Gives { taken, scan }, and scan is null if the clip cannot be read this way. */
export async function scanVideo(file, budget = 5000) {
  let input, scan = null, taken = null; const until = performance.now() + budget;
  try {
    const mb = await import('../vendor/mediabunny.js'); input = new mb.Input({ source: new mb.BlobSource(file), formats: mb.ALL_FORMATS });
    const tags = await input.getMetadataTags().catch(() => null); taken = sane(tags?.creationTime || tags?.date);
    const tr = await input.getPrimaryVideoTrack(); if (!tr || !await tr.canDecode()) return { taken, scan };
    const first = await tr.getFirstTimestamp(), dur = await tr.computeDuration() - first, w = WIDE, h = Math.max(8, Math.round(w * await tr.getDisplayHeight() / await tr.getDisplayWidth()));
    const packets = new mb.EncodedPacketSink(tr), sink = new mb.CanvasSink(tr, { width: w, height: h, fit: 'fill', poolSize: 2 }), n = Math.round(clamp(dur / .5, 3, 28)), at = [];
    for (let i = 0; i < n; i++) { // a key frame close by is much quicker to open
      let t = first + Math.max(0, dur - .3) * i / (n - 1); const k = await packets.getKeyPacket(t, { metadataOnly: true }); if (k && t - k.timestamp < Math.min(.4, dur / n * .8)) t = Math.max(first, k.timestamp); if (!at.length || t > at.at(-1) + .24) at.push(t);
    }
    // coarse to fine, so a slow phone that runs out of time has still seen the whole clip
    const order = [at.filter((_, i) => i % 3 === 0), at.filter((_, i) => i % 3 === 1), at.filter((_, i) => i % 3 === 2)], got = [], x = Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d', { willReadFrequently: true });
    for (const pass of order) {
      const it = sink.canvasesAtTimestamps(pass.flatMap(t => [t, t + .1, t + .2]))[Symbol.asyncIterator]();
      for (const t of pass) { const f = []; for (let i = 0; i < 3; i++) { const r = (await it.next()).value; if (r) { x.drawImage(r.canvas, 0, 0, w, h); f.push(measure(x.getImageData(0, 0, w, h))); } } if (f.length > 1) got.push({ t: t - first, f }); if (performance.now() > until && got.length > 2) break; }
      await it.return?.(); if (performance.now() > until && got.length > 2) break;
    }
    if (got.length) { got.sort((a, b) => a.t - b.t); const curve = judge(got), len = Math.min(1.2, dur), c = { dur, scan: { curve } }, a = bestIn(c, len); scan = { curve, q: worth(curve, a, a + len, 'q'), look: worth(curve, a, a + len, 'look') }; }
  } catch (e) { console.warn('clip not scanned', e); } finally { try { input?.dispose(); } catch { } }
  return { taken, scan };
}

const opened = async file => { const mb = await import('../vendor/mediabunny.js'), input = new mb.Input({ source: new mb.BlobSource(file), formats: mb.ALL_FORMATS }); return { mb, input, tr: await input.getPrimaryVideoTrack() }; };
/** Length, size and stills of a video that the browser's own player would not open. */
export async function readStills(file, many) {
  const { mb, input, tr } = await opened(file);
  try {
    if (!tr || !await tr.canDecode()) throw new Error('unreadable');
    const first = await tr.getFirstTimestamp(), dur = await tr.computeDuration() - first, w = await tr.getDisplayWidth(), h = await tr.getDisplayHeight(), k = Math.min(1, 540 / w), sink = new mb.CanvasSink(tr, { width: Math.round(w * k), height: Math.round(h * k), fit: 'fill' });
    const at = dur > 1.5 ? many ? [.08, .7] : [.08, .5, .7, .92] : [], ts = [Math.min(1, dur * .3), ...at.map(x => dur * x)], pics = []; for (const t of ts) { const r = await sink.getCanvas(first + t); if (r) pics.push(r.canvas); } if (!pics.length) throw new Error('no picture');
    return { dur, w, h, poster: pics[0], frames: pics.slice(1) };
  } finally { input.dispose(); }
}
/** Why a video would not open: 'gone' (the file cannot be read), 'format' (no decoder for it) or 'busy'. */
export async function probe(file) {
  try { await file.slice(0, 64).arrayBuffer(); } catch { return { kind: 'gone' }; }
  try { const { input, tr } = await opened(file); try { const codec = { avc: 'H.264', hevc: 'HEVC', av1: 'AV1', vp9: 'VP9', vp8: 'VP8' }[tr?.codec ?? await tr?.getCodec?.()] || 'unknown format'; return { kind: tr && await tr.canDecode() ? 'busy' : 'format', codec }; } finally { input.dispose(); } } catch { return { kind: 'format', codec: 'unknown format' }; }
}
/** Puts clips in the order they were filmed, if every one of them says when that was. */
export function byDate(clips) {
  if (clips.length < 2 || clips.some(c => !c.taken) || new Set(clips.map(c => c.taken)).size < 2) return null;
  const r = clips.map((c, i) => [c, i]).sort((a, b) => a[0].taken - b[0].taken || a[1] - b[1]).map(x => x[0]); return r;
}
