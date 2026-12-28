// The Root Hydra, boss of level 3 (asked by Arnaud, 2026-12-27, instead of the Gate Rook): three heads of living wood on one body.
// THE RULE OF THE FIGHT, in Arnaud's words: "you have very short time to shoot all of them at the same time, but you need 3 arrows, otherwise head grows back", later with a longer timer, as he found it a bit hard. One arrow takes one head off. A head is back TUNE.boss.regrow seconds after it fell. Only when all three are off at the same time has the hydra lost one of its lives (LEVEL.hits).
// Any head can be shot at any time. But every few seconds the three breathe in: then they hold still, and each lies in another direction of the bow. Part 1: all in a row in front of her. Part 2: in front, diagonally up, straight up. Part 3: left, right, straight up.
// boss.heads: [{x, y, cut, stun}], the middle of each head in rules px; cut: seconds until it has grown back, 0 while it is there. The picture hangs the necks on these places (view/hydra.js).
const GOLEM = {top: 104, half: 60, coreX: 0, aim: 60}, HYDRA = {head: 21, trunk: 46, bite: 25, high: 128, mid: BOSS_HOME, gap: 200, back: [262, 215, 205]};  // half: the Eye on the last wall must still reach the sleeping hydra (BOSS_HOME - half), or nobody could wake it
const HOMES = [[96, 60], [118, 112], [58, 148]], WIDE = [[-128, 74], [128, 82], [14, 176]]; // where the heads sway: in front of the body, and in the last part on both sides of it [how far, how high]
const OPEN = [ // where they hold still while they breathe in, seen from her: [px in front of her, px above her feet]
  [[66, 21], [119, 21], [172, 21]],
  [[112, 21], [96, 114], [0, 138]],
  [[108, 21], [-108, 21], [0, 138]],
];

function calmBoss(x = HYDRA.mid) {
  boss = {x, y: GROUND_Y, phase: 1, hits: 0, mode: 'roam', lastLit: 0, dir: -1, face: -1, step: 0, t: 2, turn: 0, call: TUNE.boss.calls[0], shut: 1, onTop: 0, flash: 0, slammed: 0, crumble: 0, away: 0, breathing: false, from: x, to: x, taken: 0, v: 0, bites: [], beam: null, sweeper: 0, sweepDir: 1, swept: 0, swing: [], long: 3, open: {x, y: GROUND_Y, side: 1}, heads: HOMES.map(([dx, up], i) => ({i, x: x - dx * 0.6, y: GROUND_Y - 24 - i * 9, cut: 0, long: 1, stun: 0, vx: 0, vy: 0}))};
  waves = []; rocks = []; flames = []; gate = null; for (const g of drafts) if (g.boss) { g.held = true; g.mode = 'still'; }
}
function wakeBoss() {
  if (boss.mode !== 'roam' || nextRift()) return;
  boss.mode = 'roar';
  boss.t = 2.4;
  boss.call += boss.t - 1.6; // keep the first guards at the same time after getting up
  if (!calm) shake = 6;
}
function footholds() { return slabs.filter(s => s.up > 0.3); }

/* ---------- the heads ---------- */
function arrowMeetsBoss(a) {
  const b = boss; if (['fallen', 'roar', 'reel'].includes(b.mode)) return false; const fall = back => { if (a.ghost) a.gone = true; a.mode = 'loose'; a.lift = null; a.fell = 0; a.vx = back * 95; a.vy = -120; };
  const h = b.heads.filter(h => !h.cut && Math.hypot(a.x - h.x, a.y - h.y) < HYDRA.head + (b.breathing ? 3 : 0)).sort((q, r) => Math.hypot(a.x - q.x, a.y - q.y) - Math.hypot(a.x - r.x, a.y - r.y))[0];
  if (h) { fall(Math.sign(p.x - h.x) || 1); cutHead(h); return true; } // the arrow comes back towards her
  const x = a.x - b.x, up = b.y - a.y; if (b.breathing || a.age < 0.03 || up < 0 || up > GOLEM.top - 26 || Math.abs(x) > HYDRA.trunk * (1 - up / GOLEM.top * 0.5)) return false; // its trunk: nothing to win there
  fall(Math.sign(x) || 1); sfx.block(); return true;
}
function cutHead(h) {
  const b = boss, T = TUNE.boss; h.cut = h.long = T.regrow; h.stun = 0; b.cuts = (b.cuts || 0) + 1; sfx.kill(); hit(0.04, 4); burst(h.x, h.y, ['#bfe9ff', '#fff', '#8fe0b0'], 16, 170); burst(h.x, h.y, ['#7a5b3f', '#4f8f86', '#c98d45'], 12, 140);
  b.bites = b.bites.filter(q => q.h !== h.i || q.done); if (b.mode === 'sweep' && h.i === b.sweeper) { b.mode = 'idle'; b.t = T.gap[2]; b.swept = 0; }
  if (b.beam?.h === h.i) { b.beam = null; b.mode = 'idle'; b.t = T.gap[b.phase - 1]; } // no mouth, no beam
  if (b.heads.every(q => q.cut > 0)) hitCore();
}
function hitCore() {
  const b = boss, T = TUNE.boss; b.hits++; b.flash = 0.35; b.breathing = false; b.shut = 1; b.swept = 0; b.bites = []; b.beam = null; sfx.caught(); hit(0.14, 9); burst(b.x, b.y - 80, ['#bfe9ff', '#fff', '#5fc8ff'], 34, 220); window.feel?.('core'); waves = []; rocks = []; quills = [];
  if (b.hits < LEVEL.hits[b.phase - 1]) { b.mode = 'reel'; b.t = T.reel; for (const h of b.heads) h.cut = h.long = T.reel; return; } // it staggers without a head, then all three grow together
  b.hits = 0; if (b.phase === 3) return bossFalls();
  b.lastDraw = b.t; b.phase++; each(() => { p.hp = Math.min(K.maxHp, p.hp + 1); }); b.mode = 'roar'; b.t = T.change[b.phase]; b.turn = 0; for (const h of b.heads) h.cut = h.long = b.t - 0.7; // the new heads grow during the change
  say(b.x, b.y - 170, b.phase === 2 ? 'It pulls its roots out!' : 'It grows around you!', '#ffb0a0');
}
function bossFalls() {
  window.feel?.('fall'); for (const m of mobs) m.mode = 'flee'; const b = boss; b.y = GROUND_Y; b.mode = 'fallen'; b.lastDraw = b.t; b.crumble = TUNE.boss.nest; for (const h of b.heads) h.cut = h.long = 99;
  // The way on is what its three necks weave, right where it stood. The shared rules ask for steps: here they lie deep under the ground.
  const x = clamp(b.x, LEFT + 130, WORLD.max - 130), steps = [...Array(6)].map(() => ({x, y: 900, w: 1, h: 1}));
  gate = {x, y: GROUND_Y, steps, foot: x - 60, lift: false, open: false}; buildLand(); chestLoot({x: x - 190, y: 120, q: BEST}); dropCoins(x - 170, 130, 12);
}
const reared = i => { const b = boss; return b.phase > 2 ? {x: b.x + [-104, 104, 6][i], y: b.y - [138, 146, 186][i]} : {x: b.x + b.face * (34 - i * 52), y: b.y - 146 - i * 20}; }; // wide apart, so that one can count who will bite
// Where each head wants to be now, and how fast it goes there (per second).
function headGoal(h) {
  const b = boss, i = h.i, f = b.face, sway = Math.sin(now * 1.7 + i * 2.1) * 9, nod = Math.sin(now * 2.3 + i * 1.3) * 8, home = b.phase > 2 ? {x: b.x + WIDE[i][0], y: b.y - WIDE[i][1]} : {x: b.x + f * HOMES[i][0], y: b.y - HOMES[i][1] - (b.phase - 1) * 14};
  if (b.mode === 'stoop' || b.breathing) { const o = b.open, [dx, up] = OPEN[b.phase - 1][i]; return {x: o.x + o.side * dx, y: o.y - up, fast: 7}; }
  if (b.mode === 'biteWarn' && b.bites.some(q => q.h === i)) return {...reared(i), fast: 6}; // reared far back: this one will bite
  if (b.mode === 'bite') { const q = b.bites.find(q => q.h === i); if (q && q.at > 0.2) return {...reared(i), fast: 7}; if (q && q.at > 0) return {x: q.x - (Math.sign(q.x - b.x) || f) * 46, y: b.y - 128, fast: 12}; if (q && (h.stun > 0 || q.at > -0.3)) return {x: q.x, y: b.y - 15, fast: 21}; if (q) return {...reared(i), y: b.y - 120 - i * 14, fast: 7}; }
  if (b.mode === 'beatWarn') return {x: b.x - f * (10 + i * 16) , y: b.y - 96 - i * 26, fast: 5}; // all three drawn back, cheeks full
  if (b.slammed > 0) return {x: b.x + f * (118 + i * 6), y: b.y - 26 - i * 24, fast: 17};
  if (b.mode === 'rainWarn') return {x: b.x + (i - 1) * 44, y: b.y - 158 - (i === 1 ? 22 : 0), fast: 5}; // mouths to the sky
  if (b.mode === 'sweepWarn' && i === b.sweeper) return {x: b.x + b.sweepDir * TUNE.boss.sweepReach, y: b.y - 64, fast: 4};
  if (b.mode === 'sweep' && i === b.sweeper) return {x: sweepAt(), y: b.y - 14, fast: 40};
  if (b.beam?.h === i) return {x: b.x + clamp((b.beam.x - b.x) * 0.42, -125, 125), y: b.y - (b.phase > 2 ? 150 : 128), fast: b.mode === 'beam' ? 3.5 : 4.5}; // it looks along its own beam
  return {x: home.x + sway, y: home.y + nod, fast: b.phase > 2 ? 3.4 : 4.4};
}
const swung = () => clamp(1 - boss.t / TUNE.boss.sweep, 0, 1), sweepAt = () => boss.x + boss.sweepDir * TUNE.boss.sweepReach * (1 - 2 * swung() ** 1.6); // from one side to the other, under its own trunk. It sets off slowly: whoever stands beside the head sees it go and can still jump
function stepHeads(dt) {
  for (const h of boss.heads) {
    h.stun = Math.max(0, h.stun - dt); if (h.cut > 0 && boss.mode !== 'fallen') h.cut = Math.max(0, h.cut - dt);
    const g = headGoal(h), w = g.fast * (h.cut > 0 ? 0.95 : 1.7), k = Math.exp(-w * dt); // a heavy head on a soft neck: it gathers speed and slows down again, and never passes its goal
    for (const [at, v] of [['x', 'vx'], ['y', 'vy']]) { const off = h[at] - g[at], c = (h[v] + w * off) * dt; h[at] = g[at] + (off + c) * k; h[v] = (h[v] - w * c) * k; }
  }
}

/* ---------- what it does ---------- */
// Every attack is announced by the body alone, long enough to read (Arnaud, 2026-12-24): the modes ending in Warn.
function gustAlong(both) { boss.slammed = 0.3; window.feel?.('slam'); if (!calm) shake = 7; for (const d of both ? [-1, 1] : [boss.face]) waves.push({x: boss.x + d * 46, from: boss.x, d, own: true}); burst(boss.x + boss.face * 90, 300, ['#fff', '#d9e6ea', '#c98d45'], 18, 170); }
function thornRain() { // thorns out of every mouth that is there, up and down again around her: shoot them, catch one, or step between
  const n = (boss.heads.filter(h => !h.cut).length || 1) + boss.phase; for (let i = 0; i < n; i++) { const goal = clamp(p.x + (i - (n - 1) / 2) * 62, LEFT, WORLD.max - 10), t = 1.5 + i * 0.12, y = 40; rocks.push({feather: true, own: true, x: goal - boss.face * 40, y, goal, vx: boss.face * 40 / t, vy: (300 - y - 0.5 * TUNE.boss.rockGravity * t * t) / t}); }
}
const inReach = x => clamp(x, boss.x - 250, boss.x + 250);
function readyBite() { const b = boss, T = TUNE.boss; b.mode = 'biteWarn'; b.t = T.biteWarn; b.bites = b.heads.filter(h => !h.cut).slice(0, b.phase).map((h, i) => ({h: h.i, at: 0.16 + i * T.biteEvery, x: inReach(p.x), done: false})); }
const biteIn = q => q.at + (boss.mode === 'biteWarn' ? boss.t : 0); // seconds until these jaws hit the road
function aimBites() { for (const q of boss.bites) if (biteIn(q) > TUNE.boss.aimed) q.x = inReach(p.x); } // the red place follows her, then it stays and she can step out of it
function stepBites(dt) { // one head after the other comes down on its red place
  const b = boss; for (const q of b.bites) {
    const h = b.heads[q.h]; q.at -= dt; if (q.at > -0.06 || q.done) continue; q.done = true; if (h.cut) continue; b.stabbed = 0.2; if (!calm) shake = 5; burst(q.x, GROUND_Y - 4, ['#7a5b3f', '#8c93a3', '#d9e6ea'], 12, 130); window.feel?.('slam');
    each(() => { if (Math.abs(p.x - q.x) > HYDRA.bite || p.y < GROUND_Y - 52) return; if (p.catching <= 0) return p.dodge > 0 ? 0 : hurtPlayer(h.x); window.feel?.('parry'); p.catching = 0; h.stun = 1.4; sfx.caught(); hit(0.09, 3); say(p.x, p.y - 50, 'Parry!', '#ffd766'); });
    for (const u of targets()) if (Math.abs(u.x - q.x) < HYDRA.bite) hurtUnit(u);
  }
}
function stepSweep(dt) {
  const b = boss, at = sweepAt(); if (near(at) && Math.random() < 0.5) burst(at, GROUND_Y - 4, ['#7a5b3f', '#5fb5a8', '#d9e6ea'], 4, 110);
  if (swung() < 0.26) return; // the first 0.4 s only show that it goes: time to jump, also right beside the head
  each(() => { if (Math.abs(p.x - at) < 30 && p.y > GROUND_Y - TUNE.boss.sweepHigh && p.dodge <= 0) hurtPlayer(at); });
  for (const u of targets()) if (!b.swing.includes(u) && Math.abs(u.x - at) < 30) { b.swing.push(u); hurtUnit(u); }
}
// The beam (asked by Arnaud, 2026-12-27: "one of the attack could be more like a beam"). One mouth fills with light and aims at the road where she stands, the place stays, then the beam burns there and follows her slowly along the road. She runs from it, rolls through it, or shoots that head off: then it is over.
function readyBeam() { const b = boss, near = b.phase > 2 ? [p.x < b.x ? 0 : 1, 2] : [1, 2, 0], i = near.find(i => !b.heads[i].cut); if (i === undefined) { b.t = 0.3; return; } b.mode = 'beamWarn'; b.t = TUNE.boss.beamWarn; b.beam = {h: i, x: beamReach(p.x), v: 0}; b.swing = []; }
const beamReach = x => { const b = boss, d = x - b.x; return b.x + (Math.sign(d) || b.face) * clamp(Math.abs(d), 60, 340); };
const beamAt = y => { const h = boss.heads[boss.beam.h], k = clamp((y - h.y) / (GROUND_Y - h.y), 0, 1); return h.x + (boss.beam.x - h.x) * k; }; // where the beam is at this height
function stepBeam(dt) {
  const b = boss, T = TUNE.boss, q = b.beam, long = T.beam[b.phase - 1], d = p.x - q.x; if (b.mode === 'beamWarn') { if (b.t > T.aimed) q.x = beamReach(p.x); return; }
  if (long - b.t > 0.3) { q.v = toward(q.v, Math.abs(d) > 5 ? Math.sign(d) * T.beamSpeed[b.phase - 1] : 0, 300 * dt); q.x = beamReach(q.x + q.v * dt); }
  if (near(q.x) && Math.random() < 0.4) burst(q.x, GROUND_Y - 3, ['#bfe9ff', '#fff', '#8fe0b0'], 3, 120);
  each(() => { if (p.y - 14 > b.heads[q.h].y && Math.abs(p.x - beamAt(p.y - 14)) < T.beamWide + 5 && p.dodge <= 0) hurtPlayer(q.x); });
  for (const u of targets()) if (!b.swing.includes(u) && Math.abs(u.x - q.x) < T.beamWide + 6) { b.swing.push(u); hurtUnit(u); }
}
// The red places on the road (Arnaud, 2026-12-24: "red hint target zone where he attacks"): from a to b in px, k = how near the blow is, run = the way it moves, line = from the mouth to the place it aims at.
function dangers() {
  const b = boss, T = TUNE.boss, list = []; if (!awake() || gate) return list;
  if (b.mode === 'biteWarn' || b.mode === 'bite') for (const q of b.bites) { const left = biteIn(q); if (!q.done && !b.heads[q.h].cut && left < T.biteEvery + 0.5) list.push({a: q.x - HYDRA.bite, b: q.x + HYDRA.bite, k: clamp(1 - left / (T.biteEvery + 0.5), 0, 1)}); }
  if (b.mode === 'sweepWarn' || b.mode === 'sweep') { const end = b.x - b.sweepDir * T.sweepReach, from = b.mode === 'sweep' ? sweepAt() : b.x + b.sweepDir * T.sweepReach; if (Math.abs(end - from) > 8) list.push({a: Math.min(from, end), b: Math.max(from, end), k: b.mode === 'sweep' ? 1 : 1 - b.t / T.sweepWarn, run: -b.sweepDir}); }
  if (b.beam) { const q = b.beam, h = b.heads[q.h], warn = b.mode === 'beamWarn', k = warn ? clamp(1 - b.t / T.beamWarn, 0, 1) : 1; list.push({a: q.x - T.beamWide - 5, b: q.x + T.beamWide + 5, k, line: warn ? [[h.x, h.y], [q.x, GROUND_Y]] : null}); }
  if (b.mode === 'beatWarn') for (const d of b.phase > 1 && b.full || b.phase === 3 ? [-1, 1] : [b.face]) list.push({a: d > 0 ? b.x + 46 : b.x - 260, b: d > 0 ? b.x + 260 : b.x - 46, k: 1 - b.t / T.beatWarn, run: d, faint: true});
  return list;
}
function breatheIn() { const b = boss, T = TUNE.boss; b.mode = 'stoop'; b.t = T.stoop; b.long = T.breath[b.phase - 1] + (b.phase === 1 && !b.hits ? 1 : 0); b.open.side = Math.sign(b.x - p.x) || -b.face; } // longer until the first hit, so there is time to understand it
function stepBoss(dt) {
  if (!dt) return; const T = TUNE.boss, b = boss, was = b.x; b.flash = Math.max(0, b.flash - dt); b.slammed = Math.max(0, b.slammed - dt); b.stabbed = Math.max(0, (b.stabbed || 0) - dt); b.t -= dt;
  if (b.mode === 'roam') {
    // Remember where the beam broke so a fading lit never plays the knocks backwards.
    if ((orb.on === 'boss' && orb.mode === 'fire') || !b.lit) b.lastLit = b.lit;
    if (Math.abs(p.x - b.x) < T.sight) wakeBoss();
    return;
  }
  if (b.mode === 'fallen') { b.crumble = Math.max(0, b.crumble - dt); if (!b.crumble) gate.open = true; climbOut(); return; }
  stepHeads(dt); b.away = heroes().every(q => Math.abs(q.x - b.x) > 760) ? b.away + dt : 0; if (b.away > T.losesYou) { say(p.x, p.y - 60, 'The Root Hydra lost sight of you'); return calmBoss(b.x); }
  if ((b.call -= dt) <= 0) { b.call = T.calls[b.phase - 1]; for (let i = 0; i < 2 && mobs.filter(m => Math.abs(m.x - b.x) < 900).length < T.guards[b.phase - 1]; i++) { spawnMob(pick([['chick'], ['chick', 'kite'], ['chick', 'kite', 'needle']][b.phase - 1]), clamp(b.x + (Math.sign(b.x - p.x) || 1) * (190 + i * 90), LINES[LAST] + 60, WORLD.max - 20), {raid: true, awake: true}); const m = mobs.at(-1); burst(m.x, middle(m), ['#fff', '#d9e6ea'], 14, 110); } }
  const gap = p.x - b.x, far = Math.abs(gap), look = () => { if (far > 24) b.face = Math.sign(gap); }, walk = (to, v) => { goes = true; b.v = toward(b.v, clamp((to - b.x) * 2.6, -v, v), 190 * dt); b.x = clamp(b.x + b.v * dt, HYDRA.mid - 330, WORLD.max - 120); }; let goes = false; // it gets going and comes to rest slowly, and never leaps (Arnaud, 2026-12-27)
  if (b.mode === 'roar') { if (b.t <= 0) { b.mode = 'idle'; b.t = 0.8; } }
  else if (b.mode === 'reel') { if (b.t <= 0) { b.mode = 'idle'; b.t = 0.6; } }
  else if (b.mode === 'idle') {
    look(); b.flinch = Math.max(0, (b.flinch || 0) - dt); if (far > HYDRA.gap + 20 || far < HYDRA.gap - 70) walk(p.x - Math.sign(gap || 1) * HYDRA.gap, far > 320 ? T.hurry : T.walk[b.phase - 1]);
    if (b.t <= 0) { b.turn++; const n = (b.turn - 1) % 4; // attack, breath, attack, breath
      const to = clamp(p.x - Math.sign(gap || 1) * HYDRA.gap, HYDRA.mid - 330, WORLD.max - 120); if (far > 340 && Math.abs(to - b.x) > 60) { b.turn--; b.t = 0.25; } // first it comes nearer
      else if (n % 2) breatheIn();
      else if (b.phase > 2 && Math.random() < 0.4) { b.mode = 'sweepWarn'; b.t = T.sweepWarn; b.sweepDir = Math.sign(gap) || 1; b.sweeper = b.sweepDir > 0 ? 1 : 0; b.swing = []; }
      else if ((b.turn > 1 || b.phase > 2) && Math.random() < 0.5) readyBite(); // parts 1 and 2 open with something else
      else if (b.phase > 1 && Math.random() < 0.5) { b.mode = 'rainWarn'; b.t = T.rainWarn; }
      else readyBeam(); } }
  else if (b.mode === 'stoop') { const o = b.open; walk(p.x + o.side * HYDRA.back[b.phase - 1], T.hurry); if (b.t > 0.22) { o.x = p.x; o.y = p.ground ? p.y : Math.min(GROUND_Y, o.y); } look(); if (b.t <= 0) { b.mode = 'breathe'; b.t = b.long; b.breathing = true; b.shut = 0; } }
  else if (b.mode === 'breathe') { if (b.t <= 0) { b.breathing = false; b.shut = 1; b.mode = 'beatWarn'; b.t = T.beatWarn; b.full = true; } } // what it drew in comes out again
  else if (b.mode === 'biteWarn') { look(); aimBites(); if (b.t <= 0) { b.mode = 'bite'; b.t = 0.16 + b.bites.length * T.biteEvery + 0.35; } }
  else if (b.mode === 'bite') { aimBites(); stepBites(dt); const held = Math.max(...b.heads.map(h => h.stun)); if (held > 0) b.t = Math.max(b.t, held); if (b.t <= 0) { b.mode = 'idle'; b.bites = []; b.t = T.gap[b.phase - 1]; } }
  else if (b.mode === 'sweepWarn') { if (b.t <= 0) { b.mode = 'sweep'; b.t = b.swept = T.sweep; window.feel?.('slam'); if (!calm) shake = 8; } }
  else if (b.mode === 'sweep') { stepSweep(dt); b.swept = Math.max(0, b.t); if (b.t <= 0) { b.mode = 'idle'; b.t = T.gap[2]; } }
  else if (b.mode === 'beamWarn') { look(); stepBeam(dt); if (b.t <= 0) { b.mode = 'beam'; b.t = T.beam[b.phase - 1]; window.feel?.('slam'); if (!calm) shake = 4; } }
  else if (b.mode === 'beam') { stepBeam(dt); if (b.t <= 0) { b.mode = 'idle'; b.beam = null; b.t = T.gap[b.phase - 1]; } }
  else if (b.mode === 'rainWarn') { if (b.t <= 0) { thornRain(); b.mode = 'idle'; b.t = T.gap[b.phase - 1] + 0.5; } }
  else if (b.mode === 'beatWarn') { if (b.t <= 0) { gustAlong(b.phase > 1 && b.full || b.phase === 3); b.full = false; b.mode = 'idle'; b.t = T.gap[b.phase - 1]; } }
  else { b.mode = 'idle'; b.y = GROUND_Y; b.t = T.gap[b.phase - 1]; b.breathing = false; } // a game saved while the bird that lived here before was flying
  if (!goes) { b.v = toward(b.v, 0, 260 * dt); b.x = clamp(b.x + b.v * dt, HYDRA.mid - 330, WORLD.max - 120); } b.step += Math.abs(b.x - was);
}
function devBoss(phase) { calmBoss(BOSS_HOME - 60); boss.phase = phase; boss.mode = 'idle'; boss.t = 2.5; for (const h of boss.heads) { const g = headGoal(h); h.x = g.x; h.y = g.y; h.vx = h.vy = 0; } } // the developer menu starts a part of the fight

// The front chin rests just clear of the middle snout. The Eye samples before
// stepOrb writes lit, so use the current fire clock at that end of the beam.
const brow = {x:0, y:0, z:0, pitch:0, twitch:0, first:0, second:0, third:0, fade:0};
const contact = {x:0, y:0, z:0};
function hydraBrow(lit) {
  const peak = Math.max(lit, boss.lastLit || 0);
  const fade = Math.max(0, 1 - (peak - lit) * 5);
  const t = peak * EYE.wake, breath = Math.sin(now * 1.54 - .53);
  let twitch = 0;
  for (let i = 0; i < 3; i++) {
    const u = t - EYE.knocks[i] * EYE.wake;
    if (u < 0 || u >= .75) continue;
    // The first flinch lingers past the bright centre of the Eye's flash.
    const recoil = i ? u : u * .74;
    twitch += (i ? .52 : 1) * Math.sin(recoil * 8.7) * Math.exp(-recoil * 4.7) * 2.28 * Math.min(1, (.75-u)*8);
  }
  twitch *= fade;
  const rouse = fade * clamp((peak - EYE.knocks[0]) * 12, 0, 1);
  brow.x = boss.x - 93 + 1.7 * breath + 10 * twitch - 4 * rouse;
  brow.y = boss.y - 18 - 1.35 * breath - 14 * twitch - 3 * rouse;
  brow.z = .85;
  brow.pitch = .045 + .056 * breath + .33 * twitch + .06 * rouse;
  brow.twitch = twitch;
  brow.first = t - EYE.knocks[0] * EYE.wake;
  brow.second = t - EYE.knocks[1] * EYE.wake;
  brow.third = t - EYE.knocks[2] * EYE.wake;
  brow.fade = fade;
  return brow;
}
function hydraContact() {
  const h = hydraBrow(orb.mode === 'fire' ? orb.t / EYE.wake : boss.lit || 0);
  // Near maxilla ridge (-.162, .65, -.679), after jaw rotation and yaw.
  // 20 px/m times .96 times .83 at rest.
  const c = Math.cos(h.pitch), s = Math.sin(h.pitch);
  contact.x = h.x + 15.936 * (-.015 * c + .652 * s);
  contact.y = h.y - 15.936 * (.015 * s + .652 * c);
  contact.z = h.z + .49;
  return contact;
}

/* ---------- simple phone controls: Sella shoots by herself ---------- */
Object.assign(LEVEL, {
  aims: 'At the Root Hydra she shoots its three heads one after the other while they breathe in', warns: ['beatWarn', 'biteWarn', 'rainWarn', 'beamWarn', 'sweepWarn'], hydraBrow, wakeAt: hydraContact, pace: 0.2, // three arrows within a second
  aim({angleTo}) { // only when she can take all that are left
    const b = boss, left = b.heads.filter(h => !h.cut); if (!b.breathing || !left.length || b.t < 0.25 && left.length === 3 || p.arrows < left.length) return null;
    const flies = arrows.filter(a => a.mode === 'fly').length, h = left.sort((q, r) => Math.hypot(q.x - p.x, q.y - p.y) - Math.hypot(r.x - p.x, r.y - p.y))[flies % left.length]; return angleTo({x: h.x, y: h.y}, 0); // an arrow that is still on its way has its head already
  },
});
sleepUntilEye(); // only the Eye wakes it, and it never comes to the city
