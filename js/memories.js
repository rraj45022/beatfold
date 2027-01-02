// Three templates for lots of pictures at once. P.pics holds small stills of every clip,
// so hundreds can move without playing hundreds of videos. The first clip is always the star.
import { W, H, tall, wide, vy, out, inout, back, clamp, hash, words, on } from './render.js';

const UNB = '800 $px Unbounded, "Arial Black", sans-serif', OUT = '600 $px Outfit, system-ui, sans-serif', SYNE = '800 $px Syne, "Arial Black", sans-serif', INS = 'italic 400 $px "Instrument Serif", Georgia, serif';
const TAU = Math.PI * 2, mix = (a, b, k) => a + (b - a) * k;
const soft = (c, blur = 40, col = 'rgba(0,0,0,.55)') => { c.shadowColor = col; c.shadowBlur = blur * c.canvas.width / W; };
// Letters appear one after another, as if typed.
const typed = (K, s, q, ...a) => K.says(s, () => typed1(K, s, q, ...a), q);
const typed1 = (K, s, q, x, y, font, px, col, o = {}) => { const n = Math.floor(clamp(q) * s.length + .001); if (n < 1) return; const c = K.c; c.save(); soft(c, 30); c.font = font.replace('$', px); const w = c.measureText(s).width, k = Math.min(1, (o.max || W * .84) / w); c.translate(x - w * k / 2, y); c.scale(k, k); c.textAlign = 'left'; c.fillStyle = col; c.globalAlpha *= o.a ?? 1; c.fillText(s.slice(0, n), 0, 0); c.restore(); };
// Fireworks: a burst every beat from beat `from`, drawn as falling sparks.
const sparks = (K, q, cols, count = 5) => {
  const c = K.c; c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
  for (let b = 0; b < count; b++) {
    const u = (q - b * .75) / 2.6; if (u <= 0 || u >= 1) continue; const x = b ? (160 + hash(b * 7) * 760) * W / 1080 : W / 2, y = vy(b ? 260 + hash(b * 3 + 1) * 620 : 860), R = b ? 380 + 240 * hash(b) : 900;
    for (let i = 0; i < (b ? 54 : 110); i++) { const a = i * 2.399 + b, v = R * (.35 + .65 * hash(i + b * 90)), at = e => [x + Math.cos(a) * v * out(e, 3), y + Math.sin(a) * v * out(e, 3) + 330 * e * e]; const [x1, y1] = at(u), [x0, y0] = at(Math.max(0, u - .05)); c.globalAlpha = (1 - u) ** 1.4 * (.55 + .45 * Math.sin(i * 9 + q * 26)); c.strokeStyle = cols[i % cols.length]; c.lineWidth = 3 + 5 * hash(i * 3) * (1 - u); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }
  }
  c.restore();
};

// ------------------------------------------------------------------ Year Roll
const today = new Date(), Y = today.getFullYear() - (today.getMonth() < 6 ? 1 : 0);
const yearroll = {
  id: 'yearroll', many: true, cover: n => yearroll.land(n) + 1.5, land: n => Math.max(8, Math.min(32, n - 4, 4 * Math.round(n * .66 / 4))), name: 'Year Roll', use: 'New Year, birthdays, anniversaries', song: 'midnightturn', tip: 'The first one is the background. The rest flash past as memories, so add lots.',
  about: 'Your whole year flies past while the number ticks over on the beat. Then it lands, full of your photos.', quiet: { line: '', end: '' },
  demo: ['dusk', 'ridge', 'sea', 'balloons', 'drive', 'cup', 'dunes', 'citrus', 'tunnel', 'bottle'], accents: ['#ffd27a', '#ff9fc0', '#9fd8ff', '#ffffff'], fonts: ['Unbounded'],
  fields: [['from', 'Year or age ending', String(Y)], ['to', 'Year or age starting', String(Y + 1)], ['line', 'Line under it', 'to new beginnings'], ['end', 'Last line', 'see you on the other side']],
  caption(K, ph, i, u, A) { // words rise into a glowing line
    const c = K.c; c.font = OUT.replace('$', 92); const sp = 26, ws = ph.map(w => c.measureText(w.w).width), rows = [[]]; let x = 0; ph.forEach((w, k) => { if (x + ws[k] > 900 && rows.at(-1).length) { rows.push([]); x = 0; } rows.at(-1).push(k); x += ws[k] + sp; });
    soft(c, 36, 'rgba(10,4,24,.95)'); c.textAlign = 'left'; rows.forEach((r, j) => { let px = W / 2 - r.reduce((s, k) => s + ws[k] + sp, -sp) / 2; for (const k of r) { const e = out((u - ph[k].a + .06) * 5); if (e > 0) { c.save(); c.globalAlpha = e; c.fillStyle = k === i ? A : '#ffffff'; c.fillText(ph[k].w, px, 1390 + j * 112 + 46 * (1 - e)); c.restore(); } px += ws[k] + sp; } });
  },
  build(P) {
    const MY = vy(900), NY = tall() ? 960 : H * .47, NW = wide() ? 1300 : 960, big = wide() ? 1.3 : 1; // middle of the picture; middle and width of the number
    const { n, F, accent: A, pics } = P, D = yearroll.land(n), bg = P.shot(0, n, .6), len = Math.max(F.from.length, F.to.length), a = [...F.from.padStart(len)], b = [...F.to.padStart(len)], T = [];
    for (let j = 0, id = 0; j < 2 * D - 1; j++) { const left = 1 - j / (2 * D), m = Math.round(11 * left ** 1.15 + (j < 4 ? 5 : .6)); for (let k = 0; k < m; k++, id++) { const h = s => hash(id * 1.37 + s * 51), z = h(1) ** 1.7, ar = [1.45, .75, 1, 1.45][Math.floor(h(2) * 4)], w = mix(130, 520, z) * Math.sqrt(ar); T.push({ t: j / 2 + h(3) * .4, life: mix(.5, 1.7, h(4)), x: -40 + h(5) * (W + 80), y: 60 + h(6) * (H - 120), w, h: w / ar, z, pic: id % pics.length, a: h(7) > .75 ? .7 : 1, front: z > .35 && h(8) > .55 && j < D }); } }
    T.sort((p, q) => p.z - q.z); const still = b.findIndex((ch, i) => ch !== a[i]) < 0 ? 1 : b.findIndex((ch, i) => ch !== a[i]) / len; // share of the number that never moves
    const memories = (K, q, front) => { const c = K.c; for (const m of T) { const u = q - m.t; if (m.front !== front || u < 0 || u > m.life) continue; const burst = m.t < 1.6 ? out(u * 1.5, 3) : 1, g = burst * (1 + .1 * u * (.4 + m.z * 2)), e = out(u * 6), s = .82 + .18 * e, w = m.w * s, h = m.h * s, x = W / 2 + (m.x - W / 2) * g, y = MY + (m.y - MY) * g; c.save(); c.globalAlpha = m.a * clamp((m.life - u) * 7); c.fillStyle = 'rgba(8,3,18,.3)'; c.fillRect(x - w / 2 + 8, y - h / 2 + 14, w, h); K.pic(pics[m.pic], x - w / 2, y - h / 2, w, h); if (e < 1) { c.globalAlpha *= .7 * (1 - e); c.fillStyle = '#fff'; c.fillRect(x - w / 2, y - h / 2, w, h); } c.restore(); } };
    // After the landing the year replays behind the number, in a new layout every four beats, until the last four.
    const back0 = D + 4, back1 = n - 4, full = {}; for (let q = back0; q < back1; q++) if (Math.floor((q - back0) / 4) % 4 === 0) full[q] = P.shot(q, q + 1);
    const replay = (K, q) => {
      const c = K.c, v = q - back0, block = Math.floor(v / 4), w = v % 4, i0 = block * 13 + 1, pop = x => out(x * 3, 3), at = i => pics[(i % pics.length + pics.length) % pics.length], kind = block % 4;
      if (kind === 0) { const s = full[Math.floor(q)], f = q % 1; if (s) { c.save(); c.translate(W / 2, H / 2); c.rotate((Math.floor(q) % 2 ? .05 : -.05) * (1 - pop(f))); const z = 1.1 + .25 * (1 - pop(f)); c.scale(z, z); K.img(s, -W / 2, -H / 2, W, H, { z: 1.02, punch: .5 }); c.restore(); } }
      if (kind === 1) { // photos stream out of the number towards you
        K.fill('#12062a', .55); const N = 44, L = []; for (let i = 0; i < N; i++) { const p = ((i / N + v * .16 + .12 * out(w % 1, 3) / 4) % 1), lap = Math.floor(i / N + v * .16); L.push([p, i, lap]); } L.sort((a, b) => a[0] - b[0]);
        for (const [p, i, lap] of L) { const a = i * 2.399, d = p ** 2.2 * 1500, z = 40 + p ** 1.8 * 620, m = at(i + lap * N), ar = m.big.width / m.big.height, h = z / Math.sqrt(ar), wd = h * ar; c.save(); c.globalAlpha = clamp(p * 6) * clamp((1 - p) * 6); c.translate(W / 2 + Math.cos(a) * (150 + d * .8) * W / 1080, MY + Math.sin(a) * (60 + d)); c.rotate(Math.sin(i * 5) * .25 * p); K.pic(m, -wd / 2, -h / 2, wd, h); c.restore(); }
      }
      if (kind === 2) for (let k = 0, nx = wide() ? 3 : 2, w1 = W / nx, h1 = H * nx / 6; k < 6; k++) { // six windows, two of them changing on every half beat
        const turn = Math.floor((v * 2 + (k * 2) % 3) / 3), f = ((v * 2 + (k * 2) % 3) % 3) / 2, e = v < .5 ? pop(v * 2 - k * .1) : pop(f), x = (k % nx) * w1, y = Math.floor(k / nx) * h1; c.save(); c.beginPath(); c.rect(x + 5, y + 5, w1 - 10, h1 - 10); c.clip(); const z = 1.3 - .24 * e + .03 * f; c.translate(x + w1 / 2, y + h1 / 2); c.scale(z, z); K.pic(at(i0 + k + turn * 6), -w1 / 2, -h1 / 2, w1, h1); c.restore(); if (v > .5 && f < .3) { c.save(); c.globalAlpha = .4 * (1 - f / .3); c.fillStyle = '#fff'; c.fillRect(x, y, w1, h1); c.restore(); }
      }
      if (kind === 3) { const go = Math.floor(w) + out(w % 1, 3); K.fill('#0c0519'); const rows = tall() ? 5 : 3, h1 = H / rows; for (let r = 0; r < rows; r++) for (let k = -2; k < W / 340 + 2; k++) { const off = (go * (r % 2 ? 1 : -1) * 210) % 340, idx = k - (r % 2 ? 1 : -1) * Math.floor(go * 210 / 340); K.pic(at(i0 + r * 9 + idx), k * 340 + off + 6, r * h1 + 6, 328, h1 - 12); } } // rows sliding against each other, a step a beat
      K.fill('#12062a', kind === 1 ? 0 : .3); K.fill('#fff', .55 * clamp(1 - w * 4));
    };
    // The number. Characters that change climb one notch on every beat until the drop.
    const number = (K, c, q, col, shadow) => K.says('', () => number1(K, c, q, col, shadow), 1, q >= D ? 'to' : 'from');
    const number1 = (K, c, q, col, shadow) => {
      c.save(); c.font = UNB.replace('$', 300); const ws = b.map((ch, i) => Math.max(c.measureText(ch).width, c.measureText(a[i]).width)), tot = ws.reduce((s, w) => s + w, 0), k = Math.min(1.25 * big, NW / tot), pop = q >= D ? 1 + .22 * Math.exp(-(q - D) * 3.2) : 1 + .012 * K.hit; c.translate(W / 2, NY); c.scale(k * pop, k * pop); c.textAlign = 'center'; c.fillStyle = col; if (shadow) soft(c, 50, 'rgba(20,6,40,.6)');
      const N = D - 4, st = clamp(q - 4, 0, N), r = q >= D ? 1 : .86 * (Math.floor(st) + out((st % 1) * 2.4)) / N; let x = -tot / 2; const g = c.globalAlpha;
      b.forEach((ch, i) => { const X = x + ws[i] / 2, up = out((q - 1.5 - i * .22) * 1.6), SL = 330; x += ws[i]; if (up <= 0) return; const put = (s, y, al) => { if (al > .01) { c.globalAlpha = g * al * clamp(up * 2); const edge = shadow && q >= D ? 18 * clamp((D + 3 - q) * 1.2) : 0; if (edge > .5) { c.lineJoin = 'round'; c.lineWidth = edge; c.strokeStyle = col; c.strokeText(s, X, 105 + y + 140 * (1 - up)); } c.fillText(s, X, 105 + y + 140 * (1 - up)); } };
        if (a[i] === ch) return put(ch, 0, 1); put(a[i], -SL * r, q >= D ? 0 : clamp(1.5 - r * 1.25)); put(ch, SL * (1 - r), q >= D ? 1 : clamp((q - 4) * 1.5) * (.35 + .65 * r)); });
      c.restore();
    };
    P.scene(0, n, (K, q) => {
      const c = K.c, u = q - D, land = u >= 0;
      K.img(bg, 0, 0, W, H, { z: 1.08 + .1 * q / n + (land ? .1 * Math.exp(-u * 2.5) : 0), punch: .35, mono: land ? 0 : .4 * clamp(q / 2) }); K.fill('#1a0b33', land ? .12 : .3); { const g = c.createRadialGradient(W / 2, MY, 0, W / 2, MY, 760 * big); g.addColorStop(0, '#12062866'); g.addColorStop(1, '#12062800'); K.fill(g); }
      const again = q >= back0 && q < back1; if (again) replay(K, q); if (q >= back1 && back1 > back0) K.fill('#fff', .6 * clamp(1 - (q - back1) * 3));
      memories(K, q, false); if (q > 1.4) number(K, c, q, '#ffffff', true); memories(K, q, true);
      if (land) {
        if (u < 3) { const L = K.layer('num'), main = K.c; number(K, L, q, '#ffffff'); L.globalCompositeOperation = 'source-in'; const f = K.layer('fill'); K.c = f; for (let j = 0; j < 7; j++) for (let i = -1; i < W / 160 + 1; i++) K.pic(pics[(j * 5 + i * 3 + 11) % pics.length], i * 160 + (j % 2 ? 1 : -1) * u * 60, NY - 320 + j * 110, 160, 110); K.c = main; L.setTransform(1, 0, 0, 1, 0, 0); L.drawImage(K.tmp.fill, 0, 0); K.raw(r => { r.globalAlpha = clamp((3 - u) * 1.2); r.drawImage(K.tmp.num, 0, 0); }); }
        c.save(); c.strokeStyle = A; c.globalAlpha = clamp(1 - u * .8); c.lineWidth = 60 * clamp(1 - u); if (u < 1) { c.beginPath(); c.arc(W / 2, MY, 1500 * out(u, 3), 0, TAU); c.stroke(); } c.restore();
        sparks(K, u, [A, '#ffffff', '#ffb46b', '#ff7fa8'], Math.ceil((n - D) / .75)); K.fill('#fff', .92 * clamp(1 - u * 3.2)); if (u < .7) K.rush(.12 * (1 - u / .7));
      }
      { const go = land ? inout(u * 1.2) : 0, low = still < .3 ? 1 : 0; typed(K, F.line, (q - 4) / 3, mix(low ? W / 2 : (W - NW) / 2 + still * NW / 2, W / 2, go), mix(low ? (tall() ? 1480 : H * .9) : NY + 220 * big, NY + 220 * big, go), OUT, mix(70, 82, go), land ? A : '#ffffff', { max: low || land ? 900 : Math.max(300, still * NW - 40) }); } if (land) typed(K, F.end, again ? 0 : (q - Math.max(D + 1.5, back1 > back0 ? back1 + .2 : 0)) / 2, W / 2, tall() ? 1700 : H * .93, OUT, 56, '#ffffff', { a: .95 }); K.grain(.12);
    });
  }
};

// ------------------------------------------------------------------ Fly Through
const flythrough = {
  id: 'flythrough', many: true, name: 'Fly Through', use: 'Recaps, trips, events, portfolios', song: 'firstfold', tip: 'All of them hang on the walls. You fly into the first few, so put your best ones first.',
  about: 'A flight down a corridor of your photos, straight into one picture and out the other side.', quiet: { notes: '' },
  demo: ['drive', 'balloons', 'sea', 'tunnel', 'dusk', 'dunes', 'citrus', 'ridge', 'cup', 'ring'], accents: ['#7c5cff', '#ff4d6d', '#12b5a6', '#f4b400'], fonts: ['Syne'],
  fields: [['title', 'Title', 'WHAT A YEAR'], ['notes', 'Flying words, separated by commas', 'new places, old friends, late nights, big moves'], ['end', 'End card', 'ONE MORE TIME'], ['handle', 'Handle', '@yourname']],
  caption(K, ph, i, u, A) { // each word arrives from far away
    const w = ph[i]; if (!w) return; const c = K.c, e = out((u - w.a + .06) * 5), s = w.w.replace(/[.,]$/, '').toUpperCase(); c.translate(W / 2, 1400); c.font = SYNE.replace('$', 190); const m = c.measureText(s).width, k = Math.min(1, 920 / m) * (.25 + .75 * e); c.scale(k, k); c.textAlign = 'center'; c.textBaseline = 'middle'; c.globalAlpha = clamp(e * 2); c.lineJoin = 'round'; c.lineWidth = 46; c.strokeStyle = i === ph.length - 1 ? A : '#0a0714'; c.strokeText(s, 0, 0); c.fillStyle = i === ph.length - 1 ? on(A) : '#ffffff'; c.fillText(s, 0, 0);
  },
  build(P) {
    const { n, F, accent: A, pics } = P, notes = words(F.notes), end = n - 4, f = 1000, X = W / 2 - 20, RN = Math.round(H / 480), RH = (H + 80) / RN, CL = 640; let k = 0, prev = null, base = 0;
    const word = () => notes.length ? notes[k++ % notes.length].toUpperCase() : '';
    const hall = (K, zc, stop) => { // walls are drawn in vertical slices, far to near, which gives true perspective
      const c = K.c, far = 7600, g = c.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, 1150); g.addColorStop(0, A); g.addColorStop(.12, A + 'aa'); g.addColorStop(.55, '#140c26'); g.addColorStop(1, '#07040f'); c.fillStyle = '#07040f'; c.fillRect(-300, -300, W + 600, H + 600); c.fillStyle = g; c.fillRect(-300, -300, W + 600, H + 600);
      c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = A; for (let i = 0; i < 12; i++) { const z = ((i * 640 - zc) % far + far) % far + 120, s = f / z; c.globalAlpha = .5 * clamp(1 - z / far); c.lineWidth = 10 * s; c.strokeRect(W / 2 - X * s, H / 2 - (H / 2 + 80) * s, 2 * X * s, (H + 160) * s); } c.restore();
      const first = Math.floor((zc + 260) / CL), last = Math.floor((zc + Math.min(far, stop ?? far)) / CL);
      for (let col = last; col >= first; col--) for (let row = 0; row < RN; row++) for (const side of [-1, 1]) {
        const h = hash(col * 13 + row * 5 + side), za = Math.max(col * CL - zc + 40, 250), zb = (col + 1) * CL - zc - 40; if (zb < 260) continue; const pic = pics[(col * 8 + row * 2 + (side + 1) / 2) % pics.length], y0 = (row - RN / 2) * RH + 22, hh = RH - 44, m = Math.max(2, Math.min(14, Math.round(5200 / za * 2.4))) , full = zb - (col * CL - zc + 40), src = pic.big, vis = clamp((far - za) / 2600), lit = h > .72 ? K.hit * .55 : 0;
        const sw = src.width, cropH = Math.min(src.height, sw * hh / full), cropW = Math.min(sw, src.height * full / hh), sx = (sw - cropW) / 2, sy = (src.height - cropH) / 2; c.save(); { const s0 = f / za, s1 = f / zb, x0 = W / 2 + side * X * s0, x1 = W / 2 + side * X * s1; c.beginPath(); c.moveTo(x0, H / 2 + y0 * s0); c.lineTo(x1, H / 2 + y0 * s1); c.lineTo(x1, H / 2 + (y0 + hh) * s1); c.lineTo(x0, H / 2 + (y0 + hh) * s0); c.clip(); } c.globalAlpha = vis;
        for (let i = m - 1; i >= 0; i--) { const u0 = 1 / mix(1 / za, 1 / zb, i / m), u1 = 1 / mix(1 / za, 1 / zb, (i + 1) / m), s0 = f / u0, s1 = f / u1, xl = W / 2 + side * X * s0, xr = W / 2 + side * X * s1, s = s0, q0 = (u0 - (zb - full)) / full, q1 = (u1 - (zb - full)) / full; if (Math.min(xl, xr) > W + 200 || Math.max(xl, xr) < -200) continue; const a0 = side < 0 ? q0 : 1 - q1, dx = Math.min(xl, xr); c.drawImage(src, sx + a0 * cropW, sy, Math.max(1, (q1 - q0) * cropW), cropH, dx - .6, H / 2 + y0 * s, Math.abs(xr - xl) + 1.2, hh * s); } c.restore();
        if (lit > .02) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = lit * vis; c.fillStyle = A; c.beginPath(); const s0 = f / za, s1 = f / zb; c.moveTo(W / 2 + side * X * s0, H / 2 + y0 * s0); c.lineTo(W / 2 + side * X * s1, H / 2 + y0 * s1); c.lineTo(W / 2 + side * X * s1, H / 2 + (y0 + hh) * s1); c.lineTo(W / 2 + side * X * s0, H / 2 + (y0 + hh) * s0); c.fill(); c.restore(); }
      }
      c.globalAlpha = 1;
    };
    const surge = q => { const i = Math.floor(q), u = q - i; return i + .5 * u + .5 * out(u * 1.4, 3); }; // pushes forward on every beat
    const fly = (b, m, big, rest = 2) => {
      const was = prev, next = P.shot(b, b + m + rest + 1), st = base, go = 5200 * m / 6; prev = next; base += go + 1; const say = big ? [] : m < 5 ? [word()] : [word(), word()];
      P.scene(b, b + m, (K, q) => {
        const c = K.c, p = inout(q / m) * .35 + surge(q) / m * .65, z = st + go * p, left = go * (1 - p) + f; c.save(); c.translate(W / 2, H / 2); c.rotate(.13 * Math.sin(q / m * Math.PI) * (b % 16 ? -1 : 1)); c.scale(1.1, 1.1); c.translate(-W / 2, -H / 2); hall(K, z, left); const e = clamp((m - q) / 1); { const s = f / left; c.save(); c.translate(W / 2, H / 2); soft(c, 90, A); c.fillStyle = A; c.fillRect((-W / 2 - 8) * s, (-H / 2 - 8) * s, (W + 16) * s, (H + 16) * s); c.restore(); }
        c.restore(); { const s = f / left; c.save(); c.translate(W / 2, H / 2); c.rotate(.13 * Math.sin(q / m * Math.PI) * (b % 16 ? -1 : 1)); const o = mix(1, 1.1, clamp(e)); c.scale(o * s, o * s); K.img(next, -W / 2, -H / 2, W, H, { z: 1.12, punch: .3 }); c.restore(); }
        if (big && F.title) { const u = clamp((q - .15) / (m - 1.2)), s = mix(.5, 1.12, out(u * 2.2)) * (u > .72 ? 1 + (u - .72) * 16 : 1); c.save(); c.translate(W / 2, H / 2); c.scale(s, s); c.translate(-W / 2, -H / 2); c.globalAlpha = clamp(q * 3) * clamp((1 - u) * 5); soft(c, 60, '#07040f'); K.stack(F.title.toUpperCase(), 110, vy(560), W - 220, vy(800), SYNE, '#ffffff', { gap: 34 }); c.restore(); }
        say.forEach((s, i) => { const u = (q - .4 - i * (m - 2) / 2) / 2.4; if (!s || u <= 0 || u >= 1) return; const g = u < .72 ? mix(.3, .92, out(u / .72, 3)) : .92 * (1 + (u - .72) * 11); c.save(); c.translate(W / 2, H / 2 + (i ? 60 : -60) * g); c.scale(g, g); c.globalAlpha = clamp(u * 6) * clamp((1 - u) * 5); c.lineJoin = 'round'; soft(c, 40, '#07040f'); { const L = s.split(' '), two = L.length > 1 && s.length > 7, R = two ? [L.slice(0, Math.ceil(L.length / 2)).join(' '), L.slice(Math.ceil(L.length / 2)).join(' ')] : [s]; R.forEach((r, j) => K.text(r, 0, 60 + (j - (R.length - 1) / 2) * 210, SYNE, 210, '#ffffff', { max: 940 })); } c.restore(); });
        if (was && q < .9) { const o = inout(q / .9); for (const d of [-1, 1]) { c.save(); c.beginPath(); c.rect(d < 0 ? -o * W / 2 : W / 2 + o * W / 2, 0, W / 2, H); c.clip(); c.translate(d * o * W / 2, 0); K.img(was, 0, 0, W, H, { z: 1.18, punch: .3 }); K.fill('#07040f', .4 * o); c.restore(); } }
        K.rush(.05 * K.hit + (e < .5 ? .1 * (1 - e * 2) : 0), 4); K.grain(.1);
      });
      P.scene(b + m, b + m + rest, (K, q) => { K.img(next, 0, 0, W, H, { z: 1.12 + .03 * q, punch: .3 }); K.fill('#fff', .5 * clamp(1 - q * 4)); });
    };
    let b = 0; for (; b + 8 <= end; b += 8) fly(b, 6, b === 0); if (b < end) fly(b, 3, b === 0, 1);
    const ring = Math.min(14, Math.max(10, pics.length)), st = base;
    P.scene(end, n, (K, q) => { // the pictures swing into a turning ring around the last words
      const c = K.c, o = out(q * .8, 3); hall(K, st + 700 * q); K.fill('#07040f', .62 * o); const L = []; for (let i = 0; i < ring; i++) { const a = i / ring * TAU + q * .32 + (1 - o) * 2.4; L.push([Math.cos(a), Math.sin(a), i]); }
      L.sort((x, y) => x[0] - y[0]); const put = front => { for (const [z, x, i] of L) if ((z > 0) === front) { const s = 1.35 / (1.9 - z * .75) * o, kk = tall() ? 1 : .62 * H / 1080, w = 300 * s * kk, h = 400 * s * kk, X0 = W / 2 + x * 560 * o * W / 1080; c.save(); c.globalAlpha = o; soft(c, 40); c.translate(X0, vy(front ? (tall() ? 1390 : 1480) + (z - .5) * 120 : (tall() ? 400 : 330) - (z + .5) * 90)); c.rotate(x * .12); K.pic(pics[i % pics.length], -w / 2, -h / 2, w, h); c.restore(); } };
      put(false); c.save(); c.translate(W / 2, vy(900)); const e = back((q - .3) * 1.8); c.scale(e, e); c.translate(-W / 2, -vy(900)); if (e > 0) { soft(c, 50); K.stack(F.end.toUpperCase(), 90, vy(610), W - 180, vy(560), SYNE, '#ffffff', { gap: 28 }); } c.restore(); put(true); if (q > 1.6) K.text(F.handle, W / 2, tall() ? 1795 : H * .97, OUT, tall() ? 60 : 46, '#ffffff', { a: clamp((q - 1.6) * 3), max: 800 }); K.grain(.1);
    });
  }
};

// ------------------------------------------------------------------ Every Moment
const moments = {
  id: 'moments', many: true, cover: n => n - .5, name: 'Every Moment', use: 'Couples, families, birthdays, thank-yous', song: 'windowseat', tip: 'The first one becomes the big picture. All the others are the small pieces it is made of.',
  about: 'Starts inside one photo, then pulls back until hundreds of them turn out to be one big picture.', quiet: { notes: '' },
  demo: ['balloons', 'dusk', 'sea', 'cup', 'dunes', 'ridge', 'citrus', 'bottle', 'drive', 'tunnel'], accents: ['#ffb3a1', '#f7d774', '#a8d5ba', '#c3b5ff'], fonts: ['Instrument Serif'],
  fields: [['notes', 'Notes, separated by commas', 'the ordinary days, the loud ones, the ones we almost forgot'], ['title', 'Title', 'All the little things'], ['end', 'Small line', 'made this']],
  caption(K, ph, i, u, A) { // serif words on a brush of colour
    const c = K.c; c.font = INS.replace('$', 128); const sp = 30, ws = ph.map(w => c.measureText(w.w).width), rows = [[]]; let x = 0; ph.forEach((w, k) => { if (x + ws[k] > 900 && rows.at(-1).length) { rows.push([]); x = 0; } rows.at(-1).push(k); x += ws[k] + sp; }); c.textAlign = 'left';
    rows.forEach((r, j) => { const wd = r.reduce((s, k) => s + ws[k] + sp, -sp), y = 1380 + j * 150, g = out((u - ph[r[0]].a + .1) * 4); let px = W / 2 - wd / 2; if (g <= 0) return; c.fillStyle = A; c.beginPath(); c.roundRect(px - 40, y - 108, (wd + 80) * g, 146, 73); c.fill(); for (const k of r) { const e = out((u - ph[k].a + .06) * 6); if (e > 0) { c.save(); c.globalAlpha = e; c.fillStyle = '#23131a'; c.fillText(ph[k].w, px, y + 20 * (1 - e)); c.restore(); } px += ws[k] + sp; } });
  },
  build(P) {
    const [NX, NY] = tall() ? [27, 48] : wide() ? [48, 27] : H > W ? [32, 40] : [36, 36], mx = Math.floor(NX / 2), my = Math.floor(NY / 2) - 1, broad = Math.max(1, W / H); // tiles in the big picture, and its middle
    const { n, F, accent: A, pics } = P, notes = words(F.notes), D = Math.max(8, 4 * Math.round((n - clamp(n * .32, 4, 12)) / 4)), hero = P.shot(D - 1, n), star = pics[0], rest = pics.filter(p => p.of !== star.of), small = rest.length ? rest : pics;
    // colour of the big picture behind every small one
    const cv = document.createElement('canvas'); cv.width = NX; cv.height = NY; const cc = cv.getContext('2d', { willReadFrequently: true }), k0 = Math.max(NX / star.big.width, NY / star.big.height) * 1.04; cc.imageSmoothingQuality = 'high'; cc.drawImage(star.big, (NX - star.big.width * k0) / 2, (NY - star.big.height * k0) / 2, star.big.width * k0, star.big.height * k0); const px = cc.getImageData(0, 0, NX, NY).data;
    const steps = small.map((_, d) => d).filter(d => d && small.every((p, i) => p.of !== small[(i + d) % small.length].of)), row = [0]; for (let j = 1; j < NY; j++) row.push(row[j - 1] + (steps.length ? steps[Math.floor(hash(j * 7) * steps.length)] : 1)); // no clip sits above itself
    const pick = (i, j) => small[(i + row[j]) % small.length], tone = (i, j) => { const o = (j * NX + i) * 4; return `rgb(${px[o]},${px[o + 1]},${px[o + 2]})`; };
    // camera stops: [beat, column, row, tiles across]. It hops between neighbours, then pulls back.
    const stops = [[0, mx - 2, my - 2, .92], [1, mx - 1, my - 2, .92], [2, mx - 1, my - 1, .92], [3, mx, my - 1, .92], [4, mx, my, 2.6 * broad]], hold = D - 4; for (let b = 6; b < D; b += 2) { const u = (b - 4) / hold; stops.push([b, mx - 3 * Math.sin(b) * (1 - u), my + 4 * Math.cos(b * 1.3) * (1 - u), mix(2.6, 11, u ** 1.3) * broad]); } stops.push([D, (NX - 1) / 2, (NY - 1) / 2, NX]);
    const cam = q => { let i = 0; while (i < stops.length - 1 && q >= stops[i + 1][0]) i++; const s = stops[i], p = stops[Math.max(0, i - 1)], m = i === stops.length - 1 ? 1.5 : .62, e = i ? inout((q - s[0]) / m) : 1, drift = i === stops.length - 1 ? 1 : 1 + .05 * (q - s[0]); return [mix(p[1], s[1], e), mix(p[2], s[2], e), Math.exp(mix(Math.log(p[3] * (i > 1 ? 1.08 : 1)), Math.log(s[3]), e)) * drift, i ? 1 - Math.abs(2 * e - 1) : 0]; };
    const wall = (K, cx, cy, across, tint) => {
      const c = K.c, s = W / across, x0 = W / 2 - (cx + .5) * s, y0 = H / 2 - (cy + .5) * s, gap = s > 40.5 ? Math.min(14, s * .018) : 0, i0 = Math.max(0, Math.floor(-x0 / s)), i1 = Math.min(NX - 1, Math.floor((W - x0) / s)), j0 = Math.max(0, Math.floor(-y0 / s)), j1 = Math.min(NY - 1, Math.floor((H - y0) / s)); K.fill('#1b1015');
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = x0 + i * s + gap, y = y0 + j * s + gap, w = s - gap * 2 + .5; K.pic(pick(i, j), x, y, w, w); if (tint > .01) { c.globalAlpha = tint; c.fillStyle = tone(i, j); c.fillRect(x, y, w, w); c.globalAlpha = 1; } }
    };
    P.scene(0, D + 2.4, (K, q) => {
      const [cx, cy, across, move] = cam(q), tint = .74 * clamp((across / broad - 3) / 11) ** .8; wall(K, cx, cy, across * (1 - .012 * K.hit), tint);
      if (move > .1 && q < 4.7) K.streak(150 * move); else if (q >= D && move > .1) K.rush(-.05 * move, 4); K.leak(.12);
      const c = K.c; const slot = Math.floor(q / (D / Math.max(1, notes.length))), s = notes[slot]; if (s && q < D - .2) { const len = D / notes.length, u = q - slot * len, e = out(u * 2.2), a = clamp(e * 2) * clamp((len - u) * 3); if (len > 1) K.at([0, 1400, 1080, 230], [.2, .73, .6, .22], [0, .74, 1, .21], () => { c.save(); c.globalAlpha = a; c.font = INS.replace('$', 124); const w = Math.min(940, c.measureText(s).width); c.fillStyle = A; c.beginPath(); c.roundRect(W / 2 - (w + 96) / 2, 1432, (w + 96) * e, 164, 82); c.fill(); K.text(s, W / 2, 1552 + 24 * (1 - e), INS, 124, '#23131a', { max: 940 }); c.restore(); }); }
      K.grain(.1);
    });
    P.scene(D + 2.4, n, (K, q) => { // the pieces turn over, from the middle out, into the real picture
      const c = K.c, s = W / NX; K.img(hero, 0, 0, W, H, { z: 1.04, punch: .3 }); if (q < 2.2) for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const d = Math.hypot(i - mx, j - my + 3) / 30, u = clamp((q - d * 1.35) * 2.2); if (u >= 1) continue; const w = s * Math.cos(u * Math.PI / 2), x = i * s + (s - w) / 2; K.pic(pick(i, j), x, j * s, w + .6, s + .6); c.globalAlpha = .74; c.fillStyle = tone(i, j); c.fillRect(x, j * s, w + .6, s + .6); if (u > 0) { c.globalAlpha = .55 * Math.sin(u * Math.PI); c.fillStyle = '#fff'; c.fillRect(x, j * s, w + .6, s + .6); } c.globalAlpha = 1; }
      if (q > 2) for (let i = 0; i < 12; i++) { const u = ((q - 2) * .11 + i / 12 * 1.0 - .95 * (1 - clamp((q - 2) / 6))); if (u < 0) continue; const v = u % 1, z = .6 + .7 * hash(i * 5), x = (i % 2 ? .82 : .12) * W + (hash(i * 9) - .5) * 260, y = H * 1.08 - v * H * 1.2; c.save(); c.translate(x + Math.sin(q * .8 + i) * 26, y); c.rotate(Math.sin(q * .6 + i * 2) * .22); c.globalAlpha = .95 * clamp(((tall() ? 1380 : H * .62) - y) / 160) * clamp((1 - v) * 4); // gone before they reach the title
 soft(c, 24); c.fillStyle = '#fffaf2'; c.fillRect(-84 * z, -100 * z, 168 * z, 206 * z); c.shadowColor = 'transparent'; K.pic(small[(i * 2) % small.length], -72 * z, -88 * z, 144 * z, 150 * z); c.restore(); }
      const e = out((q - .5) * .8); K.shade(.75 * e); K.leak(.2 * e); if (e > 0) K.at([0, 1100, 1080, 690], [.1, .42, .8, .56], [0, .44, 1, .55], () => { const L = wrap(c, F.title, 170, 960); L.forEach((l, i) => { const g = out((q - .5 - i * .3) * 1.3); if (g > 0) { c.save(); c.globalAlpha = g; soft(c, 40); K.text(l, W / 2, 1610 - (L.length - 1 - i) * 168 + 60 * (1 - g), INS, 170, '#ffffff', { max: 960 }); c.restore(); } }); typed(K, F.end, (q - 1.2) / .8, W / 2, 1740, INS, 92, A); }); K.grain(.1);
    });
  }
};
const wrap = (c, s, px, max) => { c.font = INS.replace('$', px); const r = ['']; for (const w of s.trim().split(/\s+/)) { const t = (r.at(-1) + ' ' + w).trim(); if (c.measureText(t).width > max && r.at(-1)) r.push(w); else r[r.length - 1] = t; } return r.slice(0, 3); };
export const memories = [yearroll, flythrough, moments];
