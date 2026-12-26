// The catapult and the mounted knights of level 1 (Arnaud, 2026-12-25 and 26).
// Catapult: "instead of ballista", "no need for 1 archer, you can use a basic villager", "catapult stay in the base and you can only buy one". Then, with the pick of The Tall Swing: "by default you can put raw stone on the pile: 3 on bottom , 2 on middle, one on top. And user can "flame" them for like 3 coins, a flame create area damage on the floor", "flame stay a bit on the floor and ennemy catch fire".
// So: six raw stones, free, stacked again by the villager when the pile is empty. Three coins: the pile is full and burns.
// Mounted knight: "instead of mender", "dont make it too powerful", "can still be killed", "cannot wipe a big wave by itself", "the building for it should be the base itself, it should be limited to 2", "if 1 die could be rebought here, it's expansive! like 12 bucks".
const SIEGE = {level: 2, cost: 10, flame: 3, pile: 6, // base level it comes with (0 = the first), price, price of setting the pile alight, stones on the pile
  at: {560: 320, 1740: 1552, 2520: 2285, 3800: 3530, 4740: 4545}, moves: 1.1, // where it stands behind which last wall: it is set up again there when the city grows or shrinks
  range: 760, near: 40, hand: [-24, 72], // hand: where a stone leaves the sling, from the middle of the stand (measured on Astra's model)
  loose: 0.95, leaves: 0.141, load: 3, take: 1.72, aim: 0.25, stack: 4.65, puts: [0.864, 1.486, 2.108, 2.79, 3.412, 4.194], light: 0.95, // seconds, from the model's moves (view/siege/cata-b.js): throw, the stone leaves, load, the stone is lifted off the pile, look before the next throw, stack a new pile, when each stone lies, catch fire
  crowd: 2, dmg: 3, blast: [8, 52], // crowd: so many monsters close together, or one big one, are worth a stone. blast: how far a raw and a burning stone strike
  fire: 3, floor: 37, burn: 2.4, bite: 0.8}; // fire: seconds the ground burns; floor: how far to each side (3.7 m wide in all). A monster in it catches fire: it burns on for `burn` seconds and loses 1 life every `bite`
const RIDER = {level: 3, places: [-12, 52], sees: 380, charge: 270, ride: 190, over: 70, hits: 2, wait: 7, back: [0.65, 1]}; // back: how often a small and a big monster it rides through strikes it. places: two, on both sides of the door of the hall, one for each knight. hits: how many monsters one charge may strike
// stand: {x, look, clip and t: what the villager does and since when (ready, loose, load, stack, light), stones: on the pile when that began, hot: how many of them burn, bowl: the stone in the sling ('' none, 'raw', 'fire'), from and lit: stones that lay there when you paid for the fire and seconds since, aim, moved: seconds it stands here, gone: seconds since its place moved}
// stones: in the air. hits: raw stones that broke, {x, age}. fires: burning ground, {x, age}. A monster that burns: m.fire, seconds left. downed: mounted knights that just died, {unit, age}
let stand = null, stones = [], hits = [], fires = [], downed = [];
function resetSiege() { stand = null; stones = []; hits = []; fires = []; downed = []; }
const standGoal = () => SIEGE.at[front(1)] ?? null, standOpen = () => !!stand && stand.x === standGoal() && stand.moved > 0.8 && !stand.gone;
const workshop = () => SHOPS.find(o => o.kind === 'catapult');
function siegeSpots(add) {
  const o = workshop(); if (!stand && shops().includes(o) && !comingTo(o.x)) hirePlace(add, o.x, `${o.name}: build the catapult`, SIEGE.cost, f => { folk = folk.filter(q => q !== f); placeStand(f.look); }, {reach: 34});
  if (standOpen() && !stand.hot) add(stand.x, "Set the catapult's stones on fire", SIEGE.flame, lightPile, {reach: 40});
  if (town.stage >= RIDER.level) RIDER.places.forEach((x, n) => { if (!units.some(u => u.place === n) && !comingTo(x)) hirePlace(add, x, 'Hire a mounted knight', TROOPS.rider.cost, f => { folk = folk.filter(q => q !== f); recruit({kind: 'rider', x}, f.look); units.at(-1).place = n; }, {reach: 22}); });
}
function placeStand(look) { stand = {x: standGoal() ?? workshop().x, look, clip: 'load', t: 0, stones: SIEGE.pile, hot: 0, bowl: '', from: null, lit: null, aim: null, moved: 0, gone: 0}; sfx.build(); burst(stand.x, 262, ['#ffd766', '#fff', '#c98d45'], 26, 150); }
const doing = (clip, more) => Object.assign(stand, {clip, t: 0}, more), piled = () => stand.clip === 'stack' ? SIEGE.puts.filter(t => t <= stand.t).length : stand.stones - (stand.clip === 'load' && stand.t >= SIEGE.take ? 1 : 0); // piled: how many lie there right now
// Three coins: the missing stones drop onto the pile first, then all six burn, and the one in the sling too.
function lightPile() {
  const from = piled(); stand.from = from; stand.lit = 0; if (stand.bowl) stand.bowl = 'fire'; if (stand.clip === 'stack') doing('light'); stand.stones = stand.hot = SIEGE.pile;
}
// Where a stone does most: the thickest crowd on the ground beyond the wall. Nothing there that is worth it: it saves its stones.
function siegeAim() {
  let best = null, score = 0; const from = Math.max(stand.x + 60, front(1) + SIEGE.near), foes = mobs.filter(m => !m.dead && !MOBS[m.kind].flies && m.mode !== 'flee' && m.x > from && m.x < stand.x + SIEGE.range && !(m.home && !m.awake));
  for (const m of foes) { let n = 0, big = 0; for (const o of foes) if (Math.abs(o.x - m.x) < (stand.bowl === 'fire' ? SIEGE.blast[1] : 34)) { n++; big += o.hp >= 4 ? 1.5 : 0; } if (n + big >= SIEGE.crowd && n + big > score) { score = n + big; best = m; } }
  return best;
}
function throwStone(x, lit) {
  const x0 = stand.x + SIEGE.hand[0], y0 = GROUND_Y - SIEGE.hand[1], t = 1.2 + Math.abs(x - x0) / 1000, g = 430; stones.push({x: x0, y: y0, vx: (x - x0) / t, vy: (GROUND_Y - 6 - y0 - 0.5 * g * t * t) / t, g, lit, age: 0});
}
function stepStand(dt) {
  for (const q of downed) q.age += dt; downed = downed.filter(q => q.age < 3.4);
  if (stand) {
    const goal = standGoal(), Q = stand; Q.moved += dt; Q.t += dt; if (Q.lit !== null && (Q.lit += dt) > 1.6) Q.lit = Q.from = null;
    if (Q.x !== goal) { Q.gone += dt; if (Q.gone > SIEGE.moves && goal) { Object.assign(Q, {x: goal, moved: 0, gone: 0, aim: null}); doing(Q.bowl ? 'ready' : piled() ? 'load' : 'stack', {stones: piled()}); } } else Q.gone = 0;
    const clip = Q.gone ? '' : Q.clip; // while it moves, nobody works at it
    if (clip === 'loose') {
      if (Q.bowl && Q.t >= SIEGE.leaves) { const m = mobs.includes(Q.aim.m) ? Q.aim.m : null, x = m ? m.x + m.vx * 1.2 : Q.aim.x; throwStone(Math.max(x, front(1) + 26), Q.bowl === 'fire'); Q.bowl = ''; Q.aim = null; }
      if (Q.t >= SIEGE.loose) doing(Q.stones ? 'load' : 'stack');
    } else if (clip === 'load') { if (Q.t >= SIEGE.load) doing('ready', {bowl: Q.hot ? 'fire' : 'raw', stones: Q.stones - 1, hot: Math.max(0, Q.hot - 1)}); }
    else if (clip === 'stack') { if (Q.t >= SIEGE.stack) doing('load', {stones: SIEGE.pile, hot: 0}); }
    else if (clip === 'light') { if (Q.t >= SIEGE.light) doing('load'); }
    else if (clip === 'ready' && standOpen() && Q.t >= SIEGE.aim && state === 'play') { const m = siegeAim(); if (m) doing('loose', {aim: {m, x: m.x}}); }
  }
  for (const h of hits) h.age += dt; hits = hits.filter(h => h.age < 0.9);
  for (const s of stones) {
    s.age += dt; s.vy += s.g * dt; s.x += s.vx * dt; s.y += s.vy * dt; if (s.y < GROUND_Y - 8) continue; s.gone = true;
    for (const m of [...mobs]) if (!m.dead && Math.abs(m.x - s.x) < SIEGE.blast[s.lit ? 1 : 0] + MOBS[m.kind].hw && m.y > GROUND_Y - 70) damage(m, SIEGE.dmg, s.x);
    (s.lit ? fires : hits).push({x: s.x, age: 0});
  }
  stones = stones.filter(s => !s.gone);
  for (const f of fires) { f.age += dt; for (const m of mobs) if (!MOBS[m.kind].flies && Math.abs(m.x - f.x) < SIEGE.floor + MOBS[m.kind].hw * 0.5 && m.y > GROUND_Y - 30) { if (!(m.fire > 0)) m.bite = SIEGE.bite; m.fire = SIEGE.burn; } }
  for (const m of [...mobs]) if (m.fire > 0) { m.fire -= dt; if ((m.bite -= dt) <= 0) { m.bite = SIEGE.bite; damage(m, 1, m.x); } }
  fires = fires.filter(f => f.age < SIEGE.fire);
}
// It waits behind the front wall, or behind you. When monsters come, it rides out through them once, strikes a few, turns and rides back.
function stepRider(u, dt, T) {
  u.wait -= dt; u.t -= dt; u.hurt = Math.max(0, u.hurt - dt); u.y = GROUND_Y; u.calm = u.hurt > 0 ? 0 : (u.calm || 0) + dt;
  const post = u.follow ? p.x - p.face * (70 + u.place * 52) : Math.max(60, front(1) - 96 - u.place * 60); if (gate && u.follow) return waitBelow(u, dt, T);
  if (u.hp <= T.tired) u.tired = true; if (u.hp >= T.hp - 3) u.tired = false; if (u.calm > T.rest && u.hp < u.max && u.mode !== 'charge') { u.calm = 0; u.hp++; }
  const stop = nextRift() ? nextRift().x - 60 : Infinity;
  if (u.mode === 'charge') {
    const v = RIDER.charge * dt, was = u.x; u.x = Math.min(stop, u.x + u.face * v); u.run += v; if (u.strike > 0) u.strike -= dt;
    for (const m of [...mobs]) if (!m.dead && u.struck.size < RIDER.hits && !u.struck.has(m) && m.y > GROUND_Y - 60 && (m.x - was) * u.face > -20 && (m.x - u.x) * u.face < 34 + MOBS[m.kind].hw) { u.struck.add(m); u.strike = 0.55; if (Math.random() < RIDER.back[MOBS[m.kind].wall > 3 ? 1 : 0]) hurtUnit(u, MOBS[m.kind].wall > 3 ? 2 : 1); damage(m, T.dmg, u.x, false, u); if (near(u.x)) sfx.slash(); if (u.hp <= 0) return; }
    if ((u.x - u.goal) * u.face >= 0 || u.x >= stop || u.struck.size >= RIDER.hits || u.t <= 0) { u.mode = 'go'; u.wait = RIDER.wait * (0.9 + Math.random() * 0.2); } return;
  }
  if (u.wait <= 0 && !u.tired && Math.abs(u.x - post) < 130) {
    const from = u.follow ? p.x : front(1), foes = mobs.filter(m => !m.dead && m.mode !== 'flee' && !MOBS[m.kind].flies && Math.abs(m.x - from) < RIDER.sees && (u.follow || m.x > from - 20) && m.x < stop && !(m.home && !m.awake && !u.follow));
    if (foes.length) { const first = foes.reduce((a, b) => Math.abs(a.x - u.x) < Math.abs(b.x - u.x) ? a : b), far = foes.filter(m => Math.abs(m.x - first.x) < 170).reduce((a, b) => Math.abs(a.x - u.x) > Math.abs(b.x - u.x) ? a : b); u.face = Math.sign(first.x - u.x) || 1; u.goal = far.x + u.face * RIDER.over; u.mode = 'charge'; u.struck = new Set(); u.t = 3; return; }
  }
  const gap = post - u.x; if (Math.abs(gap) > (u.mode === 'go' ? 6 : 30)) { u.mode = 'go'; const v = (Math.abs(gap) > 120 || u.follow ? RIDER.ride : 110) * dt; u.x += clamp(gap, -v, v); u.face = Math.sign(gap); u.run += v; } else if (u.mode !== 'stand') { u.mode = 'stand'; u.face = u.follow ? p.face : 1; }
  if (u.x > stop) u.x = stop;
}
