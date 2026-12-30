// ElevenFold, level 12: the beam of the Sun Lion, the dragon's second form (Arnaud, 2026-12-30: "phase 2 could also have a fire beam to make it a bit more difficult, or like taking the power of sun and firing").
// Three ways to do it, until one is picked: LEVEL.beam = 'sweep' | 'lens' | 'heart', '' = none. One beam in each round: attack, beam, out of fire (stepWyrm in turn.js asks for it).
//   sweep: it breathes the sun in and drags one ray along the road, away from itself. Run in under it, run out of the red, or roll through the ray.
//   lens:  its wings gather the sunlight into one spot. The spot follows her, stands still, burns, and then crawls after her more slowly than she runs. Keep running, or roll through it.
//   heart: it stands on the road, opens its chest and fires the sun along the bridge, at the height of its heart. Jump over it.
// All times count in boss.beam.t: seconds since it is in its place and begins to load; below 0 it is still flying there. It fires at `load`, stops after `fire`, and rests for `rest`. The picture and the rules read the same numbers and the same functions, so what one sees is what hurts. Each beam hurts everybody at most once. The spot of `lens` goes out when it has hit the player; the two quick rays go on, so one sees what it was.
const BEAM = {
  sweep: {load: 1.45, fire: 1.15, rest: 0.4, from: 55, to: 480, half: 11},           // from, to: how far in front of its head the ray meets the road, first and last. half: half its thickness
  lens:  {load: 1.6, fire: 2.6, rest: 0.35, lock: 0.5, follow: 250, crawl: 126, half: 23}, // lock: so long before it burns the spot stands still
  heart: {load: 1.5, fire: 0.45, rest: 0.55, from: 22, long: 760, up: 44, half: 14},  // up: height of the ray's middle over the road
};
LEVEL.beam ??= 'sweep';
const beamOf = b => BEAM[b.beam.kind], firing = b => { const B = beamOf(b), t = b.beam.t; return t >= B.load && t < B.load + B.fire && !b.beam.out; };
/** Where the ray of `sweep` meets the road now */
const sweepAt = (b, t = b.beam.t) => { const B = BEAM.sweep, k = clamp((t - B.load) / B.fire, 0, 1); return b.beam.x + b.beam.dir * (B.from + (B.to - B.from) * k); };
function startBeam(kind = LEVEL.beam) {
  const b = boss, d = Math.sign(b.x - p.x) || 1, away = {sweep: 185, lens: 60, heart: 230}[kind], room = Math.abs(inland(p.x + d * away) - p.x) > away * 0.7, side = room ? d : -d, x = inland(p.x + side * away); // on this side of her, or on the other where the road ends
  b.mode = 'beamWarn'; b.beam = {kind, t: -9, dir: -side, x, spot: p.x, met: new Set(), out: 0}; b.t = 9; b.jaw = 0; b.dirX = -side; shots = shots.filter(s => s.ally);
  setWay(kind === 'heart' ? [[inland(x + side * 90), 190, 420], [x, 266, 340]] : kind === 'lens' ? [[inland(x + side * 40), 70, 340], [x, 66, 200]] : [[inland(x + side * 60), 100, 360], [x, 122, 220]]);
}
function stepBeam(dt, there) {
  const b = boss, q = b.beam, B = beamOf(b); b.vx *= Math.exp(-dt * 6); b.vy *= Math.exp(-dt * 6);
  if (q.t < 0) { if (!there) return; q.t = 0; q.x = b.x; if (q.kind !== 'lens' && (p.x - b.x) * q.dir < -20) { q.dir = -q.dir; } b.face = b.dirX = q.dir; q.spot = p.x; b.v = 0; sfx.beamLoad(); }
  const was = q.t; q.t += dt; b.face = q.dir; if (q.out) q.out += dt;
  if (q.kind === 'lens' && !q.out) { if (q.t < B.load - B.lock) q.spot += clamp(p.x - q.spot, -B.follow * dt, B.follow * dt); else if (firing(b)) { q.v = toward(q.v || 0, Math.sign(p.x - q.spot) * B.crawl, 420 * dt); q.spot += q.v * dt; } b.x += clamp(inland(q.spot - q.dir * 60) - b.x, -95 * dt, 95 * dt) * (q.t > B.load ? 1 : 0); }
  if (was < B.load && q.t >= B.load) { b.mode = 'beam'; b.t = B.fire + B.rest; slam(); sfx.beamFire(); if (!calm) shake = Math.max(shake, 5); }
  if (firing(b)) {
    each(() => { if (!q.met.has(p.who || 0) && p.dodge <= 0 && beamMeets(b, p, 7, 34) && hurtPlayer(q.kind === 'lens' ? q.spot : b.x)) { q.met.add(p.who || 0); if (q.kind === 'lens') q.out = 0.001; } });
    for (const u of targets()) if (!q.met.has(u) && beamMeets(b, u, 6, 30)) { q.met.add(u); hurtUnit(u); }
  }
  if (q.t >= B.load + B.fire + B.rest || q.out > B.rest) { b.mode = 'idle'; b.t = TUNE.boss.gap[1] + 0.2; b.beam = null; b.way = null; }
}
/** Does the ray touch a body with its feet at o.x, o.y? */
function beamMeets(b, o, w, h) {
  const q = b.beam, B = beamOf(b);
  if (q.kind === 'heart') { const y = GROUND_Y - B.up, d = (o.x - b.x) * q.dir; return d > B.from - w && d < B.long && o.y > y - B.half && o.y - h < y + B.half; }
  if (q.kind === 'lens') return Math.abs(o.x - q.spot) < B.half + w - 3; // a column of light, from the sky to the road
  const foot = sweepAt(b), top = b.y + 12, low = standAt(o.x); for (const up of [2, h / 2, h]) { const k = clamp((low - (o.y - up)) / (low - top), 0, 9), x = foot + (b.x + q.dir * 20 - foot) * k; if (k <= 1 && Math.abs(o.x - x) < B.half + w - 2) return true; } return false; // slanted, from its mouth to the road
}
/** The red marks on the road: {x: middle, w: half width, k: how full, 0 to 1, dir: the side it fills from} */
function dangerZones() {
  const b = boss; if (!b.beam || !['beamWarn', 'beam'].includes(b.mode) || b.beam.t < 0 || b.beam.out) return []; const q = b.beam, B = beamOf(b); if (q.t > B.load + B.fire) return []; const k = clamp(q.t / B.load, 0, 1);
  if (q.kind === 'lens') return [{x: q.spot, w: B.half + 3, k, round: true}];
  if (q.kind === 'heart') return [{x: b.x + q.dir * (B.from + B.long) / 2, w: (B.long - B.from) / 2, k, dir: q.dir}];
  const now = q.t < B.load ? b.beam.x + q.dir * B.from : sweepAt(b), end = b.beam.x + q.dir * B.to; return [{x: (now + end) / 2, w: Math.max(4, Math.abs(end - now) / 2), k, dir: q.dir}]; // what the ray has passed is safe again
}
for (const k of ['beamLoad', 'beamFire']) sfx[k] = () => {}; // what they sound like: orbit-sounds.js
