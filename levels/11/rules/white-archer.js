// The White Archer.
// A huntress as high as the hedge on the body of a white greyhound. Her antler bow covers her mask and every arrow glances off or stays in her harness (you can climb on those).
// She draws, a red arrow glows; strike it down in the air and the bow sinks for one breath: now the mask can be hit. Three parts of the fight, ending at the royal gate.
// Thirteen hits in all (LEVEL.hits). In part 1 she is the Archer; parts 2 and 3 are in forms.js, which this file asks for: boss.form is 'archer', 'stag' or 'bow'.
const GOLEM = {coreX: 0, get top() { return stagOn() ? 262 : 172; }, get half() { return stagOn() ? STAG.half : 62; }}; // its measures change with its shape
const HUNTRESS = {mask: [50, 146], sunk: [70, 130], kneel: [76, 98], bow: [90, 134], wide: 26, back: 104}; // forward of her middle, above the ground; px
const HOME = [ARENA + 110, WORLD.max - 120]; // how far she goes to each side
// The fight's progress is never lost without a reason the player can see (Arnaud, 2026-12-31). She stays within REACH.room of Sella by herself and comes back when Sella steps away. Only when everybody has gone further from her lawn than REACH.gone, back into the garden, does she lie down, and then her wounds stay: boss.kept = [part, hits], and the Eye wakes her into the same part.
const REACH = {room: 700, back: 480, gone: 760};
const inReach = x => clamp(clamp(x, p.x - REACH.room, p.x + REACH.room), HOME[0], HOME[1]);
const alone = () => heroes().every(q => q.x < HOME[0] - REACH.gone);
function comeBackTo() { // everybody is far away: she goes there instead of attacking from where nobody sees her
  const b = boss; if (!heroes().every(q => Math.abs(q.x - b.x) > REACH.room)) return; const goal = clamp(p.x + Math.sign(b.x - p.x) * REACH.back, HOME[0], HOME[1]); if (Math.abs(goal - b.x) < 120) return;
  b.goal = goal; b.face = Math.sign(goal - b.x); const mode = b.form === 'stag' ? 'leapWarn' : 'gallopWarn'; turnTo(mode, TUNE.boss[b.form === 'bow' ? 'sinkWarn' : mode]);
}
function lieDown() {
  const b = boss, kept = b.phase > 1 || b.hits ? [b.phase, b.hits] : null; shed(); shots = shots.filter(s => !s.big); say(p.x, p.y - 60, kept ? 'The White Archer lies down, but her wounds stay' : 'The White Archer lies down again'); calmBoss(); boss.kept = kept;
}
function fightOn() { // she is up again: back into the part she was in, with the wounds she had
  const b = boss, [part, hits] = b.kept; b.kept = null; b.phase = part; b.hits = hits; b.call = TUNE.boss.calls[part - 1];
  if (part === 1) turnTo('idle', 0.65); else if (part === 2) turnTo('kneel', WILDS.change.kneel); // the hedges close around her once more
  else { b.form = 'bow'; b.grown = 0; b.goal = clamp(p.x + (Math.sign(b.x - p.x) || 1) * 380, HOME[0], HOME[1]); if (Math.abs(b.goal - b.x) < 60) return turnTo('grow', WILDS.bow.grow); b.face = Math.sign(b.goal - b.x); b.met = false; turnTo('gallop', Math.abs(b.goal - b.x) / TUNE.boss.gallop + 0.2); } // a few steps to where Sella sees all of it, and the garden rises as her bow
}
const herHurt = () => boss.kept ? (LEVEL.hits.slice(0, boss.kept[0] - 1).reduce((n, k) => n + k, 0) + boss.kept[1]) / LEVEL.hits.reduce((n, k) => n + k, 0) : bossHurt(); // for her look: asleep she still shows what she has lost
LEVEL.noBar = () => !!boss.kept; // no life bar until she is up: it would show a full one
// What she shot and Sella struck comes back to her (Arnaud, 2026-12-28): {kind: 'arrow', 'tine' or 'cypress', x, y, a: where it flies now, from: {x, y, a: where it flew before}, t: seconds since the clash, long: seconds until it hits her}
let back = null;
const BACK = {turn: 0.16, v: 460, least: 0.5, most: 0.8}; // turn: it hangs in the air for so long, turning round
let rolls = []; // what runs along the ride: dust from the stag's hooves, leaves from her bow (leaves) and waves of wine (wine): {x, from, d, v, high, reach}
function maskAt() { const other = formMask(); if (other) return other; const b = boss, m = b.mode === 'open' ? HUNTRESS.sunk : b.mode === 'kneel' || b.mode === 'fallen' ? HUNTRESS.kneel : HUNTRESS.mask; return {x: b.x + b.face * m[0], y: b.y - m[1]}; }
const bowAt = () => ({x: boss.x + boss.face * HUNTRESS.bow[0], y: boss.y - HUNTRESS.bow[1]});
calmBoss = (x = BOSS_HOME) => {
  boss = {x, y: GROUND_Y, phase: 1, hits: 0, mode: 'roam', dir: -1, face: -1, step: 0, t: 2, turn: 0, call: TUNE.boss.calls[0], shut: 1, onTop: 0, flash: 0, fist: 0, slammed: 0, crumble: 0, away: 0, taken: 0, speed: 0, aim: 0, long: 1, form: 'archer', grown: 0, kept: null};
  waves = []; rocks = []; flames = []; rolls = []; hounds = []; halves = []; back = null; gate = null;
};
// She calls the pack: a big breath in and a roar, and at the end of it the monsters come.
const packRoom = () => mobs.filter(m => Math.abs(m.x - boss.x) < 900).length < TUNE.boss.guards[boss.phase - 1];
function callPack() { const b = boss; for (let i = 0; i < 2 && packRoom(); i++) { spawnMob(pick([['setter'], ['setter', 'page'], ['setter', 'page', 'kite']][b.phase - 1]), clamp(b.x + (i ? -330 : 230), WORLD.min, WORLD.max - 20), {raid: true, awake: true}); const m = mobs.at(-1); burst(m.x, middle(m), ['#fff', '#e4a654'], 14, 110); } }
const turnTo = (mode, t) => { boss.mode = mode; boss.t = boss.long = t; };
// Shared by the sleeping skeleton and the Eye. Distances are in the rig's
// metres, with +z along the hound's nose. All angles are absolute.
const slumber = {}, brow = {};
function huntEase(t, a, b) {
  const x = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
}
function huntBeat(t, a, b, c) {
  return huntEase(t, a, b) * (1 - huntEase(t, b, c));
}
LEVEL.doze = (clock, lit) => {
  const d = slumber, air = Math.sin(clock * Math.PI / 2);
  // If the wall fell, recover lit at the cut from its quarter-per-second
  // decay. Fade the shock from that pose, never play the kick backwards.
  const cut = orb.mode === 'dark' ? orb.t : 0;
  const live = orb.mode === 'dark' ? 1 - huntEase(cut, 0, .38) : +(orb.on === 'boss' && orb.mode === 'fire');
  const at = lit + .25 * cut, k = EYE.knocks;
  const t = (at - k[0]) * EYE.wake, u = (at - k[1]) * EYE.wake, v = (at - k[2]) * EYE.wake;
  const shock = live * (.46 * huntBeat(t, 0, .068, .39) + .75 * huntBeat(u, 0, .076, .46) + huntBeat(v, 0, .08, .53));
  const stir = live * (.35 * huntBeat(t, .05, .155, .52) + .62 * huntBeat(u, .05, .175, .54) + huntBeat(v, .06, .2, .72));
  const grip = huntEase((lit - k[1]) * EYE.wake, .115, .31), lift = huntEase((lit - k[2]) * EYE.wake, .09, .3);
  d.air = air;
  d.paw = live * huntBeat(t, .105, .256, .68);
  d.toe = huntEase((lit - k[0]) * EYE.wake, .14, .3);
  d.slip = grip + live * .58 * huntBeat(u, .16, .34, .77);
  d.grip = grip;
  d.catch = live * huntBeat(u, .104, .25, .71);
  d.light = live * huntBeat(v, .13, .235, .62);
  d.stir = stir;
  d.y = 1.54 + .096 * air + .22 * stir + .13 * lift;
  d.z = 1.53 - .19 * stir;
  d.pitch = -.017 - .022 * air - .057 * stir;
  d.lean = 1.14 - .057 * air - .116 * stir - .046 * grip - .102 * lift;
  d.nod = 1.12 - .05 * air - .39 * shock - .045 * grip - .22 * lift;
  d.look = .95 + .13 * shock;
  return d;
};
LEVEL.wakeWide = 151;
LEVEL.wakeAt = () => {
  // stepOrb asks for the contact just before committing this tick's lit.
  const d = LEVEL.doze(now, orb.mode === 'fire' ? Math.min(1, orb.t / EYE.wake) : boss.lit);
  const {sin, cos} = Math, p = d.pitch, n = .55 * d.lean + .45 * d.nod;
  const forward = 1.91 * sin(d.lean) + .575 * sin(n);
  const face = .702 * sin(d.nod) + 1.118 * cos(d.nod);
  const x = forward * sin(.176) + face * sin(d.look);
  const z = d.z + .93 * sin(p) + .32 * cos(p) + forward * cos(.176) + face * cos(d.look);
  const h = d.y + .93 * cos(p) - .32 * sin(p) + 1.91 * cos(d.lean) + .575 * cos(n) + .702 * cos(d.nod) - 1.118 * sin(d.nod);
  brow.x = boss.x + 20 * (x * sin(.34) - z * cos(.34));
  brow.y = boss.y - 20 * h;
  brow.z = x * cos(.34) + z * sin(.34);
  return brow;
};
// Later pack calls use the same roar mode.
const firstHunt = b => b.phase === 1 && b.mode === 'roar' && !b.calls;
wakeBoss = () => {
  if (boss.mode !== 'roam' || nextRift()) return; boss.face = -1; turnTo('roar', 2.6); if (!calm) shake = 6;
};
// The ledge on the hound travels with the haunches. Move its riders
// after landing so next tick's one-way platform still catches their feet.
function backHeight() {
  if (boss.mode === 'roam') return 60;
  if (!firstHunt(boss)) return HUNTRESS.back;
  return 60 + (HUNTRESS.back - 60) * huntEase(boss.long - boss.t, .66, 1.14);
}
function rideUp() {
  if (p.on?.boss && !p.on.arrow && p.ground) p.y = boss.y - backHeight();
}
footholds = () => {
  if (changingHunt()) return [];
  if (boss.form === 'stag') return [...formSteps(), ...(boss.mode === 'leap' ? [] : arrows.filter(a => a.mode === 'planted').map(a => ({x: a.x - Math.cos(a.a) * 9 - 15, y: a.y - 2, w: 30, boss: true, arrow: a})))];
  if (['fallen', 'gallop', 'kneel'].includes(boss.mode) || Math.abs(p.x - boss.x) > 200) return [];
  return [{x: boss.x - boss.face * 44 - 38, y: boss.y - backHeight(), w: 76, boss: true}, ...arrows.filter(a => a.mode === 'planted').map(a => ({x: a.x - Math.cos(a.a) * 9 - 15, y: a.y - 2, w: 30, boss: true, arrow: a}))];
};
// Her outline, seen from the side: the hound's body, and the woman that grows out of its shoulders.
const onHer = (x, up) => { const f = x * boss.face; return f > -78 && f < 66 && up > 58 && up < 102 || f > 14 && f < 66 && up >= 102 && up < 172; };
arrowMeetsBoss = a => {
  if (boss.mode === 'fallen' || changingHunt()) return false; if (boss.form === 'stag') return arrowMeetsStag(a); const x = a.x - boss.x, up = boss.y - a.y, m = maskAt(), glance = () => { if (a.ghost) a.gone = true; a.mode = 'loose'; a.vx = (x < 0 ? -1 : 1) * 70; a.vy = -90; };
  if (Math.hypot(a.x - m.x, a.y - m.y) < HUNTRESS.wide) { const bare = boss.mode === 'open' && boss.shut <= 0; glance(); if (bare) hitCore(); else sfx.block(); return true; }
  if (a.age < 0.03 || !onHer(x, up)) return false;
  if (boss.mode === 'gallop' || boss.mode === 'kneel' || up > 104) { glance(); sfx.block(); return true; }
  sfx.block(); a.mode = 'planted'; a.age = 0; a.hold = TUNE.boss.arrowHold; if (a.ghost) a.hold = Math.min(a.hold, 5); burst(a.x, a.y, ['#fff', '#e4a654'], 5, 50); wakeBoss(); return true;
};
const shed = () => { for (const a of arrows) if (a.mode === 'planted') { a.mode = 'loose'; a.vx = (a.x < boss.x ? -1 : 1) * 60; a.vy = -60; } };
const backTo = () => boss.form === 'stag' ? ahead(150, 238) : boss.form === 'bow' ? ahead(88, 108) : bowAt(); // the bow before her mask, the brow under the broken tine, the hand that holds the garden bow
function sendBack(s, x, y) { // her arrow was struck: she sees it come, and it is her own arrow that stuns her
  const b = boss; if (!awake() || ['kneel', 'open', 'hurt', 'dread', 'ram', 'rise', 'burst', 'grow'].includes(b.mode)) return openHer();
  for (const o of shots) if (o.big && !o.gone) { o.gone = true; burst(o.x, o.y, ['#ff3a4e', '#fff'], 8, 90); }
  const to = backTo(); back = {kind: s.cypress ? 'cypress' : s.tine ? 'tine' : 'arrow', x, y, a: Math.atan2(to.y - y, to.x - x), from: {x, y, a: s.a}, t: 0, long: BACK.turn + clamp(Math.hypot(to.x - x, to.y - y) / BACK.v, BACK.least - BACK.turn, BACK.most - BACK.turn)};
  b.face = Math.sign(p.x - b.x) || b.face; turnTo('dread', back.long); if (near(x)) sfx.swish();
}
function stepBack(dt) {
  const b = boss, to = backTo(), o = back; b.y = toward(b.y, GROUND_Y, 700 * dt); if (!o) return openHer();
  o.t += dt; const k = clamp((o.t - BACK.turn) / (o.long - BACK.turn), 0, 1); o.x = o.from.x + (to.x - o.from.x) * k; o.y = o.from.y + (to.y - o.from.y) * k; if (k < 1) return;
  back = null; b.y = GROUND_Y; b.flash = 0.1; b.struck = {x: to.x, y: to.y, a: o.a, kind: o.kind}; hit(0.14, 9); window.feel?.('slam'); burst(to.x, to.y, ['#fff', '#ffd766', '#ff3a4e', '#ff9a3d'], 38, 280); if (near(to.x)) sfx.kill();
  if (o.kind !== 'cypress') spent.push({x: to.x, y: to.y, vx: -Math.cos(o.a) * 60, vy: -170, a: o.a, age: 0, mode: 'loose', big: true}); // it falls at her feet: Sella's to pick up
  openHer();
}
function openHer() { // stunned: the mask is bare
  const b = boss, T = TUNE.boss; if (!awake() || b.mode === 'kneel') return; for (const s of shots) if (s.big && !s.gone) { s.gone = true; burst(s.x, s.y, ['#ff3a4e', '#fff'], 8, 90); }
  if (b.mode === 'open' || b.mode === 'hurt' || ['ram', 'rise', 'burst', 'grow'].includes(b.mode)) return; b.taken = 0; b.shut = 0; b.face = Math.sign(p.x - b.x) || b.face; turnTo('open', (WILDS[b.form]?.open || T.open) + (b.phase === 1 && !b.hits ? 0.9 : 0)); if (b.form === 'stag') { hounds.forEach(endHound); if (!b.hits) say(p.x, p.y - 60, 'Climb its antlers!', '#ffd766'); } if (b.phase === 1 && b.hits < 2) say(maskAt().x, maskAt().y - 34, 'Now, her mask!', '#ffd766'); // longer until the first hit, so there is time to understand it
}
hitCore = () => {
  const T = TUNE.boss, b = boss, m = maskAt(); b.hits++; b.taken++; b.flash = 0.35; b.shut = 0.08; /* two arrows shot one right after the other both count (Arnaud, 2026-12-24), two of one shot do not */ sfx.kill(); sfx.caught(); hit(0.12, 8); burst(m.x, m.y, ['#ffd766', '#fff', '#ff9a3d'], 34, 220);
  window.feel?.('core');
  if (b.hits < LEVEL.hits[b.phase - 1]) { if (b.taken >= (WILDS[b.form]?.perOpen || T.perOpen)) { offHer(); turnTo('hurt', 0.75); } return; }
  b.hits = 0; rolls = []; rocks = []; shots = shots.filter(s => !s.big); hounds.forEach(endHound); shed(); if (b.phase === 3) { each(() => { if (p.on?.boss) { p.on = null; p.ground = false; } }); return bossFalls(); }
  b.phase++; b.turn = 0; each(() => { p.hp = Math.min(K.maxHp, p.hp + 2); }); if (b.form === 'stag') { turnTo('burst', WILDS.change.burst); return; } turnTo('kneel', WILDS.change.kneel);
};
const offHer = () => each(() => { if (p.on?.boss) throwOff(); });
bossFalls = () => { // the gate threshold stays on the ride at her feet
  window.feel?.('fall'); for (const m of mobs) m.mode = 'flee'; boss.y = GROUND_Y; boss.mode = 'fallen'; boss.crumble = boss.long = 4.65; shed(); shots = [];
  const x = clamp(boss.x, HOME[0], WORLD.max - 110);
  gate = {x: x + 48 /* the middle of the doorway: the open door leaf stands left of it, and hid whoever left there */, y: GROUND_Y, steps: [], foot: x - 60, lift: false, open: false}; buildLand(); chestLoot({x: x - 210, y: 190, q: BEST}); dropCoins(x - 190, 130, 12);
};
function loose() { // her big red arrow
  const b = boss, T = TUNE.boss, o = bowAt(), v = T.shot, a = b.aim; shots.push({x: o.x, y: o.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, a, big: true, own: true, wall: 0}); /* she never harms the city (Arnaud, 2026-12-25) */ if (!calm) shake = Math.max(shake, 3); (sfx.bigshot || sfx.shoot)();
}
const aimAt = () => { const o = bowAt(); return Math.atan2(p.y - 20 - o.y, p.x - o.x); };
// Her paws hurt only where they come down; the wave is an attack of its own (Arnaud, 2026-12-28: never a wave right behind a blow): she draws her antler bow through the leaves on the ride and sweeps a wave of them at Sella.
const SWEEP = {start: 96, near: 150, done: 0.62}; // near: closer than this the hound stamps instead
function sweepLeaves() { const b = boss; if (!calm) shake = 4; roll(b.x + b.face * SWEEP.start, b.x, b.face, {leaves: true}); burst(b.x + b.face * SWEEP.start, 302, ['#d8703a', '#ffb46a', '#8a3340'], 18, 160); }
function stompDown() { const b = boss; b.slammed = 0.35; window.feel?.('slam'); if (!calm) shake = 9; tone(90, 30, 0.4, 'sawtooth', 0.14); burst(b.x + b.face * 70, 306, ['#d9c08a', '#fff'], 18, 150); if ((p.x - b.x) * b.face > 0 && Math.abs(p.x - b.x) < 104 && p.y > GROUND_Y - 40 && p.dodge <= 0) hurtPlayer(b.x); for (const u of targets()) if ((u.x - b.x) * b.face > 0 && Math.abs(u.x - b.x) < 104) hurtUnit(u); }
const roll = (x, from, d, o = {}) => rolls.push({x, from, d, high: 16, v: TUNE.boss.waveSpeed, reach: TUNE.boss.waveReach, ...o});
LEVEL.hazards = dt => {
  for (const w of rolls) {
    w.x += w.d * w.v * dt; if (Math.abs(w.x - p.x) < 11 && p.y > GROUND_Y - w.high) hurtPlayer(w.x);
    if (Math.abs(w.x - w.from) > w.reach || (w.d < 0 && town.walls.some(o => o.hp > 0 && o.x < w.from && Math.abs(w.x - o.x) < 24))) w.gone = true;
  }
  rolls = rolls.filter(w => !w.gone);
};
stepBoss = dt => {
  if (!dt && (changingHunt() || boss.mode === 'fallen')) return;
  const T = TUNE.boss, b = boss, was = b.x; b.flash = Math.max(0, b.flash - dt); b.shut = Math.max(0, b.shut - dt); b.slammed = Math.max(0, b.slammed - dt); b.t -= dt;
  if (b.mode === 'roam') { b.speed = 0; b.dir = 0; b.face = -1; return; } // asleep: only the Eye on the last wall wakes her
  if (firstHunt(b)) {
    // The Eye sets woke to zero earlier in the very same step.
    if (b.woke != null) b.t = b.long - b.woke;
    b.onTop = 0;
    each(rideUp);
    if (b.t <= 0) b.kept ? fightOn() : turnTo('idle', .65);
    return;
  }
  if (b.mode === 'fallen') {
    b.speed = 0; b.crumble = Math.max(0, b.crumble - dt); if (!b.crumble) gate.open = true;
    climbOut(); return;
  }
  b.away = alone() ? b.away + dt : 0; if (b.away > T.losesYou) return lieDown();
  if (dt && b.mode === 'idle' && b.t <= 0) comeBackTo();
  b.call -= dt;
  const gap = p.x - b.x, look = () => { if (Math.abs(gap) > 40) b.face = Math.sign(gap); }, rest = (more = 0) => turnTo('idle', T.gap + more);
  if (b.mode === 'dread') stepBack(dt); else if (b.form === 'stag') stepStag(dt); else if (b.form === 'bow') stepBow(dt);
  else if (b.mode === 'roar' || b.mode === 'kneel') { if (b.t <= 0) { if (b.mode === 'kneel' && nextForm()) return; if (b.calls) callPack(); b.calls = false; look(); turnTo('idle', 0.4); } }
  else if (b.mode === 'idle') {
    look(); const far = Math.abs(gap), want = far < 170 && !p.on?.boss ? -1 : far > 330 ? 1 : 0; b.x = clamp(b.x + b.face * want * T.walk * dt, HOME[0], HOME[1]); // keeps the distance of an archer
    if (b.t <= 0 && b.call <= 0) { b.call = T.calls[b.phase - 1]; if (packRoom()) { b.calls = true; turnTo('roar', T.roar); } }
    else if (b.t <= 0) { b.turn++; const n = b.turn % 3; // every third move at the latest is a shot she can answer: never more than two between
      if (n === 1 || b.turn < 3) { b.aim = aimAt(); turnTo('draw', T.draw + (b.turn === 1 ? 0.5 : 0)); if (b.turn < 5 && !b.hits) say(b.x, b.y - 200, 'Shoot her arrow out of the air!', '#fff'); }
      else if (n === 2) { const mode = far < SWEEP.near ? 'stompWarn' : 'sweepWarn'; turnTo(mode, T[mode]); }
      else { b.goal = clamp(p.x + Math.sign(gap) * 270, HOME[0], HOME[1]); if (Math.abs(b.goal - b.x) < 200) b.goal = inReach(b.x < (HOME[0] + HOME[1]) / 2 ? HOME[1] : HOME[0]); b.face = Math.sign(b.goal - b.x); turnTo('gallopWarn', T.gallopWarn); } } }
  else if (b.mode === 'draw') { if (b.t > 0.16) { look(); b.aim = aimAt(); } if (b.t <= 0) { loose(); turnTo('loose', 0.7); } }
  else if (b.mode === 'loose') { if (b.t <= 0) rest(); }
  else if (b.mode === 'open') { if (b.t <= 0) rest(0.2); }
  else if (b.mode === 'hurt') { if (b.t <= 0) rest(); }
  else if (b.mode === 'stompWarn') { if (b.t > 0.25) look(); if (b.t <= 0) { b.landed = false; turnTo('stomp', 0.62); } }
  else if (b.mode === 'stomp') { if (!b.landed && b.long - b.t >= 1 / 6) { b.landed = true; stompDown(); } if (b.t <= 0) rest(-0.1); } // her paws reach the road a sixth of a second after she lets herself fall
  else if (b.mode === 'sweepWarn') { if (b.t > 0.25) look(); if (b.t <= 0) { sweepLeaves(); turnTo('sweep', SWEEP.done); } }
  else if (b.mode === 'sweep') { if (b.t <= 0) rest(0.3); } // the wave has gone by before she begins anything else
  else if (b.mode === 'gallopWarn') { if (b.t <= 0) { shed(); offHer(); b.met = false; turnTo('gallop', Math.abs(b.goal - b.x) / T.gallop + 0.2); } }
  else if (b.mode === 'gallop') { b.x += clamp(b.goal - b.x, -T.gallop * dt, T.gallop * dt); if (!b.met && p.dodge <= 0 && (p.x - b.x) * b.face > -40 && (p.x - b.x) * b.face < 66 && p.y > b.y - 92) { b.met = hurtPlayer(b.x); } for (const u of targets()) if (Math.abs(u.x - b.x) < 40) hurtUnit(u); if (Math.random() < 0.3) burst(b.x - b.face * 60, 308, ['#d9c08a', '#c9803a'], 2, 70); if (Math.abs(b.goal - b.x) < 2 || b.t <= 0) { b.face = Math.sign(p.x - b.x) || b.face; rest(-0.25); } }
  if (state !== 'play') return; const moved = b.x - was; if (dt) b.speed = moved / dt; if (moved) { b.step += Math.abs(moved); for (const a of arrows) if (a.mode === 'planted') a.x += moved; if (p.on?.boss) p.x += moved; }
  b.onTop = p.on?.boss && !p.on.arrow && !p.on.stair ? b.onTop + dt : 0; if (b.onTop > T.topTime && b.mode !== 'open') { throwOff(); b.onTop = 0; if (!calm) shake = 5; }
};
devBoss = phase => { calmBoss(); boss.x = BOSS_HOME - 60; boss.phase = phase; boss.form = phase === 2 ? 'stag' : 'bow'; boss.call = 8; turnTo('idle', 0.9); }; // the developer menu starts in the requested shape

/* ---------- on simple phone controls, where Sella shoots by herself ---------- */
LEVEL.warns = ['draw', 'stompWarn', 'sweepWarn', 'gallopWarn', 'tineWarn', 'rakeWarn', 'bellWarn', 'leapWarn', 'bigDraw', 'pluckWarn', 'shakeWarn', 'sinkWarn'];
LEVEL.aims = 'At the White Archer she waits for the red arrow, strikes it down, and then shoots the golden mask';
LEVEL.aim = ({fly, angleTo, free}) => {
  const b = boss, big = shots.filter(s => s.big && !s.gone && (p.x - s.x) * s.vx > 0).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0];
  if (big && Math.abs(big.x - p.x) < 420) { const a = angleTo(big, 0); return free(a, big) ? a : null; }
  if (b.mode !== 'open' || b.shut > 0) return null; const m = maskAt(), to = angleTo({x: m.x, y: m.y}, 0);
  for (const off of [0, -0.05, 0.05, -0.1, 0.1]) if (fly(to + off, (x, y) => Math.hypot(x - m.x, y - m.y) < 24 ? 'mask' : b.form === 'stag' && onAntlers((x - b.x) * b.face, b.y - y) || y > GROUND_Y ? 'no' : null) === 'mask') return to + off; return null;
};
