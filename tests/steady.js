// The light may not turn while somebody walks: the sun stands where the hour says, whatever the place.   node tests/steady.js build/NN [step=2]
// Walks the whole road at five hours without letting time pass, and says where the light turns or its strength changes most from one step to the next.
'use strict';
const path = require('path'), {open} = require('./browser.js'), [, , DIR, ...rest] = process.argv, a = Object.fromEntries(rest.map(x => x.split('=')));
(async () => {
  const {page, bad, close} = await open(path.resolve(DIR), {size: '160x90'});
  const out = await page.evaluate(async by => {
    const {shared} = await import('/view/mat.js'), all = [], hours = {morning: ['day', 12], noon: ['day', TUNE.day / 2], evening: ['day', TUNE.day - 2], dusk: ['dusk', TUNE.dusk / 2], night: ['night', 40]};
    menu.close(); state = 'ready'; reset(); state = 'play'; window.CLOCK = 1e6; V.debug.screen.render = () => {}; /* only the light counts here, no picture is needed */
    for (const [name, [part, t]] of Object.entries(hours)) {
      const row = [], end = Math.min(WORLD.max - 40, boss.x + 60);
      for (let i = 0; i < 3; i++) { Object.assign(clock, {part, t, light: part === 'day' ? 0 : part === 'dusk' ? 1 : 2}); p.x = 100; cam = p.x - VIEW.w / 2; V.views.snap = V.views.fresh = true; CLOCK += 30; V.draw3(0.03, false); } // let the hour settle
      for (let x = 100; x < end; x += by * 20) {
        Object.assign(clock, {part, t, light: part === 'day' ? 0 : part === 'dusk' ? 1 : 2}); p.x = x; cam = x - VIEW.w / 2; V.views.snap = true; CLOCK += 30; V.draw3(0.03, false);
        const d = shared.uSunDir.value, n = V.debug.sun; row.push({m: x / 20, d: [d.x, d.y, d.z], fine: shared.uFine.value, power: n.intensity});
      }
      let turn = [0], power = [0]; for (let i = 1; i < row.length; i++) { const [p0, q] = [row[i - 1], row[i]], dot = p0.d.reduce((s, v, k) => s + v * q.d[k], 0), deg = Math.acos(Math.min(1, dot)) * 180 / Math.PI / by, w = Math.abs(q.power - p0.power) / Math.max(.2, p0.power) / by; if (deg > turn[0]) turn = [deg, q.m]; if (w > power[0]) power = [w, q.m]; }
      all.push({name, turn: turn.map(v => +v.toFixed(2)), power: power.map(v => +v.toFixed(2)), fine: row.filter((_, i) => i % Math.ceil(10 / by) === 0).map(r => r.fine.toFixed(1)).join(' ')});
    } return all;
  }, +(a.step || 2));
  let fail = 0; for (const o of out) { const wrong = o.turn[0] > .5; fail |= wrong; console.log(`${path.basename(DIR)} ${o.name.padEnd(8)} ${wrong ? 'TURNS' : 'steady'} ${o.turn[0]}° a metre${o.turn[1] ? ' at ' + o.turn[1] + ' m' : ''}, sun's strength ${(o.power[0] * 100).toFixed(0)} % a metre${o.power[1] ? ' at ' + o.power[1] + ' m' : ''}   new light every 10 m: ${o.fine}`); }
  if (bad.length) console.log([...new Set(bad)].join('\n')); await close(); process.exit(fail);
})().catch(e => { console.error(e.message); process.exit(1); });
