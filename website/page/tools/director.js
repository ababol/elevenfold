// What Sella does in each chapter. Runs inside the rules. Every yield is one step: {hold: keys that are down, press: keys tapped}.
globalThis.CHAPTERS = {}; globalThis.record = null;
(() => {
const KEY = 5 * 120, none = [], S = s => Math.round(s * 120);
function* wait(s, hold = none) { for (let i = 0; i < S(s); i++) yield {hold}; }
function* to(x, near = 5) { while (Math.abs(x - p.x) > near) yield {hold: [x > p.x ? 'KeyD' : 'KeyA']}; yield {hold: none}; }
function* until(f, most = 30) { for (let i = 0; i < S(most) && !f(); i++) yield {hold: none}; }
const spot = re => spots().filter(s => s.act && re.test(s.label)).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0];
// walks to a place and puts the coins in, one by one, a little slower than a fast player so that you see them go
function* buy(re, every = 0.19) {
  yield* until(() => spot(re), 6); const s = spot(re); if (!s) { console.log('  no place for', String(re), 'at', Math.round(p.x), 'coins', run.coins, spots().filter(s => s.act).map(s => s.label).join(' | ').slice(0, 120)); return; }
  yield* to(s.x + 2, 4); yield* wait(0.12); const had = run.coins;
  for (let k = 0; k < 40; k++) { yield {hold: none, press: ['KeyE']}; yield* wait(every); if (!pay && k + 1 >= s.cost) break; if (!run.coins && !pay) break; }
  marks.push([step9, String(re), had - run.coins]);
}
function* shot(dir, up) { yield {hold: up ? [dir, up] : [dir], press: up ? [up, dir] : [dir]}; yield* wait(0.06, up ? [dir, up] : [dir]); yield {hold: none}; }
// An evening walk: the key goes down and up again so that she never gets faster than v
function* stroll(x, v = 85, most = 60) { const d = Math.sign(x - p.x); for (let i = 0; i < S(most) && (x - p.x) * d > 4; i++) yield {hold: p.vx * d < v ? [d > 0 ? 'KeyD' : 'KeyA'] : none}; yield {hold: none}; }
const mark9 = name => marks.push([step9, name, 0]);
// The night: she stands behind the wall, shoots what comes, jumps to see over it
function* guard(over, at) {
  let shotAt = -9;
  while (!over()) {
    const hold = [], tap = [], foes = mobs.filter(m => m.mode !== 'flee' && Math.abs(m.x - p.x) < 330 && m.x > p.x - 40).sort((a, b) => a.x - b.x), f = foes[0], x = at();
    if (Math.abs(x - p.x) > 10) hold.push(x > p.x ? 'KeyD' : 'KeyA');
    else if (f && now - shotAt > 1.7 && p.arrows) { shotAt = now; const dx = f.x - p.x, up = dx > 140 || (middle(f) - (p.y - 20)) < -Math.abs(dx) * 0.4; if (up) { yield {hold: ['ArrowUp'], press: []}; yield {hold: ['ArrowUp', 'ArrowRight']}; yield* wait(0.05, ['ArrowUp', 'ArrowRight']); } else yield {hold: none, press: ['ArrowRight']}; }
    yield {hold, press: tap};
  }
}
let marks = [], step9 = 0;
/** set: makes the world, play: a generator. from, to: which part of it is kept, in seconds, or functions */
const chapter = (id, o) => { CHAPTERS[id] = o; };
const line9 = () => `${clock.part}${clock.day} ${clock.t.toFixed(0)}s p ${Math.round(p.x)},${Math.round(p.y)} hp ${p.hp} coins ${run.coins} arrows ${p.arrows} units ${units.length} folk ${folk.map(f => f.job[0] + Math.round(f.x)).join(' ')} walls ${town.walls.map(w => w.stage + ':' + Math.round(w.hp)).join(' ')} stage ${town.stage} jobs ${jobs.map(j => j.key + ':' + j.left.toFixed(1))} mobs ${mobs.filter(m => Math.abs(m.x - p.x) < 900).map(m => m.kind.slice(0, 4) + Math.round(m.x) + m.mode).slice(0, 14).join(' ')} queue ${clock.queue?.length} ${awake() ? `BOSS ${boss.phase} ${boss.mode} ${Math.round(boss.x)} hits ${boss.hits} reins ${boss.reins?.map(r => r ? 1 : 0)}` : ''} ${gate ? 'GATE ' + Math.round(gate.x) + ' mate ' + mate?.free : ''} orb ${orb.mode} ${rifts.map(r => r.hp.toFixed(1))} ${state}`;
function record(only, V) {
  const out = {};
  for (const [id, c] of Object.entries(CHAPTERS)) {
    if (only.length && !only.includes(id)) continue; let best = null;
    for (const seed of c.seeds || [1]) { const r = take(id, c, seed, V); if (!c.good || r.good) { best = r; break; } if (V) console.log(id, 'seed', seed, 'was not good'); best = r; }
    out[id] = best;
  }
  return out;
}
function take(id, c, seed, V) {
  marks = []; step9 = 0; const log = []; held.clear(); TAPE.dice = seed * 7919; TAPE.run(() => c.set()); held.clear(); state = 'play'; TAPE.run(() => c.near?.()); for (let i = 0; i < S(c.warm || 0); i++) { TAPE.run(() => c.near?.()); TAPE.tick(); } TAPE.run(() => c.last?.()); bits = []; if (typeof guide !== 'undefined') guide = null;
  const play = c.play(), keys = [], at = [], snap = () => { const k = JSON.parse(JSON.stringify(TAPE.pack())); at.push([step9, k]); TAPE.unpack(k); held.clear(); for (const h of was) held.add(h); };
  let was = [], started = !c.from, off = 0, r; if (started) snap();
  for (;;) {
    r = play.next(); if (r.done || step9 > S(c.most || 200) || state === 'dead') break; const {hold = none, press: tap = none, cut, stop, act} = r.value;
    if (cut && !started) { started = true; off = step9; keys.length = at.length = 0; marks = []; step9 = 0; snap(); keys.push(...was.map(h => [0, '=' + h])); continue; } if (stop) break;
    const ev = []; for (const h of was) if (!hold.includes(h)) ev.push('-' + h); for (const h of hold) if (!was.includes(h)) ev.push((/Key[AD]/.test(h) ? '=' : '+') + h); for (const t of tap) if (!ev.includes('+' + t)) ev.push('!' + t);
    if (act) ev.push(act); if (step9 && step9 % KEY === 0) snap(); was = hold.slice();
    for (const e of ev) { keys.push([step9, e]); TAPE.act(e); } TAPE.tick(); step9++;
    if (V && step9 % 240 === 0) log.push(`   ${(step9 / 120).toFixed(0)}s ${line9()}`);
    if (c.see) c.see();
  }
  const res = {steps: step9, keys, at, marks, seed}; res.good = c.good ? !!c.good() : true; if (V) console.log(id, 'seed', seed, 'good', res.good, 'hp', p.hp); if (V) globalThis.logs = (globalThis.logs || '') + `\n${id} ${seed}\n` + log.join('\n') + JSON.stringify(marks.map(([s, a, b]) => [+(s / 120).toFixed(1), a, b]));
  res.exact = replay(res); return res;
}
// Plays the tape again from its first picture alone, without mending at the later ones, and says whether it came to the same end
function replay(t) {
  const bare = () => { const {world: w} = TAPE.pack(); return JSON.stringify(w); }, end = () => JSON.stringify([clock.t, p.x, p.y, p.hp, run.coins, mobs.map(m => m.x), units.map(u => u.x), folk.map(f => f.x), boss?.x, TAPE.dice]);
  const last = end(); held.clear(); TAPE.unpack(JSON.parse(JSON.stringify(t.at[0][1]))); let k = 0, n = 0, bad = 0;
  for (let s = 0; s < t.steps; s++) { if (t.at[n] && t.at[n][0] === s) { if (s && JSON.stringify(t.at[n][1].world) !== bare()) bad++; n++; } while (k < t.keys.length && t.keys[k][0] === s) TAPE.act(t.keys[k++][1]); TAPE.tick(); }
  return (end() === last) + (bad ? ` (${bad} of ${n} differ in some way)` : '');
}
globalThis.record = record;
/* ---------- the chapters ---------- */
const people9 = n => { while (folk.filter(f => f.job === 'free').length < n) folk.push(newFolk('free', 20 + folk.length * 22, folk.length % 8)); };
const jump9 = id => { const j = JUMPS.find(o => o.id === id); if (!j) throw id; devJump(id); };
// One recording without a cut: she arrives, walks through the town at work, the sun goes down, the night, the portal at first light
chapter('day', {most: 200, seeds: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], good: () => p.hp >= 3 && !rifts[0].open && boss.woke > 2 && town.walls.every(w => w.hp > 0),
  set() {
    jump9('day6'); clock.t = 21; clock.calm = true; clock.raids = 2; clock.wave = 13; run.coins = 34; rifts[0].hp = 0.6; mobs = mobs.filter(m => m.x > 3000); rifts[1].open = false; rifts[1].hp = 0; boss.calm = true; boss.x = 4715; chests = chests.filter(c => c.x < 3000);
    town.towers = town.towers.filter(o => o.x !== TOWERS[1]); town.stage = town.from = 1; for (const w of town.walls) { w.stage = w.from = w === town.walls[0] ? 1 : 1; w.hp = w.max = wallHp(1); } for (const o of town.towers) o.stage = o.from = 1; buildLand(); posts(); units.forEach(u => { u.x = u.post; });
    p.x = -540; cam = p.x - 320; const b = folk.filter(f => f.job === 'builder'); b.forEach((f, i) => { f.x = -60 + i * 50; }); const one = folk.find(f => f.farm === farms[0]); folk = folk.filter(f => f !== one); folk.filter(f => f.job === 'free').forEach((f, i) => { f.x = 330 + i * 26; });
  },
  *play() {
    yield* stroll(40, 105); yield* buy(/Raise your base/); yield* wait(2.2); mark9('built');
    yield* stroll(395, 95); yield* buy(/farmer/); yield* wait(2.4);
    yield* stroll(TOWERS[1] - 60, 100); yield* buy(/tower/i); mark9('tower');
    yield* until(() => clock.t > 63.5, 30); mark9('sunset');
    yield* stroll(front(1) - 60, 34); yield* until(() => clock.part === 'night', 40); mark9('night');
    yield* guard(() => clock.part === 'day', () => front(1) - 40); mark9('dawn');
    yield* wait(1.2); yield* buy(/^The Eye/); yield* until(() => !rifts[0].open, 9); mark9('closed'); yield* wait(2.1);
    // along the road, past the fallen stones and through the wheat, to where he sleeps
    const run = {hold: ['KeyD']}; while (p.x < 3950) yield run; mark9('road'); yield {hold: ['KeyD'], act: '*wake'}; while (p.x < 4527) yield run; mark9('there');
    yield* until(() => awake(), 14); mark9('wakes'); yield* until(() => boss.woke >= 2.1, 6); mark9('up'); yield* wait(4);
  }});
})();
