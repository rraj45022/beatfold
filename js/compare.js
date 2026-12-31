// The two samples at the top of the page. Each shows what goes in, what happens to it, then the real template playing.
import { Kit, Live, build, clamp, out, inout, hash } from './render.js';
import { demoClips } from './demo.js';
const W = 360, H = 480, LOOP = 10.5, FONT = s => `700 ${s}px Outfit, system-ui, sans-serif`;
const mk = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const snap = (clip, t, w, h) => { const c = mk(w, h), x = c.getContext('2d'), k = Math.max(w / clip.w, h / clip.h); x.translate((w - clip.w * k) / 2, (h - clip.h * k) * .62); x.scale(k, k); clip.draw(x, t); return c; };
const names = ['sea', 'ridge', 'dunes', 'balloons', 'drive', 'dusk'];

function tag(c, s, y, col, ink) { c.font = FONT(25); c.textAlign = 'center'; c.textBaseline = 'middle'; const w = c.measureText(s).width + 36; c.fillStyle = col; c.beginPath(); c.roundRect(W / 2 - w / 2, y - 22, w, 44, 22); c.fill(); c.fillStyle = ink; c.fillText(s, W / 2, y + 1); }

export class Sample {
  constructor(canvas, kind, tpl, grid) {
    canvas.width = W; canvas.height = H; this.c = canvas.getContext('2d'); this.kind = kind; this.film = mk(W, 640); this.kit = new Kit(this.film); this.live = new Live(300); this.grid = grid;
    this.pr = build(tpl, demoClips(tpl.demo), grid, Object.fromEntries(tpl.fields.map(([k, , v]) => [k, v])), tpl.accents[0]);
    const clips = demoClips(names); this.rows = clips.map((clip, i) => ({ at: [3, 1, 4, 2, 0, 3][i], cells: Array.from({ length: 6 }, (_, j) => snap(clip, 1 + j * 1.1, 56, 56)) })); this.prints = Array.from({ length: 20 }, (_, i) => snap(clips[i % 6], .5 + (i * 1.7) % 7, 96, 112));
  }
  play(from, t) { const c = this.c; this.kit.draw(this.pr, Math.min(this.grid.dur - .01, from + t), this.live.frame); c.drawImage(this.film, 0, 80, W, H, 0, 0, W, H); } // the middle of the upright picture
  draw(t) { t %= LOOP; const c = this.c; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.fillStyle = '#1f0f16'; c.fillRect(0, 0, W, H); this.kind === 'remix' ? this.remix(t) : this.animate(t); }
  remix(t) {
    const c = this.c, scan = clamp((t - .5) / 1.7), join = inout((t - 2.5) / 1), seg = W / 6;
    if (t >= 3.6) { // the film, over the six pieces it was made from
      const u = t - 3.6; this.play(4 * .484, u); c.fillStyle = '#1f0f16'; c.fillRect(0, H - 62, W, 62); this.rows.forEach((r, i) => c.drawImage(r.cells[r.at], i * seg + 1, H - 58, seg - 2, 54)); c.fillStyle = '#fff'; c.fillRect(clamp(u / (LOOP - 3.6)) * W - 2, H - 62, 4, 62); tag(c, '1 film', 36, '#43d49a', '#1f0f16'); const f = 1 - clamp(u * 4); if (f) { c.globalAlpha = f; c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); } return;
    }
    this.rows.forEach((r, i) => { const y = 76 + i * 64, inn = out((t + .3 - i * .06) * 3); r.cells.forEach((s, j) => {
      const best = j === r.at, x = 12 + j * 56 - W * (1 - inn), seen = scan * 6 > j + .5; let X = x, Y = y, w = 56, h = 56; if (best) { X += (i * seg + 1 - x) * join; Y += (H - 58 - y) * join; w += (seg - 2 - w) * join; h += (54 - h) * join; }
      c.globalAlpha = best ? 1 : (seen ? .22 : 1) * (1 - join); c.drawImage(s, X, Y, w, h); if (best && seen) { c.globalAlpha = 1 - join; c.strokeStyle = '#43d49a'; c.lineWidth = 6; c.strokeRect(X + 3, Y + 3, w - 6, h - 6); } }); });
    c.globalAlpha = 1; if (scan > 0 && scan < 1) { c.fillStyle = '#43d49a'; c.fillRect(10 + scan * 336, 68, 4, 396); } tag(c, t < .5 ? '6 video clips' : 'Keeps the best parts', 36, '#fff3e4', '#1f0f16');
  }
  animate(t) {
    const c = this.c, n = this.prints.length, go = inout((t - 2.2) / 1.2);
    if (t >= 3.5) { const u = t - 3.5; this.play(this.grid.dur - (LOOP - 3.5) - .02, u); tag(c, '1 moving picture', 36, '#6cc3f2', '#1f0f16'); const f = 1 - clamp(u * 4); if (f) { c.globalAlpha = f; c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); } return; }
    this.prints.forEach((s, i) => { // still prints land in a pile, then line up
      const e = out((t - i * .075) * 3), a = (hash(i) - .5) * .9, x0 = W / 2 + (hash(i + 40) - .5) * 210, y0 = 280 + (hash(i + 80) - .5) * 230, x1 = 45 + (i % 4) * 90, y1 = 48 + Math.floor(i / 4) * 96, x = x0 + (x1 - x0) * go, y = y0 + (y1 - y0) * go - 420 * (1 - e); if (e <= 0) return;
      c.save(); c.translate(x, y); c.rotate(a * (1 - go)); const w = 96 - 10 * go, h = 112 - 20 * go, b = 7 * (1 - go); c.fillStyle = '#0005'; c.fillRect(-w / 2 - b + 4, -h / 2 - b + 5, w + 2 * b, h + 2 * b); c.fillStyle = '#fff'; c.fillRect(-w / 2 - b, -h / 2 - b, w + 2 * b, h + 2 * b + 8 * (1 - go)); c.drawImage(s, -w / 2, -h / 2, w, h); c.restore(); });
    tag(c, t < 2.2 ? `${n} still photos` : 'Set in motion', 36, '#fff3e4', '#1f0f16');
  }
}
