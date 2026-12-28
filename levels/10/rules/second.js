// Proposals for the griffin's second part (Arnaud, 2026-12-28: "phase 2 is useless revise the mechanics of phase 2 suggest me more variant"). In his fight it lasted 2.9 s: it began idle with an open beak, and three quick arrows ended it before any attack.
// What all four share: it always attacks first, with its head up and nothing on it to hurt. Your answer brings it DOWN: its head lies on the road, the beak wide open, light in its throat (the same sign as in the other parts). Then two quick hits count, and it gets up again. LEVEL.hits[1] hits end the part, so there are always at least two rounds; the second has one attack more.
//   plane   The Paper Plane: folds itself into a plane, flies a loop and dives at the red spot. Step aside: its nose sticks in the road. Round 2: first a low pass along the road, jump.
//   page    The Falling Page: it tears a page as high as a house out of the hall and lets it fall on the road. Only its open window is safe. It comes down with the page and lies there. Round 2: two pages, one after the other.
//   puppet  The Puppet: it hangs on two silk ribbons and swings across the road, low in the middle (red). Shoot both ribbons through (the rule of this floor: arrows cut silk), and it drops. Round 2: faster.
//   tower   The Book Tower: it sits on a stack of giant books and beats more books down (red spots). Every arrow knocks one book out from under it. With the last one it tumbles down. Round 2: one book more, and the stack hops at you once first.
// Every strike is one single hit, and the next one has its own warning: nothing runs along the road after it (Arnaud, 2026-12-28: "wave when grifin impale is super haard to dodge").
// The view reads: boss.mode ('s-...'), boss.t (seconds left), boss.long (how long this mode lasts), boss.round (0, 1, ...), boss.x, boss.y (its feet), boss.face, and what each fight says below. secondZones(): the red places on the road.
const SECOND = {kind: globalThis.SECOND_KIND || 'plane', down: 3.4, books: 4, reach: 26};
const inSecond = (b = boss) => b.phase === 2 && b.mode !== 'turnHall' && b.mode !== 'roam' && b.mode !== 'fallen';
const isDown = (b = boss) => inSecond(b) && b.mode === 's-down'; // now, and only now, it can be hurt
const mouth2 = (b = boss) => ({x: b.x + b.face * (SECOND.kind === 'plane' ? 4 : 62), y: GROUND_Y - 20}); // where its open beak lies while it is down
const go2 = (mode, t) => { const b = boss; b.mode = 's-' + mode; b.t = b.long = t; b.start = {x: b.x, y: b.y}; };
const k2 = () => clamp(1 - boss.t / boss.long, 0, 1), ease2 = k => k * k * (3 - 2 * k);
const floor2 = x => clamp(x, ARENA + 130, WORLD.max - 130), near2 = x => clamp(x, LINES[LAST] + 40, WORLD.max - 40); // near2: also right in front of the wall, so that nobody is safe in the corner
function strike2(x, half, top = 60) { // hurts whoever stands on [x - half, x + half] lower than top
  each(() => { if (Math.abs(p.x - x) < half + 8 && p.y > GROUND_Y - top) hurtPlayer(x); }); for (const u of targets()) if (Math.abs(u.x - x) < half) hurtUnit(u);
}
const thud2 = (x, n = 18) => { boss.slammed = 0.3; window.feel?.('slam'); if (!calm) shake = 7; burst(x, GROUND_Y - 8, ['#fff2dd', '#a02b48', '#d9b25a'], n, 180); };
const falls2 = () => { boss.taken = 0; boss.shut = 0; go2('down', SECOND.down); thud2(mouth2().x); };
const PLAYS = {
  plane: { // b.aim: where its nose will strike. b.from2: the side it comes from (-1 left, 1 right). In 's-loop' it flies above the picture's upper half, the view chooses the way
    begin() { go2('fold', 1.5); },
    step(dt) {
      const b = boss, k = k2(), done = b.t <= 0;
      if (b.mode === 's-fold') { b.y = GROUND_Y - ease2(clamp(k * 2 - 1, 0, 1)) * 60; if (done) go2('loop', 1.7); }
      else if (b.mode === 's-loop') { b.y = GROUND_Y - 60 - 190 * ease2(k); if (done) { b.from2 = p.x > (ARENA + WORLD.max) / 2 ? -1 : 1; b.lowPass = b.round > 0 && !b.passed; if (b.lowPass) { b.passed = true; b.x = floor2(p.x + b.from2 * 420); b.end = floor2(p.x - b.from2 * 420); go2('passWarn', 0.9); } else { b.aim = near2(p.x); go2('aim', 1.25); } } }
      else if (b.mode === 's-passWarn') { b.face = -b.from2; b.y = GROUND_Y - 34; if (done) go2('pass', 1.15); }
      else if (b.mode === 's-pass') { b.x = b.start.x + (b.end - b.start.x) * k; each(() => { if (Math.abs(p.x - b.x) < 34 && p.y > GROUND_Y - 44) hurtPlayer(b.x); }); for (const u of targets()) if (Math.abs(u.x - b.x) < 30) hurtUnit(u); if (done) go2('loop', 1.3); }
      else if (b.mode === 's-aim') { if (b.t > 0.55) b.aim = near2(toward(b.aim, p.x, 200 * dt)); b.x = b.aim + b.from2 * 230; b.y = GROUND_Y - 250; b.face = -b.from2; if (done) go2('dive', 0.34); }
      else if (b.mode === 's-dive') { const q = k * k; b.x = b.start.x + (b.aim - b.start.x) * q; b.y = b.start.y + (GROUND_Y - b.start.y) * q; if (done) { b.x = b.aim; b.y = GROUND_Y; strike2(b.aim, 34, 70); falls2(); } }
    },
    zones() { const b = boss; return b.mode === 's-aim' || b.mode === 's-dive' ? [{x: b.aim, w: 38, k: b.mode === 's-dive' ? 1 : k2()}] : b.mode === 's-passWarn' || b.mode === 's-pass' ? [{x: (b.start.x + b.end) / 2, w: Math.abs(b.end - b.start.x) / 2, k: b.mode === 's-pass' ? 1 : k2(), dir: Math.sign(b.end - b.start.x)}] : []; },
  },
  page: { // b.page: {x: its middle on the road, half: half its width, hole: the middle of the window, gap: half the window}. It stands behind the road (at b.up = 0), and lies on it at b.up = 1
    begin() { boss.left = boss.round ? 2 : 1; this.tear(); },
    tear() { const b = boss, side = Math.random() < 0.5 ? -1 : 1, x = clamp(p.x, ARENA + 180, WORLD.max - 200), hole = clamp(p.x + side * (75 + Math.random() * 55), x - 150, x + 150); b.page = {x, half: 230, hole: Math.abs(hole - p.x) < 60 ? clamp(p.x - side * 100, x - 150, x + 150) : hole, gap: 34}; b.up = 0; b.face = b.page.hole > x ? 1 : -1; go2('tear', b.left > 1 || !b.round ? 1.2 : 0.7); },
    step() {
      const b = boss, g = b.page, k = k2(), done = b.t <= 0, seat = g.x + (g.hole > g.x ? -1 : 1) * 130; // it stands on the half without the window and rides the page down
      if (b.mode === 's-tear') { b.x = b.start.x + (seat - b.start.x) * ease2(k); if (done) go2('lean', 1.35); }
      else if (b.mode === 's-lean') { b.up = 0.16 * k; b.face = Math.sign(g.hole - b.x) || 1; if (done) go2('fall', 0.42); }
      else if (b.mode === 's-fall') { b.up = 0.16 + 0.84 * k * k; if (done) { b.up = 1; g.lies = true; each(() => { if (Math.abs(p.x - g.x) < g.half && Math.abs(p.x - g.hole) > g.gap) hurtPlayer(g.x); }); for (const u of targets()) if (Math.abs(u.x - g.x) < g.half && Math.abs(u.x - g.hole) > g.gap) hurtUnit(u); if (--b.left > 0) { thud2(g.x, 34); go2('again', 0.8); } else falls2(); } }
      else if (b.mode === 's-again' && done) { this.tear(); }
    },
    zones() { const b = boss, g = b.page; if (!['s-tear', 's-lean', 's-fall'].includes(b.mode) || b.mode === 's-tear' && k2() < 0.35) return []; const l = g.x - g.half, m = g.hole - g.gap, n = g.hole + g.gap, r = g.x + g.half, k = b.mode === 's-tear' ? 0 : b.mode === 's-fall' ? 1 : k2(); return [[l, m], [n, r]].map(([a, c]) => ({x: (a + c) / 2, w: (c - a) / 2, k})); },
  },
  puppet: { // b.ribbons: [{off, cut}], they hang from the ceiling to its shoulders at b.x + off. b.mid: the lowest place of the swing, b.wide: how far to each side
    begin() { const b = boss; b.ribbons = [{off: -44, cut: false}, {off: 44, cut: false}]; b.mid = clamp(p.x, ARENA + 330, WORLD.max - 330); b.side = Math.sign(b.x - b.mid) || 1; b.wide = 215; b.swings = 0; go2('hoist', 1.5); },
    height: s => 6 + 118 * s * s, // of its feet over the road, s: -1 to 1 along the swing
    step() {
      const b = boss, k = k2(), done = b.t <= 0, at = s => { b.x = b.mid + s * b.wide; b.y = GROUND_Y - this.height(s); };
      if (b.mode === 's-hoist') { const e = ease2(k); b.x = b.start.x + (b.mid + b.side * b.wide - b.start.x) * e; b.y = b.start.y + (GROUND_Y - this.height(1) - b.start.y) * e; if (done) go2('hang', 1.1); }
      else if (b.mode === 's-hang') { at(b.side); b.face = -b.side; if (done) { b.hitBy = false; go2('swing', b.round ? 1.15 : 1.4); } }
      else if (b.mode === 's-swing') { const s = b.side * Math.cos(k * Math.PI); at(s); each(() => { if (Math.abs(p.x - b.x) < 46 && b.y > GROUND_Y - 30 && p.y > b.y - 64) hurtPlayer(b.x); }); for (const u of targets()) if (Math.abs(u.x - b.x) < 40 && b.y > GROUND_Y - 30) hurtUnit(u); if (done) { b.side = -b.side; b.swings++; go2('hang', b.round ? 0.95 : 1.25); } }
      else if (b.mode === 's-drop') { b.y = b.start.y + (GROUND_Y - b.start.y) * k * k; if (done) { b.y = GROUND_Y; b.face = Math.sign(p.x - b.x) || 1; falls2(); } }
    },
    arrow(a) { // a ribbon is cut by an arrow that crosses it above the shoulders, but only once it has swung for the first time
      const b = boss; if (!['s-hang', 's-swing'].includes(b.mode)) return false; const r = b.ribbons.find(r => !r.cut && Math.abs(a.x - b.x - r.off) < 11 && a.y < b.y - 62); if (!r) return false;
      if (!b.swings || b.last2 > 0) return false; r.cut = true; b.last2 = 0.5; r.y = a.y; burst(a.x, a.y, ['#a02b48', '#fff2dd', '#ffd08a'], 20, 150); sfx.rip(); hit(0.06, 3); a.mode = 'loose'; a.vx *= -0.1; a.vy = -40; if (a.ghost) a.gone = true;
      if (b.ribbons.every(r => r.cut)) go2('drop', 0.42); return true;
    },
    zones() { const b = boss; return ['s-hang', 's-swing'].includes(b.mode) ? [{x: b.mid, w: 146, k: b.mode === 's-swing' ? 1 : k2(), dir: -b.side}] : []; },
  },
  tower: { // b.books: how many are still under it, b.gone2: [{x, y, d, t}] the ones knocked out, b.drops: [{x, t, long}] books on their way down
    begin() { const b = boss; b.books = 0; b.goal = SECOND.books + (b.round ? 1 : 0); b.gone2 = []; b.drops = []; b.jolt = 0; b.hops = b.round ? 1 : 0; b.beats = 0; b.x = floor2(b.x); go2('stack', 1.5); }, 
    high: 32,
    step(dt) {
      const b = boss, k = k2(), done = b.t <= 0; b.jolt = Math.max(0, b.jolt - dt); for (const g of b.gone2) { g.t += dt; g.x += g.d * 330 * Math.max(0, 1 - g.t * 1.6) * dt; } b.gone2 = b.gone2.filter(g => g.t < 1.6);
      for (const d of b.drops) if ((d.t -= dt) <= 0 && !d.done) { d.done = true; strike2(d.x, 24, 60); burst(d.x, GROUND_Y - 8, ['#fff2dd', '#a02b48'], 12, 130); if (!calm) shake = 3; } b.drops = b.drops.filter(d => d.t > -1);
      const seat = b.books * this.high; if (!['s-hop', 's-topple'].includes(b.mode)) b.y = toward(b.y, GROUND_Y - seat, 260 * dt);
      if (b.mode === 's-stack') { b.books = Math.min(b.goal, Math.floor(k * (b.goal + 0.99))); if (done) { b.books = b.goal; go2(b.hops ? 'hopWarn' : 'beatWarn', b.hops ? 1.2 : 0.8); } }
      else if (b.mode === 's-hopWarn') { b.face = Math.sign(p.x - b.x) || b.face; if (b.t > 0.45 || b.end == null) b.end = floor2(b.x + clamp(p.x - b.x, -150, 150)); /* the red spot stands still before it comes */ if (done) go2('hop', 0.5); }
      else if (b.mode === 's-hop') { b.x = b.start.x + (b.end - b.start.x) * ease2(k); b.lift = Math.sin(k * Math.PI) * 46; b.y = GROUND_Y - seat - b.lift; if (done) { b.lift = 0; strike2(b.x, 52, 60); thud2(b.x); b.hops = 0; go2('beatWarn', 1.4); } }
      else if (b.mode === 's-beatWarn') { b.face = Math.sign(p.x - b.x) || b.face; if (done) { b.beats++; const n = b.round ? 4 : 3; for (let i = 0; i < n; i++) b.drops.push({x: clamp(p.x + (i ? (i % 2 ? 1 : -1) * (i > 2 ? 200 : 100) : 0), LEFT + 20, WORLD.max - 20), t: 1.05 + i * 0.16, long: 1.05 + i * 0.16}); go2('sit', 2.3); } }
      else if (b.mode === 's-sit') { if (done) go2('beatWarn', 0.8); }
      else if (b.mode === 's-topple') { const d = b.face; b.x = b.start.x + d * 40 * k; b.y = b.start.y + (GROUND_Y - b.start.y) * k * k; if (done) { b.y = GROUND_Y; falls2(); } }
    },
    arrow(a) { // the stack: 46 px to each side. It holds until its first beat of wings
      const b = boss; if (b.books < 1 || Math.abs(a.x - b.x) > 46 || a.y < GROUND_Y - b.books * this.high || !['s-sit', 's-beatWarn', 's-stack', 's-hopWarn'].includes(b.mode)) return false; const d = Math.sign(a.vx) || 1; a.mode = 'loose'; a.vx = -d * 70; a.vy = -90; if (a.ghost) a.gone = true;
      if (!b.beats || b.jolt > 0) { sfx.block(); return true; } b.books--; b.jolt = 0.4; b.gone2.push({x: b.x, y: a.y, d, t: 0}); sfx.caught(); hit(0.06, 4); burst(a.x, a.y, ['#fff2dd', '#d9b25a'], 14, 140);
      if (!b.books) { b.face = Math.sign(p.x - b.x) || 1; go2('topple', 0.5); } return true;
    },
    zones() { const b = boss; return [...b.drops.filter(d => d.t > 0).map(d => ({x: d.x, w: 26, k: 1 - d.t / d.long})), ...b.mode === 's-hopWarn' || b.mode === 's-hop' ? [{x: b.end, w: 56, k: b.mode === 's-hop' ? 1 : k2()}] : []]; },
  },
};
const play2 = () => PLAYS[SECOND.kind];
const secondZones = () => !inSecond() || ['s-down', 's-rise', 's-last'].includes(boss.mode) ? [] : play2().zones();
function round2() { const b = boss; b.taken = 0; b.shut = 0; b.last2 = 0; b.passed = false; b.y = GROUND_Y; pops = []; play2().begin(); }
function hit2() { // like hitCore: two quick hits in one opening
  const T0 = TUNE.boss, b = boss; b.hits++; b.taken++; b.flash = 0.35; b.shut = 0.06; const at = mouth2(); window.feel?.('core'); sfx.kill(); sfx.caught(); hit(0.12, 8); burst(at.x, at.y, ['#ffd08a', '#fff', '#ff9a3c'], 34, 210); burst(b.x, b.y - 60, ['#fff2dd', '#6b2140', '#2e1c42'], 18, 170);
  if (b.hits >= LEVEL.hits[1]) { b.hits = LEVEL.hits[1] - 1; b.done2 = true; b.shut = 9; go2('last', 1.1); } else if (b.taken >= T0.perLeaf) { b.shut = 9; b.t = Math.min(b.t, 0.35); }
}
function next3() { // the last part: the lamps go out
  const T0 = TUNE.boss, b = boss; b.hits = 0; b.second = 0; b.taken = 0; b.shut = 0; b.phase = 3; b.done2 = false; b.bows = false; b.guard = false; each(() => { p.hp = Math.min(K.maxHp, p.hp + 1); }); b.y = GROUND_Y; b.mode = 'lampsOut'; b.t = T0.lampsOut; b.turn = 0; b.leaf = T0.leaf[2]; b.call = T0.calls[2]; for (const g of bossPages()) g.want = 1; shots = shots.filter(s => !s.crane && !s.bossQuill);
}
{ const step0 = stepBoss, meets0 = arrowMeetsBoss, foot0 = footholds, calm0 = calmBoss, down0 = headDown, zones0 = dangerZones;
  headDown = (b = boss) => inSecond(b) ? b.low ?? isDown(b) : down0(b); /* b.low: only a copy of the boss that the view poses */ dangerZones = () => inSecond() ? secondZones() : zones0();
  calmBoss = x => { calm0(x); Object.assign(boss, {round: 0, taken: 0, last2: 0, long: 1, done2: false, start: {x: boss.x, y: boss.y}}); };
  stepBoss = function (dt) {
    const b = boss; if (!inSecond(b)) return step0(dt); if (state !== 'play' || !dt) return;
    for (const g of bossPages()) { g.want = g.up = 1; g.x = b.x; } if (b.mode === 'idle') { b.round = 0; return round2(); } // the hall has turned
    for (const n of ['flash', 'shut', 'slammed', 'last2']) b[n] = Math.max(0, (b[n] || 0) - dt); b.t -= dt; b.beak = HEAD[isDown() ? 'down' : 'up'][1]; const was = b.x;
    b.away = Math.abs(p.x - b.x) > 760 ? (b.away || 0) + dt : 0; if (b.away > TUNE.boss.losesYou) { say(p.x, p.y - 60, 'The Griffin lost sight of you'); return calmBoss(); }
    if (b.mode === 's-down') { if (b.t <= 0) { b.round++; go2('rise', 0.9); } } else if (b.mode === 's-rise') { b.y = GROUND_Y; if (b.t <= 0) round2(); } else if (b.mode === 's-last') { if (b.t <= 0) next3(); } else play2().step(dt); b.step += Math.abs(b.x - was);
  };
  footholds = () => inSecond() ? [] : foot0();
  arrowMeetsBoss = function (a) {
    const b = boss; if (!inSecond(b)) return meets0(a); const drop = () => { a.mode = 'loose'; a.fell = 0; a.vx = (a.x < b.x ? -1 : 1) * 70; a.vy = -90; if (a.ghost) a.gone = true; };
    if (isDown(b)) { const m = mouth2(); if (Math.abs(a.x - m.x) < SECOND.reach && Math.abs(a.y - m.y) < SECOND.reach) { drop(); if (b.shut <= 0) hit2(); return true; } }
    if (play2().arrow?.(a)) return true; if (['s-down', 's-rise', 's-last', 's-loop', 's-aim', 's-dive'].includes(b.mode) || a.age < 0.03) return false;
    if (Math.abs(a.x - b.x) < 40 && a.y < b.y - 8 && a.y > b.y - 62) { drop(); sfx.block(); return true; } return false; // its body: nothing to hurt while its head is up
  };
}
