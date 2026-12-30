// The red moon (Arnaud, 2026-12-26: "Like kingdom two crowns when you kill a portal you have a red moon and a big wave of enemy, with one elite enemy that is looting one item same rarity as boss").
// Closing the first portal brings it at once, whatever the hour (Arnaud, 2026-12-27: "red moon should trigger directly once you destroy portal, it should quickly switch from day to redmoon (with a animation in the sky i mean sunset and red moon rising ofc)"): within RED.turn seconds the sun sets and the red moon rises, then a big wave comes out of the next portal, and in the middle of it one elite. It never runs away, stays until it is beaten, and drops one piece as good as the boss's.
// One red moon in a game (Arnaud, 2026-12-26: "there should be only 1 red moon per game no? ... when i destroy the second, no portal left so no other monster can be summon"): closing the last portal brings none, and from then on nothing comes out any more.
//   clock.red: a portal was closed, its night begins with the next step: {x: where that portal stood}. clock.bloody: the same while that night lasts. clock.turn: seconds since it began while the sky still turns, else null: nobody comes out yet and the night's own clock waits (view/redmoon.js draws it).
//   A level says in LEVEL.elite what is special about its own: {name, model, like, and any number of ELITE}. model: true = Astra's, models/elite.glb and view/elite-moves.js. like: the monster of the level that stands in for it without one, or if the file doesn't come. Its big attack is the one with the level's number in rules/elite-attacks.js.
const RED = {turn: 5, calm: 12, size: 1.4, army: 0.25, from: 6, least: 12, strong: 0.3, at: 0.4, max: 120, crowd: 34, group: 2.4, gap: 0.35}; // turn: so many seconds the sky takes from the hour it was to the red moon. calm: then so many seconds under the red moon until the first monsters come out, because whoever closed the portal stands far outside. size: so many times the monsters an ordinary night would bring now, never under `least`, and `army` more for each of your soldiers over `from` (Arnaud, 2026-12-26, with a big army: "red moon wave should be actually a bit harder it's too easy"). strong: so many of the usual strong ones among them; the elite is strong enough. group: that much bigger are the groups they come in, gap: seconds between two of one group. at: when the elite comes, as part of the wave. max: such a night may last longer
const ELITE = {name: 'The elite', hp: 10, least: 24, soldiers: 4, hide: 0.25, // soldiers: more life for each of your soldiers, never under `least`. hide: so much of a soldier's blow, a stone and the Eye gets through, all of it only while it is dazed; your own arrows always count in full, and `soft` times while it is dazed (Arnaud, 2026-12-26: "elite dying too easily": the army alone had it down in 10 to 15 seconds)
  speed: 40, hw: 32, h: 62, reach: 30, wall: 6, blow: 2, coins: 16, spiky: true, // blow: what a soldier loses
  arrive: 1.8, warn: 0.7, act: 0.5, rest: 0.9, every: 6, sees: 330, // warn, act: its usual blow. every: seconds between two big attacks
  siege: 5, crash: 10, // what a wall loses by its big attack, and when it runs into it
  open: 1.5, dazed: 2.4, soft: 2, // open: it needs that long to get up after its big attack, dazed: after a parry or a wall. soft: your own hits count so many times then
  fall: 1.5, drop: 0.9, z: 0}; // the piece flies out so long after its last blow. z: metres it stands nearer to you than everybody else
Object.assign(ELITE, LEVEL.elite); Object.assign(RED, LEVEL.red); // a level may change any of these numbers
Object.defineProperty(MOBS, 'elite', {value: {...ELITE, does: 'elite'}, enumerable: false}); // not in the lists the levels make of their own monsters
const BIG = ATTACKS[LEVEL.key || String(LEVEL.number).padStart(2, '0')], METRE = 20; // its big attack counts in metres
for (const b of [BIG, BIG.also]) if (b) { const s = {at: b.lock.map(() => b.reach[1])}; b.firstHit = b.farthest = 0; for (let t = 0; t < b.until; t += STEP) for (const d of b.danger(t, s)) { b.firstHit ||= t; b.farthest = Math.max(b.farthest, d.z + d.r); } } // firstHit: so long it winds up, farthest: so many metres it reaches
const bigOf = m => m?.also ? BIG.also : BIG; // the one it does now, or did last
let downedElites = []; // the ones that fall: {x, y, face, age}

function resetRed() { clock.red = clock.bloody = clock.turn = null; downedElites = []; }
const bloodMoon = () => !!clock.bloody, eliteNow = () => mobs.find(m => m.elite);
function callRedMoon(r) { clock.red = {x: r.x}; }
// What a portal leaves behind that has just been closed.
function riftCloses(r) {
  if (nextRift()) { if (rifts.filter(o => !o.open).length === 1) { say(r.x, 214, 'Rift closed. A red moon rises!', '#ff8a75'); callRedMoon(r); } else say(r.x, 214, 'Rift closed!', '#cf9bff'); return; }
  clock.red = clock.turn = null; clock.queue = []; clock.due = []; say(r.x, 214, 'Last rift closed. No more waves!', '#cf9bff'); // those that are out already fight on
}
const redSize = usual => Math.max(RED.least, Math.round(usual * RED.size + Math.max(0, units.length - RED.from) * RED.army));
function eliteComes() {
  const x = comesFrom(), hp = Math.max(ELITE.least, ELITE.hp + units.length * ELITE.soldiers);
  spawnMob('elite', x, {elite: true, wave: true, awake: true, mode: 'arrive', t: ELITE.arrive, wait: ELITE.every * 0.6, hp, max: hp}); burst(x, standAt(x) - 40, ['#ff3b2e', '#ffb0a0', '#fff'], 40, 220);
  say(clamp(x, cam + 110, cam + VIEW.w - 110), 190, `${ELITE.name} is here!`, '#ff6a55');
}
function eliteFalls(m) {
  downedElites.push({x: m.x, y: m.y, face: m.face, age: 0, lane: m.lane, paid: false}); dropCoins(m.x, middle(m), ELITE.coins); hit(0.14, 9); if (near(m.x)) window.feel?.('slam');
}
function stepRed(dt) {
  for (const d of downedElites) { d.age += dt; if (!d.paid && d.age >= ELITE.drop) { d.paid = true; chestLoot({x: d.x, y: d.y - 40, q: BEST}); burst(d.x, d.y - 40, [RARITY[BEST].color, '#fff'], 26, 180); sfx.loot(); } }
  if (downedElites.some(d => d.age > ELITE.fall + 1.2)) downedElites = downedElites.filter(d => d.age <= ELITE.fall + 1.2);
}

/* ---------- the elite ---------- */
// mode: arrive, walk, warn > act (its usual blow), special (its big one), stun (dazed: open), rest
function stepElite(m, dt) {
  const T = MOBS.elite, side = Math.sign(m.x) || 1, wall = wallBefore(m.x), line = wall ? LINES[wall.line] : 0;
  m.t -= dt; m.wait -= dt; m.reel = Math.max(0, (m.reel || 0) - dt); m.flash = Math.max(0, m.flash - dt); m.sway += dt; m.vy = Math.min(TUNE.maxFall, m.vy + TUNE.gravity * dt);
  if (m.at !== undefined) bigStep(m, dt, goalOf(m, wall, line, side).aim);
  if (m.mode === 'flee') { if (!awake() && !gate) m.mode = 'walk'; else { m.face = side; m.vx = side * 170; fall(m, dt, 6); m.run += dt * 6; if (Math.abs(m.x - p.x) > 800 || m.x > WORLD.max - 30) { m.dead = true; mobs = mobs.filter(o => o !== m); } return; } } // only the boss sends it away
  const {prey, goal, aim} = goalOf(m, wall, line, side), dx = p.x - m.x, gap = Math.abs(goal - m.x), stop = prey === 'wall' ? 14 + T.hw : prey === 'hall' ? 60 + T.hw : T.hw + T.reach * 0.5;
  const go = (mode, t) => { m.mode = mode; m.t = t; }, there = gap < stop + 12;
  if (m.mode === 'arrive') { m.vx = 0; if (m.t <= 0) go('walk', 0); }
  else if (m.mode === 'walk' || m.mode === 'rest') {
    const quick = gap > 700 && Math.abs(dx) > 760 ? TUNE.rush : (prey === 'wall' || prey === 'hall') && gap > 330 ? TUNE.march * 0.8 : T.speed;
    m.face = Math.sign(goal - m.x) || m.face; m.vx = m.mode === 'rest' || there || m.reel ? 0 : m.face * quick; if (m.vx) m.run += dt * 10 * quick / 66;
    if (m.mode === 'rest') { if (m.t <= 0) m.mode = 'walk'; }
    else if (m.wait <= 0 && crowded(m)) { go('special', BIG.also.time); bigBegins(m, aim, true); }
    else if (m.wait <= 0 && gap < BIG.reach[1] * METRE && (prey === 'wall' || prey === 'hall' ? gap < BIG.farthest * METRE : gap > BIG.reach[0] * METRE * 0.6)) { go('special', BIG.time); m.face = Math.sign(goal - m.x) || m.face; bigBegins(m, aim); }
    else if (there && m.t <= 0) { go('warn', T.warn); if (near(m.x)) tone(260, 330, 0.12, 'square', 0.04); }
  } else if (m.mode === 'warn') {
    m.vx = toward(m.vx, 0, 900 * dt); if (m.t > 0.25 && prey !== 'wall' && prey !== 'hall') m.face = Math.sign(goal - m.x) || m.face;
    if (m.t <= 0) { go('act', T.act); m.struck = false; m.hitUnits = null; if (wall && Math.abs(m.x) - line < 26 + T.hw && m.face === -side) hurtWall(wall, T.wall); else if (!wall && Math.abs(m.x) < 84 + T.hw) hurtHall(T.wall); if (near(m.x)) { hit(0.02, 5); tone(100, 45, 0.2, 'sawtooth', 0.09); } }
  } else if (m.mode === 'act') { m.vx = 0; if (m.t > T.act - 0.18) eliteBlow(m, T.hw + T.reach, 52); if (m.mode === 'act' && m.t <= 0) go('rest', T.rest); }
  else if (m.mode === 'special') { m.vx = 0; if (m.t <= 0) go('stun', T.open); }
  else if (m.mode === 'stun') { m.vx = toward(m.vx, 0, 400 * dt); if (m.t <= 0) go('walk', 0); }
  if (m.mode === 'special') return bigMoves(m, dt, wall, line, side);
  if (m.under !== undefined) { m.y = Math.min(m.y, standAt(m.x)); m.under = undefined; } // out of the road again
  fall(m, dt, 6);
  if (wall && wall.hp > 0 && Math.abs(m.x) < line + 14 + T.hw) m.x = side * (line + 14 + T.hw);
}
// Who it goes for: you when it sees you, soldiers close by, else the wall before it, else the hall. aim: where its big attack goes; that passes a wall (Arnaud, 2026-12-28), so it looks for you behind it, then for a soldier there.
function goalOf(m, wall, line, side) {
  const T = MOBS.elite, dx = p.x - m.x, open = !wall || p.x * side > line - 10, sees = open && Math.abs(dx) < T.sees && p.hp > 0, soldier = sees && Math.abs(dx) < T.reach + T.hw ? null : targets().filter(u => (!wall || u.x * side > line) && Math.abs(u.x - m.x) < T.hw + T.reach + 60).sort((a, b) => Math.abs(a.x - m.x) - Math.abs(b.x - m.x))[0];
  const prey = soldier || (sees ? p : wall ? 'wall' : 'hall'), goal = prey === 'wall' ? wall.x : prey === 'hall' ? 0 : prey.x; return {prey, goal, aim: prey === 'wall' ? behindWall(m, line, side)?.x ?? goal : goal};
}
const behindWall = (m, line, side) => { const there = o => o.x * side < line && Math.abs(o.x - m.x) < BIG.reach[1] * METRE; return p.hp > 0 && there(p) ? p : targets().filter(there).sort((a, b) => Math.abs(a.x - m.x) - Math.abs(b.x - m.x))[0]; };
// Is it time for its second big attack, if it has one? Somebody has to stand well inside it. With one or two it takes turns with the first, three or more always get it.
function crowded(m) {
  const b = BIG.also; if (!b) return false; let n = 0; const count = o => { if (Math.abs(o.x - m.x) < b.around * METRE * 0.8 && Math.abs(o.y - m.y) < 60) n++; };
  each(() => { if (p.hp > 0) count(p); }); targets().forEach(count); return n > (m.also ? 2 : 0);
}
// Its blow meets everybody in front of it, once each. You can parry it.
function eliteBlow(m, reach, high) {
  const dx = p.x - m.x;
  if (!m.struck && Math.abs(p.y - m.y) < high && dx * m.face > -behindElite(m) && dx * m.face < reach) { if (p.catching > 0 && m.mode === 'act') { m.struck = true; parry(m); m.vx = -m.face * 60; m.vy = 0; m.t = MOBS.elite.dazed; return; } if (hurtPlayer(m.x)) m.struck = true; }
  for (const u of targets()) if (!m.hitUnits?.has(u) && Math.abs(u.y - m.y) < high && (u.x - m.x) * m.face > -behindElite(m) && (u.x - m.x) * m.face < reach && !walledOff(u.x, m.x)) { (m.hitUnits ||= new Set()).add(u); hurtUnit(u, MOBS.elite.blow); }
}
const behindElite = m => MOBS[m.kind].hw * 0.6;
const eliteHarm = (m, n, mine) => m.mode === 'stun' ? mine ? n * MOBS.elite.soft : n : m.mode === 'arrive' || m.under ? 0 : mine ? n : n * MOBS.elite.hide;

/* ---------- its big attack: BIG, the rule of this level in rules/elite-attacks.js ----------
   While it lasts, m.at = seconds since it began, m.from = where, m.way = which way (it may turn round before the attack is over), m.spots = {at: [...], body} the places it aims at and, if it goes there itself, how far a wall lets it, m.met = whom it has hurt. The attack can last longer than the elite's own movement (mode 'special'). */
const zOf = (m, x) => (x - m.from) * m.way / METRE, xOf = (m, z) => m.from + z * m.way * METRE;
function bigBegins(m, aim, also = false) { if (BIG.also) m.also = also; bigStarts(m, aim, bigOf(m)); }
function bigStarts(m, aim, BIG) { m.at = 0; m.from = m.x; m.way = m.face; m.vx = 0; m.wait = BIG.time + MOBS.elite.every; m.met = new Set(); m.spots = {at: BIG.lock.map(() => 0)}; bigAims(m, aim); if (near(m.x)) tone(110, 260, 0.7, 'sawtooth', 0.07); }
// How far it can go before its body meets the wall, in metres.
const roomFor = (m, wall, line, side) => wall && m.way === -side ? Math.max(0, (Math.abs(m.from) - line - 14 - MOBS.elite.hw) / METRE) : Infinity;
function bigAims(m, aim, room = Infinity) { const BIG = bigOf(m); BIG.lock.forEach((t, i) => { if (m.at <= t) m.spots.at[i] = clamp(zOf(m, aim), ...BIG.reach); }); m.spots.body = Math.min(room, m.spots.at[0]); }
const BODY = {wide: 0.2, high: 1.8}; // of a player and a soldier, in metres
// No wall keeps anybody safe from it (Arnaud, 2026-12-28: "attack of elite mob should traverse the wall too and do damage"): it hurts the wall on its way and everybody behind it. Only the elite's own body stays outside until the wall is down.
function bigStep(m, dt, aim) {
  const BIG = bigOf(m); m.at += dt; if (m.mode === 'stun' && m.at < Math.min(BIG.firstHit, BIG.time) || m.mode === 'flee' || m.at > BIG.until) { m.at = undefined; return; }
  const T = MOBS.elite, side = Math.sign(m.from) || 1, wall = wallBefore(m.from), line = wall ? LINES[wall.line] : 0; bigAims(m, aim, roomFor(m, wall, line, side));
  for (const d of BIG.danger(m.at, m.spots)) {
    const x = xOf(m, d.z), first = !m.met.has(d.n), meets = o => Math.abs(zOf(m, o.x) - d.z) < d.r + BODY.wide && (standAt(x) - o.y) / METRE < d.y1 && (standAt(x) - o.y) / METRE + BODY.high > d.y0;
    if (first) { m.met.add(d.n); if (near(x)) { hit(0.02, 6); window.feel?.('slam'); } }
    each(() => { const key = `${p.who || 0} ${d.n}`; if (!m.met.has(key) && meets(p) && hurtPlayer(x)) m.met.add(key); });
    for (const u of targets()) if (!m.met.has(u) && meets(u)) { m.met.add(u); hurtUnit(u, T.blow); }
    if (!m.met.has('wall')) { const z = zOf(m, wall ? wall.x : side * 84); if (m.way === -side && Math.abs(z - d.z) < d.r + (BIG.dives ? (16 + T.hw) / METRE : 1.1)) { m.met.add('wall'); if (wall) hurtWall(wall, T.siege); else hurtHall(3); } }
  }
}
// The elite's own way while it attacks.
function bigMoves(m, dt, wall, line, side) {
  const BIG = bigOf(m), go = BIG.move(m.at, m.spots), room = roomFor(m, wall, line, side), x = clamp(xOf(m, Math.min(go.z, room)), LEFT + 6, WORLD.max - 6), far = x - m.x;
  m.x = x; m.y = standAt(x) - go.y * METRE; m.vy = 0; m.ground = !go.y; m.under = go.y < -1; m.run += Math.abs(far) * 10 / 66; m.vx = dt && far / dt;
  if (go.z > room && !BIG.dives) { hurtWall(wall, MOBS.elite.crash); m.met.add('wall'); m.at = undefined; m.mode = 'stun'; m.t = MOBS.elite.dazed; m.vx = side * 90; if (near(x)) { hit(0.03, 8); tone(80, 30, 0.35, 'sawtooth', 0.13); window.feel?.('slam'); } burst(x + m.face * 30, m.y, ['#d9c08a', '#fff', '#ff8a6a'], 20, 170); }
}
const attacking = () => mobs.find(m => m.elite && m.at !== undefined);
/** pixels a second that its attack pushes or pulls whoever stands at x */
const eliteWind = x => { const m = attacking(); return m ? bigOf(m).push(m.at, m.spots, zOf(m, x)) * m.way * METRE : 0; };
/** 1, or less where its attack holds time back */
const eliteTime = x => { const m = attacking(); return m ? bigOf(m).slow(m.at, m.spots, zOf(m, x)) : 1; };
/** the red marks on the road: here it will hurt soon. [{x, r}] in pixels */
function redMarks() {
  const m = attacking(); if (!m) return [];
  return bigOf(m).warn(m.at, m.spots).map(w => ({x: xOf(m, w.z), r: w.r * METRE}));
}
