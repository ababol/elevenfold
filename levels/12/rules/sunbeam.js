// ElevenFold, level 12: "Heart of the sun", the beam of the Sun Lion, the dragon's second form (Arnaud, 2026-12-30: "phase 2 could also have a fire beam to make it a bit more difficult, or like taking the power of sun and firing"; picked out of three, and the sun itself has to feel it).
// One beam in each round: attack, beam, out of fire (stepWyrm in turn.js asks for it). It stands on the road, opens its chest, drains the sun and fires it along the bridge, at the height of its heart. Jump over it; a roll is too short.
// All times count in boss.beam.t: seconds since it is in its place and begins to load; below 0 it is still flying there. It fires at `load`, stops after `fire`, and rests for `rest`. The picture (view/sunbeam.js, view/wyrm.js) and the rules read the same numbers and the same functions, so what one sees is what hurts. A beam hurts everybody at most once.
const BEAM = {heart: {load: 1.5, fire: 0.45, rest: 0.55, from: 22, long: 760, up: 44, half: 14}}; // from, long: where the ray begins and ends in front of its middle. up: height of the ray's middle over the road. half: half its thickness
const firing = b => { const B = BEAM.heart, t = b.beam.t; return t >= B.load && t < B.load + B.fire; };
function startBeam() {
  const b = boss, d = Math.sign(b.x - p.x) || 1, away = 230, room = Math.abs(inland(p.x + d * away) - p.x) > away * 0.7, side = room ? d : -d, x = inland(p.x + side * away); // on this side of her, or on the other where the road ends
  b.mode = 'beamWarn'; b.beam = {kind: 'heart', t: -9, dir: -side, met: new Set()}; b.t = 9; b.jaw = 0; b.dirX = -side; shots = shots.filter(s => s.ally); setWay([[inland(x + side * 90), 190, 420], [x, 266, 340]]);
}
function stepBeam(dt, there) {
  const b = boss, q = b.beam, B = BEAM.heart; b.vx *= Math.exp(-dt * 6); b.vy *= Math.exp(-dt * 6);
  if (q.t < 0) { if (!there) return; q.t = 0; if ((p.x - b.x) * q.dir < -20) q.dir = -q.dir; b.face = b.dirX = q.dir; b.v = 0; sfx.beamLoad(); }
  const was = q.t; q.t += dt; b.face = q.dir;
  if (was < B.load && q.t >= B.load) { b.mode = 'beam'; b.t = B.fire + B.rest; slam(); sfx.beamFire(); if (!calm) shake = Math.max(shake, 5); }
  if (firing(b)) {
    each(() => { if (!q.met.has(p.who || 0) && p.dodge <= 0 && beamMeets(b, p, 7, 34) && hurtPlayer(b.x)) q.met.add(p.who || 0); });
    for (const u of targets()) if (!q.met.has(u) && beamMeets(b, u, 6, 30)) { q.met.add(u); hurtUnit(u); }
  }
  if (q.t >= B.load + B.fire + B.rest) { b.mode = 'idle'; b.t = TUNE.boss.gap[1] + 0.2; b.beam = null; b.way = null; }
}
/** Does the ray touch a body with its feet at o.x, o.y? w: half its width, h: its height */
function beamMeets(b, o, w, h) { const B = BEAM.heart, y = GROUND_Y - B.up, d = (o.x - b.x) * b.beam.dir; return d > B.from - w && d < B.long && o.y > y - B.half && o.y - h < y + B.half; }
/** The red mark on the road: {x: middle, w: half width, k: how full, 0 to 1, dir: the side it fills towards} */
function dangerZones() {
  const b = boss, q = b.beam, B = BEAM.heart; if (!q || !['beamWarn', 'beam'].includes(b.mode) || q.t < 0 || q.t > B.load + B.fire) return [];
  return [{x: b.x + q.dir * (B.from + B.long) / 2, w: (B.long - B.from) / 2, k: clamp(q.t / B.load, 0, 1), dir: q.dir}];
}
for (const k of ['beamLoad', 'beamFire']) sfx[k] = () => {}; // what they sound like: orbit-sounds.js
