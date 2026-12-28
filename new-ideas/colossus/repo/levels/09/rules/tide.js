// The Pruning Hand in its second and third part (asked by Arnaud, 2026-12-24: crazier). Laid over rules/hand.js.
// Part 2, The Black Tide: it drinks the canal and wears it as living iron. Its blows raise spikes from the road, and a crest of iron rolls at you. Iron obeys magnets: no spike rises beside one, and a crest that crosses one loses half its height.
//   The two black eyes over its gears and its seed are pulled aside by the magnet it lies on: then it is hit as before.
// Part 3, The Iron Bloom: it pulls the northern lights down, comes apart and floats over the road as a flower of shears. Its gear is up in its heart now: an arrow over the magnet below is flung UP into it, the cage springs open, and the seed can be shot.
const TIDE = {
  drink: 4.5, rise: 4.65, fall: 4.65, // from the hit pause to idle or the open gate
  hover: 120, low: 96, // height of the heart over the road, and while a magnet drags it down
  free: 46, // no spike closer to a magnet than this
  rowWind: 0.95, row: 0.11, gap: 46, rowN: [0, 8, 0], spikeWarn: 0.5, spikeUp: 0.6, tall: {low: 16, mid: 32, tall: 52},
  crestWind: 1.05, crest: 175, crestH: 64, crestReach: 620,
  aim: [1.05, 0.62], lock: 0.3, stab: 0.13, stuck: 0.42, needles: 3,
  budWind: 0.95, budUp: 0.85, budDrop: 760, budLow: 0.75, budReach: 54, budRoad: 64,
  tearWind: 0.85, tear: 0.26, tearWarn: 0.66, tears: 5, tearH: 170,
  sawsWind: 0.85, sawEvery: 0.8, saws: 2, sawFrom: 290};
const DECKS = [{x: 5134, y: 250, w: 82, h: 8}, {x: 5404, y: 250, w: 82, h: 8}]; // pieces of the road that float up in part 3
let spikes = []; // {x, wait, t, kind}: t < 0 it swells, then it stands for spikeUp seconds
const heartY = () => GROUND_Y - boss.hover - boss.lift, inBloom = () => boss.phase === 3 && boss.mode !== 'rise' && boss.mode !== 'fallen';
const over = (name, make) => { const old = globalThis[name]; globalThis[name] = make(old); };
over('calmBoss', old => x => { old(x); spikes = []; Object.assign(boss, {rotor: 0, winds: 0, look: 1, coat: 0, tide: 0, flower: 0, storm: 0, hover: 0, lids: 0, eyes: 0, fold: 0, snap: [0, 0, 0, 0, 0], needle: 1.2, reach: 0, decks: 0}); });
// Developer jumps start with the destination rig already at rest.
over('devBoss', old => phase => {
  old(phase);
  if (phase > 1) boss.tide = 1;
  if (phase === 2) boss.coat = 1;
  if (phase === 3) { boss.flower = boss.decks = boss.storm = 1; boss.hover = TIDE.hover; }
});
over('footholds', () => () => boss.decks >= 1 && boss.mode !== 'fallen' ? DECKS : []);
over('seedAt', old => () => boss.phase === 3 ? {x: boss.x, y: heartY()} : old());
over('arrowMeetsBoss', old => a => {
  const b = boss; if (b.mode === 'drink' || b.mode === 'rise') return false; if (b.phase < 3 || b.mode === 'fallen') return old(a);
  const d = Math.hypot(a.x - b.x, a.y - heartY()); if (a.age < 0.02 || d > (b.jam ? 30 : 22)) return false;
  if (b.jam && b.shut <= 0) { if (!a.ghost && K.back) comeBack(a); else a.gone = true; hitCore(a); return true; }
  if (a.ghost) a.gone = true; sfx.block(); burst(a.x, a.y, ['#ffd766', '#fff'], 6, 90); a.mode = 'loose'; a.vx *= -0.2; a.vy = -60; a.free = true; return true;
});
over('hitCore', old => a => {
  const was = boss.phase, strain = TUNE.boss.jam[was - 1] - boss.t;
  old(a);
  if (boss.phase === was) return;
  boss.strain = strain; boss.aperture = boss.bloom; boss.iris = boss.eyes; boss.gear = boss.lids;
  spikes = []; boss.mode = boss.phase === 2 ? 'drink' : 'rise'; boss.t = TIDE[boss.mode]; boss.turn = 0; boss.last = ''; if (!calm) shake = 9;
});
LEVEL.frame = () => {
  if (!gate || gate.open) return;
  const k = clamp(boss.crumble / 1.25, 0, 1), usual = p.x + p.face*46;
  return usual + (gate.x + clamp((p.x-gate.x)*.34,-100,100) - usual)*k*k*(3-2*k);
};
over('bossFalls', old => () => { spikes = []; old(); });
over('bend', old => (a, g, d, to, speed) => { // to.up: the arrow is flung upwards
  old(a, g, d, to, speed); if (!to.up) return; const P = a.bent.p; P[2] = [to.x, Math.max(a.y, to.y + 40) + 26]; let far = 0, q = P[0]; for (let i = 1; i <= 12; i++) { const r = bow(P, i / 12); far += Math.hypot(r[0] - q[0], r[1] - q[1]); q = r; } a.bent.speed = (speed || MAG.speed) / far;
});
{ const pull = LEVEL.pull, inWrist = LEVEL.inWrist;
  LEVEL.pull = (g, d, a) => { const b = boss; if (!g.boss || b.phase < 3) return pull(g, d, a); if (b.jam) return null; if (b.mode === 'open' && b.magnet === g) return {x: b.x, y: heartY(), boss: true, up: true}; };
  LEVEL.inWrist = a => { const b = boss; if (b.phase < 3) return inWrist(a); if (b.mode !== 'open') { sfx.block(); a.mode = 'loose'; a.vx = 0; a.vy = -60; a.free = true; a.age = 0; return; }
    b.jam = a; b.mode = 'jam'; b.t = TUNE.boss.jam[2] + 0.5; b.taken = 0; b.shut = 0; a.jam = {boss: true, jam: a}; a.x = b.x; a.y = heartY(); a.a = -Math.PI / 2; sfx.jam(); hit(0.08, 5); burst(a.x, a.y, ['#dffcff', '#38dcff', '#ffd766'], 26, 180); }; }

/* ---------- spikes and crest ---------- */
function spike(x, wait, kind = 'mid') { if (x < LEFT || x > WORLD.max - 10 || magnets.some(g => g.boss && Math.abs(g.x - x) < TIDE.free)) return; spikes.push({x, t: -TIDE.spikeWarn - wait, kind, born: TIDE.spikeWarn + wait}); }
function stepSpikes(dt) {
  for (const s of spikes) { const was = s.t; s.t += dt; if (s.t < 0) continue; const top = TIDE.tall[s.kind]; if (was < 0) { burst(s.x, GROUND_Y - 6, ['#2a2f45', '#8a6cff', '#fff'], 5, 120); if (near(s.x)) sfx.slash(); for (const u of targets()) if (Math.abs(u.x - s.x) < 18 && u.y > GROUND_Y - top) hurtUnit(u); }
    s.h = s.t < 0.08 ? s.t / 0.08 : s.t > TIDE.spikeUp - 0.18 ? Math.max(0, (TIDE.spikeUp - s.t) / 0.18) : 1; if (s.h > 0.5 && Math.abs(p.x - s.x) < 15 && p.y > GROUND_Y - top * 0.85 && p.dodge <= 0) hurtPlayer(s.x); }
  spikes = spikes.filter(s => s.t < TIDE.spikeUp);
}
function stepCrest(w, dt) { // called for a wave with w.crest; its height goes from 1 to a half at a magnet
  const was = w.x; w.x += w.d * TIDE.crest * dt; w.born = (w.born || 0) + dt; for (const g of magnets) if (g.boss && (g.x - was) * (g.x - w.x) <= 0 && Math.abs(g.x - w.from) > 30) { w.goal = Math.max(0.5, (w.goal ?? 1) - 0.5); g.flash = 1; burst(g.x, GROUND_Y - 30, ['#2a2f45', '#38dcff', '#fff'], 16, 160); if (near(g.x)) sfx.magnet(); }
  w.h = toward(w.h ?? 0, w.goal ?? 1, dt * 5); if (Math.abs(w.x - p.x) < 15 && p.y > GROUND_Y - TIDE.crestH * w.h * 0.86 && p.dodge <= 0) hurtPlayer(w.x); if (Math.abs(w.x - w.from) > TIDE.crestReach) w.gone = true;
}
over('stepHazards', old => dt => { const mine = waves.filter(w => w.crest); waves = waves.filter(w => !w.crest); old(dt); for (const w of mine) stepCrest(w, dt); waves.push(...mine.filter(w => !w.gone)); stepSpikes(dt); });

/* ---------- what it does ---------- */
function nextMove() {
  const b = boss, T = TUNE.boss, side = Math.sign(p.x - b.x) || 1; b.turn++;
  const next = b.phase === 2 ? ['row', 'crest', 'lift', 'swat'] : ['needle', 'bud', 'tear', 'saws']; if (b.turn % 4 === 0) return b.phase === 2 ? settle() : settleBloom();
  let pickOf = next.filter(n => n !== b.last); if (b.phase === 2 && side !== b.side) pickOf = ['lift']; const way = pick(pickOf); b.last = way; b.thrown = 0; b.wound = false;
  if (way === 'lift') { b.mode = 'liftWarn'; b.t = T.liftWarn; } else if (way === 'swat') { b.mode = 'come'; b.t = 1.6; } else if (way === 'needle') { b.mode = 'aim'; b.t = b.all = TIDE.aim[0]; } else { b.mode = way; b.t = TIDE[way + 'Wind']; }
}
function settleBloom() { // it floats down beside the magnet nearest to you, on the far side of it
  const b = boss, g = magnets.filter(g => g.boss).sort((q, r) => Math.abs(q.x - p.x) - Math.abs(r.x - p.x))[0], s = Math.sign(g.x - p.x) || 1; b.magnet = g; g.call = 9; b.goal = inHand(g.x + s * 44); b.mode = 'slide';
}
const fromHeart = () => Math.atan2(p.y - 14 - heartY(), p.x - boss.x);
const turnTo = (a, to, v) => { const d = Math.atan2(Math.sin(to - a), Math.cos(to - a)); return Math.abs(d) <= v ? to : a + Math.sign(d) * v; };
over('stepBoss', old => dt => {
  if (!dt && (boss.mode === 'drink' || boss.mode === 'rise' || boss.mode === 'fallen')) return;
  const b = boss, T = TUNE.boss, W = TIDE, i = b.phase - 1, live = b.mode !== 'roam' && b.mode !== 'fallen';
  // The jam is the take-off pose for the last change. Keep the two
  // counter-rotating rings and the tilt reproducible even on a late join.
  if (i === 2 && live && dt && b.mode !== 'rise') {
    b.rotor += dt * (b.mode === 'saws' ? 0 : b.jam ? .1 : .55);
    b.look += ((p.x > b.x ? -1 : 1) - b.look) * (1 - Math.exp(-dt * 9));
  }
  // the shape it is in, and what that does to the place
  const drinking = b.mode === 'drink', rising = b.mode === 'rise';
  b.coat = drinking ? clamp((W.drink - b.t - .6) / 3.5, 0, 1) : rising ? clamp(1 - (W.rise - b.t) / 2.3, 0, 1) : toward(b.coat, live && i === 1 ? 1 : 0, dt * 1.5);
  b.tide = toward(b.tide, live && i > 0 ? 1 : 0, dt * 0.55); b.storm = toward(b.storm, live && i === 2 ? 1 : 0, dt * 0.45);
  b.flower = toward(b.flower, i === 2 && (b.mode !== 'rise' || b.t < W.rise * 0.6) ? 1 : 0, dt * 0.8);
  // The platforms clear the rising lamp before they become footholds.
  b.decks = rising ? clamp((W.rise - b.t + dt - 2.26) / 2, 0, 1) : toward(b.decks, live && i === 2 ? 1 : 0, dt * .5);
  b.hover = toward(b.hover, i === 2 && b.mode !== 'fallen' ? b.mode === 'open' || b.mode === 'jam' ? W.low : ['budFall', 'budLow'].includes(b.mode) ? b.hover : W.hover : 0, dt * (b.mode === 'fallen' ? 190 : 80));
  b.lids = toward(b.lids, b.mode === 'open' || b.mode === 'jam' ? 1 : 0, dt * 3.4); b.eyes = toward(b.eyes, b.jam ? 1 : 0, dt * 7);
  b.fold = toward(b.fold, ['bud', 'budUp', 'budFall', 'budLow'].includes(b.mode) || b.mode === 'rise' && b.t > 0.7 ? 1 : 0, dt * (b.mode === 'rise' ? 2 : 1.5)); for (let n = 0; n < 5; n++) b.snap[n] = toward(b.snap[n], 0, dt * 2.6);
  GOLEM.top = i === 2 && b.flower > 0.5 ? 235 : b.coat > 0.5 ? 212 : 150; GOLEM.aim = i === 2 && b.flower > 0.5 ? b.hover : 73;
  if (live && !['aim', 'stab', 'stuck'].includes(b.mode)) b.needle = 1.2 + 0.9 * Math.sin(b.sweep * 0.7); // idle, its needle swings slowly like a compass
  if (b.mode === 'idle' && i > 0 && b.t <= dt) { b.lift = 0; nextMove(); }
  const was = b.mode; old(dt); if (boss !== b || b.mode === 'fallen' || b.mode === 'roam') return; if (i === 2) b.cuff = 0;
  if (was === 'fall' && b.mode === 'idle' && i === 1) { waves = waves.filter(w => w.from !== b.x || w.crest || Math.abs(w.x - b.x) > 60); for (const d of [-1, 1]) ['tall', 'mid', 'low'].forEach((k, n) => spike(b.x + d * (72 + n * 42), n * 0.13 - 0.12, k)); } // the fist splashes
  if (b.mode === 'drink' || b.mode === 'rise') { b.lift = toward(b.lift, 0, 400 * dt); if (was !== b.mode || b.t <= 0) { if (rising) b.look = p.x > b.x ? -1 : 1; b.mode = 'idle'; b.t = 0.7; } return; }
  if (b.mode === 'row') { if (b.t <= 0) { if (b.thrown < W.rowN[1]) { const n = b.thrown++; spike(b.x + b.side * (84 + n * W.gap), 0, n % 3 === 1 ? 'tall' : 'mid'); if (!calm) shake = Math.max(shake, 1.6); b.t = W.row; } else { b.mode = 'idle'; b.t = W.spikeWarn + T.gap[i] + 0.2; } } }
  else if (b.mode === 'crest') { if (b.t <= 0) { if (!b.thrown) { b.thrown = 1; waves.push({x: b.x + b.side * 96, from: b.x + b.side * 96, d: b.side, crest: true, own: true, h: 0}); b.t = 0.7; if (near(b.x)) sfx.swish(); } else { b.mode = 'idle'; b.t = T.gap[i] + 0.9; } } }
  // The compass needle turns to you, trembles, stands still, and strikes along its line.
  else if (b.mode === 'aim') { if (b.t > W.lock) b.needle = turnTo(b.needle, fromHeart(), dt * 5); else if (!b.locked) { b.locked = true; b.needle = turnTo(b.needle, fromHeart(), 0.5); const s = Math.sin(b.needle), len = s > 0.12 ? (GROUND_Y - heartY()) / s : 400; b.far = Math.min(400, len); if (near(b.x)) tone(880, 1320, 0.12, 'square', 0.04); } if (b.t <= 0) { b.mode = 'stab'; b.t = W.stab; } }
  else if (b.mode === 'stab') { b.reach = 1 - Math.max(0, b.t) / W.stab; if (b.t <= 0) { b.reach = 1; b.mode = 'stuck'; b.t = W.stuck; const c = Math.cos(b.needle), s = Math.sin(b.needle); if (!calm) shake = 5; burst(b.x + c * b.far, heartY() + s * b.far, ['#fff', '#38dcff', '#ffd766'], 18, 190); sfx.slash(); each(() => { const dx = p.x - b.x, dy = p.y - 16 - heartY(), along = dx * c + dy * s, off = Math.abs(dx * s - dy * c); if (along > 20 && along < b.far + 14 && off < 14 && p.dodge <= 0) parried() || hurtPlayer(b.x + c * 40); }); } }
  else if (b.mode === 'stuck') { if (b.t < 0.2) b.reach = toward(b.reach, 0, dt * 6); if (b.t <= 0) { b.locked = false; if (++b.thrown < W.needles) { b.mode = 'aim'; b.t = b.all = W.aim[1]; } else { b.mode = 'idle'; b.t = T.gap[i] + 0.4; } } }
  // It folds into a bud, hangs over you, and drops.
  else if (b.mode === 'bud') { if (b.t <= 0) { b.mode = 'budUp'; b.t = W.budUp; if (near(b.x)) sfx.swish(); } }
  else if (b.mode === 'budUp') { b.lift = toward(b.lift, 46, 200 * dt); if (b.t > 0.34) slideTo(p.x, 420, dt); if (b.t <= 0) b.mode = 'budFall'; }
  else if (b.mode === 'budFall') { b.vy = (b.vy || 120) + 2600 * dt; const y = b.hover + b.lift - b.vy * dt; if (b.lift > 0) { b.hover += b.lift; b.lift = 0; } b.hover = Math.max(W.budRoad, y); if (b.hover <= W.budRoad) { b.vy = 0; b.mode = 'budLow'; b.t = W.budLow; b.slammed = 0.3; if (!calm) shake = 9; sfx.wall(); burst(b.x, GROUND_Y - 4, ['#ffd766', '#fff', '#3cf09a'], 26, 210); for (const d of [-1, 1]) waves.push({x: b.x + d * 40, from: b.x, d, own: true}); window.feel?.('slam'); each(() => { if (Math.abs(p.x - b.x) < W.budReach && p.y > GROUND_Y - 100 && p.dodge <= 0) hurtPlayer(b.x); }); for (const u of targets()) if (Math.abs(u.x - b.x) < W.budReach) hurtUnit(u); } }
  else if (b.mode === 'budLow') { if (b.t <= 0) { b.mode = 'idle'; b.t = T.gap[i] + 0.8; } }
  // One shear after the other snaps shut, and each cuts a strip out of the northern lights.
  else if (b.mode === 'tear') { if (b.t <= 0) { const n = b.thrown, mid = (W.tears - 1) / 2; if (n >= W.tears) { b.mode = 'idle'; b.t = W.tearWarn + T.gap[i]; } else { if (!n) { b.aimX = p.x; b.from = p.x > b.x ? -1 : 1; } b.snap[n] = 1; snips.push({x: clamp(n === W.tears - 1 ? p.x : b.aimX + (n - mid) * 62 * b.from, LEFT, WORLD.max - 10), t: W.tearWarn, all: W.tearWarn, light: true}); b.thrown++; b.t = W.tear; if (near(b.x)) sfx.slash(); } } }
  // Its ring throws saws: from the left and from the right.
  else if (b.mode === 'saws') { if (b.t <= 0) { if (b.thrown >= W.saws) { b.winds += W.saws - 1; b.mode = 'idle'; b.t = T.gap[i] + 0.7; } else { const d = b.thrown % 2 ? 1 : -1, from = clamp(b.x - d * W.sawFrom, LEFT + 10, WORLD.max - 20); waves.push({x: from, from, d, cog: true, own: true, drop: 0, far: true}); if (b.thrown) { const x = clamp(b.x + d * W.sawFrom, LEFT + 10, WORLD.max - 20); waves.push({x, from: x, d: -d, cog: true, own: true, drop: 0, far: true}); } b.thrown++; b.t = W.sawEvery + (b.thrown === W.saws ? 0.4 : 0); if (near(b.x)) sfx.swish(); } } }
});

/* ---------- red on the road: where the next blow lands (Arnaud, 2026-12-24: "add red hint where the boss attack to make it more obvious you need to dodge") ---------- */
// It only reads the state of the fight. Each place: {a, b: from and to on the road, k: 0 announced .. 1 it hits now, run: -1/1 it moves that way, faint: a way it will take, from: [x, y] a line through the air to there}
function dangers() {
  const b = boss, T = TUNE.boss, W = TIDE, i = b.phase - 1, out = [], add = (a, c, k, more) => out.push({a: Math.max(LEFT, Math.min(a, c)), b: Math.min(WORLD.max, Math.max(a, c)), k: clamp(k, 0, 1), ...more});
  if (b.mode === 'roam' || b.mode === 'fallen') return out;
  if (b.mode === 'swatWarn' || b.mode === 'swat') add(b.x + b.side * 20, b.x + b.side * T.swatReach, b.mode === 'swat' ? 1 : 1 - b.t / T.swatWarn[i]);
  if (b.mode === 'up' && b.lift > 250) add(b.x - 46, b.x + 46, 1 - b.t / (T.hang[i] + 0.2)); if (b.mode === 'fall') add(b.x - 46, b.x + 46, 1);
  if (b.mode === 'budUp' || b.mode === 'budFall') add(b.x - W.budReach, b.x + W.budReach, b.mode === 'budFall' ? 1 : 1 - b.t / W.budUp);
  if (b.mode === 'aim' || b.mode === 'stab') { const s = Math.sin(b.needle), len = b.locked ? b.far : s > 0.12 ? Math.min(400, (GROUND_Y - heartY()) / s) : 400, c = Math.cos(b.needle), x = b.x + c * len, q = Math.max(0.3, s), mid = x - c / q * 16, w = 17 / q; /* her middle is 16 px over the road */ add(Math.min(mid - w, x - 12), Math.max(mid + w, x + 12), b.mode === 'stab' ? 1 : b.locked ? 1 - b.t / W.lock * 0.4 : 0.6 * (1 - (b.t - W.lock) / (b.all - W.lock)), {from: [b.x, heartY()], to: [x, heartY() + s * len]}); }
  if (b.mode === 'row' && !b.thrown) add(b.x + b.side * 66, b.x + b.side * (102 + (W.rowN[1] - 1) * W.gap), 1 - b.t / W.rowWind, {faint: true, run: b.side});
  if (b.mode === 'crest' && !b.thrown) add(b.x + b.side * 78, b.x + b.side * 420, 1 - b.t / W.crestWind, {faint: true, run: b.side});
  if (b.mode === 'saws' && !b.thrown) { const x = clamp(b.x - W.sawFrom, LEFT + 10, WORLD.max - 20); add(x, x + 200, 1 - b.t / W.sawsWind, {faint: true, run: 1}); }
  if (b.mode === 'saws' && b.thrown === 1) { const x = clamp(b.x + W.sawFrom, LEFT + 10, WORLD.max - 20); add(x - 200, x, 1 - b.t / W.sawEvery, {faint: true, run: -1}); }
  for (const s of snips) add(s.x - 20, s.x + 20, 1 - s.t / s.all);
  for (const s of spikes) if (s.t < 0) add(s.x - 18, s.x + 18, 1 + s.t / s.born); else if (s.h > 0.5 || s.t < 0.1) add(s.x - 18, s.x + 18, 1);
  for (const w of waves) add(w.x - w.d * 12, w.x + w.d * 0.6 * (w.crest ? W.crest : T.waveSpeed), 0.8, {run: w.d});
  return out;
}

// On a phone Sella shoots by herself (controls/controls.js): over the bright magnet when the hand has settled behind it, then at the amber seed.
const CLEAR = [MAG.low + 6, MAG.high - 6]; // how high over the magnet
Object.assign(LEVEL, {
  aims: 'At the Pruning Hand she shoots over the bright magnet when you stand on its other side, then at the amber seed', warns: ['swatWarn', 'liftWarn', 'wind', 'snipWarn'],
  aim({fly}) {
    const b = boss, s = seedAt(), g = b.magnet; if (b.jam) { if (b.shut > 0) return null; const a = Math.atan2(s.y - p.y + 20, s.x - p.x); for (const off of [0, -0.06, 0.06, -0.14, 0.14]) if (fly(a + off, (x, y) => Math.hypot(x - s.x, y - s.y) < 22 ? 'seed' : y > GROUND_Y ? 'ground' : null) === 'seed') return a + off; return null; }
    if (b.mode !== 'open' || !g || b.cuff > 0.4 || p.arrows < 1 || arrows.some(a => a.bent?.to.boss)) return null; const d = Math.sign(g.x - p.x), far = Math.abs(g.x - p.x); if (far < 16 || far > 300 || b.phase < 3 && Math.abs(g.x + d * MAG.reach - wristX()) > 33) return null;
    for (let i = 0; i < 26; i++) { const a = d > 0 ? -i * 0.05 : Math.PI + i * 0.05, over = fly(a, (x, y, vx) => (x - g.x) * d >= 0 ? {up: GROUND_Y - y, vx} : y > GROUND_Y ? 'ground' : null); if (over?.up > CLEAR[0]) return over.up < CLEAR[1] && Math.abs(over.vx) > 100 ? a : null; } // the flattest shot that clears it
    return null;
  },
});
sleepUntilEye(); // asleep in its land until the Eye has shone on it, and it never comes to the city
stepBoss = () => {};
