// The speed test for a phone: open the game with ?speed at the end of its address. First the real game runs by itself for a minute and a half, to and fro between the city and the first glasshouse, with the steps the game takes by itself when it is slow. Then parts of the picture are left out one after the other. The table fits one screenshot, to be sent back.
// It exists because no computer can stand in for a warm iPhone: the timings on a Mac promised 30 pictures a second twice, and the phone showed 19 (Arnaud's recordings of 26 December 2026). Not in the private pages (tools/build.js: ONLY_WEB).
//   fps: pictures a second; low: the worst second; step: how simple the picture was, 0 to 2, s: the steady 30; phone: how long a fixed little job takes, so it shows when the phone slows itself down.
//   ms: from here on 3 or more pictures (`many`, as many as take about 45 ms) are drawn for each one the screen shows, so the pace of the screen doesn't hide what there is to spare, and nothing waits for the graphics chip, which would let it doze. +: more than with everything, measured before and after.
// The clock of Safari has steps of 1 ms: a job of less than about 3 ms can't be timed, and its best time is never taken for less than 2 (the first version called a cold phone slow for this reason).
import {debug as Q, draw3, views, quality} from './view/view.js';
import {drawHud} from './view/hud.js';

const S = Q.screen, CITY = -100, RUINS = 1830, PLAY = 90, PIECE = 6; let many = 3;
const next = () => new Promise(requestAnimationFrame), num = v => v.toFixed(1).padStart(5);
function phone() { let x = 1.1; const l = new Float64Array(256), t = performance.now(); for (let i = 0; i < 400000; i++) { x = Math.sin(x + i) * 1.3 + l[i & 255] * 0.1; l[(i * 7) & 255] = x; } window.probed = x; return Math.max(2, performance.now() - t); }

/* ---------- the parts of a picture ---------- */
const hide = test => { const l = []; Q.scene.traverse(o => { if ((o.isMesh || o.isPoints || o.isSprite) && test(o)) { l.push([o, o.layers.mask]); o.layers.mask = 0; } }); return () => { for (const [o, m] of l) o.layers.mask = m; }; };
const smaller = k => () => { const w = S.w, h = S.h; S.size(w * k | 0, h * k | 0); return () => S.size(w, h); }, noMirror = () => { const was = S.before; S.before = () => false; return () => { S.before = was; }; }, noShadows = () => { S.keepShadows = true; return () => { S.keepShadows = false; }; };
const both = (...l) => () => { const back = l.map(f => f()); return () => { for (const f of back.reverse()) f?.(); }; }, noFar = () => { const B = Q.backdrop; if (!B) return; const was = B.every; B.every = 1e9; return () => { B.every = was; }; };
const isGrass = o => !!o.geometry?.attributes.spot, isCard = o => o.geometry?.isInstancedBufferGeometry && !isGrass(o), grassOf = () => { const l = []; Q.scene.traverse(o => { if (o.isMesh && isGrass(o)) l.push(o); }); return l; };
const flat = new Map(), plainGrass = () => { const l = grassOf().map(o => [o, o.material]); for (const [o, m] of l) { let q = flat.get(m); if (!q) { flat.set(m, q = m.clone()); q.customProgramCacheKey = () => m.customProgramCacheKey() + 'flat'; q.onBeforeCompile = (a, r) => { m.onBeforeCompile(a, r); a.fragmentShader = 'varying vec3 vG;varying float vT;void main(){gl_FragColor=vec4(vG*mix(.42,1.38,vT),1.);}'; }; } o.material = q; } return () => { for (const [o, m] of l) o.material = m; }; };
const halfGrass = () => { const l = grassOf().map(o => [o.geometry, o.geometry.instanceCount]); for (const [g, n] of l) g.instanceCount = n >> 1; return () => { for (const [g, n] of l) g.instanceCount = n; }; };
const PARTS = [
  ['no grass', () => hide(isGrass)], ['half of the grass', halfGrass], ['grass without light', plainGrass], ['no bodies', () => hide(o => o.isSkinnedMesh)], ['no small cards, sparks', () => hide(isCard)], ['edges not smoothed', () => { const n = S.samples; S.antialias(0); return () => S.antialias(n); }],
  ['no shadows, no mirror', both(noShadows, noMirror)], ['no far land', noFar], ['1/4 of the points', smaller(0.5)], ['no plants', () => hide(o => o.isInstancedMesh)], ['no buildings', () => hide(o => !o.isInstancedMesh && !o.isSkinnedMesh && !o.geometry?.isInstancedBufferGeometry && o !== Q.sky3?.mesh)],
  ['our code only', () => { const R = Q.renderer, was = R.render; R.render = () => {}; return () => { R.render = was; }; }]
];
const alive = () => { p.hp = K.maxHp; state = 'play'; };
async function measure(seconds) { // ms for one picture
  const go = () => { for (let i = 0; i < many; i++) { alive(); p.x = RUINS + Math.sin(performance.now() / 2600) * 90; step(STEP); draw3(1 / 60, false); drawHud(true); } }; for (let i = 0; i < 8; i += 24 / many) { await next(); go(); }
  const from = await next(); let t = from, n = 0; while (t - from < seconds * 1000) { go(); n += many; t = await next(); } return (t - from) / n;
}

/* ---------- the test ---------- */
export async function speedtest(quick = 1) { // quick: a shorter one, for our own tests
  const box = document.createElement('div'), say = s => { box.textContent = s; }; box.style.cssText = 'position:fixed;left:50%;top:8px;transform:translateX(-50%);z-index:99;background:#0b1622e6;color:#fff;font:600 13px/1.4 "Nunito Sans",system-ui,sans-serif;padding:8px 14px;border-radius:9px;white-space:pre;text-align:center'; document.body.append(box);
  const start = document.createElement('button'); start.textContent = 'Start the speed test'; start.style.cssText = 'display:block;margin:8px auto 2px;padding:9px 18px;border:0;border-radius:8px;background:#ffc93c;color:#13202c;font:inherit'; say('Hold the phone sideways, without screen recording.\nThe game plays by itself for 3 minutes.'); box.append(start); await new Promise(ok => start.addEventListener('click', ok, {once: true})); try { await navigator.wakeLock?.request('screen'); } catch {} // so that the phone doesn't go to sleep: nobody touches it
  window.menu.close(); fps.show(false); devJump('day1'); p.x = CITY; cam = CITY - VIEW.w / 2; state = 'play'; views.snap = true; window.auto = true;
  // 1: the game as it is
  const log = [], length = PLAY * quick * 1000, begun = await next(); let from = begun, second = begun, at = window.painted, sat = at, low = 1e9, last = begun, best = 1e9;
  for (let t = begun; t - begun < length; t = await next()) {
    alive(); const way = (t - begun) / 1000 / (20 * quick) % 2; p.x = CITY + (way < 1 ? way : 2 - way) * (RUINS + 90 - CITY); // 20 s each way, a little faster than she runs
    if (t - second >= 1000) { low = Math.min(low, 1000 * (window.painted - sat) / (t - second)); second = t; sat = window.painted; }
    if (t - from >= PIECE * quick * 1000) { const f = 1000 * (window.painted - at) / (t - from), j = phone(); best = Math.min(best, j); log.push({s: Math.round((t - begun) / 1000), fps: f, low: Math.min(low, f), step: quality.steady ? 's' : quality.level, phone: j, work: window.work}); say(`Speed test, 3 minutes. Please leave the phone alone.\nStep 1 of 2: the game as it is, ${Math.round((t - begun) / 1000)} of ${Math.round(length / 1000)} s`); from = second = await next(); at = sat = window.painted; low = 1e9; }
  }
  // 2: what each part takes
  window.auto = false; quality.set(1); const rows = [], state3 = []; many = 3; many = Math.min(16, Math.max(3, Math.ceil(45 / await measure(1.2 * quick)))); many = Math.min(16, Math.max(many, Math.ceil(45 / await measure(0.8 * quick)))); // twice: the first time a quick device shows only the pace of its screen
  let before = await measure(2.4 * quick), k = 0; state3.push(phone());
  for (const [name, f] of PARTS) { say(`Speed test, 3 minutes. Please leave the phone alone.\nStep 2 of 2: ${++k} of ${PARTS.length}, ${name}`); const back = f(); let ms; try { ms = await measure(2.4 * quick); } finally { back?.(); } const j = phone(), after = await measure(2.4 * quick); rows.push([name, ms, (before + after) / 2, j]); before = after; }
  const OS = /OS (\d+[_\d]*)/.exec(navigator.userAgent)?.[1] || '?', all = log.reduce((a, l) => a + l.fps, 0) / log.length, base = rows.reduce((a, r) => a + r[2], 0) / rows.length, half = Math.ceil(log.length / 2);
  const line = l => l ? `${String(l.s).padStart(3)}${String(Math.round(l.fps)).padStart(4)}${String(Math.round(l.low)).padStart(4)}   ${l.step}${num(l.work)}${num(l.phone)}` : '', L = [`iOS ${OS}  ${Q.renderer.domElement.width}x${Q.renderer.domElement.height}`, `game: ${all.toFixed(0)} fps, worst second ${Math.min(...log.map(l => l.low)).toFixed(0)}`, '', '  s fps low step ours phone', ...log.map(line)];
  const M = [`one picture at the ruins: ${base.toFixed(1)} ms`, '', '                          ms      +  phone', ...rows.map(([n, ms, b, j]) => `${n.padEnd(23)}${num(ms)}  ${(ms - b >= 0 ? '+' : '-') + Math.abs(ms - b).toFixed(1).padStart(4)}  ${num(j)}`)];
  window.speed = {log, rows, base, many, text: [...L, '', ...M].join('\n')}; box.remove(); const out = document.createElement('div'); out.id = 'speed'; out.style.cssText = 'position:fixed;inset:0;height:100dvh;box-sizing:border-box;z-index:99;background:#0b1622;color:#fff;display:flex;gap:4vw;justify-content:center;align-items:flex-start;padding:6px max(10px,env(safe-area-inset-left));overflow:auto;white-space:pre;-webkit-user-select:text;user-select:text';
  const left = document.createElement('div'), right = document.createElement('div'); left.textContent = L.join('\n'); right.textContent = 'DONE. Please send a screenshot of this.\n\n' + M.join('\n'); out.append(left, right); document.body.append(out); const fit = () => { out.style.font = `600 ${Math.min(12, (out.clientHeight - 12) / (L.length + 0.5) / 1.25)}px/1.25 ui-monospace,Menlo,monospace`; }; fit(); addEventListener('resize', fit); document.getElementById('touch')?.style.setProperty('display', 'none');
}
