// The red moon (Arnaud, 2026-12-26: "Like kingdom two crowns when you kill a portal you have a red moon and a big wave of enemy, with one elite enemy that is looting one item same rarity as boss").
// Closing a portal ends the day early. The moon of that night is red, a big wave comes, and in the middle of it one elite. It never runs away, stays until it is beaten, and drops one piece as good as the boss's.
// After the last portal there are no more waves (Arnaud, 2026-12-25): its red moon is the last night with one.
//   clock.red: a portal was closed, its night is still to come: {x: where that portal stood, n: how many were closed}. clock.bloody: the same while that night lasts.
//   A level says in LEVEL.elite what is special about its own: {name, special, and any number of ELITE}.
const RED = {soon: 40, size: [0.6, 0.75], least: 10, at: 0.4, max: 120, crowd: 34, group: 2.4, gap: 0.35}; // soon: so many seconds of the day are left once a portal is closed. size: how many times the night's full number, as if no portal were closed, after the first and after the last one. group: that much bigger are the groups they come in, gap: seconds between two of one group. at: when the elite comes, as part of the wave. max: such a night may last longer
const ELITE = {name: 'The elite', special: 'quake', hp: 6, least: 12, second: 8, soldiers: 1, // second: more life for each further portal, soldiers: and for each of your soldiers, never under `least`
  speed: 40, hw: 32, h: 62, reach: 30, wall: 6, blow: 2, coins: 16, spiky: true, // blow: what a soldier loses
  arrive: 1.8, warn: 0.7, act: 0.5, rest: 0.9, wind: 1, done: 0.9, every: 8, sees: 330, // warn, act: its usual blow. wind, done: before and after its special lands. every: seconds between two of them
  open: 1.5, dazed: 2.4, soft: 2, // open: it needs that long to get up after its special, dazed: after a parry or a wall. soft: every hit counts so many times then
  fall: 1.5, drop: 0.9, // the piece flies out so long after its last blow
  quake: 230, rush: 300, rushFor: 260, crash: 12, leap: 220, air: 0.45, high: 56, crouch: 0.55, stones: 2, skid: 0.6, own: false, z: 0}; // crouch: a leap winds up only so long, the rest of `wind` it is in the air, up to `high`. skid: how long it needs to stop after a rush. own: the level draws the waves along the ground its own way. z: metres it stands nearer to you than everybody else
Object.assign(ELITE, LEVEL.elite);
Object.defineProperty(MOBS, 'elite', {value: {...ELITE, does: 'elite'}, enumerable: false}); // not in the lists the levels make of their own monsters
let downedElites = []; // the ones that fall: {x, y, face, age}

function resetRed() { clock.red = clock.bloody = null; downedElites = []; }
const bloodMoon = () => !!clock.bloody, eliteNow = () => mobs.find(m => m.elite);
function callRedMoon(r) {
  clock.red = {x: r.x, n: (clock.red?.n || 0) + 1};
  if (clock.part === 'day') clock.t = Math.max(clock.t, TUNE.day - RED.soon);
}
// Where they come from once no portal is open: out of the last one, or from beyond, if your wall already stands past it.
const redGate = () => { const x = (clock.bloody || clock.red)?.x; return x && x > edge(1) + 300 ? x : WORLD.max - 70; };
const redSize = usual => Math.max(RED.least, Math.round(usual * RED.size[+!nextRift()]));
function queueElites(over) { for (let i = 0; i < clock.bloody.n; i++) clock.queue.push({at: over * RED.at + i * 6, elite: true}); }
function eliteComes() {
  const x = comesFrom(), closed = rifts.filter(r => !r.open).length, hp = Math.max(ELITE.least, ELITE.hp + ELITE.second * Math.max(0, closed - 1) + units.length * ELITE.soldiers);
  spawnMob('elite', x, {elite: true, wave: true, awake: true, mode: 'arrive', t: ELITE.arrive, wait: ELITE.every * 0.6, hp, max: hp}); burst(x, standAt(x) - 40, ['#ff3b2e', '#ffb0a0', '#fff'], 40, 220);
  say(clamp(x, cam + 110, cam + VIEW.w - 110), 190, `${ELITE.name} is here!`, '#ff6a55');
}
function eliteFalls(m) {
  downedElites.push({x: m.x, y: m.y, face: m.face, age: 0, lane: m.lane, paid: false}); dropCoins(m.x, middle(m), ELITE.coins); hit(0.14, 9); if (near(m.x)) window.feel?.('slam');
}
function stepRed(dt) {
  waves = waves.filter(w => !w.elite || !town.walls.some(o => o.hp > 0 && (o.x - w.from) * (o.x - w.x) < 0)); // a wall that stands stops them: behind it you are safe
  for (const d of downedElites) { d.age += dt; if (!d.paid && d.age >= ELITE.drop) { d.paid = true; chestLoot({x: d.x, y: d.y - 40, q: BEST}); burst(d.x, d.y - 40, [RARITY[BEST].color, '#fff'], 26, 180); sfx.loot(); } }
  if (downedElites.some(d => d.age > ELITE.fall + 1.2)) downedElites = downedElites.filter(d => d.age <= ELITE.fall + 1.2);
}

/* ---------- the elite ---------- */
// mode: arrive, walk, warn > act (its usual blow), wind > special (its big one; > skid after a rush), stun (dazed: open), rest
function stepElite(m, dt) {
  const T = MOBS.elite, side = Math.sign(m.x) || 1, wall = wallBefore(m.x), line = wall ? LINES[wall.line] : 0;
  m.t -= dt; m.wait -= dt; m.flash = Math.max(0, m.flash - dt); m.sway += dt; m.vy = Math.min(TUNE.maxFall, m.vy + TUNE.gravity * dt);
  if (m.mode === 'flee') { if (!awake() && !gate) m.mode = 'walk'; else { m.face = side; m.vx = side * 170; fall(m, dt, 6); m.run += dt * 6; if (Math.abs(m.x - p.x) > 800 || m.x > WORLD.max - 30) { m.dead = true; mobs = mobs.filter(o => o !== m); } return; } } // only the boss sends it away
  const dx = p.x - m.x, open = !wall || p.x * side > line - 10, sees = open && Math.abs(dx) < T.sees && p.hp > 0, soldier = sees && Math.abs(dx) < T.reach + T.hw ? null : targets().filter(u => (!wall || u.x * side > line) && Math.abs(u.x - m.x) < T.hw + T.reach + 60).sort((a, b) => Math.abs(a.x - m.x) - Math.abs(b.x - m.x))[0];
  const prey = soldier || (sees ? p : wall ? 'wall' : 'hall'), goal = prey === 'wall' ? wall.x : prey === 'hall' ? 0 : prey.x, gap = Math.abs(goal - m.x), stop = prey === 'wall' ? 14 + T.hw : prey === 'hall' ? 60 + T.hw : T.hw + T.reach * 0.5;
  const go = (mode, t) => { m.mode = mode; m.t = t; }, there = gap < stop + 12;
  if (m.mode === 'arrive') { m.vx = 0; if (m.t <= 0) go('walk', 0); }
  else if (m.mode === 'walk' || m.mode === 'rest') {
    const quick = gap > 700 && Math.abs(dx) > 760 ? TUNE.rush : (prey === 'wall' || prey === 'hall') && gap > 330 ? TUNE.march * 0.8 : T.speed;
    m.face = Math.sign(goal - m.x) || m.face; m.vx = m.mode === 'rest' || there ? 0 : m.face * quick; if (m.vx) m.run += dt * 10 * quick / 66;
    if (m.mode === 'rest') { if (m.t <= 0) m.mode = 'walk'; }
    else if (m.wait <= 0 && specialFits(m, prey, gap)) { go('wind', T.special === 'leap' ? T.crouch : T.wind); m.aimAt = goal; m.face = Math.sign(goal - m.x) || m.face; if (near(m.x)) tone(110, 260, 0.7, 'sawtooth', 0.07); }
    else if (there && m.t <= 0) { go('warn', T.warn); if (near(m.x)) tone(260, 330, 0.12, 'square', 0.04); }
  } else if (m.mode === 'warn') {
    m.vx = toward(m.vx, 0, 900 * dt); if (m.t > 0.25 && prey !== 'wall' && prey !== 'hall') m.face = Math.sign(goal - m.x) || m.face;
    if (m.t <= 0) { go('act', T.act); m.struck = false; m.hitUnits = null; if (wall && Math.abs(m.x) - line < 26 + T.hw && m.face === -side) hurtWall(wall, T.wall); else if (!wall && Math.abs(m.x) < 84 + T.hw) hurtHall(T.wall); if (near(m.x)) { hit(0.02, 5); tone(100, 45, 0.2, 'sawtooth', 0.09); } }
  } else if (m.mode === 'act') { m.vx = 0; if (m.t > T.act - 0.18) eliteBlow(m, T.hw + T.reach, 52); if (m.mode === 'act' && m.t <= 0) go('rest', T.rest); }
  else if (m.mode === 'wind') { m.vx = toward(m.vx, 0, 900 * dt); if (m.t <= 0) { go('special', T.done); m.struck = false; m.hitUnits = null; m.wait = T.every; specialLands(m); } }
  else if (m.mode === 'special') { specialGoes(m, dt, wall, line, side); if (m.mode === 'special' && m.t <= 0) { if (T.special === 'charge') go('skid', T.skid); else { go('stun', T.open); m.vx = 0; } } }
  else if (m.mode === 'skid') { m.vx = toward(m.vx, 0, T.rush / T.skid * dt); if (m.t <= 0) go('stun', T.open); }
  else if (m.mode === 'stun') { m.vx = toward(m.vx, 0, 400 * dt); if (m.t <= 0) go('walk', 0); }
  if (m.leapTo === undefined) fall(m, dt, 6);
  if (wall && wall.hp > 0 && Math.abs(m.x) < line + 14 + T.hw) m.x = side * (line + 14 + T.hw);
}
// Its blow meets everybody in front of it, once each. You can parry it.
function eliteBlow(m, reach, high) {
  const dx = p.x - m.x;
  if (!m.struck && Math.abs(p.y - m.y) < high && dx * m.face > -behindElite(m) && dx * m.face < reach) { if (p.catching > 0 && m.mode === 'act') { m.struck = true; parry(m); m.vx = -m.face * 60; m.vy = 0; m.t = MOBS.elite.dazed; return; } if (hurtPlayer(m.x)) m.struck = true; }
  for (const u of targets()) if (!m.hitUnits?.has(u) && Math.abs(u.y - m.y) < high && (u.x - m.x) * m.face > -behindElite(m) && (u.x - m.x) * m.face < reach) { (m.hitUnits ||= new Set()).add(u); hurtUnit(u, MOBS.elite.blow); }
}
const behindElite = m => MOBS[m.kind].hw * 0.6;
const eliteHarm = (m, n) => m.mode === 'stun' ? n * MOBS.elite.soft : m.mode === 'arrive' ? 0 : n;

/* ---------- its special: one of four, so that you can learn to read them. Only the looks differ from level to level ----------
   quake   a blow on the ground, a low wave runs both ways: jump over it, or stand behind a wall
   charge  a rush along the road: jump over it or dodge through. Into a wall it dazes itself
   volley  two things in an arc, they land in red marks (redMarks): step out of them
   leap    it jumps to where you stand, with a short wave around it */
function specialFits(m, prey, gap) {
  const T = MOBS.elite, far = {quake: [0, T.quake], charge: [T.hw + 60, T.rushFor + 20], volley: [70, 330], leap: [70, T.leap + 60]}[T.special];
  return gap >= far[0] && gap < far[1];
}
function eliteStamps(m, power) { if (near(m.x)) { hit(0.03, power); tone(80, 30, 0.35, 'sawtooth', 0.13); window.feel?.('slam'); } burst(m.x + m.face * 30, m.y, ['#d9c08a', '#fff', '#ff8a6a'], 20, 170); }
function eliteShocks(m, wide, wallToo) {
  const wall = wallBefore(m.x), T = MOBS.elite; for (const u of targets()) if (Math.abs(u.x - m.x) < T.hw + wide && Math.abs(u.y - m.y) < 40) hurtUnit(u, 2);
  if (wall && Math.abs(m.x) - LINES[wall.line] < T.hw + wide) hurtWall(wall, wallToo); else if (!wall && Math.abs(m.x) < 84 + T.hw) hurtHall(3);
}
const eliteWaves = (m, reach) => { for (const d of [-1, 1]) waves.push({x: m.x + d * (MOBS.elite.hw + 6), from: m.x, d, reach: reach + MOBS.elite.hw, own: ELITE.own, elite: true}); };
function specialLands(m) {
  const T = MOBS.elite;
  if (T.special === 'quake') { eliteStamps(m, 9); eliteWaves(m, T.quake); eliteShocks(m, 60, T.wall); }
  if (T.special === 'charge') { m.from = m.x; m.t = T.rushFor / T.rush; }
  if (T.special === 'volley') for (let i = 0; i < T.stones; i++) { const tx = m.aimAt + (i - (T.stones - 1) / 2) * 74, x = m.x + m.face * 18, y = m.y - T.h - 6, t = 0.95 + i * 0.12; embers.push({x, y, mark: tx, vx: (tx - x) / t, vy: (standAt(tx) - 14 - y - 0.5 * 420 * t * t) / t}); }
  if (T.special === 'leap') { const to = m.x + clamp(p.hp > 0 && Math.abs(p.x - m.x) < T.leap + 60 ? p.x - m.x : m.aimAt - m.x, -T.leap, T.leap); m.leapTo = to; m.from = m.x; m.t = T.air + T.done; if (near(m.x)) tone(160, 420, 0.25, 'triangle', 0.08); }
}
function specialGoes(m, dt, wall, line, side) {
  const T = MOBS.elite;
  if (T.special === 'charge') {
    m.vx = m.face * T.rush; m.run += dt * 10 * T.rush / 66; eliteBlow(m, T.hw + 12, 44);
    if (wall && m.face === -side && Math.abs(m.x) < line + 18 + T.hw) { hurtWall(wall, T.crash); eliteStamps(m, 8); m.mode = 'stun'; m.t = T.dazed; m.vx = side * 90; }
    else if (!wall && Math.abs(m.x) < 84 + T.hw) { hurtHall(T.wall); m.mode = 'stun'; m.t = T.dazed; m.vx = -m.face * 90; }
  } else if (T.special === 'leap' && m.leapTo !== undefined) { // through the air, then it comes down where you stood
    const k = clamp(1 - (m.t - T.done) / T.air, 0, 1), to = wall && m.leapTo * side < line + 14 + T.hw ? side * (line + 14 + T.hw) : m.leapTo; m.x = m.from + (to - m.from) * k; m.vx = 0; m.vy = 0; m.ground = false; m.y = standAt(m.x) - T.high * 4 * k * (1 - k);
    if (k >= 1) { m.leapTo = undefined; m.ground = true; eliteStamps(m, 9); eliteBlow({...m, struck: false, hitUnits: null, face: 1}, T.hw + 14, 40); eliteWaves(m, 70); eliteShocks(m, 30, T.wall); }
  }
  else m.vx = 0;
}
const redMarks = () => embers.filter(e => e.mark !== undefined && !e.gone).map(e => e.mark); // where its stones come down
