// Proposals for the griffin's second part (Arnaud, 2026-12-28: "phase 2 is useless revise the mechanics of phase 2 suggest me more variant", then: "phase 2 is too similar to phase 1").
// The first part is: cut the silk, wait for the bow, shoot the beak. So here the beak is NEVER the target: the griffin keeps its head up and its beak shut, and arrows spring off its body. Each fight has its own way to hurt it:
//   plane   The Paper Plane: folds itself into a plane and dives at the red spot. Its nose sticks in the road: jump on its back and shoot DOWN into the red seal there. Round 2: first a low pass along the road, jump.
//   page    The Last Window: it tears a page as high as a house out of the hall. The page falls on everybody, only its open window is safe, and the griffin wants that place too. Every arrow shoves it back. Whoever is not in the window lies under the page: that hurts it.
//   puppet  The Puppet: it hangs on three silk ribbons and swings across the road, low in the middle (red). Its life hangs on them: every ribbon you shoot through is a hit. With the last one it drops.
//   tower   The Book Tower: it sits on a stack of giant books and beats more books down (red spots). Every arrow knocks one book out from under it. With the last one it falls: the fall is the hit. Round 3: the stack hops at you once first.
// It always attacks first. Every strike is one single hit with its own warning, and nothing runs along the road after it (Arnaud, 2026-12-28: "wave when grifin impale is super haard to dodge"). LEVEL.hits[1] hits end the part.
// SECOND.kind = '' keeps the fight of rules/griffin.js.
// The view reads: boss.mode ('s-...'), boss.t (seconds left), boss.long (how long this mode lasts), boss.round (0, 1, ...), boss.x, boss.y (its feet), boss.face, and what each fight says below. secondZones(): the red places on the road. target2(): what can be hurt right now, or null.
// Common modes: 's-hurt' (it has just been hurt, nothing more counts), 's-rise' (gets up again), 's-last' (the last hit).
const SECOND = {kind: globalThis.SECOND_KIND || '', hurt: 1.2, rise: 0.8, seal: 26};
const inSecond = (b = boss) => !!SECOND.kind && b.phase === 2 && b.mode !== 'turnHall' && b.mode !== 'roam' && b.mode !== 'fallen';
const go2 = (mode, t) => { const b = boss; b.mode = 's-' + mode; b.t = b.long = t; b.start = {x: b.x, y: b.y}; };
const k2 = () => clamp(1 - boss.t / boss.long, 0, 1), ease2 = k => k * k * (3 - 2 * k);
const floor2 = x => clamp(x, ARENA + 130, WORLD.max - 130), near2 = x => clamp(x, LINES[LAST] + 40, WORLD.max - 40); // near2: also right in front of the wall, so that nobody is safe in the corner
function strike2(x, half, top = 60) { // hurts whoever stands on [x - half, x + half] lower than top
  each(() => { if (Math.abs(p.x - x) < half + 8 && p.y > GROUND_Y - top) hurtPlayer(x); }); for (const u of targets()) if (Math.abs(u.x - x) < half) hurtUnit(u);
}
const loose2 = a => { a.mode = 'loose'; a.fell = 0; a.vx = (Math.sign(a.vx) || 1) * -70; a.vy = -90; if (a.ghost) a.gone = true; };
const thud2 = (x, n = 18) => { boss.slammed = 0.3; window.feel?.('slam'); if (!calm) shake = 7; burst(x, GROUND_Y - 8, ['#fff2dd', '#a02b48', '#d9b25a'], n, 180); };
const target2 = () => inSecond() ? play2().target?.() || null : null;
// Hurt. more: this opening is not over yet (two quick hits count in one opening).
function hit2(x, y, more = false) {
  const b = boss; b.hits++; b.taken++; b.flash = 0.35; b.shut = 0.12; window.feel?.('core'); sfx.kill(); sfx.caught(); hit(0.12, 8); burst(x, y, ['#ffd08a', '#fff', '#ff9a3c'], 34, 210); burst(b.x, b.y - 60, ['#fff2dd', '#6b2140', '#2e1c42'], 18, 170);
  if (b.hits >= LEVEL.hits[1]) { b.hits = LEVEL.hits[1] - 1; b.done2 = true; go2('last', 1.4); } else if (!more) go2('hurt', SECOND.hurt);
}
const PLAYS = {
  plane: {
    back: () => ({x: boss.aim + boss.from2 * 82, y: GROUND_Y - 50, half: 40}),
    foot() { const q = this.back(); return boss.mode === 's-stuck' ? [{x: q.x - q.half, y: q.y, w: q.half * 2, boss: true}] : []; },
    target() { return boss.mode === 's-stuck' ? this.back() : null; },
    arrow(a) { // only from above: an arrow from the side springs off the folded paper
      const b = boss, q = this.back(); if (b.mode !== 's-stuck' || Math.abs(a.x - q.x) > q.half + 8 || a.y < q.y - 10 || a.y > GROUND_Y) return false; const down = a.vy > Math.abs(a.vx) * 0.8 && Math.abs(a.x - q.x) < SECOND.seal; loose2(a);
      if (!down) { sfx.block(); return true; } if (b.shut > 0) return true; const more = b.taken === 0; hit2(q.x, q.y, more); if (b.mode === 's-stuck') b.t = Math.max(b.t, 1.2); else if (p.on?.boss || Math.abs(p.x - q.x) < 60 && p.y < GROUND_Y - 30) { p.vy = -270; p.jumps = 1 + K.jumps; p.safe = Math.max(p.safe, 0.6); } return true; // it bucks and throws her up
    },
    // // b.aim: where its nose will strike and sticks. In 's-stuck' its back slopes up from there, back() is the flat place on it to stand on, with the red seal in the middle. b.from2: the side it comes from (-1 left, 1 right). In 's-loop' it flies above the picture's upper half, the view chooses the way
    begin() { go2('fold', 1.5); },
    step(dt) {
      const b = boss, k = k2(), done = b.t <= 0;
      if (b.mode === 's-fold') { b.y = GROUND_Y - ease2(clamp(k * 2 - 1, 0, 1)) * 60; if (done) go2('loop', 1.7); }
      else if (b.mode === 's-loop') { b.y = GROUND_Y - 60 - 190 * ease2(k); if (done) { b.from2 = p.x > (ARENA + WORLD.max) / 2 ? -1 : 1; b.lowPass = b.round > 0 && !b.passed; if (b.lowPass) { b.passed = true; b.x = floor2(p.x + b.from2 * 420); b.end = floor2(p.x - b.from2 * 420); go2('passWarn', 0.9); } else { b.aim = near2(p.x); go2('aim', 1.25); } } }
      else if (b.mode === 's-passWarn') { b.face = -b.from2; b.y = GROUND_Y - 34; if (done) go2('pass', 1.7); }
      else if (b.mode === 's-pass') { b.x = b.start.x + (b.end - b.start.x) * k; each(() => { if (Math.abs(p.x - b.x) < 30 && p.y > GROUND_Y - 38) hurtPlayer(b.x); }); for (const u of targets()) if (Math.abs(u.x - b.x) < 30) hurtUnit(u); if (done) go2('loop', 1.3); }
      else if (b.mode === 's-aim') { if (b.t > 0.55) b.aim = near2(toward(b.aim, p.x, 200 * dt)); b.x = b.aim + b.from2 * 230; b.y = GROUND_Y - 250; b.face = -b.from2; if (done) go2('dive', 0.34); }
      else if (b.mode === 's-dive') { const q = k * k; b.x = b.start.x + (b.aim - b.start.x) * q; b.y = b.start.y + (GROUND_Y - b.start.y) * q; if (done) { b.x = b.aim; b.y = GROUND_Y; strike2(b.aim, 34, 70); thud2(b.aim); b.face = -b.from2; go2('stuck', 3.8); } }
      else if (b.mode === 's-stuck' && done) { b.round++; go2('rise', 1); } // nobody hit it: it pulls itself out
    },
    zones() { const b = boss; return b.mode === 's-aim' || b.mode === 's-dive' ? [{x: b.aim, w: 43, k: b.mode === 's-dive' ? 1 : k2()}] : b.mode === 's-passWarn' || b.mode === 's-pass' ? [{x: (b.start.x + b.end) / 2, w: Math.abs(b.end - b.start.x) / 2, k: b.mode === 's-pass' ? 1 : k2(), dir: Math.sign(b.end - b.start.x)}] : []; },
  },
  page: { // b.page: {x: its middle on the road, half: half its width, hole: the middle of the window, gap: half the window}. It stands behind the road (at b.up = 0), and lies on it at b.up = 1. b.shoved: seconds, an arrow has just pushed it back. b.inside: it stands in the window
    begin() { this.tear(); },
    tear() { const b = boss, side = Math.sign(b.x - p.x) || 1, x = clamp(p.x + side * 60, ARENA + 180, WORLD.max - 200), hole = clamp(p.x + side * (70 + Math.random() * 40), x - 130, x + 130); b.page = {x, half: 230, hole, gap: 34}; b.up = 0; b.inside = false; b.shoved = 0; b.side = side; b.face = -side; go2('tear', 1.5); },
    step(dt) {
      const b = boss, g = b.page, k = k2(), done = b.t <= 0, gap = 30; b.shoved = Math.max(0, (b.shoved || 0) - dt);
      if (b.mode === 's-tear') { const seat = clamp(g.hole + b.side * 190, WORLD.min ?? LEFT, WORLD.max - 40); b.x = b.start.x + (seat - b.start.x) * ease2(k); if (done) go2('race', 3.6); }
      else if (b.mode === 's-race') { // the page leans further and further, and the griffin wants to be in the window
        b.up = 0.16 * k; const d = Math.sign(g.hole - b.x) || 1, far = Math.abs(g.hole - b.x); if (b.shoved <= 0) { b.face = d; b.x = toward(b.x, g.hole, (b.round ? 96 : 82) * dt); } else b.x += b.push * 170 * dt * Math.min(1, b.shoved * 4); b.x = clamp(b.x, ARENA + 40, WORLD.max - 40); b.inside = Math.abs(b.x - g.hole) < gap;
        each(() => { if (far < 60 && b.shoved <= 0 && Math.abs(p.x - b.x) < 34 && p.y > GROUND_Y - 50) { p.vx = d * 260; p.thrown = Math.max(p.thrown || 0, 0.18); } }); // close to the window it butts her out: no heart lost, but she has to come back
        if (done) go2('fall', 0.42);
      }
      else if (b.mode === 's-fall') { b.up = 0.16 + 0.84 * k * k; if (done) { b.up = 1; b.inside = Math.abs(b.x - g.hole) < gap; thud2(g.x, 34); each(() => { if (Math.abs(p.x - g.x) < g.half && Math.abs(p.x - g.hole) > g.gap) hurtPlayer(g.x); }); for (const u of targets()) if (Math.abs(u.x - g.x) < g.half && Math.abs(u.x - g.hole) > g.gap) hurtUnit(u); if (b.inside) go2('smug', 1.3); else hit2(b.x, GROUND_Y - 20); } }
      else if (b.mode === 's-smug' && done) { b.round++; this.tear(); }
    },
    target: () => boss.mode === 's-race' ? {x: boss.x, y: boss.y - 34} : null,
    arrow(a) { const b = boss; if (b.mode !== 's-race' || Math.abs(a.x - b.x) > 40 || a.y < b.y - 80) return false; const d = Math.sign(a.vx) || Math.sign(b.x - p.x) || 1; loose2(a); b.push = d; b.shoved = 0.42; b.flash = 0.12; sfx.caught(); hit(0.04, 3); burst(a.x, a.y, ['#fff2dd', '#d9b25a'], 12, 130); return true; },
    zones() { const b = boss, g = b.page; if (!['s-tear', 's-race', 's-fall'].includes(b.mode) || b.mode === 's-tear' && k2() < 0.35) return []; const l = g.x - g.half, m = g.hole - g.gap, n = g.hole + g.gap, r = g.x + g.half, k = b.mode === 's-tear' ? 0 : b.mode === 's-fall' ? 1 : k2(); return [[l, m], [n, r]].map(([a, c]) => ({x: (a + c) / 2, w: (c - a) / 2, k})); },
  },
  puppet: { // b.ribbons: three [{off, cut, y}], they hang from the ceiling to its shoulders and the middle of its back at b.x + off. Each one is a hit; two may go in one pause, then it swings again. b.mid: the lowest place of the swing, it follows her while it hangs still, b.wide: how far to each side
    begin() { const b = boss; b.ribbons = [-46, 0, 46].map(off => ({off, cut: false})); b.fresh = 0; b.mid = clamp(p.x, ARENA + 170, WORLD.max - 200); b.side = Math.sign(b.x - b.mid) || 1; b.wide = 215; b.swings = 0; go2('hoist', 1.5); },
    height: s => 6 + 118 * s * s, // of its feet over the road, s: -1 to 1 along the swing
    step(dt) {
      const b = boss, k = k2(), done = b.t <= 0, at = s => { b.x = b.mid + s * b.wide; b.y = GROUND_Y - this.height(s); };
      if (b.mode === 's-hoist') { const e = ease2(k); b.x = b.start.x + (b.mid + b.side * b.wide - b.start.x) * e; b.y = b.start.y + (GROUND_Y - this.height(1) - b.start.y) * e; if (done) go2('hang', 1.1); }
      else if (b.mode === 's-hang') { if (b.t > 0.55) b.mid = toward(b.mid, clamp(p.x, ARENA + 170, WORLD.max - 200), 130 * dt); /* the ribbons run along the vault, after her */ at(b.side); b.face = -b.side; if (done) { b.fresh = 2; go2('swing', [1.4, 1.25, 1.1][b.hits]); } }
      else if (b.mode === 's-swing') { const s = b.side * Math.cos(k * Math.PI); at(s); each(() => { if (Math.abs(p.x - b.x) < 46 && b.y > GROUND_Y - 30 && p.y > b.y - 64) hurtPlayer(b.x); }); for (const u of targets()) if (Math.abs(u.x - b.x) < 40 && b.y > GROUND_Y - 30) hurtUnit(u); if (done) { b.side = -b.side; b.swings++; go2('hang', 1.3); } }
      else if (b.mode === 's-drop') { b.y = b.start.y + (GROUND_Y - b.start.y) * k * k; if (done) { b.y = GROUND_Y; thud2(b.x); b.done2 = true; b.hits = LEVEL.hits[1] - 1; go2('last', 1.4); } }
    },
    arrow(a) { // a ribbon is cut by an arrow that crosses it above the shoulders, but only once it has swung for the first time
      const b = boss; if (!['s-hang', 's-swing'].includes(b.mode)) return false; const r = b.ribbons.find(r => !r.cut && Math.abs(a.x - b.x - r.off) < 11 && a.y < b.y - 62); if (!r) return false;
      if (!b.swings || b.last2 > 0 || b.fresh < 1) return false; r.cut = true; b.fresh--; b.last2 = 0.35; r.y = a.y; sfx.rip(); loose2(a); const left = b.ribbons.filter(r => !r.cut).length; b.taken = 0; hit2(a.x, a.y, left > 0); if (!left) { b.done2 = false; go2('drop', 0.42); } return true;
    },
    target() { const b = boss, r = b.swings && b.fresh > 0 && ['s-hang', 's-swing'].includes(b.mode) && b.ribbons.find(r => !r.cut); return r ? {x: b.x + r.off, y: b.y - 90} : null; },
    zones() { const b = boss; return ['s-hang', 's-swing'].includes(b.mode) ? [{x: b.mid, w: 146, k: b.mode === 's-swing' ? 1 : k2(), dir: -b.side}] : []; },
  },
  tower: { // b.books: how many are still under it, b.gone2: [{x, y, d, t}] the ones knocked out, b.drops: [{x, t, long}] books on their way down
    begin() { const b = boss; b.books = 0; b.goal = b.round ? 4 : 3; b.gone2 = []; b.drops = []; b.jolt = 0; b.hops = b.round > 1 ? 1 : 0; b.beats = 0; b.x = floor2(b.x); go2('stack', 1.5); }, 
    high: 32,
    step(dt) {
      const b = boss, k = k2(), done = b.t <= 0; b.jolt = Math.max(0, b.jolt - dt); for (const g of b.gone2) { g.t += dt; g.x += g.d * 330 * Math.max(0, 1 - g.t * 1.6) * dt; } b.gone2 = b.gone2.filter(g => g.t < 1.6);
      for (const d of b.drops) if ((d.t -= dt) <= 0 && !d.done) { d.done = true; strike2(d.x, 24, 60); burst(d.x, GROUND_Y - 8, ['#fff2dd', '#a02b48'], 12, 130); if (!calm) shake = 3; } b.drops = b.drops.filter(d => d.t > -1);
      const seat = b.books * this.high; if (!['s-hop', 's-topple'].includes(b.mode)) b.y = toward(b.y, GROUND_Y - seat, 260 * dt);
      if (b.mode === 's-stack') { b.books = Math.min(b.goal, Math.floor(k * (b.goal + 0.99))); if (done) { b.books = b.goal; go2(b.hops ? 'hopWarn' : 'beatWarn', b.hops ? 1.2 : 0.8); } }
      else if (b.mode === 's-hopWarn') { b.face = Math.sign(p.x - b.x) || b.face; if (b.t > 0.45 || b.end == null) b.end = floor2(b.x + clamp(p.x - b.x, -150, 150)); /* the red spot stands still before it comes */ if (done) go2('hop', 0.5); }
      else if (b.mode === 's-hop') { b.x = b.start.x + (b.end - b.start.x) * ease2(k); b.lift = Math.sin(k * Math.PI) * 46; b.y = GROUND_Y - seat - b.lift; if (done) { b.lift = 0; strike2(b.x, 52, 60); thud2(b.x); b.hops = 0; go2('beatWarn', 1.4); } }
      else if (b.mode === 's-beatWarn') { b.face = Math.sign(p.x - b.x) || b.face; if (done) { b.beats++; const n = b.round ? 4 : 3; for (let i = 0; i < n; i++) b.drops.push({x: clamp(p.x + (i ? (i % 2 ? 1 : -1) * (i > 2 ? 200 : 100) : 0), LEFT + 20, WORLD.max - 20), t: 1.3 + i * 0.14, long: 1.3 + i * 0.14}); go2('sit', 2.3); } }
      else if (b.mode === 's-sit') { if (done) go2('beatWarn', 0.8); }
      else if (b.mode === 's-topple') { const d = b.face; b.x = b.start.x + d * 40 * k; b.y = b.start.y + (GROUND_Y - b.start.y) * k * k; if (done) { b.y = GROUND_Y; thud2(b.x); hit2(b.x, GROUND_Y - 20); } }
    },
    target: () => boss.books > 0 && boss.beats ? {x: boss.x, y: GROUND_Y - boss.books * 16} : null,
    arrow(a) { // the stack: 46 px to each side. It holds until its first beat of wings
      const b = boss; if (b.books < 1 || Math.abs(a.x - b.x) > 46 || a.y < GROUND_Y - b.books * this.high || !['s-sit', 's-beatWarn', 's-stack', 's-hopWarn'].includes(b.mode)) return false; const d = Math.sign(a.vx) || 1; a.mode = 'loose'; a.vx = -d * 70; a.vy = -90; if (a.ghost) a.gone = true;
      if (!b.beats || b.jolt > 0) { sfx.block(); return true; } b.books--; b.jolt = 0.4; b.gone2.push({x: b.x, y: a.y, d, t: 0}); sfx.caught(); hit(0.06, 4); burst(a.x, a.y, ['#fff2dd', '#d9b25a'], 14, 140);
      if (!b.books) { b.face = Math.sign(p.x - b.x) || 1; go2('topple', 0.5); } return true;
    },
    zones() { const b = boss; return [...b.drops.filter(d => d.t > 0).map(d => ({x: d.x, w: 34, k: 1 - d.t / d.long})), ...b.mode === 's-hopWarn' || b.mode === 's-hop' ? [{x: b.end, w: 61, k: b.mode === 's-hop' ? 1 : k2()}] : []]; },
  },
};
const play2 = () => PLAYS[SECOND.kind];
const secondZones = () => !inSecond() || ['s-hurt', 's-rise', 's-last'].includes(boss.mode) ? [] : play2().zones();
function round2() { const b = boss; b.taken = 0; b.shut = 0; b.last2 = 0; b.passed = false; b.y = GROUND_Y; pops = []; play2().begin(); }
function next3() { // the last part: the lamps go out
  const T0 = TUNE.boss, b = boss; b.hits = 0; b.second = 0; b.taken = 0; b.shut = 0; b.phase = 3; b.done2 = false; b.bows = false; b.guard = false; each(() => { p.hp = Math.min(K.maxHp, p.hp + 1); }); b.y = GROUND_Y; b.mode = 'lampsOut'; b.t = T0.lampsOut; b.turn = 0; b.leaf = T0.leaf[2]; b.call = T0.calls[2]; for (const g of bossPages()) g.want = 1; shots = shots.filter(s => !s.crane && !s.bossQuill);
}
{ const step0 = stepBoss, meets0 = arrowMeetsBoss, foot0 = footholds, calm0 = calmBoss, down0 = headDown, zones0 = dangerZones;
  headDown = (b = boss) => !inSecond(b) && down0(b); dangerZones = () => inSecond() ? secondZones() : zones0();
  calmBoss = x => { calm0(x); Object.assign(boss, {round: 0, taken: 0, last2: 0, long: 1, done2: false, start: {x: boss.x, y: boss.y}}); };
  stepBoss = function (dt) {
    const b = boss; if (!inSecond(b)) return step0(dt); if (state !== 'play' || !dt) return;
    for (const g of bossPages()) { g.want = g.up = 1; g.x = b.x; } if (b.mode === 'idle') { b.round = 0; return round2(); } // the hall has turned
    for (const n of ['flash', 'shut', 'slammed', 'last2']) b[n] = Math.max(0, (b[n] || 0) - dt); b.t -= dt; b.beak = HEAD.up[1]; const was = b.x;
    b.away = Math.abs(p.x - b.x) > 760 ? (b.away || 0) + dt : 0; if (b.away > TUNE.boss.losesYou) { say(p.x, p.y - 60, 'The Griffin lost sight of you'); return calmBoss(); }
    if (b.mode === 's-hurt') { b.y = toward(b.y, GROUND_Y, 300 * dt); if (b.t <= 0) { b.round++; go2('rise', SECOND.rise); } } else if (b.mode === 's-rise') { b.y = GROUND_Y; if (b.t <= 0) round2(); } else if (b.mode === 's-last') { if (b.t <= 0) next3(); } else play2().step(dt); b.step += Math.abs(b.x - was);
  };
  footholds = () => inSecond() ? play2().foot?.() || [] : foot0();
  arrowMeetsBoss = function (a) {
    const b = boss; if (!inSecond(b)) return meets0(a); if (play2().arrow?.(a)) return true; if (['s-hurt', 's-rise', 's-last', 's-loop', 's-aim', 's-dive', 's-stuck', 's-fall', 's-drop'].includes(b.mode) || a.age < 0.03) return false;
    if (Math.abs(a.x - b.x) < 40 && a.y < b.y - 8 && a.y > b.y - 62) { loose2(a); sfx.block(); return true; } return false; // its body: nothing to hurt
  };
}
