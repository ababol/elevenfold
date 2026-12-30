// ElevenFold: the rules every level shares. x is a body's centre, y its feet. Tuning lives in data.js and in the level's own level.js, drawing in view/.
// LEVEL holds what a level changes: numbers, words, and functions this file calls at fixed moments (see docs/how-it-works.md). Nothing set = as in level 1.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const toward = (v, goal, by) => v < goal ? Math.min(goal, v + by) : Math.max(goal, v - by);
const pick = list => list[Math.floor(Math.random() * list.length)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const STEP = 1 / 120, GROUND = {x: WORLD.min - 200, y: GROUND_Y, w: WORLD.max - WORLD.min + 400, h: 60, solid: true};
// A level's ground may rise and fall (LEVEL.floor), and something may hold a body above it, like water (LEVEL.stand). floorAt: the ground at x. standAt: where feet are held there; who: the body that asks, if one does. Both only read the rules.
const floorAt = x => LEVEL.floor ? LEVEL.floor(x) : GROUND_Y, standAt = (x, who) => LEVEL.stand ? LEVEL.stand(x, who) : floorAt(x);

let state = 'loading', now = 0, freeze = 0, shake = 0, land = [GROUND], K = {};
let p, run, mobs, arrows, shots, embers, bits, coins, bags, units, boss, waves, rocks, flames, gate, clock, town, rifts, stats, ending, cam;
const held = new Set();
/* Two players (core/coop). Alone, team is null and all three lines below mean: you. p is always the player whose turn it is.
   heroes(): everyone who stands. each(fn): runs fn for each of them, with p, K and the rest set to theirs. own(a): makes the player whose arrow this is p; own() goes back. */
let team = null, asks = null; // asks: only while core/coop/state.js collects what every order and every hiring leads to
const heroes = () => team ? team.heroes() : [p], each = fn => team ? team.each(fn) : fn(), own = a => { if (team) team.own(a); }, mine = a => !team || a.of === p.who, forMe = b => !team || b.of === undefined || b.of === p.who; // forMe: gear that was found for the friend is theirs

/* ---------- sound ---------- */
let audio, soundOn = true;
function tone(from, to, time, type = 'square', vol = 0.06) {
  if (!soundOn || !audio) return;
  const o = audio.createOscillator(), a = audio.createGain(), t = audio.currentTime;
  o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + time);
  a.gain.setValueAtTime(vol, t); a.gain.exponentialRampToValueAtTime(0.0001, t + time);
  o.connect(a).connect(audio.destination); o.start(t); o.stop(t + time);
}
const chord = (notes, gap = 0.09, vol = 0.09) => notes.forEach((n, i) => setTimeout(() => tone(n, n, 0.35, 'triangle', vol), i * gap * 1000));
const sfx = {
  shoot: () => tone(900, 220, 0.09, 'triangle', 0.14), empty: () => tone(140, 110, 0.07), short: () => tone(150, 95, 0.16, 'square', 0.08), bought: () => chord([659, 880, 1175]),
  jump: () => tone(260, 520, 0.1, 'triangle', 0.1), dodge: () => tone(500, 160, 0.14, 'sawtooth', 0.04),
  swish: () => tone(420, 640, 0.07, 'sine', 0.08), caught: () => { tone(880, 1320, 0.1); tone(1320, 1760, 0.18, 'triangle', 0.1); },
  kill: () => tone(240, 60, 0.2, 'sawtooth', 0.08), knock: () => tone(300, 160, 0.08, 'square', 0.05), hurt: () => tone(200, 70, 0.28, 'square', 0.09),
  pick: () => tone(620, 930, 0.06, 'triangle', 0.09), coin: () => tone(1180, 1570, 0.09, 'triangle', 0.07), block: () => tone(1500, 900, 0.06, 'square', 0.04),
  troop: () => tone(700, 260, 0.06, 'triangle', 0.035), slash: () => tone(520, 180, 0.09, 'sawtooth', 0.04), wall: () => tone(130, 60, 0.16, 'square', 0.07), hammer: () => tone(420, 260, 0.05, 'square', 0.04),
  horn: () => { tone(196, 196, 0.7, 'sawtooth', 0.05); setTimeout(() => tone(147, 147, 1, 'sawtooth', 0.06), 600); },
  dawn: () => chord([392, 494, 587, 784]), build: () => chord([294, 370, 440, 587], 0.12), loot: () => chord([587, 740, 880, 1175], 0.07),
};

/* ---------- a new run ---------- */
function reset() {
  run = {coins: TUNE.startCoins, gear: {}}; if (came?.kit) wears(came.kit); // what they wore on the floor below (march.js)
  p = {x: 30, y: GROUND_Y, vx: 0, vy: 0, face: 1, ground: true, coyote: 0, buffer: 0, jumps: 1, airDodge: 1, hp: TUNE.hearts, shield: false,
    arrows: TUNE.arrows, dodge: 0, safe: 0, dodgeWait: 0, dodgeDir: 1, tapKey: '', tapAt: -9, downAt: -9, drop: 0, thrown: 0, cooldown: 0, running: 0, regrow: 0,
    catching: 0, missed: 0, hurt: 0, aim: null, flip: 0, pose: 0, poseDir: [1, 0], run: 0};
  clock = {day: came ? came.day : 1, from: came ? came.day - 1 : 0, more: came ? MARCH.weighs * (came.day - 1) / came.level : 0, part: 'day', t: 0, light: 0, queue: [], raids: 0}; // from: the days spent in the levels before, more: how much harder they make this one (march.js)
  town = null; town = {stage: 0, from: 0, build: 0, walls: [newWall(0)], towers: [], cottages: [], hall: {hp: STAGES[0].hall, max: STAGES[0].hall, hit: 0}};
  rifts = RIFTS.map((x, i) => ({x, hp: TUNE.riftHp[i], max: TUNE.riftHp[i], hit: 0, open: true, anger: 0, call: 0}));
  mobs = []; arrows = []; shots = []; embers = []; bits = []; coins = []; bags = []; units = [];
  stats = {kills: 0, caught: 0, time: 0, loot: 0}; freeze = 0; shake = 0; ending = 0; cam = p.x - VIEW.w / 2;
  LEVEL.reset?.(); pay = guide = hold = null; resetFolk(); resetOrb(); resetWays(); resetSiege(); resetRed(); resetBand(); calmBoss(); beasts = []; beastsAt = 0; roamers(); equipChanged(); if (came?.kit) refreshed(); buildLand(); newWares(); arrive();
}
const wallHp = stage => STAGES[stage].wall, nextRift = () => rifts.find(r => r.open); // rifts stand in a row, the first open one is the one you meet
const newWall = (line, age = 99) => ({side: 1, line, x: LINES[line], stage: 0, from: 0, raised: 99, hp: wallHp(0), max: wallHp(0), hit: 0, age}); // like a tower, a new wall starts at level 1, whatever the base
const wallTop = w => STAGES[w.stage].top ? STAGES[w.stage].top + 36 : TUNE.palisade; // how high it stops arrows: up to the top of its little towers
const sideWalls = side => town.walls.filter(w => w.side === side);
const edge = side => side < 0 ? YARD : Math.max(...town.walls.map(w => LINES[w.line])); // how far the town reaches, broken walls included. Behind the hall there is only the yard
const front = side => side < 0 ? YARD : sideWalls(side).filter(w => w.hp > 0).reduce((a, w) => Math.max(a, LINES[w.line]), 0); // the outermost wall still standing, 0 if none
const wallBefore = x => town.walls.filter(w => w.hp > 0 && w.side === Math.sign(x) && LINES[w.line] < Math.abs(x)).sort((a, b) => b.line - a.line)[0]; // the first wall something at x would meet
const inTown = (x, margin = 0) => Math.abs(x) < edge(Math.sign(x) || 1) + margin;
function buildLand() {
  land = [GROUND, ...RUINS];
  for (const w of town.walls) if (w.hp > 0 && STAGES[w.stage].top) land.push({x: w.x - 34, y: GROUND_Y - STAGES[w.stage].top, w: 68, h: 10, wall: true});
  if (gate?.up) land.push(...gate.steps);
}
// A few mobs live around each rift by day, and some stray towards the town.
function roamers() {
  if (nextRift()) for (let i = mobs.filter(m => m.stray).length; i < TUNE.strays; i++) {
    const x = edge(1) + 330 + i * 420 + Math.random() * 160; if (p && outside() && x < p.x + 420 || x > comesFrom() - 120) continue; // never behind you, never past the portal
    spawnMob(pick(LEVEL.strays[hard() < 2 ? 0 : 1]), x, {home: true}); mobs[mobs.length - 1].stray = true;
  }
  // Guards stand under a closed chest. Those you beat are back the next morning.
  chests.forEach((c, n) => { if (!c.open && !inTown(c.x, 60)) [...c.guard || ''].forEach((k, i) => { if (!mobs.some(m => m.guards === n * 10 + i)) spawnMob(LETTER[k], c.x + (i % 2 ? 1 : -1) * (30 + i * 22), {home: true, guards: n * 10 + i, tough: c.q > 1 && i < c.q - 1}); }); });
  for (const r of rifts) if (r.open) for (let i = mobs.filter(m => !m.wave && m.guards === undefined && Math.abs(m.x - r.x) < 500).length; i < 3 + Math.min(3, hard() - 1); i++)
    spawnMob(LEVEL.guards ? LEVEL.guards[i] : LETTER[wild()[i % wild().length]], r.x - (46 + i * 42), {home: true, tough: Math.random() < (hard() - 3) * 0.15});
}

/* ---------- small effects ---------- */
function burst(x, y, colors, n = 10, speed = 110) {
  if (Math.abs(x - p.x) > 700) return;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.28, s = speed * (0.3 + Math.random() * 0.7);
    bits.push({x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, life: 0.25 + Math.random() * 0.3, c: colors[i % colors.length], r: 1 + i % 3});
  }
}
// A beaten enemy breaks into glass, which drifts up and fades.
function shatter(x, y, n) {
  if (Math.abs(x - p.x) > 700) return;
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, d = Math.random(); bits.push({x: x + Math.cos(a) * d * 16, y: y + Math.sin(a) * d * 16, vx: Math.cos(a) * 70 * d, vy: Math.sin(a) * 60 * d - 30, life: 0.45 + Math.random() * 0.45, c: ['#eafffb', '#9fe9e0', '#58b8ae'][i % 3], r: 2 + i % 6, glass: 1 + i % 2}); }
}
const say = (x, y, text, color) => bits.push({x, y, vx: 0, vy: -28, life: 0.9, text, color});
function hit(stop, power) { freeze = stop; if (!calm) shake = Math.max(shake, power); }
const near = x => team ? team.near(x) : Math.abs(x - p.x) < 380;

/* ---------- gear ---------- */
function equipChanged() {
  const add = {hearts: 0, arrows: 0, assist: 0, pick: 0, catchTime: 0, catchReach: 0, dodge: 0, dodgeWait: 0, jumps: 0, airDodges: 0, seek: 0, pierce: 0}, rest = {speed: 1, run: 1, dmg: 1, cooldown: 0.1, magnet: 26};
  K = {...rest};
  for (const s of SLOTS) if (run.gear[s] !== undefined) for (const [k, v] of Object.entries(LOOT[s][run.gear[s]][2])) if (k in add) add[k] += v; else K[k] = v;
  Object.assign(K, add); K.maxHp = Math.min(TUNE.most.hearts, TUNE.hearts + K.hearts + (run.more?.hearts || 0)); K.quiver = Math.min(TUNE.most.arrows, TUNE.arrows + K.arrows + (run.more?.arrows || 0));
  if (window.dressHero) dressHero(SLOTS.map(s => run.gear[s] ?? -1));
}
function dropBag(x, y, slot, i, vx = 0) { // never a field full of loot: the most common and oldest piece makes room for a new one
  if (bags.length >= TUNE.bagsMax) bags.splice(bags.indexOf([...bags].sort((a, b) => a.i % 4 - b.i % 4 || b.age - a.age)[0]), 1);
  bags.push({x, y, vx, vy: -230, slot, i, ground: false, wait: 0.5, age: 0});
}
function rollLoot(x, y, least = 0) {
  const luck = LUCK[Math.min(dayHere(), LUCK.length) - 1], r = Math.random();
  let rarity = r < luck[2] ? 3 : r < luck[2] + luck[1] ? 2 : r < luck[2] + luck[1] + luck[0] ? 1 : 0;
  rarity = Math.min(BEST, Math.max(least, rarity));
  // Slots you have nothing in come first, so a set fills up quickly.
  const empty = SLOTS.filter(s => run.gear[s] === undefined && !bags.some(b => b.slot === s)), slot = empty.length && Math.random() < 0.75 ? pick(empty) : pick(SLOTS);
  let i = rarity + (Math.random() < 0.5 ? 4 : 0); if (run.gear[slot] === i) i = (i + 4) % 8;
  if (!least && run.gear[slot] % 4 > rarity) return; // an enemy never drops less than what you wear
  dropBag(x, y, slot, i); 
}
// A chest gives gear of its own quality, for a slot where that is better than what you wear, if there is one.
function chestLoot(c) {
  const better = SLOTS.filter(s => run.gear[s] === undefined || run.gear[s] % 4 < c.q), slot = pick(better.length ? better : SLOTS);
  let i = c.q + (Math.random() < 0.5 ? 4 : 0); if (run.gear[slot] === i) i = (i + 4) % 8;
  dropBag(c.x, c.y, slot, i);
}
function equip(b) {
  const old = run.gear[b.slot], hearts = K.hearts, quiver = K.quiver;
  bags.splice(bags.indexOf(b), 1); run.gear[b.slot] = b.i; equipChanged(); stats.loot++;
  p.hp = clamp(p.hp + Math.max(0, K.hearts - hearts), 1, K.maxHp); p.arrows = Math.max(0, Math.min(p.arrows, K.quiver) + Math.max(0, K.quiver - quiver));
  if (K.shield) p.shield = true;
  if (old !== undefined) dropBag(b.x, b.y - 4, b.slot, old, -p.face * 40);
  sfx.loot(); say(p.x, p.y - 52, LOOT[b.slot][b.i][0], RARITY[b.i % 4].color); burst(p.x, p.y - 20, [RARITY[b.i % 4].color, '#fff'], 16);
}
function dropCoins(x, y, n) { for (let i = 0; i < n; i++) coins.push({x, y: y - 6, vx: (Math.random() - 0.5) * 150, vy: -140 - Math.random() * 120, age: 0}); }

/* ---------- things you use with E ---------- */
// Where the next wall can stand, or null while an open portal is in the way.
const nextLine = () => town.build <= 0 && LINES[town.walls.length] < (nextRift()?.x ?? 1e9) ? LINES[town.walls.length] : null;
function spots() {
  const list = [], day = clock.part === 'day', next = STAGES[town.stage + 1], add = (x, label, cost, act, more = {}) => list.push({x, label, cost, act, ...more});
  for (const b of bags) if (b.ground && b.wait <= 0 && forMe(b)) add(b.x, '', 0, () => equip(b), {bag: b, y: b.y, first: 8});
  if (gate && !gate.open) return list; // the boss has fallen and the way out is not ready yet: only loot (Arnaud, 2026-12-29: "whhy cant i E / take the helmet here?")
  // Something a builder has to make: not offered twice, and not without a builder.
  const work = (key, x, label, cost, seconds, done, more = {}) => asks ? asks.set(key, done) : jobAt(key) ? add(x, 'Waiting for your builders', 0, null, {...more, act: null})
    : builders().length ? add(x, label, cost, () => { order(key, x, seconds, done); Object.assign(jobAt(key), {tree: more.tree, wide: more.wide}); }, more) : add(x, `${label}. Hire a builder first`, 0, null, {...more, lock: 'builder'}); // lock: what is missing, shown with a small cross above the building
  if (town.build <= 0) {
    // The Eye and its wall have a place each (Arnaud, 2026-12-25: "hard to enable eye when its in concurrent with upgrade wall"): the Eye behind the wall, raising it in the gate. In an attack, the Eye alone.
    for (const w of town.walls) {
      const eyes = w.x === orb.x, at = eyes ? w.x + 13 : w.x, room = eyes ? 25 : 40;
      if (w.hp <= 0) { if (!mobs.some(m => Math.abs(m.x - w.x) < 90)) work('rebuild' + w.x, w.x, 'Rebuild the wall', TUNE.rebuild, TUNE.rebuildTime, () => rebuildWall(w), {reach: 40}); } // for 1 coin (Arnaud, 2026-12-23); it stays down until a builder has built it (2026-12-25)
      else if (eyes && orbAlone()) continue;
      else if (w.stage < town.stage) work('raise' + w.x, at, `Raise it to ${STAGES[w.stage + 1].walls}`, STAGES[w.stage + 1].wallCost, 7, () => raiseWall(w), {reach: room});
      else if (next) add(at, `Raise the town hall to unlock ${next.walls}`, 0, null, {reach: Math.min(26, room), last: 20, lock: 'hall'});
    }
    const n = town.walls.length;
    if (n < LINES.length && LINES[n] < (nextRift()?.x ?? 1e9)) work('line' + n, LINES[n], 'Extend your wall to here', TUNE.extend[n], 9, () => extendTown(n), {reach: 60, last: 10});
    for (const x of towerSpots()) work('tower' + x, x, `Build a ${STAGES[0].tower}`, TUNE.tower, 7, () => { town.towers.push({x, age: 0, stage: 0}); posts(); sfx.build(); burst(x, 270, ['#ffd766', '#fff'], 20); }, {reach: 24, first: 4});
    for (const x of farmPlots()) work('farm' + x, x, 'Build a farm', TUNE.farm, 7, () => { farms.push({x, age: 0, grow: 0, purse: 0}); sfx.build(); burst(x, 280, ['#ffd766', '#7ccb4a', '#fff'], 20); }, {reach: 40});
    for (const t of town.towers) {
      if (t.stage < town.stage) work('tower' + t.x, t.x, `Raise it to a ${STAGES[t.stage + 1].tower}`, STAGES[t.stage + 1].towerCost, 7, () => { t.stage++; t.age = 0; posts(); sfx.build(); burst(t.x, 250, ['#ffd766', '#fff'], 20); }, {reach: 24, first: 4});
      else if (next) add(t.x, `Raise the town hall to unlock the ${next.tower}`, 0, null, {reach: 22, last: 20, lock: 'hall'});
      else if (!t.manned) add(t.x, 'Needs an archer. Hire one in town', 0, null, {reach: 20});
    }
    if (next) work('hall', 20, `Raise your base to a ${next.name}`, next.cost, 10, raiseTown, {reach: 34, wide: 44});
    for (const o of shops()) {
      const T = TROOPS[o.kind]; if (!T) continue; // the workshop: siegeSpots
      if (T.crew) { // the nearest archer goes there and takes it over
        const crew = () => units.filter(u => u.kind === T.crew && !u.crew).sort((a, b) => Math.abs(a.x - o.x) - Math.abs(b.x - o.x))[0], some = !!crew();
        add(o.x, some ? `${o.name}: an archer takes ${T.name}` : 'No archer. Hire one at the archer house', some ? T.cost : 0, some ? () => { const u = crew(); u.crew = o; u.duty = null; u.follow = false; posts(); sfx.pick(); } : null, some ? {reach: 34} : {reach: 34, lock: 'bow'}); continue;
      }
      hirePlace(add, o.x, `${o.name}: hire ${T.name}`, T.cost, f => { folk = folk.filter(q => q !== f); recruit(o, f.look); }, {reach: 34});
    }
  }
  if (town.build <= 0) { waySpots(add, work); siegeSpots(add); } folkSpots(add, work); merchantSpots(add); orbSpot(add); bandSpots(add);
  if (p.hp < K.maxHp) add(PRIEST.x, 'The priest heals 1 heart', TUNE.heal, () => { p.hp++; p.healed = now; sfx.dawn(); burst(p.x, p.y - 22, ['#fff6d0', '#ffd766', '#ff9a8f'], 22, 90); }, {reach: 40});
  // No sign where the siege workshop will stand later: nothing can be bought there yet (Arnaud, 2026-12-30: "i see 8 coins here but nothign to build? hide if there is nothing to buidl").
  return list;
}
// Only one thing at a time. The one you have stays yours until another one is clearly closer, so it never flickers between two (Arnaud, 2026-12-25).
let chosen = null; const KEEP = 12; // pixels
function spot() {
  const paid = pay && paying(); if (paid) return paid;
  if (!p.ground || awake()) return chosen = null;
  let best = null, score = 1e9;
  for (const s of spots()) {
    // What you can do goes before what is missing.
    const d = Math.abs(p.x - s.x), y = s.y ?? standAt(s.x); if (d > (s.reach || 28) || Math.abs(p.y - y) > (LEVEL.lifted || 30)) continue; // lifted: a level that raises the ground under her says how high
    const v = d - (s.first || 0) + (s.last || 0) + (s.act ? 0 : 60) - (s.act && chosen !== null && s.x === chosen ? KEEP : 0); if (v < score) { score = v; best = s; }
  }
  chosen = best?.act ? best.x : null; return best;
}
// Hold E (Arnaud, 2026-12-23: "long press should dezoom and show the fortress"): the eye steps back to where you get what is missing here, for as long as you hold. Where nothing is missing it shows the main house, the next thing to raise.
// The world stands still meanwhile. hold: the key is down but not yet for long enough. guide: the eye is on its way, there, or coming back.
let hold = null, guide = null, tapped = -9; // tapped: when E was let go too early, the sign then shows how it is done
// Where you get what is missing, and what it costs.
const wanted = what => { const n = town.walls.length; return {hall: [20, STAGES[town.stage + 1]?.cost], wall: [LINES[n], TUNE.extend[n]], builder: [HUT.x, TUNE.builder], folk: [camp.x, TUNE.invite], bow: [SHOPS[0].x, TROOPS.kip.cost], eye: [orb.x, EYE.cost], siege: [stand?.x]}[what] || []; }; // siege: nothing is missing, you see where it stands
function lead(what) {
  if (what === 'mate') { const far = Math.abs(p.x - mate.x); guide = {what, x: (p.x + mate.x) / 2, far: false, t: 0, go: 0.6, stay: 1.3, wide: far / 2 + 150, least: 1.15}; sfx.pick(); return; } // the way out waits for the musician: both of them in one picture
  const [x, cost] = wanted(what); if (x === undefined) return sfx.empty();
  const d = Math.abs(x - p.x), far = d > 800; guide = {what, x, cost, far, t: 0, go: far ? 0.32 : clamp(d / 800, 0.55, 0.9), stay: far ? 2 : 1.3, wide: what === 'hall' ? clamp(edge(1) + 60, 440, 640) : 330}; sfx.pick(); // wide: how much you see to each side of it. least: how far the eye steps back at the least, where it stands far back already
}
function stepHold(dt) {
  if (!held.has('KeyE') || awake()) { if (!hold.free) { tapped = now; sfx.empty(); } hold = null; return; }
  if ((hold.t += dt) >= TUNE.hold) { const what = hold.what; hold = null; if (pay && pay.coins.length < pay.cost) giveBack(); lead(what); }
}
function stepGuide(dt) {
  if (guide.what === 'siege' && stand) guide.x = stand.x; // for two the world goes on meanwhile, and it may be on its way
  const end = guide.go + guide.stay, last = end - (guide.far ? guide.go : 0) - 0.001; guide.t += dt; if (held.has('KeyE') && !guide.over) guide.t = Math.min(guide.t, last);
  if (guide.t >= end + guide.go) guide = null;
}
// Only in front of a building, or of a place where something is missing, never out on the road, at a tree or a chest (Arnaud, 2026-12-23).
const atBuilding = s => !!s && !awake() && !gate && !s.tree && !s.bag && !s.ware && (!!s.lock || inTown(s.x));
function use() {
  const s = spot(); if (!s?.act) { if (barred()) hold = {t: 0, what: 'mate', free: false}; else if (atBuilding(s)) hold = {t: 0, what: s.lock || 'hall', free: !s.lock}; return; }
  p.leave = -1; if (!s.cost) return s.act();
  if (atBuilding(s)) hold = {t: -0.25, what: s.need || 'hall', free: true}; // held on while paying: the coins come back and you see the fortress
  if (pay && !isPaid(s)) giveBack(); if (pay?.coins.length >= s.cost) return; // the last coin is on its way
  if (!run.coins) { sfx.short(); short = now; return; }
  pay ||= {x: s.x, label: s.label, cost: s.cost, who: s.who, coins: []}; run.coins--; pay.coins.push(0); sfx.coin(); // coins: how long ago each one left your hand
}
// Paying, as in Kingdom Two Crowns (Arnaud, 2026-12-23): one press of E is one coin. Each coin flies into a slot above the thing, and the thing is bought once all are full. Walk away before that and they come back to you.
let pay = null, short = -9;
const isPaid = s => s.act && (s.who ? s.who === pay.who : s.x === pay.x) && s.label === pay.label && s.cost === pay.cost;
const paying = () => awake() ? null : spots().find(s => isPaid(s) && Math.abs(p.x - s.x) < (s.reach || 28) + 16 && Math.abs(p.y - (s.y ?? standAt(s.x))) < 90);
function giveBack() { for (let i = 0; i < pay.coins.length; i++) coins.push({x: pay.x + (i % 10 - 4.5) * 6, y: standAt(pay.x) - 70, vx: (Math.random() - 0.5) * 60, vy: -60, age: 0, mine: true}); pay = null; }
function stepPay(dt) {
  if (!pay) return; for (let i = 0; i < pay.coins.length; i++) pay.coins[i] += dt;
  const s = paying(); if (!s) return giveBack();
  if (pay.coins.length >= pay.cost && pay.coins.at(-1) > TUNE.coinFly + 0.1) { pay = null; sfx.bought(); s.act(); }
}
const shops = () => SHOPS.filter(o => town.stage >= o.level && inTown(o.x));
function recruit(o, look = Math.floor(Math.random() * 8)) { // look: which of the eight faces, kept from the villager who takes the job
  enlist(o.kind, o.x, look); posts(); chord([523, 659, 784]); say(o.x, 262, `You recruited ${TROOPS[o.kind].name}`);
}
function enlist(kind, x, look) { const T = TROOPS[kind], u = {kind, look, x, y: GROUND_Y, side: 1, face: 1, hp: T.hp, max: T.hp, wait: 1, mode: 'go', t: 0, run: 0, hurt: 0, mend: 0, follow: false}; units.push(u); return u; }
// Archers stand on towers and on the front wall (Arnaud, 2026-12-23): as many on a wall as its level, twice as many on a tower.
// u.tower: the tower or wall where an archer has a place, u.seat: which one, u.row: 1 for the back row, u.lift: how high it stands now.
const onWall = t => t.line !== undefined, seatsOf = t => STAGES[t.stage].seats * (onWall(t) ? 1 : 2), deckOf = t => onWall(t) ? STAGES[t.stage].top || (LEVEL.camp?.deck ?? 41) : STAGES[t.stage].deck + 7, keeps = u => u.tower && !onWall(u.tower);
function seatAt(u) {
  const t = u.tower, n = seatsOf(t), high = onWall(t) && STAGES[t.stage].top ? LEVEL.tops : null, rows = !onWall(t) && n > 3 ? 2 : 1, cols = n / rows, gap = high ? high.gap : onWall(t) ? 15 : Math.min(15, 34 / cols); u.row = u.seat % rows;
  u.post = t.x - (onWall(t) && !STAGES[t.stage].top ? LEVEL.camp?.back ?? 24 : high?.back ?? 0) + ((cols - 1) / 2 - Math.floor(u.seat / rows)) * gap - (rows > 1 ? (u.row - 0.5) * gap * 0.5 : 0);
}
// Everyone who isn't following you takes a place: the outermost tower first, then the front wall, then the towers further in. The others stand behind the front wall.
function posts() {
  const home = units.filter(u => !u.follow && !u.duty && !u.crew && u.march === undefined && !TROOPS[u.kind].rides), had = new Map(units.map(u => [u, u.tower])), bows = home.filter(u => TROOPS[u.kind].seat); for (const u of units) u.tower = null;
  const line = front(1), safe = town.towers.filter(t => t.x <= (line || LINES[0])).sort((a, b) => b.x - a.x), wall = town.walls.find(w => w.hp > 0 && w.x === line); for (const t of town.towers) t.manned = 0; // no one stays in a tower outside the walls
  for (const t of [...safe.slice(0, 1), ...(wall ? [wall] : []), ...safe.slice(1)]) {
    const n = seatsOf(t), who = bows.filter(u => !u.tower).sort((a, b) => (had.get(b) === t) - (had.get(a) === t) || Math.abs(a.x - t.x) - Math.abs(b.x - t.x)).slice(0, n), taken = new Set(); t.manned = who.length;
    for (const u of who) { u.tower = t; if (had.get(u) === t && u.seat < n && !taken.has(u.seat)) taken.add(u.seat); else u.seat = -1; } // who has a place keeps it
    for (const u of who) { if (u.seat < 0) { u.seat = 0; while (taken.has(u.seat)) u.seat++; taken.add(u.seat); } seatAt(u); }
  }
  // At the front wall: knights just in front of it, shooters just behind it (Arnaud, 2026-12-23), in ranks of seven, so the last archer still reaches past it. rest: where a tired knight gets its breath back.
  const face = front(1) || 250, kind = u => TROOPS[u.kind].siege ? 'siege' : TROOPS[u.kind].melee ? 'melee' : 'bows', ranks = {melee: [], bows: [], siege: []};
  for (const u of home) if (!u.tower) ranks[kind(u)].push(u);
  ranks.melee.forEach((u, i) => { u.rest = face - 50 - i % 7 * 26; u.post = awake() ? u.rest : face + 52 + i % 7 * 24 + Math.floor(i / 7) % 3 * 9; }); ranks.bows.forEach((u, i) => { u.post = face - 60 - i % 7 * 26 - Math.floor(i / 7) % 3 * 9; });
  const deep = Math.min(5, ranks.bows.length) * 26; ranks.siege.forEach((u, i) => { u.post = face - 70 - deep - i % 3 * 42 - Math.floor(i / 3) % 3 * 14; if (way && Math.abs(u.post - way.x) < 62) u.post = way.x + 62 + i % 3 * 16; }); // the wide ballistas behind, still in reach of the wall
  for (const u of home) if (!u.tower) u.post = Math.max(60, u.post);
}
// Close to an open portal the archers stay behind the front wall and shoot over it; only the knights go out with you (Arnaud, 2026-12-30: "archer could stay behind wall if it's really close to portal").
const atPortal = () => { const r = nextRift(), line = front(1); return !!r && line > 0 && r.x - line < TUNE.stays; }, stays = u => !!TROOPS[u.kind].seat && atPortal();
// A night to hold the wall: a portal is still open, or some of the attackers are left. With every portal closed a night is like a day for the army (Arnaud, 2026-12-30: "during the night if there is no more portal, my army dont need to barricade behind wall").
const siegeNight = () => clock.part === 'night' && (!!nextRift() || clock.queue.length > 0 || mobs.some(m => (m.wave || m.raid) && !m.dead && m.mode !== 'flee'));
// The boss is your own fight: while it is awake the whole army steps back behind the last wall and guards the base (Arnaud, 2026-12-30: "make them step back", "they defend the base, they join me once i defeated it"). They never hurt it, they only made it flinch and got hurt. They still strike the monsters it calls once those come to the wall.
// The army needs no orders (Arnaud, 2026-12-23): archers in a tower stay there. Everyone else comes with you when you leave the base by day, and goes back to the front wall when you are in it, or on a night of attack.
function stepArmy() {
  const duel = awake(), out = !duel && !siegeNight() && p.x > edge(1) + (town.out ? -20 : 30), held = atPortal(); if (out === !!town.out && held === !!town.held && duel === !!town.duel) return;
  town.out = out; town.held = held; if (duel && !town.duel) for (const m of mobs) if (!m.elite) m.mode = 'flee'; /* whoever roams there runs from the boss: without the army they came at you at once, together with it */ town.duel = duel; for (const u of units) { if (u.duty) u.duty.back = !out || u.duty.back; u.follow = out && !keeps(u) && !stays(u) && !u.duty && !u.crew && u.march === undefined; } posts();
}
/* By day (Arnaud, 2026-12-23: "in day my knight and archer should hunt for animals and defend the lumberjack"):
   whoever works outside the walls gets a knight and an archer, who go ahead and clear the way. The others at home, and all but one archer of each tower, hunt.
   u.duty: {f} guards this builder, {a} hunts this animal. */
let dutyAt = 0;
const busy = () => clock.part === 'day' && clock.t < TUNE.day - TUNE.duty.back && !awake() && !gate && !mobs.some(m => m.raid && !m.dead);
const offDuty = u => { u.follow = !!town.out && !u.duty.back && !stays(u); u.duty = null; }; // back: its place is in a tower
function stepDuty(dt) {
  for (const u of [...units]) if (u.crew && Math.abs(u.x - u.crew.x) < 12) { units.splice(units.indexOf(u), 1); recruit(u.crew, u.look); units.at(-1).coins = u.coins || 0; }
  if ((dutyAt -= dt) > 0) return; dutyAt = 0.4; let changed = false; const day = busy();
  for (const u of units) if (u.duty) { const {f, a} = u.duty; if (!day || u.hp <= (TROOPS[u.kind].tired || 0) || (f ? !f.out || !folk.includes(f) || stays(u) && f.out > front(1) : a.dead || a.away || Math.abs(a.x - u.x) > 900)) { offDuty(u); changed = true; } }
  if (changed) posts(); if (!day) return;
  const free = bow => units.filter(u => { const T = TROOPS[u.kind]; return !T.rides && !u.duty && !u.crew && !u.tired && u.hp > (T.tired || 0) && (!keeps(u) || u.tower.manned > 1) && (bow === undefined || !T.melee === bow); });
  const give = (u, duty) => { duty.back = !!keeps(u); u.duty = duty; u.follow = false; posts(); }, close = x => (a, b) => Math.abs(a.x - x) - Math.abs(b.x - x);
  for (const f of folk) if (f.out) {
    const with_ = units.filter(u => u.duty?.f === f), most = town.out ? 1 : TUNE.duty.guards; if (with_.length >= most) continue;
    const bow = !with_.some(u => !TROOPS[u.kind].melee), can = bow => free(bow).filter(u => !(stays(u) && f.out > front(1))).sort(close(f.x))[0], u = can(with_.length ? bow : false) || can(); if (u) give(u, {f});
  }
  let hunting = units.filter(u => u.duty?.a).length;
  for (const a of [...beasts].sort((a, b) => a.x - b.x)) {
    if (hunting >= TUNE.duty.hunters) break; if (a.dead || a.away || a.x > edge(1) + TUNE.duty.far || units.some(u => u.duty?.a === a) || mobs.some(m => Math.abs(m.x - a.x) < 240 || m.x > edge(1) && m.x < a.x)) continue;
    const u = free().filter(u => !u.follow).sort(close(a.x))[0]; if (!u) break; give(u, {a}); hunting++;
  }
}
/* Animals: they graze, look up when somebody comes near, and run. */
let beasts = [], beastsAt = 0;
const noBeast = x => LEVEL.quiet.find(([a, b]) => x > a && x < b); // no animals there: they only run through
function stepBeasts(dt) {
  const last = nextRift() ? nextRift().x - 300 : ARENA - 560, first = edge(1) + 180;
  if ((beastsAt -= dt) <= 0) { beastsAt = TUNE.animalEvery; if (clock.part === 'day' && clock.t < TUNE.day - 20 && beasts.length < TUNE.animals && last > first) for (let i = 0; i < 12; i++) {
    const x = first + Math.random() * Math.min(last - first, TUNE.duty.far); if (noBeast(x) || Math.abs(x - p.x) < 380 || mobs.some(m => Math.abs(m.x - x) < 200) || beasts.some(b => Math.abs(b.x - x) < 110)) continue;
    const kind = Math.random() < 0.6 ? 'hare' : 'deer'; beasts.push({kind, x, y: floorAt(x), vx: 0, hp: BEASTS[kind].hp, mode: 'graze', t: 2 + Math.random() * 4, face: Math.random() < 0.5 ? 1 : -1, run: 0, dir: 1, away: 0, dead: 0, seed: Math.random(), flash: 0}); break;
  } }
  for (const a of beasts) {
    const B = BEASTS[a.kind]; a.t -= dt; a.vx = 0; a.flash = Math.max(0, a.flash - dt);
    if (a.dead) { a.dead += dt; continue; } if (a.away || clock.part !== 'day') { a.away += dt; a.mode = 'walk'; a.run += dt * B.walk; if (a.wet) a.x += a.face * B.walk * dt; continue; } a.wet = !!LEVEL.wet && a.x > LEVEL.wet[0] && a.x < LEVEL.wet[1]; // at dusk they leave for the woods
    let foe = null, d = 1e9; for (const o of [...heroes(), ...units.filter(u => !(u.lift > 9)), ...folk.filter(f => !f.inside), ...mobs]) { const n = Math.abs(o.x - a.x); if (n < d) { d = n; foe = o; } }
    if (d < B.scare && a.mode !== 'run') { a.mode = 'run'; a.dir = Math.sign(a.x - foe.x) || 1; a.t = 2.2; }
    if (a.mode === 'run') {
      if (a.x < first && a.dir < 0 || a.x > last + 200 && a.dir > 0) a.dir *= -1; a.face = a.dir; a.vx = a.dir * B.run; if (a.t <= 0) { if (noBeast(a.x)) a.t = 0.4; else if (d > B.scare * 1.6) { a.mode = 'alert'; a.t = 1.6; } else { a.t = 0.8; if (d > 40) a.dir = Math.sign(a.x - foe.x) || a.dir; } }
    } else if (d < B.scare * 1.7) { a.mode = 'alert'; a.t = 1; a.face = Math.sign(foe.x - a.x) || a.face; }
    else if (noBeast(a.x + a.face * 12) && a.mode === 'walk' || noBeast(a.x)) { const q = noBeast(a.x + a.face * 12) || noBeast(a.x); a.face = a.x < (q[0] + q[1]) / 2 ? -1 : 1; a.mode = 'walk'; a.t = 2; a.vx = a.face * B.walk; }
    else if (a.mode === 'walk') { a.vx = a.face * B.walk; if (a.t <= 0 || a.x < first || a.x > last) { if (a.x < first) a.face = 1; if (a.x > last) a.face = -1; a.mode = 'graze'; a.t = 3 + Math.random() * 6; } }
    else if (a.t <= 0) { if (a.mode === 'graze' && Math.random() < 0.6) { a.mode = 'walk'; a.t = 1.5 + Math.random() * 2; a.face = Math.random() < 0.5 ? 1 : -1; } else { a.mode = a.mode === 'graze' ? 'alert' : 'graze'; a.t = 1.5 + Math.random() * 4; } }
    a.x += a.vx * dt; a.y = floorAt(a.x); a.run += Math.abs(a.vx) * dt;
  }
  beasts = beasts.filter(a => a.dead < 4 && a.away < 8);
}
function hurtBeast(a, n, by) {
  if (a.dead) return; a.hp -= n; a.flash = 0.12; burst(a.x, middle(a), ['#fff', '#e8d3a8'], 5, 70); if (near(a.x)) sfx.knock();
  if (a.hp > 0) { a.mode = 'run'; a.t = 2; return; }
  a.dead = 0.001; a.mode = 'fall'; const gold = BEASTS[a.kind].coins; dropCoins(a.x, middle(a), units.includes(by) ? earn(by, gold) : gold);
}
const cottageSpots = () => COTTAGES.filter(([x]) => inTown(x) && x < front(1) && !town.cottages.some(c => c.x === x));
const towerSpots = () => TOWERS.filter((_, i) => i < town.walls.length).filter(x => !town.towers.some(t => t.x === x));
function extendTown(n) {
  const before = shops(); town.walls.push(newWall(n, 0)); buildLand(); for (const o of shops()) if (!before.includes(o)) say(p.x, p.y - 72, `New building: ${o.name}`, '#ffd766'); posts(); sfx.build(); say(p.x, p.y - 54, 'Your town grows', '#ffd766'); burst(LINES[n], 280, ['#ffd766', '#fff', '#c98d45'], 30, 180);
}
function raiseTown() {
  cheer(); town.from = town.stage; town.stage++; town.build = 4; sfx.build();
  const S = STAGES[town.stage], shop = SHOPS.find(o => o.level === town.stage); town.hall = {hp: S.hall, max: S.hall, hit: 0};
  say(p.x, p.y - 72, `Unlocked: ${S.walls} and ${S.tower}s`, '#ffd766'); if (shop) say(p.x, p.y - 56, inTown(shop.x) ? `New building: ${shop.name}` : `${shop.name}: extend your wall to make room`, '#ffd766');
}
// The door of a wall opens for you and your people: when someone walks towards it, or stands in it. Enemies never get through a standing wall.
function openDoors() {
  for (const w of town.walls) {
    if (w.hp <= 0) { w.open = false; continue; }
    const comes = (x, go, far) => Math.abs(x - w.x) < 24 || Math.abs(x - w.x) < far && go * (w.x - x) > 0; let who = null;
    const her = heroes().find(q => q.y > GROUND_Y - 70 && comes(q.x, Math.abs(q.vx) > 20 ? q.vx : 0, 90)); if (her) who = her; else who = [...units, ...folk].find(u => !(u.lift > 9) && comes(u.x, u.mode === 'go' ? u.face : 0, 52));
    if (!who && stand?.road && stand.clip !== 'unpack' && (comes(stand.x, stand.back ? -1 : 1, 120) || Math.abs(stand.x - w.x) < 76)) who = stand; // the catapult passes
    if (who && !w.open) w.way = who.x < w.x ? 1 : -1; w.open = !!who;
  }
}
function rebuildWall(w) { // it stands again half strong, the builders mend the rest for free
  w.hp = Math.ceil(w.max / 2); w.from = w.stage; w.raised = 0; w.calm = 0; buildLand(); posts(); sfx.build(); burst(w.x, 280, ['#ffd766', '#fff', '#c98d45'], 26, 150); say(w.x, 214, 'The wall stands again', '#ffd766');
}
function raiseWall(w) { // one wall at a time, like the towers
  w.from = w.stage; w.stage++; w.raised = 0; w.hp = w.max = wallHp(w.stage); buildLand(); posts(); sfx.build(); burst(w.x, 270, ['#ffd766', '#fff'], 24);
}

/* ---------- player actions ---------- */
function dodge(dir) {
  if (p.dodgeWait > 0 || p.thrown > 0 || (!p.ground && p.airDodge < 1)) return;
  if (!p.ground) p.airDodge--;
  p.dodge = TUNE.dodgeTime + K.dodge; p.safe = TUNE.dodgeSafe + K.dodge; p.dodgeWait = p.dodge + TUNE.dodgeCooldown - K.dodgeWait; p.rammed = new Set();
  p.dodgeDir = p.face = dir; p.catching = 0; sfx.dodge(); burst(p.x, p.y - 4, ['#fff', '#dff3d0'], 6, 60);
}
function press(code) {
  if (trip) return;
  if (guide) { guide.over = true; guide.t = Math.max(guide.t, guide.go + guide.stay); return; }
  if (code === 'KeyA' || code === 'KeyD') {
    if (p.tapKey === code && now - p.tapAt < TUNE.doubleTap) { dodge(code === 'KeyA' ? -1 : 1); p.tapKey = ''; }
    else { p.tapKey = code; p.tapAt = now; }
  } else p.tapKey = '';
  if (code === 'KeyE') use();
  if (code === 'Space') dodge(held.has('KeyA') ? -1 : held.has('KeyD') ? 1 : p.face);
  if (code === 'KeyW') p.buffer = TUNE.jumpBuffer;
  if (code === 'KeyS') {
    if (now - p.downAt < TUNE.doubleTap && p.ground) p.drop = 0.18;
    p.downAt = now;
    if (p.catching <= 0 && p.missed <= 0 && p.dodge <= 0) { p.catching = TUNE.catchTime + K.catchTime; sfx.swish(); }
  }
  if (code.startsWith('Arrow')) {
    p.aim ||= {wait: TUNE.diagonalWait, x: 0, y: 0};
    // Keys already held count too, so holding up and tapping right shoots diagonally.
    if (!p.aim.x) p.aim.x = held.has('ArrowRight') - held.has('ArrowLeft');
    if (!p.aim.y) p.aim.y = held.has('ArrowDown') - held.has('ArrowUp');
    if (code === 'ArrowLeft') p.aim.x = -1; if (code === 'ArrowRight') p.aim.x = 1;
    if (code === 'ArrowUp') p.aim.y = -1; if (code === 'ArrowDown') p.aim.y = 1;
  }
}
function shoot({x, y}) {
  if (x) p.face = x;
  if (p.cooldown > 0) return;
  if (!p.arrows) { sfx.empty(); say(p.x, p.y - 50, 'No arrows'); return; }
  const l = Math.hypot(x, y); x /= l; y /= l;
  p.arrows--; p.pose = 0.21; p.poseDir = [x, y]; p.cooldown = K.cooldown;
  const v = TUNE.arrowSpeed * K.speed, go = (a, ghost) => arrows.push({x: p.x + x * 8, y: p.y - 20 + y * 8, vx: Math.cos(a) * v, vy: Math.sin(a) * v, a, age: 0, mode: 'fly', pierce: K.pierce, struck: new Set(), ghost});
  const a = Math.atan2(y, x); go(a); if (K.twin) go(a - 0.13 * (x < 0 ? -1 : 1), true);
  sfx.shoot();
}
function hurtPlayer(from, by) {
  if (p.safe > 0 || p.hurt > 0 || state !== 'play' || bossFell() && (!gate || boss.crumble > 0 && !gate.open) /* nobody is hurt while the beaten boss turns into the way out */) return false;
  window.feel?.('hurt'); p.hurt = 1; p.vx = Math.sign(p.x - from || 1) * 190; p.vy = -170; p.dodge = 0; p.jumps = Math.max(p.jumps, 1); hit(0.09, 5); // a second jump pressed at the moment of the hit isn't lost
  if (K.thunder) for (const m of [...mobs]) if (Math.hypot(m.x - p.x, m.y - p.y) < K.thunder) { damage(m, 1, p.x); m.mode = 'stun'; m.t = 1; m.vx = Math.sign(m.x - p.x) * 220; m.vy = -160; }
  if (p.shield) { p.shield = false; sfx.block(); say(p.x, p.y - 50, 'Blocked', '#ffd766'); return true; }
  p.hp--; sfx.hurt(); burst(p.x, p.y - 20, ['#ff7a5c', '#fff'], 14);
  if (p.hp <= 0) lose('You died');
  return true;
}
function lose(title) {
  state = 'dead';
  const c = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  panel(title, `${awake() || boss.mode === 'fallen' ? `${LEVEL.boss} was in phase ${boss.phase} of 3.` : `You reached ${clock.part === 'day' ? 'day' : 'night'} ${clock.day}.`} ${c(stats.kills, 'enemy').replace('enemys', 'enemies')} beaten, ${c(stats.caught, 'shot')} caught. The floor starts again on day 1${came ? `, without the army${came.kit && Object.keys(came.kit.gear).length ? ' and the gear' : ''} you came with` : ''}.`, 'Try again');
  came = null; // losing puts the days back to 1 (march.js)
}

/* ---------- movement ---------- */
// Moves a body and lands it on ledges, which can be jumped through from below.
function fall(b, dt, half, small) { // small things (coins, loot) don't stay on top of a wall, out of reach
  const before = b.y, stood = b.ground && b.on === GROUND;
  b.x = clamp(b.x + b.vx * dt, LEFT + half, WORLD.max - half); b.y += b.vy * dt; b.ground = false; b.on = null; if (gate?.firm) stairsStop(b, half, before);
  if (b.vy < 0) return;
  if (LEVEL.floor) { const y = standAt(b.x, b); if (b.y >= y || stood && y - b.y < 7) { b.y = y; b.vy = 0; b.ground = true; b.on = GROUND; } } // on ground that slopes she stays on it going down too
  for (const l of b === p ? [...land, ...footholds()] : land) if (!(LEVEL.floor && l === GROUND) && !(small && l.wall) && before <= l.y + 0.01 && b.y >= l.y && b.x > l.x - half && b.x < l.x + l.w + half && (l.solid || !(b.drop > 0))) {
    b.y = l.y; b.vy = 0; b.ground = true; b.on = l; return;
  }
}
// The stairs to the castle are solid stone (Arnaud, 2026-12-24: "why do i traverse wall here after boss"): you only get up by jumping from step to step. feet: how high it was a moment ago.
function stairsStop(b, half, feet) {
  if (b === p && gate.lift) return; const last = gate.steps.at(-1), end = last.x + last.w - half, s = gate.steps.find(s => feet > s.y + 0.5);
  if (b === p && b.x > end) { b.x = end; b.vx = Math.min(0, b.vx); } // nobody falls down behind the gate
  if (s && b.x > s.x - half && b.x < end) { b.x = s.x - half; b.vx = Math.min(0, b.vx); }
}
// Where the boss had no room to fall away from her, the stairs grow under her feet and lift her up.
function liftUp(dt) {
  const s = gate.steps.findLast(s => p.x > s.x - 5) || gate.steps[0]; p.vx = p.vy = p.dodge = 0;
  if (p.y <= s.y) gate.lift = false; else { p.y = Math.max(s.y, p.y - 200 * dt); p.ground = true; }
}
function stepPlayer(dt) {
  dt *= eliteTime(p.x);
  for (const k of ['coyote', 'buffer', 'dodge', 'safe', 'dodgeWait', 'drop', 'missed', 'hurt', 'pose', 'flip', 'thrown', 'cooldown']) p[k] = Math.max(0, p[k] - dt);
  if (p.catching > 0 && (p.catching -= dt) <= 0) p.missed = TUNE.catchMiss;
  const dir = held.has('KeyD') - held.has('KeyA');
  // Crossing open land with nothing around turns the run into a sprint.
  const quiet = !mobs.some(m => Math.abs(m.x - p.x) < 330) && !awake();
  p.running = dir && dir === p.runDir && quiet && p.pose <= 0 ? p.running + dt : 0; p.runDir = dir;
  if (p.dodge > 0) {
    p.vx = p.dodgeDir * TUNE.dodgeSpeed; p.vy = 0;
    if (K.ram) for (const m of [...mobs]) if (!p.rammed.has(m) && Math.abs(m.x - p.x) < MOBS[m.kind].hw + 12 && Math.abs(m.y - p.y) < 40) { p.rammed.add(m); damage(m, K.ram, p.x); }
  } else {
    const top = (p.running > TUNE.sprintAfter ? TUNE.sprint : TUNE.runSpeed) * K.run * (p.missed > 0 ? 0.45 : 1);
    if (p.thrown <= 0) p.vx = toward(p.vx, dir * top, (p.ground ? TUNE.runAccel : TUNE.airAccel) * dt);
    p.vy = Math.min(TUNE.maxFall, p.vy + TUNE.gravity * dt);
    if (dir && p.pose <= 0) p.face = dir;
  }
  if (p.buffer > 0 && p.dodge <= 0) {
    if (p.coyote > 0) { p.vy = -TUNE.jump; p.buffer = p.coyote = 0; sfx.jump(); }
    else if (p.jumps > 0) { p.jumps--; p.flip = 0.35; p.vy = -TUNE.doubleJump; p.buffer = 0; sfx.jump(); burst(p.x, p.y, ['#fff', '#bdf0ff'], 8, 70); }
  }
  if (!held.has('KeyW') && p.vy < -TUNE.jumpCut && !p.bounce) p.vy = -TUNE.jumpCut;
  if (p.vy >= 0) p.bounce = false;
  if (gate?.lift) liftUp(dt); else { const wind = eliteWind(p.x); p.vx += wind; fall(p, dt, 5); p.vx -= wind; }
  LEVEL.player?.(dt); stepLeave(dt);
  // An open rift is a wall for everyone on your side.
  for (const r of rifts) if (r.open && Math.abs(p.x) > Math.abs(r.x) - 34 && p.x * r.x > 0) { p.x = r.x - Math.sign(r.x) * 34; p.vx = 0; if (now - (r.told || -9) > 4) { r.told = now; say(r.x, 206, 'Close the rift to pass', '#cf9bff'); } }
  if (p.ground) { p.coyote = TUNE.coyote; p.jumps = 1 + K.jumps; p.airDodge = 1 + K.airDodges; p.run += Math.abs(p.vx) * dt; }
  if (p.aim && !(p.cooldown > 0 && p.cooldown < 0.15) && ((p.aim.wait -= dt) <= 0 || (p.aim.x && p.aim.y))) { const a = p.aim; p.aim = null; shoot(a); }
  // Arrows are never lost for good: a used one grows back after a while.
  const owned = p.arrows + arrows.filter(a => !a.ghost && a.mode !== 'held' && mine(a)).length;
  if (owned < K.quiver && (p.regrow += dt) > (K.regrow || 3)) { p.regrow = 0; p.arrows++; } else if (K.regrow && p.arrows < K.quiver && (p.regrow += dt) > K.regrow) { p.regrow = 0; p.arrows++; }
}

/* ---------- arrows and shots ---------- */
const kindOf = m => MOBS[m.kind] || BEASTS[m.kind];
const middle = m => m.y - kindOf(m).h / 2;
const touches = (m, x, y, r = 0) => !m.under && !LEVEL.hidden?.(m) && Math.abs(x - m.x) < kindOf(m).hw + r && y > m.y - kindOf(m).h - r && y < m.y + r;
const inside = (x, y) => LEVEL.floor && y > floorAt(x) ? {y: floorAt(x)} : land.find(l => !(LEVEL.floor && l === GROUND) && !l.wall && x > l.x && x < l.x + l.w && y > l.y && (l.stair || y < l.y + l.h));
const shielded = (m, vx, vy) => LEVEL.shielded ? LEVEL.shielded(m, vx, vy) : MOBS[m.kind].shield && !['warn', 'act', 'stun'].includes(m.mode) && vx * m.face < 0 && Math.abs(vy) < Math.abs(vx) * 0.9;
function comeBack(a) { if (a.ghost) a.gone = true; else { a.mode = 'home'; a.age = 0; } }
// Every arrow that lies, hangs or sticks between her feet and the top of her head is hers when she touches it, also in a full quiver or in the boss (Arnaud, 24 December 2026). In the boss only while she stands on the ground: higher up they are her steps.
const SHAFT = 30; // a.x, a.y is the tip; the arrow is drawn this far back from it. Any part of it will do.
function pickUp(a) {
  const k = clamp(((a.x - p.x) * Math.cos(a.a) + (a.y - p.y + 20) * Math.sin(a.a)), 0, SHAFT), x = a.x - Math.cos(a.a) * k, y = a.y - Math.sin(a.a) * k;
  if (a.ghost || a.age < 0.15 || Math.abs(x - p.x) > 17 + K.pick || y < p.y - 46 - K.pick || y > p.y + 10 + K.pick || a.mode === 'planted' && !(p.ground && !p.on?.boss && a.age > 2.5 && a.y > p.y - 40)) return false; // an arrow in the boss is your step: it stays, also right above your head (Arnaud, 2026-12-25: "my arrow disappear from boss"), unless it stuck too low to be one
  a.gone = true; p.arrows++; sfx.pick(); return true;
}
// Some enemies see your arrow coming: they hop over it, or catch it. Decided once for each arrow, and an enemy manages it only once.
function trick(a, m) {
  const k = MOBS[m.kind].trick; if (!k || m.tricked || m.saw === a || a.struck.has(m) || !['walk', 'rest'].includes(m.mode)) return;
  const dx = m.x - a.x, dy = middle(m) - a.y; if (dx * a.vx <= 0 || Math.abs(dx) > 115 || Math.abs(dx) < 50 || Math.abs(dy) > 40 || Math.abs(a.vy) > Math.abs(a.vx)) return;
  m.saw = a; const r = Math.random(); if (r > k.dodge + (k.catch || 0)) return; m.tricked = true;
  if (r > k.dodge) { m.catches = a; m.face = -Math.sign(a.vx) || m.face; return; }
  a.struck.add(m); m.hop = now; if (MOBS[m.kind].flies) m.vy = dy > 0 ? 230 : -230; else { m.vy = -330; m.mode = 'rest'; m.t = 0.45; } burst(m.x, m.y - 2, ['#fff', '#d9c08a'], 5, 70);
}
// No arrow is ever lost (Arnaud, 2026-12-24: after 15 s, in "every level"): 15 s after it left the bow it flies back to her, wherever it is, and 6 s later it is in the quiver. The steps she shoots into the boss stay as long as they hold.
function arrowsBack(dt) {
  for (const a of arrows) {
    if (a.ghost || a.gone) continue; own(a); a.out = (a.out || 0) + dt; if (a.mode === 'planted' || a.out < TUNE.arrowStays || LEVEL.keeps?.(a)) continue;
    if (a.mode !== 'home') { if (a.mode === 'held') { if (a.by?.holds === a) a.by.holds = null; if (p.arrows >= K.quiver) { a.gone = true; continue; } } comeBack(a); } // a new one has already grown for the one a monster holds
    a.late = (a.late || 0) + dt; if (a.late > TUNE.arrowHome) { a.gone = true; p.arrows++; }
  }
  own();
}
function stepArrows(all) {
  arrowsBack(all);
  for (const a of arrows) {
    const dt = all * eliteTime(a.x); own(a); a.age += dt; if (LEVEL.arrow?.(a, dt)) continue;
    if (a.mode === 'held') { const m = a.by; if (mobs.includes(m)) { a.x = m.x + m.face * 13; a.y = m.y - 44; a.a = -Math.PI / 2 + m.face * 0.5; } else { a.mode = 'loose'; a.vx = 0; a.vy = -140; a.age = 0; } continue; } // it drops your arrow when you beat it
    if (a.mode === 'fly') {
      if (!a.ghost) for (const m of mobs) trick(a, m);
      let best = TUNE.assistRange, turn = 0; const dir = Math.atan2(a.vy, a.vx), wide = K.seek ? 1.2 : TUNE.assistAngle + K.assist;
      for (const m of mobs) {
        if (a.struck.has(m) || LEVEL.unbent?.(a, m)) continue;
        const to = Math.atan2(middle(m) - a.y, m.x - a.x), d = Math.hypot(m.x - a.x, middle(m) - a.y), off = Math.atan2(Math.sin(to - dir), Math.cos(to - dir));
        if (d < best && Math.abs(off) < wide) { best = d; turn = off; }
      }
      if (turn && !a.lift && !a.fell && !LEVEL.steady?.(a)) {
        const t = K.seek || TUNE.assistTurn + K.assist * 3, n = dir + clamp(turn, -t * dt, t * dt), s = Math.hypot(a.vx, a.vy);
        a.vx = Math.cos(n) * s; a.vy = Math.sin(n) * s;
      }
      if (!LEVEL.fly?.(a, dt)) { a.vy += (a.age > 0.25 + (K.flat || 0) ? 500 : 0) * dt; a.x += a.vx * dt; a.y += a.vy * dt; a.a = Math.atan2(a.vy, a.vx); } if (a.gone || a.mode !== 'fly' || LEVEL.lands?.(a)) continue;
      if (!turn && !K.seek) { const b = beasts.find(b => !b.dead && !b.away && !a.struck.has(b) && (b.x - a.x) * a.vx > 0 && Math.abs(b.x - a.x) < 95 && a.y > b.y - BEASTS[b.kind].top - 6 && a.y < b.y - BEASTS[b.kind].h * 0.7); if (b) a.y = Math.min(b.y - BEASTS[b.kind].h * 0.7, a.y + 75 * dt); } // it dips a little into a small animal, so you see it hit
      const m = mobs.find(m => !a.struck.has(m) && touches(m, a.x, a.y, 3));
      if (m) {
        if (m.catches === a) { a.mode = 'held'; a.by = m; m.catches = null; m.holds = a; m.mode = 'rest'; m.t = 0.6; m.vx = 0; say(m.x, m.y - 56, 'Caught it!', '#ffb0a0'); burst(a.x, a.y, ['#fff', '#ffd766'], 7, 70); continue; }
        if (shielded(m, a.vx, a.vy)) { sfx.block(); say(a.x, a.y - 12, 'Blocked'); burst(a.x, a.y, ['#fff', '#c9b28a'], 5, 60); if (a.ghost) { a.gone = true; continue; } a.mode = 'loose'; a.vx *= -0.15; a.vy = -110; continue; }
        a.struck.add(m); damage(m, K.dmg * (a.fell || a.power || 1), a.x - a.vx, true); if (K.blast) blast(a, m);
        if (a.pierce-- > 0) continue;
        if (K.back) comeBack(a); else a.gone = true; // an arrow that hits is used up (Arnaud, 2026-12-23)
        continue;
      }
      const q = beasts.find(b => !b.dead && !b.away && !a.struck.has(b) && Math.abs(a.x - b.x) < BEASTS[b.kind].hw + 4 && a.y > b.y - BEASTS[b.kind].top && a.y < b.y + 6); if (q) { a.struck.add(q); hurtBeast(q, K.dmg); if (a.pierce-- > 0) continue; if (K.back) comeBack(a); else a.gone = true; continue; }
      const r = rifts.find(r => r.open && Math.hypot(a.x - r.x, a.y - (floorAt(r.x) - 44)) < 34);
      if (r) { hitRift(r); if (a.ghost) a.gone = true; else { a.mode = 'loose'; a.vx = -Math.sign(r.x) * 60; a.vy = -140; } continue; }
      if (arrowMeetsBoss(a)) continue;
      const l = inside(a.x, a.y);
      if (l || a.x < LEFT + 5 || a.x > WORLD.max - 5) {
        if (a.ghost) { a.gone = true; continue; }
        if (K.blast) blast(a);
        a.x = clamp(a.x, LEFT + 5, WORLD.max - 5); a.mode = 'stuck'; a.age = 0;
        a.rests = !!l && a.vy > 0 && a.y - l.y < 8; if (!l) { a.mode = 'loose'; a.vx = a.vy = 0; } /* the end of the world can't be seen: nothing hangs there, it drops */ // on top of a ledge; otherwise it drops loose after a while
      }
    } else if (a.mode === 'home') {
      const dx = p.x - a.x, dy = p.y - 20 - a.y, d = Math.hypot(dx, dy) || 1, v = 520; a.x += dx / d * v * dt; a.y += dy / d * v * dt; a.a = Math.atan2(dy, dx);
      if (d < 14) { a.gone = true; p.arrows++; sfx.pick(); }
      continue;
    } else if (a.mode === 'loose') {
      a.vy = Math.min(300, a.vy + 700 * dt); a.a += 9 * dt; fall(a, dt, 0);
      if (a.ground) { a.mode = 'stuck'; a.age = 0; a.rests = true; a.a = 0.12; a.y -= 2; }
    } else if (a.mode === 'planted') {
      if (pickUp(a)) continue; if (a.age > a.hold) { a.mode = 'loose'; a.vx = 0; a.vy = 0; }
      continue;
    } else if (!a.rests && a.age > 2.5) { a.mode = 'loose'; a.vx = 0; a.vy = 0; a.y += inside(a.x, a.y) ? 12 : 0; }
    // Missed arrows wait on the ground for you, then fly back by themselves (see arrowsBack for all others).
    if (a.mode === 'stuck' && (K.back || K.recall) && a.age > (K.back ? 0.2 : 1.5)) { comeBack(a); continue; }
    if (a.mode !== 'fly') pickUp(a);
  }
  own(); arrows = arrows.filter(a => !a.gone);
  const reach = TUNE.catchReach + K.catchReach;
  for (const s of shots) {
    const dt = all * eliteTime(s.x); s.age = (s.age || 0) + dt; if (!LEVEL.shot?.(s, dt)) { s.vy += (s.g || 0) * dt; s.x += s.vx * dt; s.y += s.vy * dt; if (s.g) s.a = Math.atan2(s.vy, s.vx); } if (s.gone) continue;
    if (s.ally) {
      const m = mobs.find(m => touches(m, s.x, s.y, s.pierce ? (s.g ? 16 : 9) : s.g ? 6 : 4) && !s.pierce?.includes(m));
      if (s.hunts && !s.hunts.dead && touches(s.hunts, s.x, s.y, 7)) { s.gone = true; hurtBeast(s.hunts, s.dmg, s.by); }
      else if (m) { if (s.pierce) s.pierce.push(m); else s.gone = true; if (shielded(m, s.vx, s.vy) && s.dmg < 3) sfx.block(); else damage(m, s.dmg, s.x - s.vx, false, s.by); }
      else if (rifts.some(r => r.open && Math.hypot(s.x - r.x, s.y - (floorAt(r.x) - 44)) < 30 && (hitRift(r), true))) s.gone = true;
      else if (awake() && Math.abs(s.x - boss.x) < GOLEM.half && s.y > boss.y - GOLEM.top) { s.gone = true; boss.flinch = TUNE.boss.flinch * (s.pierce ? 3 : 1); burst(s.x, s.y, ['#fff', '#c9c2cf'], 5, 60); }
      if (s.age > 2 || inside(s.x, s.y)) s.gone = true;
      continue;
    }
    if (p.catching > 0 && Math.hypot(s.x - p.x, s.y - (p.y - 19)) < reach) { s.gone = true; caught(s); continue; }
    const w = !s.up && town.walls.find(w => w.hp > 0 && Math.abs(s.x - w.x) < 14 && s.y > GROUND_Y - wallTop(w));
    if (w) { s.gone = true; if (s.wall) hurtWall(w, s.wall); burst(s.x, s.y, ['#c98d45', '#fff'], 6, 70); if (near(s.x)) sfx.block(); continue; } // a standing wall stops their arrows
    if (Math.abs(s.x - p.x) < 9 && s.y > p.y - 36 && s.y < p.y && hurtPlayer(s.x - s.vx)) s.gone = true;
    else { const u = (s.up ? bows() : targets()).find(u => Math.abs(s.x - u.x) < 9 && s.y > u.y - 34 && s.y < u.y); if (u) { if (TROOPS[u.kind]?.melee && s.vx * u.face < 0) { burst(s.x, s.y, ['#fff', '#c9b28a'], 5, 60); if (near(u.x) && now > (boss.rang || 0)) { boss.rang = now + 0.9; sfx.block(); } } else hurtUnit(u); s.gone = true; } }
    if (s.age > 3 || inside(s.x, s.y)) { s.gone = true; if (Math.abs(s.x) < 80) hurtHall(1); burst(s.x, s.y, ['#c9b28a'], 4, 50); }
  }
  shots = shots.filter(s => !s.gone);
  for (const e of embers) {
    const dt = all * eliteTime(e.x); e.vy += 420 * dt; e.x += e.vx * dt; e.y += e.vy * dt;
    if (p.catching > 0 && Math.hypot(e.x - p.x, e.y - (p.y - 19)) < reach + 6) { e.gone = true; caught(e); continue; }
    if (Math.hypot(e.x - p.x, e.y - (p.y - 19)) < 17 && hurtPlayer(e.x - e.vx)) e.gone = true;
    const w = town.walls.find(w => w.hp > 0 && Math.abs(e.x - w.x) < 24 && e.y > GROUND_Y - wallTop(w) && Math.sign(e.vx) !== w.side);
    if (w) { hurtWall(w, LEVEL.ember ?? 3); e.gone = true; const on = units.filter(u => u.tower === w && u.lift > 9); if (on.length) hurtUnit(pick(on)); } // its seeds burst among the archers on the wall
    if (!e.gone && e.y > standAt(e.x) - 4) { e.gone = true; for (const u of targets()) if (Math.abs(u.x - e.x) < 20) hurtUnit(u); if (Math.abs(e.x) < 84) hurtHall(2); }
    if (e.gone) { burst(e.x, e.y, ['#ff4f8b', '#ffd766', '#5a3b3b'], 14, 120); if (near(e.x)) sfx.wall(); }
  }
  embers = embers.filter(e => !e.gone);
}
function caught(s) {
  window.feel?.('parry'); p.catching = 0; p.arrows = Math.min(K.quiver + 3, p.arrows + (K.catch2 ? 2 : 1)); stats.caught++;
  sfx.caught(); hit(0.07, 0); burst(s.x, s.y, ['#ffd766', '#fff'], 12); say(p.x, p.y - 50, 'Caught!', '#ffd766');
  if (K.reflect) { const d = Math.hypot(s.vx, s.vy); shots.push({x: s.x, y: s.y, vx: -s.vx / d * 480, vy: Math.min(0, -s.vy / d * 480), a: Math.atan2(-s.vy, -s.vx), ally: true, dmg: 3}); }
}
function blast(a, first) {
  burst(a.x, a.y, ['#cf9bff', '#fff', '#7cc4ff'], 18, 190); tone(200, 50, 0.18, 'sawtooth', 0.07);
  for (const m of [...mobs]) if (m !== first && Math.hypot(m.x - a.x, middle(m) - a.y) < K.blast) damage(m, 1, a.x);
}

/* ---------- mobs ---------- */
// Where a guard walks up and down: never so close to a wall of the town that it keeps a builder from a broken one. Once a new wall is paid for they draw back behind the portal until it stands: the bulls of the Threshing Plain charged through the building site all day (2026-12-28).
const homeOf = x => { const w = town && town.walls.find(w => Math.abs(x - w.x) < 320), j = town && !w && jobs.find(j => /^line/.test(j.key) && Math.abs(x - j.x) < TUNE.aside); return w ? w.x + 320 : j ? j.x + TUNE.aside : x; };
function spawnMob(kind, x, more = {}) {
  if (more.home) x = homeOf(x);
  if (gate) return; // the garden is free
  kind = LEVEL.role?.[kind] || kind; const T = MOBS[kind], tough = !!more.tough;
  mobs.push({kind, x, y: T.flies ? GROUND_Y - 110 : standAt(x), vx: 0, vy: 0, face: x > 0 ? -1 : 1, ground: true, mode: 'rest', t: 0.4 + Math.random() * 0.4, wait: 1 + Math.random() * 2, run: Math.random() * 6,
    hp: T.hp + (tough ? TOUGH.hp : 0), max: T.hp + (tough ? TOUGH.hp : 0), flash: 0, bag: 0, spawnX: x, sway: Math.random() * 6, ...more});
}
function damage(m, n, from, mine, by) { // by: the soldier who did it, who then keeps the coins
  if (m.dead) return; n = m.elite ? eliteHarm(m, n, mine) : LEVEL.harm?.(m, n) ?? n;
  m.hp -= n; m.flash = 0.12; m.awake = true; burst(m.x, middle(m), ['#fff', '#ffd766'], 6, 90);
  if (m.hp > 0) { if (near(m.x)) sfx.knock(); if (!m.elite && !['act', 'stun', 'pinned'].includes(m.mode) && !MOBS[m.kind].shield) m.vx += Math.sign(m.x - from) * 60; if (mine) hit(0.03, 1); return; }
  m.dead = true; stats.kills++; if (near(m.x)) { sfx.kill(); hit(0.05, 3); }
  shatter(m.x, middle(m), m.elite && MOBS.elite.model ? 10 : m.tough ? 44 : 30);
  const worth = MOBS[m.kind].coins * (m.tough ? TOUGH.coins : 1), gold = Math.floor(worth + Math.random()) + m.bag; if (!m.elite) dropCoins(m.x, middle(m), units.includes(by) ? earn(by, gold) : gold);
  mobs = mobs.filter(o => o !== m); if (m.elite) return eliteFalls(m);
  const last = m.wave && !clock.queue.length && !mobs.some(o => o.wave) && clock.part === 'night';
  if (last && !clock.paid) { clock.paid = true; if (Math.random() < DROP.night) rollLoot(m.x, m.y); }
  else if (Math.random() < (m.tough ? DROP.tough : DROP[m.kind])) rollLoot(m.x, m.y);
}
function parry(m) {
  window.feel?.('parry'); p.catching = 0; m.mode = 'stun'; m.t = TUNE.stun; m.vx = -m.face * 230; m.vy = MOBS[m.kind].flies ? 0 : -140;
  sfx.caught(); hit(0.09, 3); burst((p.x + m.x) / 2, p.y - 22, ['#ffd766', '#fff'], 14); say(p.x, p.y - 50, 'Parry!', '#ffd766');
}
// A blow in front of a mob. Returns true when it met you, so it only counts once.
function strike(m, reach, high) {
  const dx = p.x - m.x;
  if (!m.struck && Math.abs(p.y - m.y) < high && dx * m.face > -14 && dx * m.face < reach) {
    if (p.catching > 0) { m.struck = true; parry(m); return true; }
    if (MOBS[m.kind].steals && run.coins > 0 && p.safe <= 0 && p.hurt <= 0) { // it would rather have your money
      const n = Math.min(3, run.coins); run.coins -= n; m.bag = n; m.struck = true; m.mode = 'flee'; p.hurt = 0.5; p.vx = m.face * 120; sfx.hurt(); say(p.x, p.y - 50, `-${n} ${n === 1 ? 'coin' : 'coins'}`, '#ffb0a0'); return true;
    }
    if (hurtPlayer(m.x)) { m.struck = true; return true; }
  }
  for (const u of targets()) if (!m.hitUnits?.has(u) && Math.abs(u.y - m.y) < high && (u.x - m.x) * m.face > -10 && (u.x - m.x) * m.face < reach && !walledOff(u.x, m.x)) { (m.hitUnits ||= new Set()).add(u); hurtUnit(u, TROOPS[u.kind]?.melee && MOBS[m.kind].wall > 3 ? 2 : 1); }
  return false;
}
function hurtWall(w, n) {
  if (!w || w.hp <= 0) return;
  w.hp = Math.max(0, w.hp - n); w.hit = 0.3; w.calm = 0; if (near(w.x)) sfx.wall(); burst(w.x, 285, ['#c98d45', '#7a4f28', '#fff'], 8, 110);
  if (w.hp <= 0) { window.feel?.('wall'); buildLand(); posts(); sfx.kill(); sfx.horn(); say(clamp(w.x, cam + 90, cam + VIEW.w - 90), 210, 'A wall is down!', '#ffb0a0'); burst(w.x, 270, ['#c98d45', '#7a4f28', '#fff'], 30, 200); }
}
function hurtHall(n) {
  town.hall.hp -= n; town.hall.hit = 0.3; sfx.wall(); burst(0, 260, ['#c98d45', '#ffd766'], 10, 120);
  if (town.hall.hp <= 0 && state === 'play') lose('Your town fell');
}
function hurtUnit(u, n = 1) {
  if (u.job) return hurtFolk(u);
  if (u.hurt > 0) return; u.hp -= n; u.hurt = 0.7; burst(u.x, u.y - 20, ['#ff7a5c', '#fff'], 8);
  if (u.hp <= 0) { spill(u); if (u.kind === 'rider') downed.push({unit: u, age: 0}); if (u.crew) dropCoins(u.x, u.y - 14, TROOPS[u.crew.kind].cost); units.splice(units.indexOf(u), 1); posts(); say(u.x, u.y - 46, `You lost ${TROOPS[u.kind].name}`, '#ffb0a0'); }
}
function stepMob(m, dt) {
  if (m.elite) return stepElite(m, dt); // redmoon.js
  const T = MOBS[m.kind]; let speed = T.speed * (m.tough ? TOUGH.speed : 1) * (m.hunts ? TUNE.huntSpeed : 1);
  m.t -= dt; m.wait -= dt; m.flash = Math.max(0, m.flash - dt); m.drop = Math.max(0, (m.drop || 0) - dt); m.sway += dt; if (LEVEL.mob?.(m, dt) || comesDown(m, T, dt)) return;
  const side = Math.sign(m.x) || 1, wall = wallBefore(m.x), line = wall ? LINES[wall.line] : 0, walled = !!wall, atWall = walled && Math.abs(m.x) - line < TUNE.wallSight;
  const dx = p.x - m.x, dy = p.y - m.y, far = Math.hypot(dx, dy);
  // Who to go for: you when you are close and in the open, then troops, then the wall, then the hall. Every enemy near a wall attacks it, the ones that live out there too.
  const open = !walled || p.x * side > line - 10;
  let sees = m.hunts || open && !(walled && Math.abs(m.x) - line < 90 && far > 130) && far < (m.home && !m.awake ? TUNE.roamSight : m.home ? 440 : TUNE.sight);
  // Attackers with wings pass over the knights and go for the archers up on the wall and the towers.
  if (T.wants === 'wall' && !m.awake && !m.hunts) sees = false;
  // One that lives out here and has noticed nobody lets troops and builders come as close as you, however far it can charge.
  const reach = m.home && !m.awake ? Math.min(T.reach + 20, TUNE.roamSight) : T.reach + 20;
  // 110: a flyer comes closer for an archer behind the wall, or it would stop in front of the wall and spit at that.
  let u = null; if (!sees) for (const o of T.flies ? [...targets(), ...aloft()] : targets()) if (Math.abs(o.x - m.x) < reach + (T.flies && walled && overWall(o) ? 110 : 0) && !(m.home && o.job && rebuilds(o)) && (!walled || o.x * side > line || T.does === 'lob' || T.flies && overWall(o)) && !(T.flies && walled && (m.wave || m.raid) && !overWall(o)) && (!u || Math.abs(o.x - m.x) < Math.abs(u.x - m.x))) u = o;
  let goal, prey = null;
  if (sees) { goal = p.x; prey = p; m.awake = true; } else if (u) { goal = u.x; prey = u; }
  else if (m.home && !(atWall && m.awake)) { goal = homeOf(m.spawnX) + Math.sin(m.sway * 0.35) * 70; m.awake = false; }
  else if (walled) { goal = wall.x; prey = 'wall'; } else { goal = 0; prey = 'hall'; }
  const gx = goal - m.x, stop = prey === 'wall' ? 30 : prey === 'hall' ? 60 : 0, dist = Math.max(0, Math.abs(gx) - stop);
  if ((prey === 'wall' || prey === 'hall') && dist > 330) speed = Math.max(speed, TUNE.march);
  if ((m.wave || m.raid || m.hunts) && m.mode === 'walk' && dist > 700 && Math.abs(dx) > 760) speed = TUNE.rush; // out of sight they cross the land quickly
  if (!T.flies) m.vy = Math.min(TUNE.maxFall, m.vy + TUNE.gravity * dt);

  if (m.mode === 'walk') {
    let to = goal;
    if (prey === p && T.jumps && m.ground) {
      if (dy < -30) {
        const up = land.filter(l => l.y < m.y - 30 && l.y > m.y - 88 && Math.abs(l.x + l.w / 2 - m.x) < 220).sort((a, b) => Math.abs(a.x + a.w / 2 - p.x) - Math.abs(b.x + b.w / 2 - p.x))[0];
        if (up) {
          to = clamp(m.x, up.x + 14, up.x + up.w - 14); const s = Math.sign(to - m.x), brink = m.on && !m.on.solid && s && (s > 0 ? m.on.x + m.on.w - m.x : m.x - m.on.x) < 8;
          if (Math.abs(to - m.x) <= 6 || (brink && Math.abs(to - m.x) < 80)) { m.vy = -405; m.leap = s * 115; }
        }
      } else if (dy > 40 && Math.abs(dx) < 160) m.drop = 0.2;
    }
    if (T.flies) {
      const high = T.high ? GROUND_Y - T.high : prey === p ? p.y - 96 : prey && prey !== 'hall' && prey !== 'wall' ? prey.y - 96 : GROUND_Y - 118;
      const keep = prey === p || u ? goal + Math.sin(m.sway * 0.7) * 80 : goal;
      m.vx = toward(m.vx, clamp(keep - m.x, -1, 1) * speed, 200 * dt); m.vy = toward(m.vy, clamp((high + Math.sin(m.sway * 2) * 8 - m.y) * 2, -90, 90), 300 * dt);
    } else {
      if (m.ground) { m.leap = 0; const stay = T.does === 'lob' && prey && dist < T.reach - 20, off = Math.abs(to - m.x); m.stands = !prey && off <= (m.stands ? 26 : 6); /* on its round it stands until its goal is well ahead: at one and the same distance it stopped, went on and turned round in every picture (Arnaud, 2026-12-29) */ m.vx = stay || m.stands ? 0 : off > 6 + stop * 0.9 ? Math.sign(to - m.x) * speed * (prey ? 1 : 0.4) : 0; }
      if (m.leap) m.vx = m.leap;
    }
    m.face = Math.sign(prey === p ? dx : prey ? gx : T.flies ? (Math.abs(gx) > 12 ? gx : 0) : m.vx) || m.face;
    const level = prey !== p || Math.abs(dy) < (T.does === 'lob' || T.flies ? 220 : 34);
    if (prey && level && (m.ground || T.flies) && m.t <= 0) {
      if (dist < (prey === 'wall' || prey === 'hall' ? (T.does === 'lob' || T.does === 'sting' ? T.reach : T.does === 'charge' ? T.runup || 120 : 14) : T.reach)) { m.mode = 'warn'; m.t = T.warn; m.prey = prey; if (near(m.x)) tone(520, 620, 0.05, 'square', 0.02); }
      else if (T.shoots && prey === p && m.wait <= 0 && far > 95 && far < 260) { m.mode = 'aim'; m.t = 0.6; }
    }
  } else if (m.mode === 'flee') {
    m.face = side; m.vx = side * speed * 1.9; m.run += dt * 6;
    if (m.x < WORLD.min + 20 || m.x > (awake() ? WORLD.max - 20 : ARENA) || gate || (rifts.some(r => r.open && Math.abs(r.x - m.x) < 14))) { m.dead = true; mobs = mobs.filter(o => o !== m); return; }
  } else if (m.mode === 'stun') m.vx = toward(m.vx, 0, 400 * dt);
  else if (m.mode === 'warn' || m.mode === 'aim') {
    m.vx = toward(m.vx, 0, 900 * dt); if (T.flies) m.vy = toward(m.vy, 0, 400 * dt);
    if (T.does !== 'charge' && prey === p) m.face = Math.sign(dx) || m.face;
    if (m.t <= 0) act(m, T, prey);
  } else if (m.mode === 'act') {
    if (T.does === 'leap') strike(m, 16, 26);
    else if (T.does === 'swing') { m.vx = 0; strike(m, 42, 32); }
    else if (T.does === 'slam') { m.vx = 0; if (m.t < 0.3) strike(m, 62, 30); }
    else if (T.does === 'charge') {
      m.vx = m.face * (T.dash || 285); strike(m, 38, 34); if (Math.random() < 0.2) burst(m.x - m.face * 20, m.y - 2, ['#d9c08a'], 1, 50);
      if (walled && side === -m.face && Math.abs(m.x) < line + 52) { hurtWall(wall, T.wall); m.mode = 'stun'; m.t = 1.6; m.vx = side * 120; m.vy = -120; if (near(m.x)) hit(0.04, 5); }
      else if (!walled && Math.abs(m.x) < 70) { hurtHall(T.wall); m.mode = 'stun'; m.t = 1.6; m.vx = -m.face * 140; m.vy = -120; }
    } else m.vx = 0;
    if (m.t <= 0 && m.mode === 'act') { m.mode = 'rest'; m.t = T.rest; }
  } else { m.vx = m.ground || T.flies ? toward(m.vx, 0, 700 * dt) : m.vx; if (T.flies) m.vy = toward(m.vy, 0, 300 * dt); if (m.t <= 0) { m.mode = 'walk'; m.t = 0; } }
  if (m.dead) return;
  if (m.mode === 'stun' && m.t <= 0) m.mode = 'walk';

  if (T.flies) { m.x += m.vx * dt; m.y = Math.min(standAt(m.x) - 6, m.y + m.vy * dt); m.ground = false; } else fall(m, dt, 6);
  // A standing wall holds everything, the flying ones too.
  if (walled && wall.hp > 0 && Math.abs(m.x) < line + 14 + T.hw) m.x = side * (line + 14 + T.hw);
  for (const o of mobs) if (o !== m && o.kind === m.kind && Math.abs(o.x - m.x) < 13 && Math.abs(o.y - m.y) < 20) m.x += (m.x >= o.x ? 1 : -1) * 14 * dt; // don't stack up
  if (Math.abs(m.vx) > 4 && m.mode === 'walk' || T.flies) m.run += dt * (T.flies ? 14 : 10 * speed / 66);
  if (!T.spiky && p.vy > 60 && p.dodge <= 0 && Math.abs(p.x - m.x) < T.hw + 6 && p.y > m.y - T.h - 2 && p.y < m.y - T.h + 18) {
    p.vy = -310; p.bounce = true; p.jumps = 1 + K.jumps; p.airDodge = 1 + K.airDodges; say(m.x, m.y - T.h - 8, 'Stomp!', '#ffd766');
    if (K.stomp) { burst(m.x, m.y, ['#7cc4ff', '#fff'], 24, 220); for (const o of mobs) if (o !== m && Math.abs(o.x - m.x) < K.stomp) { o.mode = 'stun'; o.t = 1.6; o.vy = -150; } }
    damage(m, 2, p.x, true);
  }
}
// A flyer that dives (does: 'dive') folds its wings, drops on its prey, and climbs back. The same on every floor since 2026-12-30: on seven of them it could not get over a standing wall, so it dived at the archers there and never hurt one.
function swoop(m, T, dt, fast = 360) {
  if (m.struck === false && !m.goal) { const o = m.prey && m.prey.x !== undefined ? m.prey : p, wall = wallBefore(m.x); m.goal = m.prey === 'wall' ? {x: wall?.x ?? 0, y: GROUND_Y - 60} : m.prey === 'hall' ? {x: 0, y: GROUND_Y - 60} : {x: o.x, y: o.y - 16}; m.face = Math.sign(m.goal.x - m.x) || m.face; }
  const over = overWall(m.prey), out = over && front(1) ? front(1) + 30 + T.hw : 0, down = m.t > 0.42 && m.goal, dx = down ? m.goal.x - m.x : out ? out + 20 - m.x : m.face * 90, dy = down ? m.goal.y - m.y : GROUND_Y - T.high - m.y, d = Math.hypot(dx, dy) || 1, v = down ? fast : 190;
  m.vx = toward(m.vx, dx / d * v, 1800 * dt); m.vy = toward(m.vy, dy / d * v, 1800 * dt); m.x += m.vx * dt; m.y = Math.min(standAt(m.x) - 4, m.y + m.vy * dt); if (down && d < 14) m.t = 0.42;
  if (m.t > 0.3) { const u = over && units.includes(m.prey) ? m.prey : null; if (!u) strike(m, 22, 30); else if (!m.struck && Math.hypot(u.x - m.x, u.y - 16 - m.y) < 26) { m.struck = true; hurtUnit(u); m.t = Math.min(m.t, 0.42); } }
  const w = over ? null : wallBefore(m.x); if (w && m.x < w.x + 14 + T.hw) m.x = w.x + 14 + T.hw;
  if (m.t <= 0) { if (m.x < out) m.t = 0.02; else { m.mode = 'rest'; m.t = T.rest; m.goal = null; } }
  return true;
}
// A flyer that stings (stinger, lantern, angler, moth) spits at a wall from far off and high up, where nobody may reach it, while a good wall heals faster than that hurts. So that it never hangs there for good, it comes down after a few seconds and gnaws at the wall from close by, in reach of level shots and of the knights. true: it moved, the rest of stepMob is not for it.
const HANGS = {waits: 6, sees: 240, low: 20, speed: 110, sinks: 70, warn: 0.6, act: 0.3, rest: 1.1};
function comesDown(m, T, dt) {
  if (!T.flies || T.does !== 'sting' || !(m.wave || m.raid)) return false;
  const wall = wallBefore(m.x), side = Math.sign(m.x), line = wall ? LINES[wall.line] : 0;
  if (!wall || Math.abs(m.x) - line > HANGS.sees) { m.hang = 0; return false; }
  if (m.mode === 'stun' || heroes().some(q => q.x * side > line - 10 && Math.abs(q.x - m.x) < HANGS.sees)) return false; // somebody stands before the wall: it is after them
  m.hang = (m.hang || 0) + dt; if (m.hang < HANGS.waits) return false;
  const x = side * (line + 14 + T.hw), there = Math.abs(m.x - x) < 8;
  m.vx = toward(m.vx, clamp((x - m.x) * 3, -HANGS.speed, HANGS.speed), 300 * dt); m.vy = toward(m.vy, clamp((standAt(m.x) - HANGS.low + Math.sin(m.sway * 2) * 4 - m.y) * 2, -HANGS.sinks, HANGS.sinks), 300 * dt);
  m.x += m.vx * dt; m.y = Math.min(standAt(m.x) - 6, m.y + m.vy * dt); m.ground = false; m.face = -side; m.run += dt * 14;
  if (m.t > 0) return true;
  if (m.mode === 'warn') { m.mode = 'act'; m.t = HANGS.act; if (there) hurtWall(wall, T.wall + 1); } else if (m.mode === 'act') { m.mode = 'rest'; m.t = HANGS.rest; } else if (there) { m.mode = 'warn'; m.t = HANGS.warn; } else m.mode = 'walk';
  return true;
}
// The warning is over: what the mob then does.
function act(m, T, prey) {
  if (m.mode === 'aim') {
    const x = m.x + m.face * 14, y = m.y - 22, a = Math.atan2(p.y - 20 - y, p.x - x);
    shots.push({x, y, vx: Math.cos(a) * 230, vy: Math.sin(a) * 230, a}); m.mode = 'rest'; m.t = 0.35; m.wait = 2 + Math.random() * 2; tone(320, 180, 0.1, 'triangle', 0.08); return;
  }
  m.mode = 'act'; m.struck = false; m.hitUnits = null; m.t = {leap: 0.42, swing: 0.16, slam: 0.44, charge: T.time || 1.15, sting: 0.3, lob: 0.37}[T.does] ?? T.act; if (m.goal) m.goal = null;
  const building = prey === 'wall' || prey === 'hall', side = Math.sign(m.x);
  if (building && T.does !== 'charge' && T.does !== 'lob' && T.does !== 'sting') { if (prey === 'wall') hurtWall(wallBefore(m.x), T.wall); else hurtHall(T.wall); }
  if (T.does === 'leap') { m.vx = m.face * (building ? 40 : 185); m.vy = -215; }
  if (T.does === 'slam' && near(m.x)) { hit(0, 4); tone(90, 40, 0.25, 'sawtooth', 0.1); burst(m.x + m.face * 40, m.y, ['#d9c08a', '#fff'], 10, 120); }
  if (T.does === 'charge' && near(m.x)) tone(110, 200, 0.3, 'sawtooth', 0.06);
  if (T.does === 'sting') {
    const tx = prey === 'wall' ? wallBefore(m.x)?.x ?? 0 : building ? 0 : prey?.x ?? p.x, ty = building ? GROUND_Y - 30 : (prey?.y ?? p.y) - 20, a = Math.atan2(ty - (m.y - 14), tx - m.x); m.face = Math.sign(tx - m.x) || m.face;
    shots.push({x: m.x + Math.cos(a) * 10, y: m.y - 14, vx: Math.cos(a) * 215, vy: Math.sin(a) * 215, a, sting: true, up: !building && overWall(prey), wall: prey === 'wall' ? T.wall : 0}); if (near(m.x)) tone(900, 400, 0.12, 'sawtooth', 0.04);
  }
  if (T.does === 'lob') {
    const tx = prey === 'wall' ? wallBefore(m.x)?.x ?? 0 : building ? 0 : prey?.x ?? p.x, x = m.x + m.face * 18, y = m.y - 62, t = 0.95;
    embers.push({x, y, vx: (tx - x) / t, vy: (standAt(tx) - 14 - y - 0.5 * 420 * t * t) / t}); if (near(m.x)) tone(240, 480, 0.12, 'triangle', 0.06);
  }
}

/* ---------- troops ---------- */
// Archers up on a wall or a tower are safe from everything that walks. Flying monsters can reach them (tower defence test, 2026-12-25: "you can lose your army").
const aloft = () => units.filter(u => u.lift > 9), bows = () => units.filter(u => u.lift > 9 || TROOPS[u.kind].seat);
// Whom a flying monster reaches over a standing wall: the archers, up there and on the ground behind it (Arnaud, 2026-12-30: "flying mob could target them").
const overWall = o => o?.lift > 9 || !!TROOPS[o?.kind]?.seat && o.x < front(1);
// A knight: walks up to an enemy and cuts it down, then goes back to its place.
// The boss has fallen: who doesn't come along to the next level (march.js) stops at the foot of the stairs and looks up at you.
function waitBelow(u, dt, T) {
  const at = Math.min(gate.foot - 160, mate ? mate.x - 76 : 1e9) - units.filter(o => o.follow).indexOf(u) * 24, gap = at - u.x;
  if (Math.abs(gap) > 4) { const v = (u.x > gate.foot - 10 ? Math.max(T.speed, 230) : T.speed) * dt; u.mode = 'go'; u.x += clamp(gap, -v, v); u.face = Math.sign(gap); u.run += Math.min(v, Math.abs(gap)); } else { u.mode = 'stand'; u.face = 1; }
}
function stepKnight(u, dt, T) {
  u.wait -= dt; u.t -= dt; u.hurt = Math.max(0, u.hurt - dt); u.y = standAt(u.x); u.calm = u.hurt > 0 ? 0 : (u.calm || 0) + dt;
  const post = u.duty ? dutyPost(u) : u.follow ? p.x + p.face * (34 + units.filter(o => o.follow && TROOPS[o.kind].melee).indexOf(u) * 22) : u.tired ? u.rest ?? u.post : u.post;
  if (gate && u.follow) return waitBelow(u, dt, T);
  if (u.hp <= T.tired && !u.follow) u.tired = true; if (u.follow || u.hp >= T.hp - 2) u.tired = false;
  if (u.calm > T.rest && u.hp < u.max && Math.abs(u.x - post) < 60 && !u.guard) { u.calm = 0; u.hp++; }
  const back = awake() && front(1), door = (u.tired || back) && !u.duty && u.x < front(1) + 6 ? front(1) : 0, knocks = m => door && m.x > door && m.x - door < 34 + MOBS[m.kind].hw; // worn out, it stays behind the wall, but whoever beats on that wall gets its sword (Arnaud, 2026-12-30: "why is it staying behind the wall while someone attacks?")
  let foe = null, best = 1e9; // the nearest enemy on the ground, close to the place this knight holds
  for (const m of mobs) { const d = Math.abs(m.x - u.x); if (m.y > standAt(m.x) - 60 && d < best && Math.abs(m.x - (u.duty ? u.x : post)) < (u.tired ? 40 : T.guard + (u.follow || u.duty ? 60 : 0)) + MOBS[m.kind].hw || d < best && knocks(m) && m.y > standAt(m.x) - 60) if (!back || m.x < back || knocks(m)) { best = d; foe = m; } }
  if (!foe && u.duty?.a && !u.duty.a.dead) foe = u.duty.a;
  const tx = foe ? foe.x : 0, wide = foe ? kindOf(foe).hw : 0, away = Math.abs(tx - u.x), some = foe;
  if (u.mode === 'slash') {
    if (!u.cut && u.t <= 0.16) {
      u.cut = true;
      if (foe && away < T.range + wide + 14) { if (BEASTS[foe.kind]) hurtBeast(foe, T.dmg, u); else damage(foe, u.tired ? T.dmg / 2 : T.dmg, u.x, false, u); } // a sword goes past a shield
    }
    if (u.t <= 0) { u.mode = 'stand'; u.wait = T.wait * (K.rally || 1) * (0.9 + Math.random() * 0.2); }
    return;
  }
  let goal = some ? tx - (Math.sign(tx - u.x) || 1) * (wide + T.range - 6) : post; if (door && foe && tx > door) goal = Math.min(goal, door - 8); const gap = goal - u.x;
  if (some && away < T.range + wide + 4) { u.face = Math.sign(tx - u.x) || u.face; u.guard = true; if (u.mode === 'go') u.mode = 'stand'; if (u.wait <= 0) { u.mode = 'slash'; u.t = 0.34; u.cut = false; if (near(u.x)) sfx.slash(); } return; }
  u.guard = !!some; const slack = u.mode === 'go' ? 5 : some ? 4 : 26;
  if (Math.abs(gap) > slack) { u.mode = 'go'; const v = (some || u.follow || u.duty || u.tired || Math.abs(gap) > 200 ? T.speed : 110) * dt; u.x += clamp(gap, -v, v); u.face = Math.sign(gap); u.run += v; }
  else if (u.mode === 'go') { u.mode = 'stand'; u.face = u.follow ? p.face : u.side; }
  for (const r of rifts) if (r.open && u.x > r.x - 40) u.x = r.x - 40;
}
// How a troop shoots: straight when the way is free, in a high curve over the wall when one of your walls stands between (Arnaud, 2026-12-23).
function launch(u, T, foe) {
  const grip = T.siege ? 28 : 20, speed = T.siege ? 560 : 420, y0 = u.y - grip, ty = middle(foe); let time = 0.2, out = null;
  for (let i = 0; i < 3; i++) {
    let tx = foe.x + foe.vx * time; const between = town.walls.filter(w => w.hp > 0 && w !== u.tower && (w.x - u.x) * (foe.x - u.x) > 0 && Math.abs(w.x - u.x) < Math.abs(foe.x - u.x));
    for (const w of between) if (foe.x > w.x) tx = Math.max(tx, w.x + 14 + kindOf(foe).hw); // it stops at the wall
    const dx = tx - u.x, dy = ty - y0; let k = 0; for (const w of between) { const s = w.x + Math.sign(dx) * 4, low = y0 + dy * (s - u.x) / dx - (GROUND_Y - wallTop(w) - 6); if (low > 0) k = Math.max(k, low / (Math.abs(s - u.x) * Math.max(12, Math.abs(tx - s)))); }
    if (k) k = Math.min(k, 4 * 250 / (dx * dx)); // not higher than the picture
    if (!k) { const a = Math.atan2(dy, dx); out = {vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, g: 0, grip}; time = Math.hypot(dx, dy) / speed; continue; }
    const v = Math.max(Math.sqrt(1150 / (2 * k)), Math.abs(dx) / 1.05); time = Math.abs(dx) / v; out = {vx: Math.sign(dx) * v, vy: (dy / Math.abs(dx) - k * Math.abs(dx)) * v, g: 2 * k * v * v, grip};
  }
  return out;
}
// Guards stand on the far side of whom they guard, the knight in front. A hunter goes up to the animal.
const dutyPost = u => u.duty.a ? u.duty.a.x - Math.sign(u.duty.a.x - u.x) * (TROOPS[u.kind].melee ? 10 : 150) : u.duty.f.out + (TROOPS[u.kind].melee ? 86 : 56);
function stepUnit(u, dt, i) {
  const T = TROOPS[u.kind]; if (gate && u.march !== undefined) return stepMarcher(u, dt); if (T.rides) return stepRider(u, dt, T); if (T.melee) return stepKnight(u, dt, T); u.wait -= dt; u.t -= dt; u.hurt = Math.max(0, u.hurt - dt); u.calm = u.hurt > 0 ? 0 : (u.calm || 0) + dt; if (T.rest && u.calm > T.rest && u.hp < u.max) { u.calm = 0; u.hp++; }
  const post = u.crew ? u.crew.x : u.duty ? dutyPost(u) : u.follow ? p.x + (Math.sign(u.x - p.x) || 1) * (T.siege ? 130 : 30 + units.filter(o => o.follow && !TROOPS[o.kind].melee && !TROOPS[o.kind].siege).indexOf(u) % 9 * 21) : u.post;
  // Up and down the ladder: it starts to climb at its place, and may walk about on top.
  const at = u.tower, deck = at ? deckOf(at) : 0; u.lift ??= 0; const on = at && (Math.abs(post - u.x) < 6 || u.lift > deck - 9 && Math.abs(u.x - at.x) < 44), before = u.lift; u.lift += clamp((on ? deck : 0) - u.lift, -190 * dt, 120 * dt); u.y = standAt(u.x) - u.lift;
  if (on && u.lift < deck) { u.mode = 'climb'; u.run += u.lift - before; return; } if (u.mode === 'climb') u.mode = 'stand'; const up = on && u.lift >= deck, strong = up && keeps(u) && !T.siege ? TUNE.inTower : {dmg: 1, wait: 1}, range = T.range + (up ? STAGES[at.stage].range * (onWall(at) ? 0.5 : 1) : 0);
  if (gate && u.follow) return waitBelow(u, dt, T);
  let foe = null, best = range;
  for (const m of mobs) { const d = Math.hypot(m.x - u.x, middle(m) - (u.y - 20)); if (d < best) { best = d; foe = m; } }
  const game = !foe && u.duty?.a && !u.duty.a.dead && Math.abs(u.duty.a.x - u.x) < range * 0.85 ? u.duty.a : null; if (game) foe = game;
  if (u.mode === 'draw') {
    if (u.t <= 0) {
      u.mode = 'loosed'; u.t = 0.2; const v = foe ? launch(u, T, foe) : null;
      if (v) { const a = Math.atan2(v.vy, v.vx); shots.push({x: u.x + Math.cos(a) * 12, y: u.y - v.grip + Math.sin(a) * 12, vx: v.vx, vy: v.vy, g: v.g, a, ally: true, by: u, hunts: game, dmg: T.dmg * strong.dmg, pierce: T.siege && []}); if (near(u.x)) sfx.troop(); }
      u.wait = T.wait * strong.wait * (K.rally || 1) * (0.9 + Math.random() * 0.2);
    }
    return;
  }
  if (u.mode === 'loosed') { if (u.t <= 0) u.mode = 'stand'; return; }
  const gap = post - u.x, slack = u.tower ? 3 : u.mode === 'go' ? 5 : 26, hurry = u.follow || Math.abs(gap) > 200;
  if (foe && u.wait <= 0 && (Math.abs(gap) < 120 || best < 110 || u.duty)) { u.mode = 'draw'; u.t = 0.34; u.lob = launch(u, T, foe); u.face = Math.sign(foe.x - u.x) || 1; return; }
  if (u.duty && foe) { if (u.mode === 'go') u.mode = 'stand'; u.face = Math.sign(foe.x - u.x) || u.face; return; } // shoots from here, not from closer
  if (Math.abs(gap) > slack) { u.mode = 'go'; const v = (hurry ? T.speed : Math.min(110, T.speed)) * dt; u.x += clamp(gap, -v, v); u.face = Math.sign(gap); u.run += v; }
  for (const r of rifts) if (r.open && u.x * Math.sign(r.x) > Math.abs(r.x) - 40) u.x = r.x - Math.sign(r.x) * 40;
  if (Math.abs(gap) <= slack && u.mode === 'go') { u.mode = 'stand'; u.face = u.follow ? p.face : u.side; }
  if (T.mends && (u.mend += dt) > T.mends * 3 && units.some(o => o.hp < o.max && Math.abs(o.x - u.x) < 120)) { u.mend = 0; const o = units.find(o => o.hp < o.max && Math.abs(o.x - u.x) < 120); o.hp++; burst(o.x, o.y - 24, ['#9cf5b8', '#fff'], 8, 60); }
  if (T.mends && !u.follow && u.mode === 'stand') { const w = sideWalls(u.side).find(w => w.hp > 0 && w.hp < w.max); if (w && u.mend > T.mends) { u.mend = 0; w.hp = Math.min(w.max, w.hp + 1); if (near(u.x)) sfx.hammer(); } }
}

/* ---------- rifts, days and nights ---------- */
function hitRift(r, n = 0) { // n: what the Eye burns away, in beams. Everything else bounces off
  if (!n) { if (near(r.x)) sfx.block(); burst(r.x - 24, floorAt(r.x) - 44, ['#cf9bff', '#fff'], 4, 60); return; }
  if (r.anger <= 0) { r.call = 0.8; say(r.x, 224, 'It calls for help!', '#cf9bff'); }
  r.hp -= n; r.hit = 0.25; r.anger = EYE.rest + 2.5; if (Math.random() < 0.06) burst(r.x, floorAt(r.x) - 44, ['#cf9bff', '#ff4f8b', '#fff'], 5, 140);
  if (r.hp > 0) return;
  r.open = false; cheer(); hit(0.15, 10); sfx.kill(); sfx.loot(); burst(r.x, floorAt(r.x) - 44, ['#cf9bff', '#ff4f8b', '#fff', '#ffd766'], 60, 260);
  dropCoins(r.x, floorAt(r.x) - 50, TUNE.riftCoins); rollLoot(r.x, floorAt(r.x) - 50); riftCloses(r);
}
function stepRifts(dt) {
  for (const r of rifts) {
    r.hit = Math.max(0, r.hit - dt); if (!r.open) continue;
    r.anger = Math.max(0, r.anger - dt);
    // It notices you: the closer you stand, the faster they come out, by day and by night (Arnaud, 2026-12-25: "when i am close to portal monster should appear more often").
    const gap = r.x - p.x; if (gap < TUNE.riftSees) { if ((r.sense = (r.sense ?? 1) - dt) <= 0 && mobs.filter(m => Math.abs(m.x - r.x) < 500).length < TUNE.riftCrowd + Math.min(4, hard())) { r.sense = 1.6 + 3 * clamp(gap / TUNE.riftSees, 0, 1); spawnMob(LETTER[pick([...wild()])], r.x, {awake: true, hunts: true}); burst(r.x, floorAt(r.x) - 40, ['#cf9bff', '#fff'], 14, 120); } } else r.sense = 0.6;
    if (!r.anger) continue; // it keeps the hurt it has (Arnaud, 2026-12-25)
    if ((r.call -= dt) <= 0 && mobs.filter(m => Math.abs(m.x - r.x) < 500).length < 8 + hard()) {
      r.call = TUNE.riftCalls; 
      spawnMob(LETTER[pick([...wild()])], r.x, {raid: true, awake: true, tough: Math.random() < (hard() - 2) * 0.12}); burst(r.x, floorAt(r.x) - 40, ['#cf9bff', '#fff'], 14, 120);
    }
  }
}
// Now and then they don't wait for the night.
function raid() {
  if (!nextRift()) return; clock.due = Array.from({length: 1 + Math.ceil(hard() * 1.2)}, (_, i) => ({kind: LETTER[wild()[(i + clock.day) % wild().length]], in: i * 0.35})); sfx.horn(); say(p.x, p.y - 62, 'A raid is coming!', '#ffb0a0');
}
// Enemies only come out of the open portal, never from behind you (Arnaud, 2026-12-23). Once all are closed nothing comes any more (2026-12-25).
const comesFrom = () => nextRift()?.x ?? WORLD.max - 70;
const wild = () => WILD[Math.min(town.walls.length, WILD.length) - 1]; // the monsters of the gardens the town has reached
function comesOut(kind, more) { const x = comesFrom(); spawnMob(kind, x, more); burst(x, standAt(x) - 40, ['#cf9bff', '#fff'], 14, 100); }
const nightPlan = nth => NIGHT.first + NIGHT.more * nth + (NIGHT.grow || 0) * nth ** 2;
function startNight() {
  const already = clock.part === 'night'; // a portal closed at night: the red moon and its wave take the place of what was still to come
  clock.part = 'night'; clock.paid = false; clock.queue = []; clock.bloody = nextRift() ? clock.red : null; clock.t = clock.bloody ? -RED.calm : 0; clock.turn = clock.bloody ? 0 : null; clock.red = null; sfx.horn();
  mobs = mobs.filter(m => !m.stray || Math.abs(m.x - p.x) < 720); for (const m of mobs) if (m.stray) m.mode = 'flee'; // the loners on the road are gone by night: nothing stands between you and your town
  if (!nextRift()) return; // no portal, no wave: a short, quiet night
  const drawn = NIGHT.army ? Math.round(Math.max(0, units.length - NIGHT.army.from) * NIGHT.army.each) : 0;
  // Every night brings more than the one before, and later ones have more life too, however rich the town is (Arnaud, 2026-12-25). Every garden brings its own kinds.
  const nth = hard() - 1, plan = nightPlan(nth); // nth: how many nights came before, those of earlier levels count for less
  if (!already || !clock.wave) clock.wave = Math.max((clock.wave || 0) + 1, Math.round(plan * NIGHT.freed ** rifts.filter(r => !r.open).length));
  const usual = clock.wave + drawn, size = Math.min(NIGHT.most, clock.bloody ? redSize(usual) : usual), kinds = wild(), group = NIGHT.group * (clock.bloody ? RED.group : 1), groups = Math.ceil(size / group), over = Math.min(TUNE.spawnOver, groups * 8), few = clock.bloody ? RED.strong : 1;
  for (let i = 0; i < size; i++) { const n = Math.floor(i / group); clock.queue.push({at: n / groups * over + i % group * (clock.bloody ? RED.gap : 0.6), kind: Math.random() < (hard() - 3) * (NIGHT.heavy || 0) * few ? pick(LEVEL.heavy) : LETTER[kinds[(i * 3 + clock.day + n) % kinds.length]], tough: Math.random() < (hard() - TOUGH.from + 1) * TOUGH.chance * few}); }
  if (clock.bloody) clock.queue.push({at: over * RED.at, elite: true});
  clock.queue.sort((a, b) => a.at - b.at);
}
function dawn() {
  clock.day++; clock.part = 'day'; clock.t = 0; clock.queue = []; sfx.dawn();
  for (const m of mobs) if (m.elite) { m.wave = false; m.raid = true; } else if (m.wave) m.mode = 'flee'; // the elite stays until it is beaten
  clock.bloody = clock.turn = null; clock.raids = 0; dawnFolk(); newWares(); town.hall.hp = Math.min(town.hall.max, town.hall.hp + 3);
  for (const u of units) u.hp = u.max = TROOPS[u.kind].hp; // max: a saved game may be older than the numbers in data.js
  each(() => { p.hp = K.dawn ? K.maxHp : Math.min(K.maxHp, p.hp + 1); if (K.shield) p.shield = true; });
  roamers(); buildLand(); posts(); say(p.x, p.y - 62, `Day ${clock.day}`, '#ffd766');
}
// Outside the walls at night, hunters come for you alone, faster than you run, more and more of them. They let go once you are back inside.
const outside = () => p.x > edge(1) + 24; // a broken wall still counts, so you can stand there and rebuild it
function hunters(dt) {
  if (!outside() || !nextRift()) { clock.out = 0; for (const m of mobs) if (m.hunts && m.mode !== 'flee') m.mode = 'flee'; return; }
  clock.out = (clock.out || 0) + dt; if (clock.out < TUNE.huntAfter || mobs.filter(m => m.hunts).length >= TUNE.huntMost || mobs.length >= TUNE.crowdAll) return;
  clock.out -= TUNE.huntEvery; const n = clock.hunted = (clock.hunted || 0) + 1;
  for (const k of LEVEL.hunters(n)) comesOut(k, {hunts: true, awake: true, t: 0, tough: n > 8});
}
function stepClock(dt) {
  // light: 0 day, 1 dusk, 2 night
  const goal = awake() || gate ? 1 : clock.part === 'day' ? 0 : clock.part === 'dusk' ? 1 : 2;
  clock.light = toward(clock.light, goal, dt * (clock.turn != null ? 2 / RED.turn : 0.25));
  for (const w of [...town.walls, town.hall]) w.hit = Math.max(0, w.hit - dt);
  for (const w of [...town.walls, ...town.towers]) w.age += dt;
  for (const w of town.walls) { w.raised += dt; w.calm = (w.calm ?? 9) + dt; } openDoors();
  stepRifts(dt); stepRed(dt); stepOrb(dt); stepWay(dt); stepStand(dt); for (const c of town.cottages) c.age += dt; for (const [x] of cottageSpots()) town.cottages.push({x, age: 0}); // homes in the gardens come by themselves with the wall around them, like those in town
  if (town.build > 0) { const o = town;
    const was = o.build; o.build = Math.max(0, was - dt); if (Math.floor(was * 3) !== Math.floor(o.build * 3) && Math.abs(p.x) < 1200) sfx.hammer();
    if (!o.build) { buildLand(); chord([440, 554, 659, 880]); }
  }
  if (awake() || gate) return; // time waits for the Gatekeeper
  if (clock.red) startNight();
  if (clock.turn != null) { if ((clock.turn += dt) >= RED.turn) clock.turn = null; } else clock.t += dt;
  if (clock.due) { for (const d of clock.due) if ((d.in -= dt) <= 0) comesOut(d.kind, {raid: true}); clock.due = clock.due.filter(d => d.in > 0); }
  if (clock.part === 'day' && clock.raids < (hard() < 3 ? 0 : 1) && clock.t > TUNE.raidsAt[0]) { clock.raids++; raid(); }
  if (clock.part === 'day' && clock.t > TUNE.day) { clock.part = 'dusk'; clock.t = 0; sfx.horn(); }
  else if (clock.part === 'dusk' && clock.t > TUNE.dusk) startNight();
  else if (clock.part === 'night' && clock.turn == null && clock.t >= 0) {
    if (clock.queue.length && clock.queue[0].at > clock.t && !mobs.some(m => m.wave)) { const d = clock.queue[0].at - clock.t; for (const q of clock.queue) q.at -= d; } // all beaten: the next ones come at once
    while (clock.queue.length && clock.queue[0].at <= clock.t && mobs.filter(m => m.wave).length < (clock.bloody ? RED.crowd : TUNE.crowd)) { const q = clock.queue.shift(); if (q.elite) eliteComes(); else comesOut(q.kind, {wave: true, tough: q.tough}); }
    hunters(dt);
    if ((clock.t > (nextRift() ? TUNE.nightMin : NIGHT.calm || 12) && !clock.queue.length && !mobs.some(m => m.wave)) || clock.t > (clock.bloody ? RED.max : TUNE.nightMax)) dawn();
  }
}

/* ---------- one tick ---------- */
function stepLoose(dt) {
  for (const c of coins) {
    c.age += dt; const dx = p.x - c.x, dy = p.y - 16 - c.y, d = Math.hypot(dx, dy);
    if (c.age > 0.45 && (c.mine || d < Math.max(34, K.magnet))) { c.x += dx / d * 330 * dt; c.y += dy / d * 330 * dt; if (d < 12) { c.gone = true; run.coins++; sfx.coin(); } continue; }
    c.vy = Math.min(300, c.vy + 700 * dt); fall(c, dt, 0, true); if (c.ground) c.vx = toward(c.vx, 0, 500 * dt);
  }
  coins = coins.filter(c => !c.gone);
  for (const b of bags) { b.wait -= dt; if (!b.ground) { b.vy += 600 * dt; fall(b, dt, 6, true); } else { b.age += dt; if (!land.includes(b.on)) b.ground = false; } }
  if (bags.some(b => b.age > TUNE.bagLife)) bags = bags.filter(b => b.age <= TUNE.bagLife);
}
function stepCamera(dt) {
  let goal = p.x + p.face * 46; const beam = beamView(); if (beam) goal = (beam.from + beam.to) / 2;
  const own = beam?.boss ? undefined : LEVEL.frame?.(); if (own !== undefined) goal = own; else if (!beam && awake() && Math.abs(boss.x - p.x) < 420) goal = (p.x + boss.x) / 2 - 20;
  cam += (clamp(goal - VIEW.w / 2, LEFT - VIEW.w / 2, WORLD.max - VIEW.w / 2) - cam) * Math.min(1, dt * 3.4);
}
function stepBits(dt) {
  for (const b of bits) { b.life -= dt; b.x += b.vx * dt; b.y += b.vy * dt; if (!b.text) b.vy += (b.glass ? -30 : 300) * dt; }
  bits = bits.filter(b => b.life > 0);
}
function step(dt) {
  if (state === 'ending') { stepBand(dt); const comes = mateComes(dt); if (!LEVEL.guest) stepBits(dt); if (LEVEL.ending && !comes) LEVEL.ending(dt); else { now += dt; if (!comes) ending += dt; for (const u of [...units]) if (gate && u.march !== undefined) stepMarcher(u, dt); if (ending > 7) { state = 'won'; won(); } } return; } // who comes along still walks in behind you
  if (state === 'play' && trip) { now += dt; stepTrip(dt); return; }
  if (state === 'play' && guide) { now += dt; stepGuide(dt); return; }
  if (state === 'play' && freeze > 0) { freeze -= dt; return; }
  now += dt; shake = Math.max(0, shake - 22 * dt);
  stepBits(dt);
  if (state !== 'play') return;
  if (hold) stepHold(dt);
  stats.time += dt; stepClock(dt); LEVEL.step?.(dt); stepPlayer(dt); stepArmy(); stepDuty(dt); stepBeasts(dt);
  for (const m of [...mobs]) if (state === 'play' && !m.dead) stepMob(m, dt);
  if (gate && !march) chooseMarch();
  stepBand(dt);
  for (const u of [...units]) stepUnit(u, dt * eliteTime(u.x));
  stepFolk(dt); stepCarried(dt);
  if (state === 'play') stepArrows(dt);
  if (state === 'play') stepBoss(dt);
  if (state === 'play') stepHazards(dt);
  stepPay(dt); stepLoose(dt); stepCamera(dt);
}
const words = w => typeof w === 'function' ? w() : w; // LEVEL.way: how to leave once the boss has fallen, LEVEL.how: how to hurt it, LEVEL.wake: the last thing to do before the fight
function goalText() {
  if (gate && locked() && !LEVEL.traitor) return ''; // the musician in the cage says it all (Arnaud, 29 December 2026: "hint we dont really need no?")
  if (gate) return words(LEVEL.way) || 'Climb the stairs to the next floor';
  if (awake()) return words(LEVEL.how) || 'Climb on your arrows and hit its core from above';
  if (eliteNow()) return `Beat ${ELITE.name.replace(/^The /, 'the ')}: it carries ${RARITY[BEST].name.toLowerCase()} gear`;
  if (clock.red || clock.turn != null) return 'A red moon rises: a big wave is coming';
  if (underAttack()) return clock.part === 'dusk' ? `Night ${clock.day} is coming` : clock.queue.length || mobs.some(m => m.wave) ? 'Hold the wall' : 'Night is almost over';
  if (mobs.some(m => m.raid)) return 'Beat the raiders before they reach your walls';
  if (jobs.length && !builders().length) return "Hire a builder at the builder's hut";
  if (farms.length && !folk.some(f => f.job === 'farmer') && idle().length) return 'Hire a farmer at your farm';
  if (!units.length && idle().length) return 'Hire an archer at the archer house';
  if (!idle().length && people() < room() && units.length < 6) return 'Invite villagers at the camp';
  if (!town.towers.length) return 'Build an archer tower beside a wall';
  if (town.stage === 0) return run.coins >= STAGES[1].cost ? 'Raise your base at the town hall' : 'Your farmers earn gold. Trees and chests help too';
  { const w = town.walls.find(w => w.stage < town.stage); if (w) return `Raise your walls to ${STAGES[w.stage + 1].walls}`; }
  if (town.walls.length < LINES.length) return nextLine() === null ? 'Burn the portal with the Eye' : 'Go past a wall to extend your town';
  if (units.length < 8) return 'Build up your army behind the walls';
  if (rifts.some(r => r.open)) return 'Burn the portal with the Eye';
  return words(LEVEL.wake) || `Wake ${LEVEL.boss} with the Eye`;
}
