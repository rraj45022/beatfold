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
export const demoClips = names => names.map(name => ({ id: 'demo-' + name, name, kind: 'demo', dur: 8, w: W, h: H, draw: scenes[name] }));
