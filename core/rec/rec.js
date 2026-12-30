/* Keeps the last minute of play, so that a problem can be looked at afterwards (Arnaud, 2026-12-24: "record my game session like the last 1min each time").
   Load it after the files in rules/ and before main.js. It changes nothing in the game: it watches step() from outside.
   What it keeps: a small film (6 pictures a second, without the hearts and texts on top), every key, every arrow from shot to end, and the state of the rules (all their top-level `let` names).
   When it saves: each time play stops (pause, another window, dead, won). While you play, the notes without the film go out every 30 s, in case the page dies.
   The film must not cost the game anything: fetching a picture from the graphics card makes the game wait 36 ms on Arnaud's Mac, and copying it to another canvas makes it miss a picture.
   So the last minute stays on the graphics card, as small copies on six large sheets (about 200 MB), and is fetched only once play has stopped.
   Where: this artifact's own db (clips/, logs/) and assets (the film). The twelve newest are kept. Only the owner's own play is recorded.
   How Claude reads it: README.md beside this file in levels-shared/recorder. */
(() => { // a function, not a bare block: functions declared in a block become global too, and would replace the game's own of the same name
const LENGTH = 60, SLOTS = 12, FPS = 6, SHEETS = 6, SIDE = 4096, AREA = 640 * 360, AGAIN = 20, HERE = new URL('.', document.currentScript.src).href;
const SKIP = new Set(['audio', 'bits', 'games', 'held', 'soundOn', 'shake', 'cam', 'now', 'state', 'splashes']); // names of the rules that say nothing, or are written elsewhere
const DULL = new Set(['run', 'sway', 'walked', 'seed', 'pose', 'look', 'flash', 'regrow']); // fields that change all the time and say nothing
const FAST = ['p', 'arrows', 'shots', 'boss'];
const QUIET = new Set(['troop', 'hammer', 'slash', 'coin']);

let on = false, T = 0, last = 0, tick = 0, queued = false, worker = null, lines = [], names = [], get = {}, ids = new WeakMap(), count = {}, seen = new Map(), key = -99, sent = 0;
let was = {}, arrowsWas = new Map(), told = new WeakSet(), secAt = 0, frames = 0, worst = 0, spent = 0, filmAt = 0, roll = null;

/* ---------- writing the state down: only what changed since the last time ---------- */
const round = v => typeof v === 'number' ? Math.round(v * 100) / 100 : v;
const isList = v => Array.isArray(v) && v.some(o => o && typeof o === 'object');
const plain = v => { const q = Object.getPrototypeOf(v); return q === Object.prototype || q === null; };
const idOf = (o, kind) => { let id = ids.get(o); if (!id) { count[kind] = (count[kind] || 0) + 1; ids.set(o, id = `${kind}#${count[kind]}`); } return id; };
function brief(v, deep = 0) { // a value inside a record, short
  if (v === null || typeof v !== 'object') return typeof v === 'function' ? undefined : round(v);
  if (ids.has(v)) return '@' + ids.get(v);
  if (v instanceof Set || Array.isArray(v)) return deep > 1 ? '...' : [...v].slice(0, 12).map(o => brief(o, deep + 1));
  if (!plain(v) || deep > 1) return '...';
  const out = {}; for (const k in v) { const b = brief(v[k], deep + 1); if (b !== undefined) out[k] = b; } return out;
}
function record(id, o, into, path) {
  let old = seen.get(id); if (!old) seen.set(id, old = {}); let diff = null;
  for (const k in o) {
    if (DULL.has(k)) continue; let v = o[k];
    if (v !== null && typeof v === 'object') {
      const trail = path && isList(v) && v.length > 40; // the way something came (level 12's boss keeps 550 points of it): how long, and where it ends, is enough
      if (path && isList(v) && !trail) { list(`${path}.${k}`, v, into); continue; }
      v = JSON.stringify(trail ? {points: v.length, first: brief(v[0]), last: brief(v.at(-1))} : brief(v)); if (old[k] !== v) { old[k] = v; (diff ||= {})[k] = JSON.parse(v); } continue;
    }
    if (typeof v === 'function' || v === undefined) v = null; else v = round(v);
    if (old[k] !== v) { old[k] = v; (diff ||= {})[k] = v; }
  }
  if (diff) into[id] = diff;
}
const members = new Map();
function list(name, all, into) {
  const before = members.get(name), here = []; let same = before && before.length === all.length;
  for (let i = 0; i < all.length; i++) {
    const o = all[i]; if (!o || typeof o !== 'object') continue; const id = idOf(o, name); here.push(id); if (same && before[i] !== id) same = false;
    if (seen.has(id) && Math.abs((o.x ?? p.x) - p.x) > 1000 && tick % 120) continue; // far away: once a second is enough
    record(id, o, into, '');
  }
  if (!same) { members.set(name, here); into[name] = here; }
}
function note(which) {
  const into = {}, flat = {};
  for (const n of which) {
    let v; try { v = get[n](); } catch { continue; }
    if (v === undefined) continue;
    if (v === null || typeof v !== 'object') flat[n] = v; else if (Array.isArray(v)) { if (isList(v) || members.has(n) || !v.length) list(n, v, into); else flat[n] = v; } else if (plain(v)) record(n, v, into, n);
  }
  record('all', flat, into, ''); return into;
}
const put = o => lines.push(JSON.stringify(o)), stamp = () => [round(T), round(now)];
function event(kind, what, more) { if (on) put(['e', ...stamp(), kind, what, ...(more ? [more] : [])]); }

/* ---------- after every step of the rules ---------- */
const PLAYING = /^(play|ending)$/;
const arrowNow = a => ({x: round(a.x), y: round(a.y), vx: round(a.vx), vy: round(a.vy), age: round(a.age), ...(a.ghost ? {ghost: 1} : {}), ...(a.rests ? {rests: 1} : {})});
function closest(a) { // what an arrow was next to when something happened to it
  let best = 120, who = null; for (const m of mobs) { const d = Math.hypot(m.x - a.x, m.y - 20 - a.y); if (d < best) { best = d; who = m; } }
  const out = who ? {near: `${idOf(who, 'mobs')} ${who.kind || ''} ${Math.round(best)}px`} : {};
  if (boss && Math.abs(boss.x - a.x) < 400) out.boss = `${Math.round(a.x - boss.x)},${Math.round(boss.y - a.y)} up`; return out;
}
function watch() {
  const q = {state, hp: p.hp, arrows: p.arrows, jumps: p.jumps, airDodge: p.airDodge, ground: p.ground, hurt: p.hurt > 0, dodge: p.dodge > 0, thrown: p.thrown > 0, boss: boss?.mode, phase: boss?.phase, hits: boss?.hits, part: clock.part};
  for (const k in q) if (q[k] !== was[k]) { if (was.state !== undefined) event('change', `${k} ${was[k]} > ${q[k]}`, k === 'ground' || k === 'jumps' || k === 'hurt' ? {x: round(p.x), y: round(p.y), vx: round(p.vx), vy: round(p.vy)} : undefined); }
  was = q; const here = new Map();
  for (const a of arrows) { const m = arrowsWas.get(a); here.set(a, a.mode); if (m === undefined) event('arrow', `${idOf(a, 'arrows')} new, ${a.mode}`, arrowNow(a)); else if (m !== a.mode) event('arrow', `${idOf(a, 'arrows')} ${m} > ${a.mode}`, {...arrowNow(a), ...closest(a)}); }
  for (const [a, m] of arrowsWas) if (!here.has(a)) event('arrow', `${idOf(a, 'arrows')} ended (was ${m}), you have ${p.arrows}`, {...arrowNow(a), fromYou: Math.round(Math.hypot(a.x - p.x, a.y - p.y)), ...closest(a)});
  arrowsWas = here;
}
function after() {
  if (!on || !PLAYING.test(state) && !PLAYING.test(was.state)) return; const t0 = performance.now(); tick++;
  watch();
  if (T - key >= 10) { key = T; seen.clear(); members.clear(); put(['k', ...stamp(), note(names)]); }
  else if (tick % 12 === 0) put(['d', ...stamp(), note(names)]); else if (tick % 4 === 0) { const d = note(FAST); if (Object.keys(d).length) put(['d', ...stamp(), d]); }
  if (tick % 4 === 0) for (const b of bits) if (b.text && !told.has(b)) { told.add(b); event('text', b.text, {x: round(b.x), y: round(b.y)}); }
  if (!queued) { queued = true; requestAnimationFrame(film); } // asked for from inside the game's own frame, so it runs right after the next picture is drawn
  spent += performance.now() - t0;
}
/* ---------- the film: small copies of the picture, kept on the graphics card ---------- */
function startRoll(c) {
  const gl = c.getContext('webgl2'); if (!gl || gl.isContextLost() || gl.getContextAttributes().antialias) return false; // a smoothed canvas can't be copied smaller in one go; the game's own is not smoothed
  const wide = c.width / c.height, w = Math.round(Math.sqrt(AREA * wide) / 8) * 8, h = Math.round(w / wide / 8) * 8, cols = Math.floor(SIDE / w), per = cols * Math.floor(SIDE / h), sheets = []; if (!per) return false;
  const rb = gl.getParameter(gl.RENDERBUFFER_BINDING), draw = gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING), read = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING); let good = true;
  const mask = gl.getParameter(gl.COLOR_WRITEMASK), cut = gl.isEnabled(gl.SCISSOR_TEST); gl.colorMask(true, true, true, true); gl.disable(gl.SCISSOR_TEST);
  for (let i = 0; i < SHEETS && good; i++) { const b = gl.createRenderbuffer(), f = gl.createFramebuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, b); gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGB565, SIDE, SIDE); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, b); sheets.push({b, f}); if (!i) good = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; if (good) gl.clearBufferfv(gl.COLOR, 0, [0, 0, 0, 1]); } // cleared now, so that the first use of a sheet costs nothing later
  gl.colorMask(...mask); if (cut) gl.enable(gl.SCISSOR_TEST);
  gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, draw); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, read);
  return good && {gl, w, h, cols, per, sheets, at: Array(per * SHEETS).fill(null), n: 0};
}
function takePicture() { // one copy, from inside the frame that was just drawn; nothing is fetched here
  const c = document.getElementById('c'); if (!roll) { roll = startRoll(c); if (!roll) { event('recorder', 'no film: the graphics card gives no room'); return; } }
  const {gl, w, h, cols, per} = roll, i = roll.n++ % roll.at.length, k = i % per, x = k % cols * w, y = Math.floor(k / cols) * h, s = Math.min(w / c.width, h / c.height), pw = Math.round(c.width * s), ph = Math.round(c.height * s), px = x + (w - pw >> 1), py = y + (h - ph >> 1);
  const draw = gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING), read = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING), cut = gl.isEnabled(gl.SCISSOR_TEST); if (cut) gl.disable(gl.SCISSOR_TEST);
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, roll.sheets[Math.floor(i / per)].f); gl.blitFramebuffer(0, 0, c.width, c.height, px, py + ph, px + pw, py, gl.COLOR_BUFFER_BIT, gl.LINEAR); // upside down, so that the first row is the top
  gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, draw); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, read); if (cut) gl.enable(gl.SCISSOR_TEST); roll.at[i] = Math.round(T * 1e6);
}
async function develop(from) { // fetches the last minute in strips of about a second, newest first, and has it packed. When play goes on, it stops with what it has
  if (!roll || !roll.n) return {noFilm: 'no pictures'};
  const {gl, w, h, cols, per, at} = roll, size = at.length, strips = [];
  for (let n = Math.max(0, roll.n - size); n < roll.n; n++) { const i = n % size, row = Math.floor(i / cols); if (at[i] < from * 1e6) continue; if (strips[0]?.row !== row || strips[0].cells.at(-1).i > i) strips.unshift({row, cells: []}); strips[0].cells.push({i, at: at[i], x: i % per % cols * w}); }
  worker.postMessage({film: true, width: w, height: h}); const rows = per / cols, data = {next: null};
  for (const {row, cells} of strips) {
    if (gl.isContextLost() || on && PLAYING.test(state)) break;
    const px = data.next || new Uint8Array(SIDE * (h + 1) * 4), read = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING), pack = gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, roll.sheets[Math.floor(row / rows)].f); gl.readPixels(0, row % rows * h, SIDE, h, gl.RGBA, gl.UNSIGNED_BYTE, px); if (gl.reading) await gl.reading; /* WebGPU answers later */ gl.bindFramebuffer(gl.READ_FRAMEBUFFER, read); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pack);
    data.next = (await ask({strip: px, stride: SIDE * 4, cells}, [px.buffer])).strip; if (!data.next) break;
    if (!document.hidden) await new Promise(done => setTimeout(done, 20)); // room for the pause menu's own pictures
  }
  return ask({pack: true});
}
function film(t) {
  queued = false; if (!on) return; const t0 = performance.now(), dt = Math.min(0.25, (t - last) / 1000); last = t; if (!PLAYING.test(state)) return;
  T += dt; frames++; worst = Math.max(worst, dt);
  if (T >= filmAt && roll !== false) { filmAt = Math.max(filmAt + 1 / FPS, T); takePicture(); }
  spent += performance.now() - t0;
  if (T - secAt >= 1) {
    event('second', `${Math.round(frames / (T - secAt))} pictures, longest ${Math.round(worst * 1000)} ms`, {quality: window.quality?.level, behind: window.views?.behind, recorder: round(spent / frames)}); rec.cost = spent / frames;
    secAt = T; frames = worst = spent = 0; if (lines.length) { worker.postMessage({lines, T}); lines = []; }
    if (T - Math.max(sent, savedAt) > 30) { sent = T; save('playing', false); }
  }
}

/* ---------- saving ---------- */
let store = null, films = null, slot = -1, clip = null, savedAt = -99, busy = null, asks = 0; const answers = new Map();
const ask = (what, give = []) => new Promise(done => { answers.set(++asks, done); worker.postMessage({...what, id: asks}, give); });
async function save(why, full = true) {
  if (busy) { if (!full) return; await busy; }
  let free; busy = new Promise(r => { free = r; });
  try {
    if (lines.length) { worker.postMessage({lines, T}); lines = []; }
    const got = await ask({save: true}); if (!got.log) { rec.failed = got.failed || 'nothing to save'; return; }
    if (slot < 0 || savedAt >= 0 && T - savedAt > AGAIN && clip?.done) { // a new place, the one that was written longest ago
      const all = store ? (await store.collection('clips').get()).docs.map(d => ({n: +d.id, ...d.data()})) : [], used = new Map(all.map(d => [d.n, d]));
      slot = [...Array(SLOTS).keys()].sort((a, b) => String(used.get(a)?.at || '').localeCompare(String(used.get(b)?.at || '')))[0]; clip = {old: used.get(slot)?.video || null};
    }
    const old = clip.old, info = {at: new Date().toISOString(), why, done: full, level: document.title, page: location.pathname.slice(0, 300), from: got.from, to: round(T), seconds: round(T - got.from), day: clock.day, part: clock.part, x: round(p.x), hp: p.hp, state, boss: `${boss?.mode || ''} ${boss?.phase || ''}`, screen: `${innerWidth}x${innerHeight}@${devicePixelRatio}`, browser: navigator.userAgent.slice(0, 200), errors: got.errors, parts: got.log.length, video: null, filmFrom: null, noFilm: full ? 'not finished' : 'still playing'};
    if (store) { for (const [i, gz] of got.log.entries()) await store.doc(`logs/${slot}-${i}`).set({at: info.at, part: i, of: got.log.length, gz}); await store.doc(`clips/${slot}`).set(info); } // the notes first: they are safe even if the page closes now
    if (old && films) films.delete(old).catch(() => {}); clip = {old: null, done: full}; // only ever its own films
    if (full) {
      savedAt = T; const shot = films ? await develop(got.from) : {noFilm: 'no place for films'}; if (shot.codec) rec.codec = shot.codec;
      if (shot.film) try { info.video = (await films.upload(new Blob([shot.film], {type: 'video/mp4'}))).id; clip.old = info.video; Object.assign(info, {filmFrom: shot.filmFrom, filmBytes: shot.film.byteLength, pictures: shot.pictures, noFilm: null}); } catch (e) { info.noFilm = `${e.code || ''} ${e.message || e}`; } else info.noFilm = shot.noFilm || 'no film came out';
      if (store) await store.doc(`clips/${slot}`).set(info);
    }
    rec.last = {...info, slot}; console.info(`Last ${Math.round(info.seconds)} s of play saved (${why}), place ${slot}`);
  } catch (e) { rec.failed = `${e.code || ''} ${e.message || e}`; console.info('The last minute of play was not saved:', rec.failed); } finally { busy = null; free(); }
}
const stopped = () => { if (on && was.state !== undefined && PLAYING.test(was.state) && !PLAYING.test(state)) { event('change', `state ${was.state} > ${state}`); was.state = state; if (T - Math.max(0, savedAt) >= 2) save(state); } };
setInterval(stopped, 400); for (const e of ['blur', 'pagehide']) addEventListener(e, () => setTimeout(stopped)); document.addEventListener('visibilitychange', () => setTimeout(stopped));

/* ---------- starting ---------- */
async function globals() { // the top-level `let` names of the rules, whatever a level adds
  const all = new Set();
  for (const s of document.querySelectorAll('script[src]')) if (/\/rules\//.test(s.src)) try {
    const text = await (await fetch(s.src)).text();
    for (const [, body] of text.matchAll(/^let ([^\n]*)/gm)) { let deep = 0, name = '', reading = true; for (const c of body + ',') { if (/[([{]/.test(c)) deep++; else if (/[)\]}]/.test(c)) deep--; else if (deep === 0 && c === ';') { if (name.trim()) all.add(name.trim()); break; } else if (deep === 0 && c === ',') { if (name.trim()) all.add(name.trim()); name = ''; reading = true; } else if (deep === 0 && c === '=') reading = false; else if (reading) name += c; } }
  } catch {}
  for (const n of [...'p run mobs arrows shots embers coins units boss waves rocks flames gate clock town rifts'.split(' '), ...(window.RECORD_ALSO || [])]) all.add(n);
  const ok = [...all].filter(n => /^[A-Za-z_$][\w$]*$/.test(n) && !SKIP.has(n)), s = document.createElement('script');
  s.textContent = `window.__rec = {${ok.map(n => `${n}: () => ${n}`).join(', ')}};`; document.head.append(s); get = window.__rec || {}; delete window.__rec; s.remove(); return Object.keys(get);
}
const rec = window.rec = {cost: 0, last: null, save: () => save('asked'), get on() { return on; }, set on(v) { on = v && !!worker; }, get T() { return T; }};
(async () => {
  if (!window.claude?.use || window.KEEP) return; // outside claude.ai, and in our own picture tests, it stays off
  const user = await claude.use('user'); if (!await user?.isOwner?.()) return;
  names = await globals(); if (!names.length) return;
  worker = new Worker(HERE + 'worker.js', {type: 'module'}); worker.onerror = e => { on = false; console.info('Recorder stopped:', e.message); };
  worker.onmessage = ({data: d}) => { answers.get(d.id)?.(d); answers.delete(d.id); };
  worker.postMessage({start: true, length: LENGTH, fps: FPS});
  const step0 = window.step, reset0 = window.reset, jump0 = window.devJump, press0 = window.press;
  window.step = dt => { step0(dt); try { after(); } catch (e) { on = false; console.info('Recorder stopped:', e); } };
  window.reset = () => { reset0(); arrowsWas = new Map(); event('run', 'a new run starts'); key = -99; };
  if (jump0) window.devJump = id => { const r = jump0(id); event('run', `developer menu: ${id}`); key = -99; return r; };
  if (press0) window.press = code => { const b = {ground: p.ground, jumps: p.jumps, vy: round(p.vy), hurt: round(p.hurt), arrows: p.arrows}; press0(code); event('key', `${code} down`, b); };
  addEventListener('keyup', e => { if (PLAYING.test(state) && /^(Key[A-Z]|Arrow|Space)/.test(e.code)) event('key', `${e.code} up`); });
  for (const k of Object.keys(sfx)) if (!QUIET.has(k)) { const f = sfx[k]; sfx[k] = (...a) => { event('sound', k); return f(...a); }; }
  addEventListener('error', e => event('error', `${e.message} ${(e.filename || '').split('/').pop()}:${e.lineno}`)); addEventListener('unhandledrejection', e => event('error', String(e.reason?.stack || e.reason).slice(0, 400)));
  for (const k of ['error', 'warn']) { const f = console[k]; console[k] = (...a) => { event('error', a.map(x => String(x?.message || x)).join(' ').slice(0, 400)); f.apply(console, a); }; }
  last = performance.now(); on = true;
  store = await claude.use('db'); films = await claude.use('assets'); rec.store = !!store; rec.films = !!films;
})().catch(e => console.info('Recorder not started:', e));
})();
