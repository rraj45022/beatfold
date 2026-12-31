// Song analysis: tempo, beat times, bar starts and the strongest section.
const SR = 22050, N = 1024, HOP = 256;

function fftMags(re, im) { // in-place radix-2
  for (let i = 1, j = 0; i < N; i++) {
    let bit = N >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { const t = re[i]; re[i] = re[j]; re[j] = t; }
  }
  for (let len = 2; len <= N; len <<= 1) {
    const step = N / len, half = len >> 1;
    for (let i = 0; i < N; i += len) for (let k = 0; k < half; k++) {
      const wr = COS[k * step], wi = SIN[k * step], a = i + k, b = a + half;
      const xr = re[b] * wr - im[b] * wi, xi = re[b] * wi + im[b] * wr;
      re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
    }
  }
}
const COS = Float32Array.from({ length: N }, (_, i) => Math.cos(2 * Math.PI * i / N));
const SIN = Float32Array.from({ length: N }, (_, i) => -Math.sin(2 * Math.PI * i / N));
const WIN = Float32Array.from({ length: N }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / N));

export async function analyse(buffer) {
  const len = Math.min(buffer.duration, 600);
  const off = new OfflineAudioContext(1, Math.ceil(len * SR), SR);
  const src = off.createBufferSource(); src.buffer = buffer; src.connect(off.destination); src.start();
  const x = (await off.startRendering()).getChannelData(0);

  const frames = Math.max(1, Math.floor((x.length - N) / HOP));
  const flux = new Float32Array(frames), low = new Float32Array(frames), rms = new Float32Array(frames), kick = new Float32Array(frames), snare = new Float32Array(frames), plow = new Float32Array(181);
  let prev = new Float32Array(N / 2), cur = new Float32Array(N / 2);
  const re = new Float32Array(N), im = new Float32Array(N);
  for (let f = 0; f < frames; f++) {
    let e = 0;
    for (let i = 0; i < N; i++) { const v = x[f * HOP + i]; e += v * v; re[i] = v * WIN[i]; im[i] = 0; }
    rms[f] = Math.sqrt(e / N);
    fftMags(re, im);
    let all = 0, lo = 0, kk = 0;
    for (let b = 1; b < 9; b++) { const m = Math.hypot(re[b], im[b]); kk += Math.max(0, m - plow[b]); plow[b] = m; }
    kick[f] = f ? kk : 0; kk = 0;
    for (let b = 40; b < 181; b++) { const m = Math.hypot(re[b], im[b]); kk += Math.max(0, m - plow[b]); plow[b] = m; }
    snare[f] = f ? kk : 0;
    for (let b = 1; b < N / 2; b++) {
      cur[b] = Math.log1p(20 * Math.hypot(re[b], im[b]));
      const d = cur[b] - prev[b];
      if (d > 0) { all += d; if (b < 8) lo += d; }
    }
    flux[f] = f ? all / 100 + lo / 4 : 0; low[f] = f ? lo : 0;
    [prev, cur] = [cur, prev];
    if (f % 4000 === 3999) await new Promise(r => setTimeout(r)); // let the page breathe
  }
  // remove the slow-moving average, then normalise
  const on = new Float32Array(frames), R = 40; let sum = 0;
  for (let i = 0; i < Math.min(R, frames); i++) sum += flux[i];
  for (let i = 0, n = Math.min(R, frames); i < frames; i++) {
    if (i + R < frames) { sum += flux[i + R]; n++; }
    if (i - R - 1 >= 0) { sum -= flux[i - R - 1]; n--; }
    on[i] = Math.max(0, flux[i] - sum / n);
  }
  let m2 = 0; for (const v of on) m2 += v * v;
  const sd = Math.sqrt(m2 / frames) || 1;
  for (let i = 0; i < frames; i++) on[i] /= sd;

  // tempo by autocorrelation, leaning towards 120 bpm
  const fps = SR / HOP, minL = Math.floor(fps * 60 / 200), maxL = Math.ceil(fps * 60 / 55);
  const ac = new Float32Array(maxL * 2 + 2);
  for (let L = minL - 1; L < ac.length; L++) {
    let s = 0; for (let i = L; i < frames; i++) s += on[i] * on[i - L];
    ac[L] = s / Math.max(1, frames - L);
  }
  let best = Math.round(fps / 2), bs = -1;
  for (let L = minL; L <= maxL; L++) {
    const w = Math.exp(-.5 * (Math.log2(L / (fps / 2)) / .8) ** 2);
    const s = (ac[L] + .5 * Math.max(ac[2 * L - 1], ac[2 * L], ac[2 * L + 1])) * w;
    if (s > bs) { bs = s; best = L; }
  }
  const d = ac[best - 1] - 2 * ac[best] + ac[best + 1];
  const P = best + (d < 0 ? Math.max(-.5, Math.min(.5, .5 * (ac[best - 1] - ac[best + 1]) / d)) : 0);

  // dynamic-programming beat tracker (Ellis 2007)
  const score = new Float32Array(frames), back = new Int32Array(frames).fill(-1);
  const lo = Math.round(P * .5), hi = Math.round(P * 2);
  for (let i = 0; i < frames; i++) {
    let b = -1e9, bi = -1;
    for (let k = lo; k <= hi && i - k >= 0; k++) {
      const s = score[i - k] - 100 * Math.log(k / P) ** 2;
      if (s > b) { b = s; bi = i - k; }
    }
    score[i] = on[i] + (bi >= 0 && b > 0 ? b : 0); back[i] = bi >= 0 && b > 0 ? bi : -1;
  }
  let e = Math.max(0, frames - Math.ceil(P));
  for (let i = e; i < frames; i++) if (score[i] > score[e]) e = i;
  const idx = []; for (let i = e; i >= 0; i = back[i]) idx.unshift(i);
  let marks = idx, period = P;
  // Most songs hold one tempo. Fit a single grid over the whole track, led by kick and snare, so a
  // busy off-beat bass cannot drag the tracker half a beat late. Songs that drift keep the free tracker.
  const unit = a => { let v = 0; for (const x of a) v += x * x; v = Math.sqrt(v / a.length) || 1; return a.map(x => Math.min(6, x / v)); };
  const uk = unit(kick), us = unit(snare), uo = unit(on), hitAt = new Float32Array(frames);
  for (let i = 1; i < frames - 1; i++) for (let k = i - 1; k <= i + 1; k++) hitAt[i] = Math.max(hitAt[i], uo[k] + 1.5 * uk[k] + us[k]);
  const beatsIn = frames / P, step = .5 / beatsIn; let gs = -1, gp = P, go = 0;
  for (let p = P * .99; p <= P * 1.01; p += step) for (let o = 0; o < p; o++) {
    let v = 0, c = 0; for (let x = o; x < frames; x += p) { v += hitAt[Math.round(x)] || 0; c++; }
    if (v / c > gs) { gs = v / c; gp = p; go = o; }
  }
  let free = 0; for (const i of idx) free += hitAt[i]; free /= idx.length || 1;
  if (gs > free * .82) { period = gp; marks = []; for (let x = go; x < frames; x += gp) marks.push(x); }
  let beats = marks.map(i => (i * HOP + N * .72) / SR); // onsets register before the window centre reaches them
  const per = period / fps;
  if (beats.length < 8) beats = Array.from({ length: Math.floor(len / per) }, (_, i) => i * per);
  while (beats[0] > per) beats.unshift(beats[0] - per);
  while (beats.at(-1) + per < len) beats.push(beats.at(-1) + per);

  // which of every four beats starts the bar: the one with most new bass
  const at = (arr, t, r) => { let s = 0; const c = Math.round(t * fps); for (let i = c - r; i <= c + r; i++) s += arr[i] || 0; return s; };
  const ph = [0, 0, 0, 0]; beats.forEach((t, i) => ph[i % 4] += at(kick, t - .02, 2) + at(low, t - .02, 2) * .2);
  let bar = ph.indexOf(Math.max(...ph));
  if (period !== P && beats[0] < .2 && ph[0] > ph[bar] * .8) bar = 0; // too close to call: a track that starts on its first beat starts on a bar
  const energy = beats.map(t => at(rms, t + per / 2, Math.round(period / 2)));

  const peaks = new Float32Array(600); let pm = 0;
  for (let i = 0; i < 600; i++) {
    const a = Math.floor(i * frames / 600), z = Math.max(a + 1, Math.floor((i + 1) * frames / 600));
    for (let f = a; f < z; f++) peaks[i] = Math.max(peaks[i], rms[f] || 0);
    pm = Math.max(pm, peaks[i]);
  }
  return { beats, steady: period !== P, bar, energy, peaks: peaks.map(v => v / (pm || 1)), bpm: 60 / per, dur: len };
}

// A stretch of the song as the template sees it: beats relative to its start, whole bars only.
export function grid(song, start, seconds) {
  const { beats, bar } = song, per = 60 / song.bpm;
  const step = per < .36 ? 2 : 1; // very fast songs cut on every other beat
  const bars = beats.map((_, i) => i).filter(i => i % 4 === bar && (step === 1 || ((i - bar) / 4) % 2 === 0));
  let i0 = bars[0] ?? 0;
  for (const i of bars) if (Math.abs(beats[i] - start) < Math.abs(beats[i0] - start)) i0 = i;
  let n = Math.max(12, Math.round(seconds / (per * step) / 4) * 4);
  const fit = i => beats[i] + n * per * step <= song.dur + .05;
  while (!fit(i0) && bars.some(i => i < i0)) i0 = bars.filter(i => i < i0).at(-1);
  while (!fit(i0) && n > 12) n -= 4;
  const t0 = beats[i0], b = [];
  for (let i = 0; i <= n; i++) { const k = i0 + i * step; b.push((beats[k] ?? beats.at(-1) + (k - beats.length + 1) * per) - t0); }
  return makeGrid(b, t0);
}
export function makeGrid(b, t0 = 0) {
  const n = b.length - 1;
  return {
    n, t0, dur: b[n], beats: b,
    at(x) { const i = Math.max(0, Math.min(n - 1, Math.floor(x))); return b[i] + (x - i) * (b[i + 1] - b[i]); },
    pos(t) { let i = 0; while (i < n - 1 && t >= b[i + 1]) i++; return i + (t - b[i]) / (b[i + 1] - b[i]); }
  };
}
// The same song made longer: its last full stretch repeats, joined on a bar.
export function lengthen(buffer, song, seconds) {
  const { beats, bar, energy: E } = song, sr = buffer.sampleRate; if (seconds <= song.dur || beats.length < 24) return { buffer, song };
  const mid = [...E].sort((a, b) => a - b)[E.length >> 1]; let b = beats.length - 1; while (b > 20 && ((b - bar) % 4 || E[b - 1] < mid * .7 || E[b - 4] < mid * .7 || beats[b] > song.dur - .1)) b--; // before any fade-out
  let size = 4; for (const x of [8, 16, 32]) if (b - x >= Math.max(4, b * .3)) size = x; const a = b - size, ta = beats[a], tb = beats[b], turn = tb - ta, reps = Math.ceil((seconds - tb) / turn), X = Math.round(.015 * sr);
  const A = Math.round(ta * sr), B = Math.round(tb * sr), T = B - A, out = new AudioBuffer({ numberOfChannels: buffer.numberOfChannels, length: B + reps * T, sampleRate: sr });
  for (let c = 0; c < buffer.numberOfChannels; c++) { const x = buffer.getChannelData(c), y = out.getChannelData(c); y.set(x.subarray(0, B)); for (let r = 0; r < reps; r++) { const at = B + r * T; for (let i = 0; i < X; i++) { const k = (i + 1) / X; y[at - X + i] = y[at - X + i] * (1 - k) + x[A - X + i] * k; } y.set(x.subarray(A, B), at); } }
  const more = beats.slice(0, b), en = [...E].slice(0, b); for (let r = 0; r < reps; r++) for (let i = a; i < b; i++) { more.push(beats[i] + (r + 1) * turn); en.push(E[i]); }
  const dur = out.duration, peaks = Float32Array.from({ length: 600 }, (_, i) => { let t = i / 600 * dur; if (t >= tb) t = ta + (t - tb) % turn; return song.peaks[Math.min(599, Math.floor(t / song.dur * 600))]; }); return { buffer: out, song: { ...song, beats: more, energy: en, peaks, dur } };
}
// The bar where the song lifts the most, with `lead` seconds before it and `tail` after. Null if it never does.
export function findDrop(song, lead, tail) {
  const { beats, bar, energy: E } = song; let at = null, top = 0; const mean = (a, b) => { let s = 0; for (let i = a; i < b; i++) s += E[i]; return s / (b - a); };
  for (let i = bar; i + 8 <= E.length; i += 4) { if (i < 4 || beats[i] < lead - .05 || beats[i] + tail > song.dur + .05) continue; const v = mean(i, i + 8) - mean(Math.max(0, i - 8), i); if (v > top * 1.02) { top = v; at = beats[i]; } }
  return at;
}
// Start of the most energetic stretch, with one quieter bar of run-up if there is one.
export function bestStart(song, seconds) {
  const n = Math.max(4, Math.round(seconds * song.bpm / 60)), E = song.energy; let best = song.bar, bs = -1;
  for (let i = song.bar; i + n <= E.length; i += 4) {
    let s = 0; for (let k = 4; k < n; k++) s += E[i + k];
    s /= n - 4; let intro = 0; for (let k = 0; k < 4; k++) intro += E[i + k] / 4;
    s += .25 * Math.max(0, s - intro);
    if (s > bs * 1.005) { bs = s; best = i; }
  }
  return song.beats[best] ?? 0;
}

// An original demo track, synthesised so the site ships without anyone's music.
export async function demoSong() {
  const bpm = 124, q = 60 / bpm, bars = 24, sr = 44100, c = new OfflineAudioContext(2, Math.ceil(bars * 4 * q * sr), sr);
  const out = c.createDynamicsCompressor(); out.threshold.value = -14; const vol = c.createGain(); vol.gain.value = .8; out.connect(vol).connect(c.destination);
  const duck = c.createGain(); duck.connect(out);
  const noise = c.createBuffer(1, sr, sr), nd = noise.getChannelData(0); let seed = 7;
  for (let i = 0; i < sr; i++) { seed = seed * 16807 % 2147483647; nd[i] = seed / 1073741824 - 1; }
  const env = (t, a, d, dest) => { const g = c.createGain(); g.gain.setValueAtTime(a, t); g.gain.exponentialRampToValueAtTime(.001, t + d); g.connect(dest); return g; };
  const kick = t => { const o = c.createOscillator(); o.frequency.setValueAtTime(160, t); o.frequency.exponentialRampToValueAtTime(44, t + .11); o.connect(env(t, 1, .32, out)); o.start(t); o.stop(t + .34); duck.gain.setValueAtTime(.3, t); duck.gain.linearRampToValueAtTime(1, t + q * .7); };
  const hiss = (t, a, d, f, type = 'highpass') => { const s = c.createBufferSource(), fl = c.createBiquadFilter(); s.buffer = noise; fl.type = type; fl.frequency.value = f; s.connect(fl).connect(env(t, a, d, out)); s.start(t); s.stop(t + d); };
  const note = (t, midi, d, a, type, cut) => { const f = c.createBiquadFilter(); f.frequency.setValueAtTime(cut, t); f.frequency.exponentialRampToValueAtTime(cut * .3, t + d); f.connect(env(t, a, d, duck)); for (const det of [-7, 7]) { const o = c.createOscillator(); o.type = type; o.detune.value = det; o.frequency.value = 440 * 2 ** ((midi - 69) / 12); o.connect(f); o.start(t); o.stop(t + d); } };
  const roots = [45, 41, 48, 43], chords = [[57, 60, 64, 71], [57, 60, 65, 69], [55, 60, 64, 71], [55, 59, 62, 69]], riff = [0, 3, 6, 8, 11, 14];
  for (let b = 0; b < bars; b++) {
    const T = b * 4 * q, h = b % 4, full = b >= 8 && b !== 15;
    for (const m of chords[h]) note(T, m, q * 4, .06, 'sawtooth', full ? 2400 : 900);
    if (b >= 4) for (const s of riff) note(T + s * q / 4, chords[h][s % 4] + 12, .22, full ? .11 : .06, 'square', 2600);
    for (let i = 0; i < 4; i++) {
      const t = T + i * q;
      if (b >= 2 && b !== 15) kick(t);
      if (b >= 4) hiss(t + q / 2, .16, .06, 8000);
      if (full) { note(t + q / 2, roots[h] - 12, q * .45, .5, 'sawtooth', 420); if (i % 2) hiss(t, .4, .16, 1700, 'bandpass'); for (const s of [.25, .75]) hiss(t + q * s, .06, .03, 9000); }
    }
    if (b === 7 || b === 15) for (let i = 0; i < 16; i++) hiss(T + i * q / 4, .04 + i * .018, .08, 2200, 'bandpass');
    if (b === 8 || b === 16) hiss(T, .35, .9, 5000);
  }
  return c.startRendering();
}
