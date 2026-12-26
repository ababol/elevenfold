// Does a saved game go on exactly where it was?   node tests/save.js build/01 [seconds=8] [only=night4]
// Every scene is played for a few seconds, packed as core/save.js does it, and opened in a second, new copy of the rules. Then both get the same keys and the same random numbers and must stay the same.
// After that the same games are opened as if they came from an older version, which didn't know some things and knew others that are gone: they must open and go on.
'use strict';
const {load} = require('./coop.js'), KEYS = ['KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyE', 'ArrowLeft', 'ArrowRight', 'ArrowUp'], [dir, ...rest] = process.argv.slice(2), O = {seconds: 8, only: '', ...Object.fromEntries(rest.map(a => a.split('=')))};
const lucky = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const fresh = name => { const g = load(dir, name, {now: 1000}); g.dice_ = 1; g.seed = s => { g.rnd = lucky(s); }; g.do('Math.random = () => rnd()'); g.seed(5); return g; };
const play = (g, seed, n) => { g.keys_ = lucky(seed); g.n_ = n; g.K_ = KEYS; g.do(`for (let i = 0; i < n_ && state === 'play'; i++) { if (keys_() < 0.05) { const k = K_[Math.floor(keys_() * K_.length)]; if (held.has(k)) held.delete(k); else { press(k); held.add(k); } } if (p.hp < 3) p.hp = 3; step(STEP); }`); };
const strip = s => { const o = JSON.parse(s); return JSON.stringify(o); };
const ids = fresh('list').do('JUMPS.map(j => j.id)').filter(i => i !== 'paradise' && (!O.only || O.only.split(',').includes(i))); let bad = 0;
for (const id of ids) {
  let line = ''; try {
    const a = fresh('A'); a.seed(11); a.do(`devJump('${id}'); state = 'play'`); play(a, 3, O.seconds * 60); if (a.do('state') !== 'play') a.do('state = "play"');
    const w = a.do('JSON.stringify(world.pack(true))'), names = a.do('[...NAMES.lets, ...NAMES.consts]'), b = fresh('B'); b.w_ = w; b.do('reset(); world.unpack(JSON.parse(w_), null, true)'); if (strip(b.do('JSON.stringify(world.pack(true))')) !== strip(w)) { bad++; line += ' NOT THE SAME right after opening'; }
    for (const g of [a, b]) { g.seed(21); play(g, 9, O.seconds * 120); } const [x, y] = [a, b].map(g => g.do('JSON.stringify(world.pack(true))'));
    if (x !== y) { bad++; const X = JSON.parse(x), Y = JSON.parse(y); line += ' DIFFERENT later: ' + names.filter((n, i) => JSON.stringify(X.roots[i]) !== JSON.stringify(Y.roots[i])).slice(0, 6) + ` ${X.nodes.length} ${Y.nodes.length} ` + X.nodes.map((n, i) => JSON.stringify(n) === JSON.stringify(Y.nodes[i]) ? 0 : JSON.stringify(n).slice(0, 160) + ' | ' + JSON.stringify(Y.nodes[i])?.slice(0, 160)).filter(Boolean)[0]; }
    // an older version: every seventh thing is missing, one more is there, and the player's own record knows less
    const c = fresh('C'), old = JSON.parse(w); c.names_ = names.map((n, i) => i % 7 === 3 && !/^(state|p|clock|town|run|boss|K|mobs|units|folk|rifts|stats)$/.test(n) ? n + 'Old' : n); for (const n of old.nodes) if (n[0] === 'o') { const i = n[1].indexOf('airDodge'); if (i >= 0) { n[1].splice(i, 1); n[2].splice(i, 1); } } c.w_ = JSON.stringify(old);
    c.do('reset(); world.unpack(JSON.parse(w_), names_, true); state = "play"'); play(c, 9, O.seconds * 60); if (!c.do('[p.x, p.y, clock.t, run.coins, town.hall.hp, p.airDodge].every(Number.isFinite)')) { bad++; line += ' OLDER VERSION: a number got lost'; }
    line = `${(w.length / 1024).toFixed(0)} KB, day ${a.do('clock.day')}, ${a.do('units.length')} soldiers${line || ' the same'}`;
  } catch (e) { bad++; line = 'FAILED ' + e.stack.slice(0, 500); }
  console.log(id.padEnd(10), line);
}
console.log(bad ? `${bad} WRONG` : 'EVERY SAVED GAME GOES ON AS IT WAS'); process.exit(bad ? 1 : 0);
