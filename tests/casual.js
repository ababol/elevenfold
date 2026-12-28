// Do the hints for phones really win the fight?   node tests/casual.js build/NN [seconds=90] [seeds=4] [log=1]
// A beginner on a phone, in the rules, without a picture. Sella aims and shoots by herself (assist in controls/controls.js); the player only does what the elf says on a phone (`touch` in core/elf/boss-hints.js): stands there, or jumps. It doesn't dodge and can't die, so this tells whether the words are right, not how hard the fight is: that is tests/boss.js simple=1.
'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path'), [, , DIR, ...rest] = process.argv, O = Object.fromEntries(rest.map(a => a.split('='))), read = f => fs.readFileSync(path.join(DIR, f), 'utf8'), LV = +path.basename(path.resolve(DIR)) || path.basename(path.resolve(DIR));
const rules = [...read('index.html').matchAll(/<script src="(rules\/[\w-]+\.js)"/g)].map(m => read(m[1])).join('\n'), controls = read('controls/controls.js'), assist = controls.slice(controls.indexOf('const assist = (() => {'), controls.indexOf('/* assist: end */'));
let seed = 1; const random = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }, M = Object.create(null); for (const k of Object.getOwnPropertyNames(Math)) M[k] = Math[k]; M.random = random;
const g = {console, Math: M, Date, matchMedia: () => ({matches: true}), setTimeout: () => 0, performance, navigator: {}, localStorage: {getItem: () => null, setItem() {}, removeItem() {}}, document: {addEventListener() {}}, addEventListener() {}, panel() {}, won() {}, throughPortal() {}, keyName: k => k}; g.window = g.globalThis = g; vm.createContext(g);
vm.runInContext(`${rules}\n${assist}\nreset(); state = 'play'; {
  // What the words mean, for each part: [how far from him, jumps in a row (0: none, 2: twice)], or [where to be, jumps].
  // reins: on the stone of level 2 one rein lies to each side of him. Wait beside him, then nail the near one and walk past him to the other.
  const reins = (middle, far) => () => { const open = [-1, 1].filter((w, i) => !boss.reins[i]), side = Math.sign(p.x - middle()) || -1, there = /dizzy|bowed/.test(boss.mode) && open.length && !open.includes(side) ? -side : side; return middle() + there * far; }, near = (d, jumps = 0) => [() => boss.x + (Math.sign(p.x - boss.x) || -1) * d, jumps];
  // bubble: under the nearest bubble that is low enough to land on.
  const bubble = () => { const side = Math.sign(p.x - boss.x) || -1, far = q => Math.abs(q.x - p.x); return bubbles.filter(q => GROUND_Y - q.y < 130 && (q.x - boss.x) * side > 100).sort((a, b) => far(a) - far(b))[0]?.x ?? boss.x + side * 260; };
  // crane: the nearest crane of level 9's boss. aside: the side of it she stands on.
  const crane = () => magnets.filter(q => q.boss).sort((q, r) => Math.abs(q.x - p.x) - Math.abs(r.x - p.x))[0].x, aside = () => Math.sign(p.x - crane()) || 1;
  const DO = {
    1: [near(150, 2), near(150, 2), near(150, 2)],
    2: [near(150), [reins(() => boss.x, 90), 0], [reins(() => stage.x, 128), 0]],
    3: [near(180), near(180), near(180)],
    4: [near(180, 2), near(130, 2), near(130, 2)],
    5: [near(60, 2), near(90), near(60, 2)],
    6: [near(130), near(130), near(130)],
    7: [near(180), near(130), near(60)],
    8: [[bubble, 2], [bubble, 2], [bubble, 2]],
    9: [[() => /raise|slam|walk|idle|free|roar/.test(boss.mode) ? crane() + 20 : crane() + aside() * 110, 0], [() => crane() + 20, 0], [() => /chord|stuck/.test(boss.mode) ? keyX(boss.hole) : boss.mode === 'held' ? crane() + aside() * 110 : crane() + 20, 0]],
    10: [near(220), near(220), near(180)],
    11: [near(320), near(320), near(320)],
    12: [near(130), near(130), near(180)],
    sky: [[() => boss.x + (boss.mode === 'stuck' ? boss.face * 84 : kingSide() * 470), 0], [() => boss.x + (boss.mode === 'shake' ? -190 : CURLS[p.next = p.on?.boss ? Math.min(3, p.on.rung + 1) : p.ground ? 0 : p.next || 0][0]), 2], [() => boss.x + (GROUND_Y - p.y < 76 || !p.ground && GROUND_Y - p.y < 160 && Math.abs(p.x - boss.x) > 140 ? (Math.sign(p.x - boss.x) || -1) * SHOULDERS.x : boss.mode === 'feel' ? boss.spot - boss.x - (Math.sign(boss.spot - boss.x) || 1) * 88 : 0), 2]]}['${LV}'];
  window.go = (part, sec) => {
    devJump('boss' + part); if (boss.mode === 'roam') { boss.lit = 1; wakeBoss(); } units = []; p.x = boss.x - 250; stats.time = 0; const [at, jumps] = DO[part - 1], log = []; let t = 0, n = 0, jumped = 0, dry = 0, hits = 0, last = boss.hits, lost = 0;
    const over = () => gate || boss.phase !== part || boss.mode === 'fallen';
    for (; t < sec && state === 'play' && !over(); t += STEP) {
      const hp = p.hp = K.maxHp; for (const w of town.walls) w.hp = w.max;
      if (n++ % 12 === 0) { const d = at(t) - p.x; held.delete('KeyA'); held.delete('KeyD'); if (Math.abs(d) > 14) held.add(d > 0 ? 'KeyD' : 'KeyA');
        held.delete('KeyW'); if (jumps && p.ground && t - jumped > 0.9) { press('KeyW'); held.add('KeyW'); jumped = t; } else if (jumps && !p.ground) { held.add('KeyW'); if (jumps === 2 && p.jumps > 0 && p.vy > -40) press('KeyW'); } }
      assist.ease(true, true); if (n % 2 === 0) assist.shoot(); if (!p.arrows) dry += STEP; step(STEP); if (p.hp < hp) lost += hp - p.hp; if (boss.hits > last) { hits++; log.push(+t.toFixed(0)); } last = boss.hits;
    }
    return {won: !!over(), t: +t.toFixed(0), dry: Math.round(dry / t * 100), lost, log};
  }; }`, g);
const seeds = +(O.seeds || 4), sec = +(O.seconds || 90); let bad = 0;
for (const part of [1, 2, 3]) { const all = []; for (let i = 0; i < seeds; i++) { seed = 7919 * (i + 1); all.push(g.go(part, sec)); } const won = all.filter(r => r.won); if (won.length < seeds) bad++;
  console.log(won.length === seeds ? 'beaten    ' : 'NOT ALWAYS', `level ${LV}, part ${part}: ${won.length} of ${seeds}, ${all.map(r => r.t).join(' ')} s, out of arrows ${all.map(r => r.dry).join(' ')} %, hearts lost ${all.map(r => r.lost).join(' ')}`); if (O.log) for (const r of all) console.log('   hits at', r.log.join(' ')); }
process.exit(bad ? 1 : 0);
