// Do two builds of a level look the same?  node tests/same-pictures.js OLD NEW [part=0 of=1] [out=/tmp/same-pictures]
// Every scene of the developer menu and a few moments that only level 1 has, with the same random numbers. It compares every pixel (up to 0.2% may differ: that much two runs of the same build differ, from the order in which files arrive) and writes the pairs that differ into out.
'use strict';
const fs = require('fs'), path = require('path'), {open} = require('./browser.js'), [, , OLD, NEW, ...rest] = process.argv, a = Object.fromEntries(rest.map(x => x.split('='))), part = +(a.part || 0), of = +(a.of || 1), out = a.out || '/tmp/same-pictures';
(async () => {
  fs.mkdirSync(out, {recursive: true}); const two = await Promise.all([OLD, NEW].map(f => open(path.resolve(f), {size: a.size || '640x360'})));
  await Promise.all(two.map(t => t.page.evaluate(phone => { V.quality.set(3); if (!phone && V.debug.screen) V.debug.screen.turns = 1; /* mirror and shadows new in every picture, otherwise the mirror shows an earlier moment */ }, process.env.PHONE === '1'))); const ids = await two[0].page.evaluate(() => JUMPS.map(j => j.id)), jobs = [...ids.flatMap(id => [[id, 0.5], [id, 5]]), ...ids.filter(id => /boss|end|port/.test(id)).flatMap(id => [[id, 11], [id, 18]]), ['', 0]].filter((_, i) => i % of === part); let differ = 0;
  for (const [id, seconds] of jobs) {
    const shots = await Promise.all(two.map(({page}) => page.evaluate(([id, seconds]) => {
      const dice = Math.random, draw = (...a) => { Math.random = () => 0.5; try { draw3(...a); } finally { Math.random = dice; } }; // no chance in the picture itself: when somebody blinks depends on when files arrived, and it must not change what the rules draw next
      window.CLOCK = (window.ROUND = (window.ROUND || 9) + 1) * 1e5; /* always later than the scene before: what is renewed only every so often would otherwise stay as it was there */ if (V.debug.screen) { V.debug.screen.turn = 0; V.debug.screen.fresh = true; } /* mirror and shadows take turns: both sides begin with the same */ seed(7); shake = 0; freeze = 0; if (id) { menu.close(); state = 'ready'; reset(); state = 'play'; devJump(id); views.snap = true; for (let i = 0; i < seconds * 120; i++) { if (i % 90 === 0) press(['ArrowRight', 'KeyW', 'ArrowLeft', 'ArrowUp'][i / 90 % 4]); if (p.hp !== undefined) p.hp = Math.max(p.hp, 3); step(STEP); CLOCK += 1000 / 120; if (i % 60 === 59) draw(0.5, false); } } else menu.open('title');
      const n = 3; for (let i = 0; i < n; i++) { CLOCK += 30; draw(0.03, !id); } HUD.drawHud?.(!!id);
      const c = document.getElementById('c'), h = document.getElementById('hud'), o = document.createElement('canvas'); o.width = c.width; o.height = c.height; const g = o.getContext('2d', {willReadFrequently: true}); g.drawImage(c, 0, 0); g.drawImage(h, 0, 0, o.width, o.height); const d = g.getImageData(0, 0, o.width, o.height).data; window.SHOT0 = o;
      let s = ''; for (let i = 0; i < d.length; i += 32768) s += String.fromCharCode(...d.subarray(i, i + 32768)); return [btoa(s), o.width, state, boss.mode, mobs.length, V.debug.renderer.info.render.triangles];
    }, [id, seconds]).then(r => r)));
    const [x, y] = shots.map(s => Buffer.from(s[0], 'base64')); let n = 0, most = 0; for (let i = 0; i < x.length; i++) { const k = Math.abs(x[i] - y[i]); if (k > 2) n++; if (k > most) most = k; }
    const name = `${id || 'title'}-${seconds}`, same = n < x.length * 0.002 && x.length === y.length; if (!same) differ++; console.log(same ? 'same     ' : 'DIFFERENT', name, shots[0].slice(1).join(' '), same && !n ? '' : `| ${shots[1].slice(1).join(' ')} | ${(100 * n / x.length).toFixed(3)}% of the picture, at most ${most}`);
    if (!same || a.keep) for (const [k, t] of two.entries()) fs.writeFileSync(path.join(out, `${name}-${k ? 'new' : 'old'}.jpg`), Buffer.from((await t.page.evaluate(() => SHOT0.toDataURL('image/jpeg', 0.9))).split(',')[1], 'base64'));
  }
  for (const [k, t] of two.entries()) { console.log(k ? 'new:' : 'old:', t.bad.length, 'errors', t.bad.slice(0, 3).join(' | ')); if (k && t.bad.length > two[0].bad.length) differ++; await t.close(); }
  console.log(differ ? `${differ} DIFFERENT` : 'PICTURES THE SAME'); process.exit(differ ? 1 : 0);
})().catch(e => { console.log('FAILED', e.message.slice(0, 1500)); process.exit(1); });
