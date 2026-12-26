// The rule of Aurora Works: an arrow that flies over a magnet is bent and falls straight down behind it.
// Where the gears of a blade stand there, the arrow jams them and the blade stops as it is: low, and nothing passes under it; high, and the way is free. It goes on once the arrow is out.
// The places are in LEVEL.magnets (rules/level.js): {x} = magnet with gears and blade to its right, {x, bare: true} = only the magnet.
const MAG = {low: 48, high: 172, reach: 88, blade: 68, gearY: 283, speed: 560, dmg: 2, hold: 15, strain: 7, tall: 66}; // low, high: how high over the road an arrow must fly. reach: from the magnet to the gap between the gears, blade: from there to the blade. strain: so many seconds of pushing by one monster, and the arrow breaks out
const CUT = {up: 1.9, shake: 0.8, drop: 0.16, low: 1.15, rise: 0.95, dmg: 2, archers: 3.4, again: 8}; // the blade's round, in seconds. archers: how long an arrow of your archers holds it
let magnets = [];
const gearsOf = g => g.x + MAG.reach, bladeOf = g => g.x + MAG.reach + MAG.blade, blocks = g => !g.bare && !g.shut && g.down > 0.55;
function resetMagnets() { magnets = LEVEL.magnets.map((g, i) => ({...g, id: i, shut: false, away: 0, glow: 0, flash: 0, call: 0, part: 'up', t: 0.5 + i * 0.77 % 2, down: 0, spin: 0, push: 0, cool: 2, jam: null})); }
const smoothly = k => k * k * (3 - 2 * k);
function stepMagnets(dt) {
  const wall = edge(1);
  for (const g of magnets) {
    g.shut = g.boss ? !!gate && Math.abs(g.x - gate.x) < 280 : g.x < wall || g.x > LINES[LAST] && awake(); /* the last machine makes room for the hand */ g.away = toward(g.away, g.shut ? 1 : 0, dt * 0.8); // inside the town the machine is folded into the road
    g.glow = toward(g.glow, g.shut ? 0 : 1, dt * 1.5); g.flash = Math.max(0, g.flash - dt * 2.4); g.call = Math.max(0, g.call - dt); g.cool -= dt; if (g.bare) continue;
    if (g.shut) { if (g.jam) letGo(g); g.down = toward(g.down, 0, dt * 2); g.part = 'up'; g.t = 1; continue; }
    if (g.jam) { // held. Monsters that push against it work the arrow loose
      if (g.jam.gone) { g.jam = null; g.part = 'rise'; g.t = CUT.rise * g.down; continue; }
      if (blocks(g)) { const n = mobs.filter(m => !m.dead && m.y > GROUND_Y - 40 && Math.abs(m.x - bladeOf(g)) < MOBS[m.kind].hw + 26 && !['stun', 'flee'].includes(m.mode)).length; g.push += n * dt; if (n && Math.random() < dt * 9) burst(bladeOf(g), GROUND_Y - 30, ['#ffd766', '#fff'], 2, 90); }
      if (g.push > MAG.strain) { say(gearsOf(g), 236, 'It broke loose', '#ffb0a0'); letGo(g); }
    } else {
      g.spin += dt * (g.part === 'drop' ? 9 : g.part === 'low' ? 0.4 : 1.6); g.t -= dt;
      if (g.part === 'up') { g.down = 0; if (g.t <= 0) { g.part = 'shake'; g.t = CUT.shake; } }
      else if (g.part === 'shake') { g.down = 0; if (g.t <= 0) { g.part = 'drop'; g.t = CUT.drop; g.hit = new Set(); if (near(bladeOf(g))) sfx.chop(); } }
      else if (g.part === 'drop') { g.down = 1 - Math.max(0, g.t) / CUT.drop; chop(g); if (g.t <= 0) { g.part = 'low'; g.t = CUT.low; g.down = 1; if (near(bladeOf(g))) { sfx.block(); burst(bladeOf(g), GROUND_Y - 2, ['#ffd766', '#fff'], 7, 110); } archersJam(g); } }
      else if (g.part === 'low') { g.down = 1; if (g.t <= 0) { g.part = 'rise'; g.t = CUT.rise; } }
      else { g.down = Math.max(0, g.t / CUT.rise); if (g.t <= 0) { g.part = 'up'; g.t = CUT.up; } }
    }
    if (blocks(g)) barRoad(g);
  }
}
// The falling blade cuts whoever stands under it.
function chop(g) {
  const x = bladeOf(g); for (const m of [...mobs]) if (!g.hit.has(m) && Math.abs(m.x - x) < MOBS[m.kind].hw + 7 && m.y - MOBS[m.kind].h < GROUND_Y && m.y > GROUND_Y - 58) { g.hit.add(m); damage(m, CUT.dmg, m.x + 1, near(x)); }
  each(() => { if (!g.hit.has(p) && Math.abs(p.x - x) < 13 && p.y > GROUND_Y - 58) { g.hit.add(p); hurtPlayer(x + (p.x >= x ? -1 : 1)); } });
}
// A low blade is a wall for everything that walks. Sella can jump over it.
function barRoad(g) {
  const x = bladeOf(g), side = (o, w) => { const d = o.x - x; if (Math.abs(d) >= w) return false; const s = o.was !== undefined ? Math.sign(o.was - x) || 1 : Math.sign(d) || 1; o.x = x + s * w; return true; };
  for (const m of mobs) if (!MOBS[m.kind].flies && !m.rim && m.y > GROUND_Y - MAG.tall + 6 && side(m, MOBS[m.kind].hw + 8)) { if (m.mode === 'act' && MOBS[m.kind].does === 'charge') { m.mode = 'stun'; m.t = 2.2; m.vx = Math.sign(m.x - x) * 130; m.vy = -130; g.push += 1.6; g.flash = 1; damage(m, 1, x, near(x)); if (near(x)) { sfx.wall(); hit(0.05, 5); } } else m.vx = 0; }
  if (p.y > GROUND_Y - MAG.tall + 6 && side(p, 15)) p.vx = 0;
}
function letGo(g) { const a = g.jam; g.jam = null; g.push = 0; g.part = 'rise'; g.t = CUT.rise * g.down; if (a && !a.gone) { if (a.ally) a.gone = true; else { a.mode = 'loose'; a.vx = -50; a.vy = -190; a.free = true; a.age = 0; } } }
function setJam(g, a) { g.jam = a; g.push = 0; g.flash = 1; a.jam = g; a.age = 0; a.x = gearsOf(g); a.y = MAG.gearY; a.a = Math.PI / 2; g.down = g.down > 0.5 ? 1 : 0; g.part = 'jam'; burst(a.x, a.y, ['#dffcff', '#38dcff', '#ffd766'], 14, 130); if (near(a.x)) { sfx.jam(); hit(0.05, 3); } }
// At night the archers behind the wall do it by themselves: when the blade has just fallen and somebody comes running, one of them holds it down for a moment.
function archersJam(g) {
  if (g.cool > 0 || clock.part !== 'night') return; const w = town.walls.at(-1); if (!w || w.hp <= 0 || g.x < w.x || g.x > w.x + 260) return;
  const u = units.find(u => !TROOPS[u.kind].melee && !TROOPS[u.kind].siege && u.lift > 20 && Math.abs(u.x - w.x) < 140), x = bladeOf(g); if (!u || !mobs.some(m => m.x > x && m.x < x + 260 && (m.kind === LEVEL.charger || m.x < x + 60))) return;
  g.cool = CUT.again; const a = {x: u.x + 8, y: u.y - 24, vx: MAG.speed, vy: 0, a: 0, age: 0, mode: 'orbit', struck: new Set(), ally: true}; bend(a, g, 1, {x: gearsOf(g), y: MAG.gearY, g}, 900); arrows.push(a); if (near(u.x)) sfx.troop();
}
// Sends an arrow on its way: a soft bow that ends straight down at `to`.
function bend(a, g, d, to, speed) {
  const v = Math.hypot(a.vx, a.vy) || 1, n = Math.max(30, Math.min(70, Math.abs(to.x - a.x) * 0.62)); a.mode = 'orbit'; a.bent = {g, to, k: 0, p: [[a.x, a.y], [a.x + a.vx / v * n, a.y + a.vy / v * n], [to.x, Math.min(a.y, to.y - 50) - 4], [to.x, to.y]]}; a.age = 0; g.flash = 1;
  let far = 0, q = a.bent.p[0]; for (let i = 1; i <= 12; i++) { const r = bow(a.bent.p, i / 12); far += Math.hypot(r[0] - q[0], r[1] - q[1]); q = r; } a.bent.speed = (speed || MAG.speed) / far;
}
const bow = (P, k) => { const j = 1 - k, w = [j * j * j, 3 * j * j * k, 3 * j * k * k, k * k * k]; return [0, 1].map(i => P[0][i] * w[0] + P[1][i] * w[1] + P[2][i] * w[2] + P[3][i] * w[3]); };
// An arrow in free flight: does it pass over a magnet?
LEVEL.fly = (a, dt) => {
  if (a.ghost || a.free || Math.abs(a.vx) < 90) return false;
  for (const g of magnets) {
    if (g.shut || g.jam || (a.x - g.x) * (a.x + a.vx * dt - g.x) > 0) continue; const up = GROUND_Y - a.y; if (up < MAG.low || up > MAG.high) continue;
    const d = Math.sign(a.vx), to = LEVEL.pull?.(g, d, a); if (to === null) continue; // null: it lets this one pass
    bend(a, g, d, to || (!g.bare && d > 0 ? {x: gearsOf(g), y: MAG.gearY, g} : {x: g.x + d * MAG.reach, y: GROUND_Y - 2}), 0); if (near(a.x)) sfx.magnet(); return true;
  }
  return false;
};
// One tick of a bent arrow, or of one that sits in the gears
LEVEL.arrow = (a, dt) => a.mode === 'orbit' && (orbit(a, dt), true); LEVEL.keeps = a => a.mode === 'orbit'; // it does its work first: only then it flies back by itself
function orbit(a, dt) {
  if (a.jam) {
    const g = a.jam; if (g.jam !== a) { a.gone = true; return; } a.wait = (a.wait || 0) + dt;
    if (a.ally) { if (a.wait > CUT.archers) letGo(g); return; } if (g.boss) return;
    if (p.catching > 0 && Math.hypot(a.x - p.x, a.y - p.y + 19) < TUNE.catchReach + K.catchReach + 8) { p.catching = 0; a.gone = true; g.jam = null; g.part = 'rise'; g.t = CUT.rise * g.down; p.arrows++; sfx.pick(); burst(a.x, a.y, ['#dffcff', '#ffd766'], 10, 90); return; }
    if (a.wait > MAG.hold) { letGo(g); comeBack(a); } return;
  }
  const b = a.bent, was = [a.x, a.y]; b.k = Math.min(1, b.k + b.speed * dt); [a.x, a.y] = bow(b.p, b.k); a.vx = (a.x - was[0]) / dt; a.vy = (a.y - was[1]) / dt; a.a = Math.atan2(a.vy, a.vx);
  if (!a.ally) { const m = mobs.find(m => !a.struck.has(m) && touches(m, a.x, a.y, 4)); if (m) { a.struck.add(m); damage(m, K.dmg * (b.k > 0.45 ? MAG.dmg : 1), a.x - a.vx, true); burst(a.x, a.y, ['#dffcff', '#38dcff'], 6, 100); if (!(a.pierce-- > 0) && !b.to.g && !b.to.boss) { if (K.back) comeBack(a); else a.gone = true; return; } } }
  if (b.k < 1) return; if (b.to.boss) return LEVEL.inWrist(a);
  if (b.to.g && !b.to.g.jam && !b.to.g.shut) return setJam(b.to.g, a);
  if (a.ally) { a.gone = true; return; } a.mode = 'loose'; a.vx = 0; a.vy = 60; a.free = true; a.age = 0;
}
LEVEL.reset = resetMagnets;
LEVEL.step = dt => { p.was = p.x; stepMagnets(dt); };
