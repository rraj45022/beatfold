// Editing in the player. Tap words to retype them and tap a photo or clip to change it.
// Kit.says and record() in render.js report what each style has drawn and where, so this works for every style.
import { Kit, record } from './render.js';
import { START, same, keep, turned, view as shown, least, sizeOf } from './fit.js';

const norm = s => String(s).toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, ''), split = s => String(s || '').split(/[,\n]/).map(x => x.trim()).filter(Boolean), plain = s => String(s || '').replace(/\*/g, '');
const unset = (k, s) => !String(s || '').trim() || (k === 'handle' && /^@?yourname$/i.test(s.trim()));
// Every piece of text that can be changed: a whole box, or one line of a list.
export function pieces(tpl, text, voice) {
  return tpl.fields.filter(([k]) => !voice || !(k in tpl.quiet)).flatMap(([k, label, first]) => {
    const star = first.includes('*'), name = label.replace(/[,.] .*$/, ''); if (!/comma/.test(label)) return [{ k, i: -1, label: name, star, s: text[k] || '' }];
    return [...split(text[k]).map((s, i) => ({ k, i, label: name, star, s })), { k, i: split(text[k]).length, label: name, star, s: '', add: true }];
  });
}
const keyOf = p => p.k + ':' + p.i;
// Which piece each drawn string belongs to. Gives back, for each piece seen: its box in shares of the picture, and how much of it shows.
export function match(rec, list) {
  const found = new Map(), P = list.filter(p => !p.add && norm(p.s)).map(p => ({ p, n: norm(p.s), key: keyOf(p) })), voice = [], rest = [];
  const give = (key, t, n) => { const f = found.get(key) || { key, box: [1, 1, 0, 0], show: 0 }, [a, b, c, d] = t.box; if (t.a > .12) f.box = [Math.min(f.box[0], a), Math.min(f.box[1], b), Math.max(f.box[2], c), Math.max(f.box[3], d)]; f.show = Math.min(1, f.show + t.a * norm(t.s).length / Math.max(1, n)); found.set(key, f); };
  for (const t of rec.texts) {
    if (t.box[2] < 0 || t.box[0] > 1 || t.box[3] < 0 || t.box[1] > 1) continue; if (t.voice) { voice.push(t); continue; }
    const f = t.field && P.find(x => x.p.k === t.field) || t.whole && P.find(x => x.n === norm(t.whole)); f ? give(f.key, t, t.field ? norm(t.s).length * 4 : f.n.length) : rest.push(t);
  }
  for (const t of rest) { const s = norm(t.whole || t.s); if (s.length < 2) continue; const f = P.filter(x => x.n.includes(s)).sort((a, b) => found.has(b.key) - found.has(a.key))[0]; if (f) give(f.key, t, f.n.length); }
  for (const [k, f] of found) if (f.box[2] <= f.box[0]) found.delete(k); else f.box = [Math.max(0, f.box[0]), Math.max(0, f.box[1]), Math.min(1, f.box[2]), Math.min(1, f.box[3])];
  return { found, voice };
}
const inside = (q, x, y) => { let r = false; for (let i = 0, j = 3; i < 4; j = i++) if ((q[i][1] > y) !== (q[j][1] > y) && x < (q[j][0] - q[i][0]) * (y - q[i][1]) / (q[j][1] - q[i][1]) + q[i][0]) r = !r; return r; };
export const picAt = (rec, x, y) => rec.pics.findLast(p => p.a > .25 && inside(p.q, x, y));

const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
// app: what the page offers: st, project(), pos(), seek(t), playing(), pause(), play(), busy(), voice(), frame, retext(), clips(), swap(a, b), replace(clip, file), thumb(clip), toVoice()
export function editor({ screen, view, chips, app }) {
  const layer = el('div', { className: 'marks' }), pop = el('div', { className: 'pop', hidden: true }); pop.setAttribute('role', 'group'); screen.append(layer, pop);
  let sel = null, rec = null, seen = null, used = false, job = 0, lag, scratch;
  const list = () => pieces(app.st.tpl, app.st.text[app.st.tpl.id], app.voice());
  // A small copy of the reel drawn at another moment, to find out when a line is on screen
  const look = (t, want) => { const pr = app.project(), cv = scratch?.cv || document.createElement('canvas'), w = 120, h = Math.round(120 * pr.size[1] / pr.size[0]); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } scratch ||= new Kit(cv); return match(record(scratch, () => scratch.draw(pr, t, app.frame)), list()).found.get(want)?.show || 0; };
  const rest = () => new Promise(r => setTimeout(r));
  // Goes to the moment near `from` where the line can be read best.
  async function settle(key, from, wide) {
    const mine = ++job, pr = app.project(), g = pr.grid, p0 = g.pos(from), end = g.n - .05, at = p => g.at(Math.max(0, Math.min(end, p))); let tries;
    if (wide) { const back = /^(end|handle|cta)/.test(key); tries = Array.from({ length: Math.ceil(g.n) }, (_, i) => back ? end - i : i + .7); } else tries = [0, .5, 1, 1.5, 2, 2.5, 3, -.5, -1, -1.5, -2].map(d => p0 + d).filter(p => p >= 0 && p <= end);
    let top = 0, best = from, n = 0; for (const p of tries) { const s = look(at(p), key); if (mine !== job || pr !== app.project()) return false; if (s > top + .03) { top = s; best = at(p); } if (top > .97) break; if (++n % 4 === 0) await rest(); if (mine !== job) return false; }
    if (top) { if (wide && top < .97) return settle(key, best); app.seek(best); } return top > 0;
  }
  const close = () => { job++; clearTimeout(lag); sel = null; ui = null; held.clear(); screen.classList.remove('moving'); pop.hidden = true; pop.replaceChildren(); screen.classList.remove('editing'); mark(); row(); };
  const place = box => { pop.style.bottom = ''; pop.style.top = `calc(${(box ? box[3] : .5) * 100}% + 14px)`; }; // always under the words, so a phone's keyboard does not hide them
  function show(...kids) { pop.replaceChildren(...kids); pop.hidden = false; screen.classList.add('editing'); }
  const done = () => el('button', { className: 'btn go', textContent: 'Done', onclick: close });
  const write = (p, s) => { const T = app.st.text[app.st.tpl.id]; if (p.i < 0) T[p.k] = s; else { const a = split(T[p.k]); if (s.trim()) a[p.i] = s.trim(); else a.splice(p.i, 1); T[p.k] = a.join(', '); } };

  function text(p, from) {
    ui = null; screen.classList.remove('moving');
    app.pause(); used = true; sel = { key: keyOf(p), pos: from ?? app.pos() }; const whole = app.st.text[app.st.tpl.id], start = p.i < 0 ? null : split(whole[p.k]); let big = p.s.split(/\s+/).findIndex(w => /^\*.+\*/.test(w));
    const input = el('input', { type: 'text', value: unset(p.k, p.s) ? '' : plain(p.s), maxLength: 90, enterKeyHint: 'done', autocomplete: 'off' }), note = el('p', { hidden: true }), bigs = el('div', { className: 'bigs' }); input.id = 'edit-words'; input.setAttribute('aria-label', p.label);
    const starred = () => { const w = input.value.trim().split(/\s+/).filter(Boolean); if (big >= w.length) big = -1; return w.map((x, i) => p.star && i === big ? `*${x}*` : x).join(' '); };
    const words = () => { if (!p.star) return; const w = input.value.trim().split(/\s+/).filter(Boolean); bigs.hidden = w.length < 2; bigs.replaceChildren(el('span', { textContent: 'Big word' }), ...w.map((x, i) => { const b = el('button', { type: 'button', textContent: x, onclick: () => { big = big === i ? -1 : i; words(); save(); } }); b.setAttribute('aria-pressed', i === big); return b; })); };
    const save = () => { // the list is written again from how it was, so a line emptied for a moment keeps its place
      if (p.i >= 0) { const a = [...start]; a[p.i] = starred(); whole[p.k] = a.filter(Boolean).join(', '); } else write(p, starred()); clearTimeout(lag); lag = setTimeout(async () => { const at = sel?.pos; app.retext(); row(); if (sel && input.value.trim()) { const ok = await settle(sel.key, at); if (!ok && sel) settle(sel.key, 0, true); } }, 160);
    };
    input.oninput = () => { if (p.i >= 0 && /,/.test(input.value)) { const c = input.selectionStart; input.value = input.value.replace(/,/g, ''); input.setSelectionRange(c - 1, c - 1); note.textContent = 'Each line is its own piece, so commas are left out.'; note.hidden = false; } words(); save(); };
    input.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); input.blur(); close(); } };
    words(); show(el('label', { htmlFor: 'edit-words', textContent: p.add ? 'New line' : p.label }), el('div', { className: 'line' }, input, done()), ...(p.star ? [bigs] : []), note); place(seen?.found.get(sel.key)?.box); mark(); row(); input.focus({ preventScroll: innerWidth > 700 });
    if (!p.add && !unset(p.k, p.s)) settle(sel.key, sel.pos, from === 0).then(ok => { if (ok && sel) sel.pos = app.pos(); });
  }
  // ---- a photo or clip: move, zoom, turn, change, swap ----
  let held = new Map(), dragged = false, ui = null;
  const pic = () => rec && (rec.pics.findLast(p => p.clip.id === sel.clip && p.a > .25 && inside(p.q, sel.x, sel.y)) || rec.pics.findLast(p => p.clip.id === sel.clip && p.a > .25)) || null; // the one that was tapped, where it is now
  const sides = () => { const r = view.getBoundingClientRect(), p = (sel.pic = pic() || sel.pic).q.map(([x, y]) => [x * r.width, y * r.height]), u = [p[1][0] - p[0][0], p[1][1] - p[0][1]], v = [p[3][0] - p[0][0], p[3][1] - p[0][1]], a = Math.hypot(...u) || 1, b = Math.hypot(...v) || 1; return { u: u.map(k => k / a), v: v.map(k => k / b), a, b }; }; // its frame on the screen, which may be tilted or mirrored
  const now = () => { const { a, b } = sides(); return { ...START, ...app.clips().find(c => c.id === sel.clip)?.fit, ar: a / b }; };
  function set(f) { const c = app.clips().find(x => x.id === sel.clip); if (!c) return; const [w0, h0] = sizeOf({ ...c, fit: null }), g = keep(f, w0, h0); app.adjust(c, same(g) ? null : g); sel.fresh = true; tools(g, w0, h0); }
  function move(dx, dy) { const f = now(), c = app.clips().find(x => x.id === sel.clip), { u, v, a, b } = sides(), [w, h] = sizeOf({ ...c, fit: f }), [p, q] = shown(w, h, f.z, a / b); set({ ...f, x: f.x - (dx * u[0] + dy * u[1]) / a * 2 * p, y: f.y - (dx * v[0] + dy * v[1]) / b * 2 * q }); }
  function tools(f, w0, h0) { if (!ui) return; const [w, h] = turned(w0, h0, f), lo = Math.log(Math.min(.999, least(w, h, f.ar))), hi = Math.log(5); ui.zoom.min = lo; ui.zoom.max = hi; ui.zoom.value = Math.log(f.z); ui.tilt.value = f.tilt; ui.tiltout.textContent = `${Math.round(f.tilt)}°`; ui.zoomout.textContent = `${Math.round(f.z * 100)}%`; ui.reset.disabled = same(f); }
  function photo(hit, x, y) {
    const clip = hit.clip; app.pause(); used = true; sel = { clip: clip.id, x, y, pic: hit }; const what = clip.kind === 'video' ? 'clip' : 'photo', file = el('input', { type: 'file', accept: 'video/*,image/*,.heic,.heif', id: 'edit-file' }); file.setAttribute('aria-label', `Change this ${what}`);
    file.onclick = e => { e.target.value = ''; }; file.onchange = () => { const f = file.files[0]; if (f) { const c = app.clips().find(x => x.id === clip.id) || clip; close(); app.replace(c, f); } };
    const range = (id, min, max, step, fn) => { const r = el('input', { type: 'range', id, step }); r.min = min; r.max = max; r.oninput = () => fn(+r.value); return r; }, btn = (t, fn) => el('button', { type: 'button', textContent: t, onclick: fn });
    ui = { zoom: range('edit-zoom', -1, 1.6, 'any', v => set({ ...now(), z: Math.abs(v) < .03 ? 1 : Math.exp(v) })), tilt: range('edit-tilt', -45, 45, 1, v => set({ ...now(), tilt: Math.abs(v) < 2 ? 0 : v })), zoomout: el('output'), tiltout: el('output'), reset: btn('Reset', () => set({ ...now(), ...START, ar: now().ar })) };
    const turn = btn('Rotate', () => { const f = now(); set({ ...f, turn: f.turn + (f.flip ? 3 : 1), x: 1 - f.y, y: f.x }); }), flip = btn('Flip', () => { const f = now(); set({ ...f, flip: !f.flip, x: 1 - f.x, tilt: f.tilt }); });
    const all = app.clips(), others = all.filter(c => c.id !== clip.id), row1 = el('div', { className: 'swap' }, ...others.slice(0, 40).map(c => { const b = el('button', { type: 'button', onclick: () => { close(); app.swap(clip, c); } }, app.thumb(c)); b.setAttribute('aria-label', `Swap with number ${all.findIndex(x => x.id === c.id) + 1}`); return b; }));
    show(el('p', { textContent: matchMedia('(pointer: coarse)').matches ? 'Drag it to move. Pinch to zoom or turn.' : 'Drag it to move. Scroll on it to zoom.' }), el('label', { className: 'slide', htmlFor: 'edit-zoom' }, 'Zoom', ui.zoom, ui.zoomout), el('label', { className: 'slide', htmlFor: 'edit-tilt' }, 'Tilt', ui.tilt, ui.tiltout), el('div', { className: 'turns' }, turn, flip, ui.reset), el('div', { className: 'line' }, el('label', { className: 'btn light' }, file, `Change this ${what}`), done()), ...(others.length ? [el('span', { textContent: 'Or swap it with' }), row1] : []));
    screen.classList.add('moving'); pop.style.bottom = ''; pop.style.top = 'calc(100% + 8px)'; const c = app.clips().find(x => x.id === clip.id) || clip; tools(keep(now(), ...sizeOf({ ...c, fit: null })), ...sizeOf({ ...c, fit: null })); mark(); row(); const low = pop.getBoundingClientRect().bottom - innerHeight + 10; if (low > 0) scrollBy({ top: Math.min(low, view.getBoundingClientRect().top - 8), behavior: 'smooth' });
  }
  const grip = () => { const p = [...held.values()]; return p.length < 2 ? { x: p[0].x, y: p[0].y } : { x: (p[0].x + p[1].x) / 2, y: (p[0].y + p[1].y) / 2, d: Math.hypot(p[1].x - p[0].x, p[1].y - p[0].y), r: Math.atan2(p[1].y - p[0].y, p[1].x - p[0].x) * 180 / Math.PI }; };
  let from = null, loose = 0;
  view.addEventListener('pointerdown', e => { if (!held.size) dragged = false; if (!sel?.clip || e.button) return; view.setPointerCapture(e.pointerId); held.set(e.pointerId, { x: e.clientX, y: e.clientY }); from = grip(); if (held.size === 2) loose = now().tilt; });
  view.addEventListener('pointermove', e => {
    const p = held.get(e.pointerId); if (!p || !sel?.clip) return; if (!dragged && Math.hypot(e.clientX - from.x, e.clientY - from.y) < 6 && held.size < 2) return; dragged = true; p.x = e.clientX; p.y = e.clientY; const g = grip();
    if (g.d && from.d) { const f = now(); let t = g.r - from.r; t = ((t + 540) % 360) - 180; loose += t * (f.flip ? -1 : 1); set({ ...f, z: f.z * g.d / from.d, tilt: Math.abs(loose) < 4 ? 0 : Math.round(loose) }); } move(g.x - from.x, g.y - from.y); from = g;
  });
  for (const ev of ['pointerup', 'pointercancel']) view.addEventListener(ev, e => { if (held.delete(e.pointerId) && held.size) from = grip(); });
  view.addEventListener('wheel', e => { if (!sel?.clip) return; e.preventDefault(); const f = now(); set({ ...f, z: f.z * Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0015)) }); }, { passive: false });
  function spoken() { app.pause(); used = true; sel = { voice: true }; const own = app.st.voiceId === 'own'; show(el('p', { textContent: own ? 'These words follow your recording.' : 'These words follow the voice-over, so they cannot be retyped.' }), el('div', { className: 'line' }, el('button', { className: 'btn go', textContent: own ? 'Edit what it says' : 'Change the voice', onclick: () => { close(); app.toVoice(); } }), el('button', { className: 'btn light', textContent: 'Close', onclick: close }))); pop.style.top = '12px'; pop.style.bottom = ''; mark(); }

  // Outlines round everything that can be tapped while the picture is still
  function mark() {
    if (app.playing() || !used || !seen) return layer.replaceChildren();
    layer.replaceChildren(...[...seen.found.values()].filter(f => f.show > .2).map(f => { const [a, b, c, d] = f.box, e = el('i'); Object.assign(e.style, { left: `calc(${a * 100}% - 7px)`, top: `calc(${b * 100}% - 7px)`, width: `calc(${(c - a) * 100}% + 14px)`, height: `calc(${(d - b) * 100}% + 14px)` }); if (sel?.key === f.key) e.className = 'on'; return e; }));
    if (sel?.clip && sel.pic) { const X = sel.pic.q.map(p => Math.max(0, Math.min(1, p[0]))), Y = sel.pic.q.map(p => Math.max(0, Math.min(1, p[1]))), e = el('i', { className: 'on pic' }), l = Math.min(...X), t = Math.min(...Y); Object.assign(e.style, { left: l * 100 + '%', top: t * 100 + '%', width: (Math.max(...X) - l) * 100 + '%', height: (Math.max(...Y) - t) * 100 + '%' }); layer.append(e); }
  }
  function row() {
    chips.replaceChildren(...list().map(p => { const blank = unset(p.k, p.s), b = el('button', { type: 'button', textContent: p.add ? '+ Add a line' : blank ? `+ ${p.label}` : plain(p.s), onclick: () => { if (!app.busy()) text(p, 0); } }); if (blank) b.className = 'blank'; b.title = p.label; b.setAttribute('aria-pressed', sel?.key === keyOf(p)); return b; }));
  }
  function tap(e) {
    if (dragged) { dragged = false; return; }
    if (app.busy() || !app.project()) return; const r = view.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height, was = app.playing(); if (was) { app.pause(); read(); } else if (!rec) read();
    const px = 14 / r.width, py = 14 / r.height, hits = [...seen.found.values()].filter(f => f.show > .15 && x > f.box[0] - px && x < f.box[2] + px && y > f.box[1] - py && y < f.box[3] + py).sort((a, b) => (a.box[2] - a.box[0]) * (a.box[3] - a.box[1]) - (b.box[2] - b.box[0]) * (b.box[3] - b.box[1]));
    used = true; app.still(); if (hits[0]) return text(list().find(p => keyOf(p) === hits[0].key)); if (seen.voice.some(({ box: [a, b, c, d] }) => x > a - px && x < c + px && y > b - py && y < d + py)) return spoken();
    const hit = picAt(rec, x, y); if (hit && sel?.clip !== hit.clip.id) return photo(hit, x, y); if (sel) return close(); if (was) mark(); else app.play();
  }
  view.addEventListener('click', tap); addEventListener('keydown', e => { if (e.key === 'Escape' && sel) close(); });
  const read = () => { rec = app.draw(); seen = match(rec, list()); };
  let key = '', again = 0;
  return {
    row, close, get used() { return used; }, get open() { return !!sel; },
    // Called for every frame while paused. Draws, and reads the picture again when something has changed.
    still(ms) { const pr = app.project(), k = app.pos(); if (pr !== key.pr || k !== key.k || sel?.fresh) { if (sel) sel.fresh = false; key = { pr, k }; again = ms + 700; read(); if (sel?.clip) sel.pic = pic() || sel.pic; mark(); if (sel?.key) { const f = seen.found.get(sel.key); if (f) place(f.box); } return true; } if (again && ms > again) { again = 0; read(); mark(); return true; } return false; },
    started() { if (sel) close(); used = true; rec = null; key = ''; layer.replaceChildren(); }
  };
}
