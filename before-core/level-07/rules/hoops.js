// Twin hoops: brass rings with a thin sheet of water across them. An arrow that goes into one comes out of its twin, flying the same way. Made for level 7, usable in any level.
// A level fills LEVEL.hoops with {lo: {x, y}, hi: {x, y}, boss} (y: the middle of the opening), calls resetHoops() at the start and stepHoops(dt) every tick, and passHoop(arrow, dt) from the hook LEVEL.fly.
// Both ways work: into the low one and out of the high one, or back. An arrow from a hoop flies straight, without aim help, and hits twice as hard: it comes from where nobody has a shield.
const HOOP = {r: 21, most: 3, power: 2, height: 21}; // r: half the opening. most: so often one arrow may go through. height: middle of a hoop above what it stands on
let hoops = [];
function resetHoops(list) { hoops = list.map((o, i) => ({i, lo: {...o.lo, wave: 0, at: 0}, hi: {...o.hi, wave: 0, at: 0}, boss: !!o.boss, shut: false, full: 1})); for (const h of hoops) { h.lo.pair = h.hi.pair = h; h.lo.twin = h.hi; h.hi.twin = h.lo; } }
function stepHoops(dt) { for (const h of hoops) { h.full = toward(h.full, h.shut ? 0 : 1, dt * 1.6); for (const o of [h.lo, h.hi]) o.wave = Math.max(0, o.wave - dt); } } // full, wave, at: for the picture
// Which hoop something at x, y meets on its next step, if any.
function hoopAhead(x, y, vx, vy, dt) {
  if (!vx) return null; const nx = x + vx * dt; for (const h of hoops) if (!h.shut) for (const o of [h.lo, h.hi]) if ((x - o.x) * (nx - o.x) <= 0 && x !== o.x) { const at = y + vy * (o.x - x) / vx; if (Math.abs(at - o.y) < HOOP.r) return {o, at: at - o.y}; } return null;
}
// Moves it over to the twin. Returns true when it did, the flight then goes on from there.
function passHoop(a, dt) {
  if ((a.passed || 0) >= HOOP.most) return false; const hit = hoopAhead(a.x, a.y, a.vx, a.vy, dt); if (!hit) return false; const {o, at} = hit, t = o.twin;
  a.x = t.x + Math.sign(a.vx) * 1.5; a.y = t.y + at; a.a = Math.atan2(a.vy, a.vx); a.passed = (a.passed || 0) + 1; a.twin = o.pair; a.age = Math.min(a.age, 0.03); a.fell = HOOP.power; o.wave = t.wave = 0.7; o.at = t.at = at;
  for (const q of [o, t]) burst(q.x, q.y + at, ['#e9ffff', '#7fe6ee', '#fff'], 7, 90); if (near(o.x) || near(t.x)) (sfx.hoop || sfx.swish)(); return true;
}
