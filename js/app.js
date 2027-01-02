import { analyse, grid, makeGrid, bestStart, findDrop, lengthen, demoSong } from './audio.js';
import { Kit, Live, build, record, mix, exportVideo, withoutSong, shapes } from './render.js';
import { templates } from './templates.js';
import { demoClips } from './demo.js';
import { themes, themeOf, words as kitWords, songsFor, findMore } from './kit.js';
import { songs, voices } from './library.js';
import { Sample } from './compare.js';
import { fitStill } from './fit.js';
import { editor } from './edit.js';
import { align, tidy } from './align.js';
import { scanVideo, readStills, probe, scanPhoto, photoDate, byDate } from './scan.js';

const $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const PLAY = 'M7 4v16l13-8z', PAUSE = 'M6 4h4v16H6zM14 4h4v16h-4z';
const st = { tpl: templates[0], shape: 'tall', clips: [], song: null, buffer: null, start: 0, len: 15, full: true, songId: null, own: false, voiceId: null, voice: null, script: '', nudge: 0, text: {}, accent: {} };
for (const t of templates) { st.text[t.id] = Object.fromEntries(t.fields.map(([k, , v]) => [k, v])); st.accent[t.id] = t.accents[0]; }
try { // words and colours are remembered in this browser; files are not
  const s = JSON.parse(localStorage.getItem('beatfold') || '{}');
  for (const t of templates) { for (const [k] of t.fields) if (typeof s.text?.[t.id]?.[k] === 'string') st.text[t.id][k] = s.text[t.id][k]; if (t.accents.includes(s.accent?.[t.id])) st.accent[t.id] = s.accent[t.id]; }
  if (typeof s.script === 'string') st.script = s.script.slice(0, 900);
  st.tpl = templates.find(t => t.id === s.tpl) || st.tpl; if ([10, 15, 30].includes(s.len)) st.len = s.len; if (typeof s.full === 'boolean') st.full = s.full; if (Object.hasOwn(shapes, s.shape || '')) st.shape = s.shape;
} catch { }
const remember = () => { try { localStorage.setItem('beatfold', JSON.stringify({ tpl: st.tpl.id, shape: st.shape, len: st.len, full: st.full, text: st.text, accent: st.accent, script: st.script })); } catch { } };
const say = m => { $('msg').hidden = !m; $('msg').textContent = m || ''; };
const mmss = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

let recorder = null;
const own = { id: 'own', words: [], dur: 0, buffer: null }, voiceNow = () => st.voiceId === 'own' ? own.buffer && own : voices.find(v => v.id === st.voiceId);

// ---------- template phones ----------
const demoGrid = makeGrid(Array.from({ length: 33 }, (_, i) => i * 60 / 124));
const seen = new Set(), eye = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)));
const phones = templates.map((t, i) => {
  const cv = document.createElement('canvas'); cv.width = 324; cv.height = 576; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', `${t.name} playing`); $('wheel').append(cv);
  return { cv, kit: new Kit(cv), live: new Live(300), off: { tripfilm: .9, redthread: 13.4, lanterns: 14.5, inkbloom: 1.2, papercut: 1, headliner: 1.1, ribbon: 1.2, fulldeck: 1.3, yearroll: 5.2, flythrough: 1.6, moments: 3, knockout: 9.2, postcard: 4.4, bigdrop: 1.2 }[t.id], pr: build(t, demoClips(t.demo), demoGrid, Object.fromEntries(t.fields.map(([k, , v]) => [k, v])), t.accents[0]) };
});
const paint = (p, t) => p.kit.draw(p.pr, t % demoGrid.dur, p.live.frame);

// The styles sit around a giant record. Turning it brings one to the front and recolours the page.
const looks = { tripfilm: ['Trip film', '#43d49a', 'finds the best bits of your clips and cuts them into a film'], redthread: ['Couples', '#f0788c', 'drops two red threads past your photos until they tie into a heart'], lanterns: ['Love story', '#f3a14e', 'lights your photos up as lanterns, then gathers them into a heart'], inkbloom: ['Love letter', '#e58aa8', 'soaks your photos into paper and saves one word for the end'], papercut: ['Cut paper', '#3fa7bd', 'cuts you out and sets huge words behind you on torn paper'], headliner: ['On camera', '#ff7a4f', 'stands giant words behind whoever is in the shot'], ribbon: ['Introduce yourself', '#b9dc3c', 'winds a ribbon with your words round you'], fulldeck: ['Parties and wins', '#62b4d6', 'deals your clips as playing cards in the sky'], yearroll: ['New Year', '#ff6a2b', 'counts down to a number full of your photos'], flythrough: ['Recap', '#a98cff', 'flies you down a corridor of your photos'], moments: ['Family', '#6cc3f2', 'pulls back from one photo to show them all'], knockout: ['Gym and cars', '#ff4a3d', 'cuts hard on every beat'], postcard: ['Postcards', '#ffc12e', 'turns a trip into stamps, maps and prints'], bigdrop: ['Shop and launch', '#ff6fa8', 'shows off your product and your offer'] };
const N = templates.length; let front = templates.indexOf(st.tpl), spin = front, held = null, idle = !calm, turnedAt = performance.now();
const wrap = k => ((k + N / 2) % N + N) % N - N / 2, small = () => innerWidth < 700, wheelOf = () => small() ? [620, 24] : [1100, 15.5]; // radius, degrees between styles
function place() {
  const [R, gap] = wheelOf(); phones.forEach((p, i) => { const k = wrap(i - spin), a = k * gap * Math.PI / 180, far = Math.abs(k); p.far = far; p.cv.style.transform = `translate(${R * Math.sin(a)}px,${R * (1 - Math.cos(a))}px) rotate(${k * gap}deg) scale(${1 - .1 * Math.min(1, far)})`; p.cv.style.zIndex = 10 - Math.round(far); p.cv.style.opacity = Math.max(0, Math.min(1, (2.9 - far) * 3)); });
}
function turnTo(i) {
  front = ((i % N) + N) % N; turnedAt = performance.now(); const t = templates[front], [, colour, line] = looks[t.id]; document.documentElement.style.setProperty('--w', colour);
  const b = document.createElement('b'); b.textContent = t.name; $('about').replaceChildren(b, ` ${line}`);
  [...$('chips').children].forEach((c, n) => { c.setAttribute('aria-pressed', n === front); if (n === front) $('chips').scrollTo({ left: c.offsetLeft - ($('chips').clientWidth - c.offsetWidth) / 2, behavior: calm ? 'auto' : 'smooth' }); });
  if (calm) { spin = front; place(); }
}
$('chips').append(...templates.map((t, i) => { const b = document.createElement('button'); b.textContent = looks[t.id][0]; b.onclick = () => { idle = false; turnTo(i); }; return b; }));
$('wheel').onpointerdown = e => { idle = false; held = { x: e.clientX, spin, moved: false, hit: phones.findIndex(p => p.cv === e.target) }; };
addEventListener('pointermove', e => { if (!held) return; const d = e.clientX - held.x; if (Math.abs(d) > 6) { held.moved = true; $('wheel').classList.add('held'); } if (held.moved) { const [R, gap] = wheelOf(); spin = held.spin - d / (R * Math.sin(gap * Math.PI / 180)); place(); } });
const drop = e => { if (!held) return; const h = held, d = e.clientX - h.x; held = null; $('wheel').classList.remove('held'); if (h.moved) { const near = Math.round(spin); turnTo(near === Math.round(h.spin) && Math.abs(d) > 40 ? near - Math.sign(d) : near); } else if (e.type === 'pointerup' && h.hit >= 0) { if (h.hit === front) $('sample').click(); else turnTo(h.hit); } };
addEventListener('pointerup', drop); addEventListener('pointercancel', drop); addEventListener('resize', () => { place(); if (calm) sky(.05); });
// The front style becomes the one being made.
const choose = () => { idle = false; return templates[front] === st.tpl ? null : pick(templates[front]); };
$('sample').onclick = async () => { if (busy || reading) return; await cover('Loading the style', async () => choose(), { after: 200 }); $('studio').scrollIntoView(); if (st.song) play(0); };
$('files1').onclick = e => { idle = false; e.target.value = ''; };
$('files1').onchange = async e => { const f = [...e.target.files]; if (!f.length) return; openStep('clips'); const c = choose(); await addFiles(f); await c; $('studio').scrollIntoView(); };

// Remix or animate: each has its own sample, and goes straight from files to a playing reel.
const ways = [['remix', 'tripfilm'], ['animate', 'moments']].map(([id, tpl]) => {
  const t = templates.find(x => x.id === tpl), start = async files => { if (busy || reading) return; idle = false; turnTo(templates.indexOf(t)); if (files) { openStep('clips'); await addFiles(files); if (!st.clips.length) { $('studio').scrollIntoView(); return; } } await cover('Loading the style', () => pick(t), { after: 200 }); $('studio').scrollIntoView(); if (st.song) play(0); };
  $(id + '-sample').onclick = () => start(); $(id + '-files').onclick = e => { e.target.value = ''; }; $(id + '-files').onchange = e => { const f = [...e.target.files]; if (f.length) start(f); };
  return { cv: $(id + '-view'), s: new Sample($(id + '-view'), id, t, demoGrid) };
});
ways.forEach(w => eye.observe(w.cv)); let tick = 0;
function samples(ms) { const w = ways[tick++ % 2]; if (seen.has(w.cv)) w.s.draw(ms / 1000); } // in turn, to save power

// The record itself: grooves, and rings of sound around its edge that kick on the beat.
function sky(t) {
  const cv = $('sky'), w = cv.clientWidth, h = cv.clientHeight; if (!w) return; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const c = cv.getContext('2d'), b = t * 124 / 60, hit = Math.exp(-(b % 1) * 4), wh = $('wheel'), H = wh.clientHeight, [R] = wheelOf(), cx = w / 2, cy = wh.offsetTop + H / 2 + R, r0 = R - H * .26, turn = -spin * wheelOf()[1] * Math.PI / 180 + t * .02; c.clearRect(0, 0, w, h);
  [['#ffffff30', .62], ['#ffffff3d', .4], ['#fff3e4', .2]].forEach(([f, k], i) => { c.fillStyle = f; c.beginPath(); const n = 150, r = r0 + H * k; for (let a = 0; a < n; a++) { const v = Math.abs(Math.sin(a * 1.7 + i * 2 + Math.floor(b) * 2.3) * Math.sin(a * .61 + i)), q = r + H * .13 * v * (.3 + .7 * hit), th = a / n * Math.PI * 2 + turn * (i % 2 ? .6 : 1), g = Math.PI / n * .72; c.arc(cx, cy, q, th - g, th + g); c.arc(cx, cy, r, th + g, th + g * 1.77); } c.fill(); });
  c.fillStyle = '#4a1233'; c.beginPath(); c.arc(cx, cy, r0 + H * .1, 0, 7); c.fill(); c.lineWidth = 1.5; c.strokeStyle = '#ffffff17'; for (let r = r0 + H * .06, i = 0; r > cy - h && r > 40; r -= 13, i++) { if (i % 7 === 6) continue; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.stroke(); }
}
let frame = 0;
function hero(ms) {
  if (!seen.has($('sky'))) return; if (idle && ms - turnedAt > 5000) turnTo(front + 1);
  if (!held) { const d = wrap(front - spin); if (Math.abs(d) > .001) { spin += d * .14; place(); } else if (d) { spin = front; place(); } }
  sky(ms / 1000); frame++; phones.forEach((p, i) => { if (seen.has(p.cv) && p.far < 2.9 && (p.far < .5 || (frame + i) % 4 === 0)) paint(p, ms / 1000 + p.off); }); // the side ones run slower to save power
}
// ---------- player ----------
let edit = null;
const kit = new Kit($('view')), live = new Live(540); let ac, bus, nodes = [], t0 = 0, pos = 0, playing = false, pr = null, busy = false;
const now = () => playing ? Math.max(0, ac.currentTime - t0) : pos;
function halt() { for (const n of nodes) try { n.stop(); } catch { } nodes = []; }
function icon() { for (const b of [$('play')]) { b.querySelector('path').setAttribute('d', playing ? PAUSE : PLAY); b.setAttribute('aria-label', playing ? 'Pause' : 'Play'); } $('big').hidden = playing || !!edit?.used; }
function pause() { if (!playing) return; pos = Math.min(now(), pr.grid.dur); playing = false; halt(); icon(); }
function play(from = pos) {
  if (recorder) return; // the song would end up in the recording
  if (!pr || !st.buffer || busy) return; if (!ac) { ac = new AudioContext(); bus = ac.createDynamicsCompressor(); bus.threshold.value = -3; bus.ratio.value = 12; bus.connect(ac.destination); } ac.resume(); halt(); if (from >= pr.grid.dur - .05) from = 0;
  const when = ac.currentTime + .06; nodes = mix(ac, bus, { song: st.buffer, voice: st.voice, project: pr }, when, from); t0 = when - from; pos = from; playing = true; edit?.started(); icon();
}
const toggle = () => playing ? pause() : play(); $('play').onclick = $('big').onclick = toggle;
$('seek').oninput = e => { if (!pr) return; const was = playing; pause(); edit.close(); pos = e.target.value / 1000 * pr.grid.dur; if (was) play(pos); };
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

let last = 0;
function loop(ms) {
  requestAnimationFrame(loop); if (busy || $('wait').open || ms - last < 24) return; last = ms;
  if (!calm) { samples(ms); hero(ms); }
  if (!pr) return; if (playing && now() >= pr.grid.dur) play(0);
  const t = Math.min(now(), pr.grid.dur - .001); live.sync(pr, t, playing);
  if (seen.has($('view')) && (playing || !edit.still(ms))) kit.draw(pr, t, live.frame);
  if (playing) $('seek').value = t / pr.grid.dur * 1000; $('clock').textContent = `${mmss(t)} / ${mmss(pr.grid.dur)}`;
}
eye.observe($('view')); eye.observe($('sky'));

// ---------- waiting screen ----------
let waits = 0, shownAt = 0, onCancel = null;
const pause4 = ms => new Promise(r => setTimeout(r, ms));
function step(text, part) { $('worktext').textContent = text || ''; $('prog').hidden = part === undefined; $('fillbar').style.width = (part || 0) * 100 + '%'; }
// Covers the page while fn runs. Quick loads (after > 0) finish before it appears, so it does not flicker.
async function cover(title, fn, { after = 0, cancel = null } = {}) {
  const show = () => { $('waittitle').textContent = title; onCancel = cancel; $('cancel').hidden = !cancel; if (!$('wait').open) { $('wait').showModal(); shownAt = performance.now(); } };
  const late = after ? setTimeout(() => { step(''); show(); }, after) : (step(''), show(), 0); waits++;
  try { if (!after) await pause4(40); return await fn(); } // let the screen paint before heavy work
  finally {
    clearTimeout(late); waits--;
    if (!waits && $('wait').open) { await pause4(Math.max(0, 450 - (performance.now() - shownAt))); if (!waits) { onCancel = null; $('wait').close(); } }
  }
}
$('wait').addEventListener('cancel', e => { e.preventDefault(); onCancel?.(); });
$('cancel').onclick = () => onCancel?.();

// ---------- project ----------
const beat = () => { const p = 60 / st.song.bpm; return p < .36 ? 2 * p : p; }, asked = () => st.tpl.film && st.full ? st.tpl.natural(clipsNow(), beat()) * beat() : st.len; // Trip Film is as long as its clips need
const want = () => st.voice ? Math.max(asked(), st.voice.duration + 10 * 60 / st.song.bpm) : asked(); // room for the voice between the opening and the end card
const clipsNow = () => st.clips.length ? st.clips : demoClips(st.tpl.demo);
function rebuild(rewind, words) { // words: only the text has changed
  if (!st.song) return; const was = playing, at = now(), old = pr; pause(); if (!words) live.drop();
  st.buffer = st.base.buffer; st.song = st.base.song; if (st.auto) st.start = onDrop() ?? st.start;
  if (st.tpl.film) { const need = (st.auto ? st.start : Math.min(st.start, st.song.dur)) + want() + 1; if (need > st.song.dur) { const k = Math.ceil(need / 10) * 10; if (st.base.long?.k !== k) st.base.long = { k, ...lengthen(st.base.buffer, st.base.song, k) }; st.buffer = st.base.long.buffer; st.song = st.base.long.song; } }
  pr = build(st.tpl, clipsNow(), grid(st.song, st.start, want()), st.text[st.tpl.id], st.accent[st.tpl.id], st.voice && voiceNow(), shapes[st.shape], st.auto ? cue() : 0); if (words) live.adopt(old, pr); else edit.close(); edit.row(); st.start = pr.grid.t0; hint(); info();
  pos = rewind ? 0 : Math.min(at, pr.grid.dur); $('seek').value = pos / pr.grid.dur * 1000; if (was) play(pos); wave(); remember();
}
// ---------- shape ----------
const shapeNames = { tall: ['9:16', 'Reels'], wide: ['16:9', 'YouTube'], square: ['1:1', 'Square'], feed: ['4:5', 'Feed'] };
function shape(id) {
  st.shape = id; const [w, h] = shapes[id], cv = $('view'); cv.width = w / 2; cv.height = h / 2; $('studio').style.setProperty('--ar', w / h); $('studio').classList.toggle('wide', w > h);
  [...$('shapes').children].forEach((b, i) => b.setAttribute('aria-pressed', Object.keys(shapes)[i] === id)); rebuild();
}
$('shapes').append(...Object.entries(shapes).map(([id, [w, h]]) => { const b = document.createElement('button'), i = document.createElement('i'), s = document.createElement('span'), k = 22 / Math.max(w, h); i.style.width = w * k + 'px'; i.style.height = h * k + 'px'; s.textContent = shapeNames[id].join(' '); b.append(i, s); b.id = 'shape-' + id; b.onclick = () => { if (!busy) shape(id); }; return b; }));
async function pick(t) {
  if (busy) return; st.tpl = t; idle = false; inOrder(); turnTo(templates.indexOf(t)); tabs(); fields(); clipList(); picks(); const s = songs.find(x => x.id === t.song);
  if (st.voiceId && st.voiceId !== 'own') { const v = voices.filter(x => x.for === t.id); if (v.length && !v.some(x => x.id === st.voiceId)) await useVoice(v[0].id, false); }
  if (!st.own && s.id !== st.songId) await useBuiltIn(s.id); else rebuild(true); if (!playing) pos = Math.min(2.4, pr?.grid.dur || 0);
}
function tabs() { $('tabs').replaceChildren(...templates.map(t => { const b = document.createElement('button'), n = document.createElement('b'), u = document.createElement('span'); n.textContent = t.name; u.textContent = t.use; b.append(n, u); b.setAttribute('aria-pressed', t === st.tpl); b.onclick = () => cover('Loading the template', () => pick(t), { after: 200 }); return b; })); }
// ---------- steps ----------
let open = 'clips';
const stepList = [['style', 'Style', () => st.tpl.name], ['clips', 'Clips', () => st.clips.length ? `${st.clips.length} added` : 'Samples'], ['song', 'Song', () => $('songname').textContent], ['voice', 'Voice', () => st.voiceId === 'own' ? 'Your own' : voices.find(v => v.id === st.voiceId)?.name || 'None'], ['colour', 'Colour', () => 'Of this style']];
function openStep(id) { open = id; for (const [k] of stepList) $('p-' + k).hidden = k !== id; steps(); }
function steps() {
  if (!$('steps').children.length) $('steps').append(...stepList.map(([k, name]) => { const b = document.createElement('button'), n = document.createElement('b'), v = document.createElement('span'); b.id = 'step-' + k; n.textContent = name; b.append(n, v); b.onclick = () => openStep(k); return b; }));
  stepList.forEach(([k, , now], i) => { const b = $('steps').children[i]; b.setAttribute('aria-pressed', k === open); b.lastChild.textContent = now(); });
  const n = stepList[stepList.findIndex(([k]) => k === open) + 1]; $('next').hidden = !n; $('next').textContent = n ? `Next: ${n[1]}` : ''; $('next').onclick = () => { openStep(n[0]); if ($('steps').getBoundingClientRect().top < 0) $('steps').scrollIntoView(); };
}
function fields() {
  const id = st.tpl.id;
  // a voice-over's captions replace some of the typed words, so those boxes go away while it is on
  const v = voiceNow(), given = v && v !== own; $('spoken').hidden = !given; $('spoken').textContent = given ? `Captions follow the voice and cannot be edited: “${v.words.map(x => x.w).join(' ')}”` : '';
  $('colours').replaceChildren(...st.tpl.accents.map(c => { const b = document.createElement('button'); b.style.background = c; b.setAttribute('aria-label', `Colour ${c}`); b.setAttribute('aria-pressed', st.accent[id] === c); b.onclick = () => { st.accent[id] = c; fields(); rebuild(); }; return b; }));
}

// ---------- clips ----------
function hint() {
  const n = st.clips.length, room = pr?.shown ?? n, film = !!st.tpl.film, left = st.clips.filter(c => c.kind === 'demo').length; $('clipsall').hidden = n < 2; steps();
  $('cliphint').textContent = !n || left === n ? 'These are samples. Add your own here, or tap one in the player to change just that one.' : left ? `${left} of ${n} are still samples. Tap them in the player to change them, or add your own here and the samples go away.`  : film ? `${n} added${st.sorted ? ', in the order they were filmed' : ''}. ${room < n ? st.full ? `${n - room} left out, with almost nothing to see. ` : `The best ${room} are used at this length. Choose Full under Song to use them all. ` : ''}The main part of each is picked for you${pr ? `, and the film is ${mmss(Math.round(pr.grid.dur))} long` : ''}. Press ★ on the one for the slow-motion moment${st.clips.some(c => c.kind === 'video') ? ', or ↻ to use another part of a clip' : ''}.` : room < n ? `${n} added. ${st.tpl.name} has room for about the first ${room} at this length. Pick a longer length, or a template that fits them all: ${templates.filter(t => t.many).map(t => t.name).join(', ')}.` : `${n} added. ${st.tpl.tip || 'They play in this order.'}`;
}
$('clearclips').onclick = () => { if (busy || reading) return; for (const c of st.clips) if (c.url) URL.revokeObjectURL(c.url); st.clips = []; st.moved = st.sorted = false; clipSay(); clipList(); rebuild(); };
const thumb = c => {
  const cv = document.createElement('canvas'); cv.width = 180; cv.height = 240; const x = cv.getContext('2d'); if (c.kind === 'demo') { if (c.fit) { const b = document.createElement('canvas'); b.width = c.w; b.height = c.h; c.draw(b.getContext('2d'), 1.5); const s = fitStill(b, c.fit), k = Math.max(180 / s.width, 240 / s.height); x.drawImage(s, 90 - s.width * k / 2, 120 - s.height * k / 2, s.width * k, s.height * k); return cv; } x.scale(.5, .5); x.translate(0, -80); c.draw(x, 1.5); return cv; }
  const raw = c.view || c.poster, s = raw && fitStill(raw, c.fit); if (s) { const k = Math.max(180 / s.width, 240 / s.height); x.drawImage(s, 90 - s.width * k / 2, 120 - s.height * k / 2, s.width * k, s.height * k); } return cv;
};
function clipList() {
  const own = st.clips.length > 0; hint(); 
  $('clips').replaceChildren(...clipsNow().map((c, i, all) => {
    const li = document.createElement('li'), cv = thumb(c), n = document.createElement('span'); n.textContent = c.kind === 'demo' ? 'Sample' : c.kind === 'image' ? 'Photo' : `${c.dur.toFixed(1)} s`;
    li.append(cv, n);
    if (own) { const d = document.createElement('div'); for (const [t, label, off, fn] of [['«', 'Move to first', i === 0, () => { moved(); all.unshift(all.splice(i, 1)[0]); }], ['‹', 'Move earlier', i === 0, () => { moved(); all.splice(i - 1, 0, all.splice(i, 1)[0]); }], ['›', 'Move later', i === all.length - 1, () => { moved(); all.splice(i + 1, 0, all.splice(i, 1)[0]); }], ['×', 'Remove', false, () => { all.splice(i, 1); if (c.url) URL.revokeObjectURL(c.url); }]]) { const b = document.createElement('button'); b.textContent = t; b.disabled = off; b.setAttribute('aria-label', `${label}: clip ${i + 1}`); b.onclick = () => { if (busy) return; fn(); clipList(); rebuild(); }; d.append(b); } li.append(d);
      if (st.tpl.film) { const u = document.createElement('div'); u.className = 'pickers'; const add = (t, label, on, fn) => { const b = document.createElement('button'); b.textContent = t; b.setAttribute('aria-label', `${label}: clip ${i + 1}`); b.title = label; if (on !== null) b.setAttribute('aria-pressed', on); b.onclick = () => { if (busy) return; fn(); clipList(); rebuild(); }; u.append(b); }; if (c.scan?.curve) add('↻', 'Use another part', null, () => { c.skip = ((c.skip || 0) + 1) % 4; }); add('★', 'Slow-motion moment', !!c.star, () => { const on = !c.star; for (const x of all) x.star = false; c.star = on; }); li.append(u); } }
    return li;
  }));
}
const moved = () => { st.moved = true; st.sorted = false; };
// Trip Film tells the trip in order, unless someone has arranged the clips by hand.
function inOrder() { if (!st.tpl.film || st.moved) return; const r = byDate(st.clips); st.sorted = !!r; if (r) st.clips = r; }
let uid = 0;
// Some phones and computers hand over photos with no type, or the wrong one, so look at the bytes and the name too.
const head = async file => new Uint8Array(await file.slice(0, 32).arrayBuffer());
const isHeic = h => { const s = String.fromCharCode(...h); return s.slice(4, 8) === 'ftyp' && /hei[cxms]|hev[cxm]|mif1|msf1/.test(s.slice(8)); };
async function kindOf(file) {
  const h = await head(file), s = String.fromCharCode(...h);
  if (isHeic(h) || s.slice(4, 12) === 'ftypavif' || (h[0] === 0xff && h[1] === 0xd8) || s.slice(1, 4) === 'PNG' || s.startsWith('GIF8') || (s.startsWith('RIFF') && s.slice(8, 12) === 'WEBP')) return 'image';
  return file.type.startsWith('image/') || /\.(jpe?g|png|webp|gif|bmp|avif|hei[cf])$/i.test(file.name) ? 'image' : 'video';
}
const canvasOf = (src, w, h, max) => { const k = Math.min(1, max / Math.max(w, h)), c = document.createElement('canvas'), x = c.getContext('2d'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, c.width, c.height); return c; };
// Keeps a screen-size copy to work with and a compressed large one for the export: 60 full photos would not fit in a phone's memory.
async function readPhoto(file, max) {
  let src;
  try { src = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch {
    // an <img> opens some photos createImageBitmap refuses, such as HEIC in Safari
    const url = URL.createObjectURL(file), i = new Image(); i.src = url;
    try { await i.decode(); src = i; } catch { if (!isHeic(await head(file))) throw new Error('unreadable'); } finally { setTimeout(() => URL.revokeObjectURL(url), 5000); }
    // iPhone photos in browsers that cannot open them: a decoder loaded only when needed
    if (!src) src = await (await import('../vendor/heic-to.js')).heicTo({ blob: file, type: 'bitmap' });
  }
  const w = src.naturalWidth || src.width, h = src.naturalHeight || src.height, big = w && h && canvasOf(src, w, h, 2160); src.close?.();
  if (!big) throw new Error('empty'); const view = canvasOf(big, big.width, big.height, max); let full = null;
  if (big.width > view.width) full = await new Promise(r => big.toBlob(r, file.type === 'image/png' ? 'image/png' : 'image/jpeg', .92)); big.width = big.height = 0; return { view, full };
}
async function readClip(file, total) {
  const id = 'c' + uid++;
  if (await kindOf(file) === 'image') { const { view, full } = await readPhoto(file, total > 60 ? 720 : total > 25 ? 900 : 1100); return { id, kind: 'image', name: file.name, dur: Infinity, view, full, w: view.width, h: view.height, scan: scanPhoto(view), taken: await photoDate(file) }; }
  return videoTurn(async () => { // the player, then the decoder, then the player again after a rest
    const url = URL.createObjectURL(file); let got, why;
    for (const [rest, read] of [[0, viaPlayer], [250, readStills], [900, viaPlayer]]) { if (rest) await pause4(rest); try { got = await read(file, total > 25, url); break; } catch (e) { why ||= e; } }
    if (!got) { URL.revokeObjectURL(url); throw Object.assign(why, { probe: await probe(file) }); }
    if (phone) await pause4(80); const { taken, scan } = await scanVideo(file, total > 25 ? 1500 : 4000);
    return { id, kind: 'video', name: file.name, file, url, ...got, taken, scan };
  });
}
// Phones can only decode a few videos at a time and refuse the rest, so there they are read one by one.
const phone = matchMedia('(pointer: coarse)').matches, lanes = Array.from({ length: phone ? 1 : 3 }, () => Promise.resolve()); let lane = 0;
function videoTurn(fn) { const i = lane++ % lanes.length, r = lanes[i].then(fn); lanes[i] = r.catch(() => { }); return r; }
async function viaPlayer(file, many, url) {
  const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto';
  try {
    const wait = (ev, go) => new Promise((r, j) => { const k = setTimeout(() => j(new Error('timeout')), 12000); v.addEventListener(ev, () => { clearTimeout(k); r(); }, { once: true }); v.onerror = () => { clearTimeout(k); j(new Error('unreadable')); }; go?.(); });
    await wait('loadedmetadata', () => { v.src = url; }); if (!v.videoWidth) throw new Error('no picture');
    if (!isFinite(v.duration)) await wait('durationchange', () => { v.currentTime = 1e7; }); // recordings with no stored length
    const dur = v.duration, w = v.videoWidth, h = v.videoHeight, grab = async (t, max) => { await wait('seeked', () => { v.currentTime = t; }); const k = Math.min(1, max / w), c = document.createElement('canvas'); c.width = w * k; c.height = h * k; c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); return c; };
    const poster = await grab(Math.min(1, dur * .3), 540), frames = []; if (dur > 1.5) for (const at of many ? [.08, .7] : [.08, .5, .7, .92]) frames.push(await grab(dur * at, many ? 360 : 480)); return { dur, poster, frames, w, h };
  } finally { v.onerror = null; v.removeAttribute('src'); v.load(); }
}
// Says what went wrong in words that help: a format this browser lacks is not the same as a file it could not get at.
function explain(bad) {
  const names = k => bad.filter(b => b.kind === k).map(b => b.name).join(', '), r = [];
  if (names('photo')) r.push(`Could not open ${names('photo')}. Save photos as JPEG or PNG and add them again.`);
  if (names('gone')) r.push(`Could not get ${names('gone')} from your device. If it is stored online, download it first, then add it again.`);
  if (names('format')) r.push(`This browser cannot play ${names('format')} (${[...new Set(bad.filter(b => b.kind === 'format').map(b => b.codec))].join(', ')}). Try Chrome or Safari, or save it as H.264 MP4.`);
  if (names('busy')) r.push(`Could not open ${names('busy')} this time. Close other apps that use video, then add it again.`); return r.join(' ');
}
const clipSay = m => { $('clipmsg').hidden = !m; $('clipmsg').textContent = m || ''; };
let reading = false;
async function addFiles(list) {
  const all = [...list], bad = []; if (!all.length) return;
  if (busy || reading) return clipSay(busy ? 'Your video is being made. Add clips when it is finished.' : 'Still reading the last files. Try again in a moment.');
  clipSay(); reading = true; pause(); live.drop(); // the preview gives its decoders back
  let halt; const halted = new Promise(r => { halt = () => r('halt'); });
  try {
    await cover(all.length > 1 ? 'Adding your clips' : 'Adding your clip', async () => {
      const got = [], total = st.clips.length + all.length; let next = 0, done = 0, stop = false; const show = () => step(all.length > 1 ? `${done} of ${all.length} ready, finding the best parts` : 'Finding the best part', done / all.length); show(); halted.then(() => { stop = true; });
      const work = async () => { while (next < all.length && !stop) { const i = next++, f = all[i]; try { const c = await readClip(f, total); if (stop) { if (c.url) URL.revokeObjectURL(c.url); return; } got[i] = c; } catch (e) { console.warn('clip not read', e); bad.push({ name: f.name || `file ${i + 1}`, ...(e.probe || { kind: 'photo' }) }); } if (!stop) { done++; show(); } } };
      await Promise.race([Promise.all([work(), work(), work()]), halted]); stop = true; if (got.some(Boolean)) st.clips = st.clips.filter(c => c.kind !== 'demo'); st.clips.push(...got.filter(Boolean)); inOrder(); // three at a time, kept in the order they were chosen
    }, { cancel: halt });
  } finally { reading = false; }
  clipList(); rebuild();
  if (bad.length) clipSay(explain(bad));
}
// Changes made in the player. Samples that have not been changed stay until they are, so the reel keeps its shape.
const ownList = () => { if (!st.clips.length) st.clips = clipsNow(); return st.clips; }, placeOf = c => ownList().findIndex(x => x.id === c.id);
async function replaceClip(old, file) {
  if (busy || reading) return; clipSay(); reading = true; pause(); live.drop(); const at = pos; let c;
  try { await cover('Changing it', async () => { c = await readClip(file, Math.max(1, st.clips.length)); }); } catch (e) { console.warn('clip not read', e); openStep('clips'); clipSay(explain([{ name: file.name || 'that file', ...(e.probe || { kind: 'photo' }) }])); } finally { reading = false; }
  if (c) { const i = placeOf(old); if (i < 0) return; const was = st.clips[i]; c.star = was.star; st.clips[i] = c; if (was.url) URL.revokeObjectURL(was.url); moved(); } clipList(); rebuild(); if (pr) { pos = Math.min(at, pr.grid.dur); $('seek').value = pos / pr.grid.dur * 1000; }
}
function swapClips(a, b) { if (busy || reading) return; const i = placeOf(a), j = placeOf(b); if (i < 0 || j < 0) return; [st.clips[i], st.clips[j]] = [st.clips[j], st.clips[i]]; moved(); clipList(); rebuild(); }
// Moving, zooming and turning. Shown at once; stills and layouts that depend on it follow when the finger rests.
let fitLag; function adjust(clip, fit) {
  const i = placeOf(clip); if (i < 0) return; const fresh = pr.clips.find(x => x.id === clip.id), me = st.clips[i]; for (const c of new Set([me, fresh, clip])) if (c) { c.fit = fit; c.box = null; } for (const s of pr.shots) if (s.clip.id === clip.id) s.box = null;
  clearTimeout(fitLag); fitLag = setTimeout(() => { clipList(); rebuild(false, true); }, 180);
}
edit = editor({ screen: $('view').parentElement, view: $('view'), chips: $('wordrow'), app: {
  st, project: () => pr, pos: () => Math.min(now(), pr.grid.dur - .001), playing: () => playing, pause, play, busy: () => busy || reading || !!recorder, voice: () => !!(st.voice && voiceNow()), still: icon,
  seek(t) { pos = t; $('seek').value = t / pr.grid.dur * 1000; }, draw: () => record(kit, () => kit.draw(pr, Math.min(now(), pr.grid.dur - .001), live.frame)),
  frame: (s, t) => s.clip.kind !== 'video' ? live.still(s, t) : s.clip.poster && { src: s.clip.poster, w: s.clip.poster.width, h: s.clip.poster.height },
  retext: () => rebuild(false, true), adjust, clips: clipsNow, swap: swapClips, replace: replaceClip, thumb, toVoice() { openStep('voice'); (st.voiceId === 'own' ? $('script') : $('p-voice')).scrollIntoView({ block: 'center' }); if (st.voiceId === 'own') $('script').focus(); }
} });
$('files').onclick = e => { e.target.value = ''; }; // lets the same file be picked twice
$('files').onchange = e => addFiles(e.target.files);
for (const zone of ['studio', 'templates']) for (const ev of ['dragover', 'dragleave', 'drop']) $(zone).addEventListener(ev, async e => { e.preventDefault(); $('drop').classList.toggle('over', ev === 'dragover'); if (ev === 'drop') { const f = [...e.dataTransfer.files], m = f.find(x => x.type.startsWith('audio/')), c = f.filter(x => x !== m); if (m) loadSong(m); if (c.length) { openStep('clips'); const p = zone === 'templates' && choose(); await addFiles(c); if (zone === 'templates') { await p; $('studio').scrollIntoView(); } } } });

// ---------- song ----------
const cache = new Map();
const fetchAudio = url => { if (!cache.has(url)) cache.set(url, (async () => { const r = await fetch(url); if (!r.ok) throw new Error(url); return new OfflineAudioContext(2, 1, 44100).decodeAudioData(await r.arrayBuffer()); })().catch(e => { cache.delete(url); throw e; })); return cache.get(url); };
let turn = 0;
async function useBuiltIn(id) {
  songSay(); const mine = ++turn, s = songs.find(x => x.id === id), was = playing; st.songId = id; st.own = false; picks(); $('songinfo').textContent = 'Finding the beat…'; let b, name = s.name;
  try { b = s.url ? await fetchAudio(s.url) : await demoSong(); } catch { if (mine !== turn) return; b = await demoSong(); name = songs.at(-1).name; st.songId = songs.at(-1).id; picks(); songSay(`${s.name} could not be loaded, so ${name} is playing instead.`); }
  if (mine !== turn) return; await useSong(b, name); if (was) play(0);
}
async function useVoice(id, start = true) {
  if (busy || recorder) return; voiceSay(); if (id === 'own') return useOwn(start); st.voiceId = id; picks(); let v = null; if (id) try { v = await fetchAudio(voices.find(x => x.id === id).url); } catch { if (st.voiceId === id) { st.voiceId = null; voiceSay('That voice-over could not be loaded. Check your connection and try again.'); } }
  if (st.voiceId !== id && id) { picks(); return; } st.voice = v; picks(); if (start && st.song) { rebuild(true); info(); if (v) play(Math.max(0, pr.voice.at - .4)); }
}
function picks() {
  $('fulllen').hidden = !st.tpl.film; for (const r of document.querySelectorAll('[name=len]')) r.checked = +r.value === (st.tpl.film && st.full ? 0 : st.len);
  fields(); steps(); $('mine').hidden = st.voiceId !== 'own'; $('nudgebox').hidden = !own.buffer;
  const card = (on, name, sub, fn) => { const b = document.createElement('button'), t = document.createElement('b'), s = document.createElement('span'); t.textContent = name; s.textContent = sub; b.append(t, s); b.setAttribute('aria-pressed', on); b.onclick = fn; return b; }, first = (a, b) => (b.for === st.tpl.id) - (a.for === st.tpl.id);
  $('songs').replaceChildren(...songs.map(s => card(!st.own && s.id === st.songId, s.name, s.mood, async () => { if (busy) return; await cover('Loading the song', () => useBuiltIn(s.id), { after: 200 }); if (!playing) play(0); })));
  $('voices').replaceChildren(card(!st.voiceId, 'No voice', 'Song only', () => useVoice(null)), card(st.voiceId === 'own', 'Your own voice', own.buffer ? `${own.buffer.duration.toFixed(1)} s, your captions` : 'Record it, edit the captions', () => useVoice('own')), ...[...voices].sort(first).map(v => card(v.id === st.voiceId, v.name, v.by, () => cover('Loading the voice-over', () => useVoice(v.id), { after: 200 }))));
}
// Until someone drags the song, its drop stays on the template's big moment.
const onDrop = () => { const s = !st.own && songs.find(x => x.id === st.songId); if (st.tpl.film) { const d = dropOf(); if (d === null) return 0; const p = beat(), n = Math.max(12, Math.round(want() / p / 4) * 4); return Math.max(0, d - st.tpl.cast(clipsNow(), n, p, cue()).land * p); } if (!st.tpl.land || !s?.drop) return null; const g = grid(st.song, 0, want()); return Math.max(0, s.drop - g.beats[st.tpl.land(g.n)]); };
// Where the song lifts, and how many beats of it can play before that.
const dropOf = () => { const b = st.base; if (b.drop === undefined) b.drop = (!st.own && songs.find(x => x.id === st.songId)?.drop) || findDrop(b.song, 6, 6); return b.drop; };
const cue = () => { if (!st.tpl.film) return 0; const d = dropOf(); return d === null ? 0 : 4 * Math.floor((d - st.base.song.beats[st.base.song.bar]) / beat() / 4 + .02); };
const best = () => { st.auto = true; return onDrop() ?? bestStart(st.song, want()); };
async function useSong(buffer, name) { const s = await analyse(buffer); pause(); st.buffer = buffer; st.song = s; st.base = { buffer, song: s }; $('songname').textContent = name; st.start = best(); rebuild(true); info(); }
function info() { const s = st.song; $('songinfo').textContent = `${Math.round(s.bpm)} beats a minute, using ${mmss(st.start)} to ${mmss(st.start + pr.grid.dur)}`; }
// ---------- your own voice ----------
// The captions for the recording, retimed whenever the words or the timing slider change.
function retime() { if (!own.buffer) return; own.words = align(own.buffer, st.script).map(w => ({ w: w.w, a: Math.max(0, w.a + st.nudge), b: Math.max(.05, w.b + st.nudge) })); own.dur = own.buffer.duration; }
function useOwn(start) { st.voiceId = 'own'; st.voice = own.buffer; retime(); picks(); if (start && !own.buffer) $('mine').scrollIntoView({ block: 'center' }); if (start && st.song) { rebuild(true); info(); if (st.voice) { play(Math.max(0, pr.voice.at - .4)); if (pr.grid.dur < own.dur + .5) voiceSay('The song is shorter than your voice, so the end is cut off. Choose a longer song.'); } } }
async function readVoice(blob) {
  let b; try { b = await new OfflineAudioContext(1, 1, 48000).decodeAudioData(await blob.arrayBuffer()); } catch { return voiceSay('That could not be opened as a voice recording. Try an MP3, M4A or WAV file.'); }
  const v = tidy(new OfflineAudioContext(1, 1, 48000), b); if (!v) return voiceSay('No voice was heard. Check that the right microphone is on and try again.');
  if (v.duration < .5) return voiceSay('That was too short. Record at least a second.'); if (v.duration > 30) return voiceSay(`That voice is ${Math.round(v.duration)} seconds long. Keep it under 30 seconds.`);
  own.buffer = v; st.nudge = 0; $('nudge').value = 0; $('nudgeout').textContent = 'On time'; useOwn(true); if (!st.script.trim()) { voiceSay('Got your voice. Now type what it says and the captions appear.'); $('script').focus(); }
}
const addVoice = blob => cover('Adding your voice', () => { step('Matching the words to your voice'); return readVoice(blob); });
$('voicefile').onclick = e => { e.target.value = ''; }; $('voicefile').onchange = e => { const f = e.target.files[0]; if (f && !busy && !recorder) { voiceSay(); addVoice(f); } };
$('rec').onclick = async () => {
  if (recorder) return recorder.stop?.(); if (busy) return; voiceSay(); pause();
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return voiceSay('Recording is not available here. Record on your phone or computer and use the file instead.');
  recorder = {}; let stream; $('recinfo').textContent = 'Waiting for the microphone…';
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
  catch (e) { recorder = null; $('recinfo').textContent = ''; return voiceSay(e.name === 'NotFoundError' ? 'No microphone was found. You can use a voice file instead.' : e.name === 'NotAllowedError' ? 'The microphone is off for this page. Allow it and press Record again, or use a voice file instead.' : 'The microphone could not start. Another app may be using it. You can use a voice file instead.'); }
  const parts = [], end = () => { clearInterval(tick); stream.getTracks().forEach(t => t.stop()); recorder = null; $('rec').textContent = own.buffer ? 'Record again' : 'Record'; $('rec').classList.remove('live'); $('recinfo').textContent = ''; };
  let tick; try { recorder = new MediaRecorder(stream); } catch { end(); return voiceSay('Recording is not available in this browser. You can use a voice file instead.'); }
  recorder.ondataavailable = e => { if (e.data.size) parts.push(e.data); };
  recorder.onerror = () => { end(); voiceSay('The recording stopped by mistake. Try again.'); };
  recorder.onstop = async () => { const type = recorder.mimeType; end(); await addVoice(new Blob(parts, { type })); $('rec').textContent = own.buffer ? 'Record again' : 'Record'; };
  recorder.start(); const t = performance.now(), show = () => { const s = (performance.now() - t) / 1000; $('recinfo').textContent = `Recording ${mmss(s)} of 0:30`; if (s >= 30) recorder?.stop?.(); };
  $('rec').textContent = 'Stop'; $('rec').classList.add('live'); show(); tick = setInterval(show, 200);
};
let slow; const again = () => { clearTimeout(slow); slow = setTimeout(() => { if (st.voiceId === 'own' && own.buffer && !busy) { retime(); rebuild(); } else remember(); }, 250); };
$('script').value = st.script; $('script').oninput = e => { st.script = e.target.value; voiceSay(); again(); };
$('nudge').oninput = e => { st.nudge = +e.target.value; $('nudgeout').textContent = Math.abs(st.nudge) < .01 ? 'On time' : `${Math.abs(st.nudge).toFixed(2)} s ${st.nudge < 0 ? 'earlier' : 'later'}`; again(); };

const voiceSay = m => { $('voicemsg').hidden = !m; $('voicemsg').textContent = m || ''; };
const songSay = m => { $('songmsg').hidden = !m; $('songmsg').textContent = m || ''; };
const loadSong = file => busy ? null : cover('Adding your song', () => readSong(file));
async function readSong(file) {
  step('Finding the beat'); songSay(); const old = $('songinfo').textContent; $('songinfo').textContent = 'Finding the beat…';
  try { const c = new OfflineAudioContext(2, 1, 44100), b = await c.decodeAudioData(await file.arrayBuffer()); if (b.duration < 6) { songSay('That song is under 6 seconds. Choose a longer one.'); $('songinfo').textContent = old; return; } turn++; await useSong(b, file.name); st.own = true; picks(); }
  catch { $('songinfo').textContent = old; songSay(`${file.name} could not be opened as music. Try an MP3, M4A or WAV file.`); }
}
$('music').onclick = e => { e.target.value = ''; };
$('music').onchange = e => { if (e.target.files[0]) loadSong(e.target.files[0]); };
$('best').onclick = () => { if (st.song && !busy) { st.start = best(); rebuild(true); info(); } };
for (const r of document.querySelectorAll('[name=len]')) r.onchange = () => { if (st.tpl.film) st.full = !+r.value; if (+r.value) st.len = +r.value; if (st.tpl.film && st.auto === false) st.auto = true; rebuild(); if (st.song) info(); };
function wave() {
  const s = st.song, cv = $('wavec'), w = cv.clientWidth, h = cv.clientHeight; if (!s || !w) return; const k = devicePixelRatio || 1; cv.width = w * k; cv.height = h * k; const c = cv.getContext('2d'); c.scale(k, k);
  const a = st.start / s.dur * w, z = (st.start + pr.grid.dur) / s.dur * w; c.fillStyle = '#ff6a2b'; c.beginPath(); c.roundRect(a, 0, z - a, h, 8); c.fill();
  const n = Math.floor(w / 4); for (let i = 0; i < n; i++) { const x = i * 4 + 1, p = s.peaks[Math.floor(i / n * 600)], q = Math.max(3, p * (h - 24)); c.fillStyle = x >= a && x <= z ? '#1f0f16' : '#cdb8ff'; c.fillRect(x, (h - q) / 2, 2.5, q); }
  c.fillStyle = '#fff3e4'; pr.grid.beats.forEach((b, i) => { if (z - a > pr.grid.n * 3 || i % 4 === 0) c.fillRect((st.start + b) / s.dur * w - .75, h - (i % 4 ? 6 : 11), 1.5, 11); });
  $('wave').setAttribute('aria-valuemin', 0); $('wave').setAttribute('aria-valuemax', Math.round(s.dur)); $('wave').setAttribute('aria-valuenow', Math.round(st.start)); $('wave').setAttribute('aria-valuetext', `${mmss(st.start)} to ${mmss(st.start + pr.grid.dur)}`);
}
let grab = null;
const slide = (x, live) => { const r = $('wave').getBoundingClientRect(); st.start = Math.max(0, Math.min(st.song.dur - pr.grid.dur, (x - r.left) / r.width * st.song.dur - grab)); st.auto = false; if (live) wave(); else { rebuild(true); info(); } };
$('wave').onpointerdown = e => { if (!st.song || busy) return; const r = $('wave').getBoundingClientRect(), t = (e.clientX - r.left) / r.width * st.song.dur; grab = t >= st.start && t <= st.start + pr.grid.dur ? t - st.start : pr.grid.dur / 2; $('wave').setPointerCapture(e.pointerId); };
$('wave').onpointermove = e => { if (grab !== null) slide(e.clientX, true); };
$('wave').onpointerup = e => { if (grab !== null) { slide(e.clientX); grab = null; } }; $('wave').onpointercancel = () => { if (grab !== null) { grab = null; rebuild(); info(); } };
$('wave').onkeydown = e => { const d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key]; if (!d || !st.song || busy) return; e.preventDefault(); st.auto = false; st.start = Math.max(0, st.start + d * 240 / st.song.bpm); rebuild(true); info(); };
const ro = new ResizeObserver(() => pr && wave()); ro.observe($('wave'));

// ---------- export ----------
let stop, file, saver = null; if (window.claude?.use) window.claude.use('downloads').then(d => { saver = d; }, () => { });
$('export').onclick = async () => {
  if (!pr || busy || recorder) return; say(); pause(); live.drop(); busy = true; stop = new AbortController(); $('export').disabled = true; $('done').hidden = $('kit').hidden = true; const began = performance.now(); let lock; try { lock = await navigator.wakeLock?.request('screen'); } catch { }
  let ok = false; try { await cover('Making your video', async () => {
    const r = await exportVideo({ project: pr, song: st.buffer, voice: st.voice, signal: stop.signal, onProgress: p => { const el = (performance.now() - began) / 1000; step(`${Math.round(p * 100)}% done${p > .08 && p < 1 ? `, about ${Math.max(1, Math.round(el / p - el))} seconds left` : ''}`, p); } });
    if (file) URL.revokeObjectURL(file.url); file = { blob: r.blob, url: URL.createObjectURL(r.blob), name: `beatfold-${st.tpl.id}${st.shape === 'tall' ? '' : '-' + shapeNames[st.shape][0].replace(':', 'x')}.mp4` };
    reel = { id: st.tpl.id, size: pr.size, text: { ...st.text[st.tpl.id] }, dur: pr.grid.dur, bpm: (pr.grid.n - 1) * 60 / pr.grid.beats[pr.grid.n - 1], project: pr, voice: st.voice, acodec: r.acodec, cover: pr.grid.at(st.tpl.cover ? st.tpl.cover(pr.grid.n) : 3) };
    $('result').src = file.url; $('savemsg').textContent = ''; $('result').style.aspectRatio = `${pr.size[0]}/${pr.size[1]}`; $('doneinfo').textContent = `${pr.size.join(' × ')}, ${pr.grid.dur.toFixed(1)} seconds, ${(r.blob.size / 1e6).toFixed(1)} MB.` + (r.acodec !== 'aac' || r.vcodec !== 'avc' ? ' This browser saved it in a newer format that some apps refuse. If yours does, make it again in Chrome or Safari.' : '') + (r.acodec ? '' : ' This browser could not add the song.');
    ok = true; }, { cancel: () => stop.abort() });
  } catch (e) { if (e.name !== 'AbortError') { console.error(e); say(`The video could not be made: ${e.message}`); } }
  finally { busy = false; lock?.release?.().catch(() => { }); $('export').disabled = false; }
  if (ok) { $('done').hidden = false; openKit(); $('done').scrollIntoView(); } // after the waiting screen closes, so focus does not pull the page back
};
async function keep(blob, name, note) {
  const out = $(note);
  if (saver) try { await saver.save({ filename: name, data: blob }); out.textContent = 'Saved.'; return; } catch (e) { out.textContent = e.code === 'declined' ? 'Not saved. Press the button to try again.' : 'Saving is not available in this view. Open the page in a browser on a computer to save it.'; return; }
  if (window.claude?.use) { out.textContent = 'Saving is not available in this view. Right-click or long-press the picture or video to save it.'; return; }
  const a = document.createElement('a'), url = URL.createObjectURL(blob); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 60000); out.textContent = 'Check your downloads.';
}
$('save').onclick = () => keep(file.blob, file.name, 'savemsg');

// ---------- post kit ----------
let theme, take = 0, reel = null; const still = document.createElement('video'); still.muted = true; still.playsInline = true; still.preload = 'auto';
function fillWords() {
  const w = kitWords(theme, reel.id, reel.text, reel.dur, take, reel.size[0] > reel.size[1]); $('igtext').value = w.instagram; $('yttitle').value = w.title; $('ytdesc').value = w.description; $('yttags').value = w.tags; count();
}
function count() { const t = $('igtext').value, n = (t.match(/#[\p{L}\p{M}\p{N}_]+/gu) || []).length; $('ignote').textContent = n > 5 ? `${n} hashtags. Instagram allows 5, so remove ${n - 5}.` : `${n} of 5 hashtags, ${t.length} of 2,200 characters.`; }
function fillTheme() {
  $('themes').replaceChildren(...Object.entries(themes).map(([k, t]) => { const b = document.createElement('button'); b.textContent = t.name; b.setAttribute('aria-pressed', k === theme); b.onclick = () => { theme = k; take = 0; fillTheme(); }; return b; }));
  fillWords(); $('tunenote').textContent = `Your reel runs at ${Math.round(reel.bpm)} beats a minute. Songs near that come first. The cuts will not match a different song exactly.`;
  $('tunes').replaceChildren(...songsFor(theme, reel.bpm).map(s => {
    const li = document.createElement('li'), a = document.createElement('div'), l = document.createElement('div'), n = document.createElement('b'), d = document.createElement('span'); n.textContent = s.name; d.textContent = [s.by, s.bpm && `${s.near ? 'close match, ' : ''}about ${s.bpm} beats a minute`, s.note].filter(Boolean).join(' · '); a.append(n, d);
    for (const [t, u] of [['YouTube', `https://www.youtube.com/results?search_query=${s.q}`], ['Spotify', `https://open.spotify.com/search/${s.q}`]]) { const x = document.createElement('a'); x.href = u; x.target = '_blank'; x.rel = 'noopener'; x.textContent = t; x.setAttribute('aria-label', `Hear ${s.name} on ${t}`); l.append(x); } li.append(a, l); return li;
  }));
  $('more').href = `https://www.youtube.com/results?search_query=${findMore(theme)}`;
}
let seeking = false, redo = false;
async function drawCover() { // one seek at a time, always finishing on the latest position
  if (seeking) { redo = true; return; } seeking = true;
  do { redo = false; await new Promise(r => { const k = setTimeout(r, 4000); still.onseeked = still.onerror = () => { clearTimeout(k); r(); }; still.currentTime = Math.max(.001, Math.min(reel.dur - .05, $('covat').value / 1000 * reel.dur)); }); if (still.readyState >= 2) $('cover').getContext('2d').drawImage(still, 0, 0, $('cover').width, $('cover').height); } while (redo); seeking = false;
}
function openKit() {
  theme = themeOf(reel.id, reel.text); take = 0; [$('cover').width, $('cover').height] = reel.size; $('ythead').textContent = reel.size[0] > reel.size[1] ? 'YouTube' : 'YouTube Shorts'; for (const k of ['covmsg', 'quietmsg']) $(k).textContent = ''; fillTheme(); $('kit').hidden = false;
  $('covat').value = reel.cover / reel.dur * 1000; still.onloadeddata = () => { still.onloadeddata = null; drawCover(); }; still.src = file.url; still.load();
  let can = false; try { can = navigator.canShare?.({ files: [new File([file.blob], file.name, { type: 'video/mp4' })] }); } catch { } $('share').hidden = !can;
}
$('covat').oninput = drawCover; $('igtext').oninput = count; $('again').onclick = () => { take++; fillWords(); };
$('covsave').onclick = () => $('cover').toBlob(b => keep(b, file.name.replace('.mp4', '-cover.jpg'), 'covmsg'), 'image/jpeg', .92);
for (const b of document.querySelectorAll('[data-copy]')) { const label = b.textContent; b.onclick = async () => { const el = $(b.dataset.copy); try { await navigator.clipboard.writeText(el.value); b.textContent = 'Copied'; } catch { el.focus(); el.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { } b.textContent = ok ? 'Copied' : 'Selected, now copy it'; } setTimeout(() => { b.textContent = label; }, 2000); }; }
$('share').onclick = async () => { try { navigator.clipboard?.writeText($('igtext').value).then(() => { $('savemsg').textContent = 'The caption is copied. Paste it in the app.'; }, () => { }); await navigator.share({ files: [new File([file.blob], file.name, { type: 'video/mp4' })] }); } catch (e) { if (e.name !== 'AbortError') $('savemsg').textContent = 'Sharing did not work here. Save the video and post it from your gallery.'; } };
$('quiet').onclick = async () => { $('quiet').disabled = true; $('quietmsg').textContent = 'Taking the music out…'; try { reel.quiet ||= await withoutSong(file.blob, reel); await keep(reel.quiet, file.name.replace('.mp4', '-no-music.mp4'), 'quietmsg'); } catch (e) { console.error(e); $('quietmsg').textContent = 'The copy could not be made in this browser. In the app you can turn the original sound down instead.'; } finally { $('quiet').disabled = false; } };

// ---------- start ----------
tabs(); fields(); clipList(); picks(); icon(); turnTo(front); place(); shape(st.shape);
const fonts = Promise.race([Promise.all(['400 80px Anton', '400 80px "League Gothic"', '500 80px Outfit', '800 80px Outfit', '700 80px Caveat', '800 80px Unbounded', '800 80px Syne', 'italic 400 80px "Instrument Serif"', '600 80px Outfit', '600 80px "Cormorant Garamond"', '400 80px Italianno', '400 80px "DM Serif Display"', '400 80px "Dela Gothic One"', '800 80px "Barlow Condensed"', '600 80px "Barlow Condensed"'].map(f => document.fonts.load(f, 'ABC 30%').catch(() => { }))), new Promise(r => setTimeout(r, 4000))]);
fonts.then(() => { ways.forEach(w => w.s.draw(2.05)); phones.forEach(p => paint(p, p.off)); sky(.05); requestAnimationFrame(loop); });
useBuiltIn(st.tpl.song).then(() => { if (!playing) pos = 2.4; });
window.beatfold = { st, get project() { return pr; } }; // for tests
