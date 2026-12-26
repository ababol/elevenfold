// Plays a level by itself in a real browser and writes down every slow picture. Loaded before the game by tests/fps/serve.js (?fps). In the page: FPS.all(), or FPS.run(['boss2', 'red1'], 'name').
// Gaps are the ms from one picture on the screen to the next. "low" is the lowest half second, in pictures a second; "js" what our own code took in the slowest one; "late" how many drawing programs were made in it.
'use strict';
(() => {
  const G = s => (0, eval)(s), wait = ms => new Promise(ok => setTimeout(ok, ms)), raf = window.requestAnimationFrame.bind(window);
  // our own code per picture
  let js = 0, before = 0, stamp = -1; const cost = t => stamp === t ? before : js; /* ms of the picture before t */ window.requestAnimationFrame = f => raf(t => { const a = performance.now(); if (t !== stamp) { stamp = t; before = js; js = 0; } try { f(t); } finally { js += performance.now() - a; } });
  // the sounds are worked out as always, but nobody hears them
  for (const k of ['AudioContext', 'webkitAudioContext']) { const A = window[k]; if (A) window[k] = class extends A { get destination() { if (!this.quiet) { this.quiet = super.createGain(); this.quiet.gain.value = 0; this.quiet.connect(super.destination); } return this.quiet; } }; }
  let best = 9; try { if (location.hostname === 'localhost') { best = +localStorage.getItem('fps-best') || 9; localStorage.clear(); if (best < 9) localStorage.setItem('fps-best', best); } } catch {} // every time as on the first visit, opening shot included
  let playing = false, away = 0; addEventListener('blur', e => { if (playing) e.stopImmediatePropagation(); }, true); document.addEventListener('visibilitychange', e => { away++; if (playing) e.stopImmediatePropagation(); }, true); // the game goes on when the window isn't in front. While the tab is hidden nothing is drawn: that time doesn't count
  const key = (code, down) => dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', {code, key: code.replace(/^Key/, '').toLowerCase(), bubbles: true, cancelable: true}));
  // what the player does: runs to and fro, jumps, shoots
  const HELD = new Set(), hold = (code, on) => { if (HELD.has(code) !== on) { on ? HELD.add(code) : HELD.delete(code); key(code, on); } }, free = () => { for (const c of [...HELD]) hold(c, false); };
  const act = (t, way) => { hold('KeyD', way > 0 || way === 0 && t % 7 < 3); hold('KeyA', way === 0 && t % 7 >= 3.5 && t % 7 < 6.5); hold('KeyW', t % 2.3 < 0.25); const s = t % 1.1 < 0.2; hold('ArrowRight', s && t % 7 < 3.3); hold('ArrowLeft', s && t % 7 >= 3.3); hold('ArrowUp', s && t % 4.4 < 2.2); };
  // How busy the computer itself is: one small calculation, always the same, in every 8th picture. "mac" in the results: how many times slower than the best ever seen here (kept in localStorage). Over 1.5, other programs disturb the numbers.
  const probe = () => { const t = performance.now(); let x = 1.1; for (let i = 0; i < 20000; i++) x = Math.sin(x + i) * 1.3; window.probed = x; return performance.now() - t; }, busy = l => { const m = [...l].sort((a, b) => a - b)[l.length >> 1]; best = Math.min(best, m); try { localStorage.setItem('fps-best', best); } catch {} return +(m / best).toFixed(2); };
  // What ran during a slow picture: the way down through the heaviest calls
  const why = (q, from, till) => { const l = q.samples.filter(s => s.stackId !== undefined && s.timestamp >= from && s.timestamp <= till).map(s => { const way = []; for (let i = s.stackId; i !== undefined; i = q.stacks[i].parentId) { const f = q.frames[q.stacks[i].frameId]; way.unshift(`${f.name || 'nameless'}${f.resourceId === undefined ? '' : ' ' + q.resources[f.resourceId].split('/').pop().split('?')[0] + ':' + f.line + ':' + f.column}`); } return way; }); let out = [], at = l; for (let k = 0; k < 40 && at.length; k++) { const n = {}; for (const w of at) if (w[k]) n[w[k]] = (n[w[k]] || 0) + 1; const b = Object.entries(n).sort((a, b) => b[1] - a[1])[0]; if (!b || b[1] < Math.max(2, l.length * 0.25)) break; out.push(`${b[1]} ${b[0]}`); at = at.filter(w => w[k] === b[0]); } return `${l.length} samples: ` + out.slice(2).join(' > '); };
  let Q = null; const FPS = window.FPS = {results: [], now: '', busy: false};
  const where = () => G('({state, day: clock.day, part: clock.part, x: Math.round(p.x), mobs: mobs.length, boss: boss.phase + " " + boss.mode, mode: menu.mode || ""})');
  // records until `until` seconds are over or done() is true. skip: seconds at the start that count apart (the jump itself builds the whole town)
  FPS.record = (name, until, {skip = 0, way = 0, still = false, done} = {}) => new Promise(ok => {
    const L = [], bad = [], P = [], film = window.Profiler && !FPS.plain ? new Profiler({sampleInterval: 10, maxBufferSize: 30000}) : null; let last = 0, from = 0, hidden = 0, was = away, lost = 0, gone = 0, programs = Q?.renderer.info.programs.length || 0, first = 0; FPS.now = name;
    const tick = t => {
      if (document.hidden || was !== away) { hidden++; was = away; if (last) { gone = last; last = 0; } return raf(tick); } if (!last) { last = t; from ||= t; if (gone) { lost += t - gone; gone = 0; } return raf(tick); }
      const at = (t - from - lost) / 1000, d = t - last, count = Q?.renderer.info.programs.length || 0; last = t;
      if (at <= skip) first = Math.max(first, d); else { L.push(d); if (d > 30) bad.push({from: t - d, till: t, at: +at.toFixed(2), ms: Math.round(d), js: Math.round(cost(t)), late: count - programs, ...where()}); } programs = count;
      if (at >= until || at > skip && done?.()) { if (!still) free(); return ok(sum(film)); }
      if (!still) { G('if (state === "play") { p.hp = K.maxHp; for (const w of town.walls) if (w.hp > 0) w.hp = Math.max(w.hp, w.max * .5); town.hall.hp = town.hall.max; }'); act(at, way); } if (L.length % 8 === 0) P.push(probe()); raf(tick);
    };
    const sum = async film => { let low = 1e9; for (let i = 0; i < L.length; i++) { let ms = 0, n = 0; while (i + n < L.length && ms < 500) ms += L[i + n++]; if (ms >= 500) low = Math.min(low, 1000 * n / ms); } const s = [...L].sort((a, b) => b - a), all = L.reduce((a, b) => a + b, 0), r = {name, fps: Math.round(1000 * L.length / all), low: Math.round(low), slow1: Math.round(1000 / (s[Math.floor(s.length / 100)] || 1)), worst: Math.round(s[0]), over33: L.filter(d => d > 34).length, first: Math.round(first), mac: busy(P), level: window.quality?.level, work: +(window.work || 0).toFixed(1), calls: Q?.renderer.info.render.calls, hidden, bad: bad.sort((a, b) => b.ms - a.ms).slice(0, 6)}; if (film) { const q = await film.stop(); for (const b of r.bad) b.why = why(q, b.from - 4, b.till); } FPS.results.push(r); return r; };
    raf(tick);
  });
  const save = name => fetch(`/${location.pathname.split('/')[1]}-${name}.json`, {method: 'POST', body: JSON.stringify({w: innerWidth, h: innerHeight, dpr: devicePixelRatio, at: new Date().toISOString(), results: FPS.results}, null, 1)});
  const jump = id => { G('held').clear(); menu.close(); document.getElementById('panel').hidden = true; G('state = "play"'); G('devJump')(id); G('views').snap = true; };
  const LONG = {red1: 40, red2: 40, night6: 30, night8: 30, night4: 24, ending: 60, paradise: 25, boss1: 20, boss2: 24, boss3: 24, day1: 14, day8: 14, rift1: 16, rift2: 16};
  FPS.ready = async () => { while (!(window.draw3 && window.menu?.mode)) await wait(200); const v = await import(new URL('view/view.js', document.baseURI).href); Q = FPS.Q = v.debug; await v.rest.catch(() => {}); await wait(1500); playing = true; return G('JUMPS').map(j => j.id); };
  // title, way into the game, opening shot
  FPS.start = async () => {
    await FPS.record('title', 8, {still: true}); key('KeyG', true); key('KeyG', false); await FPS.record('title menu', 8, {still: true});
    const intro = (await import(new URL('view/view.js', document.baseURI).href)).intro; document.querySelector('#menu [data-do=play]').click(); await FPS.record('press Play', 6, {still: true, done: () => !menu.mode && G('state') === 'play'}); await FPS.record(intro.on ? 'opening shot' : 'first steps', 14, {still: intro.on, done: intro.on ? () => !intro.on : null});
  };
  // the change into the next part of the fight: the test player wins the part before in no time, then the clock runs as always
  FPS.change = async part => {
    if (!window.FIGHTS) { (0, eval)('var FIGHTS, byItself = () => {}, shootAt = key => press(key);\n' + await (await fetch('test-player.js')).text()); window.FIGHTS ||= [1, 2].map(n => ['', () => { const step = window.step; G('devJump')('boss' + n); G(`for (let t = 0; t < 2.6; t += STEP) step(STEP); if (boss.mode === 'roam') { boss.lit = 1; wakeBoss(); } while (boss.phase === ${n}) { step(STEP); if (boss.mode === 'idle') turnGlobe(); }`); }]); }
    const real = window.step; let begun = false, won = false; window.step = dt => { real(dt); const n = G('boss.phase'); if (n === part && begun) throw 'won'; if (n === part - 1) begun = true; }; menu.close(); G('state = "play"');
    try { window.FIGHTS[part - 2][1](0.15); won = G('boss.phase') === part; } catch (e) { if (e !== 'won') { FPS.results.push({name: 'change ' + part, error: String(e)}); return; } won = true; } finally { window.step = real; }
    G('held').clear(); if (!won) { FPS.results.push({name: 'change ' + part, error: 'not reached'}); return; } G('views').snap = true; await FPS.record('change into part ' + part, 9, {skip: 0.25});
  };
  FPS.run = async (ids, name) => { FPS.busy = true; try { for (const id of ids) { if (id === 'start') await FPS.start(); else if (/^change\d$/.test(id)) await FPS.change(+id[6]); else { for (let turn = 0; turn < 3; turn++) { jump(id); const r = await FPS.record(id, LONG[id] || 9, {skip: 0.5, way: id === 'day1' || id === 'day8' ? 1 : 0, done: id === 'ending' ? () => !/ending|play/.test(G('state')) : null}); if (r.low >= 40 && r.worst < 50 || r.mac < 1.5 && !r.hidden) break; r.name += ' (busy)'; await wait(3000); } } await save(name); } } catch (e) { FPS.error = e.stack; } FPS.busy = false; FPS.now = 'done'; };
  FPS.all = async (name = 'all') => { const ids = await FPS.ready(); await FPS.run(['start', ...ids.filter(i => i !== 'ending'), 'change2', 'change3', 'ending'], name); };
  // Where our own code spends its time during a scene: [ms of each second in the function itself, name, line], and the same with all it calls. Chrome only.
  FPS.profile = async (id, seconds = 8, before = 1, top = 25) => {
    if (id) jump(id); await FPS.record('(before the profile)', before, {skip: 0.5}); const f = new Profiler({sampleInterval: 1, maxBufferSize: 100000}); await FPS.record('profile ' + (id || ''), seconds, {}); const r = await f.stop(), own = {}, all = {}, n = r.samples.length;
    const name = q => `${q.name || '(nameless)'} ${q.resourceId === undefined ? '' : r.resources[q.resourceId].split('/').slice(-2).join('/').split('?')[0]}:${q.line ?? ''}:${q.column ?? ''}`;
    for (const s of r.samples) { let i = s.stackId, first = true; const had = new Set(); while (i !== undefined) { const k = name(r.frames[r.stacks[i].frameId]); if (first) own[k] = (own[k] || 0) + 1; first = false; if (!had.has(k)) { had.add(k); all[k] = (all[k] || 0) + 1; } i = r.stacks[i].parentId; } }
    const best = o => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, top).map(([k, v]) => `${(100 * v / n).toFixed(1)}% ${k}`).join('\n'); return `${n} samples\nitself:\n${best(own)}\nwith all it calls:\n${best(all)}`;
  };
  FPS.table = (all = false) => FPS.results.filter(r => all || r.low < 45 || r.worst > 40 || r.error).map(r => r.error ? `${r.name}: ${r.error}` : `${r.name}: ${r.fps} fps, low ${r.low}, 1% ${r.slow1}, worst ${r.worst} ms, over33 ${r.over33}, first ${r.first}, mac ${r.mac}, level ${r.level}, hidden ${r.hidden} ${r.bad.slice(0, 3).map(b => `[${b.at}s ${b.ms}ms js${b.js} +${b.late} ${b.part} mobs${b.mobs} boss ${b.boss} x${b.x} ${b.state}${b.why ? ' ' + b.why.slice(0, 700) : ''}]`).join(' ')}`).join('\n');
})();
