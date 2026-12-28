// The griffin's second part, the Tower of Books. Picked by Arnaud on 2026-12-28 from four films, because the old second part was "too similar to phase 1".
// It sits on a stack of giant books and beats more books down on the red spots. Every arrow knocks one book out from under it. With the last one it falls on its backside: the fall is the hit. Its beak is never the target here, and arrows spring off its body.
// Round 1: three books. Round 2: four, and more of them fall. From round 3 on: first the whole stack hops at you once. LEVEL.hits[1] falls end the part.
// Every strike is one single hit with its own warning, and nothing runs along the road after it (Arnaud, 2026-12-28: "wave when grifin impale is super haard to dodge").
// The view (view/tower.js) reads: boss.mode ('s-...'), boss.t (seconds left), boss.long (how long this mode lasts), boss.round (0, 1, 2, 3), boss.x, boss.y (its feet), boss.face,
//   boss.books (how many are still under it), boss.goal (how many there were), boss.gone2 ([{x, y, d, t}] the ones knocked out), boss.drops ([{x, t, long}] books on their way down), boss.jolt, boss.lift.
const BOOKS = {high: 32, half: 46, holds: ['s-sit', 's-beatWarn', 's-stack', 's-hopWarn']}; // px: how high one book is, half the width of the stack. holds: while it sits on them, an arrow can knock one out
const onTower = (b = boss) => b.phase === 2 && b.mode.startsWith('s-');
const goTower = (mode, t) => { const b = boss; b.mode = 's-' + mode; b.t = b.long = t; b.start = {x: b.x, y: b.y}; };
const inHall = x => clamp(x, ARENA + 130, WORLD.max - 130);
// What can be shot right now (the middle of the stack), or null. The stack holds until its first beat of wings.
const towerTarget = () => onTower() && boss.books > 0 && boss.beats && BOOKS.holds.includes(boss.mode) ? {x: boss.x, y: GROUND_Y - boss.books * BOOKS.high / 2} : null;
function startTower() { boss.round = 0; stackBooks(); }
function stackBooks() {
  const b = boss; Object.assign(b, {books: 0, goal: b.round ? 4 : 3, gone2: [], drops: [], jolt: 0, lift: 0, end: null, hops: b.round > 1 ? 1 : 0, beats: 0, taken: 0, x: inHall(b.x), y: GROUND_Y}); goTower('stack', TUNE.boss.stack);
}
// Hurts whoever stands on the road between x - half and x + half.
function bookLands(x, half) {
  each(() => { if (Math.abs(p.x - x) < half + 8 && p.y > GROUND_Y - 60) hurtPlayer(x); }); for (const u of targets()) if (Math.abs(u.x - x) < half) hurtUnit(u);
}
const thud = x => { boss.slammed = 0.3; window.feel?.('slam'); if (!calm) shake = 7; burst(x, GROUND_Y - 8, ['#fff2dd', '#a02b48', '#d9b25a'], 18, 180); };
// It has fallen: one hit.
function towerFell() {
  const b = boss, y = GROUND_Y - 20; b.hits++; b.flash = 0.35; window.feel?.('core'); sfx.kill(); sfx.caught(); hit(0.12, 8); burst(b.x, y, ['#ffd08a', '#fff', '#ff9a3c'], 34, 210); burst(b.x, b.y - 60, ['#fff2dd', '#6b2140', '#2e1c42'], 18, 170);
  if (b.hits < LEVEL.hits[1]) return goTower('hurt', TUNE.boss.dazed); b.hits = LEVEL.hits[1] - 1; goTower('last', 1.4); // the last piece of its life goes when the lamps go out
}
function stepTower(dt) {
  const b = boss, T = TUNE.boss, k = clamp(1 - b.t / b.long, 0, 1), done = b.t <= 0, was = b.x; for (const g of bossPages()) { g.want = g.up = 1; g.x = b.x; } // its silk pages stay rolled up
  b.beak = HEAD.up[1]; b.jolt = Math.max(0, b.jolt - dt); for (const g of b.gone2) { g.t += dt; g.x += g.d * 330 * Math.max(0, 1 - g.t * 1.6) * dt; } b.gone2 = b.gone2.filter(g => g.t < 1.6);
  for (const d of b.drops) if ((d.t -= dt) <= 0 && !d.done) { d.done = true; bookLands(d.x, 24); burst(d.x, GROUND_Y - 8, ['#fff2dd', '#a02b48'], 12, 130); if (!calm) shake = 3; } b.drops = b.drops.filter(d => d.t > -1);
  const seat = b.books * BOOKS.high; if (BOOKS.holds.includes(b.mode)) b.y = toward(b.y, GROUND_Y - seat, 260 * dt);
  if (b.mode === 's-stack') { b.books = Math.min(b.goal, Math.floor(k * (b.goal + 0.99))); if (done) { b.books = b.goal; b.hops ? goTower('hopWarn', T.hopWarn) : goTower('beatWarn', T.beatWarn); } }
  else if (b.mode === 's-hopWarn') { b.face = Math.sign(p.x - b.x) || b.face; if (b.t > 0.45 || b.end == null) b.end = inHall(b.x + clamp(p.x - b.x, -150, 150)); /* the red spot stands still before it comes */ if (done) goTower('hop', T.hop); }
  else if (b.mode === 's-hop') { b.x = b.start.x + (b.end - b.start.x) * k * k * (3 - 2 * k); b.lift = Math.sin(k * Math.PI) * 46; b.y = GROUND_Y - seat - b.lift; if (done) { b.lift = 0; bookLands(b.x, 52); thud(b.x); b.hops = 0; goTower('beatWarn', T.beatWarn + 0.6); } }
  else if (b.mode === 's-beatWarn') { b.face = Math.sign(p.x - b.x) || b.face; if (done) { b.beats++; for (let i = 0; i < b.goal; i++) { const t = T.bookFalls + i * 0.14; b.drops.push({x: clamp(p.x + (i ? (i % 2 ? 1 : -1) * (i > 2 ? 200 : 100) : 0), LEFT + 20, WORLD.max - 20), t, long: t}); } goTower('sit', T.sit); } }
  else if (b.mode === 's-sit') { if (done) goTower('beatWarn', T.beatWarn); }
  else if (b.mode === 's-topple') { b.x = b.start.x + b.face * 40 * k; b.y = b.start.y + (GROUND_Y - b.start.y) * k * k; if (done) { b.y = GROUND_Y; thud(b.x); towerFell(); } }
  else if (b.mode === 's-hurt') { b.y = toward(b.y, GROUND_Y, 300 * dt); if (done) { b.round++; goTower('rise', 0.8); } }
  else if (b.mode === 's-rise') { b.y = GROUND_Y; if (done) stackBooks(); }
  else if (b.mode === 's-last' && done) nextPart();
  b.step += Math.abs(b.x - was);
}
// An arrow at the stack knocks a book out, one at its body springs off.
function arrowMeetsTower(a) {
  const b = boss, back = () => { a.mode = 'loose'; a.fell = 0; a.vx = (Math.sign(a.vx) || 1) * -70; a.vy = -90; if (a.ghost) a.gone = true; }; if (!BOOKS.holds.includes(b.mode)) return false;
  if (b.books > 0 && Math.abs(a.x - b.x) <= BOOKS.half && a.y >= GROUND_Y - b.books * BOOKS.high) {
    const d = Math.sign(a.vx) || 1; back(); if (!b.beats || b.jolt > 0) { sfx.block(); return true; }
    b.books--; b.jolt = 0.4; b.gone2.push({x: b.x, y: a.y, d, t: 0}); sfx.caught(); hit(0.06, 4); burst(a.x, a.y, ['#fff2dd', '#d9b25a'], 14, 140); if (!b.books) { b.face = Math.sign(p.x - b.x) || 1; goTower('topple', 0.5); } return true;
  }
  if (a.age < 0.03 || Math.abs(a.x - b.x) >= 40 || a.y >= b.y - 8 || a.y <= b.y - 62) return false; back(); sfx.block(); return true;
}
// The red places on the road, a little wider than what hurts.
const towerZones = () => ['s-hurt', 's-rise', 's-last'].includes(boss.mode) ? [] : [...boss.drops.filter(d => d.t > 0).map(d => ({id: 'book' + d.x, x: d.x, w: 34, k: 1 - d.t / d.long})), ...boss.end != null && ['s-hopWarn', 's-hop'].includes(boss.mode) ? [{id: 'hop', x: boss.end, w: 61, k: boss.mode === 's-hop' ? 1 : 1 - boss.t / boss.long}] : []];
