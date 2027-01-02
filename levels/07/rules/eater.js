// The Fossil Eater, first part. A serpent of fossil bones. It winds itself round a high hoop, holds its tail before its one amber eye, and strikes from there. When the tail drops, the eye stands right before the hoop: shoot into the low one.
// Everything else on it is stone: arrows stay in it and carry you. Then it pours into the road and comes up at another hoop. The second and third part: rules/phases.js.
const GOLEM = {top: 232, half: 100, coreX: 116, stone: []};
const EATER = {eyeX: 116, eyeR: 17, bone: 16, skull: 24, top: 84};
// Where its bones are now, from boss.x: head [x, y] and all others.
function coilNow() {
  const l = bonesOf('coil', boss.mode, boss.t, boss.len), at = []; for (let i = 2; i < l.length; i += 2) { if (i > 2) at.push([(l[i] + l[i - 2]) / 2, (l[i + 1] + l[i - 1]) / 2]); at.push([l[i], l[i + 1]]); } return {head: [l[0], l[1]], at};
}
const meetsBone = (x, y) => { const s = coilNow(); return Math.hypot(x - s.head[0], y - s.head[1]) < EATER.skull || s.at.some(b => Math.hypot(x - b[0], y - b[1]) < EATER.bone); };
let eyeAt = () => boss.act ? actEye() : {x: boss.x + EATER.eyeX, y: RING_Y};
const leftIt = () => heroes().every(q => q.x < LINES[LAST] - 360); // standing behind the last wall, as far back as the travel portal, is not leaving the fight (Arnaud, 2027-01-01)
const coiled = () => !['dive', 'travel', 'rise', 'fallen'].includes(boss.mode), eyeOpen = () => boss.mode === 'open' && boss.shut <= 0;
const bossDoes = (mode, t) => { boss.mode = mode; boss.t = boss.len = t; }, lerpTo = (a, b, k) => a + (b - a) * k;
calmBoss = function (x = BOSS_HOME) {
  unstow();
  boss = {x, y: GROUND_Y, phase: 1, hits: 0, mode: 'roam', dir: -1, face: -1, step: 0, t: 4, len: 4, turn: 0, call: TUNE.boss.call, shut: 1, onTop: 0, flash: 0, slammed: 0, crumble: 0, away: 0, arm: true, to: x, from: x, aim: x, taken: 0, flinch: 0, stall: 0, act: 0, blow: 0, bitten: 0};
  waves = []; rocks = []; flames = []; gate = null;
};
LEVEL.eyeLit = h => !boss.act && eyeOpen() && h.hi.x === boss.x; // the pair before the open eye shines
LEVEL.how = () => eyeOpen() ? eyeHint() : 'Stay clear until its eye opens';
LEVEL.frame = () => { // where the view looks: at her and the whole serpent, or her and the way out
  if (gate) return lerpTo(p.x + clamp((gate.x - p.x) / 2, -170, 170) + 10, boss.x, clamp(boss.crumble / boss.len * 1.7, 0, 1)); if (!awake() || Math.abs(boss.x - p.x) >= 460) return undefined;
  return boss.act ? boss.cx : coiled() ? (Math.min(p.x - 60, boss.x - 140) + Math.max(p.x + 60, boss.x + 230)) / 2 : lerpTo(p.x, clamp(boss.to, p.x - 260, p.x + 260), 0.4);
};
// The near shoulder of link 27 stays planted as the ribs breathe.
LEVEL.wakeAt = () => ({x: boss.x - 193, y: GROUND_Y - 70, z: -2.25});
LEVEL.wakeWide = 273;
wakeBoss = function () { if (boss.mode !== 'roam' || nextRift()) return; bossDoes('roar', 2.3); sfx.kill(); if (!calm) shake = 6; };
footholds = function () {
  if (boss.act || !coiled() || Math.abs(p.x - boss.x) > 260) return [];
  const arch = coilNow().at.some(b => Math.abs(b[0]) < 45 && Math.abs(b[1] - EATER.top - 16) < 36);
  return [...arch ? [{x: boss.x - 38, y: EATER.top, w: 76, boss: true}] : [], ...arrows.filter(a => a.mode === 'planted').map(a => ({x: a.x - Math.cos(a.a) * 9 - 15, y: a.y - 2, w: 30, boss: true, arrow: a}))];
};
arrowMeetsBoss = function (a) {
  if (boss.act) return arrowMeetsAct(a);
  if (!coiled()) return false; const through = a.twin?.boss && a.vx > 0, e = eyeAt(), bounce = () => { if (a.ghost) a.gone = true; a.mode = 'loose'; a.fell = 0; a.vx = -70; a.vy = -90; };
  if (['roam', 'roar', 'idle', 'open'].includes(boss.mode) && Math.abs(a.x - e.x) < EATER.eyeR && Math.abs(a.y - e.y) < EATER.eyeR + 3) { // the eye, or the tail before it. Only a straight shot gets in under the brow
    const open = eyeOpen() && a.vx > 0 && Math.abs(a.vy) < Math.abs(a.vx) * 0.6; bounce(); if (open) hitCore(); else { sfx.block(); burst(a.x, a.y, ['#ffd98a', '#fff'], 6, 80); wakeBoss(); } return true;
  }
  if (through) return false; // from the hoop it flies in front of the coil
  if (a.age < 0.03 || !meetsBone(a.x - boss.x, a.y)) return false;
  sfx.block(); a.mode = 'planted'; a.fist = false; a.age = 0; a.hold = a.ghost ? 5 : TUNE.boss.arrowHold; burst(a.x, a.y, ['#e8cfa0', '#b7793f'], 5, 50); wakeBoss(); return true;
};
const shed = () => { for (const a of arrows) if (a.mode === 'planted') { a.mode = 'loose'; a.vx = (a.x < boss.x ? -1 : 1) * 60; a.vy = -60; } };
const allOff = () => each(() => { if (p.on?.boss) throwOff(); });
hitCore = function (power = 1) {
  const T = TUNE.boss; boss.hits += power; boss.taken++; boss.flash = 0.35; boss.shut = boss.taken < T.perOpen ? 0.12 : 0.45; /* a quick second arrow counts too (Arnaud, 2026-12-24: time to hit twice) */ window.feel?.('core'); sfx.kill(); sfx.caught(); hit(0.12, 8); const e = eyeAt(); burst(e.x, e.y, ['#ffb52e', '#fff3c0', '#ff7a1e'], 34, 210); burst(e.x - 40, e.y - 30, ['#e8cfa0', '#b7793f', '#2a2540'], 16, 170);
  if (boss.hits < LEVEL.hits[boss.phase - 1]) { if (boss.taken >= T.perOpen) boss.t = Math.min(boss.t, 0.4); return; } boss.hits = 0; waves = []; rocks = [];
  if (boss.phase === 3) return bossFalls();
  boss.phase++; each(() => { p.hp = Math.min(K.maxHp, p.hp + 1); }); boss.morph = {x: boss.x, side: boss.side, age: boss.len - boss.t}; startAct(boss.phase); say(e.x, 60, boss.phase === 2 ? 'It is angry!' : 'It bites its own tail!', '#ffb0a0'); // rules/phases.js goes on from here
};
// Its body lies down as a gentle ramp to the cave door in the cliff, close to her, so that the door is in the picture. The hoops that stood there go down with it.
bossFalls = function () {
  window.feel?.('fall'); for (const m of mobs) m.mode = 'flee'; bossDoes('fallen', 4.65); boss.crumble = boss.len; shed();
  const x0 = clamp(boss.x - 198, LEFT, WORLD.max - 270), steps = [...Array(6)].map((_, i) => ({x: x0 + i * 26, y: 297 - i * 15, w: i === 5 ? 110 : 26, h: 12, stair: true, solid: true}));
  gate = {x: steps[5].x + 68, y: steps[5].y, steps, firm: false, foot: x0, lift: false, open: false}; for (const h of hoops) if (h.i === 90) h.shut = true; buildLand(); chestLoot({x: x0 - 60, y: 200, q: BEST}); dropCoins(x0 - 40, 220, 14);
};
stairsStop = function (b, half, feet) { // she walks up, no need to jump
  // One-way from below. Anyone under the landing can walk out on either side.
  const last = gate.steps[5], end = last.x + last.w - half;
  if (b === p && feet <= last.y + .5 && b.x > end && b.x <= last.x + last.w && b.vx > 0) { b.x = end; b.vx = 0; }
  const s = gate.steps.findLast(s => b.x > s.x - half * 0.4);
  if (!s || b.x > s.x + s.w || b.vy < 0 || b.y < s.y) return;
  if (feet <= s.y + .5 || (feet - s.y < 20 && b.vx > 0)) { b.y = s.y; b.vy = 0; b.ground = true; b.on = s; }
};
function slam() { boss.slammed = 0.3; window.feel?.('slam'); if (!calm) shake = 7; const d = p.x < boss.x + 40 ? -1 : 1, x = boss.x - 100 + d * 40; waves.push({x, from: x, d, own: true}); burst(x, 306, ['#d99a62', '#8a4a5a', '#fff'], 16, 160); } // own: drawn by view/level.js
function spit() { const e = eyeAt(), n = 3; for (let i = 0; i < n; i++) { const goal = clamp(p.x + (i - (n - 1) / 2) * 62, LEFT, WORLD.max - 10), t = 1.15 + i * 0.09, x = e.x - 50, y = e.y + 20; rocks.push({x, y, goal, vx: (goal - x) / t, vy: (300 - y - 0.5 * TUNE.boss.rockGravity * t * t) / t}); } }
// The head snaps down on the road where she stood when it began. blow counts its strikes, so that each strike bites each player once (boss.bitten is every player's own).
const strikes = mode => { boss.blow++; bossDoes(mode, TUNE.boss[mode]); };
function bite() {
  const b = boss; if (b.bitten === b.blow || Math.abs(p.x - b.aim) > 34 || p.y < GROUND_Y - 52) return; if (p.catching > 0) { window.feel?.('parry'); p.catching = 0; b.bitten = b.blow; sfx.caught(); hit(0.09, 3); say(p.x, p.y - 50, 'Parry!', '#ffd766'); b.parried = true; return; } if (hurtPlayer(b.aim + 40)) b.bitten = b.blow;
}
const nextRing = () => RINGS.filter(x => x !== boss.x).sort((a, b) => Math.abs(a - p.x) - Math.abs(b - p.x))[0];
function opens() { const T = TUNE.boss, b = boss; bossDoes('open', T.open[b.phase - 1] + (b.phase === 1 && !b.hits ? 1.2 : 0)); b.shut = T.drops; b.taken = 0; b.parried = false; } // longer until the first hit, so there is time to see it
function leaves() { const b = boss; allOff(); shed(); b.to = nextRing(); b.from = b.x; bossDoes('dive', TUNE.boss.dive); }
stepBoss = function (dt) {
  const T = TUNE.boss, b = boss; if ((b.morph || b.mode === 'fallen') && !dt) return; b.flash = Math.max(0, b.flash - dt); b.shut = b.mode === 'open' ? Math.max(0, b.shut - dt) : 1; b.slammed = Math.max(0, b.slammed - dt); b.t -= dt;
  if (b.mode === 'roam') {
    // Let an impact already in flight die out forwards if the wall falls.
    if (orb.on === 'boss' && orb.mode === 'fire' || !b.lit) b.beamPeak = b.lit || 0;
    if (Math.abs(p.x - b.x) < T.sight) wakeBoss();
    return;
  }
  if (b.mode === 'fallen') {
    b.t = b.crumble = Math.max(0, b.crumble - dt); if (b.crumble <= b.len * .28) gate.firm = true;
    if (b.crumble <= b.len * .68 && hoops.at(-1)?.i === 90) hoops.pop();
    if (!b.crumble) gate.open = true;
    climbOut(); return;
  }
  b.away = leftIt() && Math.abs(p.x - b.x) > 900 ? b.away + dt : 0; if (b.away > T.losesYou && coiled()) { shed(); say(p.x, p.y - 60, 'The Fossil Eater lost sight of you'); return calmBoss(); }
  if (b.act) return stepAct(dt); // the second and third part: rules/phases.js
  if ((b.call -= dt) <= 0) { b.call = T.call; for (let i = 0; i < 2 && mobs.filter(m => Math.abs(m.x - b.x) < 900).length < T.guards; i++) { spawnMob('hopper', clamp(b.x + (i ? -360 : 190), WORLD.min, WORLD.max - 20), {raid: true, awake: true}); const m = mobs.at(-1); if (m) burst(m.x, middle(m), ['#ff8a5c', '#fff'], 14, 110); } }
  const next = () => { bossDoes('idle', T.gap[0]); };
  if (coiled() && arrows.some(a => a.mode === 'planted')) { const s = coilNow(), all = s.at.concat([s.head]); for (const a of arrows) if (a.mode === 'planted' && !all.some(q => Math.hypot(a.x - b.x - q[0], a.y - q[1]) < 48)) { a.mode = 'loose'; a.vx = 0; a.vy = -40; } } // the bones moved away from under it
  if (b.mode === 'roar') { if (b.t <= 0) b.phase > 1 ? bossDoes('dive', T.dive) : bossDoes('idle', 0.5); }
  else if (b.mode === 'idle') {
    if ((b.flinch = Math.max(0, b.flinch - dt)) > 0 && (b.stall += dt) < 0.5) b.t = Math.max(b.t, 0.2); // the soldiers' arrows make it flinch, but may not keep it from its next move
    if (b.t <= 0) { b.stall = 0; const n = b.turn++ % 4, gap = Math.abs(p.x - b.x); // attack, open, moves on, open: never more than one attack between two chances
      if (n % 2) opens(); else if (n === 2 || gap > 480) leaves();
      else { const r = Math.random(); b.aim = p.x; if (gap < 330 && r < 0.45) bossDoes('strikeWarn', T.strikeWarn); else if (r < 0.75 && !p.on?.boss) bossDoes('sweepWarn', T.sweepWarn); else bossDoes('spitWarn', T.spitWarn); } } }
  else if (b.mode === 'strikeWarn') { if (b.t > 0.28) b.aim = clamp(p.x, b.x - 330, b.x + 330); if (b.t <= 0) { strikes('strike'); sfx.slash(); } }
  else if (b.mode === 'strike') { if (b.t < T.strike * 0.6) bite(); if (b.t <= 0) { b.slammed = 0.3; if (!calm) shake = 5; burst(b.aim, 306, ['#d99a62', '#fff'], 14, 140); for (const u of targets()) if (Math.abs(u.x - b.aim) < 36) hurtUnit(u); if (b.parried) { b.turn = 2; opens(); } else bossDoes('back', T.back[0]); } } // parried: its eye lies open at once
  else if (b.mode === 'back') { if (b.t <= 0) next(); }
  else if (b.mode === 'sweepWarn') { if (b.t <= 0) { bossDoes('sweep', T.sweep); b.lashed = false; } }
  else if (b.mode === 'spitWarn') { if (b.t <= 0) { bossDoes('spit', T.spit); spit(); } }
  else if (b.mode === 'sweep' || b.mode === 'spit') { if (b.mode === 'sweep' && !b.lashed && b.t <= 0.2) { b.lashed = true; slam(); } if (b.t <= 0) next(); }
  else if (b.mode === 'open') { if (b.t <= 0) next(); }
  else if (b.mode === 'dive') { if (Math.random() < 0.4) burst(b.x + 60, 308, ['#d99a62', '#8a4a5a'], 3, 110); if (b.t <= 0) b.phase > 1 ? startAct(2) : bossDoes('travel', T.travel); }
  else if (b.mode === 'travel') { // only the spines show
    const x = b.from + (b.to - b.from) * (1 - b.t / b.len); if (Math.random() < 0.5) burst(x, 309, ['#d99a62', '#8a4a5a', '#fff'], 2, 90); if (b.t <= 0) { b.x = b.to; bossDoes('rise', T.rise); } }
  else if (b.mode === 'rise') { if (Math.random() < 0.4) burst(b.x + (Math.random() - 0.3) * 160, 308, ['#d99a62', '#8a4a5a'], 3, 120); if (b.t <= 0) bossDoes('idle', 0.35); }
  if (state !== 'play') return;
  b.onTop = p.on?.boss && p.y < RING_Y - 60 ? b.onTop + dt : 0; if (b.onTop > T.topTime) { throwOff(); b.onTop = 0; if (!calm) shake = 5; }
};
devBoss = function (phase) { calmBoss(); boss.phase = phase; startAct(phase); };
// Simple phone controls, where she shoots by herself (controls/controls.js): into the low hoop, into the great hoop behind her, up at the eye.
Object.assign(LEVEL, {
  barTop: () => boss.act > 0, // in the two great scenes its life stands at the top
  aims: 'At the Fossil Eater she shoots when its eye is open: stand before the low hoop, between the great hoops, or below the eye', warns: ['strikeWarn', 'sweepWarn', 'spitWarn', 'leapWarn', 'rollWarn'],
  aim({fly, angleTo}) {
    const b = boss, e = eyeAt();
    if (b.act === 3 && /^roll/.test(b.mode)) { // the rim that comes towards her: a gap in its scales
      const x = rimsAt(b.mode === 'roll' ? rolled(1 - b.t / b.len) : 0).find(x => (p.x - x) * b.side > 0 && Math.abs(p.x - x) < 300 && !bareAt(x, 18)); if (x === undefined) return null; const at = bonesNow().at, d = Math.sign(x - p.x);
      for (const up of [0.05, 0.2, 0.4]) { const a = Math.atan2(-up, d); if (fly(a, (x, y) => at.some(q => Math.hypot(x - b.cx - q[0], y - q[1]) < EATER.bone) ? 'body' : y > GROUND_Y ? 'ground' : null) === 'body') return a; } return null;
    }
    if (!eyeOpen()) return null;
    if (b.act === 3) { const a = angleTo(e, 0); return fly(a, (x, y) => Math.hypot(x - e.x, y - e.y) < 40 ? 'eye' : y > GROUND_Y ? 'ground' : null) === 'eye' ? a : null; }
    const [x0, y0, r, d] = b.act === 2 ? [b.cx - b.side * ARENA2.hoop, ARENA2.y, ARENA2.r - 8, -b.side] : [b.x - RING_LOW, LOW, HOOP.r - 4, 1]; if ((x0 - p.x) * d < 8) return null;
    for (const up of [0, 0.05, 0.1, 0.2, -0.1, -0.2]) { const a = Math.atan2(-up, d); if (fly(a, (x, y) => (x - x0) * d >= 0 ? Math.abs(y - y0) < r ? 'in' : 'by' : y > GROUND_Y ? 'ground' : null) === 'in') return a; }
    return null;
  }});
