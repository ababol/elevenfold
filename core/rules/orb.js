// The Eye on the last wall (Arnaud, 2026-12-25): "like an eye at the right wall of my city that I can trigger, but with limited range, and that can shoot monsters but also wake up the boss".
// It always sits on the outermost wall that stands. You pay for a beam (EYE in data.js), it charges, burns, and rests. By day it goes for what blocks the way: the sleeping house, a portal. At night for the monsters. An elite in reach comes before everything else.
// orb.mode: asleep, wake, idle, charge, fire, spent, dark. These are also the names of its moves (view/eye.js). on: what the beam is for, 'boss' | 'elite' | 'rift' | 'foe'. at: where the beam ends. last: what the beam that has just ended was for. lit: how far a beam on an elite is, 0 to 1.
let orb;
function resetOrb() { orb = {x: LINES[0], mode: 'asleep', t: 0, on: null, at: null, look: [LINES[0] + 260, GROUND_Y - 30], beams: 0, power: 0, last: null, lit: 0}; }
// Waking the boss (Arnaud, 2026-12-28: "the beam should clearly wake them up"). The beam stays on one point of the sleeping boss and knocks: at each of EYE.knocks (parts of the time EYE.wake) a pulse of light hits it, the last one wakes it. boss.lit: how far that is, 0 to 1. boss.woke: seconds since it woke. The boss answers in its view (core/view/eye.js), and the picture stays on both until it has got up.
// LEVEL.wakeAt(): the point the beam holds on to, {x, y} on the road and z in metres in front of it: its closed eye, or whatever it wakes with. LEVEL.wakeWide: how far it reaches to the right of boss.x, if GOLEM.half is not enough.
const wakeAt = () => LEVEL.wakeAt?.() || {x: boss.x - GOLEM.half * 0.4, y: GROUND_Y - (GOLEM.aim ?? 90)};
const wakeEnd = () => boss.x + (LEVEL.wakeWide ?? GOLEM.half); // the picture reaches this far to the right, so that all of it is seen
const waking = () => boss.woke >= 0 && boss.phase === 1 && boss.mode !== 'fallen' && (boss.mode === 'roar' || boss.woke < EYE.shows);
const orbEye = () => ({x: orb.x, y: GROUND_Y - EYE.high});
const orbSees = x => x > orb.x + 10 && x < orb.x + EYE.reach;
// The elite of the red moon (Arnaud, 2026-12-30: "the eye should make slighty more damage to elite/should target them", "a bit like boss animation with the beam if possible"). The beam that wakes the bosses holds on to it, follows it and knocks four times. Each knock takes EYE.elite of its life, its hide doesn't count, and stops it for a moment (m.reel, m.knocks: its view plays Astra's `hurt`). While it is under the road the next knock waits for it.
const orbElite = (more = 0) => { const m = eliteNow(); return m && m.mode !== 'arrive' && m.x > orb.x + 10 && m.x < orb.x + EYE.reach + more ? m : null; };
const eliteAt = m => [m.x - MOBS.elite.hw * 0.45, Math.min(m.y - MOBS.elite.h * 0.6, standAt(m.x) - 6), 0.9];
/** how far the beam is that knocks, 0 to 1: on the sleeping boss or on an elite */
const beamLit = () => orb.on === 'elite' || orb.last === 'elite' ? orb.lit : boss.lit || 0;
function eyeKnock(i, x, y, strong = 1) {
  window.feel?.('knock'); if (!calm) shake = Math.max(shake, (2.5 + i * 1.5) * strong); burst(x, y, ['#fff3c0', '#ffd766', '#fff'], 7 + i * 3, 120 + i * 30); tone(170 - i * 22, 62 - i * 6, 0.32 + i * 0.06, 'triangle', 0.09 + i * 0.02);
}
// The ring of light round each knock on an elite strikes the others close by, with the same strength as a beam that is for them (without it the red moon got harder: 11 of 40 test games won on level 3 instead of 20).
function eyeRing([x, y]) {
  for (const n of [...mobs]) if (orb.power > 0 && !n.elite && !orb.struck.has(n) && orbSees(n.x) && Math.hypot(n.x - x, middle(n) - y) < EYE.ring) { orb.struck.add(n); eyeStrikes(n); }
}
function eyeStrikes(n) { const d = Math.min(orb.power, EYE.dmg, Math.ceil(n.hp)); orb.power -= d; damage(n, d, orb.x); burst(n.x, middle(n), ['#fff3c0', '#ffd766', '#fff'], 8, 130); }
// What a beam would go for now, or null.
function orbGoal() {
  if (orbElite()) return 'elite';
  const foe = mobs.some(m => orbSees(m.x)), rift = rifts.find(r => r.open && orbSees(r.x)), big = boss.mode === 'roam' && !nextRift() && orbSees(boss.x - GOLEM.half) && 'boss';
  return !underAttack() ? big || rift && 'rift' || foe && 'foe' || null : foe && 'foe' || rift && 'rift' || null;
}
// An evening or a night to hold the wall: a portal is open, or some of the attackers are left. On every other one the boss can be woken as by day (Arnaud, 2026-12-30: "it seems i cannot wake up the boss by night?").
const underAttack = () => clock.part !== 'day' && (!!nextRift() || clock.queue.length > 0 || mobs.some(m => (m.wave || m.raid) && !m.dead && m.mode !== 'flee'));
// While it charges and burns, and until the boss it woke has got up, the eye of the player steps back far enough to see Sella and all the beam can reach (Arnaud, 2026-12-25: "when it shoot, it should dezoom to allow us to see the shoot while playing"). {from, to} on the road, or null. boss = one is getting up, up = the picture grows upwards, because the beam is for a boss.
function beamView() {
  if (waking() && p.x > orb.x - 520 && p.x < boss.x + 420) return {from: Math.min(p.x, orb.x) - 70, to: Math.max(p.x, wakeEnd()) + 70, boss: true, up: true};
  if (!['charge', 'fire'].includes(orb.mode) && !(orb.mode === 'spent' && orb.t < 0.8) || p.x < orb.x - 520 || p.x > orb.x + (orb.on === 'boss' ? 900 : 520) || awake() || gate || trip) return null;
  const rift = rifts.find(r => orbSees(r.x)), to = orb.on === 'boss' ? wakeEnd() + 70 : orb.on === 'rift' && rift ? rift.x + 90 : orb.x + EYE.reach + 20;
  return {from: Math.min(p.x, orb.x) - 70, to: Math.max(p.x + 70, to), up: orb.on === 'boss'};
}
const orbReady = () => ['asleep', 'idle'].includes(orb.mode) && front(1) === orb.x && !awake() && !gate;
const orbAlone = () => orbReady() && mobs.some(m => (m.wave || m.raid) && orbSees(m.x));
function orbSpot(add) {
  if (!front(1) || !orbReady()) return; const on = orbGoal();
  if (on) add(orb.x + EYE.stand, 'The Eye: one beam', EYE.cost, () => { orb.on = orbGoal() || on; orbTurn('charge'); }, {reach: orbAlone() ? 44 : 28, first: 20, top: orb.x});
}
function orbTurn(mode) { orb.mode = mode; orb.t = 0; orb.last = null; if (mode !== 'spent') orb.lit = 0; if (mode === 'charge' || mode === 'fire') window.feel?.(mode === 'fire' ? 'beam' : 'charge'); if (mode === 'fire') { orb.beams++; orb.power = EYE.power; orb.struck = new Set(); } }
function stepOrb(dt) {
  const o = orb, wall = front(1); o.t += dt; if (boss.woke >= 0) boss.woke += dt;
  // A new wall further out, or the old one fell: it goes dark here and opens on the other wall.
  if (wall !== o.x && o.mode !== 'dark') { o.on = o.at = null; orbTurn('dark'); }
  if (o.mode === 'dark') { if (o.t > EYE.moves && wall) { o.x = wall; o.look = [wall + 260, GROUND_Y - 30]; orbTurn('wake'); } return; }
  const see = to => { const k = 1 - Math.exp(-dt * 7); o.look[0] += (to[0] - o.look[0]) * k; o.look[1] += (to[1] - o.look[1]) * k; };
  if (o.mode === 'wake') { if (o.t > 1.5) orbTurn('idle'); return; }
  if (awake() || gate) { if (o.mode !== 'asleep') { o.on = o.at = null; orbTurn('asleep'); } return; }
  const m = orbElite() || mobs.filter(m => orbSees(m.x)).sort((a, b) => a.x - b.x)[0], rift = rifts.find(r => r.open && orbSees(r.x));
  if (o.mode === 'charge') {
    // An elite that comes into reach by now gets this beam; if it has gone, the beam is for the others. It never wakes the boss unasked.
    if (o.on !== 'boss') { const next = orbGoal(); if (next === 'elite') o.on = next; else if (o.on === 'elite') o.on = next === 'rift' ? next : 'foe'; }
    const big = o.on === 'elite' && eliteAt(orbElite());
    see(big ? big : o.on === 'boss' ? [wakeAt().x, wakeAt().y] : o.on === 'rift' && rift ? [rift.x, floorAt(rift.x) - 44] : [o.x + 70, GROUND_Y]); if (o.t >= EYE.charge) orbTurn('fire'); return;
  }
  if (o.mode === 'fire') {
    const prey = o.on === 'elite' ? orbElite(80) : null; if (prey?.under && EYE.knocks.some(at => at * EYE.wake > o.t - dt && at * EYE.wake < o.t + 0.45)) o.t -= dt; // the next knock waits until it is out of the road again
    const long = o.on === 'boss' || o.on === 'elite' ? EYE.wake : EYE.burn, k = o.t / long; let over = k >= 1;
    if (o.on === 'boss') {
      const w = wakeAt(), was = boss.lit || 0; o.at = [w.x, w.y, w.z ?? 1.2]; boss.lit = Math.min(1, k);
      EYE.knocks.forEach((at, i) => { if (was < at && boss.lit >= at) eyeKnock(i, w.x, w.y); });
    }
    else if (o.on === 'elite') {
      if (prey) {
        const was = o.lit; o.at = eliteAt(prey); o.lit = Math.min(1, k);
        EYE.knocks.forEach((at, i) => { if (was >= at || o.lit < at) return; if (near(prey.x) || near(o.x)) eyeKnock(i, o.at[0], o.at[1], 0.6); prey.knocks = (prey.knocks || 0) + 1; prey.reel = 0.35; damage(prey, prey.mode === 'stun' ? EYE.elite : EYE.elite / MOBS.elite.hide, o.x); eyeRing(o.at); });
      }
      if (!prey || prey.dead) over = true;
    }
    else if (o.on === 'rift' && rift) { o.at = [rift.x, floorAt(rift.x) - 44]; hitRift(rift, dt / EYE.burn); if (!rift.open) over = true; }
    else { // it sweeps along the road from the wall outwards, until it has spent its strength on them
      o.on = 'foe'; const x = o.x + 40 + (EYE.reach - 40) * k, e = orbEye(), dx = x - e.x, low = standAt(x); o.at = [x, low];
      for (const n of [...mobs]) if (o.power > 0 && !o.struck.has(n) && orbSees(n.x) && n.x < x + 12) {
        const y = e.y + (low - e.y) * Math.min(1, (n.x - e.x) / dx); if (Math.abs(y - middle(n)) > MOBS[n.kind].h / 2 + 12) continue;
        o.struck.add(n); eyeStrikes(n);
      }
      if (o.power <= 0) over = true;
    }
    if (o.at) o.look = [...o.at];
    if (over) { const was = o.on; o.on = o.at = null; orbTurn('spent'); o.last = was; if (was === 'boss') { wakeBoss(); if (awake()) boss.woke = 0; } } return;
  }
  if (o.mode === 'spent') { if (o.t > EYE.rest) orbTurn('idle'); return; }
  const on = !!(m || rift || Math.abs(p.x - o.x) < 260 || boss.lit > 0 || !nextRift() && orbSees(boss.x - GOLEM.half)); see(m ? [m.x, middle(m)] : rift ? [rift.x, floorAt(rift.x) - 44] : [o.x + 260, GROUND_Y - 30]);
  if (on && o.mode === 'asleep') orbTurn('wake'); else if (!on && o.mode === 'idle' && o.t > 4) orbTurn('asleep');
}
