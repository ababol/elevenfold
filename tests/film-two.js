// Films two connected players: two real browsers, a real WebRTC line, and keys pressed as on a keyboard. The clock of both is slowed down, because a computer without a graphics card draws slowly; the film then runs at the real speed.
//   PEER=node_modules/peer node tests/film-two.js build/01 lift [out=films] [fps=20] [only=stills]      moments: tests/film-moments.js
// Makes NAME-wide.mp4 (side by side) and NAME-tall.mp4 (one above the other, for a phone held upright).
'use strict';
const fs = require('fs'), path = require('path'), {tape, both: pair} = require('./film-tape.js'), {duo, sleep} = require('./duo.js'), MOMENTS = require('./film-moments.js');
const [dir, name, ...rest] = process.argv.slice(2), opt = Object.fromEntries(rest.map(a => a.split('='))), out = path.resolve(opt.out || 'films'), FPS = +(opt.fps || 20), M = MOMENTS[name], [W, H] = [800, 450]; fs.mkdirSync(out, {recursive: true});
// In the page: keys, waiting, and one picture with the words of the moment in it. An actor is a generator: it yields seconds to wait, or a question to wait for.
const ACTOR = `window.film = (() => { const key = (type, code) => dispatchEvent(new KeyboardEvent(type, {code, key: {Escape: 'Escape'}[code] || '', bubbles: true, cancelable: true}));
  const k = {down: c => key('keydown', c), up: c => key('keyup', c), tap: c => { key('keydown', c); key('keyup', c); }, *hold(c, s) { k.down(c); yield s; k.up(c); }, *walk(x, near = 8) { const c = x > p.x ? 'KeyD' : 'KeyA', s = Math.sign(x - p.x); if (Math.abs(x - p.x) > near) { k.down(c); yield () => (x - p.x) * s <= near; k.up(c); } yield 0.25; }, *pay(n) { for (let i = 0; i < n; i++) { k.tap('KeyE'); yield 0.14; } yield 0.5; }, *shoot(c) { k.down(c); yield 0.12; k.up(c); yield 0.3; }, *jump() { k.tap('KeyW'); yield 0.3; }, say(t) { words = t; saidAt = T; }}; let words = '', saidAt = 0, T = 0, act = null, wait = 0, big, G;
  return {k, start(f) { act = f(k); wait = 0; }, get done() { return !act; }, go(dt) { T += dt; let n = 0; while (act && n++ < 20) { if (typeof wait === 'function' ? !wait() : (wait -= dt) > 0) break; const r = act.next(); if (r.done) { act = null; break; } wait = r.value; dt = 0; } },
    async shot(dt, W, H, tag, colour, still) { const hud = await import('/view/hud.js'), V = await import('/view/view.js'); draw3(dt, false); drawHud(true); hud.drawElf(V.elf()); if (still) return ''; big ||= Object.assign(document.createElement('canvas'), {width: W, height: H}); G ||= big.getContext('2d'); G.drawImage(document.getElementById('c'), 0, 0, W, H); G.globalAlpha = 1 - (views.white || 0); G.drawImage(document.getElementById('hud'), 0, 0, W, H); G.globalAlpha = 1;
      G.font = '800 15px "Nunito Sans", system-ui, sans-serif'; const w = G.measureText(tag).width; G.fillStyle = colour; G.beginPath(); G.roundRect(12, H - 36, w + 20, 25, 12); G.fill(); G.fillStyle = '#101c28'; G.textAlign = 'left'; G.fillText(tag, 22, H - 18);
      if (words && T - saidAt < 4.2) { G.font = '800 19px "Nunito Sans", system-ui, sans-serif'; const t = G.measureText(words).width, x = Math.max(w + 48, (W - t) / 2 - 14); G.fillStyle = 'rgba(12,24,34,.84)'; G.beginPath(); G.roundRect(x, H - 45, t + 28, 35, 10); G.fill(); G.fillStyle = '#fff6dc'; G.fillText(words, x + 14, H - 21); }
      return big.toDataURL('image/jpeg', 0.93).slice(23); }}; })(); document.querySelectorAll('#game > *').forEach(q => { if (!/^(c|hud|panel)$/.test(q.id)) q.style.display = 'none'; });`;
(async () => {
  const {A, B, bad, invite, join, close} = await duo(dir, {jump: M.setup ? 'film' : M.jump || '', size: [W, H], phoneB: !!M.phone, more: `${M.setup ? `JUMPS.push({group: 'Film', id: 'film', name: 'Film', day: 2, town: 1, x: 60, ...${JSON.stringify(M.scene || {})}, more() { ${M.setup} }});` : ''} 0`}), both = [A, B], t0 = Date.now();
  await A.evaluate(() => { coop.seed = 7; }); await invite(); for (const q of both) await q.evaluate(async () => { const V = await import('/view/view.js'); await V.rest.catch(() => {}); }); await join(); await B.evaluate(async () => { const V = await import('/view/view.js'); await V.rest.catch(() => {}); });
  await Promise.all(both.map((q, i) => q.evaluate(([code, i]) => { (0, eval)(code); window.CLOCK = performance.now(); quality.set(2); }, [ACTOR, i])));
  // Both pages stop their own beat (CLOCK) and go on in step with the film.
  const step = async () => { await Promise.all(both.map(q => q.evaluate(d => { CLOCK += d * 1000; film.go(d); coop.frame(d); }, 1 / FPS))); await sleep(0.004); };
  for (let i = 0; i < 6; i++) { await step(); await Promise.all(both.map(q => q.evaluate(() => { views.snap = true; draw3(0.3, false); }))); } await sleep(1.5); await Promise.all(both.map(q => q.evaluate(() => { for (let i = 0; i < 3; i++) draw3(0.3, false); }))); // people, gear and light have come
  if (M.roll) for (let i = 0; i < 3000 && !await A.evaluate(c => !!(0, eval)(c), M.roll); i++) await step();
  await Promise.all(both.map((q, i) => q.evaluate(f => film.start((0, eval)(`(${f})`)), String([M.a, M.b][i] || function* () {}).replace(/^\*?\w*\s*\(/, 'function* (').replace(/^function\*\s*\w*\s*\(/, 'function* ('))));
  const tags = [['Player 1', '#ff8a6c'], ['Player 2', '#5cbcff']];
  const raw = [0, 1].map(i => path.join(out, `.${name}-${i}.mp4`)), tapes = opt.only ? null : raw.map(f => tape(f, FPS)); let n = 0, tail = 0; const most = (M.most || 30) * FPS;
  for (; n < most; n++) {
    await step(); const still = opt.only && n % (FPS * +(opt.every || 2)) !== 0; const pics = still ? null : await Promise.all(both.map((q, i) => q.evaluate(([d, W, H, t, c]) => film.shot(d, W, H, t, c), [1 / FPS, W, H, ...tags[i]])));
    if (pics) pics.forEach((s, i) => { const b = Buffer.from(s, 'base64'); if (tapes) tapes[i].put(b); else fs.writeFileSync(path.join(out, `${name}-${String(n / FPS).padStart(4, '0')}-${i}.jpg`), b); });
    if (await A.evaluate(() => state === 'dead')) break; if (!tail && await A.evaluate(() => film.done) && await B.evaluate(() => film.done)) tail = n; if (tail && n - tail > FPS * (M.tail ?? 1.5)) break;
  }
  const facts = await Promise.all(both.map(q => q.evaluate(ask => ({mark: JSON.stringify([state, two.kits.map(b => [Math.round(b.p.x), b.p.hp])]), drifts: window.drifts || 0, ask: ask ? (0, eval)(ask) : ''}), M.ask || ''))); console.log(name, (n / FPS).toFixed(1) + ' s of film in', Math.round((Date.now() - t0) / 1000) + ' s', JSON.stringify(facts), bad.length ? 'ERRORS ' + bad.length : '');
  if (tapes) { await Promise.all(tapes.map(t => t.end())); await pair(raw, out, name); }
  await close(); process.exit(facts.some(f => f.drifts) || bad.length ? 1 : 0);
})().catch(e => { console.log('FAILED', name, e.message.slice(0, 900)); process.exit(1); });
