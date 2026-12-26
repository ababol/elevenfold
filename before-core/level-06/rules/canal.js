// Elevenfold, level 6, Cormorant Night: everything that differs from level 1's rules. Loaded after folk.js and birds.js; changes the numbers of data.js in place and replaces the boss.
// THE RULE OF THE FLOOR: whatever falls into the canal is fished out. An arrow that comes down beside the road splashes, a cormorant dives for it and flies it back to you low over the road, and knocks down every enemy on its way.
const refill = (list, ...items) => list.splice(0, list.length, ...items);
[4.45, 5.05, 5.64, 6.32].forEach((m, i) => STAGES[i].deck = Math.round(m * 20) - 7); [0, 72, 86, 99].forEach((top, i) => STAGES[i].top = top); // where the archers of Astra's towers and walls stand, px
Object.assign(LEVEL, {number: 6, name: 'Cormorant Night', boss: 'The Long Whisker', done: 'The sixth floor of the castle comes next.'});

/* ---------- the land ---------- */
refill(WOODS, [1330, 1790], [3370, 3790]); refill(PLAINS, [-99999, -99990]); // bamboo, cut for wood
const GROVES = [[3850, 4195], [4340, 4720]]; // the bamboo grove around the second portal: only to look at, not to cut
refill(VISTAS, [1772, 2018], [2930, 3330], [4200, 4335], [4830, 5730]); // open water behind the road, with the red bridges: nothing of the town stands there
const HOLES = [5000, 5250, 5500]; // where the road is a raft and the boss comes up
// Balconies, a moored roof and a mast top to stand on: [x, y, width, model of a ledge]
refill(RUINS, ...[[2572, 236, 120, 0], [2696, 172, 120, 1], [2960, 236, 120, 0], [3115, 172, 120, 1], [3270, 110, 70, 2], [3850, 236, 120, 0], [3974, 172, 120, 1]].map(([x, y, w, art]) => ({x, y, w, h: 12, art}))); // two steps before each portal, three along the great bridge
refill(CHESTS, {x: 1590, y: 312, q: 0, coins: 4}, {x: 2756, y: 172, q: 0, coins: 5, guard: 'td'}, {x: 3305, y: 110, q: 2, coins: 9, guard: 'tstb'}, {x: 4034, y: 172, q: 1, coins: 6, guard: 'td'}, {x: 4845, y: 312, q: 3, coins: 12, guard: 'bpt'});
// Posts where the birds sit, all along the road, but not in the middle of a wall, a tower, a rift or a place where the boss comes up
LEVEL.perches = (() => { const list = [], no = [...LINES, ...TOWERS, ...RIFTS, ...HOLES, TRAVEL.home, ...Object.values(TRAVEL.at)]; for (let x = -420; x < WORLD.max - 60; x += 190) { let at = x; for (let i = 0; i < 4; i++) { const o = no.find(n => Math.abs(n - at) < 58); if (o === undefined) break; at = o + 62; } if (!list.some(q => Math.abs(q - at) < 90)) list.push(at); } return list; })();
/* ---------- monsters: five kinds. The names of level 1 in shared code stand for these (role) ---------- */
LEVEL.role = {dewcap: 'fantail', tuskling: 'imp', stinger: 'lantern', thornboar: 'mink', pebbler: 'toad', stiltwick: 'lantern'};
for (const k in MOBS) delete MOBS[k];
Object.assign(MOBS, {
  fantail: {trick: {dodge: 0.18}, does: 'leap', hp: 1, speed: 94, hw: 12, h: 24, reach: 80, warn: 0.4, rest: 0.44, wall: 1, coins: 0.06, jumps: true}, // a fish that swims through the air just above the boards
  imp: {trick: {dodge: 0.1}, does: 'swing', hp: 1, speed: 92, hw: 13, h: 32, reach: 46, warn: 0.4, rest: 0.45, wall: 2, coins: 0.2, jumps: true, spiky: true}, // holds its oar over its head: nothing hurts it from above
  mink: {does: 'charge', hp: 3, speed: 66, hw: 24, h: 34, reach: 200, warn: 0.56, rest: 0.6, wall: 4, coins: 0.6, spiky: true}, // pushes an eel trap in front of it. The bird comes from behind
  lantern: {does: 'sting', hp: 1, speed: 100, hw: 13, h: 34, reach: 165, warn: 0.5, rest: 1.05, wall: 1, coins: 0.2, flies: true, high: 124}, // above every straight shot
  toad: {does: 'slam', hp: 5, speed: 40, hw: 24, h: 44, reach: 56, warn: 0.56, rest: 0.75, wall: 7, coins: 0.65, spiky: true, wants: 'wall'},
});
Object.assign(DROP, {fantail: 0.015, imp: 0.025, lantern: 0.03, mink: 0.08, toad: 0.1});
COMERS.splice(0, 9, 'dt', 'dtt', 'dttds', 'dtbtds', 'tsdbtd', 'tsbdpts'); // who comes, by the number of walls the town has
Object.assign(NIGHT, {first: 8, more: 5, most: 42}); TUNE.cropTime = 7.5; EYE.rest = 7; // quicker fields and a quicker Eye than level 1: test games of 12 to 17 minutes
const steep = (vx, vy) => vy > Math.abs(vx) * 0.45, caughtOut = m => ['warn', 'act', 'stun'].includes(m.mode) || m.open > 0;
LEVEL.shielded = (m, vx, vy) => m.kind === 'imp' ? !caughtOut(m) && steep(vx, vy) : m.kind === 'mink' ? !(m.open > 0 || m.mode === 'stun' || m.mode === 'rest') && vx * m.face < 0 && !steep(vx, vy) : false;
LEVEL.mob = (m, dt) => { m.open = Math.max(0, (m.open || 0) - dt); if (m.tossed && m.ground && m.mode !== 'stun') m.tossed = 0; return false; };

/* ---------- the hooks ---------- */
LEVEL.reset = () => { resetBirds(); };
LEVEL.settle = () => { const near = LEVEL.perches.slice().sort((a, b) => Math.abs(a - p.x) - Math.abs(b - p.x)); flock.forEach((b, i) => { b.x = b.perch = near[i]; b.wait = 0.3; }); }; // the birds are with you already (developer menu)
// No arrow is ever lost (Arnaud, 2026-12-24, for every level): 15 s after it left the bow it flies back to you, 6 s later at the latest it is in the quiver. One that a bird is bringing gets 8 s more; the ones that carry you on the boss stay as long as they hold.
const ARROW_BACK = 15;
function arrowsBack(dt) {
  for (const a of arrows) {
    if (a.ghost || a.gone) continue; a.out = (a.out || 0) + dt; const bird = flock.find(b => b.arrow === a); if (a.mode === 'planted' || a.out < ARROW_BACK + (bird ? 8 : 0)) continue;
    if (a.mode === 'home') { a.late = (a.late || 0) + dt; if (a.late > 6) { a.gone = true; p.arrows++; } continue; }
    if (a.by?.holds === a) a.by.holds = null; if (bird) bird.arrow = null; a.bird = null; comeBack(a);
  }
}
LEVEL.step = dt => { stepBirds(dt); arrowsBack(dt); };
LEVEL.fly = (a, dt) => splashArrow(a);
LEVEL.player = dt => { // what the boss sucks in, it pulls towards its mouth
  const b = boss; if (b.mode !== 'suck' || p.dodge > 0) return; const d = (p.x - b.x) * b.face; if (d < 30 || d > 330) return;
  p.x -= b.face * TUNE.boss.pull[b.phase - 1] * (p.ground ? 1 : 0.75) * dt; if (d < 52 && p.y > GROUND_Y - 70 && hurtPlayer(b.x)) { p.vx = b.face * 330; p.vy = -250; p.thrown = 0.5; b.t = Math.min(b.t, 0.4); }
};

/* ---------- the Long Whisker ---------- */
// A golden catfish as long as three boats. It pushes its head up through the rafts. Its skull stops every arrow, and the arrows in it carry you. Only the pearl on its tongue can be hurt, from the front, while its mouth is open:
// when it draws in water (every other move), and whenever a bird passes its nose, because it can't resist snapping at one. So: shoot into the water before its mouth.
Object.assign(GOLEM, {top: 88, half: 44, coreX: 0, stone: []});
const CAT = {mouth: 18, low: 14, high: 74, bite: 150, lash: 200};
Object.assign(TUNE.boss, {hitsIn: [3, 3, 2], /* 8 in all; it was 12: "every boss should have 1/3 less life its too hard" (Arnaud, 2026-12-24) */ perOpen: 2, perGulp: 2, second: [0.8, 0.65, 0.6], gap: [0.85, 0.65, 0.7], lashWarn: 1, lash: 0.42, spitWarn: 1, washWarn: 0.6, diveTime: 0.7, under: [1.25, 1.05, 0.9], rise: 0.45, suckWarn: 1, suck: [2.3, 2, 2.2], gulp: 1.55, gulpWait: [4.5, 5, 6], pull: [80, 100, 96], waveSpeed: 270, waveReach: 520, arrowHold: [12, 7, 5.5], calls: [14, 11, 9], guards: [1, 2, 2], sight: 420, topTime: 3.5});
const MOVES = [['hit', 'suck', 'dive', 'suck'], ['hit', 'hit', 'suck', 'dive', 'suck']]; // never long between two chances to hurt it
function calmBoss(x = HOLES[1]) {
  boss = {x, y: GROUND_Y, phase: 1, hits: 0, mode: 'roam', dir: -1, face: -1, step: 0, t: 2, turn: 0, call: TUNE.boss.calls[0], shut: 1, onTop: 0, flash: 0, fist: 0, slammed: 0, crumble: 0, away: 0, arm: true, lostAt: 0, open: 0, deep: 1, from: x, to: x, taken: 0, full: 0};
  waves = []; rocks = []; flames = []; gate = null;
}
const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, bossUp = () => boss.deep < 0.35 && boss.mode !== 'fallen' && boss.mode !== 'roam', mouthOpen = () => ['suck', 'gulp', 'lying', 'inhale'].includes(boss.mode);
function wakeBoss() {
  if (boss.mode !== 'roam' || nextRift()) return; const b = boss; b.from = b.to = b.x; b.face = Math.sign(p.x - b.x) || -1; say(b.x, GROUND_Y - 130, 'You woke it!', '#ffb0a0'); b.mode = 'roar'; b.t = b.length = 1.4; if (!calm) shake = 7; splash(b.x, 3); // only the Eye wakes it (rules/sleep.js)
}
function footholds() {
  if (!bossUp() || Math.abs(p.x - boss.x) > 200) return [];
  return [{x: boss.x - 36, y: boss.y - GOLEM.top, w: 72, boss: true}, ...arrows.filter(a => a.mode === 'planted').map(a => ({x: a.x - Math.cos(a.a) * 9 - 15, y: a.y - 2, w: 30, boss: true, arrow: a}))];
}
let lastClang = 0; const clang = a => { const t = performance.now(); if (!a.ghost || t - lastClang > 450) { lastClang = t; sfx.block(); } }; // the troops' volleys would ring without a pause
function arrowMeetsBoss(a) {
  if (!bossUp() || a.age < 0.03) return false; const b = boss, x = a.x - b.x, ahead = x * b.face, up = b.y - a.y; if (Math.abs(x) > GOLEM.half - Math.max(0, up - 66) * 0.8 || up < 0 || up > GOLEM.top) return false;
  const loose = () => { if (a.ghost) a.gone = true; a.mode = 'loose'; a.vx = (x < 0 ? -1 : 1) * 70; a.vy = -90; };
  if (mouthOpen() && ahead > 0 && up > CAT.low - 6 && up < CAT.high && a.vx * b.face < 0) { loose(); if (b.shut <= 0) hitCore(); else clang(a); return true; }
  clang(a); if (['dive', 'rise', 'under'].includes(b.mode)) { loose(); return true; }
  a.mode = 'planted'; a.fist = false; a.age = 0; a.hold = TUNE.boss.arrowHold[b.phase - 1]; if (a.ghost) a.hold = Math.min(a.hold, 5); burst(a.x, a.y, ['#ffd98a', '#c98a2c'], 5, 50); return true;
}
const shed = () => { for (const a of arrows) if (a.mode === 'planted') { a.mode = 'loose'; a.vx = (a.x < boss.x ? -1 : 1) * 60; a.vy = -60; } };
const offItsHead = () => { if (p.on?.boss || p.y < boss.y - 40 && Math.abs(p.x - boss.x) < 60) throwOff(); };
function hitCore() {
  const T = TUNE.boss, b = boss; b.hits++; b.taken++; b.flash = 0.35; b.shut = 0.12; b.t = T.second[b.phase - 1]; /* its mouth stays open just long enough for a second arrow if you are really quick (Arnaud, 2026-12-24) */ sfx.kill(); sfx.caught(); hit(0.12, 8); burst(mouthAt().x, mouthAt().y, ['#fff6c8', '#ffd766', '#ff9a4d'], 34, 210); burst(b.x, b.y - 80, ['#ffd98a', '#c98a2c', '#8fd0ff'], 16, 170);
  if (b.hits < hitsIn(b.phase)) { if (b.taken >= (b.mode === 'gulp' ? T.perGulp : T.perOpen)) { b.mode = 'hurt'; b.t = b.length = 0.7; b.turn++; } return; } b.hits = 0; waves = []; rocks = [];
  if (b.phase === 3) return bossFalls();
  b.phase++; b.lostAt = b.x + 60; p.hp = Math.min(K.maxHp, p.hp + 1); b.turn = 0; b.gulps = b.phase === 2 ? 6 : 5; shed(); offItsHead(); changeShape();
}
function bossFalls() {
  for (const m of mobs) m.mode = 'flee'; boss.deep = 0; boss.mode = 'fallen'; boss.crumble = 1.6; shed(); offItsHead();
  // Its whiskers let go of the bridge they held up: that comes down on the road just past it, and is the way on. The steps of level 1 are asked for in shared code: here they lie deep under the ground.
  const x = Math.min(Math.max(boss.x + 170, p.x + 130), WORLD.max - 130), steps = [...Array(6)].map(() => ({x, y: 900, w: 1, h: 1}));
  gate = {x, y: GROUND_Y, steps, foot: x - 60, lift: false, open: false}; buildLand(); rollLoot(x - 190, 120, 2); dropCoins(x - 170, 130, 12);
}
function wash(both) { const b = boss; b.slammed = 0.3; if (!calm) shake = 7; for (const d of both ? [-1, 1] : [b.face]) waves.push({x: b.x + d * 50, from: b.x, d, water: true}); burst(b.x + b.face * 50, 300, ['#fff', '#bfe4ff', '#6db6ff'], 18, 180); }
function lash() { // the whisker sweeps the boards before it: jump over it, or parry it
  const b = boss, reach = b.arm ? CAT.lash : 150, d = (p.x - b.x) * b.face; if (b.struck || d < 0 || d > reach || p.y < GROUND_Y - 22) return;
  b.struck = true; if (p.catching > 0) { p.catching = 0; b.mode = 'hurt'; b.t = b.length = 1.2; sfx.caught(); hit(0.09, 3); say(p.x, p.y - 50, 'Parry!', '#ffd766'); return; } hurtPlayer(b.x);
}
function spit() { const n = 2 + boss.phase; for (let i = 0; i < n; i++) { const goal = clamp(p.x + (i - (n - 1) / 2) * 66, LEFT, WORLD.max - 10), t = 1.05 + i * 0.1, x = boss.x + boss.face * 40, y = boss.y - 60; rocks.push({water: true, x, y, goal, vx: (goal - x) / t, vy: (300 - y - 0.5 * TUNE.boss.rockGravity * t * t) / t}); } if (!calm) shake = 3; (sfx.spit || sfx.swish)(); }
function dive(to) { const b = boss; offItsHead(); shed(); b.mode = 'dive'; b.t = b.length = TUNE.boss.diveTime; b.from = b.x; b.to = to; splash(b.x, 2); }
// Something with feathers or fins before its mouth: it forgets what it was doing and snaps.
function lure(dt) { const was = boss.mode; tempted(dt); return boss.mode === 'gulp' && was !== 'gulp'; }
function tempted(dt) {
  const b = boss, T = TUNE.boss; b.gulps = Math.max(0, (b.gulps || 0) - dt); if (b.gulps > 0 || !['idle', 'lashWarn', 'spitWarn', 'suckWarn', 'float', 'rakeWarn', 'lampWarn', 'paintWarn', 'boltWarn'].includes(b.mode)) return;
  const bird = flock.find(o => (o.mode === 'under' || o.mode === 'fly' || o.mode === 'dive' && o.t < 0.12) && (o.x - b.x) * b.face > 0 && (o.x - b.x) * b.face < CAT.bite && o.y > GROUND_Y - 80); if (!bird) return;
  b.mode = 'gulp'; b.t = b.length = T.gulp; b.shut = 0.12; b.taken = 0; b.snap = 0.25; b.gulps = T.gulp + T.gulpWait[b.phase - 1]; (sfx.gulp || sfx.swish)(); burst(b.x + b.face * 60, b.y - 30, ['#fff', '#bfe4ff', '#22304a'], 14, 150);
}
// Its head is solid: jump over it, climb it or roll through.
function solidHead() { const b = boss; if (b.deep < 0.5 && p.ground && !p.on?.boss && p.y > b.y - 60 && Math.abs(p.x - b.x) < GOLEM.half - 2 && p.dodge <= 0) p.x = b.x + (Math.sign(p.x - b.x) || -b.face) * (GOLEM.half - 2); }
function stepBoss(dt) {
  const T = TUNE.boss, b = boss, set = (mode, t) => { b.mode = mode; b.t = b.length = t; }, idle = (more = 0) => set('idle', T.gap[b.phase - 1] + more); b.flash = Math.max(0, b.flash - dt); b.shut = mouthOpen() ? Math.max(0, b.shut - dt) : 1; b.slammed = Math.max(0, b.slammed - dt); b.snap = Math.max(0, (b.snap || 0) - dt); b.t -= dt; b.age = (b.age || 0) + dt;
  b.open = toward(b.open, mouthOpen() ? 1 : b.mode === 'suckWarn' || b.mode === 'spit' ? 0.8 : b.mode === 'roar' ? 0.7 : 0, dt * (b.mode === 'suckWarn' ? 1.1 : b.mode === 'spit' ? 12 : 6)); // a slow drop warns that it is about to draw in water
  if (b.mode === 'roam') { b.deep = 0.22; b.face = -1; if (Math.random() < dt * 0.6) splashes.push({x: b.x + (Math.random() - 0.5) * 80, t: 0, big: 0.4}); solidHead(); return; } // it sleeps with its head on the boats
  if (b.mode === 'fallen') {
    b.crumble = Math.max(0, b.crumble - dt); if (!b.crumble) gate.open = true; if (b.crumble > 0 && Math.random() < 0.3) burst(b.x + (Math.random() - 0.5) * 130, 312 - Math.random() * 80 * b.crumble / 1.6, ['#ffd98a', '#fff', '#8fd0ff'], 4, 80);
    if (gate.open && Math.abs(p.x - gate.x) < 18 && p.y < gate.y + 6 && p.y > gate.y - 60) { state = 'ending'; ending = 0; held.clear(); chord([392, 494, 587, 784, 988, 1175], 0.16, 0.1); } return;
  }
  b.away = Math.abs(p.x - b.x) > 760 ? b.away + dt : 0; if (b.away > T.losesYou) { shed(); say(p.x, p.y - 60, 'The Long Whisker lost sight of you'); return calmBoss(); }
  if ((b.call -= dt) <= 0) { b.call = T.calls[b.phase - 1]; for (let i = 0; i < 2 && mobs.filter(m => Math.abs(m.x - b.x) < 900).length < T.guards[b.phase - 1]; i++) { spawnMob(pick([['fantail'], ['fantail', 'lantern'], ['fantail', 'lantern', 'imp']][b.phase - 1]), clamp(b.x + (i ? -330 : 190), LINES[LAST] + 70, WORLD.max - 20), {raid: true, awake: true}); const m = mobs.at(-1); splash(m.x, 1); } }
  if (b.shape === 2 && b.mode !== 'pour' || b.mode === 'swallow') return stepLantern(dt);
  const gap = p.x - b.x, look = () => { if (Math.abs(gap) > 26) b.face = Math.sign(gap); }, others = far => HOLES.filter(x => Math.abs(x - b.x) > 40).sort((x, y) => Math.abs(x - p.x) - Math.abs(y - p.x)); b.flinch = Math.max(0, (b.flinch || 0) - dt);
  tempted(dt);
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
  else if (b.mode === 'lashWarn') { if (b.t > 0.3) look(); if (b.t <= 0) { set('lash', T.lash); b.struck = false; sfx.slash(); if (!calm) shake = 4; } }
  else if (b.mode === 'lash') { if (b.t < T.lash - 0.08 && b.t > 0.08) lash(); if (b.mode === 'lash' && b.t <= 0) { for (const u of targets()) if ((u.x - b.x) * b.face > 0 && (u.x - b.x) * b.face < CAT.lash) hurtUnit(u); idle(); } }
  else if (b.mode === 'spitWarn') { look(); if (b.t <= 0) { set('spit', 0.3); spit(); } }
  else if (b.mode === 'spit') { if (b.t <= 0) idle(0.4); }
  else if (b.mode === 'suckWarn') { look(); if (b.t <= 0) { set('suck', T.suck[b.phase - 1] + (b.phase === 1 && !b.hits ? 0.9 : 0)); b.shut = 0; b.taken = 0; (sfx.suck || sfx.swish)(); } } // longer until the first hit, so there is time to understand it
  else if (b.mode === 'suck') { if (b.t <= 0) set('washWarn', T.washWarn); }
  else if (b.mode === 'washWarn') { if (b.t <= 0) { wash(b.phase === 3); idle(-0.2); } } // what it drew in comes out again as a wave: it rears up with full cheeks first
  else if (b.mode === 'gulp' || b.mode === 'hurt') { if (b.t <= 0) idle(-0.2); }
  else if (b.mode === 'dive') { b.deep = ease((1 - b.t / b.length - 0.44) / 0.51); if (b.t <= 0) { set('under', T.under[b.phase - 1]); b.from = b.x; b.deep = 1; } }
  else if (b.mode === 'under') { const k = clamp((1 - b.t / b.length) / 0.6, 0, 1); b.x = b.from + (b.to - b.from) * k * k * (3 - 2 * k); b.step += Math.abs(b.to - b.from) * dt; b.rising = b.t < 0.5; b.deep = b.rising ? 1 - 0.38 * ease(1 - b.t / 0.5) : 1; // its fin and whiskers lift the boards before it bursts out
    if (Math.random() < dt * 9) splashes.push({x: b.x + (Math.random() - 0.5) * 60, t: 0, big: k < 1 ? 0.6 : 0.4}); if (b.t <= 0) { b.x = b.to; b.rising = false; look(); set('rise', T.rise); splash(b.x, 3); if (Math.abs(p.x - b.x) < 50 && p.y > GROUND_Y - 62) { hurtPlayer(b.x); p.vy = -330; } if (!b.roars) wash(true); } }
  else if (b.mode === 'rise') { b.deep = 0.62 * (1 - ease((1 - b.t / b.length) / 0.68)); if (b.t <= 0) { b.deep = 0; if (b.roars) { b.roars = false; set('roar', 1.2); } else idle(-0.35); } }
  if (state !== 'play') return;
  solidHead();
  b.onTop = p.on?.boss && p.y < b.y - GOLEM.top + 4 ? b.onTop + dt : 0; if (b.onTop > T.topTime) { throwOff(); b.onTop = 0; if (!calm) shake = 5; }
}
