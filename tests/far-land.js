// Do the far trees move smoothly on a phone while Sella walks?   PHONE=1 node tests/far-land.js build/NN [x=100] [turn=36] [rest=1]   also with ENGINE=webgpu
// The far land is a picture that slides along and is renewed every 16 pictures (core/view/backdrop.js). Here she walks at an even pace, and the part above the road is compared with the picture before, moved to where it fits best.
// A picture in which the far land was renewed may not change much more than those right before and after it. Before 31 December 2026 it did, two to four times as much, and all trees jumped. turn: in which picture she turns round. rest=1: she stands still first and sets off.
'use strict';
const path = require('path'), {open} = require('./browser.js'), [, , DIR, ...rest] = process.argv, a = Object.fromEntries(rest.map(x => x.split('=')));
if (process.env.PHONE !== '1') { console.error('only phones draw the far land this way: PHONE=1'); process.exit(1); }
(async () => {
  const {page, bad, close} = await open(path.resolve(DIR), {size: '656x302'});
  const out = await page.evaluate(async ([x0, turn, rest]) => {
    const PACE = 3.2, B = V.debug.backdrop, s = V.debug.screen, draw = s.render, ease = Math.exp(-12 / 60), walk = v => { p.x += v; cam += v; p.vx = v * 60; p.face = Math.sign(v) || 1; now += 1 / 60; CLOCK += 1000 / 60; V.draw3(1 / 60, false); };
    if (!B) return null; menu.close(); state = 'ready'; reset(); state = 'play'; window.CLOCK = 1e6; V.quality.set(0); Object.assign(clock, {part: 'day', t: TUNE.day / 2, light: 0}); p.x = x0; cam = x0 - VIEW.w / 2; V.views.snap = true;
    V.draw3(1 / 60, false); s.render = () => {}; for (let i = 0; i < 40; i++) { CLOCK += 16; V.draw3(0.05, false); } /* until the white of the beginning is gone */ V.views.snap = false; if (!rest) V.debug.eye.x -= PACE / 20 * ease / (1 - ease); for (let i = 0; i < 3; i++) walk(rest ? 0 : PACE); s.render = draw; s.fresh = true;
    const c = document.getElementById('c'), k = document.createElement('canvas'); k.width = c.width; k.height = c.height; const g = k.getContext('2d', {willReadFrequently: true}), w = k.width, y0 = Math.round(k.height * 0.06), h = Math.round(k.height * 0.43), R = 6;
    const look = async () => { if (window.GPU?.photo) g.putImageData(await GPU.photo(), 0, 0); else g.drawImage(c, 0, 0); const d = g.getImageData(0, y0, w, h).data, l = new Float32Array(w * h); for (let i = 0; i < l.length; i++) l[i] = d[i * 4] * 0.3 + d[i * 4 + 1] * 0.6 + d[i * 4 + 2] * 0.1; return l; };
    const change = (p, q) => { let best = 1e9; for (let s = -R; s <= R; s++) { let e = 0; for (let y = 0; y < h; y++) for (let x = R; x < w - R; x++) { const d = p[y * w + x] - q[y * w + x + s]; e += d * d; } best = Math.min(best, e / h / (w - 2 * R)); } return best; };
    let had = null; const all = []; for (let i = 0; i < (rest ? 56 : 72); i++) { const n = B.drawn, q = B.strips; walk(PACE * (turn ? Math.max(-1, Math.min(1, (turn - i) / 8)) : rest ? Math.max(0, Math.min(1, (i - 17) / 8)) : 1)); const at = await look(); all.push({i, on: B.on, fresh: B.drawn !== n, strips: B.strips - q, change: had ? change(had, at) : 0}); had = at; } return all;
  }, [+(a.x || 100), +(a.turn || 0), +(a.rest || 0)]);
  const wrongs = bad.filter(t => !/KHR_parallel/.test(t)), name = path.basename(DIR); let fail = wrongs.length > 0; if (!out) console.log(name, 'has no sliding far land');
  else { const l = out.filter(o => o.i > (a.turn ? 28 : a.rest ? 25 : 34)) /* from here on she walks evenly */, beside = o => (out[o.i - 1].change + (out[o.i + 1] || out[o.i - 1]).change) / 2, most = l.filter(o => o.fresh).map(o => o.change / beside(o)), late = out.filter(o => o.i > (a.rest ? 1 : 22) && o.strips > 2).map(o => o.i), wrong = late.length || !most.length || Math.max(...most) > (a.rest ? 1.6 : 1.35); fail ||= wrong;
    console.log(`${name} ${wrong ? 'JUMPS' : 'smooth'}   a picture with a new far land changes ${most.map(v => v.toFixed(2)).join(', ')} times as much as the pictures beside it${late.length ? `   drawn all at once in ${late}` : ''}`); }
  if (wrongs.length) console.log([...new Set(wrongs)].join('\n')); await close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e.message); process.exit(1); });
