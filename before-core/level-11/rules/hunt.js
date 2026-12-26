// Elevenfold, level 11, The Last Hunt: everything that differs from level 1's rules. Loaded after folk.js; changes the numbers of data.js in place and replaces the boss.
// THE RULE OF THE FLOOR: an arrow of Sella's that meets an enemy arrow head on strikes it down. Both fall on the ride and can be picked up. Whoever shot it stands wide open for a moment.
// Wait for their arrow and you stop it, or shoot first and give them time to hop aside.
const refill = (list, ...items) => list.splice(0, list.length, ...items);
const TOWER_SIZE = 0.85; // the decks where the archers stand, in px
[5.24, 5.94, 6.64, 7.44].forEach((m, i) => STAGES[i].deck = Math.round(m * TOWER_SIZE * 20) - 7); [41, 72, 86, 99].forEach((top, i) => STAGES[i].top = top); // the wagons that close the ride: an archer stands on top of each
Object.assign(LEVEL, {number: 11, dry: true, name: 'The Last Hunt', boss: 'The White Archer', done: 'The top of the castle comes next.', way: 'Go through the royal gate', how: 'Shoot her arrow out of the air, then hit her mask'});

/* ---------- the land ---------- */
refill(WOODS, [1360, 1860], [2560, 3020], [3680, 4120]); refill(PLAINS, [1910, 2500], [3060, 3640]); refill(VISTAS);
// Hunting stands beside the ride: [x, y of the platform, width, model]. Every one can be reached with a double jump from the ground or from the one before it.
{ const WIDE = [70, 90, 120]; refill(RUINS, ...[[2570, 242, 78, 0], [2712, 192, 78, 2], [3610, 242, 78, 0], [3752, 192, 78, 2]].map(([x, y, w, art]) => ({x: x + (w - WIDE[art]) / 2, y, w: WIDE[art], h: 10, art}))); } // two between the wall and each portal, so nothing stands in front of farms and houses
refill(CHESTS, {x: 1590, y: 312, q: 0, coins: 4}, {x: 2751, y: 192, q: 1, coins: 6, guard: 'td'}, {x: 3791, y: 192, q: 2, coins: 10, guard: 'tst'}, {x: 4360, y: 312, q: 3, coins: 14, guard: 'bts'});

/* ---------- the hunt: four monsters. The names of level 1 in shared code stand for these (role) ---------- */
LEVEL.role = {dewcap: 'setter', tuskling: 'page', stinger: 'kite', thornboar: 'boar', pebbler: 'boar', stiltwick: 'kite'};
for (const k in MOBS) delete MOBS[k];
Object.assign(MOBS, {
  page: {trick: {dodge: 0.45}, does: 'sting', hp: 2, speed: 76, hw: 12, h: 44, reach: 235, warn: 0.66, rest: 1.05, wall: 2, coins: 0.25, jumps: true}, // a bronze hare in a green coat: crouches, aims, shoots level. Hops over your arrow while it isn't aiming
  setter: {does: 'leap', hp: 1, speed: 112, hw: 17, h: 24, reach: 84, warn: 0.42, rest: 0.45, wall: 1, coins: 0.08, jumps: true, mouth: [24, 17]}, // runs for fallen arrows and carries them off
  kite: {does: 'dive', act: 1.05, hp: 1, speed: 104, hw: 17, h: 24, reach: 170, warn: 0.55, rest: 1.2, wall: 1, coins: 0.25, flies: true, high: 132}, // above every straight shot; shoots down as it dives
  boar: {does: 'charge', hp: 5, speed: 56, hw: 27, h: 42, reach: 210, warn: 0.62, rest: 0.8, wall: 6, coins: 0.8, spiky: true, wants: 'wall'}, // iron in front, soft behind
});
Object.assign(DROP, {page: 0.025, setter: 0.015, kite: 0.03, boar: 0.09});
COMERS.splice(0, 9, 'dtd', 'dtdd', 'dtsdt', 'dtdsdb', 'tdsdtb', 'tdsbtds'); // who comes, by the number of walls the town has: hounds and hares first, kites over the third garden, boars from the fourth
Object.assign(NIGHT, {first: 6, more: 3, most: 27});
Object.assign(TUNE, {nightMax: 52, spawnOver: 22, riftCrowd: 4, riftSees: 310, startCoins: 17}); // shorter nights, smaller guards at the portals and a quicker first day than in level 1
LEVEL.shielded = (m, vx, vy) => m.kind === 'boar' && m.mode !== 'stun' && vx * m.face < 0 && vy < Math.abs(vx) * 0.9;

/* ---------- arrow against arrow ---------- */
const CLASH = {reach: 15, big: 27, see: 250, cone: 0.42, bigCone: 0.7, turn: 5, stun: 1.35, foeStays: 14}; // reach: how near two arrows must pass. see, cone, turn: her arrows lean a little towards one that comes at them
let clashes = 0;
function meetShot(a, dt) {
  let best = CLASH.see, off = 0; const dir = Math.atan2(a.vy, a.vx), v = Math.hypot(a.vx, a.vy) || 1;
  for (const s of shots) {
    if (s.ally || s.gone) continue; const dx = s.x - a.x, dy = s.y - a.y, d = Math.hypot(dx, dy), w = Math.hypot(s.vx, s.vy) || 1, against = (a.vx * s.vx + a.vy * s.vy) / v / w;
    if (against > -0.35) continue; if (d < (s.big ? CLASH.big : CLASH.reach)) { clash(a, s); return true; }
    const to = Math.atan2(dy, dx) - dir, o = Math.atan2(Math.sin(to), Math.cos(to)); if (d < best && Math.abs(o) < (s.big ? CLASH.bigCone : CLASH.cone)) { best = d; off = o; }
  }
  if (off) { const n = dir + clamp(off, -CLASH.turn * dt, CLASH.turn * dt); a.vx = Math.cos(n) * v; a.vy = Math.sin(n) * v; }
  return false;
}
function clash(a, s) {
  const x = (a.x + s.x) / 2, y = (a.y + s.y) / 2, side = Math.sign(a.vx) || 1; s.gone = true; clashes++; stats.clashes = (stats.clashes || 0) + 1; (LEVEL.sparks ||= []).push({x, y, big: !!s.big, a: a.a});
  if (a.ghost) a.gone = true; else { a.mode = 'loose'; a.age = 0; a.vx = -side * (24 + Math.random() * 26); a.vy = -150; }
  if (!s.cypress) arrows.push({x, y, vx: side * (24 + Math.random() * 26), vy: -190, a: s.a, age: 0, mode: 'loose', pierce: 0, struck: new Set(), foe: true, big: !!s.big, tine: !!s.tine});
  hit(s.big ? 0.1 : 0.06, s.big ? 6 : 2); burst(x, y, ['#fff', '#ffd766', '#24eaff', '#ff3a4e'], s.big ? 30 : 16, s.big ? 260 : 190); if (near(x)) (sfx.clash || sfx.caught)();
  if (s.big) { if (s.cypress) splitTree(s, x, y); return openHer(); } const m = s.by; if (m && !m.dead && mobs.includes(m)) { m.mode = 'stun'; m.t = CLASH.stun; m.hp = 1; m.tricked = true; m.startled = true; } // it stands there with its ears up: one arrow is enough now
}
LEVEL.fly = (a, dt) => {
  if (a.foe) return false; if (meetShot(a, dt) || arrowMeetsHound(a)) return true;
  if (awake() && boss.open > 0 && boss.mode === 'open') { const m = maskAt(), dx = m.x - a.x, dy = m.y - a.y, d = Math.hypot(dx, dy), dir = Math.atan2(a.vy, a.vx), v = Math.hypot(a.vx, a.vy), o = Math.atan2(dy, dx) - dir, off = Math.atan2(Math.sin(o), Math.cos(o)); // while the mask is bare her arrows find it more easily
    if (d < 300 && Math.abs(off) < 0.55) { const n = dir + clamp(off, -6 * dt, 6 * dt); a.vx = Math.cos(n) * v; a.vy = Math.sin(n) * v; a.age = Math.min(a.age, 0.2); } }
  return false;
};
LEVEL.shot = (s, dt) => {
  if (s.ally) return false;
  if (!s.by && !s.big) s.by = mobs.filter(m => MOBS[m.kind].does === 'sting' || MOBS[m.kind].does === 'dive').sort((a, b) => Math.hypot(a.x - s.x, a.y - 14 - s.y) - Math.hypot(b.x - s.x, b.y - 14 - s.y))[0];
  if (s.big) { s.age = (s.age || 0); if (Math.hypot(s.x - p.x, s.y - (p.y - 19)) < 19 && p.dodge <= 0 && p.catching <= 0 && hurtPlayer(s.x - s.vx)) { s.gone = true; return true; } }
  return false;
};

/* ---------- how they move ---------- */
const lying = m => arrows.filter(a => a.mode === 'stuck' && a.rests && !a.wanted?.dead && (!a.wanted || a.wanted === m || !mobs.includes(a.wanted)) && Math.abs(a.x - m.x) < 230 && Math.abs(a.y - m.y) < 14 && !wallBetween(a.x, m.x)).sort((a, b) => Math.abs(a.x - m.x) - Math.abs(b.x - m.x))[0];
const wallBetween = (a, b) => town.walls.some(w => w.hp > 0 && (w.x - a) * (w.x - b) < 0);
LEVEL.mob = (m, dt) => {
  const T = MOBS[m.kind]; if (m.mode !== 'stun') m.startled = false;
  if (m.kind === 'page') {
    if (m.mode === 'rest' && m.t < T.rest - 0.3) { m.tricked = m.tricked && Math.random() > dt * 0.8; const dx = p.x - m.x; if (m.ground && Math.abs(dx) < 120 && !m.hunts && !wallBefore(m.x)) { m.vx = -Math.sign(dx) * 105; m.back = 0.1; } } // steps back when you come close
    m.back = Math.max(0, (m.back || 0) - dt);
  }
  if (m.kind === 'setter') {
    if (m.fetch) { const a = m.fetch; m.t -= 0; m.run += dt * 16; m.flash = Math.max(0, m.flash);
      if (a.gone || a.mode !== 'stuck' || m.mode === 'stun') { m.fetch = null; if (m.mode !== 'stun') { m.mode = 'rest'; m.t = 0.3; } }
      else { m.wait2 -= dt; m.face = Math.sign(a.x - m.x) || m.face; m.vy = Math.min(TUNE.maxFall, m.vy + TUNE.gravity * dt); m.mode = m.wait2 > 0 ? 'warn' : 'act'; m.vx = m.wait2 > 0 ? 0 : m.face * 255; if (m.wait2 <= 0) strike(m, 22, 26); fall(m, dt, 6);
        if (Math.abs(a.x - m.x) < 16) { a.mode = 'held'; a.by = m; m.holds = a; m.fetch = null; m.mode = 'carry'; m.t = 2.6; m.face = Math.sign(m.x - p.x) || 1; burst(a.x, a.y, ['#fff', '#d9c08a'], 6, 60); if (near(m.x)) sfx.swish(); } return true; } }
    if (m.mode === 'carry') { m.run += dt * 15; m.vy = Math.min(TUNE.maxFall, m.vy + TUNE.gravity * dt); const w = wallBefore(m.x); if (w && m.x < w.x + 60) m.face = 1; m.vx = m.face * 175; fall(m, dt, 6); // it keeps away from you, then lets go
      if (m.t <= 0) { const a = m.holds; if (a && a.mode === 'held') { a.mode = 'loose'; a.vx = 0; a.vy = -60; a.age = 0; a.wanted = m; } m.holds = null; m.sated = 6; m.mode = 'rest'; m.t = 0.4; } return true; }
    m.sated = (m.sated || 0) - dt; if (!m.sated || m.sated <= 0) if (m.mode === 'walk' && m.ground && Math.abs(m.x - p.x) < 420) { const a = lying(m); if (a) { a.wanted = m; m.fetch = a; m.wait2 = 0.4; m.struck = false; m.hitUnits = null; m.face = Math.sign(a.x - m.x) || m.face; if (near(m.x)) tone(520, 620, 0.05, 'square', 0.02); } else m.sated = 0.25; }
  }
  if (T.does === 'dive' && m.mode === 'act') { // swoops along, looses one arrow down its own line of flight, and climbs back over the hedge
    const o = m.prey && m.prey.x !== undefined ? m.prey : null, wall = wallBefore(m.x), gx = o ? o.x : m.prey === 'wall' ? wall?.x ?? 0 : 0, gy = o ? o.y - 20 : GROUND_Y - 34, down = m.t > 0.5; if (m.struck === false) m.face = Math.sign(gx - m.x) || m.face;
    const vx = down ? m.face * 150 : -m.face * 120, vy = down ? 130 : (GROUND_Y - T.high - m.y) * 3; m.vx = toward(m.vx, vx, 900 * dt); m.vy = toward(m.vy, clamp(vy, -190, 150), 900 * dt); m.x += m.vx * dt; m.y = Math.min(GROUND_Y - 60, m.y + m.vy * dt);
    if (m.struck === false && m.t < 0.62) { m.struck = true; const x = m.x + m.face * 12, y = m.y - 8, a = Math.atan2(gy - y, gx - x); shots.push({x, y, vx: Math.cos(a) * 225, vy: Math.sin(a) * 225, a, by: m, wall: m.prey === 'wall' ? T.wall : 0}); if (near(m.x)) tone(900, 400, 0.12, 'sawtooth', 0.04); }
    if (wall && m.x < wall.x + 14 + T.hw) m.x = wall.x + 14 + T.hw; if (m.t <= 0) { m.mode = 'rest'; m.t = T.rest; } return true;
  }
  return false;
};
LEVEL.reset = () => { clashes = 0; LEVEL.sparks = []; LEVEL.hounds = []; LEVEL.halves = []; };
// An arrow of yours that is still out after 15 seconds flies home, wherever it is, also out of a setter's jaws (Arnaud, 2026-12-24). One that is planted in the boss stays your step while it holds.
const ARROW_BACK = 15, ARROW_LATE = 6; // at most this long on its way
function lostArrow(a, dt) {
  a.out = (a.out || 0) + dt; if (a.mode === 'planted' || a.out < ARROW_BACK) return;
  if (a.mode !== 'home') { if (a.by?.holds === a) a.by.holds = null; comeBack(a); }
  a.late = (a.late || 0) + dt; if (a.late > ARROW_LATE) { a.gone = true; p.arrows++; sfx.pick(); }
}
// Every arrow of the enemy that crosses hers in the air falls with it, however fast both are (Arnaud, 2026-12-25). `crossing` is in rules/crossing.js; that file finds nothing left to do here. The rain of arrows counts too.
function crossAll(dt) {
  for (const a of arrows) {
    if (a.mode !== 'fly' || a.foe || a.gone) continue; let hitBy = null, at = 2;
    for (const s of [...shots, ...rocks]) { if (s.ally || s.gone || s.big || !(s.a !== undefined || s.feather)) continue; CROSS.near = s.feather ? 18 : 11; const t = crossing(a, s, dt); CROSS.near = 11; if (t !== null && t < at) { at = t; hitBy = s; } } // what falls from the sky is met a little more easily: her arrows don't lean towards it
    if (hitBy) { hitBy.a ??= Math.atan2(hitBy.vy, hitBy.vx); a.x += a.vx * dt * at; a.y += a.vy * dt * at; hitBy.x += hitBy.vx * dt * at; hitBy.y += hitBy.vy * dt * at; clash(a, hitBy); }
  }
  rocks = rocks.filter(r => !r.gone);
}
LEVEL.step = dt => { crossAll(dt); stepForms(dt); for (const a of arrows) { if (a.gone) continue; if (a.foe) { if (a.mode === 'stuck' && a.age > CLASH.foeStays) a.gone = true; } else if (!a.ghost) lostArrow(a, dt); } };

/* ---------- the White Archer ---------- */
// A huntress as high as the hedge on the body of a white greyhound. Her antler bow covers her mask and every arrow glances off or stays in her harness (you can climb on those).
// She draws, a red arrow glows; strike it down in the air and the bow sinks for one breath: now the mask can be hit. Three parts of the fight; each ends with her on her knees.
Object.assign(GOLEM, {top: 172, half: 62, coreX: 0, stone: []});
const HUNTRESS = {mask: [50, 146], sunk: [70, 130], kneel: [76, 98], bow: [90, 134], wide: 26, back: 104}; // forward of her middle, above the ground; px
Object.assign(TUNE.boss, {perOpen: 2, gap: [0.85, 0.6, 0.42], draw: [1.2, 0.95, 0.8], open: [3, 2.4, 2], shot: [275, 325, 365], stompWarn: 1, rainWarn: 0.8, gallopWarn: 0.95, gallop: 430, waveSpeed: 265, waveReach: 430, arrowHold: [12, 8, 6], calls: [17, 13, 11], guards: [1, 2, 3], sight: 430, topTime: 2.6, walk: 70, roar: 1.05});
// How many hits each part of the fight takes: 10 in all, a third less than the 15 before (Arnaud, 2026-12-24: "every boss should have 1/3 less life its too hard").
TUNE.boss.hitsOf = [3, 4, 3]; // the stag gives three hits an opening: with 3 it would be over after one climb
Object.defineProperty(TUNE.boss, 'hitsPerPhase', {get: () => TUNE.boss.hitsOf[boss.phase - 1], enumerable: true, configurable: true});
const HOME = [ARENA + 110, WORLD.max - 120];
function maskAt() { const wildMask = formMask(); if (wildMask) return wildMask; const b = boss, m = b.mode === 'open' ? HUNTRESS.sunk : b.mode === 'kneel' || b.mode === 'fallen' ? HUNTRESS.kneel : HUNTRESS.mask; return {x: b.x + b.face * m[0], y: b.y - m[1]}; }
const bowAt = () => ({x: boss.x + boss.face * HUNTRESS.bow[0], y: boss.y - HUNTRESS.bow[1]});
function calmBoss(x = BOSS_HOME - 160) {
  boss = {x, y: GROUND_Y, phase: 1, hits: 0, mode: 'roam', dir: -1, face: -1, step: 0, t: 2, turn: 0, call: TUNE.boss.calls[0], shut: 1, onTop: 0, flash: 0, fist: 0, slammed: 0, crumble: 0, away: 0, arm: true, lostAt: 0, open: 0, taken: 0, speed: 0, aim: 0, left: 0, long: 1, form: 'archer', wild: WILD, grown: 0};
  size();
  waves = []; rocks = []; flames = []; gate = null;
}
// She calls the pack: a big breath in and a roar, and at the end of it the monsters come.
const packRoom = () => mobs.filter(m => Math.abs(m.x - boss.x) < 900).length < TUNE.boss.guards[boss.phase - 1];
function callPack() { const b = boss; for (let i = 0; i < 2 && packRoom(); i++) { spawnMob(pick([['setter'], ['setter', 'page'], ['setter', 'page', 'kite']][b.phase - 1]), clamp(b.x + (i ? -330 : 230), WORLD.min, WORLD.max - 20), {raid: true, awake: true}); const m = mobs.at(-1); burst(m.x, middle(m), ['#fff', '#e4a654'], 14, 110); } }
const turnTo = (mode, t) => { boss.mode = mode; boss.t = boss.long = t; };
function wakeBoss() {
  if (boss.mode !== 'roam' || nextRift()) return; say(boss.x, boss.y - 206, 'The last hunt begins', '#ffb0a0'); boss.face = Math.sign(p.x - boss.x) || -1; turnTo('roar', 1.5); if (!calm) shake = 6;
}
function footholds() {
  if (boss.form === 'stag') return [...formSteps(), ...(boss.mode === 'leap' ? [] : arrows.filter(a => a.mode === 'planted').map(a => ({x: a.x - Math.cos(a.a) * 9 - 15, y: a.y - 2, w: 30, boss: true, arrow: a})))];
  if (['fallen', 'gallop', 'kneel'].includes(boss.mode) || Math.abs(p.x - boss.x) > 200) return [];
  return [{x: boss.x - boss.face * 44 - 38, y: boss.y - HUNTRESS.back, w: 76, boss: true}, ...arrows.filter(a => a.mode === 'planted').map(a => ({x: a.x - Math.cos(a.a) * 9 - 15, y: a.y - 2, w: 30, boss: true, arrow: a}))];
}
// Her outline, seen from the side: the hound's body, and the woman that grows out of its shoulders.
const onHer = (x, up) => { const f = x * boss.face; return f > -78 && f < 66 && up > 58 && up < 102 || f > 14 && f < 66 && up >= 102 && up < 172; };
function arrowMeetsBoss(a) {
  if (boss.mode === 'fallen' || a.foe) return false; if (boss.form === 'stag') return arrowMeetsStag(a); const x = a.x - boss.x, up = boss.y - a.y, m = maskAt(), glance = () => { if (a.ghost) a.gone = true; a.mode = 'loose'; a.vx = (x < 0 ? -1 : 1) * 70; a.vy = -90; };
  if (Math.hypot(a.x - m.x, a.y - m.y) < HUNTRESS.wide) { const bare = boss.mode === 'open' && boss.shut <= 0; glance(); if (bare) hitCore(); else sfx.block(); return true; }
  if (a.age < 0.03 || !onHer(x, up)) return false;
  if (boss.mode === 'gallop' || boss.mode === 'kneel' || up > 104) { glance(); sfx.block(); return true; }
  sfx.block(); a.mode = 'planted'; a.fist = false; a.age = 0; a.hold = TUNE.boss.arrowHold[boss.phase - 1]; if (a.ghost) a.hold = Math.min(a.hold, 5); burst(a.x, a.y, ['#fff', '#e4a654'], 5, 50); wakeBoss(); return true;
}
const shed = () => { for (const a of arrows) if (a.mode === 'planted') { a.mode = 'loose'; a.vx = (a.x < boss.x ? -1 : 1) * 60; a.vy = -60; } };
function openHer() { // her arrow was struck down
  const b = boss, T = TUNE.boss; if (!awake() || b.mode === 'kneel') return; for (const s of shots) if (s.big && !s.gone) { s.gone = true; burst(s.x, s.y, ['#ff3a4e', '#fff'], 8, 90); }
  if (b.mode === 'open' || b.mode === 'hurt' || ['ram', 'rise', 'burst', 'grow'].includes(b.mode)) return; b.taken = 0; b.shut = 0; b.left = 0; b.face = Math.sign(p.x - b.x) || b.face; turnTo('open', (wild() ? WILDS[b.form].open : T.open[b.phase - 1]) + (b.phase === 1 && !b.hits ? 0.9 : 0)); if (b.form === 'stag') { LEVEL.hounds.forEach(endHound); if (!b.hits) say(p.x, p.y - 60, 'Climb its antlers!', '#ffd766'); } b.open = b.t; if (b.phase === 1 && b.hits < 2) say(maskAt().x, maskAt().y - 34, 'Now, her mask!', '#ffd766'); // longer until the first hit, so there is time to understand it
}
function hitCore() {
  const T = TUNE.boss, b = boss, m = maskAt(); b.hits++; b.taken++; b.flash = 0.35; b.shut = 0.08; /* two arrows shot one right after the other both count (Arnaud, 2026-12-24), two of one shot do not */ sfx.kill(); sfx.caught(); hit(0.12, 8); burst(m.x, m.y, ['#ffd766', '#fff', '#ff9a3d'], 34, 220);
  if (b.hits < T.hitsPerPhase) { if (b.taken >= (wild() ? WILDS[b.form].perOpen : T.perOpen)) { b.open = 0; if (p.on?.boss) throwOff(); turnTo('hurt', 0.75); } return; }
  b.hits = 0; b.open = 0; waves = []; rocks = []; shots = shots.filter(s => !s.big); LEVEL.hounds.forEach(endHound); if (p.on?.boss) throwOff(); shed(); if (b.phase === 3) return bossFalls();
  b.phase++; b.turn = 0; p.hp = Math.min(K.maxHp, p.hp + (b.wild ? 2 : 1)); if (b.form === 'stag') { turnTo('burst', WILDS.change.burst); return; } turnTo('kneel', 2.1); say(m.x, m.y - 40, b.phase === 2 ? 'She takes a second arrow' : 'She will not miss again', '#ffb0a0');
}
function bossFalls() {
  for (const m of mobs) m.mode = 'flee'; boss.y = GROUND_Y; boss.mode = 'fallen'; boss.crumble = 2.4; boss.long = 2.4; shed(); shots = []; const d = Math.sign(boss.x - p.x) || 1; void d;
  // She kneels and opens the royal gate, on the ride just past her. The steps of level 1 are asked for in shared code: here they lie deep under the ground.
  const x = Math.min(Math.max(boss.x + 190, p.x + 130), WORLD.max - 110), steps = [...Array(6)].map(() => ({x, y: 900, w: 1, h: 1}));
  gate = {x, y: GROUND_Y, steps, foot: x - 60, lift: false, open: false}; buildLand(); rollLoot(x - 210, 120, 2); dropCoins(x - 190, 130, 12);
}
function loose(n = 0) { // her big red arrow; the ones of a volley fan out a little
  const b = boss, T = TUNE.boss, o = bowAt(), v = T.shot[b.phase - 1], a = b.aim + n; shots.push({x: o.x, y: o.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, a, big: true, wall: 0}); /* she never harms the city (Arnaud, 2026-12-25) */ if (!calm) shake = Math.max(shake, 3); (sfx.bigshot || sfx.shoot)();
}
const aimAt = () => { const o = bowAt(), t = Math.atan2(p.y - 20 - o.y, p.x - o.x); return t; };
function stompDown() { const b = boss; b.slammed = 0.35; if (!calm) shake = 9; tone(90, 30, 0.4, 'sawtooth', 0.14); for (const d of b.phase === 3 ? [-1, 1] : [b.face]) waves.push({x: b.x + d * 70, from: b.x, d}); burst(b.x + b.face * 70, 306, ['#d9c08a', '#fff'], 18, 150); if ((p.x - b.x) * b.face > 0 && Math.abs(p.x - b.x) < 104 && p.y > GROUND_Y - 40 && p.dodge <= 0) hurtPlayer(b.x); for (const u of targets()) if ((u.x - b.x) * b.face > 0 && Math.abs(u.x - b.x) < 104) hurtUnit(u); }
function arrowRain() { const n = 2 + boss.phase; for (let i = 0; i < n; i++) { const goal = clamp(p.x + (i - (n - 1) / 2) * 66, LEFT, WORLD.max - 10), t = 1.2 + i * 0.1, y = 30; rocks.push({feather: true, x: goal - boss.face * 40, y, goal, vx: boss.face * 40 / t, vy: (300 - y - 0.5 * TUNE.boss.rockGravity * t * t) / t}); } }
function stepBoss(dt) {
  const T = TUNE.boss, b = boss, was = b.x; b.flash = Math.max(0, b.flash - dt); b.shut = Math.max(0, b.shut - dt); b.slammed = Math.max(0, b.slammed - dt); b.t -= dt; b.open = b.mode === 'open' ? Math.max(0, b.t) : 0;
  if (b.mode === 'roam') { b.speed = 0; b.dir = 0; b.face = -1; return; } // asleep: only the Eye on the last wall wakes her (rules/sleep.js)
  if (b.mode === 'fallen') {
    b.speed = 0; b.crumble = Math.max(0, b.crumble - dt); if (!b.crumble) gate.open = true;
    if (gate.open && Math.abs(p.x - gate.x) < 18 && p.y < gate.y + 6 && p.y > gate.y - 60) { state = 'ending'; ending = 0; held.clear(); chord([392, 494, 587, 784, 988, 1175], 0.16, 0.1); } return;
  }
  b.away = Math.abs(p.x - b.x) > 760 ? b.away + dt : 0; if (b.away > T.losesYou) { shed(); say(p.x, p.y - 60, 'The White Archer lies down again'); calmBoss(b.x); boss.wild = b.wild; return; }
  b.call -= dt;
  const gap = p.x - b.x, look = () => { if (Math.abs(gap) > 40) b.face = Math.sign(gap); }, rest = (more = 0) => turnTo('idle', T.gap[b.phase - 1] + more);
  if (b.form === 'stag') stepStag(dt); else if (b.form === 'bow') stepBow(dt);
  else if (b.mode === 'roar' || b.mode === 'kneel') { if (b.t <= 0) { if (b.mode === 'kneel' && nextForm()) return; if (b.calls) callPack(); b.calls = false; look(); turnTo('idle', 0.4); } }
  else if (b.mode === 'idle') {
    look(); const far = Math.abs(gap), want = far < 170 && !p.on?.boss ? -1 : far > 330 ? 1 : 0; b.x = clamp(b.x + b.face * want * T.walk * dt, HOME[0], HOME[1]); // keeps the distance of an archer
    if (b.t <= 0 && b.call <= 0) { b.call = T.calls[b.phase - 1]; if (packRoom()) { b.calls = true; turnTo('roar', T.roar); } }
    else if (b.t <= 0) { b.turn++; const n = b.turn % 3; // every third move at the latest is a shot she can answer: never more than two between
      if (n === 1 || b.phase === 1 && b.turn < 3) { b.left = b.phase === 1 ? 1 : b.phase === 2 ? 2 : 3; b.aim = aimAt(); turnTo('draw', T.draw[b.phase - 1] + (b.turn === 1 && b.phase === 1 ? 0.5 : 0)); if (b.phase === 1 && b.turn < 5 && !b.hits) say(b.x, b.y - 200, 'Shoot her arrow out of the air!', '#fff'); }
      else if (n === 2) { if (far < 150) turnTo('stompWarn', T.stompWarn); else if (b.phase > 1 && Math.random() < 0.55) turnTo('rainWarn', T.rainWarn); else turnTo('stompWarn', T.stompWarn); }
      else { b.goal = clamp(p.x + Math.sign(gap) * 270, HOME[0], HOME[1]); if (Math.abs(b.goal - b.x) < 200) b.goal = b.x < (HOME[0] + HOME[1]) / 2 ? HOME[1] : HOME[0]; b.face = Math.sign(b.goal - b.x); turnTo('gallopWarn', T.gallopWarn); } } }
  else if (b.mode === 'draw') { if (b.t > 0.16) { look(); b.aim = aimAt(); } if (b.t <= 0) { loose(); b.left--; turnTo('loose', b.left > 0 ? 0.42 : 0.7); } }
  else if (b.mode === 'loose') { if (b.t <= 0) { if (b.left > 0) { b.aim = aimAt(); look(); loose(); b.left--; turnTo('loose', b.left > 0 ? 0.42 : 0.7); } else rest(); } }
  else if (b.mode === 'open') { if (b.t <= 0) rest(0.2); }
  else if (b.mode === 'hurt') { if (b.t <= 0) rest(); }
  else if (b.mode === 'stompWarn') { if (b.t > 0.25) look(); if (b.t <= 0) { b.landed = false; turnTo('stomp', 0.62); } }
  else if (b.mode === 'stomp') { if (!b.landed && b.long - b.t >= 1 / 6) { b.landed = true; stompDown(); } if (b.t <= 0) rest(-0.1); } // her paws reach the road a sixth of a second after she lets herself fall
  else if (b.mode === 'rainWarn') { if (b.t <= 0) { b.landed = false; turnTo('rain', 0.8); } }
  else if (b.mode === 'rain') { if (!b.landed && b.long - b.t >= 0.77 * b.long) { b.landed = true; arrowRain(); } if (b.t <= 0) rest(0.2); }
  else if (b.mode === 'gallopWarn') { if (b.t <= 0) { shed(); if (p.on?.boss) throwOff(); b.met = false; turnTo('gallop', Math.abs(b.goal - b.x) / T.gallop + 0.2); } }
  else if (b.mode === 'gallop') { b.x += clamp(b.goal - b.x, -T.gallop * dt, T.gallop * dt); if (!b.met && p.dodge <= 0 && (p.x - b.x) * b.face > -40 && (p.x - b.x) * b.face < 66 && p.y > b.y - 92) { b.met = hurtPlayer(b.x); } for (const u of targets()) if (Math.abs(u.x - b.x) < 40) hurtUnit(u); if (Math.random() < 0.3) burst(b.x - b.face * 60, 308, ['#d9c08a', '#c9803a'], 2, 70); if (Math.abs(b.goal - b.x) < 2 || b.t <= 0) { b.face = Math.sign(p.x - b.x) || b.face; rest(-0.25); } }
  if (state !== 'play') return; const moved = b.x - was; b.speed = moved / dt; if (moved) { b.step += Math.abs(moved); for (const a of arrows) if (a.mode === 'planted') a.x += moved; if (p.on?.boss) p.x += moved; }
  b.onTop = p.on?.boss && !p.on.arrow && !p.on.stair ? b.onTop + dt : 0; if (b.onTop > T.topTime && b.mode !== 'open') { throwOff(); b.onTop = 0; if (!calm) shake = 5; }
}
