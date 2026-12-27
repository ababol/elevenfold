// Zeus, the Light Sleeper, boss of the Sleeping Hills (picked by Arnaud, 2026-12-27). The hills of his land are his beard. A king from a fairy tale: curious, a little vain, dangerous when he laughs.
// He sits behind the road and never leaves his place. His weak spot is the small sun he wears under his beard: two hits a part, and only while it is bare (boss.open near 1).
// THE RULE OF THE FIGHT is the rule of the floor: raise a hill at the right moment.
// 1, one eye open: he lies on his side and tries to pick her up. Tired, he lays his hand on the cloud in front of the sun. A hill under the hand lifts it off.
// 2, sitting up: he rolls a ball of thunder along the road. A hill in front of it sends it back into his chest.
// 3, the laugh: he breathes in and draws her near, holds his breath, and laughs: lightning grows out of the hills like trees, then again in the gaps. Then he wipes his eye and his sun is bare. The last lightning still runs along the cloud: a hill keeps her above it.
// boss: mode, t, hand: {x, y} the middle of the hand that acts, in rules px; open: 0 to 1 how bare the sun is; ball: {x, y, v, spin, back}. bolts: [{x, t: seconds until it strikes, on: seconds it still burns, tree, n}].
const ZEUS = {stop: 74, rest: 158, reach: 470, low: 40}; // she can't walk further than `stop` px before his middle. rest: where the hand lies, before his middle. reach: how far his hand comes. low: how high the middle of the hand is while it lies on the cloud
const SUN = [[-62, 56], [-12, 104], [-12, 148]], SUN_R = [27, [40, 28, 28]]; // the middle of the sun in each part: px from his middle, px above the cloud. SUN_R: an arrow that comes this close hits it, sideways and, for each part, up and down: in part 1 it can be hit from the road and from the top of a hill
const GOLEM = {top: 210, half: 96, coreX: -62, aim: 60}, HAND = {run: 120, high: 42, wide: 74}; // HAND: the open hand at the end: a slope of `run` px, then the palm, `wide` px, `high` px above the cloud
let bolts = [];
const sunAt = () => { const [x, up] = SUN[boss.phase - 1]; return {x: boss.x + x, y: GROUND_Y - up}; }, bare = () => boss.open > 0.6 && boss.shut <= 0;
const handAt = x => { // the open hand of the beaten Zeus is ground too
  if (!gate || !boss || boss.mode !== 'fallen') return 0; const k = clamp(1 - boss.crumble / 1.4, 0, 1), d = x - gate.foot; if (d < 0 || d > HAND.run + HAND.wide) return 0; return k * HAND.high * clamp(d / HAND.run, 0, 1);
};
calmBoss = function (x = BOSS_HOME) {
  boss = {x, y: GROUND_Y, phase: 1, hits: 0, mode: 'roam', dir: -1, face: -1, step: 0, t: 2, turn: 0, call: TUNE.boss.calls[0], shut: 0, onTop: 0, flash: 0, slammed: 0, crumble: 0, away: 0, open: 0, did: 0, spot: x - 200, hand: {x: x - ZEUS.rest, y: GROUND_Y - ZEUS.low}, ball: null, tickled: 0};
  waves = []; rocks = []; flames = []; bolts = []; gate = null;
};
wakeBoss = function () {
  if (boss.mode !== 'roam' || nextRift()) return; say(boss.x - 60, GROUND_Y - 200, 'One eye opens!', '#ffb0a0'); boss.mode = 'roar'; boss.t = boss.long = 2.4; if (!calm) shake = 5; sfx.thunder();
};
Object.assign(sfx, {thunder: () => { tone(95, 34, 0.9, 'sawtooth', 0.1); tone(1400, 300, 0.12, 'square', 0.03); }, giggle: () => chord([196, 247, 294, 247], 0.09, 0.06), slam: () => tone(110, 40, 0.3, 'sine', 0.12), sweep: () => tone(320, 120, 0.35, 'triangle', 0.06)});
const shoo = a => { if (a.ghost) a.gone = true; a.mode = 'loose'; a.fell = 0; a.vx = -90; a.vy = -120; };
arrowMeetsBoss = function (a) {
  const b = boss; if (['fallen', 'roar'].includes(b.mode)) return false;
  const e = sunAt(), d = Math.hypot((a.x - e.x) / SUN_R[0], (a.y - e.y) / SUN_R[1][b.phase - 1]);
  if (b.phase === 1 && !bare() && b.mode !== 'roam' && !(b.mode === 'rest' && a.vy >= SWELL.steep) && /* straight down between his fingers, into the cloud */ Math.abs(a.x - b.hand.x) < 30 && Math.abs(a.y - b.hand.y) < 40 && a.age > 0.03) { shoo(a); sfx.block(); if (b.mode === 'rest') say(b.hand.x, b.hand.y - 60, 'Lift his hand with a hill'); return true; } // his palm stops it
  if (d < 1) { const open = bare(); shoo(a); if (open) hitCore(); else { sfx.block(); burst(e.x, e.y, ['#fff', '#d8ccf4'], 8, 70); } return true; } // closed: it sinks into the beard
  return false; // he sits behind the road: everything else flies past him
};
hitCore = function () {
  const b = boss, e = sunAt(); b.hits++; b.flash = 0.35; b.shut = TUNE.boss.blink; window.feel?.('core'); sfx.kill(); sfx.caught(); hit(0.12, 8); burst(e.x, e.y, ['#ffd766', '#fff', '#ffb65c'], 38, 230);
  if (b.hits < LEVEL.hits[b.phase - 1]) { b.t = Math.max(b.t, 1.6); return; } // time for a second one, for who is quick (Arnaud, 2026-12-24)
  b.hits = 0; waves = []; bolts = []; rocks = []; b.ball = null; if (b.phase === 3) return bossFalls();
  b.phase++; each(() => { p.hp = Math.min(K.maxHp, p.hp + 1); }); b.mode = 'roar'; b.t = b.long = TUNE.boss.change[b.phase]; b.open = 0; b.did = 0; b.turn = 0; sfx.thunder(); if (!calm) shake = 9;
  say(b.x - 40, GROUND_Y - 220, b.phase === 2 ? 'He sits up!' : 'He stands up!', '#ffb0a0');
};
bossFalls = function () { // he yawns, lies down again and opens his hand on the cloud: that is the way on
  window.feel?.('fall'); for (const m of mobs) m.mode = 'flee'; const b = boss; b.mode = 'fallen'; b.crumble = b.long = TUNE.boss.lies; b.ball = null; b.open = 0; waves = []; rocks = []; bolts = []; for (const s of swells) sinkSwell(s, true); sfx.giggle();
  const foot = b.x - ZEUS.rest - HAND.run, x = foot + HAND.run + HAND.wide * 0.5, steps = [...Array(6)].map(() => ({x, y: 1900, w: 1, h: 1})); // the shared rules ask for steps: here they lie deep under the cloud
  gate = {x, y: GROUND_Y - HAND.high, steps, foot, lift: false, open: false}; buildLand(); chestLoot({x: foot - 90, y: 150, q: BEST}); dropCoins(foot - 60, 150, 14);
};

/* ---------- lightning ---------- */
const strikeAt = (x, t, more) => bolts.push({x: clamp(x, LINES[LAST] + 60, boss.x + 60), t, on: 0, warn: t, n: Math.floor(Math.random() * 99), hit: false, ...more});
const wideOf = q => q.tree ? TUNE.boss.treeR : 20;
function stepBolts(dt) {
  for (const q of bolts) {
    if (q.t > 0) { q.t -= dt; if (q.t > 0) continue; q.on = q.tree ? 0.42 : 0.24; if (near(q.x)) { if (!q.quiet) sfx.thunder(); if (!calm) shake = Math.max(shake, 4); } burst(q.x, floorAt(q.x) - 4, ['#fff', '#bfe4ff', '#ffe9b0'], 12, 170); for (const u of targets()) if (Math.abs(u.x - q.x) < wideOf(q)) hurtUnit(u); for (const m of [...mobs]) if (Math.abs(m.x - q.x) < wideOf(q) + 8) damage(m, 2, q.x); }
    else q.on -= dt;
    if (q.on > 0.08 && Math.abs(p.x - q.x) < wideOf(q) + 3 && p.y > GROUND_Y - 230 && p.dodge <= 0) hurtPlayer(q.x);
  }
  bolts = bolts.filter(q => q.t > 0 || q.on > 0);
}
// The ball of thunder rolls along the road. A hill in its way sends it back; jump over it, or roll through it.
function stepBall(dt) {
  const b = boss, q = b.ball; if (!q) return; q.x += q.v * dt; q.spin += q.v * dt / TUNE.boss.ballR; q.y = floorAt(q.x) - TUNE.boss.ballR;
  if (!q.back) {
    const s = swells.find(s => s.mode !== 'sink' && s.up > 0.25 && q.x - s.x > 0 && q.x - s.x < SWELL.half * 0.72); if (s) { q.back = true; q.v = 330; q.hop = 1; if (near(q.x)) sfx.caught(); hit(0.06, 5); burst(q.x, q.y, ['#bfe4ff', '#fff', '#d8ccf4'], 26, 220); say(q.x, q.y - 40, 'Back to him!', '#ffd766'); }
    else if (Math.abs(p.x - q.x) < TUNE.boss.ballR + 3 && p.y > q.y - TUNE.boss.ballR + 8 && p.y - 34 < q.y + TUNE.boss.ballR && p.dodge <= 0 && hurtPlayer(q.x)) q.gone = true;
    for (const u of targets()) if (Math.abs(u.x - q.x) < 20 && !(u.rolled > now - 1)) { u.rolled = now; hurtUnit(u); }
    if (q.x < Math.max(LINES[LAST] + 40, b.x - 620)) q.gone = true;
  } else { for (const m of [...mobs]) if (!MOBS[m.kind].flies && Math.abs(m.x - q.x) < 26) damage(m, 3, q.x - 20); if (q.x > b.x - 60) { q.gone = true; b.mode = 'dazed'; b.t = b.long = TUNE.boss.dazed; b.flash = 0.2; hit(0.1, 9); sfx.thunder(); if (!calm) shake = 10; const e = sunAt(); burst(e.x, e.y, ['#bfe4ff', '#fff', '#ffd766'], 40, 260); say(b.x - 40, GROUND_Y - 210, 'He is dizzy!', '#ffd766'); } }
  if (q.gone) { burst(q.x, q.y, ['#bfe4ff', '#fff'], 14, 130); b.ball = null; }
}
LEVEL.hazards = dt => { stepBolts(dt); if (awake()) stepBall(dt); };
// His breath draws her towards him.
function overHer(dt) {
  const b = boss; if (!awake()) return; if (p.x > b.x - ZEUS.stop) { p.x = b.x - ZEUS.stop; p.vx = Math.min(0, p.vx); }
  if (b.mode === 'inhale' && p.dodge <= 0) p.x = clamp(p.x + TUNE.boss.pull * (p.ground ? 1 : 1.3) * dt, LEFT, b.x - ZEUS.stop);
}

/* ---------- what he does ---------- */
const PLANS = [['pinch', 'flick', 'pinch', 'spark'], ['ball', 'bolt', 'ball', 'clap'], ['bolt', 'clap', 'spark']], BEFORE = [2, Infinity, 1]; // BEFORE: so many attacks, then his chance for her: the hand lies down, or the laugh. In part 2 the ball is the chance
const inReach = x => clamp(x, boss.x - ZEUS.reach, boss.x - ZEUS.stop + 10);
function begin(what) {
  const b = boss, T = TUNE.boss; b.mode = what + 'Warn'; b.t = b.long = T[what + 'Warn']; b.spot = inReach(p.x); b.struck = false;
  if (what === 'bolt') for (let i = 0; i < 3; i++) strikeAt(inReach(p.x) + [0, -72, 72][i] * (b.phase > 2 ? 0.85 : 1), T.boltWarn + i * 0.3, {quiet: i > 0});
}
function nextMove() {
  const b = boss, T = TUNE.boss; if (b.did >= BEFORE[b.phase - 1]) { b.did = 0; if (b.phase === 1) { b.mode = 'lay'; b.t = b.long = 0.8; } else { b.mode = 'inhale'; b.t = b.long = T.inhale; } return; }
  b.did++; begin(PLANS[b.phase - 1][b.turn++ % PLANS[b.phase - 1].length]);
}
const calmDown = (more = 0) => { boss.mode = 'idle'; boss.t = boss.long = TUNE.boss.gap[boss.phase - 1] + more; };
// Where the hand that acts wants to be, and how fast it goes there. The picture hangs his arm on it.
function handGoal() {
  const b = boss, T = TUNE.boss, up = v => GROUND_Y - v, k = clamp(1 - b.t / (b.long || 1), 0, 1), sway = Math.sin(now * 1.1) * 8;
  if (b.mode === 'roam') return {x: b.x - ZEUS.rest, y: up(ZEUS.low * 0.6), fast: 3};
  if (b.mode === 'pinchWarn') return {x: b.spot, y: up(150 - 20 * k), fast: 7}; if (b.mode === 'pinch') return {x: b.spot, y: up(30), fast: 30};
  if (b.mode === 'flickWarn') return {x: b.x - 200, y: up(46), fast: 6}; if (b.mode === 'flick') return {x: b.x - 250, y: up(50), fast: 24};
  if (b.mode === 'sparkWarn') return {x: b.spot + 40, y: up(96 - 40 * k), fast: 6}; if (b.mode === 'spark') return {x: b.spot + 30, y: up(44), fast: 18};
  if (b.mode === 'lay' || b.mode === 'rest') return {x: b.x - ZEUS.rest, y: up(ZEUS.low), fast: 6}; if (b.mode === 'tickled') return {x: b.x - ZEUS.rest - 70, y: up(140 + Math.sin(now * 9) * 6), fast: 9};
  if (b.mode === 'ballWarn') return {x: b.x - 120, y: up(60 + 50 * (1 - k)), fast: 6}; if (b.mode === 'ball') return {x: b.x - 190, y: up(40), fast: 16};
  if (b.mode === 'boltWarn') return {x: b.x - 150, y: up(230), fast: 6}; if (b.mode === 'clapWarn') return {x: b.x - 190, y: up(130), fast: 6}; if (b.mode === 'clap') return {x: b.x - 60, y: up(110), fast: 30};
  if (b.mode === 'inhale' || b.mode === 'hold') return {x: b.x - 130, y: up(150), fast: 4}; if (b.mode === 'laugh') return {x: b.x - 230, y: up(210 + sway), fast: 5}; if (b.mode === 'dazed') return {x: b.x - 180, y: up(50), fast: 5}; if (b.mode === 'wipe') return {x: b.x - 40, y: up(215), fast: 5};
  return {x: b.x - (b.phase === 1 ? 210 : 230), y: up((b.phase === 1 ? 96 : 120) + sway), fast: 3.5};
}
function stepHand(dt) { const g = handGoal(), h = boss.hand, k = 1 - Math.exp(-g.fast * dt); h.x += (g.x - h.x) * k; h.y += (g.y - h.y) * k; }
function pinched() { // thumb and finger close on the cloud where she stood
  const b = boss, T = TUNE.boss; b.slammed = 0.3; window.feel?.('slam'); sfx.slam(); if (!calm) shake = 6; burst(b.spot, GROUND_Y - 6, ['#fff', '#ffe0c4', '#d8ccf4'], 20, 160);
  each(() => { if (Math.abs(p.x - b.spot) > T.pinchR || p.y < GROUND_Y - 74) return; if (p.catching > 0) { p.catching = 0; window.feel?.('parry'); sfx.caught(); hit(0.09, 3); say(p.x, p.y - 50, 'Parry!', '#ffd766'); b.did = 99; } else if (p.dodge <= 0) hurtPlayer(b.spot); }); // whoever parries his fingers makes him lay the hand down
  for (const u of targets()) if (Math.abs(u.x - b.spot) < T.pinchR) hurtUnit(u);
}
stepBoss = function (dt) {
  if (!dt) return; const T = TUNE.boss, b = boss; b.flash = Math.max(0, b.flash - dt); b.shut = Math.max(0, b.shut - dt); b.slammed = Math.max(0, b.slammed - dt); b.t -= dt; stepHand(dt);
  if (b.mode === 'roam') return; // only the Eye wakes him
  if (b.mode === 'fallen') { b.crumble = Math.max(0, b.crumble - dt); if (!b.crumble) gate.open = true; climbOut(); return; }
  const wide = ['tickled', 'dazed', 'wipe'].includes(b.mode); b.open = toward(b.open, wide ? 1 : 0, dt * (wide ? 3.5 : 5));
  b.away = heroes().every(q => Math.abs(q.x - b.x) > 800) ? b.away + dt : 0; if (b.away > T.losesYou) { say(p.x, p.y - 60, 'Zeus fell asleep again'); return calmBoss(b.x); }
  if ((b.call -= dt) <= 0) { b.call = T.calls[b.phase - 1]; if (mobs.filter(m => Math.abs(m.x - b.x) < 900).length < T.guards[b.phase - 1]) { spawnMob(pick([['lamb'], ['lamb', 'ram'], ['lamb', 'finch']][b.phase - 1]), clamp(p.x - 320, LINES[LAST] + 60, WORLD.max - 20), {raid: true, awake: true}); const m = mobs.at(-1); burst(m.x, middle(m), ['#fff', '#ffe0c4'], 14, 110); } }
  if (b.mode === 'roar') { if (b.t <= 0) calmDown(0.2); }
  else if (b.mode === 'idle') { if ((b.flinch = Math.max(0, (b.flinch || 0) - dt)) > 0 && (b.stall = (b.stall || 0) + dt) < 0.5) b.t = Math.max(b.t, 0.2); if (b.t <= 0) { b.stall = 0; nextMove(); } }
  // part 1
  else if (b.mode === 'pinchWarn') { if (b.t > T.aimed) b.spot = inReach(p.x); if (b.t <= 0) { b.mode = 'pinch'; b.t = b.long = T.pinch; pinched(); } }
  else if (b.mode === 'pinch' || b.mode === 'flick' || b.mode === 'clap') { if (b.t <= 0) calmDown(); }
  else if (b.mode === 'flickWarn') { if (b.t <= 0) { b.mode = 'flick'; b.t = b.long = 0.45; b.slammed = 0.2; sfx.sweep(); waves.push({x: b.x - 230, from: b.x - 230, d: -1, own: true}); burst(b.x - 235, GROUND_Y - 14, ['#fff', '#ffe0c4', '#d8ccf4'], 16, 160); } }
  else if (b.mode === 'sparkWarn') { if (b.t > T.aimed) b.spot = inReach(p.x); if (b.t <= 0) { b.mode = 'spark'; b.t = b.long = 0.9; const d = p.x < b.spot ? -1 : 1; for (let i = 0; i < 3 + (b.phase > 2 ? 1 : 0); i++) strikeAt(b.spot + d * i * T.sparkStep, 0.02 + i * (T.sparkGap + 0.14), {quiet: i > 0}); } }
  else if (b.mode === 'spark') { if (b.t <= 0) calmDown(0.2); }
  else if (b.mode === 'lay') { if (b.t <= 0) { b.mode = 'rest'; b.t = b.long = T.lies1 + (b.hits ? 0 : 1.5); } }
  else if (b.mode === 'rest') { const s = swells.find(s => s.mode !== 'sink' && s.up > 0.5 && Math.abs(s.x - b.hand.x) < SWELL.half * 0.8); if (s) { b.mode = 'tickled'; b.t = b.long = T.bare[0]; sfx.giggle(); say(b.x - 60, GROUND_Y - 200, 'That tickles!', '#ffd766'); } else if (b.t <= 0) calmDown(); }
  else if (b.mode === 'tickled') { if (b.t <= 0) calmDown(0.3); }
  // part 2
  else if (b.mode === 'ballWarn') { if (b.t <= 0) { b.mode = 'ball'; b.t = b.long = 1; b.slammed = 0.2; b.ball = {x: b.x - 125, y: GROUND_Y - T.ballR, v: -T.ball[b.phase - 1], spin: 0, back: false}; sfx.sweep(); } }
  else if (b.mode === 'ball') { if (b.t <= 0 && !b.ball) calmDown(); }
  else if (b.mode === 'boltWarn') { if (b.t <= -0.7) calmDown(); }
  else if (b.mode === 'clapWarn') { if (b.t <= 0) { b.mode = 'clap'; b.t = b.long = 0.5; b.slammed = 0.3; window.feel?.('slam'); sfx.slam(); if (!calm) shake = 7; waves.push({x: b.x - 90, from: b.x - 90, d: -1, own: true}, {x: b.x - 10, from: b.x - 10, d: -1, own: true}); } }
  else if (b.mode === 'dazed') { if (b.t <= 0) calmDown(0.3); }
  // part 3
  else if (b.mode === 'inhale') { if (b.t <= 0) { b.mode = 'hold'; b.t = b.long = T.hold; } }
  else if (b.mode === 'hold') { if (b.t <= 0) { b.mode = 'laugh'; b.t = b.long = T.laugh; b.grown = 0; sfx.giggle(); if (!calm) shake = 8; } }
  else if (b.mode === 'laugh') { const n = Math.floor((b.long - b.t) / T.treeEvery); if (b.grown <= n && b.grown < 3) { if (!b.grown) b.from = p.x; const off = b.grown % 2 ? T.treeGap / 2 : 0; for (let i = -4; i < 5; i++) { const x = b.from + off + i * T.treeGap; if (x < b.x - 30 && x > LINES[LAST] + 60) strikeAt(x, T.treeWarn, {tree: true, quiet: i !== 0}); } b.grown++; } if (b.t <= 0) { b.mode = 'wipe'; b.t = b.long = T.bare[2]; b.run = 0.9; } }
  else if (b.mode === 'wipe') { if ((b.run -= dt) <= 0 && b.t > 0.6) { b.run = T.crackle; waves.push({x: b.x - 60, from: b.x - 60, d: -1, own: true, crackle: true, fast: 300, tall: T.crackleHigh}); } if (b.t <= 0) calmDown(0.3); }
  else calmDown();
};
// The lightning that runs along the cloud does not climb hills: on one she is above it.
{ const hazards0 = LEVEL.hazards; LEVEL.hazards = dt => { hazards0(dt); for (const w of waves) if (w.crackle && hillAt(w.x, SWELL.half * 0.6)) { w.gone = true; burst(w.x, floorAt(w.x) - 6, ['#bfe4ff', '#fff'], 10, 110); } waves = waves.filter(w => !w.gone); }; }

// The red places on the road (Arnaud, 2026-12-24: "red hint target zone where he attacks"): from a to b in px, k = how near the blow is, run = the way it moves.
function dangers() {
  const b = boss, T = TUNE.boss, list = []; if (!awake() || gate) return list; const k = clamp(1 - b.t / (b.long || 1), 0, 1);
  if (b.mode === 'pinchWarn') list.push({a: b.spot - T.pinchR, b: b.spot + T.pinchR, k});
  if (b.mode === 'sparkWarn') list.push({a: b.spot - 20, b: b.spot + 20, k});
  if (b.mode === 'flickWarn') list.push({a: b.x - 480, b: b.x - 230, k, run: -1, faint: true}); if (b.mode === 'clapWarn') list.push({a: b.x - 380, b: b.x - 90, k, run: -1, faint: true});
  if (b.mode === 'ballWarn') list.push({a: b.x - 440, b: b.x - 150, k, run: -1, faint: true});
  for (const q of bolts) if (q.t > 0 && q.warn > 0.3) list.push({a: q.x - wideOf(q), b: q.x + wideOf(q), k: clamp(1 - q.t / q.warn, 0, 1)});
  return list;
}
devBoss = function (phase) { calmBoss(); boss.lit = 1; boss.phase = phase; boss.mode = 'idle'; boss.t = boss.long = 2.5; const g = handGoal(); boss.hand = {x: g.x, y: g.y}; }; // the developer menu starts a part of the fight

/* ---------- simple phone controls: Sella shoots by herself ---------- */
Object.assign(LEVEL, {
  aims: 'At Zeus she raises the hills herself and shoots at his sun while it is bare', warns: ['pinchWarn', 'flickWarn', 'sparkWarn', 'ballWarn', 'boltWarn', 'clapWarn'], eyeUp: -20, close: 60,
  aim({angleTo}) {
    const b = boss, e = sunAt(), cloud = x => Math.atan2(GROUND_Y + 8 - (p.y - 20), x - p.x), free = x => mayRise(x) && !swells.some(s => s.mode !== 'sink' && Math.abs(s.x - x) < SWELL.half * 0.8);
    if (bare() && Math.hypot(e.x - p.x, e.y - p.y) < 330 && (b.phase < 3 || Math.abs(e.y - p.y + 20) < 125)) return angleTo({x: e.x, y: e.y}, 0);
    if (p.arrows < 2) return null; if (b.mode === 'rest' && Math.abs(b.hand.x - p.x) < 170 && free(b.hand.x)) return cloud(b.hand.x - Math.sign(b.hand.x - p.x) * 34);
    if (b.ball && !b.ball.back && b.ball.x - p.x > 95 && b.ball.x - p.x < 270 && free(p.x + 45)) return cloud(p.x + 45);
    if (b.mode === 'wipe' && b.open < 1 && free(p.x + 14)) return cloud(p.x + 14); return null;
  },
});
sleepUntilEye(); // only the Eye wakes him, and he never comes to the city
