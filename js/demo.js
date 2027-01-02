// Drawn stand-in footage, so every template can be seen moving before anyone uploads a clip.
const G = (c, x0, y0, x1, y1, ...s) => { const g = c.createLinearGradient(x0, y0, x1, y1); s.forEach((v, i) => g.addColorStop(i / (s.length - 1), v)); return g; };
const glow = (c, x, y, r, col, a = 1) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, col.slice(0, 7) + '00'); c.globalAlpha = a; c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.globalAlpha = 1; };
const ell = (c, x, y, rx, ry, f, rot = 0) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, 7); c.fill(); };
const rnd = i => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const ridge = (c, y, amp, off, f, W, H, sharp = 1) => {
  c.fillStyle = f; c.beginPath(); c.moveTo(0, H);
  for (let x = 0; x <= W; x += 6) { const u = (x + off) / 100; c.lineTo(x, y - amp * (.5 + .3 * Math.sin(u * 1.3) + .22 * Math.sin(u * 2.9 + 1) * sharp + .09 * Math.sin(u * 7.1) * sharp)); }
  c.lineTo(W, H); c.fill();
};
const W = 360, H = 640;

const scenes = {
  dusk(c, t) { // someone watching the last light
    c.fillStyle = G(c, 0, 0, 0, 560, '#3d3a7c', '#8a5a9e', '#e8809a', '#ffb58a', '#ffe0a8'); c.fillRect(0, 0, W, H); glow(c, 250, 470, 230, '#ffe9b8', .8);
    for (let i = 0; i < 26; i++) { const x = ((rnd(i) * 520 + t * (3 + 4 * rnd(i + 9))) % 520) - 80, y = 70 + rnd(i + 50) * 300; c.globalAlpha = .1 + .16 * rnd(i + 3); ell(c, x, y, 60 + 70 * rnd(i + 7), 9 + 16 * rnd(i + 8), i % 3 ? '#ffb3b8' : '#ffd9c2', -.08); } c.globalAlpha = 1;
    ridge(c, 520, 70, 120 + t * 3, '#a4557a', W, H, 0); ridge(c, 560, 60, 330 + t * 5, '#5c2f5e', W, H, 0); c.fillStyle = '#1c0f26'; c.beginPath(); c.moveTo(0, H); c.lineTo(0, 590); c.quadraticCurveTo(150, 555, W, 585); c.lineTo(W, H); c.fill();
    c.save(); c.translate(118, 574); ell(c, 0, -92, 11, 13, '#1c0f26'); c.beginPath(); c.moveTo(-6, -80); c.bezierCurveTo(-24, -76, -24, -50, -21, -22); c.lineTo(-13, -22); c.lineTo(-11, 10); c.lineTo(11, 10); c.lineTo(13, -22); c.lineTo(21, -22); c.bezierCurveTo(24, -50, 24, -76, 6, -80); c.fill(); c.restore();
    c.strokeStyle = '#1c0f26'; c.lineCap = 'round'; for (let i = 0; i < 46; i++) { const x = i * 8 + rnd(i) * 6, h = 22 + rnd(i + 4) * 62, b = Math.sin(t * 1.3 + i * .4) * 6 + 5; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x, 600); c.quadraticCurveTo(x, 600 - h * .6, x + b, 596 - h); c.stroke(); if (i % 4 === 0) ell(c, x + b, 592 - h, 2, 7, '#1c0f26', .2); }
  },
  ridge(c, t) {
    c.fillStyle = G(c, 0, 0, 0, 430, '#2b2a5c', '#a24a77', '#ff8a5c', '#ffd79a'); c.fillRect(0, 0, W, H);
    glow(c, 235, 330 - t * 4, 190, '#fff0b8', .9); ell(c, 235, 330 - t * 4, 34, 34, '#fff6d8');
    ['#c9708a', '#93507f', '#5b3870', '#33265a', '#17163a'].forEach((f, i) => ridge(c, 390 + i * 52, 110 - i * 8, 60 + i * 170 + t * (5 + i * 11), f, W, H));
    for (let i = 0; i < 26; i++) { const x = ((i * 37 - t * 62) % 420 + 420) % 420 - 30, h = 60 + rnd(i) * 70, y = 650; c.fillStyle = '#0b0b24'; c.beginPath(); c.moveTo(x, y - h - 20); c.lineTo(x + 17, y); c.lineTo(x - 17, y); c.fill(); }
  },
  sea(c, t) {
    c.fillStyle = G(c, 0, 0, 0, 340, '#0f6d8c', '#5bb3ae', '#ffd9a0', '#ffb36b'); c.fillRect(0, 0, W, H);
    glow(c, 180, 300, 210, '#ffe9b0'); ell(c, 180, 292, 40, 40, '#fffbe6');
    c.fillStyle = G(c, 0, 320, 0, 640, '#e79a63', '#2a8a93', '#0a4a63', '#063247'); c.fillRect(0, 320, W, 320);
    for (let i = 0; i < 90; i++) { const p = rnd(i), y = 324 + p * p * 300, s = 1 + (y - 320) / 60, x = 180 + (rnd(i + 99) - .5) * (30 + (y - 320) * 1.1) + Math.sin(t * 2 + i) * 4 * s; c.globalAlpha = .25 + .6 * Math.abs(Math.sin(t * 2.4 + i * 1.7)); ell(c, x, y, 7 * s, .9 * s, '#fff2c4'); }
    c.globalAlpha = 1; const bx = 60 + t * 15, by = 335 + Math.sin(t * 1.6) * 2; c.fillStyle = '#12303d';
    c.beginPath(); c.moveTo(bx - 22, by); c.lineTo(bx + 24, by); c.lineTo(bx + 15, by + 9); c.lineTo(bx - 14, by + 9); c.fill();
    c.fillStyle = '#fff4dc'; c.beginPath(); c.moveTo(bx, by - 58); c.quadraticCurveTo(bx + 32, by - 20, bx + 21, by - 4); c.lineTo(bx, by - 4); c.fill();
    c.fillStyle = '#f0683c'; c.beginPath(); c.moveTo(bx - 3, by - 50); c.lineTo(bx - 3, by - 4); c.lineTo(bx - 20, by - 4); c.fill();
  },
  dunes(c, t) {
    c.fillStyle = G(c, 0, 0, 0, 380, '#3aa0b8', '#a9d8cf', '#ffe9c4'); c.fillRect(0, 0, W, H); ell(c, 88, 120, 30, 30, '#fffdf0'); glow(c, 88, 120, 130, '#fff7d0', .7);
    [['#f2b06d', '#e08d4b'], ['#e58f4c', '#b85c31'], ['#d0703a', '#8a3a26']].forEach(([a, b], i) => {
      const o = 200 * i - t * (6 + 9 * i), y = 350 + i * 85; ridge(c, y, 110, o + 90, a, W, H, 0);
      c.save(); c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 6) { const u = (x + o + 90) / 100; c.lineTo(x, y - 110 * (.5 + .3 * Math.sin(u * 1.3)) + 16 + 34 * Math.sin(u * 1.3 + .8)); } c.lineTo(W, H); c.fillStyle = b; c.fill(); c.restore();
    });
    for (let i = 0; i < 4; i++) { const x = 90 + i * 44 + t * 9, y = 418 + Math.sin(x / 50) * 9; c.fillStyle = '#3c1a1c'; ell(c, x, y - 15, 11, 7, '#3c1a1c'); ell(c, x, y - 23, 5, 6, '#3c1a1c'); ell(c, x + 14, y - 26, 5, 3, '#3c1a1c'); c.fillRect(x + 9, y - 26, 3, 12); for (const l of [-8, -4, 5, 9]) c.fillRect(x + l + Math.sin(t * 5 + l + i) * 2, y - 10, 2, 13); }
  },
  balloons(c, t) {
    c.fillStyle = G(c, 0, 0, 0, H, '#6fb7e0', '#cfe6df', '#ffd9b3'); c.fillRect(0, 0, W, H);
    ridge(c, 560, 90, 40 + t * 5, '#8fb6b4', W, H); ridge(c, 610, 90, 300 + t * 9, '#4f8580', W, H);
    [[90, 420, .5, '#f5c33b', '#d8902a'], [285, 300, .7, '#3b6fb5', '#264a86'], [150, 235, 1.35, '#f0563a', '#b52f2b']].forEach(([x, y, s, a, b], i) => {
      c.save(); c.translate(x + Math.sin(t * .6 + i) * 8, y - t * (6 + 9 * s)); c.scale(s, s);
      const env = () => { c.beginPath(); c.moveTo(-13, 74); c.bezierCurveTo(-30, 48, -62, 28, -62, -12); c.arc(0, -12, 62, Math.PI, 0); c.bezierCurveTo(62, 28, 30, 48, 13, 74); c.fill(); };
      c.fillStyle = a; env(); c.save(); c.clip(); c.fillStyle = '#fff3dd'; for (const [q, w] of [[-34, 9], [0, 14], [34, 9]]) { c.beginPath(); c.ellipse(q, 0, w, 78, 0, 0, 7); c.fill(); } c.globalAlpha = .55; c.fillStyle = b; c.beginPath(); c.ellipse(62, 14, 46, 100, 0, 0, 7); c.fill(); c.restore();
      c.strokeStyle = '#5a3a2a'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-12, 74); c.lineTo(-8, 94); c.moveTo(12, 74); c.lineTo(8, 94); c.stroke(); c.fillStyle = '#6d4429'; c.fillRect(-10, 94, 20, 14); c.restore();
    });
  },
  drive(c, t) {
    c.fillStyle = G(c, 0, 0, 0, 320, '#0a0d24', '#2a1c52', '#c2456b'); c.fillRect(0, 0, W, H);
    for (let i = 0; i < 16; i++) { const x = i * 25 - 12, h = 40 + rnd(i) * 120; c.fillStyle = i % 2 ? '#15132f' : '#1d1a3d'; c.fillRect(x, 320 - h, 27, h); c.fillStyle = '#ffcf73'; for (let k = 0; k < 9; k++) if (rnd(i * 9 + k) > .45) c.fillRect(x + 4 + (k % 3) * 7, 320 - h + 8 + Math.floor(k / 3) * 13, 3, 5); }
    c.fillStyle = G(c, 0, 320, 0, H, '#2c2140', '#0d0b1a'); c.fillRect(0, 320, W, 320);
    for (let i = 0; i < 9; i++) { const z = ((i / 9 + t * .9) % 1), p = z ** 3, y = 320 + p * 340; c.fillStyle = '#fff1d6'; c.beginPath(); const w = 1 + p * 16, l = 2 + p * 90; c.moveTo(180 - w / 2, y); c.lineTo(180 + w / 2, y); c.lineTo(180 + w * .8, y + l); c.lineTo(180 - w * .8, y + l); c.fill(); for (const s of [-1, 1]) { const x = 180 + s * (24 + p * 330), hh = 14 + p * 480; c.fillStyle = '#3b3056'; c.fillRect(x, y - hh, 1 + p * 9, hh); glow(c, x - s * p * 34, y - hh, 9 + p * 110, '#ffb14a', .9); } }
    for (const [o, col, s] of [[-1, '#fff3cf', 1], [1, '#ff2b3a', -1]]) for (let i = 0; i < 3; i++) { const z = (i / 3 + t * .5 * (s > 0 ? 1.4 : .35)) % 1, p = z ** 3, x = 180 + o * (14 + p * 150), y = 322 + p * 290; for (const e of [-1, 1]) glow(c, x + e * (3 + p * 34), y, 5 + p * 52, col); }
  },
  tunnel(c, t) {
    c.fillStyle = '#0b0710'; c.fillRect(0, 0, W, H); const cx = 180 + Math.sin(t) * 22, cy = 300 + Math.cos(t * .8) * 18; glow(c, cx, cy, 150, '#ff5a4a');
    for (let i = 0; i < 14; i++) { const z = (i / 14 + t * .55) % 1, p = z ** 2.6, r = 8 + p * 620; c.save(); c.translate(cx + (180 - cx) * p, cy + (320 - cy) * p); c.rotate(t * .25 + i * .06); c.lineWidth = 1 + p * 30; c.strokeStyle = i % 3 ? (i % 2 ? '#ff3b30' : '#ffb03a') : '#f7f0ff'; c.globalAlpha = Math.min(1, z * 2.2); c.beginPath(); for (let k = 0; k <= 6; k++) c.lineTo(Math.cos(k * Math.PI / 3) * r, Math.sin(k * Math.PI / 3) * r); c.stroke(); c.restore(); }
    c.fillStyle = '#050308'; c.save(); c.translate(180, 560); const s = Math.sin(t * 9); // a runner, seen from behind
    c.lineCap = 'round'; c.strokeStyle = '#050308'; c.lineWidth = 26; c.beginPath(); c.moveTo(0, -98 + s * 2); c.lineTo(0, -40); c.stroke(); ell(c, 0, -138 + s * 2, 15, 18, '#050308');
    c.lineWidth = 15; for (const d of [-1, 1]) { c.beginPath(); c.moveTo(d * 8, -36); c.lineTo(d * 13, 10 - Math.max(0, d * s) * 18); c.lineTo(d * 12, 62 - Math.max(0, d * s) * 52); c.stroke(); c.lineWidth = 11; c.beginPath(); c.moveTo(d * 17, -100); c.lineTo(d * 37, -70); c.lineTo(d * (29 - d * s * 6), -48 - d * s * 20); c.stroke(); c.lineWidth = 15; } c.restore();
  },
  ring(c, t) {
    c.fillStyle = G(c, 0, 0, 0, H, '#1a0d12', '#571a1c', '#1a0c10'); c.fillRect(0, 0, W, H);
    for (const x of [60, 180, 300]) { c.fillStyle = '#fff3d8'; c.globalAlpha = .13; c.beginPath(); c.moveTo(x - 12, 0); c.lineTo(x + 12, 0); c.lineTo(x + 100, H); c.lineTo(x - 100, H); c.fill(); c.globalAlpha = 1; glow(c, x, 6, 70, '#fff0cc'); }
    const a = Math.sin(t * 3.1) * .17; c.save(); c.translate(180, -30); c.rotate(a); c.strokeStyle = '#9a8f8c'; c.lineWidth = 5; for (const d of [-26, 26]) { c.beginPath(); c.moveTo(0, 0); c.lineTo(d, 180); c.stroke(); }
    c.fillStyle = G(c, -62, 0, 62, 0, '#5e0f14', '#e33a2e', '#ff7a58', '#a51d20', '#3d090d'); c.beginPath(); c.roundRect(-60, 172, 120, 350, 34); c.fill(); c.fillStyle = '#12090b'; c.fillRect(-60, 205, 120, 20); c.fillRect(-60, 462, 120, 20); c.fillStyle = '#ffe9d2'; c.fillRect(-60, 318, 120, 48); c.restore();
    for (let i = 0; i < 30; i++) { c.globalAlpha = .5 * rnd(i + 5); ell(c, rnd(i) * W, (rnd(i + 40) * H - t * 22 * (1 + rnd(i)) + H * 4) % H, 1.6, 1.6, '#ffe2b8'); } c.globalAlpha = 1;
    c.strokeStyle = '#f7ead8'; c.lineWidth = 9; for (const y of [545, 600]) { c.beginPath(); c.moveTo(0, y); c.quadraticCurveTo(180, y + 12 + a * 40, W, y); c.stroke(); }
  },
  cup(c, t) {
    c.fillStyle = '#f6b73c'; c.fillRect(0, 0, W, H); c.fillStyle = '#e2902a'; c.fillRect(0, 420, W, 220); ell(c, 205, 480, 140, 26, '#b7661c');
    c.lineWidth = 9; c.lineCap = 'round'; c.strokeStyle = '#fff6e0'; for (let k = 0; k < 3; k++) { c.globalAlpha = .75; c.beginPath(); for (let y = 0; y <= 110; y += 6) c.lineTo(145 + k * 34 + Math.sin(y / 18 - t * 3 + k) * 9 * (y / 110 + .2), 232 - y); c.stroke(); } c.globalAlpha = 1;
    c.strokeStyle = '#f7ede0'; c.lineWidth = 19; c.beginPath(); c.arc(266, 335, 38, -1.3, 1.5); c.stroke();
    c.fillStyle = G(c, 88, 0, 270, 0, '#ffffff', '#f7ede0', '#cdb79f'); c.beginPath(); c.moveTo(86, 270); c.lineTo(274, 270); c.bezierCurveTo(270, 420, 240, 462, 180, 462); c.bezierCurveTo(120, 462, 90, 420, 86, 270); c.fill();
    ell(c, 180, 270, 94, 24, '#fffaf0'); ell(c, 180, 272, 82, 18, '#5a2c17'); ell(c, 172 + Math.sin(t) * 6, 270, 40, 7, '#c98b54'); ell(c, 180, 478, 122, 17, '#fffaf0'); ell(c, 180, 474, 90, 9, '#e6d5bd');
  },
  citrus(c, t) {
    c.fillStyle = '#18a08c'; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 9; i++) { const s = .55 + rnd(i) * .75, x = (i % 3) * 130 + 45 + rnd(i + 3) * 30, y = ((i * 97 + t * 85 * s) % 860) - 110, col = ['#ff8a1f', '#ffd21f', '#ff5a3d'][i % 3]; c.save(); c.translate(x, y); c.rotate(t * (i % 2 ? .8 : -.6) + i); c.scale(s, s); ell(c, 8, 12, 62, 62, '#0f7466'); ell(c, 0, 0, 62, 62, col); ell(c, 0, 0, 54, 54, '#fff4d6'); c.fillStyle = col; for (let k = 0; k < 9; k++) { c.save(); c.rotate(k * Math.PI * 2 / 9); c.beginPath(); c.moveTo(0, -6); c.lineTo(14, -42); c.quadraticCurveTo(0, -56, -14, -42); c.fill(); c.restore(); } c.restore(); }
  },
  bottle(c, t) {
    c.fillStyle = '#ff7d8e'; c.fillRect(0, 0, W, H); ell(c, 180, 300, 168, 168, '#ffa7a6'); c.fillStyle = '#e9566f'; c.fillRect(0, 500, W, 140); ell(c, 215, 548, 120, 18, '#b93552');
    c.save(); c.translate(180, 330); c.rotate(Math.sin(t * 1.4) * .06); c.fillStyle = G(c, -56, 0, 56, 0, '#eafcff', '#79d3d8', '#2f9dab', '#1a6d80'); c.beginPath(); c.moveTo(-22, -170); c.lineTo(22, -170); c.lineTo(22, -120); c.bezierCurveTo(26, -92, 58, -86, 58, -46); c.lineTo(58, 190); c.quadraticCurveTo(58, 214, 34, 214); c.lineTo(-34, 214); c.quadraticCurveTo(-58, 214, -58, 190); c.lineTo(-58, -46); c.bezierCurveTo(-58, -86, -26, -92, -22, -120); c.fill();
    c.fillStyle = '#fff6e4'; c.fillRect(-58, -10, 116, 130); ell(c, 0, 48, 32, 32, '#ff8a1f'); ell(c, 0, 48, 24, 24, '#ffd21f'); c.fillStyle = '#ffd21f'; c.beginPath(); c.roundRect(-27, -206, 54, 42, 8); c.fill(); c.globalAlpha = .6; c.fillStyle = '#fff'; c.beginPath(); c.roundRect(-46, -40, 9, 236, 5); c.fill(); c.restore();
    for (let i = 0; i < 12; i++) { c.globalAlpha = .7; ell(c, 40 + rnd(i) * 280, (rnd(i + 20) * H - t * 40 + H * 3) % H, 3 + rnd(i) * 6, 3 + rnd(i) * 6, '#fff'); } c.globalAlpha = 1;
  }
};
// Two people, drawn as silhouettes, for the romantic styles.
const person = (c, x, y, s, f, o = {}) => { // standing on x, y. hair: long; skirt: a dress; tilt: leaning
  c.save(); c.translate(x, y); c.scale(s * (o.flip ? -1 : 1), s); c.rotate(o.tilt || 0); c.fillStyle = f; c.beginPath(); c.ellipse(0, -172, 15, 18, 0, 0, 7); c.fill(); c.fillRect(-6, -160, 12, 20);
  if (o.hair) { c.beginPath(); c.moveTo(12, -184); c.bezierCurveTo(-10, -202, -28, -180, -23, -150); c.bezierCurveTo(-22, -134, -30, -124, -25, -112); c.bezierCurveTo(-8, -118, -6, -140, -4, -160); c.fill(); }
  c.beginPath(); if (o.skirt) { c.moveTo(-17, -146); c.quadraticCurveTo(0, -153, 17, -146); c.quadraticCurveTo(16, -116, 12, -98); c.bezierCurveTo(22, -70, 38, -50, 40 + (o.swing || 0), -32); c.quadraticCurveTo(0, -20, -38 + (o.swing || 0), -32); c.bezierCurveTo(-32, -54, -18, -74, -12, -98); c.quadraticCurveTo(-17, -120, -17, -146); c.fill(); c.fillRect(-10, -32, 7, 32); c.fillRect(4, -32, 7, 32); }
  else { c.moveTo(-23, -144); c.quadraticCurveTo(0, -153, 23, -144); c.lineTo(20, -76); c.lineTo(18, 0); c.lineTo(3, 0); c.lineTo(0, -70); c.lineTo(-3, 0); c.lineTo(-18, 0); c.lineTo(-20, -76); c.fill(); } c.restore();
};
const arm = (c, w, f, ...p) => { c.strokeStyle = f; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(p[0], p[1]); c.quadraticCurveTo(...p.slice(2)); c.stroke(); };
Object.assign(scenes, {
  umbrella(c, t) { // one umbrella between two, street lights behind the rain
    c.fillStyle = G(c, 0, 0, 0, H, '#1d2350', '#57407c', '#c96f86', '#f2a98a'); c.fillRect(0, 0, W, H); for (let i = 0; i < 26; i++) { const r = 14 + 34 * rnd(i), x = rnd(i + 4) * W, y = 60 + rnd(i + 30) * 400; c.globalAlpha = .16 + .16 * Math.sin(t * .8 + i) ** 2; ell(c, x, y, r, r, ['#ffd08a', '#ff9f8f', '#ffe9c4', '#b9a5ff'][i % 4]); } c.globalAlpha = 1; c.fillStyle = G(c, 0, 520, 0, H, '#3a2650', '#150f2b'); c.fillRect(0, 520, W, 120); for (let i = 0; i < 9; i++) { c.globalAlpha = .35; ell(c, 30 + i * 42, 548 + rnd(i) * 70, 26 + 20 * rnd(i + 2), 2.5, i % 2 ? '#ffb98c' : '#ffd9a8'); } c.globalAlpha = 1;
    const d = '#170e28', b = Math.sin(t * 1.4) * 2; person(c, 156, 560, 1.28, d); person(c, 208, 560, 1.16, d, { hair: true, skirt: true, flip: true, tilt: .05 }); arm(c, 12, d, 172, 388, 196, 410, 186, 352); c.save(); c.translate(186, 290 + b); c.rotate(.05); c.fillStyle = d; c.fillRect(-2, -10, 4, 84); c.fillStyle = '#e2384f'; c.beginPath(); c.moveTo(-122, 6); c.bezierCurveTo(-100, -84, 100, -84, 122, 6); c.quadraticCurveTo(102, -10, 82, 6); c.quadraticCurveTo(61, -10, 41, 6); c.quadraticCurveTo(20, -10, 0, 6); c.quadraticCurveTo(-20, -10, -41, 6); c.quadraticCurveTo(-61, -10, -82, 6); c.quadraticCurveTo(-102, -10, -122, 6); c.fill(); c.globalAlpha = .25; c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-82, 4); c.quadraticCurveTo(-60, -60, 0, -64); c.quadraticCurveTo(-36, -44, -41, 4); c.fill(); c.restore();
    c.strokeStyle = '#ffffff66'; c.lineWidth = 1.3; c.beginPath(); for (let i = 0; i < 80; i++) { const x = rnd(i) * 400 - 10, y = (rnd(i + 9) * 700 + t * 520 * (.7 + .5 * rnd(i + 2))) % 700 - 30; c.moveTo(x, y); c.lineTo(x - 3, y + 17); } c.stroke();
  },
  moondance(c, t) { // dancing in front of a very large moon
    c.fillStyle = G(c, 0, 0, 0, H, '#11194a', '#39408a', '#8a6fae', '#e7a6b4'); c.fillRect(0, 0, W, H); for (let i = 0; i < 50; i++) { c.globalAlpha = .3 + .6 * Math.sin(t + i) ** 2; ell(c, rnd(i) * W, rnd(i + 60) * 330, 1.2, 1.2, '#fff'); } c.globalAlpha = 1; glow(c, 180, 360, 270, '#ffeccb', .75); ell(c, 180, 360, 142, 142, '#fff3d9'); for (const [x, y, r] of [[130, 310, 20], [226, 342, 28], [170, 420, 15], [236, 426, 11]]) ell(c, x, y, r, r * .9, '#f3dfba');
    c.fillStyle = '#120f30'; c.beginPath(); c.moveTo(0, H); c.lineTo(0, 560); c.quadraticCurveTo(180, 492, W, 556); c.lineTo(W, H); c.fill(); const d = '#120f30', s = Math.sin(t * 1.5); c.save(); c.translate(182, 530); c.rotate(s * .035); person(c, -19, 0, 1.18, d, { tilt: .06 }); person(c, 23, 0, 1.08, d, { hair: true, skirt: true, flip: true, tilt: .07, swing: s * 15 }); arm(c, 11, d, 4, -158, 44, -142, 82, -176); arm(c, 10, d, 36, -150, 60, -142, 82, -176); arm(c, 11, d, -28, -158, 0, -116, 30, -118); c.restore(); for (let i = 0; i < 12; i++) { const y = (rnd(i) * 700 - t * 22 + 1400) % 700 - 30; glow(c, rnd(i + 3) * W + Math.sin(t + i) * 12, y, 9, '#ffe3a3', .8); }
  },
  shore(c, t) { // sitting close, watching the sea
    c.fillStyle = G(c, 0, 0, 0, 380, '#6fa6c9', '#f6c9b3', '#ffdf9f'); c.fillRect(0, 0, W, H); glow(c, 180, 340, 240, '#fff3c6'); ell(c, 180, 334, 46, 46, '#fffbe8'); for (let i = 0; i < 9; i++) { c.globalAlpha = .45; ell(c, ((rnd(i) * 480 + t * 5) % 480) - 60, 70 + rnd(i + 5) * 180, 60 + 50 * rnd(i + 2), 8 + 9 * rnd(i + 7), i % 2 ? '#ffd7c4' : '#fff3e6'); } c.globalAlpha = 1;
    c.fillStyle = G(c, 0, 370, 0, 530, '#f0b48d', '#5f9fae', '#2f7288'); c.fillRect(0, 370, W, 180); for (let i = 0; i < 70; i++) { const p = rnd(i), y = 374 + p * 130; c.globalAlpha = .25 + .6 * Math.sin(t * 2 + i * 1.7) ** 2; ell(c, 180 + (rnd(i + 99) - .5) * (60 + p * 190), y, 6 + 10 * p, 1.1 + p, '#fff6d4'); } c.globalAlpha = 1; c.fillStyle = '#fff6e6'; c.beginPath(); c.moveTo(0, 520); for (let x = 0; x <= W; x += 8) c.lineTo(x, 512 + Math.sin(x / 34 + t * 1.1) * 6 + Math.sin(t * .9) * 6); c.lineTo(W, 540); c.lineTo(0, 540); c.fill(); c.fillStyle = G(c, 0, 520, 0, H, '#dba57e', '#a96f5c'); c.fillRect(0, 528, W, 112);
    const sit = (x, f, hair, tilt) => { c.save(); c.translate(x, 588); c.scale(1.34, 1.34); shape(c, f, -32, 4, -34, -34, -28, -72, -16, -78, -6, -82, 8, -82, 17, -78, 29, -72, 34, -34, 33, 4); c.translate(0, -84); c.rotate(tilt); ell(c, 0, -14, 14, 17, '#3b2230'); if (hair) shape(c, '#3b2230', -15, -20, -18, -40, 18, -40, 15, -18, 22, 12, 18, 34, 10, 42, -4, 44, -16, 38, -18, 26, -20, 8, -15, -4, -15, -20); c.restore(); }; sit(148, '#31466e', false, .1); sit(207, '#b8405a', true, -.26); arm(c, 15, '#31466e', 172, 496, 214, 500, 232, 534);
  }
});
// Scenes with a subject that can be lifted off: what is behind, then what is in front.
const limb = (c, w, col, ...p) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 4) c.quadraticCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3]); c.stroke(); };
const shape = (c, f, ...p) => { c.fillStyle = f; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 6) c.bezierCurveTo(...p.slice(i, i + 6)); c.fill(); };
const peaks = (c, pts, lit, dark, snow) => { // mountains with a lit side, a shaded side and snow on top
  c.fillStyle = lit; c.beginPath(); c.moveTo(0, H); pts.forEach(p => c.lineTo(...p)); c.lineTo(W, H); c.fill();
  pts.forEach(([x, y], i) => { if (i % 2 === 0 || !pts[i + 1]) return; const [x1, y1] = pts[i + 1]; c.fillStyle = dark; c.beginPath(); c.moveTo(x, y); c.lineTo(x1, y1); c.lineTo(x1, H); c.lineTo(x - 14, H); c.lineTo(x + 10, y + 120); c.lineTo(x - 8, y + 70); c.fill();
    const [x0, y0] = pts[i - 1], d = Math.min(78, (Math.min(y0, y1) - y) * .62), L = k => [x + (x0 - x) * k, y + (y0 - y) * k], R = k => [x + (x1 - x) * k, y + (y1 - y) * k], kl = d / (y0 - y), kr = d / (y1 - y); c.fillStyle = snow; c.beginPath(); c.moveTo(x, y); c.lineTo(...L(kl)); c.lineTo(x - d * .22, y + d * .72); c.lineTo(x - d * .05, y + d * 1.12); c.lineTo(x + d * .16, y + d * .7); c.lineTo(...R(kr)); c.fill(); c.fillStyle = '#1b2b4a33'; c.beginPath(); c.moveTo(x, y); c.lineTo(x - d * .05, y + d * 1.12); c.lineTo(x + d * .16, y + d * .7); c.lineTo(...R(kr)); c.fill(); });
};
const layered = {
  trekker: [(c, t) => {
    c.fillStyle = G(c, 0, 0, 0, 470, '#2f7fa8', '#8cc4cf', '#ffe3bd'); c.fillRect(0, 0, W, H); glow(c, 300, 300, 200, '#fff4d2', .9);
    for (let i = 0; i < 9; i++) { c.globalAlpha = .5; ell(c, ((rnd(i) * 460 + t * 7) % 480) - 50, 60 + rnd(i + 4) * 190, 50 + 40 * rnd(i + 8), 7 + 8 * rnd(i + 2), '#ffffff'); } c.globalAlpha = 1;
    peaks(c, [[0, 400], [62, 292], [120, 384], [196, 250], [268, 372], [318, 300], [360, 360]], '#7f9fc0', '#56779f', '#ffffff'); ridge(c, 500, 80, 40 + t * 4, '#3f6f74', W, H);
  }, (c, t) => { // seen from behind, pack on
    const b = Math.sin(t * 2.2) * 3; c.save(); c.translate(176, 20 + b); limb(c, 40, '#c9502c', 96, 372, 138, 420, 122, 500); limb(c, 40, '#b04122', -92, 372, -132, 430, -104, 510); ell(c, 124, 512, 19, 21, '#e2a57c'); limb(c, 6, '#dfe6ea', 126, 470, 130, 560, 138, 640); c.fillStyle = '#22303c'; c.beginPath(); c.roundRect(117, 474, 18, 50, 8); c.fill();
    shape(c, '#d95a33', -104, 660, -112, 470, -116, 352, -56, 334, -20, 322, 26, 322, 60, 334, 120, 352, 112, 480, 104, 660); ell(c, 0, 318, 27, 30, '#d3946b'); shape(c, '#4a2a1e', -42, 300, -50, 244, 50, 244, 42, 300, 36, 330, -36, 330, -42, 300); shape(c, '#f2b632', -47, 282, -54, 206, 54, 206, 47, 282, 20, 292, -20, 292, -47, 282); c.fillStyle = '#d99a1f'; c.beginPath(); c.roundRect(-51, 266, 102, 25, 11); c.fill(); ell(c, 0, 214, 13, 13, '#fff2d0');
    c.fillStyle = G(c, -80, 0, 84, 0, '#1f6f78', '#2b919b', '#175a63'); c.beginPath(); c.roundRect(-76, 352, 152, 300, 40); c.fill(); c.fillStyle = '#124a52'; c.beginPath(); c.roundRect(-60, 486, 120, 118, 20); c.fill(); c.fillStyle = '#2b919b'; c.beginPath(); c.roundRect(-76, 340, 152, 62, 30); c.fill(); c.fillStyle = '#f2b632'; c.fillRect(-42, 400, 11, 84); c.fillRect(31, 400, 11, 84); c.fillStyle = '#e9dfc9'; c.beginPath(); c.roundRect(-84, 318, 168, 40, 20); c.fill(); c.strokeStyle = '#b9a988'; c.lineWidth = 3; for (const x of [-46, 46]) { c.beginPath(); c.moveTo(x, 318); c.lineTo(x, 358); c.stroke(); } c.restore();
  }],
  stargirl: [(c, t) => {
    c.fillStyle = '#e9a13b'; c.fillRect(0, 0, W, H); ell(c, 190, 290, 178, 178, '#f4bd5c'); c.fillStyle = '#c97a26'; c.fillRect(0, 560, W, 80); for (let i = 0; i < 4; i++) { c.globalAlpha = .14; c.fillStyle = '#fff'; c.save(); c.translate(40 + i * 92, 0); c.rotate(.24); c.fillRect(0, -60, 34, 800); c.restore(); } c.globalAlpha = 1;
  }, (c, t) => { // curls, round glasses, a scarf
    c.save(); c.translate(184, 24); c.rotate(Math.sin(t * 1.6) * .022); for (let i = 0; i < 42; i++) { const a = i * 2.399, r = Math.sqrt(i / 42) * 92; ell(c, Math.cos(a) * r * 1.02, 262 + Math.sin(a) * r * 1.02 + Math.sin(t * 3 + i) * 1.4, 31, 31, i % 3 ? '#33171c' : '#4a2229'); }
    shape(c, '#2b4fa8', -150, 660, -150, 500, -110, 452, -40, 438, -10, 430, 20, 430, 44, 438, 112, 454, 152, 510, 150, 660); c.fillStyle = '#a9633f'; c.beginPath(); c.roundRect(-28, 330, 56, 112, 24); c.fill(); shape(c, '#c47a50', -62, 244, -66, 196, 66, 196, 62, 244, 64, 320, 34, 368, 0, 368, -34, 368, -64, 320, -62, 244);
    shape(c, '#33171c', -64, 250, -70, 186, 72, 180, 64, 250, 40, 222, 4, 214, -14, 222, -36, 226, -52, 234, -64, 250); for (const x of [-29, 29]) { ell(c, x, 276, 27, 26, '#fff4dc'); ell(c, x, 276, 21, 20, '#d8392f'); c.globalAlpha = .55; ell(c, x - 7, 268, 6, 9, '#fff', .6); c.globalAlpha = 1; } c.fillStyle = '#fff4dc'; c.fillRect(-5, 271, 10, 6); limb(c, 5, '#9a5533', 0, 292, 8, 306, -2, 310); shape(c, '#fff', -20, 326, -8, 332, 10, 332, 22, 325, 16, 348, -14, 348, -20, 326); ell(c, -44, 314, 9, 6, '#e08a66'); ell(c, 46, 314, 9, 6, '#e08a66'); for (const x of [-66, 66]) { c.strokeStyle = '#ffd35a'; c.lineWidth = 5; c.beginPath(); c.arc(x, 320, 11, 0, 7); c.stroke(); }
    shape(c, '#f26a4b', -70, 420, -60, 386, 60, 386, 74, 420, 84, 470, 40, 490, 0, 488, -46, 486, -84, 466, -70, 420); shape(c, '#d8512f', 20, 470, 60, 470, 74, 520, 66 + Math.sin(t * 3) * 7, 610, 40, 614, 22, 608, 14, 604, 24, 560, 18, 520, 20, 470); c.strokeStyle = '#ffd9b0'; c.lineWidth = 5; for (const y of [422, 444]) { c.beginPath(); c.moveTo(-66, y); c.quadraticCurveTo(0, y + 40, 68, y); c.stroke(); } c.restore();
  }],
  rider: [(c, t) => {
    c.fillStyle = G(c, 0, 0, 0, 420, '#e9784f', '#f9b37a', '#ffe7bd'); c.fillRect(0, 0, W, H); ell(c, 96, 210, 46, 46, '#fff3cf'); glow(c, 96, 210, 150, '#fff0c0', .8); peaks(c, [[0, 420], [84, 300], [170, 410], [262, 282], [360, 420]], '#b4687a', '#8b4767', '#ffe9d6'); ridge(c, 450, 46, 200 + t * 5, '#6d3a5c', W, H);
    c.fillStyle = '#3a2a45'; c.fillRect(0, 436, W, 210); c.fillStyle = '#4a3857'; c.beginPath(); c.moveTo(160, 436); c.lineTo(212, 436); c.lineTo(470, 640); c.lineTo(-110, 640); c.fill(); for (let i = 0; i < 6; i++) { const p = ((i / 6 + t * .8) % 1) ** 2.4; c.fillStyle = '#ffe2a8'; c.fillRect(186 - p * 60 - 4 - p * 6, 436 + p * 210, 3 + p * 12, 4 + p * 46); }
  }, (c, t) => { // coming towards us
    const s = Math.sin(t * 2) * .06, j = Math.sin(t * 23) * 1.4; c.save(); c.translate(196, 596 + j); c.rotate(s); c.fillStyle = '#15111c'; c.beginPath(); c.roundRect(-20, -130, 40, 140, 20); c.fill(); limb(c, 42, '#26364f', -44, -214, -84, -150, -46, -84); limb(c, 42, '#26364f', 44, -214, 84, -150, 46, -84);
    shape(c, '#7c3f22', -66, -190, -92, -300, -78, -360, -36, -372, -10, -378, 12, -378, 38, -372, 80, -360, 94, -300, 68, -190, 30, -170, -30, -170, -66, -190); limb(c, 32, '#8d4a29', -66, -336, -128, -290, -98, -222); limb(c, 32, '#8d4a29', 68, -336, 130, -290, 100, -222); c.strokeStyle = '#e8c48a'; c.lineWidth = 4; c.beginPath(); c.moveTo(1, -366); c.lineTo(1, -206); c.stroke(); shape(c, '#e9dcc4', -30, -372, -20, -350, 20, -350, 32, -372, 24, -392, -22, -392, -30, -372);
    shape(c, '#f4f0e4', -50, -400, -60, -488, 62, -488, 52, -400, 44, -372, -42, -372, -50, -400); c.fillStyle = '#d8392f'; c.fillRect(-9, -466, 20, 40); c.fillStyle = G(c, -40, -440, 40, -390, '#20435c', '#0e1a29'); c.beginPath(); c.roundRect(-40, -434, 82, 42, 18); c.fill(); c.globalAlpha = .6; c.fillStyle = '#ffd9a0'; c.beginPath(); c.roundRect(-30, -428, 26, 9, 4); c.fill(); c.globalAlpha = 1;
    limb(c, 11, '#c9ced6', -106, -222, 0, -250, 108, -222); ell(c, -106, -222, 17, 14, '#1b1622'); ell(c, 108, -222, 17, 14, '#1b1622'); shape(c, '#b3262b', -56, -214, -50, -262, 50, -262, 58, -214, 52, -140, -50, -140, -56, -214); ell(c, 1, -188, 36, 36, '#d9dde3'); ell(c, 1, -188, 29, 29, '#fff6d6'); glow(c, 1, -188, 64, '#fff3b8', .75); limb(c, 12, '#c9ced6', -26, -160, -30, -80, -24, 0); limb(c, 12, '#c9ced6', 28, -160, 32, -80, 26, 0); shape(c, '#b3262b', -34, -104, -30, -136, 32, -136, 36, -104, 20, -112, -18, -112, -34, -104); c.restore();
  }],
  summit: [(c, t) => {
    c.fillStyle = G(c, 0, 0, 0, 420, '#1d4f86', '#6fa9cf', '#f6e6cf'); c.fillRect(0, 0, W, H); for (let i = 0; i < 8; i++) { c.globalAlpha = .55; ell(c, ((rnd(i + 30) * 460 + t * 9) % 480) - 50, 50 + rnd(i + 14) * 210, 44 + 50 * rnd(i + 18), 6 + 9 * rnd(i + 12), '#ffffff'); } c.globalAlpha = 1;
  }, (c, t) => {
    peaks(c, [[0, 470], [70, 372], [110, 420], [206, 226], [286, 392], [322, 344], [360, 420]], '#8ea9c9', '#5b789f', '#ffffff'); ridge(c, 520, 70, 90, '#3d6370', W, H); ridge(c, 585, 60, 300, '#244a50', W, H); for (let i = 0; i < 20; i++) { const x = i * 19 + rnd(i) * 9, h = 34 + rnd(i + 3) * 40; c.fillStyle = '#17353b'; c.beginPath(); c.moveTo(x, 620 - h); c.lineTo(x + 11, 642); c.lineTo(x - 11, 642); c.fill(); }
    c.save(); c.translate(132, 552); c.fillStyle = '#f2a13a'; c.beginPath(); c.moveTo(0, -34); c.lineTo(36, 10); c.lineTo(-36, 10); c.fill(); c.fillStyle = '#c4701f'; c.beginPath(); c.moveTo(0, -34); c.lineTo(10, 10); c.lineTo(-10, 10); c.fill(); c.restore();
  }]
};
for (const [k, [far, near]] of Object.entries(layered)) scenes[k] = (c, t) => { far(c, t); near(c, t); };
export const demoClips = names => names.map(name => ({ id: 'demo-' + name, name, kind: 'demo', dur: 8, w: W, h: H, draw: scenes[name], front: layered[name]?.[1], land: name === 'summit' }));
