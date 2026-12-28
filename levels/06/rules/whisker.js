// The Long Whisker, boss of level 6, in its first shape: a golden catfish as long as three boats. It pushes its head up through the rafts. The second and third shape are in shapes.js, its numbers in TUNE.boss (level.js).
// Its skull stops every arrow, and the arrows in it carry you. Only the pearl on its tongue can be hurt, from the front, while its mouth is open:
// when it draws in water (every other move), and whenever a bird passes its nose, because it can't resist snapping at one. So: shoot into the water before its mouth.
const SHAPES = {1: {top: 88, half: 44}, 2: {top: 92, half: 92}, 3: {top: 88, half: 44}}, GOLEM = {coreX: 0, get top() { return SHAPES[boss?.shape || 1].top; }, get half() { return SHAPES[boss?.shape || 1].half; }}; // it is bigger in its second shape (rules/shapes.js)
const CAT = {mouth: 18, low: 14, high: 74, bite: 150, lash: 200};
const LURED = ['idle', 'lashWarn', 'spitWarn', 'suckWarn', 'float', 'rakeWarn', 'lampWarn', 'paintWarn', 'boltWarn']; // when a bird before its nose makes it snap
const MOVES = [['hit', 'suck', 'dive', 'suck'], ['hit', 'hit', 'suck', 'dive', 'suck']]; // never long between two chances to hurt it
calmBoss = function (x = HOLES[1]) {
  boss = {shape: 1, high: 0, struck: 0, lashes: 0, x, y: GROUND_Y, phase: 1, hits: 0, mode: 'roam', dir: -1, face: -1, step: 0, t: 2, turn: 0, call: TUNE.boss.calls[0], shut: 1, onTop: 0, flash: 0, fist: 0, slammed: 0, crumble: 0, away: 0, arm: true, lostAt: 0, open: 0, deep: 0.22, from: x, to: x, taken: 0, full: 0};
  waves = []; rocks = []; flames = []; gate = null; strokes = []; if (state !== 'ending') turned.moon = turned.print = 0;
};
const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, bossUp = () => boss.deep < 0.35 && boss.mode !== 'fallen' && boss.mode !== 'roam', mouthOpen = () => ['suck', 'gulp', 'lying', 'inhale'].includes(boss.mode);
// The crown hinges 2.35 m above the root. Share the transforms with the
// picture so the point between the brows follows even a rolling head.
// On a broken beam, finish the travelling impulse instead of playing
// the earlier knocks backwards as lit drains. No drawing history needed.
const whiskerBeat = (lit, threshold) => {
  const cut = boss.lostBeam || 0;
  if (!cut) return (lit-threshold)*EYE.wake;
  return cut < threshold ? -1 : (cut-threshold)*EYE.wake + (cut-lit)*4;
};
const nap = {}, finBeat = (t, start, peak, end) => ease((t-start)/(peak-start)) * ease((end-t)/(end-peak));
LEVEL.whiskerPose = function (time, lit) {
  const a = nap, breath = a.breath = .5 + .5 * Math.sin(time * Math.PI / 2);
  const k = EYE.knocks;
  const settle = a.settle = boss.lostBeam ? ease(lit / boss.lostBeam) : 1;
  const one = a.one = whiskerBeat(lit,k[0]), two = a.two = whiskerBeat(lit,k[1]), three = a.three = whiskerBeat(lit,k[2]);
  const roll = finBeat(two,.06,.24,.89), smack = finBeat(two,.07,.2,.29);
  const stir = finBeat(three,.04,.24,.87), alert = a.alert = settle * ease(three/.31);
  const jolt = a.jolt = .45 * finBeat(one,0,.065,.37) + .75 * finBeat(two,0,.075,.42) + finBeat(three,0,.08,.42);
  a.yaw = -.84 + .18 * roll - .06 * alert;
  a.pitch = .17 - .045 * breath + .09 * jolt - .13 * roll - .19 * stir - .07 * alert;
  a.roll = -.055 + .028 * breath - .31 * roll + .12 * stir + .045 * settle * ease(two/.37);
  a.height = .72 + .075 * breath - .08 * jolt + .07 * stir + .05 * alert;
  a.width = 1.08 + .04 * breath + .07 * jolt;
  a.y = -.22 - .045 * breath + .21 * stir + .1 * alert;
  a.shift = -.98 + .47 * jolt + .33 * roll - .18 * stir;
  a.open = (.025 + .14 * breath + .43 * smack + .09 * stir) * (1-finBeat(two,.21,.3,.62));
  return a;
};
LEVEL.wakeWide = 113;
LEVEL.wakeAt = function () {
  // stepOrb samples the target just before it copies this tick's fire time to lit.
  const lit = orb.mode === 'fire' ? Math.min(1, orb.t / EYE.wake) : boss.lit || 0;
  const a = LEVEL.whiskerPose(now, lit), c = -.41 * a.open;
  const h = (2.35 + 1.36 * Math.cos(c) - 2.195 * Math.sin(c)) * a.height;
  const d = -.43 + 1.36 * Math.sin(c) + 2.195 * Math.cos(c);
  const x = -h * Math.sin(a.roll), y = h * Math.cos(a.roll);
  const z = y * Math.sin(a.pitch) + d * Math.cos(a.pitch);
  return {x: boss.x + 20 * (a.shift + x * Math.cos(a.yaw) + z * Math.sin(a.yaw)),
    y: GROUND_Y - 20 * (a.y + y * Math.cos(a.pitch) - d * Math.sin(a.pitch)),
    z: -.4 + z * Math.cos(a.yaw) - x * Math.sin(a.yaw)};
};
wakeBoss = function () {
  if (boss.mode !== 'roam' || nextRift()) return; const b = boss; b.from = b.to = b.x; b.face = -1;
  b.mode = 'roar'; b.t = b.length = 2.3; b.woke = 0; b.lostBeam = 0;
  b.call -= 1.4; // preserve the time left to the first guards after the original roar
  if (!calm) shake = 7;
};
footholds = function () {
  if (changingFish()) return [];
  if (boss.shape === 2) return moonHolds();
  if (boss.mode === 'roam' && Math.abs(p.x - boss.x) < 200)
    return [{x: boss.x - 36, y: boss.y - GOLEM.top, w: 72, boss: true}];
  if (!bossUp() || Math.abs(p.x - boss.x) > 200) return [];
  return [{x: boss.x - 36, y: boss.y - GOLEM.top, w: 72, boss: true}, ...arrows.filter(a => a.mode === 'planted').map(a => ({x: a.x - Math.cos(a.a) * 9 - 15, y: a.y - 2, w: 30, boss: true, arrow: a}))];
};
let lastClang = -9; const clang = a => { if (!a.ghost || now - lastClang > 0.45 || now < lastClang) { lastClang = now; sfx.block(); } }; // the troops' volleys would ring without a pause
arrowMeetsBoss = function (a) {
  if (changingFish()) return false;
  if (boss.shape === 2) return arrowMeetsMoon(a);
  if (!bossUp() || a.age < 0.03) return false; const b = boss, x = a.x - b.x, ahead = x * b.face, up = b.y - a.y; if (Math.abs(x) > GOLEM.half - Math.max(0, up - 66) * 0.8 || up < 0 || up > GOLEM.top) return false;
  const loose = () => { if (a.ghost) a.gone = true; a.mode = 'loose'; a.vx = (x < 0 ? -1 : 1) * 70; a.vy = -90; };
  if (mouthOpen() && ahead > 0 && up > CAT.low - 6 && up < CAT.high && a.vx * b.face < 0) { loose(); if (b.shut <= 0) hitCore(); else clang(a); return true; }
  clang(a); if (['dive', 'rise', 'under'].includes(b.mode)) { loose(); return true; }
  a.mode = 'planted'; a.fist = false; a.age = 0; a.hold = TUNE.boss.arrowHold[b.phase - 1]; if (a.ghost) a.hold = Math.min(a.hold, 5); burst(a.x, a.y, ['#ffd98a', '#c98a2c'], 5, 50); return true;
};
const shed = () => { for (const a of arrows) if (a.mode === 'planted') { a.mode = 'loose'; a.vx = (a.x < boss.x ? -1 : 1) * 60; a.vy = -60; } };
const offItsHead = () => each(() => { if (p.on?.boss || p.y < boss.y - 40 && Math.abs(p.x - boss.x) < 60) throwOff(); });
hitCore = function () {
  const T = TUNE.boss, b = boss; b.hits++; b.taken++; b.flash = 0.35; b.shut = 0.12; b.t = T.second[b.phase - 1]; /* its mouth stays open just long enough for a second arrow if you are really quick (Arnaud, 2026-12-24) */ window.feel?.('core'); sfx.kill(); sfx.caught(); hit(0.12, 8); burst(mouthAt().x, mouthAt().y, ['#fff6c8', '#ffd766', '#ff9a4d'], 34, 210); burst(b.x, b.y - 80, ['#ffd98a', '#c98a2c', '#8fd0ff'], 16, 170);
  if (b.hits < LEVEL.hits[b.phase - 1]) { if (b.taken >= (b.mode === 'gulp' ? T.perGulp : T.perOpen)) { b.mode = 'hurt'; b.t = b.length = 0.7; b.turn++; } return; } b.hits = 0; waves = []; rocks = [];
  if (b.phase === 3) return bossFalls();
  b.phase++; b.lostAt = b.x + 60; each(() => { p.hp = Math.min(K.maxHp, p.hp + 1); }); b.turn = 0; b.gulps = b.phase === 2 ? 6 : 5; shed(); offItsHead(); changeShape();
};
bossFalls = function () {
  window.feel?.('fall'); for (const m of mobs) m.mode = 'flee'; boss.struckPose = boss.mode; boss.struckOpen = boss.open; boss.deep = 0; boss.mode = 'fallen'; boss.crumble = boss.length = 4.5; shed();
  // The shrine bridges the boat where it was struck. Its deck is the road.
  const x = clamp(boss.x, ARENA, WORLD.max - 130);
  gate = {x, y: GROUND_Y, steps: [], foot: x - 60, open: false}; buildLand(); chestLoot({x: x - 190, y: 120, q: BEST}); dropCoins(x - 170, 130, 12);
};
function slam(both) { const b = boss; b.slammed = 0.3; window.feel?.('slam'); if (!calm) shake = 7; for (const d of both ? [-1, 1] : [b.face]) waves.push({x: b.x + d * 50, from: b.x, d, own: true, water: true}); burst(b.x + b.face * 50, 300, ['#fff', '#bfe4ff', '#6db6ff'], 18, 180); }
function lash() { // the whisker sweeps the boards before it: jump over it, or parry it
  const b = boss, reach = b.arm ? CAT.lash : 150, d = (p.x - b.x) * b.face; if (b.struck === b.lashes || d < 0 || d > reach || p.y < GROUND_Y - 22) return;
  b.struck = b.lashes; if (p.catching > 0) { window.feel?.('parry'); p.catching = 0; b.mode = 'hurt'; b.t = b.length = 1.2; sfx.caught(); hit(0.09, 3); say(p.x, p.y - 50, 'Parry!', '#ffd766'); return; } hurtPlayer(b.x);
}
function spit() { const n = 2 + boss.phase; for (let i = 0; i < n; i++) { const goal = clamp(p.x + (i - (n - 1) / 2) * 66, LEFT, WORLD.max - 10), t = 1.05 + i * 0.1, x = boss.x + boss.face * 40, y = boss.y - 60; rocks.push({water: true, own: true, x, y, goal, vx: (goal - x) / t, vy: (300 - y - 0.5 * TUNE.boss.rockGravity * t * t) / t}); } if (!calm) shake = 3; sfx.swish(); }
function dive(to) { const b = boss; offItsHead(); shed(); b.mode = 'dive'; b.t = b.length = TUNE.boss.diveTime; b.from = b.x; b.to = to; splash(b.x, 2); }
// Something with feathers or fins before its mouth: it forgets what it was doing and snaps.
function lure(dt) { const was = boss.mode; tempted(dt); return boss.mode === 'gulp' && was !== 'gulp'; }
function tempted(dt) {
  const b = boss, T = TUNE.boss; b.gulps = Math.max(0, (b.gulps || 0) - dt); if (b.gulps > 0 || !LURED.includes(b.mode)) return;
  const bird = flock.find(o => (o.mode === 'under' || o.mode === 'fly' || o.mode === 'dive' && o.t < 0.12) && (o.x - b.x) * b.face > 0 && (o.x - b.x) * b.face < CAT.bite && o.y > GROUND_Y - 80); if (!bird) return;
  b.mode = 'gulp'; b.t = b.length = T.gulp; b.shut = 0.12; b.taken = 0; b.snap = 0.25; b.gulps = T.gulp + T.gulpWait[b.phase - 1]; sfx.swish(); burst(b.x + b.face * 60, b.y - 30, ['#fff', '#bfe4ff', '#22304a'], 14, 150);
}
// Its head is solid: jump over it, climb it or roll through.
function solidHead() { const b = boss; if (b.deep < 0.5 && p.ground && !p.on?.boss && p.y > b.y - 60 && Math.abs(p.x - b.x) < GOLEM.half - 2 && p.dodge <= 0) p.x = b.x + (Math.sign(p.x - b.x) || -b.face) * (GOLEM.half - 2); }
stepBoss = function (dt) {
  if (!dt && (changingFish() || boss.mode === 'fallen')) return;
  const T = TUNE.boss, b = boss, set = (mode, t) => { b.mode = mode; b.t = b.length = t; }, idle = (more = 0) => set('idle', T.gap[b.phase - 1] + more); b.flash = Math.max(0, b.flash - dt); b.shut = mouthOpen() ? Math.max(0, b.shut - dt) : 1; b.slammed = Math.max(0, b.slammed - dt); b.snap = Math.max(0, (b.snap || 0) - dt); b.t -= dt; b.age = (b.age || 0) + dt;
  b.open = toward(b.open, mouthOpen() ? 1 : b.mode === 'suckWarn' || b.mode === 'spit' ? 0.8 : b.mode === 'roar' ? 0.7 : 0, dt * (b.mode === 'suckWarn' ? 1.1 : b.mode === 'spit' ? 12 : 6)); // a slow drop warns that it is about to draw in water
  if (b.mode === 'roam') {
    b.lostBeam = orb.on !== 'boss' && b.lit > 0 ? b.lostBeam || b.lit : 0;
    b.deep = 0.22; b.face = -1; solidHead(); return;
  }
  if (b.mode === 'fallen') {
    b.crumble = Math.max(0, b.crumble - dt); if (!b.crumble) gate.open = true;
    climbOut(); return;
  }
  // The fourth knock starts in stepOrb (before this step). Use that
  // clock throughout, including on the very first tick and after a load.
  if (b.mode === 'roar' && b.phase === 1 && b.woke >= 0) {
    b.t = b.length - b.woke;
    b.open = .87 * finBeat(b.woke,.26,.73,1.88);
    if (b.t <= 0) { b.deep = 0; b.gulps = .6; idle(-.3); }
    solidHead();
    return;
  }
  b.away = Math.abs(p.x - b.x) > 760 ? b.away + dt : 0; if (b.away > T.losesYou) { shed(); say(p.x, p.y - 60, 'The Long Whisker lost sight of you'); return calmBoss(); }
  if ((b.call -= dt) <= 0) { b.call = T.calls[b.phase - 1]; for (let i = 0; i < 2 && mobs.filter(m => Math.abs(m.x - b.x) < 900).length < T.guards[b.phase - 1]; i++) { spawnMob(pick([['fantail'], ['fantail', 'lantern'], ['fantail', 'lantern', 'imp']][b.phase - 1]), clamp(b.x + (i ? -330 : 190), LINES[LAST] + 70, WORLD.max - 20), {raid: true, awake: true}); const m = mobs.at(-1); splash(m.x, 1); } }
  if (b.shape === 2 && b.mode !== 'pour' || b.mode === 'swallow') return stepLantern(dt);
  const gap = p.x - b.x, look = () => { if (Math.abs(gap) > 26) b.face = Math.sign(gap); }, others = far => HOLES.filter(x => Math.abs(x - b.x) > 40).sort((x, y) => Math.abs(x - p.x) - Math.abs(y - p.x)); b.flinch = Math.max(0, (b.flinch || 0) - dt);
  tempted(dt);
  if (b.mode === 'pour') return stepInk(dt, set, idle, look);
  if (b.phase === 3 && stepInk(dt, set, idle, look)) {}
  else if (b.mode === 'roar') { if (b.t <= 0) idle(-0.3); }
  else if (b.mode === 'idle') {
    look(); if (b.flinch > 0 && (b.stall = (b.stall || 0) + dt) < 0.5) b.t = Math.max(b.t, 0.2); // the soldiers' arrows make it flinch, but may not keep it from its next move
    if (b.t <= 0) { b.stall = 0; const list = b.phase === 3 ? INK : MOVES[0], move = list[b.turn % list.length], lost = Math.abs(gap) > 330 || Math.abs(gap) < 40; if (move === 'dive' || !lost) b.turn++;
      if (move === 'dive' || lost) { const list = others(); dive(b.phase === 3 && Math.random() < 0.4 ? list.at(-1) : list[0]); }
      else if (move === 'suck') set('suckWarn', T.suckWarn);
      else if (move !== 'hit') set(move + 'Warn', T[move + 'Warn']);
      else if (Math.abs(gap) < (b.arm ? CAT.lash : 150) + 10 && Math.random() < 0.6) set('lashWarn', T.lashWarn);
      else set('spitWarn', T.spitWarn); } }
  else if (b.mode === 'lashWarn') { if (b.t > 0.3) look(); if (b.t <= 0) { set('lash', T.lash); b.lashes++; sfx.slash(); if (!calm) shake = 4; } }
  else if (b.mode === 'lash') { if (b.t < T.lash - 0.08 && b.t > 0.08) lash(); if (b.mode === 'lash' && b.t <= 0) { for (const u of targets()) if ((u.x - b.x) * b.face > 0 && (u.x - b.x) * b.face < CAT.lash) hurtUnit(u); idle(); } }
  else if (b.mode === 'spitWarn') { look(); if (b.t <= 0) { set('spit', 0.3); spit(); } }
  else if (b.mode === 'spit') { if (b.t <= 0) idle(0.4); }
  else if (b.mode === 'suckWarn') { look(); if (b.t <= 0) { set('suck', T.suck[b.phase - 1] + (b.phase === 1 && !b.hits ? 0.9 : 0)); b.shut = 0; b.taken = 0; sfx.swish(); } } // longer until the first hit, so there is time to understand it
  else if (b.mode === 'suck') { if (b.t <= 0) set('washWarn', T.washWarn); }
  else if (b.mode === 'washWarn') { if (b.t <= 0) { slam(b.phase === 3); idle(-0.2); } } // what it drew in comes out again as a wave: it rears up with full cheeks first
  else if (b.mode === 'gulp' || b.mode === 'hurt') { if (b.t <= 0) idle(-0.2); }
  else if (b.mode === 'dive') { b.deep = ease((1 - b.t / b.length - 0.44) / 0.51); if (b.t <= 0) { set('under', T.under[b.phase - 1]); b.from = b.x; b.deep = 1; } }
  else if (b.mode === 'under') { const k = clamp((1 - b.t / b.length) / 0.6, 0, 1); b.x = b.from + (b.to - b.from) * k * k * (3 - 2 * k); b.step += Math.abs(b.to - b.from) * dt; b.rising = b.t < 0.5; b.deep = b.rising ? 1 - 0.38 * ease(1 - b.t / 0.5) : 1; // its fin and whiskers lift the boards before it bursts out
    if (Math.random() < dt * 9) splashes.push({x: b.x + (Math.random() - 0.5) * 60, t: 0, big: k < 1 ? 0.6 : 0.4}); if (b.t <= 0) { b.x = b.to; b.rising = false; look(); set('rise', T.rise); splash(b.x, 3); each(() => { if (Math.abs(p.x - b.x) < 50 && p.y > GROUND_Y - 62) { hurtPlayer(b.x); p.vy = -330; } }); if (!b.roars) slam(true); } }
  else if (b.mode === 'rise') { b.deep = 0.62 * (1 - ease((1 - b.t / b.length) / 0.68)); if (b.t <= 0) { b.deep = 0; if (b.roars) { b.roars = false; set('roar', 1.2); } else idle(-0.35); } }
  if (state !== 'play') return;
  solidHead();
  b.onTop = p.on?.boss && p.y < b.y - GOLEM.top + 4 ? b.onTop + dt : 0; if (b.onTop > T.topTime) { throwOff(); b.onTop = 0; if (!calm) shake = 5; }
};
