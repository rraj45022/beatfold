// Times typed words to a voice recording, with no speech recognition: it finds where the voice is
// speaking, then shares that time out by how long each word takes to say. Commas and full stops
// are steered towards the pauses.
const STEP = .01;

/** Loudness every 10 ms, plus the level that separates voice from background. */
function level(buffer) {
  const n = Math.round(buffer.sampleRate * STEP), frames = Math.floor(buffer.length / n), e = new Float32Array(frames);
  for (let c = 0; c < buffer.numberOfChannels; c++) { const x = buffer.getChannelData(c); for (let f = 0; f < frames; f++) { let s = 0; for (let i = f * n, z = i + n; i < z; i++) s += x[i] * x[i]; e[f] += s / n / buffer.numberOfChannels; } }
  const db = e.map(v => 10 * Math.log10(v + 1e-10)), sorted = Float32Array.from(db).sort(), at = q => sorted[Math.min(frames - 1, Math.floor(q * frames))] ?? -100;
  const loud = at(.95), floor = at(.05); return { db, loud, gate: Math.max(loud - 23, Math.min(floor + 10, loud - 14)) };
}

/** Stretches of speech as [start, end] in seconds. Gaps under 90 ms are part of a word. */
export function speech(buffer) {
  const { db, loud, gate } = level(buffer); if (loud < -55) return []; const r = [];
  for (let i = 0; i < db.length; i++) if (db[i] > gate) { const l = r.at(-1); if (l && i - l[1] <= 9) l[1] = i + 1; else r.push([i, i + 1]); }
  return r.filter(([a, b]) => b - a >= 5).map(([a, b]) => [a * STEP, b * STEP]);
}

// Rough time a word takes to say, in syllables. Scripts without Latin vowels go by letters.
export function weight(word) {
  const w = word.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{M}\p{N}]/gu, ''); if (!w) return .3;
  if (/^\d+$/.test(w)) return w.length * 1.6;
  if (!/[a-z]/.test(w)) return Math.max(1, [...w].length * .45);
  let s = (w.match(/[aeiouy]+/g) || []).length; if (/[^aeiouyl]e$/.test(w) && s > 1) s--;
  return Math.max(1, s) * .6 + w.length * .13;
}
const stop = w => /[.!?…।]["'”’)]*$/.test(w) ? 2 : /[,;:—–]["'”’)]*$/.test(w) ? 1 : 0;

/** Returns [{ w, a, b }] with start and end times in seconds. */
export function align(buffer, text) {
  const words = text.trim().split(/\s+/).filter(Boolean), n = words.length; if (!n) return [];
  let seg = speech(buffer); if (!seg.length) seg = [[0, buffer.duration]];
  while (seg.length > n) { let k = 1; for (let i = 2; i < seg.length; i++) if (seg[i][0] - seg[i - 1][1] < seg[k][0] - seg[k - 1][1]) k = i; seg[k - 1][1] = seg[k][1]; seg.splice(k, 1); }
  const W = words.map(weight), sum = [0]; W.forEach(x => sum.push(sum.at(-1) + x));
  const m = seg.length, len = seg.map(([a, b]) => b - a), rate = len.reduce((a, b) => a + b) / sum[n];
  // best[i][j]: cheapest way to say the first j words in the first i stretches of speech
  const best = Array.from({ length: m + 1 }, () => new Float64Array(n + 1).fill(Infinity)), from = Array.from({ length: m + 1 }, () => new Int32Array(n + 1)); best[0][0] = 0;
  for (let i = 1; i <= m; i++) {
    const gap = i < m ? seg[i][0] - seg[i - 1][1] : 0;
    for (let j = i; j <= n - (m - i); j++) {
      const p = stop(words[j - 1]), edge = i < m ? (p ? -Math.min(gap, .6) * p : Math.min(gap, .6) * 2.5) : 0;
      for (let k = i - 1; k < j; k++) {
        if (best[i - 1][k] === Infinity) continue; let run = 0; for (let q = k; q < j - 1; q++) run += stop(words[q]) === 2 ? .35 : 0; // a full stop with no pause after it is unlikely
        const goal = (sum[j] - sum[k]) * rate, d = Math.log(len[i - 1] / goal), v = best[i - 1][k] + d * d * goal + edge + run; if (v < best[i][j]) { best[i][j] = v; from[i][j] = k; }
      }
    }
  }
  const out = []; for (let i = m, j = n; i > 0; i--) { const k = from[i][j], [a, b] = seg[i - 1], per = (b - a) / (sum[j] - sum[k]); for (let q = j - 1; q >= k; q--) out.unshift({ w: words[q], a: a + (sum[q] - sum[k]) * per, b: a + (sum[q + 1] - sum[k]) * per }); j = k; }
  return out;
}

/** Trims silence from both ends and brings the voice to an even loudness. */
export function tidy(ctx, buffer) {
  const s = speech(buffer); if (!s.length) return null;
  const sr = buffer.sampleRate, a = Math.max(0, Math.floor((s[0][0] - .12) * sr)), z = Math.min(buffer.length, Math.ceil((s.at(-1)[1] + .25) * sr)), out = ctx.createBuffer(1, z - a, sr), y = out.getChannelData(0);
  for (let c = 0; c < buffer.numberOfChannels; c++) { const x = buffer.getChannelData(c); for (let i = a; i < z; i++) y[i - a] += x[i] / buffer.numberOfChannels; }
  let e = 0, n = 0; for (const [p, q] of s) for (let i = Math.floor(p * sr) - a, end = Math.min(y.length, Math.floor(q * sr) - a); i < end; i++) { e += y[i] * y[i]; n++; }
  const gain = Math.min(12, .16 / (Math.sqrt(e / n) || 1)), fade = Math.min(sr * .01, y.length / 2);
  for (let i = 0; i < y.length; i++) y[i] = Math.tanh(y[i] * gain * Math.min(1, i / fade, (y.length - 1 - i) / fade)); // soft limit, short fades
  return out;
}
