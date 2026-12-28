// Times one fight in the REAL level at 2560x1440 with the best quality: 60 steps and 60 pictures per second of play, each picture waited for (one pixel is read back), so a number here is rules + drawing orders + graphics card together.
//   node speed.js TESTS BUILD PLAY.js,SCENES.js NAME     first today's fight of the same part as a comparison, then NAME, in the same page
'use strict';
const fs = require('fs'), path = require('path'), [, , TESTS, DIR, FILE, NAME] = process.argv, {open} = require(path.join(path.resolve(TESTS), 'browser.js'));
(async () => {
  const {page, bad, close} = await open(path.resolve(DIR), {size: '2560x1440'}); page.setDefaultTimeout(0); await page.evaluate(() => V.quality.set(0));
  for (const f of FILE.split(',')) if (fs.existsSync(f)) await page.addScriptTag({content: fs.readFileSync(f, 'utf8')});
  const got = await page.evaluate(async name => {
    const c = document.getElementById('c'), gl = c.getContext('webgl2'), px = new Uint8Array(4); let calls = 0, tris = 0;
    const T = Object.getPrototypeOf(gl), wrap = (k, n, times) => { const f = T[k]; gl[k] = function (...a) { calls++; if (a[0] === 4) tris += a[n] / 3 * (times ? a[times] : 1); return f.apply(this, a); }; }; wrap('drawElements', 1); wrap('drawArrays', 2); wrap('drawElementsInstanced', 1, 4); wrap('drawArraysInstanced', 2, 3);
    const now = () => { const k = CLOCK; CLOCK = null; const t = performance.now(); CLOCK = k; return t; };
    const play = async (label, S, most) => {
      window.CLOCK = CLOCK ?? 1e6; seed(7); shake = 0; freeze = 0; menu.close(); state = 'ready'; reset(); state = 'play'; views.snap = true; devJump(S.jump); S.start?.(); const draw = () => { CLOCK += 1000 / 60; V.draw3(1 / 60, false); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); };
      for (let i = 0; i < 90; i++) { S.hold?.(); draw(); } const L = []; let C = 0, D = 0;
      for (let i = 0, u = 0; u < most; i++, u = i / 60) { const t = now(); calls = 0; tris = 0; for (let k = 0; k < Math.round(1 / 60 / STEP); k++) { S.step?.(u, STEP); freeze = 0; step(STEP); } if (state !== 'play') break; draw(); L.push({ms: now() - t, u, mode: boss.mode}); C = Math.max(C, calls); D = Math.max(D, tris); if (S.until?.()) break; if (i % 60 === 59) await new Promise(r => setTimeout(r, 0)); }
      const s = L.map(q => q.ms).sort((a, b) => a - b), at = f => s[Math.min(s.length - 1, Math.floor(s.length * f))].toFixed(1), w = [...L].sort((a, b) => b.ms - a.ms).slice(0, 3), over = L.filter(q => q.ms > 16.7).length;
      return `${label}: middle ${at(0.5)} ms, slowest 1 of 100 ${at(0.99)} ms, over 16.7 ms ${over} of ${L.length}, worst ${w.map(q => `${q.ms.toFixed(1)} ms at ${q.u.toFixed(1)} s ${q.mode}`).join(', ')}, most drawing orders ${C}, most triangles ${Math.round(D)}`;
    };
    const S = SCENES[name], part = +S.jump.slice(4), old = {jump: S.jump, start() { (part === 2 ? SECOND : THIRD).kind = ''; }, step() { p.hp = K.maxHp; mobs = []; }};
    return [`steps in a picture: ${1 / 60 / STEP}`, await play("today's part " + part, old, 9), await play(name, S, S.seconds)].join('\n');
  }, NAME);
  console.log(got + '\n' + (bad.length ? [...new Set(bad)].slice(0, 6).join('\n') : 'no errors')); await close();
})().catch(e => { console.error('FAILED', String(e.message).slice(0, 1500)); process.exit(1); });
