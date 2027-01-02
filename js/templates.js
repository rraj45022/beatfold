// A template is data plus one build() that lays scenes on the beat grid.
// P.n is the number of beats; P.scene(from, to, draw) and P.shot(from, to) take beat numbers.
// draw(K, q, n): K is the drawing kit, q the beats since the scene began, n its length.
import { W, H, tall, wide, vy, out, inout, back, clamp, hash, lines, words, on, lum } from './render.js';
import { memories } from './memories.js';
import { tripfilm } from './film.js';
import { romance } from './romance.js';
import { cuts } from './cuts.js';


// ------------------------------------------------------------------ Knockout
const ANTON = '400 $px Anton, Impact, sans-serif';
const knockout = {
  id: 'knockout', song: 'ironhour', name: 'Knockout', use: 'Gym, cars, sport, street',
  about: 'Frames shatter, repeat into themselves and turn to ink, with a cut on every beat.', quiet: { punch: '' },
  caption(K, ph, i, u, A) { // one word at a time, slammed on, the last of a phrase in the accent
    const w = ph[i]; if (!w) return; const e = out((u - w.a + .06) * 9), c = K.c, s = w.w.replace(/[.,]/g, '').toUpperCase(), last = i === ph.length - 1, r = (hash(w.a * 9) - .5) * .12; c.translate(W / 2, 1330); c.rotate(r); const z = 1.7 - .7 * e; c.scale(z, z); c.font = ANTON.replace('$', 330); const m = c.measureText(s).width, k = Math.min(1, 860 / m); c.scale(k, k);
    if (last) { c.fillStyle = '#0b0a0b'; c.fillRect(-m / 2 - 28, -178, m + 88, 392); } c.fillStyle = last ? A : '#0b0a0b'; c.fillRect(-m / 2 - 44, -196, m + 88, 392); c.fillStyle = last ? on(A) : '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, 0, 14);
  },
  demo: ['ring', 'drive', 'tunnel'], accents: ['#ff2f1f', '#e8ff2a', '#2f6bff', '#ffffff'], fonts: ['Anton'],
  fields: [['title', 'Title', 'NO DAYS OFF'], ['punch', 'Punch words, separated by commas', 'WORK, SWEAT, REPEAT, WIN'], ['end', 'End card', 'START TODAY'], ['handle', 'Handle', '@yourname']],
  build(P) {
    const { n, F, accent: A } = P, ink = on(A), pw = words(F.punch), end = n - 4; let w = 0;
    const word = () => pw.length ? pw[w++ % pw.length].toUpperCase() : '';
    { const s = P.shot(0, 4, .6);
      P.scene(0, 4, (K, q) => {
        K.img(s, 0, 0, W, H, { z: 1.45 - q * .08, mono: true, punch: .9 }); K.fill('#000', .38);
        K.c.save(); K.shake(K.hit * 9);
        const L = lines(F.title.toUpperCase()), gap = Math.min(1, 3 / Math.max(1, L.length)); if (L.length) K.stretch(L, 60, vy(190), W - 120, vy(1540), ANTON, '#ffffff', L.map((_, i) => { const e = out((q - i * gap) * 3), now = Math.min(L.length - 1, Math.floor(q / gap)); return e * (i === now ? 1.9 : 1); })); K.c.restore();
        if (q > 3.5) { const i = Math.floor((q - 3.5) * 8); K.fill(i % 2 ? '#000' : A, 1, i % 2 ? 'source-over' : 'multiply'); }
        K.split(K.hit * 16); K.grain(.3);
      }); }
    const cuts = b => {
      for (let i = 0; i < 4; i++) { const s = P.shot(b + i, b + i + 1), mono = (b / 4 + i) % 2 === 0, big = i === 3 ? word() : '';
        P.scene(b + i, b + i + 1, (K, q) => { const e = out(q * 1.6, 5); K.c.save(); K.shake(K.hit * 16); K.img(s, -30, -30, W + 60, H + 60, { z: 1.42 - .36 * e, r: (i % 2 ? 1 : -1) * .05 * (1 - e), mono, punch: .85, flip: i === 2 }); K.c.restore();
          if (big) K.stack(big, 60, vy(1130), W - 120, vy(560), ANTON, mono ? A : '#ffffff', { reveal: () => out(q * 5) });
          K.rush(.22 * (1 - out(q * 3))); K.split(K.hit * 24); K.fill('#fff', .55 * Math.exp(-q * 14)); K.grain(.22); }); }
    };
    const slices = b => {
      const S = [0, 1, 2].map(i => P.shot(b + i, b + 4));
      P.scene(b, b + 4, (K, q) => {
        K.fill(A); const c = K.c, lift = q > 3 ? 1 + .1 * (1 - out((q - 3) * 2)) : 1; c.translate(W / 2, H / 2); c.scale(lift, lift); c.translate(-W / 2, -H / 2);
        const flip = wide(), xy = (a, b) => flip ? [b, a] : [a, b], L = flip ? H : W, B = (flip ? W : H) / 3; // bands lie across, or stand up on a wide stage
        S.forEach((s, i) => { const e = out((q - i) * 2.6, 5); if (q < i) return; const y = i * B, sk = tall() || flip ? 90 : 50; c.save(); c.translate(...xy((i % 2 ? 1 : -1) * L * 1.1 * (1 - e), 0)); c.beginPath(); c.moveTo(...xy(0, y + (i ? sk : 0) + 9)); c.lineTo(...xy(L, y - (i ? sk : 0) + 9)); c.lineTo(...xy(L, y + B - (i < 2 ? sk : 0) - 9)); c.lineTo(...xy(0, y + B + (i < 2 ? sk : 0) - 9)); c.clip(); K.img(s, ...xy(0, y - 100), ...xy(L, B + 200), { full: true, z: 1.12 + .12 * (1 - e) + K.hit * .03, mono: i === 1, punch: .8 }); c.restore(); });
        K.streak(160 * Math.exp(-(q % 1) * 9) * (q < 3 ? 1 : 0)); if (q > 3) { K.fill('#fff', .8 * Math.exp(-(q - 3) * 9)); K.split(K.hit * 26); } K.grain(.2);
      });
    };
    const strobe = b => {
      const S = [P.shot(b, b + 4), P.shot(b, b + 4)], tx = word();
      P.scene(b, b + 4, (K, q) => { const i = Math.floor(q * 2), f = q * 2 - i, m = 46 + 34 * (i % 4); K.fill(i % 4 === 3 ? A : '#0b0a0b'); const mx = wide() ? m * 1.7 : m, my = wide() ? m * .8 : tall() ? m * 1.7 : m; K.img(S[i % 2], mx, my, W - 2 * mx, H - 2 * my, { z: 1.1 + i * .07 + .1 * (1 - out(f * 2)), flip: i % 4 > 1, mono: i % 2 === 0, punch: .9 });
        if (q >= 2) K.stack(tx, 110, vy(620), W - 220, vy(680), ANTON, '#fff', { reveal: () => out((q - 2) * 5) }); K.split(16 * Math.exp(-f * 4)); K.grain(.25); });
    };
    const flood = b => {
      const s = P.shot(b, b + 4, .7), ws = [word(), word()];
      P.scene(b, b + 4, (K, q) => { const h = q < 2 ? 0 : 1, f = q - h * 2; K.c.save(); K.shake(K.hit * 12); K.img(s, -20, -20, W + 40, H + 40, { z: 1.12 + q * .05 + K.hit * .06, mono: true, punch: 1, tint: [A, 'multiply', 1] });
        const L = K.layer('word'); K.stack(ws[h], 40, vy(260), W - 80, vy(1400), ANTON, '#fff', { ctx: L, reveal: () => out(f * 4) }); K.c.globalCompositeOperation = 'difference'; K.c.drawImage(K.tmp.word, 0, 0, W, H); K.c.restore();
        K.split(K.hit * 22); K.rush(.16 * Math.exp(-f * 8)); K.grain(.26); });
    };
    const shatter = b => {
      const S = [P.shot(b, b + 2), P.shot(b + 1, b + 4), P.shot(b + 3, b + 4)];
      P.scene(b, b + 4, (K, q) => { const c = K.c; c.save(); K.shake(K.hit * 14);
        if (q < 3) { K.img(S[1], 0, 0, W, H, { z: 1.35 - .1 * out(q - 1), punch: .8 }); if (q > 2) K.shards(S[1], 0, { z: 1.25, punch: .8, crack: .85 * out((q - 2) * 5) }); K.shards(S[0], q < 1 ? 0 : out((q - 1) * .9, 2), { z: 1.15, mono: true, punch: .9, crack: q < .5 ? 0 : .9 }); }
        else { K.img(S[2], 0, 0, W, H, { z: 1.3, mono: true, tint: [A, 'multiply', 1], punch: 1 }); K.shards(S[1], out((q - 3) * .9, 2), { z: 1.25, punch: .8, crack: .5 }); }
        c.restore(); const h = q < 1 ? 0 : q < 3 ? Math.exp(-(q - 1) * 10) : Math.exp(-(q - 3) * 10); K.fill('#fff', .9 * h); K.split(26 * h + K.hit * 10); K.grain(.2); });
    };
    const mirror = b => { // the picture inside itself, one level deeper on every beat
      const S = [P.shot(b, b + 4), P.shot(b, b + 4)], tx = word();
      P.scene(b, b + 4, (K, q) => { const c = K.c, n0 = Math.floor(q), f = out((q - n0) * 1.3, 3); K.fill('#0b0a0b');
        for (let i = -1; i < 7; i++) { const z = .66 ** (i - f), lv = i + n0 + 1; c.save(); c.translate(W / 2, H / 2); c.rotate((i - f) * .1 * (b % 8 ? 1 : -1)); c.scale(z, z); c.fillStyle = lv % 2 ? A : '#ffffff'; c.fillRect(-W / 2 - 20, -H / 2 - 20, W + 40, H + 40); c.translate(-W / 2, -H / 2); K.img(S[lv & 1], 0, 0, W, H, { z: 1.1, mono: lv % 2 === 1, punch: .85 }); c.restore(); }
        if (tx && q > 2) K.stack(tx, 90, vy(600), W - 180, vy(720), ANTON, '#ffffff', { reveal: () => out((q - 2) * 5) }); K.rush(.2 * Math.exp(-(q % 1) * 8)); K.split(K.hit * 14); K.grain(.2); });
    };
    const ink2 = b => { // screen-printed poster, inks swap on the beat
      const S = [P.shot(b, b + 2), P.shot(b + 2, b + 4)], tx = [word(), word()], K0 = '#0b0a0b', inks = [[K0, A], [lum(A) > .8 ? K0 : A, '#ffffff'], [K0, '#ffffff'], [K0, A]];
      P.scene(b, b + 4, (K, q) => { const h = q < 2 ? 0 : 1, [a, p] = inks[Math.floor(q) % 4], c = K.c; c.save(); K.shake(K.hit * 10); K.dots(S[h], a, p, 22 + 26 * Math.exp(-(q % 1) * 7), 1.2 + .06 * q); c.restore(); if (tx[h]) K.fill(K0, 1, 'source-over', 0, vy(1120), W * out((q - h * 2) * 4), vy(520)); if (tx[h]) K.stack(tx[h], 60, vy(1170), W - 120, vy(420), ANTON, '#ffffff', { reveal: () => out((q - h * 2) * 5) }); });
    };
    const cycle = [shatter, cuts, mirror, ink2, slices, strobe, cuts, flood];
    for (let b = 4, i = 0; b < end; b += 4, i++) cycle[i % cycle.length](b);
    const s = P.shot(end, n, .6);
    P.scene(end, n, (K, q) => { K.fill(A); const e = out(q * 1.5, 5), side = wide(); K.img(s, side ? W * .62 + 700 * (1 - e) : 0, side ? 0 : H * .62 + 500 * (1 - e), side ? W * .38 : W, side ? H : H * .38, { full: true, z: 1.2 - .04 * q, mono: true, punch: 1, tint: [A, 'multiply', 1] });
      K.c.save(); K.shake(K.hit * 8 * (q < 3 ? 1 : 0)); K.stack(F.end.toUpperCase(), 70, side ? 120 : vy(190), side ? W * .62 - 140 : W - 140, side ? 720 : vy(880) - (tall() ? 0 : 20), ANTON, ink, { reveal: (i) => out((q - i * .5) * 4) }); K.c.restore();
      if (q > 2) K.text(F.handle, 74, side ? 960 : vy(1158), ANTON, tall() || side ? 62 : 48, ink, { align: 'left', max: (side ? W * .62 : W) - 150, a: out((q - 2) * 4) }); K.fill('#fff', Math.exp(-q * 8)); K.grain(.14); });
  }
};

const flip = (a, b, on) => on ? [b, a] : [a, b];
// ------------------------------------------------------------------ Postcard
const SERIF = '400 $px "DM Serif Display", Georgia, serif', HAND = '700 $px Caveat, "Segoe Script", cursive';
const postcard = {
  id: 'postcard', song: 'windowseat', name: 'Postcard', use: 'Travel, weddings, family, food',
  about: 'Your trip as paper: airmail stamps, torn edges, a drawn flight path and prints dropped on a table.', quiet: { places: '' },
  caption(K, ph, i, u, A, n) { // written by hand, word by word, then underlined
    const c = K.c, col = '#2b2320'; c.font = HAND.replace('$', 132); const sp = 34, ws = ph.map(w => c.measureText(w.w).width), rows = [[]]; let x = 0; ph.forEach((w, k) => { if (x + ws[k] > 940 && rows.at(-1).length) { rows.push([]); x = 0; } rows.at(-1).push(k); x += ws[k] + sp; });
    c.translate(W / 2, 1320 - (rows.length - 1) * 66); c.rotate(-.035); rows.forEach((r, j) => { const wd = r.reduce((s, k) => s + ws[k] + sp, -sp), g = out((u - ph[r[0]].a + .16) * 5); let px = -wd / 2; if (g > 0) { const x0 = -wd / 2 - 46, ww = (wd + 92) * g, y0 = j * 132 - 104; const strip = (dx, dy) => { c.beginPath(); c.moveTo(x0 + dx, y0 + dy); c.lineTo(x0 + ww + dx, y0 + dy); for (let k = 0; k <= 8; k++) c.lineTo(x0 + ww + dx + (k % 2 ? 14 : 0), y0 + dy + k * 17.5); for (let k = 8; k >= 0; k--) c.lineTo(x0 + dx - (k % 2 ? 14 : 0), y0 + dy + k * 17.5); c.fill(); }; c.fillStyle = 'rgba(30,14,10,.28)'; strip(8, 12); c.fillStyle = '#fffdf6'; strip(0, 0); } for (const k of r) { const e = clamp((u - ph[k].a + .06) * 5); if (e > 0) { c.save(); c.beginPath(); c.rect(px - 14, j * 132 - 130, (ws[k] + 34) * e, 200); c.clip(); c.fillStyle = col; c.textAlign = 'left'; c.fillText(ph[k].w, px, j * 132); c.restore(); } px += ws[k] + sp; }
      if (j === rows.length - 1) { const e = inout((u - ph.at(-1).a) * 2.5); if (e > 0) { c.strokeStyle = '#d8412f'; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); for (let t = 0; t <= e; t += .04) c.lineTo(-wd / 2 + wd * t, j * 132 + 18 + Math.sin(t * 5 + n) * 9); c.stroke(); } } });
  },
  demo: ['ridge', 'sea', 'balloons', 'dunes'], accents: ['#f3e4cb', '#f7c9b6', '#bcd9d3', '#23364a'], fonts: ['DM Serif Display', 'Caveat'],
  fields: [['title', 'Title', 'Somewhere Slow'], ['date', 'Small line', 'June, two weeks'], ['places', 'Photo notes, separated by commas', 'the long way up, last boat home, first light, no signal'], ['end', 'Closing line', 'take me back']],
  build(P) {
    const { n, F, accent: A } = P, ink = on(A) === '#ffffff' ? '#fff6e6' : '#2b2320', caps = words(F.places); let ci = 0;
    const cap = () => caps.length ? caps[ci++ % caps.length] : '';
    const grade = K => { K.fill('#ffb067', .22, 'soft-light'); K.fill('#123a55', .16, 'lighten'); };
    const film = K => { K.leak(.28 + .14 * Math.sin(K.t * 1.7)); K.grain(.2); };
    const hand = (K, s, q, x, y, px, col, r = -.04) => { const e = inout(q); if (e <= 0 || !s) return; const c = K.c; c.save(); c.translate(x, y); c.rotate(r); c.beginPath(); c.rect(-W * .45, -px, W * .9 * e, px * 1.6); c.clip(); K.says(s, () => K.text(s, 0, 0, HAND, px, col, { max: W * .84 }), e); c.restore(); };
    const arch = (c, x, y, w, h, k) => { const r = w / 2 * k; c.beginPath(); c.moveTo(x, y + h); c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r); c.lineTo(x + w, y + h); c.closePath(); };
    // the window: e = 0 is an arch on paper, e = 1 fills the screen
    const R = tall() ? [190, 250, 700, 970] : wide() ? [W * .1, H * .12, W * .33, H * .78] : [W * .24, H * .09, W * .52, H * .55]; // the arch when it is a window
    const under = (K, fn) => K.at([0, 1330, 1080, 380], [.46, .24, .5, .5], [0, .68, 1, .3], fn), foot = (K, fn) => K.at([0, 1430, 1080, 220], [.2, .74, .6, .23], [0, .75, 1, .22], fn); // the words beside or below it, and at the foot of a picture
    const win = (K, s, e, z) => { const c = K.c, m = 1 - e, x = R[0] * m, y = R[1] * m, w = W - (W - R[2]) * m, h = H - (H - R[3]) * m; c.save(); arch(c, x, y, w, h, m); c.clip(); K.img(s, x, y, w, h, { z }); grade(K); c.restore(); if (m > .02) { c.save(); c.globalAlpha = m; c.strokeStyle = ink; c.lineWidth = 4; arch(c, x - 22, y - 22, w + 44, h + 44, 1); c.stroke(); c.restore(); } };
    { const s = P.shot(0, 7, .8);
      P.scene(0, 6.8, (K, q) => { K.fill(A); const e = inout((q - 3.4) / 1.5), a = 1 - clamp((q - 3) * 2); win(K, s, e, 1.25 - .03 * q);
        if (a > 0) { K.c.save(); K.c.globalAlpha = a; const u = out(q / 1.6); under(K, () => { K.text(F.title, W / 2, 1520 + 60 * (1 - u), SERIF, 168, ink, { max: W - 130, a: u }); hand(K, F.date, (q - 1) / 1.4, W / 2, 1660, 88, ink, -.02); }); K.c.restore(); }
        if (q > 4.4) { K.shade(.35 * e); } film(K); }); }
    const O = .7; // how long, in beats, a shot overlaps the one before it
    const end = n - 4; let k = 0;
    const full = (b, len) => {
      const s = P.shot(b - O, b + len + O, .8), kind = k++ % 3, tx = cap(), dir = k % 2 ? 1 : -1;
      P.scene(b - O, b + len + 1, (K, q0) => {
        const q = q0 - O, e = inout((q + O) / (2 * O)), c = K.c; c.save();
        if (kind === 0) c.translate(dir * W * (1 - e), 0);
        if (kind === 1) { c.globalAlpha = clamp(e * 2); }
        if (kind === 2) { c.beginPath(); c.arc(W / 2, H * .5, Math.max(1, 1120 * e), 0, 7); c.clip(); }
        K.img(s, 0, 0, W, H, { z: (kind === 1 ? 1.12 + .7 * (1 - e) : 1.2) - .02 * q, dx: dir * 10 * q }); grade(K); K.shade(.5);
        foot(K, () => hand(K, tx, (q - .8) / 1.4, W / 2, 1560, 122, '#fff8ea')); c.restore();
        if (e < 1) { const v = Math.sin(e * Math.PI); if (kind === 0) K.streak(300 * v, 8); if (kind === 1) K.rush(.25 * v); } film(K);
      });
    };
    const prints = b => {
      const S = [0, 1, 2].map(i => P.shot(b - (i ? 0 : O) + i, b + 5));
      const pos = tall() ? [[330, 560, -.13], [735, 900, .1], [420, 1330, -.05]] : wide() ? [[400, 430, -.11], [960, 470, .06], [1520, 420, -.05]] : [[W * .25, H * .29, -.12], [W * .73, H * .34, .1], [W * .47, H * .58, -.04]], size = tall() || wide() ? 1 : .62 * H / 1080, tx = cap();
      P.scene(b - O, b + 4.75, (K, q0) => { const q = q0 - O, c = K.c, e = inout((q + O) / (2 * O)); c.translate(0, H * (1 - e)); K.fill(A); const z = 1 + .035 * clamp(q, 0, 4); c.translate(W / 2, H / 2); c.scale(z, z); c.translate(-W / 2, -H / 2);
        S.forEach((s, i) => { const f = out((q - i + .25) * 1.8, 3); if (f <= 0) return; const [x, y, r] = pos[i], sc = (1 + .7 * (1 - f)) * size; c.save(); c.globalAlpha = clamp(f * 2); c.translate(x, y); c.rotate(r + .25 * (1 - f)); c.scale(sc, sc);
          c.fillStyle = 'rgba(40,20,10,.22)'; c.fillRect(-268 + 16 + 40 * (1 - f), -330 + 22 + 60 * (1 - f), 536, 660); c.fillStyle = '#fffdf6'; c.fillRect(-268, -330, 536, 660); K.img(s, -238, -300, 476, 510, { z: 1.12 }); c.save(); c.beginPath(); c.rect(-238, -300, 476, 510); c.clip(); K.fill('#ffb067', .25, 'soft-light', -238, -300, 476, 510); c.restore(); c.restore(); });
        K.at([0, 1690, 1080, 170], [.2, .79, .6, .17], [0, .81, 1, .15], () => hand(K, tx, (q - 2.6) / 1.2, W / 2, 1790, 104, ink, -.02)); K.grain(.14); });
    };
    const strip = b => {
      const S = [0, 1, 2].map(() => P.shot(b - O, b + 5));
      P.scene(b - O, b + 4.75, (K, q0) => { const q = q0 - O, c = K.c, e = inout((q + O) / (2 * O)); c.save(); c.globalAlpha = clamp(e * 1.6); K.fill('#17110f'); const roll = 330 - 560 * inout(clamp(q / 3.6)) - Math.floor(clamp(q, 0, 4)) * 20;
        c.translate(W / 2, H / 2); c.rotate(-.05); c.scale(1.08, 1.08); c.translate(-W / 2, -H / 2); const flat = wide(), xy = (a, b) => flip(a, b, flat); c.fillStyle = '#060404'; c.fillRect(...xy(90, -300), ...xy(900, 2600)); c.fillStyle = '#f2dfc0'; for (let y = -10; y < 40; y++) for (const x of [116, 914]) { c.beginPath(); c.roundRect(...xy(x, y * 92 + roll % 92 - 100), ...xy(50, 58), 10); c.fill(); }
        for (let i = -1; i < 4; i++) K.img(S[(i + 3) % 3], ...xy(196, 90 + i * 690 + roll), ...xy(688, 650), { z: 1.12, rad: 14 }); K.fill('#ffb067', .25, 'soft-light'); c.restore(); K.streak(0); film(K); });
    };
    const slide = (K, e, dir) => { K.c.translate(0, dir * H * (1 - e)); };
    const topo = K => { const c = K.c; c.save(); c.strokeStyle = ink; c.globalAlpha = .13; c.lineWidth = 3; for (const [x, y, sd] of wide() ? [[420, 260, 1], [1450, 860, 5]] : [[260, vy(420), 1], [860, vy(1450), 5]]) for (let r = 60; r < 900; r += 62) { c.beginPath(); for (let a = 0; a <= 6.3; a += .12) { const q = r * (1 + .13 * Math.sin(a * 3 + sd + r / 300) + .08 * Math.sin(a * 5 + sd)); c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q * .9); } c.closePath(); c.stroke(); } c.restore(); };
    const post = (K, x, y, e, label) => { if (e <= 0) return; const c = K.c, z = 1.8 - .8 * e; c.save(); c.globalAlpha = .8 * clamp(e * 2); c.translate(x, y); c.rotate(-.24); c.scale(z, z); c.strokeStyle = c.fillStyle = '#3a2140'; c.lineWidth = 7; for (const r of [150, 104]) { c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); } for (let i = 0; i < 5; i++) { c.beginPath(); for (let t = 0; t <= 300; t += 10) c.lineTo(156 + t, -64 + i * 32 + Math.sin(t / 26) * 11); c.stroke(); } const t = label.toUpperCase().slice(0, 26) + '  '; c.font = '700 32px Outfit, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; [...t].forEach((ch, i) => { c.save(); c.rotate(i / t.length * Math.PI * 2 - .9); c.fillText(ch, 0, -127); c.restore(); }); K.text('✶', 0, 34, '700 $px Outfit, sans-serif', 100, '#3a2140'); c.restore(); };
    const perf = (c, x, y, w, h) => { const r = 13, st = 39; c.beginPath(); c.rect(x, y, w, h); c.fill(); c.save(); c.globalCompositeOperation = 'destination-out'; c.beginPath(); for (let i = 0; i <= Math.round(w / st); i++) for (const Y of [y, y + h]) { const X = x + i * w / Math.round(w / st); c.moveTo(X + r, Y); c.arc(X, Y, r, 0, 7); } for (let i = 0; i <= Math.round(h / st); i++) for (const X of [x, x + w]) { const Y = y + i * h / Math.round(h / st); c.moveTo(X + r, Y); c.arc(X, Y, r, 0, 7); } c.fill(); c.restore(); };
    const airmail = b => { const s = P.shot(b - O, b + 5), tx = cap();
      P.scene(b - O, b + 4.75, (K, q0) => { const q = q0 - O, c = K.c, e = inout((q + O) / (2 * O)); slide(K, e, 1); K.fill('#fffaf0'); c.save(); const m = 58; c.beginPath(); c.rect(0, 0, W, H); c.rect(m, m, W - 2 * m, H - 2 * m); c.clip('evenodd'); for (let i = -28; i < W / 74 + 1; i++) { c.fillStyle = ['#d8412f', '#fffaf0', '#25508f', '#fffaf0'][((i % 4) + 4) % 4]; c.beginPath(); const x = i * 74; c.moveTo(x, 0); c.lineTo(x + 74, 0); c.lineTo(x + 74 + H, H); c.lineTo(x + H, H); c.fill(); } c.restore();
        const left = fn => K.at([130, 230, 820, 1020], [.05, .08, .44, .84], [.05, .08, .9, .6], fn), right = fn => K.at([150, 1300, 780, 440], [.5, .22, .44, .56], [.1, .69, .8, .24], fn);
        const f = back((q + .1) * 1.5), z = f * (1 + .03 * K.hit); if (f > 0) left(() => { const L = K.layer('stamp'); L.fillStyle = '#ffffff'; perf(L, 200, 260, 680, 900); const main = K.c; K.c = L; K.img(s, 246, 306, 588, 808, { z: 1.15 + .03 * q }); K.fill('#ffb067', .22, 'soft-light', 246, 306, 588, 808); K.c = main; c.save(); c.translate(W / 2, 710); c.rotate(.05 - .3 * (1 - clamp(f))); c.scale(z, z); c.translate(-W / 2, -710); c.save(); c.shadowColor = 'rgba(40,20,10,.35)'; c.shadowBlur = 24; c.shadowOffsetY = 12; c.drawImage(K.tmp.stamp, 0, 0, W, H); c.restore(); K.fill('#3a2140', .55, 'source-over', 246, 1024, 588, 90); K.text(F.title, W / 2, 1088, SERIF, 58, '#fff8ea', { max: 540 }); c.restore(); });
        left(() => post(K, 300, 1090, out((q - 2) * 3), F.date || F.title)); right(() => { hand(K, tx, (q - 1) / 1.2, W / 2, 1420, 118, '#2b2320', -.03); c.save(); c.strokeStyle = '#2b2320'; c.globalAlpha = .35; c.lineWidth = 4; for (const y of [1470, 1590, 1710]) { c.beginPath(); c.moveTo(200, y); c.lineTo(200 + 680 * inout((q - .4) / 1.5), y); c.stroke(); } c.restore(); }); K.grain(.12); }); };
    const route = b => { const S = [0, 1, 2].map(() => P.shot(b - O, b + 5)), lay = ([x, y]) => wide() ? [y, x * .94] : [x, vy(y)], big = tall() ? 1 : wide() ? .92 : .62 * H / 1080, pts = [[290, 400], [770, 860], [330, 1360]].map(lay), tx = cap(), bz = t => { const p = [[-80, 120], [700, 60], [40, 700], [770, 860], [1240, 960], [840, 1330], [330, 1360], [40, 1390], [500, 1900], [1160, 1700]].map(lay), g = clamp(t) * 2.999, i = Math.floor(g) * 3, u = g - Math.floor(g), v = 1 - u; return [0, 1].map(k => v ** 3 * p[i][k] + 3 * v * v * u * p[i + 1][k] + 3 * v * u * u * p[i + 2][k] + u ** 3 * p[i + 3][k]); };
      P.scene(b - O, b + 4.75, (K, q0) => { const q = q0 - O, c = K.c, e = inout((q + O) / (2 * O)); slide(K, e, -1); K.fill(A); topo(K); const go = clamp((q + .2) / 3.9); c.fillStyle = '#d8412f'; for (let t = 0; t < go; t += .0125) { const [x, y] = bz(t); c.beginPath(); c.arc(x, y, 8, 0, 7); c.fill(); }
        [[.16, 0], [.35, 1], [.67, 2]].forEach(([w, i]) => { const f = back((go - w) * 9), [x, y] = pts[i]; if (go < w || f <= 0) return; c.save(); c.translate(x, y); c.rotate((i % 2 ? .05 : -.05)); c.scale(f * big, f * big); c.fillStyle = 'rgba(40,20,10,.2)'; c.beginPath(); c.arc(12, 20, 262, 0, 7); c.fill(); c.fillStyle = '#fffdf6'; c.beginPath(); c.arc(0, 0, 258, 0, 7); c.fill(); c.beginPath(); c.arc(0, 0, 236, 0, 7); c.clip(); K.img(S[i], -236, -236, 472, 472, { z: 1.15 + .03 * q }); K.fill('#ffb067', .22, 'soft-light', -236, -236, 472, 472); c.restore(); });
        const [x, y] = bz(go), [x2, y2] = bz(go + .01); c.save(); c.translate(x, y); c.rotate(Math.atan2(y2 - y, x2 - x || .01)); c.fillStyle = 'rgba(40,20,10,.22)'; c.beginPath(); c.moveTo(96, 34); c.lineTo(-70, -30); c.lineTo(-36, 34); c.lineTo(-70, 98); c.fill(); c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(96, 0); c.lineTo(-70, -64); c.lineTo(-36, 0); c.fill(); c.fillStyle = '#d9cdb8'; c.beginPath(); c.moveTo(96, 0); c.lineTo(-70, 64); c.lineTo(-36, 0); c.fill(); c.restore(); K.at([0, 1650, 1080, 180], [.52, .76, .46, .2], [0, .85, 1, .14], () => hand(K, tx, (q - 2.4) / 1.2, W / 2, 1760, 112, ink, -.02)); K.grain(.12); }); };
    const tear = b => { const S = [0, 1, 2].map(i => P.shot(b - (i ? 0 : O) + i, b + 5)), edge = (y, sd, x0 = -60) => { const p = []; for (let x = x0; x <= W + 60; x += 18) p.push([x, y + 34 * Math.sin(x / 170 + sd) + 22 * (hash(x * 3 + sd) - .5) + 12 * (hash(x + sd * 7) - .5)]); return p; };
      const cut = (c, a, z, off) => { c.beginPath(); a.forEach(([x, y]) => c.lineTo(x, y - off - off * hash(x))); [...z].reverse().forEach(([x, y]) => c.lineTo(x, y + off + off * hash(x + 5))); c.closePath(); }, tx = cap();
      P.scene(b - O, b + 4.75, (K, q0) => { const q = q0 - O, c = K.c; if (q > .7) K.fill(A); S.forEach((s, i) => { const f = out((q + (i ? 0 : O) - i) * 1.1, 4); if (f <= 0) return; const y = vy(620) * i, a = i ? edge(y + 20, i) : [[-60, -80], [W + 60, -80]], z = i < 2 ? edge(y + vy(620) + 40, i + 4) : [[-60, H + 80], [W + 60, H + 80]]; c.save(); c.translate((i % 2 ? 1 : -1) * W * 1.15 * (1 - f), 0); c.rotate((i % 2 ? .1 : -.1) * (1 - f)); c.save(); c.translate(0, 14); c.fillStyle = 'rgba(30,14,10,.3)'; cut(c, a, z, 14); c.fill(); c.restore(); c.fillStyle = '#fffdf6'; cut(c, a, z, 15); c.fill(); cut(c, a, z, 0); c.clip(); K.img(s, 0, y - 60, W, vy(680) + 120, { full: true, z: 1.16 + .03 * (q - i) }); grade(K); c.restore(); }); hand(K, tx, (q - 2.6) / 1.2, W / 2, vy(1010), 128, '#fff8ea', -.04); film(K); }); };
    const mid = [airmail, b => full(b, 4), route, tear, b => full(b, 4), prints, strip, b => full(b, 4)];
    let b = 6; if (n > 16) { full(6, 2); b = 8; } else { full(6, end - 6); b = end; }
    for (let i = 0; b < end; b += 4, i++) mid[i % mid.length](b);
    const s = P.shot(end - O, n, .7);
    P.scene(end - O, n, (K, q0) => { const q = q0 - O, c = K.c; c.save(); c.globalAlpha = clamp((q + O) / O); K.fill(A); win(K, s, 1 - inout((q - .1) / 1.5), 1.1 + .03 * q); c.restore(); under(K, () => hand(K, F.end, (q - 1.3) / 1.3, W / 2, 1590, 176, ink, -.04)); film(K); });
  }
};

// ------------------------------------------------------------------ Big Drop
const DELA = '400 $px "Dela Gothic One", "Arial Black", sans-serif';
const bigdrop = {
  id: 'bigdrop', middle: true, song: 'rubberpeel', name: 'Big Drop', use: 'Shops, launches, menus, offers',
  about: 'Stretchy letters, a slot machine that lines up your clip, a 3D box and a printed receipt.', quiet: {},
  caption(K, ph, i, u, A) { // bouncing word tiles, the spoken one jumps
    const c = K.c, B = bigdrop.pair[A] || '#2b2cff'; c.font = DELA.replace('$', 92); const pad = 30, sp = 14, ws = ph.map(w => c.measureText(w.w.toUpperCase()).width + pad * 2), rows = [[]]; let x = 0; ph.forEach((w, k) => { if (x + ws[k] > 980 && rows.at(-1).length) { rows.push([]); x = 0; } rows.at(-1).push(k); x += ws[k] + sp; });
    rows.forEach((r, j) => { const wd = r.reduce((s, k) => s + ws[k] + sp, -sp); let px = W / 2 - wd / 2; for (const k of r) { const e = back((u - ph[k].a + .06) * 6), hot = k === i, y = 960 + (j - (rows.length - 1) / 2) * 172 - (hot ? 22 : 0); if (u > ph[k].a - .06) { c.save(); c.translate(px + ws[k] / 2, y); c.rotate((hash(k + ph[0].a) - .5) * .1); const z = e * Math.min(1, 1000 / ws[k]) * (hot ? 1.08 : 1); c.scale(z, z); c.fillStyle = '#141013'; c.beginPath(); c.roundRect(-ws[k] / 2 + 8, -70 + 12, ws[k], 148, 26); c.fill(); c.fillStyle = hot ? A : '#ffffff'; c.beginPath(); c.roundRect(-ws[k] / 2, -74, ws[k], 148, 26); c.fill(); c.font = DELA.replace('$', 92); c.fillStyle = hot ? on(A) : B === '#ffe14a' ? '#141013' : B; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(ph[k].w.toUpperCase(), 0, 8); c.restore(); } px += ws[k] + sp; } });
  },
  demo: ['cup', 'citrus', 'bottle'], accents: ['#ff5c9a', '#ffd21f', '#17b890', '#ff6a2b'], pair: { '#ff5c9a': '#2b2cff', '#ffd21f': '#e8322a', '#17b890': '#ffe14a', '#ff6a2b': '#3a1d6e' }, fonts: ['Dela Gothic One'],
  fields: [['head', 'Headline', 'NEW DROP'], ['offer', 'Offer', '30% OFF'], ['info', 'Details, separated by commas', 'THIS WEEK ONLY, MADE FRESH DAILY, FREE DELIVERY'], ['cta', 'Call to action', 'ORDER NOW']],
  build(P) {
    const { n, F, accent: A } = P, B = bigdrop.pair[A] || '#2b2cff', iA = on(A), iB = on(B), info = words(F.info), end = n - 4, HD = F.head.toUpperCase(); let k = 0;
    const note = () => info.length ? info[k++ % info.length].toUpperCase() : '';
    const burst = (K, x, y, r, col, s, rot) => { const c = K.c; if (s <= 0) return; c.save(); c.translate(x, y); c.scale(s, s); c.save(); c.rotate(rot); c.fillStyle = col; c.beginPath(); for (let i = 0; i < 40; i++) { const q = i % 2 ? r : r * .86, a = i * Math.PI / 20; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.fill(); c.restore(); c.rotate(-.12); K.stack(F.offer.toUpperCase(), -r * .62, -r * .5, r * 1.24, r, DELA, on(col), { gap: 16 }); c.restore(); };
    const letters = b => { const s = P.shot(b, b + 4), end = b === 0;
      P.scene(b, b + 4, (K, q) => { const swap = Math.floor(q) % 2, bg = swap ? B : A; K.fill(bg); const L = K.layer('mask'), main = K.c; const z = 1 + .05 * K.hit; L.translate(W / 2, H / 2); L.scale(z, z); L.translate(-W / 2, -H / 2); const T = lines(HD), hot = Math.floor(q) % Math.max(1, T.length), f = out((q % 1) * 2.2); if (T.length) K.stretch(T, 44, 70, W - 88, H - 140, DELA, '#ffffff', T.map((_, i) => { const was = (hot + T.length - 1) % T.length, big = i === hot ? f : i === was ? 1 - f : 0; return (end ? out((q + .3 - i * .25) * 2.5) : 1) * (1 + 2.4 * big); }), { ctx: L, gap: 30 });
        L.setTransform(1, 0, 0, 1, 0, 0); L.globalCompositeOperation = 'source-in'; const L2 = K.layer('vid'); K.c = L2; K.img(s, 0, 0, W, H, { full: true, z: 1.1 + .03 * q, punch: .4 }); K.c = main; L.drawImage(K.tmp.vid, 0, 0);
        const g = q > 3 ? 1 + 7 * inout(q - 3) ** 2 : 1; main.save(); main.translate(W / 2, H / 2); main.scale(g, g); main.translate(-W / 2, -H / 2); main.globalAlpha = .9; main.drawImage(K.tmp.mask, 0, 0, W, H); main.restore(); if (q > 3.5) K.img(s, 0, 0, W, H, { full: true, a: clamp((q - 3.5) * 2), z: 1.1 + .03 * q, punch: .4 }); }); };
    const splitS = b => { const S = [P.shot(b, b + 2), P.shot(b + 2, b + 4)], T = [HD, note()];
      S.forEach((s, i) => P.scene(b + i * 2, b + i * 2 + 2, (K, q) => { const e = out(q * 1.6, 5), c = K.c, col = i ? B : A, flip = i ? -1 : 1, side = wide(); if (!tall()) K.fill(i ? A : B); if (side) K.img(s, i ? W * .38 : 0, 0, W * .62, H, { z: 1.25 - .15 * e, punch: .4 }); else K.img(s, 0, i ? vy(600) : 0, W, vy(1320), { full: true, z: 1.25 - .15 * e, punch: .4 }); c.save(); c.translate(-flip * W * 1.1 * (1 - e), 0); c.fillStyle = col; c.beginPath(); if (side) { const a = i ? -40 : W + 40, b = i ? W * .47 : W * .53, d = i ? -110 : 110; c.moveTo(a, -90); c.lineTo(b - d * .5, -90); c.lineTo(b + d * .5, H + 90); c.lineTo(a, H + 90); } else if (i) { c.moveTo(-90, -40); c.lineTo(W + 90, -40); c.lineTo(W + 90, vy(700)); c.lineTo(-90, vy(860)); } else { c.moveTo(-90, vy(1220)); c.lineTo(W + 90, vy(1060)); c.lineTo(W + 90, H + 40); c.lineTo(-90, H + 40); } c.fill(); K.stack(T[i], ...(side ? [i ? 70 : W * .58, 160, W * .37, H - 320] : [70, vy(i ? 170 : 1240), W - 140, vy(i ? 520 : 470)]), DELA, on(col), { reveal: j => back((q - .25 - j * .2) * 3) }); c.restore(); K.streak(260 * Math.exp(-q * 9)); })); };
    const gridS = b => { const S = [0, 1, 2, 3].map(i => P.shot(b + i, b + 4)); const cols = [A, B, B, A];
      P.scene(b, b + 4, (K, q) => { K.fill('#fff'); S.forEach((s, i) => { const f = q - i, x = i % 2 * (W / 2), y = (i >> 1) * (H / 2); K.fill(cols[i], 1, 'source-over', x, y, W / 2, H / 2); if (f > 0) { const e = out(f * 2.2, 5), w = W / 2 * e, h = H / 2 * e; K.img(s, x + (W / 2 - w) / 2, y + (H / 2 - h) / 2, w, h, { z: 1.4 - .3 * e, punch: .4 }); } }); burst(K, W / 2, H / 2, Math.min(330, H * .27), '#ffffff', back((q - 2.6) * 2.2) * (1 + .06 * K.hit), q * .3); }); };
    const marquee = b => { const s = P.shot(b, b + 4), T = [HD, note()];
      P.scene(b, b + 4, (K, q) => { const sw = Math.floor(q / 2) % 2, bg = sw ? A : B, c = K.c; K.fill(bg); c.save(); c.translate(W / 2, H / 2); c.rotate(-.1); for (let r = -5; r <= 5; r++) { const s = (T[Math.abs(r) % 2] || HD) + '  '; c.font = DELA.replace('$', 170); const w = c.measureText(s).width || 1; c.fillStyle = on(bg); c.globalAlpha = r % 2 ? 1 : .32; let x = ((K.t * (r % 2 ? 260 : -260)) % w) - w - Math.max(700, W * .62); for (; x < Math.max(900, W * .62); x += w) c.fillText(s, x, r * 205 + 60); } c.restore();
        const e = back(q * 1.6), z = e * (1 + .035 * K.hit); c.save(); c.translate(W / 2, H / 2); c.rotate(.05 * Math.sin(q * 1.2)); c.scale(z, z); const cw = wide() ? 1160 : 660, ch = tall() ? 1156 : wide() ? 700 : H * .72; c.fillStyle = '#141013'; c.beginPath(); c.roundRect(-cw / 2 + 12, -ch / 2 + 16, cw, ch, 70); c.fill(); K.img(s, -cw / 2 - 10, -ch / 2 - 12, cw, ch, { rad: 70, z: 1.1, punch: .4 }); c.restore(); }); };
    const fullS = b => { const S = [P.shot(b, b + 2), P.shot(b + 2, b + 4)], T = [note(), note()];
      S.forEach((s, i) => P.scene(b + i * 2, b + i * 2 + 2, (K, q) => { K.img(s, 0, 0, W, H, { z: 1.3 - .2 * out(q * 1.4, 5) + .03 * K.hit, punch: .4 }); const c = K.c, col = i ? A : B, e = out((q - .2) * 2, 5); c.save(); c.translate((i ? 1 : -1) * W * 1.2 * (1 - e), 0); c.translate(W / 2, wide() ? H * .3 : vy(1480)); c.rotate(-.06); c.fillStyle = col; c.fillRect(-W, -125, W * 2, 250); K.text(T[i], 0, 6, DELA, 120, on(col), { max: W - 110, base: 'middle' }); c.restore(); burst(K, (i ? 300 : 780) * W / 1080, tall() ? 420 : wide() ? H * .7 : vy(560), tall() ? 270 : 230, i ? B : A, back((q - .5) * 2.2) * (1 + .07 * K.hit), q * .4); K.rush(.2 * Math.exp(-q * 8)); })); };
    const slot = b => { // three reels spin different clips, then lock into one picture
      const S = [P.shot(b, b + 4), P.shot(b, b + 3), P.shot(b, b + 3)];
      P.scene(b, b + 4, (K, q) => { const c = K.c, win = q > 3 ? 1 : 0, up = tall(), top = up ? 400 : H * .2, box = up ? 1140 : H * .6, x0 = 70, y0 = top + 70, cw = (W - 180) / 3, ch = box - 140; K.fill(win && Math.floor(q * 8) % 2 ? B : A); c.fillStyle = '#141013'; c.beginPath(); c.roundRect(34, top, W - 68, box, 70); c.fill();
        for (let i = 0; i < 3; i++) { const x = x0 + i * (cw + 20), stop = i + 1, left = stop - q, h = ch + 24, y = left > 0 ? (left * 2.6 + left * left * .6) * h : -46 * Math.exp((left) * 7) * Math.cos(left * 22) * (left < 0 ? 1 : 0); c.save(); c.beginPath(); c.roundRect(x, y0, cw, ch, 26); c.clip(); const n = Math.floor(y / h), f = y - n * h;
          for (const [k, yy] of [[n, y0 + f], [n + 1, y0 + f - h], [n - 1, y0 + f + h]]) { const s = k === 0 ? S[0] : S[1 + (Math.abs(k) + i) % 2]; if (k === 0) { c.save(); c.beginPath(); c.rect(x, yy, cw, ch); c.clip(); K.img(s, x0, yy, 3 * cw + 40, ch, { full: true, z: 1.08, punch: .4 }); c.restore(); } else K.img(s, x, yy, cw, ch, { full: true, z: 1.1, punch: .4 }); } const g = c.createLinearGradient(0, y0, 0, y0 + ch); g.addColorStop(0, '#000a'); g.addColorStop(.18, '#0000'); g.addColorStop(.82, '#0000'); g.addColorStop(1, '#000a'); c.fillStyle = g; c.fillRect(x, y0, cw, ch); c.restore(); }
        for (let i = 0; i < Math.round((W - 168) / 60.8) + 1; i++) for (const y of [top + 34, top + box - 34]) { c.fillStyle = (i + Math.floor(K.p * 2)) % 2 ? '#fff3b0' : B; c.beginPath(); c.arc(84 + i * 60.8, y, 13, 0, 7); c.fill(); }
        if (up) K.stack(HD, 60, 90, W - 120, 270, DELA, iA, { gap: 16 }); else K.text(HD, W / 2, H * .155, DELA, H * .125, win && Math.floor(q * 8) % 2 ? iB : iA, { max: W - 140 }); if (win) { const e = back((q - 3) * 2.5); c.save(); c.translate(W / 2, up ? 1700 : H * .9); c.rotate(-.03); c.scale(e * (up ? 1 : .72), e * (up ? 1 : .72)); c.fillStyle = B; c.beginPath(); c.roundRect(-480, -120, 960, 240, 40); c.fill(); K.text(F.offer.toUpperCase(), 0, 10, DELA, 150, iB, { max: 860, base: 'middle' }); c.restore(); for (let i = 0; i < 40; i++) { const a = hash(i) * 6.3, d = out((q - 3) * 1.1, 2) * (300 + 900 * hash(i + 50)); c.save(); c.translate(W / 2 + Math.cos(a) * d, H / 2 + Math.sin(a) * d + 500 * (q - 3) ** 2); c.rotate(q * 6 + i); c.fillStyle = [B, '#ffffff', '#ffe14a'][i % 3]; c.fillRect(-20, -11, 40, 22); c.restore(); } } }); };
    const box = b => { // a true isometric box with a clip on every face
      const S = [0, 1, 2].map(() => P.shot(b, b + 4)), tx = note();
      const cube = (K, x, y, s, f, plain) => { const c = K.c, k = .866; const face = (a, b2, c2, d, ox, oy, i, sh) => { c.save(); c.translate(x + ox * s, y + oy * s); c.transform(a, b2, c2, d, 0, 0); if (plain) { c.fillStyle = plain[i]; c.fillRect(0, 0, s, s); } else K.img(S[i], 0, 0, s + 1, s + 1, { z: 1.12, punch: .4 }); if (sh) { c.fillStyle = '#141013'; c.globalAlpha = sh; c.fillRect(0, 0, s + 1, s + 1); } c.restore(); };
        c.save(); c.translate(x, y); c.scale(f[0], f[1]); c.translate(-x, -y); face(k, .5, -k, .5, 0, -2, 0, 0); face(k, .5, 0, 1, -k, -1.5, 1, .12); face(k, -.5, 0, 1, 0, -1, 2, .34); c.restore(); };
      P.scene(b, b + 4, (K, q) => { const c = K.c; K.fill(B); c.save(); c.translate(wide() ? W * .32 : W / 2, tall() ? 900 : H * .55); if (wide()) c.scale(1.4, 1.4); for (let i = 0; i < 18; i++) { c.rotate(Math.PI / 9); c.fillStyle = A; c.globalAlpha = .9; c.save(); c.rotate(q * .12); c.beginPath(); c.moveTo(0, 0); c.lineTo(-190, -1500); c.lineTo(190, -1500); c.fill(); c.restore(); if (i % 2) c.rotate(0); } c.restore(); 
        const drop = (d, y) => { const f = clamp((q - d) * 2.4), up = (1 - f * f) * -1700, a = q - d - 1 / 2.4, sq = a > 0 ? Math.exp(-a * 6) * Math.cos(a * 16) * .16 : 0; return [y + up, [1 + sq, 1 - sq]]; }; const shadow = (x, y, s, d) => { const f = clamp((q - d) * 2.4); c.save(); c.globalAlpha = .35 * f; c.fillStyle = '#141013'; c.beginPath(); c.ellipse(x, y - s * .42, s * .98 * f, s * .52 * f, 0, 0, 7); c.fill(); c.restore(); };
        K.at([-10, 340, 1130, 1420], [.02, .04, .6, .94], [.04, .2, .92, .79], () => { shadow(W / 2, 1500, 560, -.3); let [y, f] = drop(-.3, 1480); const h = K.hit * .03; cube(K, W / 2, y, 560, [f[0] + h, f[1] - h]); [[190, 1640, 190, 1, [A, '#ffffff', A]], [900, 1690, 220, 2, ['#ffffff', A, '#ffffff']]].forEach(([x, yy, s, d, pl]) => { if (q < d) return; shadow(x, yy + 14, s, d); const [y, f] = drop(d, yy); cube(K, x, y, s, f, pl); }); });
        const e = back((q - .9) * 2); if (e > 0 && tx) K.at([30, 60, 1020, 280], [.56, .3, .41, .36], [.04, .02, .92, .18], () => { c.save(); c.translate(W / 2, 200); c.rotate(-.05); c.scale(e, e); c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(-480, -110, 960, 220, 40); c.fill(); K.text(tx, 0, 8, DELA, 110, '#141013', { max: 880, base: 'middle' }); c.restore(); }); }); };
    const receipt = b => { const S = [P.shot(b, b + 4), P.shot(b, b + 4)], MONO = '700 $px "Courier New", Courier, monospace', K0 = '#1b1718';
      P.scene(b, b + 4, (K, q) => { const c = K.c; K.img(S[0], 0, 0, W, H, { z: 1.2 + .03 * q, mono: true, tint: [B, 'multiply', 1], punch: .8 }); const n = Math.floor(q * 2), f = out((q * 2 - n) * 1.8), len = 1560, sh = Math.min(len, 330 + (n + f) * 215); K.at([60, 0, 960, 1640], [.24, 0, .52, 1], [0, 0, 1, 1], () => { c.save(); c.translate(W / 2 - 380, sh - len); c.rotate(.012 * Math.sin(q * 3)); c.fillStyle = 'rgba(10,5,20,.35)'; c.fillRect(18, 0, 760, len + 18); c.fillStyle = '#fffdf5'; c.beginPath(); c.moveTo(0, -60); c.lineTo(760, -60); c.lineTo(760, len); for (let x = 760; x >= 0; x -= 38) c.lineTo(x, len + ((x / 38) % 2 ? 26 : 0)); c.fill();
        K.text(HD, 380, len - 90, DELA, 100, K0, { max: 660 }); K.img(S[1], 50, len - 690, 660, 470, { z: 1.1, mono: true, punch: .9 }); const dash = y => K.text('- - - - - - - - - - - - - - - -', 380, y, MONO, 36, K0, { max: 660 }); dash(len - 740); info.slice(0, 3).forEach((s, i) => K.text(s.toUpperCase(), 50, len - 800 - i * 66, MONO, 44, K0, { align: 'left', max: 660 })); dash(len - 1010); K.text(F.offer.toUpperCase(), 380, len - 1080, DELA, 170, K0, { max: 660 }); for (let i = 0, x = 60; x < 690; i++) { const w = 4 + Math.floor(hash(i) * 4) * 5; c.fillStyle = K0; c.fillRect(x, len - 1440, w, 150); x += w + 6 + hash(i + 40) * 10; } c.restore();
        c.fillStyle = '#141013'; c.beginPath(); c.roundRect(60, -80, W - 120, 200, 40); c.fill(); c.fillStyle = A; c.fillRect(110, 96, W - 220, 14); if (q > 3) { c.save(); const e = out((q - 3) * 4), z = 2 - e; c.translate(W / 2 + 170, 1330); c.rotate(-.22); c.scale(z, z); c.globalAlpha = clamp(e * 2); c.fillStyle = A; c.beginPath(); c.roundRect(-300, -100, 600, 200, 24); c.fill(); K.text(F.cta.toUpperCase(), 0, 6, DELA, 90, iA, { max: 540, base: 'middle' }); c.restore(); } }); }); };
    const cyc = [slot, splitS, box, receipt, gridS, marquee, fullS, letters]; letters(0);
    for (let b = 4, i = 0; b < end; b += 4, i++) cyc[i % cyc.length](b);
    const s = P.shot(end, n);
    P.scene(end, n, (K, q) => { const c = K.c; K.fill(B); c.fillStyle = A; c.beginPath(); c.arc(W / 2, vy(700), 1300 * out(q * 1.5), 0, 7); c.fill(); const e = back(q * 1.5), disc = fn => K.at([140, 160, 800, 800], [.05, .1, .4, .8], [.2, .02, .6, .46], fn), side = fn => K.at([60, 980, 960, 750], [.48, .12, .47, .76], [.05, .49, .9, .49], fn); disc(() => { c.save(); c.translate(W / 2, 560); c.scale(e, e); c.beginPath(); c.arc(0, 0, 390, 0, 7); c.fillStyle = B; c.fill(); c.beginPath(); c.arc(0, 0, 360, 0, 7); c.clip(); K.img(s, -360, -360, 720, 720, { z: 1.1 + .03 * q, punch: .4 }); c.restore(); });
      side(() => { K.stack(F.offer.toUpperCase(), 80, 1000, W - 160, 440, DELA, iA, { gap: 24, reveal: i => back((q - .8 - i * .25) * 2.5) });
      const u = back((q - 1.9) * 2) * (1 + .05 * K.hit); if (q > 1.9) { c.save(); c.translate(W / 2, 1620); c.scale(u, u); c.fillStyle = B; c.beginPath(); c.roundRect(-420, -92, 840, 184, 92); c.fill(); K.text(F.cta.toUpperCase(), 0, 8, DELA, 84, iB, { max: 720, base: 'middle' }); c.restore(); } }); });
  }
};
export const templates = [tripfilm, ...romance, ...cuts, ...memories, postcard, knockout, bigdrop]; // travel first, then the romantic ones, then the cut-out ones
