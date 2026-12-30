// After a change of the rules: plays the recorded keys again and packs the worlds of the tape anew (record.js would play the whole level anew). It says whether Sella, her purse, the town, the marks and the dice stayed the same as on the old tape. node tools/repack.js, then python3 -I tools/tape.py
'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path'), root = path.join(__dirname, '..'), rd = f => fs.readFileSync(path.join(root, f), 'utf8');
const g = {console, Date, matchMedia: () => ({matches: false}), setTimeout: () => 0, performance, navigator: {}, localStorage: {getItem: () => null, setItem() {}, removeItem() {}}, document: {addEventListener() {}, hidden: false}, addEventListener() {}, panel() {}, won() {}, throughPortal() {}, keyName: k => k, requestAnimationFrame() {}};
g.window = g.globalThis = g; vm.createContext(g); vm.runInContext(['rules/all-1.js', 'coop/names.js', 'coop/two.js', 'coop/state.js', 'tape/run.js'].map(rd).join('\n;\n'), g, {filename: 'rules.js'});
const file = path.join(root, 'tools/tape.json'), all = JSON.parse(fs.readFileSync(file, 'utf8')); g.C = all.day;
g.log = vm.runInContext(`(() => { soundOn = false; TAPE.run(() => reset()); state = 'ready'; TAPE.unpack(C.at[0][1]);
  const sure = w => JSON.stringify([w.dice, w.world]), seen = () => JSON.stringify([p.x, p.y, p.hp, p.arrows, run.coins, clock.t, clock.part, rifts.map(r => r.hp), town.walls.map(w => w.hp), units.map(u => [u.x, u.kind]), folk.map(f => [f.x, f.job]), boss.x, boss.mode, boss.woke, mobs.filter(m => Math.abs(m.x - p.x) < 800).map(m => [m.kind, m.x, m.mode]), TAPE.dice]);
  let k = 0, n = 0, moved = []; const out = [];
  for (let s = 0; s < C.steps; s++) { if (C.at[n] && C.at[n][0] === s) { const was = [...held], now = JSON.parse(JSON.stringify(TAPE.pack())); TAPE.unpack(C.at[n][1]); const old = seen(); TAPE.unpack(now); if (seen() !== old) moved.push(s / 120); held.clear(); for (const h of was) held.add(h); out.push([s, now]); n++; } while (k < C.keys.length && C.keys[k][0] === s) TAPE.act(C.keys[k++][1]); TAPE.tick(); }
  C.at = out; const end = seen(); held.clear(); TAPE.unpack(JSON.parse(JSON.stringify(out[0][1]))); k = 0; let bad = 0; n = 0;
  for (let s = 0; s < C.steps; s++) { if (out[n] && out[n][0] === s) { if (s && JSON.stringify(out[n][1].world) !== JSON.stringify(TAPE.pack().world)) bad++; n++; } while (k < C.keys.length && C.keys[k][0] === s) TAPE.act(C.keys[k++][1]); TAPE.tick(); }
  return {worlds: out.length, 'moments that changed near Sella or in town': moved, 'the new tape plays exactly': seen() === end && !bad, end: [p.x, p.hp, run.coins, boss.mode, boss.woke]}; })()`, g);
console.log(g.log); fs.writeFileSync(file, JSON.stringify(all));
