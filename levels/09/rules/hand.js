// The Pruning Hand, the boss of level 9 (picked by Arnaud, 2026-12-24). Its first part; what the second and third add is in rules/tide.js, laid over this.
// An iron hand on a cuff that slides along the rim. boss.x: the palm. The cuff with the wrist gears lies on boss.side (-1 left, +1 right), towards you.
// It strikes, then settles so that its wrist gears lie right behind a magnet, and opens its shears. An arrow bent into the gears jams the wrist: the petals open, and the amber seed can be shot until the arrow springs out.
const GOLEM = {top: 150, half: 62, coreX: 0, stone: [], aim: 73}; // top and aim follow its shape
const HAND = {wrist: 66, seedY: 73, seed: 30, up: 380, home: BOSS_HOME};
const wristX = () => boss.x + boss.side * HAND.wrist, inHand = x => clamp(x, FIGHT.from, FIGHT.to);
let snips = []; // {x, t}: where a shear is about to strike the road
function calmBoss(x = HAND.home) {
  boss = {x, y: GROUND_Y, phase: 1, hits: 0, mode: 'roam', dir: -1, side: -1, face: -1, step: 0, t: 0, turn: 0, call: TUNE.boss.calls[0], shut: 0, onTop: 0, flash: 0, fist: 0, slammed: 0, crumble: 0, away: 0, arm: true, lostAt: 0, lift: 0, swat: 0, open: 0, bloom: 0, cuff: 0, beat: 0, spin: 0, taken: 0, home: x, sweep: 0, vx: 0, magnet: null, jam: null};
  waves = []; rocks = []; flames = []; snips = []; gate = null; for (const g of magnets) if (g.boss) { g.call = 0; g.jam = null; }
}
function wakeBoss() {
  if (boss.mode !== 'roam' || nextRift()) return; say(boss.x, boss.y - 230, 'The hand is awake!', '#ffcb71'); boss.mode = 'roar'; boss.t = 1.3; sfx.horn(); if (!calm) shake = 6;
}
function devBoss(phase) { calmBoss(); boss.phase = phase; boss.mode = 'idle'; boss.t = 1.5; boss.arm = phase < 3; boss.x = 5420; }
function footholds() { return []; }
const seedAt = () => ({x: boss.x + boss.side * 4, y: boss.y - boss.lift - HAND.seedY});
function arrowMeetsBoss(a) {
  const b = boss; if (b.mode === 'fallen' || a.age < 0.02 || b.lift > 60 || Math.abs(a.x - b.x) > 120) return false; const s = seedAt(), d = Math.hypot(a.x - s.x, a.y - s.y); 
  if (d > (b.jam ? HAND.seed : 24)) return false;
  if (a.ghost) a.gone = true; if (b.jam && b.shut <= 0) { if (K.back) comeBack(a); else a.gone = true; hitCore(a); return true; }
  sfx.block(); burst(a.x, a.y, ['#ffd766', '#fff'], 6, 90); a.mode = 'loose'; a.vx *= -0.2; a.vy = -90; a.free = true; return true;
}
// What a magnet does with an arrow while the hand is there (see LEVEL.fly, rules/magnets.js). own: a wave that view/level.js draws itself
LEVEL.pull = (g, d, a) => {
  if (!g.boss) return; const b = boss; if (b.jam) return null; // while the wrist is jammed the way to the seed is free
  if (b.mode === 'open' && Math.abs(g.x + d * MAG.reach - wristX()) < 34) return {x: wristX(), y: MAG.gearY, boss: true};
};
LEVEL.inWrist = a => { // the bent arrow has reached the wrist
  const b = boss; if (b.mode !== 'open' || b.cuff > 0.5) { sfx.block(); say(a.x, a.y - 34, 'Closed'); a.mode = 'loose'; a.vx = b.side * 60; a.vy = -150; a.free = true; a.age = 0; return; }
  b.jam = a; b.mode = 'jam'; b.t = TUNE.boss.jam[b.phase - 1]; b.taken = 0; b.shut = 0; a.jam = {boss: true, jam: a}; a.x = wristX(); a.y = MAG.gearY; a.a = Math.PI / 2; sfx.jam(); hit(0.08, 5); burst(a.x, a.y, ['#dffcff', '#38dcff', '#ffd766'], 24, 170);
};
function unjam() { const a = boss.jam; boss.jam = null; for (const g of magnets) g.call = 0; if (a && !a.gone) { a.jam = null; comeBack(a); } }
// Two quick arrows both count (Arnaud, 2026-12-24, every boss: time to hit twice if you are really quick); the short pause only keeps one volley from counting twice.
function hitCore() {
  const T = TUNE.boss, b = boss, s = seedAt(); b.hits++; b.taken++; b.flash = 0.4; b.shut = 0.09; window.feel?.('core'); sfx.kill(); sfx.caught(); hit(0.12, 8); burst(s.x, s.y, ['#ffb12f', '#fff', '#ffe9b0'], 34, 220); shatter(s.x, s.y, 14);
  if (b.hits < LEVEL.hits[b.phase - 1]) { if (b.taken >= T.perJam) { unjam(); b.mode = 'idle'; b.t = T.gap[b.phase - 1] + 0.3; } return; }
  b.hits = 0; waves = []; rocks = []; snips = []; unjam(); if (b.phase === 3) return bossFalls();
  b.phase++; b.arm = b.phase < 3; b.lostAt = b.x; each(() => { p.hp = Math.min(K.maxHp, p.hp + 1); }); b.mode = 'roar'; b.t = 1.4; b.turn = 0; sfx.horn(); say(b.x, b.y - 230, b.phase === 2 ? 'It is angry!' : 'Its cuff opens and shuts now!', '#ffcb71');
}
function bossFalls() { // The bloom becomes the gate where the last arrow struck.
  const b = boss; window.feel?.('fall'); for (const m of mobs) m.mode = 'flee'; b.lastStrain = b.mode === 'jam' ? TUNE.boss.jam[2] + .5 - b.t : -1;
  b.iris = b.eyes; b.aperture = b.bloom; b.lostAt = b.x;
  b.mode = 'fallen'; b.crumble = b.fell = TIDE.fall; snips = [];
  const x = clamp(b.x, FIGHT.from + 40, WORLD.max - 150); gate = {x, y: GROUND_Y, steps: [], foot: x - 60, lift: false, open: false};
  buildLand(); chestLoot({x: x - 130, y: 180, q: BEST}); dropCoins(x - 100, 190, 12); if (!calm) shake = 9;
}
// It settles behind the magnet that is best for you: its wrist gears lie where a bent arrow lands.
function settle() {
  const b = boss, spots = PALMS.flatMap(x => [-1, 1].map(s => ({g: magnets.find(g => g.x === x && g.boss), s, x: x - s * (MAG.reach + HAND.wrist)}))).filter(o => o.x > FIGHT.from - 10 && o.x < WORLD.max - 70 && (p.x - o.x) * o.s > 0), side = Math.sign(p.x - b.x) || b.side;
  spots.sort((q, r) => Math.abs(q.g.x + q.s * 80 - p.x) + (q.s === side ? 0 : 120) - Math.abs(r.g.x + r.s * 80 - p.x) - (r.s === side ? 0 : 120)); const o = spots[0] || {g: magnets.find(g => g.boss), s: 1, x: PALMS[0] - MAG.reach - HAND.wrist};
  b.magnet = o.g; o.g.call = 9; b.goal = o.x; if (o.s !== b.side || Math.abs(o.x - b.x) > 260) { b.mode = 'hop'; b.next = o.s; b.t = 0; } else b.mode = 'slide';
}
// A blow that can be parried: true when she caught it.
function parried() { if (!(p.catching > 0)) return false; window.feel?.('parry'); p.catching = 0; sfx.caught(); hit(0.09, 3); say(p.x, p.y - 50, 'Parry!', '#ffd766'); p.safe = Math.max(p.safe, 0.5); return true; }
const slideTo = (x, v, dt) => { const b = boss, was = b.x; b.x = toward(b.x, inHand(x), v * dt); b.vx = (b.x - was) / dt; b.step += Math.abs(b.x - was); return Math.abs(b.x - inHand(x)) < 0.5; };
function slam() { // it lands on its fist, and a wave runs off to both sides
  const b = boss, i = b.phase - 1, T = TUNE.boss;
  b.lift = 0; b.slammed = 0.3; b.mode = 'idle'; b.t = T.gap[i] + 0.4; if (!calm) shake = 8; sfx.wall(); burst(b.x, GROUND_Y - 4, ['#ffd766', '#fff', '#c98d45'], 22, 190); for (const d of [-1, 1]) waves.push({x: b.x + d * 34, from: b.x, d, own: true}); window.feel?.('slam'); each(() => { if (Math.abs(p.x - b.x) < 44 && p.y > GROUND_Y - 90 && p.dodge <= 0) hurtPlayer(b.x); });
}
function rollCogs(n) { const b = boss; waves.push({x: b.x + b.side * 90, from: b.x, d: b.side, cog: true, own: true, n}); if (near(b.x)) tone(130, 60, 0.2, 'sawtooth', 0.08); }
function enterWorksGate() { if (state === 'play') climbOut(); }
function stepBoss(dt) {
  const T = TUNE.boss, b = boss, i = b.phase - 1; b.flash = Math.max(0, b.flash - dt); b.shut = Math.max(0, b.shut - dt); b.t -= dt; b.sweep += dt; b.vx = 0; b.slammed = Math.max(0, b.slammed - dt);
  if (!b.jam) b.spin += dt * (b.mode === 'open' ? 1.5 : 0.7); b.open = toward(b.open, ['open', 'jam', 'roar'].includes(b.mode) || b.mode === 'swatWarn' ? 1 : b.mode === 'fallen' ? 0.6 : 0.15, dt * 3.2); b.bloom = toward(b.bloom, b.jam || b.mode === 'fallen' ? 1 : 0, dt * 6);
  if (!['swatWarn', 'swat', 'swatLow'].includes(b.mode)) b.swat = toward(b.swat, 0, dt * 1.7); // -0.2: drawn back, 1: flat on the road
  if (b.mode === 'roam') { b.sweep = 0; return; } // it sleeps where it lies until the Eye wakes it
  if (b.mode === 'fallen') {
    if (!gate.open) {
      b.crumble = Math.max(0, b.crumble - dt);
      const k = clamp((b.fell - b.crumble) / 1.1, 0, 1);
      b.x = b.lostAt + (gate.x - b.lostAt) * k*k*(3-2*k);
      if (!b.crumble) gate.open = true;
    }
    // Either player can enter, even if the other has the boss's attention.
    if (gate.open) each(enterWorksGate);
    return;
  }
  b.away = Math.abs(p.x - PALMS[1]) > 860 ? b.away + dt : 0; if (b.away > T.losesYou) { unjam(); say(p.x, p.y - 60, 'The Pruning Hand lost sight of you'); return calmBoss(); }
  if ((b.call -= dt) <= 0) { b.call = T.calls[i]; for (let n = 0; n < 2 && mobs.filter(m => Math.abs(m.x - p.x) < 900).length < T.guards[i]; n++) { spawnMob(pick([['cog'], ['cog', 'bat'], ['cog', 'bat', 'rat']][i]), clamp(p.x + (n ? -380 : 380), WORLD.min, WORLD.max - 20), {raid: true, awake: true}); const m = mobs.at(-1); burst(m.x, middle(m), ['#fff', '#ffb12f'], 14, 110); } }
  for (const s of snips) { s.t -= dt; if (s.t <= 0) { s.gone = true; burst(s.x, GROUND_Y - 3, ['#ffd766', '#fff', '#ff6b62'], 9, 130); if (near(s.x)) sfx.slash(); each(() => { if (Math.abs(p.x - s.x) < 20 && p.y > GROUND_Y - (s.light ? TIDE.tearH : 62) && p.dodge <= 0) hurtPlayer(s.x); }); for (const u of targets()) if (Math.abs(u.x - s.x) < 18 && u.y > GROUND_Y - 50) hurtUnit(u); } } snips = snips.filter(s => !s.gone);
  if (b.mode === 'roar') { b.lift = toward(b.lift, 0, 400 * dt); if (b.t <= 0) { b.mode = 'idle'; b.t = 0.3; } }
  else if (b.mode === 'idle') {
    b.lift = toward(b.lift, 0, 400 * dt); if (b.t > 0) return; b.turn++;
    if (b.turn % (i > 1 ? 5 : 4) === 0) return settle(); const side = Math.sign(p.x - b.x) || 1, k = Math.random();
    if (side !== b.side || k < 0.36 && b.last !== 'lift') { b.mode = 'liftWarn'; b.t = T.liftWarn; } else if (k < 0.7 && b.last !== 'swat') { b.mode = 'come'; b.t = 1.6; } else if (i && k < 0.86) { b.mode = 'cogs'; b.t = T.wind; b.thrown = 0; b.wound = false; } else { b.mode = 'snip'; b.t = T.wind; b.thrown = 0; b.last = 'snip'; }
  }
  // Up and out of sight, and down again where you stand: the shadow on the road shows where.
  else if (b.mode === 'liftWarn') { b.last = 'lift'; b.lift = -8 * Math.sin(Math.max(0, b.t) / T.liftWarn * Math.PI); if (b.t <= 0) { b.mode = 'up'; b.t = T.hang[i] + 0.4; if (near(b.x)) sfx.swish(); } }
  else if (b.mode === 'up') { b.lift = Math.min(HAND.up, b.lift + 1100 * dt); if (b.lift > 250) { if (b.t > 0.32) slideTo(p.x, 520, dt); b.side = Math.sign(p.x - b.x) || b.side; } if (b.t <= 0) b.mode = 'fall'; }
  else if (b.mode === 'fall') { b.lift -= 1500 * dt; if (b.lift <= 0) slam(); }
  // It bends over its own wrist and slaps the road on your side.
  else if (b.mode === 'come') { b.last = 'swat'; const gap = Math.abs(p.x - b.x); if (gap < 150 || b.t <= 0 || slideTo(p.x - b.side * 135, T.slide[i], dt)) { b.mode = 'swatWarn'; b.t = T.swatWarn[i]; if (near(b.x)) tone(300, 520, 0.2, 'triangle', 0.05); } }
  else if (b.mode === 'swatWarn') { b.swat = toward(b.swat, -0.22, dt * 0.8); if (b.t <= 0) { b.mode = 'swat'; b.t = T.swat; } }
  else if (b.mode === 'swat') { b.swat = 1 - 1.22 * Math.max(0, b.t) / T.swat; if (b.t <= 0) { b.swat = 1; b.mode = 'swatLow'; b.t = 0.5; if (!calm) shake = 7; sfx.wall(); const at = b.x + b.side * 120; burst(at, GROUND_Y - 4, ['#ffd766', '#fff', '#c98d45'], 24, 190); window.feel?.('slam'); each(() => { const d = (p.x - b.x) * b.side; if (d > 20 && d < T.swatReach && p.y > GROUND_Y - 46 && p.dodge <= 0) parried() || hurtPlayer(b.x); }); for (const u of targets()) { const d = (u.x - b.x) * b.side; if (d > 20 && d < T.swatReach && u.y > GROUND_Y - 46) hurtUnit(u); } } }
  else if (b.mode === 'swatLow') { if (b.t <= 0) { b.mode = 'idle'; b.t = T.gap[i] + 0.3; } }
  // The shears stab the road one after the other; a bright ring shows each place.
  else if (b.mode === 'snip') { if (b.t <= 0) { const n = T.snips[i], d = b.thrown - (n - 1) / 2; if (b.thrown >= n) { b.mode = 'idle'; b.t = T.snipWarn + T.gap[i]; } else { if (!b.thrown) b.aimX = p.x; snips.push({x: clamp(b.thrown % 2 ? p.x : b.aimX + d * 58, LEFT, WORLD.max - 10), t: T.snipWarn, all: T.snipWarn}); b.t = 0.24; b.thrown++; } } }
  else if (b.mode === 'cogs') { b.last = 'cogs'; if (!b.wound) { if (b.t <= 0) { b.wound = true; b.away1 = false; b.t = T.cogLoop; } } // winds up, then lets one go at 30 % of every swing
    else { if (!b.away1 && b.t < T.cogLoop * 0.7) { b.away1 = true; rollCogs(b.thrown); } if (b.t <= 0) { b.away1 = false; b.t = T.cogLoop; if (++b.thrown >= T.cogs[i]) { b.mode = 'idle'; b.t = T.gap[i] + 0.5; } } } }
  else if (b.mode === 'slide') { b.magnet.call = 9; if (slideTo(b.goal, 210, dt)) openUp(); }
  else if (b.mode === 'hop') { const k = b.t = Math.max(0, b.t) + dt * 2; b.magnet.call = 9; if (!b.down) { b.lift += 900 * dt; if (b.lift > 330) { b.down = true; b.x = inHand(b.goal); b.side = b.next; } } else { b.lift = Math.max(0, b.lift - 520 * dt); if (!b.lift) { b.down = false; openUp(); } } }
  else if (b.mode === 'open') {
    b.beat += dt; const round = T.cuffOpen + T.cuffShut; b.cuff = toward(b.cuff, i === 2 && b.beat % round > T.cuffOpen ? 1 : 0, dt * 7); b.magnet.call = Math.max(b.magnet.call, 0.3);
    if (b.t <= 0 && !arrows.some(a => a.bent?.to.boss && a.mode === 'orbit' && !a.jam)) { b.magnet.call = 0; b.mode = 'idle'; b.t = T.gap[i]; b.cuff = 0; }
  }
  else if (b.mode === 'jam') { b.cuff = 0; if (b.t <= 0) { unjam(); b.mode = 'idle'; b.t = T.gap[i] + 0.2; } }
}
function openUp() { const b = boss; b.mode = 'open'; b.t = TUNE.boss.open[b.phase - 1]; b.beat = 0; b.cuff = 0; if (near(b.x)) tone(240, 480, 0.35, 'triangle', 0.06); }
