// Do two builds of a level sound the same?  node tests/same-sounds.js OLD NEW
// A made up audio device writes down every sound that starts, how loud and how fast, in every scene of the developer menu. Both lists have to be equal.
'use strict';
const path = require('path'), {open} = require('./browser.js'), [, , OLD, NEW] = process.argv;
const listen = async folder => {
  const o = await open(path.resolve(folder), {size: '64x36', sounds: true}), out = await o.page.evaluate(async () => {
    const s = await import('/sound.js'), all = {}; audio ||= new AudioContext(); await s.startSounds(audio); await new Promise(r => setTimeout(r, 1500)); soundOn = true;
    for (const {id} of JUMPS) { CLOCK = 1e6; seed(7); shake = freeze = 0; menu.close(); state = 'ready'; reset(); state = 'play'; devJump(id); s.hear(1 / 60); HEARD.length = 0;
      for (let i = 0; i < 25 * 120; i++) { if (i % 90 === 0) press(['ArrowRight', 'KeyW', 'ArrowLeft', 'ArrowUp'][i / 90 % 4]); p.hp = Math.max(p.hp, 3); step(STEP); CLOCK += 1000 / 120; if (i % 2) s.hear(1 / 60); }
      const names = new Map(); all[id] = HEARD.map(l => l.replace(/\b([a-zA-Z]+)(\d+)\b/g, (m, k, n) => k === 'file' || k === 'made' ? m : (names.has(m) ? names.get(m) : (names.set(m, k + names.size), names.get(m))))); }
    return all;
  }); const bad = o.bad; await o.close(); return {out, bad};
};
Promise.all([OLD, NEW].map(listen)).then(([a, b]) => {
  let differ = 0; for (const id in a.out) { const x = a.out[id], y = b.out[id] || [], at = x.findIndex((l, i) => l !== y[i]), same = at < 0 && x.length === y.length; if (!same) differ++; console.log(same ? 'same     ' : 'DIFFERENT', id, x.filter(l => / start/.test(l)).length, 'sounds,', x.length, 'changes', same ? '' : `| ${y.length}: ${x[at]} | ${y[at]}`); }
  console.log('errors', a.bad.length, b.bad.length, b.bad.slice(0, 3).join(' | ')); console.log(differ ? 'SOUNDS NOT THE SAME' : 'SOUNDS THE SAME'); process.exit(differ ? 1 : 0);
}).catch(e => { console.log('FAILED', e.message.slice(0, 1500)); process.exit(1); });
