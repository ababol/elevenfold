// The Ivory Hand, the boss of level 9 (picked by Arnaud, 2026-12-28, with the cranes of rules/magnets.js).
// ONE RULE for the whole fight: its fingers guard its heart, and a crane takes the fingers away. Every attack puts them within a crane's reach, so she lures it there, dodges, and shoots one of the crane's round eyes. The heart then lies low enough for a straight shot (Arnaud: "we should be able to enable it without diagonal arrow").
// Part 1, Fist: it walks on its fingers and slams down where she stands: once, then twice, then three times in a row. The last time it sticks in the road for a moment; the crane pulls it open.
// Part 2, Flying fingers: it comes out of the canal in quicksilver. The fingers leave the hand one after the other and stick in the road. Only when all five have come down can the crane pull them out (Arnaud, 2026-12-30: it needs time to attack before it can be hit).
// Part 3, Piano: huge in the sky, it plays the road with its fingers in short tunes (two, later three) and slides over her after each one, then strikes a chord with one key left out, where she is safe. The finger over that key stays up: she shoots it, straight up (Arnaud, 2026-12-28: "for piano maybe we should hit the finger that is not playing ?"). That knocks it into the magnet of the nearest crane, and the others follow.
// boss.t: seconds since the mode began. boss.x: the palm on the road, boss.hover: height of the heart over the road, both in px. view/ivory.js draws it from these numbers alone.
const GOLEM = {top: 245, half: 68, coreX: 0, stone: [], aim: 96};
const HAND = {home: BOSS_HOME, seedY: 44, seed: 30, // the heart while a crane holds the fingers: a straight arrow flies 20 px over the road
  bare: 0.62, // seconds from the shot at the crane to the bare heart
  walkY: 96, raiseY: 190, driftY: 130, floatY: 210, chordY: 150,
  fist: 46, tip: 17, key: 62, keyHalf: 25, // half widths of what they hit, and from key to key
  spare: [46, 132, 27], // the finger that doesn't play: from, to over the road, half its width
  drink: 3.2, rise: 3.4, fall: 4.65};
// What it plays: short tunes, each a list of beats, each beat the keys that strike together, from left to right. HER: the key Sella stands on at that moment.
// After every tune the hand slides over her again, so there is no safe place to wait (Arnaud, 2026-12-28: "if we are outside of it, i just have to wait for attack to end?"). The closing ones begin at both ends, so she dodges inside.
const HER = -1, TUNES = [[[2], [1, 3], [0, 4]], [[0, 4], [1, 3], [2]], [[0], [1], [2], [3], [4]], [[4], [3], [2], [1], [0]], [[0, 4], [HER], [HER]], [[HER], [0, 2, 4], [1, 3]]];
const NOTES = [294, 349, 392, 440, 523];
const inHand = x => clamp(x, FIGHT.from, FIGHT.to), ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const keyX = n => boss.at + (n - 2) * HAND.key;
// A finger, 0 to 3 from the little one to the index, 4 the thumb. mode: 'on' the hand, 'fly', 'stuck' in the road, 'caught' by the crane, 'home': on its way back. x, y: its tip; from: where the way began; to: where the tip lands; k: 0 to 1 on this way.
const newFingers = () => [0, 1, 2, 3, 4].map(n => ({n, mode: 'on', t: 0, k: 0, x: 0, y: 0, from: [0, 0], to: 0}));
const ORDER = [3, 1, 2, 0, 4]; // in which they fly
let keys = []; // the keys it is about to strike: {n, x, t: seconds left, all, struck: seconds since}

function calmBoss(x = HAND.home) {
  boss = {x, y: GROUND_Y, home: x, phase: 1, hits: 0, mode: 'roam', t: 0, turn: 0, dir: -1, side: -1, face: -1, call: TUNE.boss.calls[0], flash: 0, shut: 0, taken: 0, away: 0, lift: 0, hover: HAND.walkY, from: HAND.walkY, was: x, at: x, target: x, knocks: 0, thrown: 0, hole: -1, rung: -1, bloom: 0, tide: 0, storm: 0, big: 0, step: 0, vx: 0, lostAt: x, crumble: 0, onTop: 0, slammed: 0, struck: 9, jam: null, magnet: null, fingers: newFingers()};
  waves = []; rocks = []; flames = []; keys = []; gate = null;
}
function turnTo(mode) { const b = boss; b.mode = mode; b.t = 0; b.was = b.x; b.from = b.hover; }
function wakeBoss() {
  if (boss.mode !== 'roam' || nextRift()) return;
  say(boss.x, boss.y - 230, 'The hand is awake!', '#ffcb71'); turnTo('roar'); sfx.horn(); if (!calm) shake = 6;
}
function devBoss(phase) { calmBoss(); Object.assign(boss, {phase, x: 5420, tide: +(phase === 2), storm: +(phase === 3), big: +(phase === 3), hover: [HAND.walkY, HAND.driftY, HAND.floatY][phase - 1]}); turnTo('idle'); }
function footholds() { return []; }
const seedAt = () => ({x: boss.x, y: GROUND_Y - boss.hover});
const bareNow = () => !!boss.jam && boss.t >= HAND.bare && boss.shut <= 0;
function arrowMeetsBoss(a) {
  if (a.age < 0.02 || !bareNow()) return false;
  const s = seedAt(); if (Math.hypot(a.x - s.x, a.y - s.y) > HAND.seed) return false;
  if (!a.ghost && K.back) comeBack(a); else a.gone = true;
  hitCore(); return true;
}

/* ---------- the crane and the fingers ---------- */
const loose = f => f.mode === 'fly' || f.mode === 'stuck';
// Can this crane take its fingers now? (asked by rules/magnets.js before an arrow switches it on)
LEVEL.pull = g => {
  const b = boss; if (!g.boss || b.jam || b.phase === 3) return false; // part 3: the finger, not the eyes
  if (b.mode === 'stuck') return Math.abs(b.x - g.x) <= TUNE.boss.reach[b.phase - 1];
  return b.mode === 'bare' && b.fingers.some(f => loose(f) && Math.abs(f.x - g.x) <= TUNE.boss.reach[1]);
};
// Part 3: the finger over the free key, once the others stand in the road. An arrow in it wakes the nearest crane.
const spareAt = () => boss.phase === 3 && boss.mode === 'stuck' && !boss.jam ? {x: keyX(boss.hole), y: GROUND_Y - (HAND.spare[0] + HAND.spare[1]) / 2} : null;
LEVEL.spare = (a, dt) => {
  const s = spareAt(); if (!s) return false; const [low, high, half] = HAND.spare, n = 4;
  for (let i = 0; i <= n; i++) { const x = a.x + a.vx * dt * i / n, h = GROUND_Y - a.y - a.vy * dt * i / n; if (Math.abs(x - s.x) > half || h < low || h > high) continue;
    const g = magnets.filter(q => q.boss && !q.shut).sort((q, r) => Math.abs(q.x - boss.x) - Math.abs(r.x - boss.x))[0]; if (!g) return false;
    boss.rung = boss.hole; if (near(x)) { sfx.block(); burst(x, GROUND_Y - h, ['#82ffef', '#fff'], 16, 150); } hit(0.05, 3); energise(g, true); return true; }
  return false;
};
LEVEL.inWrist = g => { // the plate has them: it holds still from this moment on
  const b = boss; b.jam = b.magnet = g; b.taken = 0; b.shut = 0; b.at = g.x; keys = [];
  for (const f of b.fingers) { if (f.mode === 'on') { f.x = b.x + (f.n - 2) * 12; f.y = GROUND_Y - b.hover - 60; } f.from = [f.x, f.y]; f.mode = 'caught'; f.t = f.k = 0; }
  turnTo('held');
};
function letGo() { // the crane is switched off, the fingers come home
  const b = boss; b.jam = null; b.rung = -1; for (const f of b.fingers) if (f.mode !== 'on') { f.mode = 'home'; f.t = f.k = 0; f.from = [f.x, f.y]; }
}
// Two quick arrows both count (Arnaud, 2026-12-24, every boss: time to hit twice if you are really quick); the short pause only keeps one volley from counting twice.
function hitCore() {
  const b = boss, s = seedAt(); b.hits++; b.taken++; b.flash = 0.48; b.shut = 0.09; window.feel?.('core'); sfx.kill(); sfx.caught(); hit(0.12, 8);
  burst(s.x, s.y, ['#ffe19b', '#ff9820', '#fffbed'], 30, 210); shatter(s.x, s.y, 12);
  if (b.hits < LEVEL.hits[b.phase - 1]) { if (b.taken >= TUNE.boss.perJam) { letGo(); turnTo('free'); } return; }
  letGo(); b.hits = 0; b.lostAt = b.x; waves = []; if (b.phase === 3) return bossFalls();
  b.phase++; b.turn = 0; each(() => { p.hp = Math.min(K.maxHp, p.hp + 1); }); turnTo(b.phase === 2 ? 'drink' : 'rise'); sfx.horn(); if (!calm) shake = 9;
  say(b.x, b.y - 230, b.phase === 2 ? 'It is angry!' : 'It fills the sky!', '#ffcb71');
}
function bossFalls() { // it waves, lies down, and the gate opens beside it
  const b = boss; window.feel?.('fall'); for (const m of mobs) m.mode = 'flee';
  turnTo('fallen'); b.crumble = b.fell = HAND.fall;
  const x = clamp(b.x, FIGHT.from + 40, WORLD.max - 150); gate = {x, y: GROUND_Y, steps: [], foot: x - 60, lift: false, open: false};
  buildLand(); chestLoot({x: x - 130, y: 180, q: BEST}); dropCoins(x - 100, 190, 12); if (!calm) shake = 9;
}
function enterWorksGate() { if (state === 'play') climbOut(); }
LEVEL.frame = () => { // the picture goes to the gate while it opens
  if (!gate || gate.open) return;
  const k = ease(boss.crumble / 1.25), usual = p.x + p.face * 46; return usual + (gate.x + clamp((p.x - gate.x) * 0.34, -100, 100) - usual) * k;
};

/* ---------- its blows ---------- */
function handLands(x, half, high, big) { // it lands on the road at x
  const b = boss; b.struck = 0; b.landed = x; if (!calm) shake = Math.max(shake, big ? 8 : 3); burst(x, GROUND_Y - 4, b.phase === 2 ? ['#d8fff9', '#fff', '#5988ca'] : ['#ffda80', '#fff4c0', '#bd8550'], big ? 22 : 8, big ? 190 : 120);
  each(() => { if (Math.abs(p.x - x) < half && p.y > GROUND_Y - high && p.dodge <= 0) hurtPlayer(x); });
  for (const u of targets()) if (Math.abs(u.x - x) < half && u.y > GROUND_Y - high) hurtUnit(u);
}
function throwFinger() {
  const b = boss, f = b.fingers[ORDER[b.thrown++]]; f.mode = 'fly'; f.t = f.k = 0; f.from = [b.x + (f.n - 1.5) * 16, GROUND_Y - b.hover - 30]; [f.x, f.y] = f.from;
  const want = inHand(p.x + (b.thrown % 2 ? 0 : clamp(p.vx * 0.3, -60, 60))), taken = b.fingers.filter(q => q !== f && loose(q)).map(q => q.to);
  f.to = [0, 1, -1, 2, -2, 3, -3, 4, -4].map(n => inHand(want + n * 14)).find(x => taken.every(q => Math.abs(q - x) >= 40)) ?? want; if (near(b.x)) sfx.swish(); // every other one goes where she is running to
}
function stepFingers(dt) {
  const b = boss, T = TUNE.boss;
  for (const f of b.fingers) {
    if (f.mode === 'on') continue; f.t += dt;
    if (f.mode === 'fly') { f.k = Math.min(1, f.t / T.flight); const u = f.k * f.k * 0.6 + f.k * 0.4; f.x = f.from[0] + (f.to - f.from[0]) * u; f.y = f.from[1] + (GROUND_Y - f.from[1]) * u; if (f.k >= 1) { f.mode = 'stuck'; f.t = 0; strike(f.x, HAND.tip, 62); if (near(f.x)) sfx.slash(); } }
    else if (f.mode === 'caught') { f.k = ease((f.t - 0.12) / 0.45); const g = b.jam || b.magnet, x = g.x + (f.n - 2) * 17, y = craneY(g) + 22; f.x = f.from[0] + (x - f.from[0]) * f.k; f.y = f.from[1] + (y - f.from[1]) * f.k; }
    else if (f.mode === 'home') { f.k = ease(f.t / T.home); f.x = f.from[0] + (b.x + (f.n - 2) * 12 - f.from[0]) * f.k; f.y = f.from[1] + (GROUND_Y - b.hover - 40 - f.from[1]) * f.k; if (f.t >= T.home) f.mode = 'on'; }
  }
}
function press1(n, wait) { keys.push({n, x: keyX(n), t: wait, all: wait, struck: 0}); }
function stepKeys(dt) {
  const T = TUNE.boss;
  for (const k of keys) {
    if (k.struck) { k.struck += dt; continue; }
    if ((k.t -= dt) > 0) continue; k.t = 0; k.struck = 0.001; handLands(k.x, HAND.keyHalf, 120, k.last); if (near(k.x)) tone(NOTES[k.n], NOTES[k.n], 0.5, 'triangle', 0.09);
  }
  keys = keys.filter(k => k.struck < T.keyUp || k.last && boss.mode === 'stuck');
}

/* ---------- the fight ---------- */
function stepBoss(dt) {
  const T = TUNE.boss, b = boss, i = b.phase - 1; b.flash = Math.max(0, b.flash - dt); b.shut = Math.max(0, b.shut - dt); b.slammed = Math.max(0, b.slammed - dt); b.struck += dt; b.vx = 0;
  if (b.mode === 'roam') return; // it sleeps where it lies until the Eye wakes it
  b.t += dt; const was = b.x, live = b.mode !== 'fallen';
  b.bloom = toward(b.bloom, b.jam && b.t > 0.4 || !live ? 1 : 0, dt * (b.jam ? 4.5 : 3.5));
  b.tide = b.mode === 'drink' ? ease((b.t - 1) / 1.6) : toward(b.tide, live && i === 1 ? 1 : 0, dt); b.storm = toward(b.storm, live && i === 2 ? 1 : 0, dt * 0.45); b.big = b.mode === 'rise' ? ease((b.t - 0.7) / 2.1) : toward(b.big, live && i === 2 ? 1 : 0, dt * 0.7);
  stepFingers(dt); stepKeys(dt);
  if (!live) {
    if (!gate.open) { b.crumble = Math.max(0, b.crumble - dt); b.x = b.lostAt + (gate.x - b.lostAt) * ease((b.fell - b.crumble) / 1.1); if (!b.crumble) gate.open = true; }
    if (gate.open) each(enterWorksGate); return; // either player can enter
  }
  b.away = Math.abs(p.x - PALMS[1]) > 860 ? b.away + dt : 0; if (b.away > T.losesYou) { say(p.x, p.y - 60, 'The Ivory Hand lost sight of you'); return calmBoss(); }
  if (!b.jam && (b.call -= dt) <= 0) { b.call = T.calls[i]; if (mobs.filter(m => Math.abs(m.x - p.x) < 900).length < T.guards[i]) { spawnMob(pick(['cog', 'rat']), clamp(p.x + pick([-380, 380]), WORLD.min, WORLD.max - 20), {raid: true, awake: true}); const m = mobs.at(-1); burst(m.x, middle(m), ['#fff', '#ffb12f'], 14, 110); } }
  STEPS[b.mode]?.(b, T, i, dt);
  if (boss !== b) return; b.vx = dt ? (b.x - was) / dt : 0; b.step += Math.abs(b.x - was);
}
const glide = (y, time) => { boss.hover = boss.from + (y - boss.from) * ease(boss.t / time); };
const goTo = (x, v, dt) => { const b = boss; b.x = toward(b.x, inHand(x), v * dt); return Math.abs(b.x - inHand(x)) < 1; };
const STEPS = {
  roar(b) { glide(HAND.walkY, 0.6); if (b.t > 1.3) turnTo('idle'); },
  idle(b, T, i) { b.side = Math.sign(p.x - b.x) || b.side; if (b.t > T.gap[i]) turnTo(['walk', 'drift', 'float'][i]); },
  // Part 1: it walks up to her, rises, closes to a fist, and falls where she stood a moment ago.
  walk(b, T, i, dt) { b.side = Math.sign(p.x - b.x) || b.side; glide(HAND.walkY, 0.5); if (Math.abs(p.x - b.x) > T.close) goTo(p.x, T.walk, dt); else if (b.t > 0.7) b.t = 9; if (b.t > 2.6) { b.knocks = 1 + b.turn++ % 3; turnTo('raise'); } },
  raise(b, T, i, dt) { const all = b.quick ? T.raise2 : T.raise; glide(HAND.raiseY, all * 0.7); if (b.t < all - T.lock) b.target = inHand(p.x); b.x = toward(b.x, b.target, T.chase * dt); if (b.t >= all) turnTo('slam'); },
  slam(b, T) { const k = b.t / T.slam; b.x = b.was + (b.target - b.was) * Math.min(1, k); b.hover = b.from + (HAND.seedY - b.from) * Math.min(1, k * k); if (k < 1) return; b.hover = HAND.seedY; b.slammed = 0.3; handLands(b.x, HAND.fist, 90, true); sfx.wall(); window.feel?.('slam'); if (--b.knocks > 0) { b.quick = true; turnTo('raise'); } else { b.quick = false; turnTo('stuck'); } },
  stuck(b, T, i) { if (b.t >= T.stuck[i]) turnTo('free'); }, // also part 3: the crane's moment
  held(b, T, i) { glide(HAND.seedY, 0.55); b.x = b.was + (b.at - b.was) * ease(b.t / 0.55); if (b.t >= T.jam[i]) { letGo(); turnTo('free'); } },
  free(b, T, i) { glide([HAND.walkY, HAND.driftY, HAND.floatY][i], T.home); if (b.t >= T.home + 0.15) turnTo('idle'); },
  // Part 2: over the road, out of reach. It draws back, and the fingers fly.
  drink(b) { glide(b.t < 1.5 ? -20 : HAND.driftY, b.t < 1.5 ? 1.2 : 3); if (b.t >= HAND.drink) turnTo('idle'); },
  drift(b, T, i, dt) { b.side = Math.sign(p.x - b.x) || b.side; glide(HAND.driftY, 0.6); const x = p.x + (p.x > PALMS[1] ? -1 : 1) * T.apart; if (goTo(x, T.float, dt) && b.t > 0.7 || b.t > 2.4) { b.thrown = 0; turnTo('aim'); } },
  aim(b, T) { b.side = Math.sign(p.x - b.x) || b.side; if (b.t >= T.aim) turnTo('throw'); },
  throw(b, T) { if (b.t >= b.thrown * T.every && b.thrown < 5) throwFinger(); if (b.thrown === 5 && b.fingers.every(f => f.mode !== 'fly')) turnTo('bare'); },
  bare(b, T, i) { if (b.t >= T.stuck[i]) { letGo(); turnTo('free'); } },
  // Part 3: the hand as wide as the road she stands on. A run of keys, then the chord.
  rise(b) { glide(HAND.floatY, 2.8); if (b.t >= HAND.rise) turnTo('idle'); },
  float(b, T, i, dt) {
    glide(HAND.floatY, 0.6); if (!(goTo(p.x, T.float, dt) && b.t > 0.6 || b.t > 2)) return;
    b.at = b.x; b.run = []; for (let n = b.turn++ ? 3 : 2; n--;) b.run.push(b.last = pick(TUNES.filter(q => q !== b.last && !b.run.includes(q))));
    b.line = b.note = b.beat = b.rest = 0; turnTo('play');
  },
  play(b, T, i, dt) {
    const tune = b.run[b.line]; if (!tune) return turnTo('idle'); b.beat += dt;
    if (b.note < tune.length) { if (b.beat >= b.note * T.beat) for (const n of tune[b.note++]) press1(n === HER ? clamp(Math.round((p.x - b.at) / HAND.key) + 2, 0, 4) : n, T.keyWarn); return; }
    if (keys.some(k => !k.struck) || (b.rest += dt) < T.lift) return; // the last keys come up, then it slides over her
    const there = goTo(p.x, T.leap, dt); b.at = b.x; if (!(there && b.rest > T.lift + 0.2 || b.rest > T.lift + 0.7)) return;
    if (++b.line < b.run.length) { b.note = b.beat = b.rest = 0; return; }
    const on = Math.round((p.x - b.at) / HAND.key) + 2, free = [0, 1, 2, 3, 4].filter(n => n !== on && Math.abs(n - on) <= 2); // the free key is never the one she stands on, and never far
    b.hole = pick(free.length ? free : [on < 0 ? 0 : 4]); keys = []; for (let n = 0; n < 5; n++) if (n !== b.hole) { press1(n, T.chord); keys.at(-1).last = true; } turnTo('chord');
  },
  chord(b, T) { if (b.t < T.chord - 0.2) return; b.hover = toward(b.hover, HAND.chordY, 900 / 60); if (keys.every(k => k.struck)) { sfx.wall(); window.feel?.('slam'); b.slammed = 0.3; turnTo('stuck'); } }
};

/* ---------- red on the road: where the next blow lands (Arnaud, 2026-12-24) ---------- */
// It only reads the state of the fight. Each place: {a, b: from and to on the road, k: 0 announced .. 1 it hits now}
function dangers() {
  const b = boss, T = TUNE.boss, out = [], add = (x, half, k) => out.push({a: Math.max(LEFT, x - half), b: Math.min(WORLD.max, x + half), k: clamp(k, 0, 1)});
  if (b.mode === 'raise' && b.t > 0.25) add(b.target, HAND.fist, b.t / (b.quick ? T.raise2 : T.raise)); if (b.mode === 'slam') add(b.target, HAND.fist, 1);
  for (const f of b.fingers) if (f.mode === 'fly') add(f.to, HAND.tip, f.k);
  for (const k of keys) if (!k.struck) add(k.x, HAND.keyHalf, 1 - k.t / k.all);
  for (const w of waves) out.push({a: w.x - 12, b: w.x + 12, k: 0.8, run: w.d});
  return out;
}

// On a phone Sella shoots by herself (controls/controls.js): straight at the eye of a crane that can take the fingers, then straight at the heart.
Object.assign(LEVEL, {
  aims: 'Stand beside a crane: she shoots its round eye when the hand is under it, then the amber heart. In the last part, stand below the finger that stays up', warns: ['raise', 'raise2', 'aim', 'keyWarn', 'chord'],
  aim({fly}) {
    if (boss.jam) { if (boss.shut > 0 || boss.t < HAND.bare - 0.15) return null; const s = seedAt(); return tryAim(fly, s.x, s.y, 24); }
    const spare = spareAt(); if (spare) return tryAim(fly, spare.x, spare.y, 26);
    let best = null; for (const g of magnets) if (readyCrane(g) && LEVEL.pull(g)) for (const [x, y] of eyesOf(g)) { const a = tryAim(fly, x, y, 14); if (a !== null && (best === null || Math.abs(x - p.x) < best.far)) best = {a, far: Math.abs(x - p.x)}; }
    return best && best.a;
  }
});
function tryAim(fly, x, y, r) {
  const d = Math.sign(x - p.x) || 1, a0 = Math.atan2(y - p.y + 20, x - p.x);
  for (const a of [d > 0 ? 0 : Math.PI, ...[...Array(14)].map((_, i) => a0 - d * i * 0.04)]) if (fly(a, (u, v) => Math.hypot(u - x, v - y) < r ? 'hit' : v > GROUND_Y ? 'ground' : null) === 'hit') return a;
  return null;
}
sleepUntilEye(); // asleep in its land until the Eye has shone on it, and it never comes to the city
