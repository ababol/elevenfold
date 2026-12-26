// The Eye on the last wall (Arnaud, 2026-12-25): "like an eye at the right wall of my city that I can trigger, but with limited range, and that can shoot monsters but also wake up the boss".
// It always sits on the outermost wall that stands. You pay for a beam (EYE in data.js), it charges, burns, and rests. By day it goes for what blocks the way: the sleeping house, a portal. At night for the monsters.
// orb.mode: asleep, wake, idle, charge, fire, spent, dark. These are also the names of its moves (view/eye.js). on: what the beam is for, 'boss' | 'rift' | 'foe'. at: where the beam ends.
let orb;
function resetOrb() { orb = {x: LINES[0], mode: 'asleep', t: 0, on: null, at: null, look: [LINES[0] + 260, GROUND_Y - 30], beams: 0, power: 0}; }
// How low the ground is at x: GROUND_Y, unless the level has its own floorAt (the road) and standAt (what a monster stands on), like the sea floor of level 5.
const beamFloor = x => typeof floorAt === 'function' ? floorAt(x) : GROUND_Y, beamLow = x => typeof standAt === 'function' ? standAt(x) : GROUND_Y;
const orbEye = () => ({x: orb.x, y: GROUND_Y - EYE.high});
const orbSees = x => x > orb.x + 10 && x < orb.x + EYE.reach;
// What a beam would go for now, or null.
function orbGoal() {
  const foe = mobs.some(m => orbSees(m.x)), rift = rifts.find(r => r.open && orbSees(r.x)), big = boss.mode === 'roam' && !nextRift() && orbSees(boss.x - GOLEM.half) && 'boss';
  return clock.part === 'day' ? big || rift && 'rift' || foe && 'foe' || null : foe && 'foe' || rift && 'rift' || null;
}
// While it charges and burns, the eye of the player steps back far enough to see Sella and all the beam can reach (Arnaud, 2026-12-25: "when it shoot, it should dezoom to allow us to see the shoot while playing"). {from, to} on the road, or null.
function beamView() {
  if (!['charge', 'fire'].includes(orb.mode) && !(orb.mode === 'spent' && orb.t < 0.8) || Math.abs(p.x - orb.x) > 520 || awake() || gate || trip) return null;
  const rift = rifts.find(r => orbSees(r.x)), to = orb.on === 'boss' ? boss.x + 60 : orb.on === 'rift' && rift ? rift.x + 90 : orb.x + EYE.reach + 20;
  return {from: Math.min(p.x, orb.x) - 70, to: Math.max(p.x + 70, to)};
}
const orbReady = () => ['asleep', 'idle'].includes(orb.mode) && front(1) === orb.x && !awake() && !gate;
const orbAlone = () => orbReady() && mobs.some(m => (m.wave || m.raid) && orbSees(m.x));
function orbSpot(add) {
  if (!front(1) || !orbReady()) return; const on = orbGoal();
  if (on) add(orb.x + EYE.stand, 'The Eye: one beam', EYE.cost, () => { orb.on = orbGoal() || on; orbTurn('charge'); }, {reach: orbAlone() ? 44 : 28, first: 20, top: orb.x});
}
function orbTurn(mode) { orb.mode = mode; orb.t = 0; if (mode === 'charge' || mode === 'fire') window.feel?.(mode === 'fire' ? 'beam' : 'charge'); if (mode === 'fire') { orb.beams++; orb.power = EYE.power; orb.struck = new Set(); } }
function stepOrb(dt) {
  const o = orb, wall = front(1); o.t += dt;
  // A new wall further out, or the old one fell: it goes dark here and opens on the other wall.
  if (wall !== o.x && o.mode !== 'dark') { o.on = o.at = null; orbTurn('dark'); }
  if (o.mode === 'dark') { if (o.t > EYE.moves && wall) { o.x = wall; o.look = [wall + 260, GROUND_Y - 30]; orbTurn('wake'); } return; }
  const see = to => { const k = 1 - Math.exp(-dt * 7); o.look[0] += (to[0] - o.look[0]) * k; o.look[1] += (to[1] - o.look[1]) * k; };
  if (o.mode === 'wake') { if (o.t > 1.5) orbTurn('idle'); return; }
  if (awake() || gate) { if (o.mode !== 'asleep') { o.on = o.at = null; orbTurn('asleep'); } return; }
  const m = mobs.filter(m => orbSees(m.x)).sort((a, b) => a.x - b.x)[0], rift = rifts.find(r => r.open && orbSees(r.x));
  if (o.mode === 'charge') { see(o.on === 'boss' ? [boss.x - 60, GROUND_Y - 120] : o.on === 'rift' && rift ? [rift.x, beamFloor(rift.x) - 44] : [o.x + 70, GROUND_Y]); if (o.t >= EYE.charge) orbTurn('fire'); return; }
  if (o.mode === 'fire') {
    const long = o.on === 'boss' ? EYE.wake : EYE.burn, k = o.t / long; let over = k >= 1;
    if (o.on === 'boss') { o.at = [boss.x - GOLEM.half + 20 + k * 150, GROUND_Y - 60 - 110 * k]; boss.lit = Math.min(1, k); if (!calm) shake = Math.max(shake, 1.5 * k); }
    else if (o.on === 'rift' && rift) { o.at = [rift.x, beamFloor(rift.x) - 44]; hitRift(rift, dt / EYE.burn); if (!rift.open) over = true; }
    else { // it sweeps along the road from the wall outwards, until it has spent its strength on them
      o.on = 'foe'; const x = o.x + 40 + (EYE.reach - 40) * k, e = orbEye(), dx = x - e.x, low = beamLow(x); o.at = [x, low];
      for (const n of [...mobs]) if (o.power > 0 && !o.struck.has(n) && orbSees(n.x) && n.x < x + 12) {
        const y = e.y + (low - e.y) * Math.min(1, (n.x - e.x) / dx); if (Math.abs(y - middle(n)) > MOBS[n.kind].h / 2 + 12) continue;
        o.struck.add(n); const d = Math.min(o.power, EYE.dmg, Math.ceil(n.hp)); o.power -= d; damage(n, d, o.x); burst(n.x, middle(n), ['#fff3c0', '#ffd766', '#fff'], 8, 130);
      }
      if (o.power <= 0) over = true;
    }
    if (o.at) o.look = [...o.at];
    if (over) { const was = o.on; o.on = o.at = null; orbTurn('spent'); if (was === 'boss') wakeBoss(); } return;
  }
  if (o.mode === 'spent') { if (o.t > EYE.rest) orbTurn('idle'); return; }
  const on = !!(m || rift || Math.abs(p.x - o.x) < 260 || boss.lit > 0 || !nextRift() && orbSees(boss.x - GOLEM.half)); see(m ? [m.x, middle(m)] : rift ? [rift.x, beamFloor(rift.x) - 44] : [o.x + 260, GROUND_Y - 30]);
  if (on && o.mode === 'asleep') orbTurn('wake'); else if (!on && o.mode === 'idle' && o.t > 4) orbTurn('asleep');
}
