// The catapult and the mounted knights (Arnaud, 2026-12-25 and 26).
// Catapult: "instead of ballista", "no need for 1 archer, you can use a basic villager", "catapult stay in the base and you can only buy one". Then, with the pick of The Tall Swing: "by default you can put raw stone on the pile: 3 on bottom , 2 on middle, one on top. And user can "flame" them for like 3 coins, a flame create area damage on the floor", "flame stay a bit on the floor and ennemy catch fire".
// So: six raw stones, free, stacked again by the villager when the pile is empty. Three coins: the pile is full and burns.
// Mounted knight: "instead of mender", "dont make it too powerful", "can still be killed", "cannot wipe a big wave by itself", "the building for it should be the base itself, it should be limited to 2", "if 1 die could be rebought here, it's expansive! like 12 bucks".
const SIEGE = {level: 2, cost: 10, flame: 3, pile: 6, // base level it comes with (0 = the first), price, price of setting the pile alight, stones on the pile
  speed: 90, pack: 2.6, unpack: 2.4, // where it stands behind which last wall is in LEVEL.siege. When the city grows or shrinks its villager folds it, takes it there along the road and sets it up again (Arnaud, 2026-12-30: "it should walk/be transporeted"). speed: pixels a second
  range: 760, near: 40, hand: [-24, 72], // hand: where a stone leaves the sling, from the middle of the stand (measured on Astra's model)
  loose: 0.95, leaves: 0.141, load: 3, take: 1.72, aim: 0.25, stack: 4.65, puts: [0.864, 1.486, 2.108, 2.79, 3.412, 4.194], light: 0.95, // seconds, from the model's moves (view/siege/cata-b.js): throw, the stone leaves, load, the stone is lifted off the pile, look before the next throw, stack a new pile, when each stone lies, catch fire
  crowd: 2, dmg: 3, blast: [8, 52], // crowd: so many monsters close together, or one big one, are worth a stone. blast: how far a raw and a burning stone strike
  fire: 3, floor: 37, burn: 2.4, bite: 0.8}; // fire: seconds the ground burns; floor: how far to each side (3.7 m wide in all). A monster in it catches fire: it burns on for `burn` seconds and loses 1 life every `bite`
const RIDER = {level: 3, places: [-12, 52], // places: two, on both sides of the door of the hall, one for each knight
  // They fight all the time, and charge every now and then (Arnaud, 2026-12-26: "They should charge every like 20/30 s but otherwise they can attack normally")
  peace: 450, // it heals only while no monster that fights is this near (Arnaud, 2026-12-30: "when a mounted knight face elite, he cannto die?": an elite strikes so seldom that it had healed again before the next blow)
  guard: 200, out: 330, ride: 190, trot: 110, apart: 14, room: 24, step: 70, // guard, out: how far from you, and before the wall, they go for a monster. apart: the second one keeps so much closer to it than the first. room, step: a monster closer than this makes the horse step back, this fast
  blows: {jab: {time: 0.62, hit: 0.22, reach: 48, most: 1}, stomp: {time: 0.95, hit: 0.49, reach: 40, most: 2}}, stomps: 4, // seconds from the model's moves (view/siege/rider-a.js). reach: from the horse's middle to the monster's edge. most: how many it strikes. stomps: every so many blows the horse does it
  again: [16, 24], rear: 0.96, sees: 380, charge: 270, over: 70, hits: 3, dmg: 3, stun: 0.8, back: [0.65, 1]}; // again: seconds between two charges. rear: the horse rears first. hits: how many monsters one charge may strike. back: how often a small and a big monster it rides through strikes it
// stand: {x, look, clip and t: what the villager does and since when (ready, loose, load, stack, light), stones: on the pile when that began, hot: how many of them burn, bowl: the stone in the sling ('' none, 'raw', 'fire'), from and lit: stones that lay there when you paid for the fire and seconds since, aim, moved: seconds since it was built, road: on its way, or being folded or set up, left and to: from where and to where, back: against the way it looks, run: pixels it has gone}. x is where it really is, on the road too
// stones: in the air. hits: raw stones that broke, {x, age}. fires: burning ground, {x, age}. A monster that burns: m.fire, seconds left. downed: mounted knights that just died, {unit, age}
let stand = null, stones = [], hits = [], fires = [], downed = [];
function resetSiege() { stand = null; stones = []; hits = []; fires = []; downed = []; }
const standGoal = () => LEVEL.siege[front(1)] ?? null, standOpen = () => !!stand && stand.x === standGoal() && stand.moved > 0.8 && !stand.road;
const workshop = () => SHOPS.find(o => o.kind === 'catapult');
function siegeSpots(add) {
  const o = workshop(); if (!stand && shops().includes(o) && !comingTo(o.x)) hirePlace(add, o.x, `${o.name}: build the catapult`, SIEGE.cost, f => { folk = folk.filter(q => q !== f); placeStand(f.look); }, {reach: 34});
  // It is bought and stands far from here: holding E at the workshop shows where (Arnaud, 2026-12-30: "once bough could we allow hold "E" to target/locate where is the trebuchet located on the map"), also while it moves.
  if (stand && standGoal() && shops().includes(o)) add(o.x, 'See where the catapult stands', 0, null, {reach: 34, lock: 'siege'});
  if (standOpen() && !stand.hot) add(stand.x, "Set the catapult's stones on fire", SIEGE.flame, lightPile, {reach: 40});
  if (town.stage >= RIDER.level) RIDER.places.forEach((x, n) => { if (!units.some(u => u.place === n) && !comingTo(x)) hirePlace(add, x, 'Hire a mounted knight', TROOPS.rider.cost, f => { folk = folk.filter(q => q !== f); recruit({kind: 'rider', x}, f.look); units.at(-1).place = n; }, {reach: 22, now: true}); }); // now: nobody is free to ride, so the statue says that and holding E shows where to find someone (Arnaud, 2026-12-30: "mouned knight should maybe hold e to indicate there is knight (if i dont have any)")
}
// It is built at the workshop, a stone in the sling, and goes to its place from there. there: it stands in its place at once.
function placeStand(look, there) { const x = there && standGoal() || workshop().x; stand = {x, look, clip: 'ready', t: 0, stones: SIEGE.pile - 1, hot: 0, bowl: 'raw', from: null, lit: null, aim: null, moved: there ? 9 : 0, road: false, left: x, to: x, back: false, run: 0}; sfx.build(); burst(stand.x, 262, ['#ffd766', '#fff', '#c98d45'], 26, 150); }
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
  const x0 = stand.x + SIEGE.hand[0], y0 = GROUND_Y - SIEGE.hand[1], t = 1.2 + Math.abs(x - x0) / 1000, g = 430; stones.push({x: x0, y: y0, vx: (x - x0) / t, vy: (standAt(x) - 6 - y0 - 0.5 * g * t * t) / t, g, lit, age: 0});
}
// Folded, along the road, set up again. The city can grow or shrink meanwhile: then it goes on, or turns back, to its new place. No wall stands any more: it goes where it was going.
function stepRoad(Q, goal, dt) {
  if (goal && Q.clip !== 'unpack') { Q.to = goal; if (Q.x !== goal) Q.back = goal < Q.x; }
  if (Q.clip === 'pack') { if (Q.t >= SIEGE.pack) doing(Q.back ? 'haul' : 'roll'); }
  else if (Q.clip === 'unpack') { if (Q.t >= SIEGE.unpack) doing('ready', {road: false}); }
  else {
    const gap = Q.to - Q.x, v = SIEGE.speed * dt, go = Q.back ? 'haul' : 'roll'; if (Q.clip !== go) doing(go); if (Math.floor(Q.run / 26) !== Math.floor((Q.run + v) / 26)) riderDust(Q.x + (Q.back ? -20 : -34), standAt(Q.x), 2);
    if (Math.abs(gap) <= v) { Q.x = Q.to; doing('unpack'); } else { Q.x += Math.sign(gap) * v; Q.run += v; }
  }
}
function stepStand(dt) {
  for (const q of downed) q.age += dt; downed = downed.filter(q => q.age < 3.4);
  if (stand) {
    const goal = standGoal(), Q = stand; Q.moved += dt; Q.t += dt; if (Q.lit !== null && (Q.lit += dt) > 1.6) Q.lit = Q.from = null;
    const clip = Q.clip; if (Q.road) stepRoad(Q, goal, dt);
    else if (clip === 'loose') {
      if (Q.bowl && Q.t >= SIEGE.leaves) { const m = mobs.includes(Q.aim.m) ? Q.aim.m : null, x = m ? m.x + m.vx * 1.2 : Q.aim.x; throwStone(Math.max(x, front(1) + 26), Q.bowl === 'fire'); Q.bowl = ''; Q.aim = null; }
      if (Q.t >= SIEGE.loose) doing(Q.stones ? 'load' : 'stack');
    } else if (clip === 'load') { if (Q.t >= SIEGE.load) doing('ready', {bowl: Q.hot ? 'fire' : 'raw', stones: Q.stones - 1, hot: Math.max(0, Q.hot - 1)}); }
    else if (clip === 'stack') { if (Q.t >= SIEGE.stack) doing('load', {stones: SIEGE.pile, hot: 0}); }
    else if (clip === 'light') { if (Q.t >= SIEGE.light) doing('load'); }
    else if (clip === 'ready' && goal && Q.x !== goal) { if (Q.moved > 0.8) doing('pack', {road: true, left: Q.x, to: goal, back: goal < Q.x, run: 0, aim: null}); } // it leaves with a stone in the sling
    else if (clip === 'ready' && standOpen() && Q.t >= SIEGE.aim && state === 'play') { const m = siegeAim(); if (m) doing('loose', {aim: {m, x: m.x}}); }
  }
  for (const h of hits) h.age += dt; hits = hits.filter(h => h.age < 0.9);
  for (const s of stones) {
    s.age += dt; s.vy += s.g * dt; s.x += s.vx * dt; s.y += s.vy * dt; if (s.y < standAt(s.x) - 8) continue; s.gone = true;
    for (const m of [...mobs]) if (!m.dead && Math.abs(m.x - s.x) < SIEGE.blast[s.lit ? 1 : 0] + MOBS[m.kind].hw && m.y > standAt(m.x) - 70) damage(m, SIEGE.dmg, s.x);
    (s.lit ? fires : hits).push({x: s.x, age: 0});
  }
  stones = stones.filter(s => !s.gone);
  for (const f of fires) { f.age += dt; for (const m of mobs) if (!MOBS[m.kind].flies && Math.abs(m.x - f.x) < SIEGE.floor + MOBS[m.kind].hw * 0.5 && m.y > standAt(m.x) - 30) { if (!(m.fire > 0)) m.bite = SIEGE.bite; m.fire = SIEGE.burn; } }
  for (const m of [...mobs]) if (m.fire > 0) { m.fire -= dt; if ((m.bite -= dt) <= 0) { m.bite = SIEGE.bite; damage(m, 1, m.x); } }
  fires = fires.filter(f => f.age < SIEGE.fire);
}
// It waits behind the front wall, or behind you, and goes for every monster that comes near: with the lance, now and then with the hooves. Every 20 to 30 seconds the horse rears, and it rides through a crowd.
const bigFoe = m => MOBS[m.kind].wall > 3, riderDust = (x, y, n) => near(x) && burst(x, y - 3, ['#d9ccb0', '#b8a888'], n, 45);
function stepRider(u, dt, T) {
  u.wait -= dt; u.t -= dt; u.again = (u.again ?? 0) - dt; u.hurt = Math.max(0, u.hurt - dt); u.y = standAt(u.x, u); u.calm = u.hurt > 0 ? 0 : (u.calm || 0) + dt;
  const line = front(1), post = u.follow ? p.x - p.face * (70 + u.place * 52) : Math.max(60, line - 96 - u.place * 60); if (gate && u.follow) { u.ready = false; return waitBelow(u, dt, T); }
  if (u.hp <= T.tired) u.tired = true; if (u.hp >= T.hp - 3) u.tired = false; if (u.calm > T.rest && u.hp < u.max && !['charge', 'rear'].includes(u.mode) && !mobs.some(m => !m.dead && m.mode !== 'flee' && (m.awake || m.wave || m.raid) && Math.abs(m.x - u.x) < RIDER.peace)) { u.calm = 0; u.hp++; }
  const stop = nextRift() ? nextRift().x - 60 : Infinity, from = u.follow ? p.x : line;
  if (u.mode === 'charge') {
    const v = RIDER.charge * dt, was = u.x; u.x = Math.min(stop, u.x + u.face * v); u.run += v; if (u.strike > 0) u.strike -= dt; if (Math.floor(u.run / 34) !== Math.floor((u.run - v) / 34)) riderDust(u.x - u.face * 22, u.y, 3);
    for (const m of [...mobs]) if (!m.dead && u.struck.size < RIDER.hits && !u.struck.has(m) && m.y > standAt(m.x) - 60 && (m.x - was) * u.face > -20 && (m.x - u.x) * u.face < 34 + MOBS[m.kind].hw) {
      u.struck.add(m); u.strike = 0.55; if (Math.random() < RIDER.back[bigFoe(m) ? 1 : 0]) hurtUnit(u, bigFoe(m) ? 2 : 1); damage(m, RIDER.dmg, u.x, false, u); if (near(u.x)) hit(0.04, 4);
      if (!m.dead && !bigFoe(m)) { m.mode = 'stun'; m.t = RIDER.stun; m.vx = u.face * 200; if (!MOBS[m.kind].flies) m.vy = -130; } if (u.hp <= 0) return;
    }
    if ((u.x - u.goal) * u.face >= 0 || u.x >= stop || u.struck.size >= RIDER.hits && !(u.strike > 0.2) || u.t <= 0) { u.mode = 'go'; u.wait = 0.4; u.again = RIDER.again[0] + Math.random() * (RIDER.again[1] - RIDER.again[0]); } return;
  }
  if (u.mode === 'rear') { if (u.t <= 0) { u.mode = 'charge'; u.t = 3; u.strike = 0; u.struck = new Set(); riderDust(u.x + u.face * 20, u.y, 8); } return; }
  const foes = mobs.filter(m => !m.dead && m.mode !== 'flee' && m.y > standAt(m.x) - 60 && m.x < stop + 40 && !(m.home && !m.awake && !u.follow) && !(awake() && line && m.x > line)); // while the boss is awake they stay behind the wall too
  if (u.mode === 'blow') {
    const B = RIDER.blows[u.blow];
    if (!u.cut && B.time - u.t >= B.hit) {
      u.cut = true; let n = 0; if (u.blow === 'stomp') riderDust(u.x + u.face * 33, u.y, 10);
      for (const m of foes.filter(m => (m.x - u.x) * u.face > -MOBS[m.kind].hw && Math.abs(m.x - u.x) < B.reach + MOBS[m.kind].hw + 12).sort((a, b) => Math.abs(a.x - u.x) - Math.abs(b.x - u.x))) if (n++ < B.most) damage(m, T.dmg, u.x, false, u);
      if (n && u.blow === 'jab' && near(u.x)) burst(u.x + u.face * 54, u.y - 20, ['#ffe9a8', '#ffc65a'], 5, 70);
    }
    if (u.t <= 0) { u.mode = 'stand'; u.wait = T.wait * (K.rally || 1) * (0.9 + Math.random() * 0.2); } return;
  }
  // The great charge: when it is time and there is a crowd, something big, or a monster far enough away for a ride.
  if (u.again <= 0 && !u.tired && Math.abs(u.x - post) < 260) {
    const crowd = foes.filter(m => !MOBS[m.kind].flies && Math.abs(m.x - from) < RIDER.sees && (u.follow || m.x > from - 20) && m.x < stop);
    if (crowd.length > 1 || crowd.some(m => bigFoe(m) || Math.abs(m.x - u.x) > 130)) { const first = crowd.reduce((a, b) => Math.abs(a.x - u.x) < Math.abs(b.x - u.x) ? a : b), far = crowd.filter(m => Math.abs(m.x - first.x) < 170).reduce((a, b) => Math.abs(a.x - u.x) > Math.abs(b.x - u.x) ? a : b); u.face = Math.sign(first.x - u.x) || 1; u.goal = far.x + u.face * RIDER.over; if (!u.ready && !u.set) u.set = 0.25; if (u.set > 0) { u.set -= dt; u.ready = true; u.mode = 'stand'; if (u.set > 0) return; } u.set = 0; u.mode = 'rear'; u.t = RIDER.rear; u.ready = false; return; }
  }
  // The nearest monster at the place it holds. Tired, it only strikes what comes to it.
  let foe = null, best = 1e9; for (const m of foes) { const d = Math.abs(m.x - u.x); if (d < best && (u.tired ? Math.abs(m.x - post) < 70 : Math.abs(m.x - from) < (u.follow ? RIDER.guard : RIDER.out) + MOBS[m.kind].hw || !u.follow && m.x < from && m.x > from - 420)) { best = d; foe = m; } }
  const tx = foe ? foe.x : post, wide = foe ? MOBS[foe.kind].hw : 0, away = Math.abs(tx - u.x), dir = Math.sign(tx - u.x) || 1, reach = RIDER.blows.jab.reach + wide; u.ready = !!foe;
  if (u.ready && away < reach) {
    u.face = dir; if (u.mode === 'go') u.mode = 'stand';
    if (u.wait <= 0) { u.count = (u.count || 0) + 1; u.blow = u.count % RIDER.stomps === 0 && away < RIDER.blows.stomp.reach + wide ? 'stomp' : 'jab'; u.mode = 'blow'; u.t = RIDER.blows[u.blow].time; u.cut = false; return; }
    u.steps = away < wide + RIDER.room + (u.steps ? 14 : 0) && (u.x - post) * dir > -60; if (u.steps) { const v = RIDER.step * dt; u.mode = 'go'; u.trot = true; u.x -= dir * v; u.run -= v; return; } // too close for the lance: the horse steps back
    if (away < reach - 6 - u.place * RIDER.apart || u.x >= stop) return; // near enough, for the second one too
  }
  const goal = Math.min(stop, u.ready ? tx - dir * (reach - 10 - u.place * RIDER.apart) : post), gap = goal - u.x;
  if (Math.abs(gap) > (u.mode === 'go' ? 6 : u.ready ? 4 : 30)) { u.trot = Math.abs(gap) < 110 && !(u.follow && !u.ready) || !u.follow && !u.ready && Math.abs(gap) < 160; u.mode = 'go'; const v = (u.trot ? RIDER.trot : RIDER.ride) * dt; u.x += clamp(gap, -v, v); u.face = Math.sign(gap); u.run += Math.min(v, Math.abs(gap)); } else if (u.mode !== 'stand') { u.mode = 'stand'; if (!u.ready) u.face = u.follow ? p.face : 1; }
  if (u.x > stop) u.x = stop;
}
