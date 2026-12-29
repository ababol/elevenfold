// The speed test for a phone: open the game with ?speed at the end of its address. The real game runs by itself, with the steps it takes by itself when it is slow: a walk between the city and the first glasshouse, each part of the boss fight, a night with a red moon.
// Then the last part of the boss fight goes on, always with the simplest picture, and one thing after the other is left out: what makes it quicker there is what holds it back. With ?speed=parts one picture is timed at the glasshouse, with one part after the other left out, to see what costs most. The table fits one screenshot, to be sent back.
// It exists because no computer can stand in for a warm iPhone: the timings on a Mac promised 30 pictures a second twice, and the phone showed 19 (Arnaud's recordings of 26 December 2026). Not in the private pages (tools/build.js: ONLY_WEB).
//   fps: pictures a second; low: the worst second; step: how simple the picture was, 0 to 2, s: the steady 30; ours: our own code in a picture, in ms; phone: how long a fixed little job takes, so it shows when the phone slows itself down.
// ?speed=why: the walk again and again with one thing changed, always with the same simple picture, to see what holds the pictures back once the phone has slowed itself down (tests of 27 December 2026: 46 pictures a second, though one picture takes 6 ms of a quick phone). Each line stands there twice, because the phone changes its speed by itself.
//   finger: with a finger that moves on the screen, as in a real game. 1/4 points: less for the graphics chip. not drawn: our code alone. double: every picture is drawn twice; if that is quicker, the phone only slows down because it has little to do. late: how many of 100 pictures came more than 25 ms after the one before; beat: the middle time between two, in ms.
// ?speed=gpu: what each point costs the graphics chip once the phone has slowed itself down (?speed=why, 27 December 2026: 46 pictures a second there, 58 with a quarter of the points). At the glasshouse every picture is drawn twice, so that the chip is always behind and the pace shows what it needs for one, in ms. Every fourth line is the picture as it is.
//   ms: 3 or more pictures (`many`, as many as take about 45 ms) are drawn for each one the screen shows, so the pace of the screen doesn't hide what there is to spare, and nothing waits for the graphics chip, which would let it doze. +: more than with everything, measured before and after.
// ?speed=film: what plays by itself: the title screen, the opening shot, and after the last fight the zeppelin that comes and the flight, all as in the game (Arnaud, 28 December 2026). Each second counts for itself, so the table says when it was slow, and how long the longest stop was.
// The clock of Safari has steps of 1 ms: a job of less than about 3 ms can't be timed, and its best time is never taken for less than 2 (the first version called a cold phone slow for this reason).
import * as T from 'three';
import {debug as Q, draw3, views, quality, intro, bringOpening} from './view/view.js';
import {drawHud} from './view/hud.js';

const S = Q.screen, CITY = -100, RUINS = 1830; let many = 3;
const next = () => new Promise(requestAnimationFrame), num = v => v.toFixed(1).padStart(5);
function phone() { let x = 1.1; const l = new Float64Array(256), t = performance.now(); for (let i = 0; i < 400000; i++) { x = Math.sin(x + i) * 1.3 + l[i & 255] * 0.1; l[(i * 7) & 255] = x; } window.probed = x; return Math.max(2, performance.now() - t); }

/* ---------- the parts of a picture ---------- */
const hide = test => { const l = []; Q.scene.traverse(o => { if ((o.isMesh || o.isPoints || o.isSprite) && test(o)) { l.push([o, o.layers.mask]); o.layers.mask = 0; } }); return () => { for (const [o, m] of l) o.layers.mask = m; }; };
const smaller = k => () => { const w = S.w, h = S.h; S.size(w * k | 0, h * k | 0); return () => S.size(w, h); }, noMirror = () => { const was = S.before; S.before = () => false; return () => { S.before = was; }; }, noShadows = () => { S.keepShadows = true; return () => { S.keepShadows = false; }; };
const edges = k => () => { const n = S.samples; S.antialias(k); return () => S.antialias(n); };
const both = (...l) => () => { const back = l.map(f => f()); return () => { for (const f of back.reverse()) f?.(); }; }, noFar = () => { const B = Q.backdrop; if (!B) return; const was = B.every; B.every = 1e9; return () => { B.every = was; }; };
const noGlow = () => { const was = S.pass; S.pass = function (m, to) { if (m !== S.bright && m !== S.blur) was.call(S, m, to); }; return () => { delete S.pass; }; }, noCards = () => { if (!Q.cards) return; const was = Q.cards.shoot; Q.cards.shoot = () => {}; return () => { Q.cards.shoot = was; }; }; // noCards: the small people stand still
const smallCanvas = () => { const R = Q.renderer, c = R.domElement, w = c.width, h = c.height; R.setSize(Math.round(w / 1.2), Math.round(h / 1.2), false); return () => R.setSize(w, h, false); };
const isGrass = o => !!o.geometry?.attributes.spot;
const PARTS = [
  ['no grass', () => hide(isGrass)], ['no bodies', () => hide(o => o.isSkinnedMesh)], ['edges half smoothed', edges(2)], ['edges not smoothed', edges(0)],
  ['no shadows, no mirror', both(noShadows, noMirror)], ['no far land', noFar], ['1/4 of the points', smaller(0.5)], ['hardly any points', smaller(0.1)], ['no ground', () => hide(o => o === Q.W.ground)], ['no water', () => hide(o => o === Q.W.water)], ['no plants', () => hide(o => o.isInstancedMesh)], ['no buildings', () => hide(o => !o.isInstancedMesh && !o.isSkinnedMesh && !o.geometry?.isInstancedBufferGeometry && o !== Q.sky3?.mesh)],
  ['our code only', () => { const R = Q.renderer, was = R.render; R.render = () => {}; return () => { R.render = was; }; }]
];
// Nobody defends the town here, and a quick phone plays through a whole night while pictures are timed: the walls and the hall are mended all the time (Arnaud, 27 December 2026: "my town fell during iPhone test"). The clock then stands still too, so that everything is measured in the same light with as many monsters.
let hour = null; const alive = () => { p.hp = K.maxHp; state = 'play'; town.hall.hp = town.hall.max; for (const w of town.walls) if (w.hp > 0) w.hp = w.max; if (hour) [clock.part, clock.t] = hour; };
const stroll = () => { p.x = RUINS + Math.sin(performance.now() / 2600) * 90; };
async function measure(seconds, move = stroll) { // ms for one picture
  const go = () => { for (let i = 0; i < many; i++) { alive(); move(); step(STEP); draw3(1 / 60, false); drawHud(true); } }; for (let i = 0; i < 8; i += 24 / many) { await next(); go(); }
  const from = await next(); let t = from, n = 0; while (t - from < seconds * 1000) { go(); n += many; t = await next(); } return (t - from) / n;
}
const enough = async (quick, move) => { many = 3; for (const s of [1.2, 0.8]) many = Math.min(16, Math.max(many, Math.ceil(45 / await measure(s * quick, move)))); }; // twice: the first time a quick device shows only the pace of its screen
const ours = PARTS.at(-1)[1];

/* ---------- the graphics chip ---------- */
// Other drawing programs for a while: change(source of one that works out a surface) answers the new source.
const shaders = (key, change) => () => {
  const l = new Set(); Q.scene.traverse(o => { for (const m of [].concat(o.material || [])) if (m.isMeshStandardMaterial) l.add(m); }); const back = [...l].map(m => { const own = m.onBeforeCompile, name = m.customProgramCacheKey, was = [Object.hasOwn(m, 'onBeforeCompile'), Object.hasOwn(m, 'customProgramCacheKey')]; m.onBeforeCompile = function (s, r) { own.call(m, s, r); s.fragmentShader = change(s.fragmentShader); }; m.customProgramCacheKey = () => key + name.call(m); m.needsUpdate = true; return () => { if (was[0]) m.onBeforeCompile = own; else delete m.onBeforeCompile; if (was[1]) m.customProgramCacheKey = name; else delete m.customProgramCacheKey; m.needsUpdate = true; }; }); return () => back.forEach(f => f());
};
const C = T.ShaderChunk, chunk = (name, change) => s => s.replace(`#include <${name}>`, change(C[name])), plainPass = () => { const was = S.last; S.last = new T.ShaderMaterial({depthTest: false, depthWrite: false, uniforms: was.uniforms, vertexShader: was.vertexShader, fragmentShader: 'varying vec2 v;uniform sampler2D t;uniform float exposure;void main(){gl_FragColor=vec4(sqrt(min(texture2D(t,v).rgb*exposure,1.)),1.);}'}); return () => { S.last.dispose(); S.last = was; }; };
const GPU = [
  ['edges half', edges(2)], ['edges raw', edges(0)], ['small numbers', () => { const t = S.main.texture, was = [t.type, t.format], set = l => { [t.type, t.format] = l; S.main.dispose(); }; set([T.UnsignedInt101111Type, T.RGBFormat]); return () => set(was); }],
  ['2/3 of points', smaller(0.816)], ['1/4 of points', smaller(0.5)], ['one plain colour', () => { const m = new T.MeshBasicMaterial({color: '#7a8f80'}); Q.scene.overrideMaterial = m; return () => { Q.scene.overrideMaterial = null; m.dispose(); }; }],
  ['matt light', shaders('matt', s => chunk('lights_fragment_maps', c => c.replace('radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );', ''))(chunk('lights_physical_pars_fragment', c => c.replace('reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );', ''))(s)))], ['no shadow look', shaders('dark', chunk('lights_fragment_begin', c => c.replace(/sunShade = \([^;]+;/, 'sunShade = 1.0;')))], ['no fine grain', shaders('even', s => s.replace(/vec3 dv=tri\([^;]+;/, 'vec3 dv=vec3(.5);gBump=vec3(0.);'))],
  ['no lamps', shaders('unlit', chunk('lights_pars_begin', c => c.replace(/void getPointLightInfo\([^{]+\{/, '$& if ( pointLight.color == vec3( 0.0 ) ) { light.direction = vec3( 0.0 ); light.color = vec3( 0.0 ); light.visible = false; return; }')))], ['no holes', shaders('whole', s => s.replace(/if\(n<uFade\)discard;/g, ''))], ['plain last step', plainPass],
  ['no glow', noGlow], ['no shadows, mirror', both(noShadows, noMirror)], ['no far land', noFar],
  ['no water', () => hide(o => o === Q.W.water)], ['no grass', () => hide(isGrass)], ['no plants', () => hide(o => o.isInstancedMesh)], ['no buildings', PARTS.find(l => l[0] === 'no buildings')[1]], ['no see-through', () => hide(o => !o.isSkinnedMesh && [].concat(o.material)[0]?.transparent)], ['no bodies', () => hide(o => o.isSkinnedMesh)]
];
async function chip(quick, say) { // answers [name, ms for one picture, more than the picture as it is, phone]
  devJump('day1'); p.x = RUINS; cam = RUINS - VIEW.w / 2; views.snap = true; hour = ['day', 20]; quality.set(quality.most); const rows = []; let base = [];
  const pace = async seconds => { const one = async (s, calm = 0) => { let t = await next(), n = 0, good = 0; const from = t; while (t - from < s * 1000 || good < calm && t - from < 8000) { const was = t; alive(); stroll(); step(STEP); draw3(1 / 60, false); draw3(0, false); drawHud(true); n += 2; t = await next(); good = t - was < 120 ? good + 1 : 0; } return (t - from) / n; }; await one(1 * quick, quick < 1 ? 0 : 8); /* new drawing programs take a while: until 8 pictures in a row came without a long stop */ return one(seconds * quick); };
  say('it warms up'); await pace(14); let was = await pace(4); base.push(was); for (let i = 0; i < GPU.length; i += 3) {
    const part = []; for (const [name, f] of GPU.slice(i, i + 3)) { say(`${rows.length + part.length + 1} of ${GPU.length}, ${name}`); const back = f(); let ms; try { ms = await pace(4); } finally { back?.(); } part.push([name, ms, 0, phone()]); }
    say('the picture as it is'); const now = await pace(4); for (const r of part) { r[2] = (was + now) / 2; rows.push(r); } base.push(was = now);
  }
  return {rows, base};
}

/* ---------- the scenes ---------- */
const jump = id => { devJump(id); views.snap = true; }, near = () => { const x = p.x; return t => { p.x = x + Math.sin(t / 1.3) * 60; }; }; // to and fro where the jump puts her
const walk = () => { devJump('day1'); p.x = CITY; cam = CITY - VIEW.w / 2; views.snap = true; return t => { const way = t / 20 % 2; p.x = CITY + (way < 1 ? way : 2 - way) * (RUINS + 90 - CITY); }; }; // 20 s each way, a little faster than she runs
let spot = null; const boss3 = t => at(FIGHTS.at(-1))(t), again = () => { devJump('day1'); p.x = RUINS; cam = RUINS - VIEW.w / 2; views.snap = true; return t => { p.x = RUINS - 260 + Math.sin(t / 2.2) * 350; }; };
const at = id => () => { jump(id); return near(); }, FIGHTS = JUMPS.filter(j => j.group === 'Fights' && /^boss/.test(j.id)).map(j => j.id);
const line = (name, seconds, begin, lines = 1, o = {}) => ({name, seconds, begin, lines, ...o}), SCENES = [line('walk', 30, walk, 5), ...FIGHTS.map(id => line(id, 12, at(id))), line('red moon', 14, at('red')), line('walk', 10, again)],
  left = (name, how) => line(name, 6, () => { const x = spot ??= p.x; return t => { p.x = x + Math.sin(t / 1.3) * 60; }; }, 1, {how, closer: true}), asIs = () => left('as it is'),
  CLOSER = FIGHTS.length ? [line('its change', 7, () => { spot = null; return boss3(); }, 1, {closer: true}), asIs(), left('3/4 points', smaller(0.866)), left('small canvas', smallCanvas), asIs(), left('no far land', noFar), left('no shadow, mirror', both(noShadows, noMirror)), asIs(), left('no small people', noCards), asIs(), left('no glow', noGlow)] : []; // o: finger = ask for one, how = a part left out, twice = draw every picture twice
const plain = () => line('walk', 9, again), finger = () => line('finger', 9, again, 1, {finger: true}), few = begin => line('1/4 points', 9, begin, 1, {how: smaller(0.5)}), twice = begin => line('double', 9, begin, 1, {twice: true});
const WHY = [line('start', 18, walk, 2), finger(), plain(), finger(), plain(), few(again), twice(again), line('not drawn', 9, again, 1, {how: ours}), plain(), few(again), twice(again), line('last boss', 9, boss3), few(boss3), twice(boss3)];

/* ---------- what plays by itself ---------- */
// Watches the running game until over() says so and answers the pictures of every second, the longest stop in ms and when it came. tend: what has to be done meanwhile.
async function watch(name, over, most, tend = () => {}) {
  const begun = await next(), first = window.painted, seconds = [], works = []; let last = begun, from = begun, was = first, seen = first, shown = begun, stop = 0, when = 0;
  for (let t = begun; t - begun < most * 1000 && !over(); t = await next()) {
    tend(); last = t; if (window.painted > seen) { if (t - shown > stop) { stop = t - shown; when = (t - begun) / 1000; } seen = window.painted; shown = t; }
    if (t - from >= 1000) { seconds.push(1000 * (window.painted - was) / (t - from)); works.push(window.work); was = window.painted; from = t; }
  }
  if (!seconds.length) { seconds.push(1000 * (seen - first) / Math.max(1, last - begun)); works.push(window.work); } const low = Math.min(...seconds); return {name, fps: 1000 * (seen - first) / Math.max(1, last - begun), low, at: seconds.indexOf(low), stop, when, work: Math.max(...works), step: quality.steady ? 's' : quality.level, phone: phone(), seconds: seconds.map(Math.round)};
}
// The jump leads to the last hit of the last fight, so the port, the ship, the troops that go aboard and the flight run as they do in the game. Sella is put on the deck, with E held and the musician free.
async function film(quick, say) {
  const rows = [], add = async (name, ...o) => { say(name); rows.push(await watch(name, ...o)); }; menu.open('title'); await add('title', () => false, 15 * quick); let here = !intro.wanted(); if (!here) { bringOpening().then(() => { here = true; }); await add('band comes', () => here, 60); }
  menu.close(); for (const turn of ['opening', 'opening again']) { reset(); state = 'play'; views.snap = true; window.showOpening(); if (!intro.on) break; await add(turn, () => !intro.on, 120 * quick); }
  if (!JUMPS.some(j => j.id === 'ending')) return rows;
  devJump('ending'); views.snap = true; const hold = () => { p.hp = K.maxHp; }; await add('ship comes', () => gate?.open, 60 * quick, hold);
  held.add('KeyE'); if (mate) mate.free ??= 99; await add('goes aboard', () => state !== 'play', 15 * quick, () => { hold(); if (state === 'play') { p.x = gate.x; if (Math.abs(p.y - gate.y) > 5) Object.assign(p, {y: gate.y - 1, vy: 0}); } }); held.clear();
  if (state === 'ending') await add('flight', () => state !== 'ending', 70 * quick); return rows;
}

/* ---------- the test ---------- */
const table = rows => rows.map(([n, ms, b, j]) => `${n.padEnd(23)}${num(ms)}  ${(ms - b >= 0 ? '+' : '-') + Math.abs(ms - b).toFixed(1).padStart(4)}  ${num(j)}`);
export async function speedtest(quick = 1, what = /speed=(\w+)/.exec(location.search)?.[1]) { // quick: a shorter one, for our own tests
  const parts = what === 'parts', why = what === 'why', scenes = why ? WHY : [...SCENES, ...CLOSER], box = document.createElement('div'), say = s => { box.textContent = s; }, please = 'Speed test, 3 minutes. Please leave the phone alone.\n'; box.style.cssText = 'position:fixed;left:50%;top:8px;transform:translateX(-50%);z-index:99;background:#0b1622e6;color:#fff;font:600 13px/1.4 "Nunito Sans",system-ui,sans-serif;padding:8px 14px;border-radius:9px;white-space:pre;text-align:center'; document.body.append(box);
  const start = document.createElement('button'); start.textContent = 'Start the speed test'; start.style.cssText = 'display:block;margin:8px auto 2px;padding:9px 18px;border:0;border-radius:8px;background:#ffc93c;color:#13202c;font:inherit'; say('Hold the phone sideways, without screen recording.\nThe game plays by itself for 3 minutes.'); box.append(start); await new Promise(ok => start.addEventListener('click', ok, {once: true})); try { await navigator.wakeLock?.request('screen'); } catch {} // so that the phone doesn't go to sleep: nobody touches it
  window.save?.leave(); /* a game begun before stays saved as it was */ window.menu.close(); fps.show(false); hour = null; state = 'play'; const L = [], M = [], log = [], timed = [];
  // 1: the game as it is
  if (what === 'gpu') {
    window.auto = false; const {rows, base} = await chip(quick, s => say(please + s)), half = Math.ceil(rows.length / 2), t = table(rows); timed.push(...rows); L.push(`as it is: ${base.map(v => v.toFixed(0)).join(' ')} ms`, '', '                          ms      +  phone', ...t.slice(0, half)); M.push('                          ms      +  phone', ...t.slice(half));
  } else if (what === 'film') {
    window.auto = true; const rows = await film(quick, name => say(please + name)); document.getElementById('panel').hidden = true; log.push(...rows.map(r => ({...r, film: true})));
    L.push('              fps low at s   stop at s  ours step', ...rows.map(r => `${r.name.padEnd(14)}${String(Math.round(r.fps)).padStart(3)}${String(Math.round(r.low)).padStart(4)}${String(r.at).padStart(5)}${String(Math.round(r.stop)).padStart(7)}${r.when.toFixed(0).padStart(5)}${num(r.work)}    ${r.step}`)); M.push('pictures in each second:', ...rows.flatMap(r => ['', r.name, ...r.seconds.join(' ').match(/.{1,44}(?: |$)/g) || []]));
  } else if (!parts) {
    window.auto = true; const set = quality.set; let n = 0; for (const {name, seconds, begin, lines, finger, how, twice, closer} of scenes) {
      if (why && n === 1) { quality.set(quality.most); quality.set = () => {}; } // from here on the same picture
      if (closer && quality.set === set) { quality.set(quality.most); quality.set = () => {}; window.cap = 60; }
      box.style.fontSize = finger || n && scenes[n - 1].finger ? '20px' : '13px'; say(finger ? 'NOW: put a finger on the picture\nand keep moving it in small circles.' : n && scenes[n - 1].finger ? 'Let go now. Please leave the phone alone.' : `${please}${n + 1} of ${scenes.length}, ${name}${why && !n ? '\nIn 20 seconds it asks for your finger.' : ''}`); n++;
      let down = false; const press = () => { down = true; }; if (finger) { addEventListener('pointerdown', press, {capture: true}); addEventListener('pointermove', press, {capture: true}); }
      const move = begin(), back = how?.(), rest = Math.min(1500, 1500 * quick * 4), length = seconds * quick * 1000 / lines; let begun = await next(), from = null, second, sat, was, low = 1e9, last = begun, gaps = []; const asked = begun; // the jump there isn't part of the game: the first second and a half doesn't count
      for (let t = begun, row = 0; row < lines; t = await next()) {
        alive(); window.cap = why || closer ? 60 : window.cap; move((t - asked) / 1000); if (finger && !down && t - asked < 20000 * quick) { begun = last = t; continue; } if (twice) draw3(0, false); if (from === null) { if (t - begun < rest) { last = t; continue; } from = second = t; sat = was = window.painted; }
        if (t > last) gaps.push(t - last); last = t; if (t - second >= 1000) { low = Math.min(low, 1000 * (window.painted - sat) / (t - second)); second = t; sat = window.painted; }
        if (t - from >= length) { const f = 1000 * (window.painted - was) / (t - from); gaps.sort((a, b) => a - b); log.push({closer, name: finger && !down ? 'no finger' : name, fps: f, low: Math.min(low, f), step: quality.steady ? 's' : quality.level, late: 100 * gaps.filter(g => g > 25).length / gaps.length, beat: gaps[gaps.length >> 1], work: window.work, phone: phone()}); row++; from = second = last = await next(); sat = was = window.painted; low = 1e9; gaps = []; }
      }
      back?.(); removeEventListener('pointerdown', press, {capture: true}); removeEventListener('pointermove', press, {capture: true});
    }
    quality.set = set; box.style.fontSize = '13px'; const game = log.filter(l => !l.closer), all = game.reduce((a, l) => a + l.fps, 0) / game.length; L.push(`game: ${all.toFixed(0)} fps, worst second ${Math.min(...game.map(l => l.low)).toFixed(0)}`, '', `            fps low step ours phone${why ? '  late  beat' : ''}`, ...game.map(l => `${l.name.padEnd(11)}${String(Math.round(l.fps)).padStart(4)}${String(Math.round(l.low)).padStart(4)}   ${l.step}${num(l.work)}${num(l.phone)}${why ? `${String(Math.round(l.late)).padStart(5)}%${l.beat.toFixed(1).padStart(6)}` : ''}`));
  }
  // 2: what the last part of the boss fight is held back by, or how long one picture takes
  window.auto = false; quality.set(1); const closer = log.filter(l => l.closer);
  if (closer.length) M.push('the last boss, left out:', '', '                   fps low phone', ...closer.map(l => `${l.name.padEnd(18)}${String(Math.round(l.fps)).padStart(4)}${String(Math.round(l.low)).padStart(4)}${num(l.phone)}`));
  if (parts) {
    walk(); hour = ['day', 20]; await enough(quick); const rows = []; let before = await measure(2.4 * quick), k = 0;
    for (const [name, f] of PARTS) { say(`${please}${++k} of ${PARTS.length}, ${name}`); const back = f(); let ms; try { ms = await measure(2.4 * quick); } finally { back?.(); } const j = phone(), after = await measure(2.4 * quick); rows.push([name, ms, (before + after) / 2, j]); before = after; }
    M.push(`one picture at the ruins: ${(rows.reduce((a, r) => a + r[2], 0) / rows.length).toFixed(1)} ms`, '', '                          ms      +  phone', ...table(rows)); timed.push(...rows);
  }
  hour = null; L.unshift(`iOS ${/OS (\d+[_\d]*)/.exec(navigator.userAgent)?.[1] || '?'}  ${Q.renderer.domElement.width}x${Q.renderer.domElement.height}`);
  window.speed = {log, timed, many, text: [...L, '', ...M].join('\n')}; box.remove(); const out = document.createElement('div'); out.id = 'speed'; out.style.cssText = 'position:fixed;inset:0;height:100dvh;box-sizing:border-box;z-index:99;background:#0b1622;color:#fff;display:flex;gap:4vw;justify-content:center;align-items:flex-start;padding:6px max(10px,env(safe-area-inset-left));overflow:auto;white-space:pre;-webkit-user-select:text;user-select:text';
  const left = document.createElement('div'), right = document.createElement('div'); left.textContent = L.join('\n'); right.textContent = 'DONE. Please send a screenshot of this.\n\n' + M.join('\n'); out.append(left, right); document.body.append(out); const fit = () => { out.style.font = `600 ${Math.min(12, (out.clientHeight - 12) / (L.length + 0.5) / 1.25)}px/1.25 ui-monospace,Menlo,monospace`; }; fit(); addEventListener('resize', fit); document.getElementById('touch')?.style.setProperty('display', 'none');
}
