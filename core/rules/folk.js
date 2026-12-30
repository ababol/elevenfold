// ElevenFold: the people. Villagers join at the camp, live in the houses, and learn a trade: archer, builder or farmer.
// folk = everyone without a weapon: {job: 'free' | 'builder' | 'farmer', x, task}. A task sends a free villager somewhere to become something.
let folk, camp, jobs, farms, chests, trees;

const within = (list, x, more = 0) => list.some(([a, b]) => x > a - more && x < b + more);
function resetFolk() {
  folk = []; jobs = []; games = []; waitlist = []; farms = [{x: FARMS[0], age: 99, grow: 0, purse: 0}]; chests = CHESTS.map(c => ({...c, open: false}));
  camp = {x: CAMP, guests: [], soon: 0, came: 0}; fillCamp();
  for (let i = 0; i < TUNE.startFolk; i++) folk.push(newFolk('free', -20 - i * 26));
  folk.push(newFolk('builder', 90));
  const kinds = ['tree-oak', 'tree-teal', 'tree-oak', 'tree-gold', 'tree-oak', 'tree-pink', 'tree-teal', 'tree-gold']; trees = [];
  const taken = [...RIFTS, CAMP, CAMP + 80, ...[-40, 0, 40].map(d => LEVEL.merchant + d), ...LINES.flatMap(x => [x, -x])];
  for (let i = 0; i < (WORLD.max - START + 120) / 86; i++) {
    const x = Math.round(START - 60 + i * 86 + noise(i, 21) * 46);
    // Twice as many trees to cut in the forest, next to none on the plain.
    for (const [at, n] of within(WOODS, x) ? [[x, i], [x + 43, i + 500]] : [[x, i]])
      if (noise(n, 22) >= (within(PLAINS, at) ? 0.85 : 0.16) && !taken.some(q => Math.abs(q - at) < 46) && !within(LEVEL.vistas, at)) trees.push({x: at, kind: kinds[n % 8], up: Math.round(noise(n, 9) * 6), cut: 0});
  }
}
// A level may draw some of its trees far away in the haze (LEVEL.front). Those are background: nobody can order or cut them (Arnaud, 2026-12-28: "we should not be able to cut tree in bg").
// front = {apart, under}: the front trees stand at least so far apart, and none in front of a step higher than under. Worked out from the places, because a saved game brings its own trees.
const farTree = (() => {
  let of = null, far = null;
  const sort = () => {
    of = trees; far = new Set(); let last = -1e9;
    for (const t of trees) if (t.x - last < LEVEL.front.apart || RUINS.some(r => r.y > LEVEL.front.under && t.x > r.x - 16 && t.x < r.x + r.w + 16)) far.add(t.x); else last = t.x;
  };
  return t => { if (!LEVEL.front) return false; if (of !== trees) sort(); return far.has(t.x); };
})();
// LEVEL.covers: where a level has built over its trees, so that nobody sees them any more.
// Who waits at the camp: look = their face, way = how far they still have to walk to the fire. A few newcomers a day fill it up to campFolk, people who come back up to campMost.
function fillCamp() { for (let i = camp.guests.length; i < TUNE.campFolk; i++) joinCamp((i * 3 + clock.day) % 8); }
function joinCamp(look, way = 0) { camp.guests.push({look, way, seat: freeSeat()}); }
const newFolk = (job, x, look = Math.floor(Math.random() * 8)) => ({job, x, look, cheer: 0, y: GROUND_Y, face: 1, mode: 'stand', run: 0, hurt: 0, seed: (++born * 0.618) % 1, task: null, farm: null}); // seeds spread people out evenly
let born = 0;
const idle = () => folk.filter(f => f.job === 'free' && !f.task && !f.home);
const builders = () => folk.filter(f => f.job === 'builder');
const farmers = farm => folk.filter(f => f.farm === farm).length;
const homes = () => TOWN.homes.filter(h => inTown(h[0])).length + (town.cottages?.length || 0);
const room = () => TUNE.hallRoom + homes() * STAGES[town.stage].home;
const young = f => f.job === 'baby' || f.job === 'teen';
const people = () => folk.filter(f => !f.home).length + units.reduce((n, u) => n + (u.came ? 0 : TROOPS[u.kind].people), 0); // who came along from the level before needs no house here (march.js)

// Sends the nearest free villagers to x. Once all of them are there, they turn into whatever was paid for.
function send(count, x, done) {
  const group = {left: count};
  for (const f of idle().sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x)).slice(0, count)) f.task = {x, group, done};
}
// Hired in advance (Arnaud, 2026-12-23: "you can queue recruitment even if no villager available"): paid now, and the next free villager goes there. First paid, first served. The flags under the banner show how many are still to come (comingTo, view.js).
let waitlist = [];
const waitingAt = x => waitlist.filter(w => w.x === x).length;
// Everyone who is paid for there and has not taken up the job yet: still to be found, or on the way (Arnaud, 2026-12-25: "it should be the case even if you are not waiting").
const comingTo = x => x === undefined ? 0 : waitingAt(x) + folk.filter(f => f.task && !f.task.group.over && f.task.x === x).length + units.filter(u => u.crew && u.crew.x === x).length;
const hire = (x, done) => { waitlist.push({x, done}); serve(); sfx.pick(); };
function serve() { while (waitlist.length && idle().length) { const w = waitlist.shift(); send(1, w.x, w.done); } }
// The place where you hire: its price, or a villager with a cross once enough people are paid for there. need: where holding E leads when nobody is free. more.now: nothing is paid in advance there.
function hirePlace(add, x, label, cost, done, more) {
  if (asks) return asks.set(x, done);
  if (!idle().length && (more.now || waitingAt(x) >= TUNE.waitMost)) add(x, 'No free villager. Invite some at the camp', 0, null, {...more, lock: 'folk'}); else add(x, label, cost, () => hire(x, done), {...more, need: idle().length ? '' : 'folk'});
}
// Everything that gets built is paid first, then waits for a builder.
function order(key, x, seconds, done) { jobs.push({key, x, left: seconds, need: seconds, done}); if (near(x)) sfx.hammer(); }
const jobAt = key => jobs.find(j => j.key === key);
// Once the last portal is closed and its monsters are beaten, builders work through dusk and night as by day. Farmers sleep as usual (Arnaud, 2026-12-30: "night can happen", "but builder can work during night", "farmer go to sleep as usual").
const workHours = () => clock.part === 'day' || !nextRift() && !mobs.some(m => m.wave || m.raid);
// No one works outside at night, or next to an enemy.
const calm4work = x => (workHours() || Math.abs(x) < front(Math.sign(x) || 1)) && !mobs.some(m => Math.abs(m.x - x) < 200 && (m.awake || m.wave || m.raid || Math.abs(m.x - x) < 120));

// A broken wall is rebuilt at night too, as soon as no enemy is near.
// By day builders go on with a guard beside them, until a monster is right in front of them (Arnaud, 2026-12-28: "mob are constantly attacking so my builder flee and dont build").
const calmAt = j => calm4work(j.x) || workHours() && guarded(j.x) && !mobs.some(m => Math.abs(m.x - j.x) < TUNE.flee.holds) || /^rebuild/.test(j.key) && !mobs.some(m => !idler(m) && Math.abs(m.x - j.x) < 260);

function walkTo(f, x, speed, dt, slack = 4) {
  const gap = x - f.x; if (Math.abs(gap) <= (f.mode === 'go' ? slack : slack + 10)) { if (f.mode === 'go') f.mode = 'stand'; return true; }
  const v = speed * dt; f.x += clamp(gap, -v, v); f.face = Math.sign(gap); f.run += v; f.mode = 'go'; return false;
}
// The first farm stands from the start. Every longer wall opens one more plot, and a builder makes the farm there (Arnaud, 2026-12-23).
const farmPlots = () => FARMS.filter(x => inTown(x) && !farms.some(f => f.x === x));
function stepCamp(dt) {
  for (const o of camp.guests) o.way = Math.max(0, o.way - 70 * dt);
  if (clock.part !== 'day' || camp.came >= TUNE.campDay || camp.guests.length >= TUNE.campFolk || mobs.some(m => Math.abs(m.x - camp.x) < 260)) return;
  if ((camp.soon += dt) > TUNE.newcomer) { camp.soon = 0; camp.came++; joinCamp(Math.floor(Math.random() * 8), 330); }
}
// People without a weapon run as soon as they see a monster (Arnaud, 2026-12-23). Behind a standing wall they don't see it.
const walledOff = (a, b) => town.walls.some(w => w.hp > 0 && w.x > Math.min(a, b) && w.x < Math.max(a, b));
const guarded = x => state === 'play' && heroes().some(q => Math.abs(q.x - x) < 240) || units.some(u => !TROOPS[u.kind].siege && Math.abs(u.x - x) < 200);
const idler = m => m.home && !m.awake;
// A broken wall comes first: whoever goes to rebuild one doesn't fear guards that have not noticed anybody, and those leave them alone (stepMob).
const rebuilds = f => f.job === 'builder' && jobs.some(j => /^rebuild/.test(j.key));
const inSight = (x, m, reach) => { const d = Math.abs(m.x - x); return d < reach && d < (guarded(x) ? TUNE.flee.guarded : idler(m) ? TUNE.flee.idle : reach) && !walledOff(x, m.x); };
// Nobody sets out while a monster stands on their way or close to the end of it.
function clearWay(f, x) {
  const lo = Math.min(f.x, x), hi = Math.max(f.x, x);
  return !mobs.some(m => !(idler(m) && rebuilds(f)) && ((m.x > lo && m.x < hi && !guarded(m.x)) || inSight(m.x >= hi ? hi : lo, m, TUNE.flee.clear)));
}
// The last safe place before the first monster on the way to x: they wait there for you or a soldier, where you can see them.
function waitBefore(f, x) {
  const m = mobs.filter(m => m.x > Math.min(f.x, x) - 160 && m.x < x + 160).sort((a, b) => a.x - b.x)[0]; if (!m || !idler(m)) return null;
  const at = Math.min(x, m.x - TUNE.flee.idle - 60); return at > edge(1) + 40 ? at : null;
}
const hideAt = (f, x, dt) => { if (clearWay(f, x)) walkTo(f, x, 170, dt, 8); else f.mode = 'stand'; };
function runAway(f, shelter, dt) {
  let foe = null; for (const m of mobs) if (!(idler(m) && rebuilds(f)) && inSight(f.x, m, TUNE.flee.sees) && (!foe || Math.abs(m.x - f.x) < Math.abs(foe.x - f.x))) foe = m;
  if (foe) { if (!(f.flee > 0) || Math.abs(foe.x - f.x) < 110) f.away = Math.sign(f.x - foe.x) || -1; f.flee = TUNE.flee.calm; }
  if (!(f.flee > 0)) return false; f.flee -= dt;
  // Home if it lies that way, or else just away from it; inside the town they stay inside.
  const end = f.x < edge(1) ? edge(1) - 40 : f.x + 300, x = f.away < 0 ? Math.max(LEFT + 25, foe ? Math.min(shelter, f.x - 80) : Math.min(shelter, f.x)) : Math.max(f.x, Math.min(end, f.x + 300));
  walkTo(f, x, TUNE.flee.speed, dt); return true;
}
// Every builder swings on their own beat; the tool lands each time it passes a whole number (posePerson in view/people.js draws it, view/../sound.js plays it).
// Someone who hammers stops after four hits to set the next nail.
const lands = (f, n) => f.mode === 'chop' || n % 5 !== 0;
function knock(f, dt) {
  const was = f.beat ?? f.seed * 5, n = Math.floor(f.beat = was + dt * TUNE.beat); if (n === Math.floor(was) || !lands(f, n)) return;
  f.hits = (f.hits || 0) + 1; if (near(f.x)) sfx.hammer(); burst(f.x + f.face * 17, f.mode === 'chop' ? 298 : 294, f.mode === 'chop' ? ['#c98d45', '#7ccb4a'] : ['#ffd98a', '#fff', '#c98d45'], 4, 70);
}
const beyond = x => x > (front(1) || LINES[0]) + 20;
/* Families (Arnaud, 2026-12-23): at night farmers and builders go home, two by two. Villagers without a job wait outside, day and night. A couple that slept at home may have a child, who plays around town, becomes a teenager after two days and a grown villager without a job after four. */
// The faces take turns (FACES in view/people.js): a woman, a man, a woman ... Everyone who lives in a house, a woman and a man side by side as long as there are both, so that they share one.
const woman = f => f.look % 2 === 0;
const settled = () => { const all = folk.filter(f => !f.home && (f.job === 'farmer' || f.job === 'builder')), w = all.filter(woman), m = all.filter(f => !woman(f)), n = Math.min(w.length, m.length), r = []; for (let i = 0; i < n; i++) r.push(w[i], m[i]); return [...r, ...w.slice(n), ...m.slice(n)]; };
// Who sleeps where right now: [{x: the house, who: the grown ones in it, love: a child comes in the morning}]. view/hud.js shows it above the roof.
const beds = () => {
  const list = [...TOWN.homes.map(h => h[0]), ...town.cottages.map(c => c.x)], r = new Map(); // all of them: whoever sleeps in one stays there when the wall before it falls
  for (const f of folk) if (f.inside && !f.home && !young(f)) { const x = list.reduce((a, b) => Math.abs(b - f.x) < Math.abs(a - f.x) ? b : a); r.has(x) ? r.get(x).push(f) : r.set(x, [f]); }
  return [...r].map(([x, who]) => ({x, who, love: who.filter(f => f.love).length === 2}));
};
// Only two grown ones, a woman and a man, asleep in the same house (Arnaud, 2026-12-30). Once a night, as soon as there is such a couple, it is decided whether they have a child.
const roomForChild = () => TUNE.family.births && folk.filter(young).length < TUNE.family.most && people() < room();
function courtship() {
  if (clock.part === 'day' || clock.wooed === clock.day || !roomForChild()) return;
  const pairs = beds().map(b => [b.who.find(woman), b.who.find(f => !woman(f))]).filter(q => q[0] && q[1]); if (!pairs.length) return;
  clock.wooed = clock.day; if (Math.random() < TUNE.family.chance) for (const f of pairs[Math.floor(Math.random() * pairs.length)]) f.love = true;
}
const houses = () => [...TOWN.homes.filter(h => inTown(h[0])).map(h => h[0]), ...town.cottages.map(c => c.x)].filter(x => x < (front(1) || LINES[0]));
// Where a builder belongs: the first one to the hut, the next to the house furthest out, and so on (tower defence test: a house in a garden shortens the walk to the far walls).
const bases = () => [HUT.x, ...town.cottages.map(c => c.x).filter(x => x < front(1)).sort((a, b) => b - a)];
const baseOf = f => { const l = bases(); return l[builders().indexOf(f) % l.length] ?? HUT.x; };
const lost = farm => farm.x > front(1); // a farm behind a broken wall gives nothing until the wall stands again
const houseOf = f => { const home = f.job === 'builder' ? baseOf(f) : f.farm?.x; if (home > LINES[0]) { const l = houses(); if (l.length) return l.sort((a, b) => Math.abs(a - home) - Math.abs(b - home))[0]; } const list = houses(), i = young(f) ? f.house || 0 : Math.floor(settled().indexOf(f) / 2); return list.length ? list[i % list.length] : null; }; // children live with their parents
function goHome(f, dt) {
  if (f.job === 'free' || f.job === 'wanderer') { f.inside = false; return false; }
  const work = f.job === 'builder' && (jobs.some(j => calmAt(j) && clearWay(f, j.x)) || town.walls.some(w => w.hp > 0 && w.hp < w.max && !(w.calm < 5) && calm4work(w.x - w.side * 40) && clearWay(f, w.x - w.side * 44)));
  if (clock.part === 'day' || work || f.task) { f.inside = false; return false; } if (f.inside) return true;
  const x = houseOf(f); if (x === null || !clearWay(f, x) || !walkTo(f, x + (f.seed - 0.5) * 16, 170, dt)) return x !== null && f.mode === 'go' && clearWay(f, x);
  f.inside = true; f.mode = 'stand'; f.flee = 0; return true;
}
// Each morning: children get older, and one is born if its parents slept through at home.
function growUp() {
  const F = TUNE.family; for (const f of folk) if (young(f)) { f.age++; if (f.age >= F.adult) { if (f.game) stopGame(f.game); f.job = 'free'; f.cheer = 2; say(f.x, f.y - 46, 'A child has grown up'); } else if (f.age >= F.teen) f.job = 'teen'; }
  const bed = beds().find(b => b.love); for (const f of folk) delete f.love; if (!bed || !roomForChild()) return;
  folk.push({...newFolk('baby', bed.x), age: 0, house: Math.max(0, houses().indexOf(bed.x))}); chord([659, 784, 988]); say(bed.x, 262, 'A child is born');
}
// Children play: alone (hopping, spinning, looking at something in the grass), tag, or ball. f.act is what one does now, the names are those of view/play.js.
// f.game = {kind, a, b, t}: two of them in one game; a leads it. A ball goes to and fro: from = who throws, at = seconds in this throw.
const ALONE = {baby: ['hop', 'hop', 'spin', 'crouch', 'sit', 'clap', 'wave'], teen: ['sit', 'hop', 'spin', 'crouch', 'wave', 'stand']}, PACES = {baby: [11, 40], teen: [21, 74]}; // walking and running, px a second, as their feet need it
const BALL = {throw: 0.9, leaves: 0.5, lands: 1.15, again: 2.1};
let games = [];
const playEdge = () => [-360, Math.max(60, (front(1) || LINES[0]) - 90)];
function stopGame(g) { for (const f of [g.a, g.b]) if (f.game === g) { f.game = null; f.act = 'stand'; f.rest = 0.5 + Math.random(); } games = games.filter(o => o !== g); }
function startGame(a, b) {
  const kind = Math.random() < 0.5 ? 'ball' : 'tag', [lo, hi] = playEdge(), wide = a.job === 'teen' && b.job === 'teen' ? 74 : 50, mid = clamp((a.x + b.x) / 2, lo + 50, hi - 50), g = {kind, a, b, t: kind === 'ball' ? 12 + Math.random() * 8 : 7 + Math.random() * 5, from: a, at: 0, spots: a.x < b.x ? [mid - wide / 2, mid + wide / 2] : [mid + wide / 2, mid - wide / 2]};
  a.game = b.game = g; a.dir = Math.sign(a.x - b.x) || 1; games.push(g);
}
function playTogether(f, g, dt) {
  const other = f === g.a ? g.b : g.a, [lo, hi] = playEdge(); if (f === g.a) g.t -= dt;
  if (g.kind === 'ball') {
    const here = walkTo(f, g.spots[f === g.a ? 0 : 1], PACES[f.job][1], dt, 3); if (f === g.a) g.ready = false; f.set = here; if (!here) { f.act = 'run'; return; }
    f.face = Math.sign(other.x - f.x) || 1; f.act = 'stand'; if (!other.set) return; g.ready = true; if (f === g.a) { g.at += dt; if (g.at > BALL.again) { g.at = 0; g.from = g.from === g.a ? g.b : g.a; if (g.t <= 0) return stopGame(g); } }
    f.act = f === g.from ? g.at < BALL.throw ? 'throw' : 'stand' : g.at > 0.35 && g.at < BALL.lands + 0.3 ? 'catch' : 'stand'; return;
  }
  // Tag: a runs, b is after them. Once caught they change places.
  const runs = f === g.a, d = other.x - f.x; if (runs) { if (f.x < lo + 12) f.dir = 1; if (f.x > hi - 12) f.dir = -1; if (Math.abs(d) < 70 && Math.sign(d) === f.dir && Math.random() < dt * 3) f.dir *= -1; }
  if (!runs && (g.wait = (g.wait ?? 0.8) - dt) > 0) { f.mode = 'stand'; f.act = 'clap'; f.face = Math.sign(d) || f.face; return; }
  const v = PACES[f.job][1] * (runs ? 0.8 : 1); walkTo(f, runs ? clamp(f.x + f.dir * 40, lo, hi) : other.x, v, dt, 2); f.act = !runs && Math.abs(d) < 26 ? 'tag' : 'run';
  if (!runs && Math.abs(d) < 9) { if (g.t <= 0) { stopGame(g); f.act = 'clap'; other.act = 'hop'; f.rest = other.rest = 1.6; } else { g.a = f; g.b = other; f.dir = -other.dir || 1; g.wait = 0.9; } } else if (g.t < -6) stopGame(g);
}
function romp(f, dt) {
  if (f.game) { const g = f.game, o = f === g.a ? g.b : g.a; if (o.game !== g || !young(o) || o.inside || o.flee > 0) stopGame(g); else { playTogether(f, g, dt); return true; } }
  f.rest = (f.rest || 0) - dt; const [lo, hi] = playEdge();
  if (f.rest > 0) { f.mode = 'stand'; f.act ||= 'stand'; return true; }
  if (f.goal === undefined) {
    const free = folk.filter(o => o !== f && young(o) && !o.game && !o.inside && !(o.flee > 0) && Math.abs(o.x - f.x) < 420).sort((a, b) => Math.abs(a.x - f.x) - Math.abs(b.x - f.x))[0];
    if (free && Math.random() < 0.6) { startGame(f, free); free.goal = undefined; return true; }
    const near = folk.find(o => o !== f && young(o) && Math.random() < 0.6); f.goal = clamp(near ? near.x + (Math.random() - 0.5) * 70 : f.x + (Math.random() - 0.5) * 240, lo, hi); f.quick = Math.random() < (f.job === 'baby' ? 0.7 : 0.35);
  }
  f.act = f.quick ? 'run' : 'walk';
  if (walkTo(f, f.goal, PACES[f.job][f.quick ? 1 : 0], dt, 3)) { f.goal = undefined; const l = ALONE[f.job]; f.act = l[Math.floor(Math.random() * l.length)]; f.rest = f.act === 'sit' || f.act === 'crouch' ? 4 + Math.random() * 5 : 1.6 + Math.random() * 2.4; }
  return true;
}
// Builders without work fish at the water in front of the base (Arnaud, 2026-12-24: "if builder are doing nothing they can just fish in the base").
// f.bank: 0 on the road, 1 at the water's edge. f.fish: {t: seconds since they threw the line, bite: when a fish bites, lucky: whether it stays on}
const FISHING = [-236, -150, -345, -62, -410, 30, 170, 235];
function goFishing(f, dt) { if (LEVEL.dry) return false;
  const i = folk.filter(o => o.job === 'builder').indexOf(f), x = FISHING[i % FISHING.length] + Math.floor(i / FISHING.length) * 22; if (!clearWay(f, x)) return false;
  if (f.mode === 'fish') f.wet = true; else if (walkTo(f, x, Math.abs(f.x - x) > 200 ? 170 : 75, dt, 3)) { f.wet = true; f.mode = 'go'; f.face = i % 2 ? 1 : -1; f.run += 60 * dt; f.bank = Math.min(1, (f.bank || 0) + dt / 1.1); if (f.bank >= 1) { f.mode = 'fish'; f.fish = null; } }
  if (f.mode !== 'fish') return true;
  f.fish ||= {t: 0, bite: 7 + Math.random() * 11, lucky: Math.random() < 0.7}; if ((f.fish.t += dt) > f.fish.bite + 4.6) f.fish = null; return true;
}
function stepFolk(dt) {
  stepCamp(dt); serve();
  for (const f of [...folk]) {
    if (f.bank && !f.wet) { f.bank = Math.max(0, f.bank - dt / 0.9); if (f.mode === 'fish') f.mode = 'stand'; } f.wet = false;
    f.y = standAt(f.x); f.hurt = Math.max(0, f.hurt - dt); f.cheer = Math.max(0, f.cheer - dt);
    if (f.home) { // back to the camp, where you can hire them again
      if (walkTo(f, camp.x + SEATS[freeSeat()], 105, dt)) { folk = folk.filter(o => o !== f); if (camp.guests.length < TUNE.campMost) joinCamp(f.look); } continue; }
    const shelter = (f.seed - 0.5) * 150, scared = !calm4work(f.x);
    if (goHome(f, dt) || runAway(f, shelter, dt)) { if (young(f)) f.act = f.mode === 'go' ? 'run' : 'stand'; if (f.game) stopGame(f.game); continue; } if (young(f) && romp(f, dt)) continue; f.out = null;
    if (f.job === 'free') {
      if (!f.task && f.cheer) { f.mode = 'cheer'; continue; } if (f.mode === 'cheer') f.mode = 'stand';
      if (!f.task) { if (clearWay(f, 30)) walkTo(f, 30 + (f.seed - 0.5) * 190, // not in front of the priest
         Math.abs(f.x) > 260 ? 150 : 60, dt, 8); continue; }
      const t = f.task; if (!clearWay(f, t.x)) { hideAt(f, shelter, dt); continue; } if (!walkTo(f, t.x, 165, dt)) continue;
      if (!f.arrived) { f.arrived = true; t.group.left--; }
      if (t.group.left > 0) continue;
      if (!t.group.over) { t.group.over = true; t.done(f); f.task = null; f.arrived = false; } else folk = folk.filter(o => o !== f);
    } else if (f.job === 'builder') {
      const near2me = (a, b) => Math.abs(a.x - f.x) - Math.abs(b.x - f.x), todo = jobs.filter(j => calmAt(j) && !town.walls.some(w => w.hp <= 0 && j.key === 'raise' + w.x)).sort(near2me), open = todo.find(j => clearWay(f, j.x)); let near;
      const hurtWalls = town.walls.filter(w => w.hp > 0 && w.hp < w.max && !(w.calm < 5) && calm4work(w.x - w.side * 40) && clearWay(f, w.x - w.side * 44)).sort((a, b) => Math.abs(a.x - f.x) - Math.abs(b.x - f.x))[0]; // a broken one waits for your coin
      if (open && beyond(open.x)) f.out = open.x; else if (!open && todo.length && workHours() && beyond(todo[0].x)) f.out = todo[0].x; // guards come along
      if (open) {
        const side = folk.filter(o => o.job === 'builder').indexOf(f) % 2 ? 1 : -1; if (!walkTo(f, open.x + side * (open.tree ? 28 : 18 + (open.wide || 0)), 170, dt)) continue;
        f.mode = open.tree ? 'chop' : 'build'; f.face = -side; open.left -= dt; knock(f, dt);
        if (open.left <= 0 && jobs.includes(open)) { jobs = jobs.filter(j => j !== open); open.done(f); }
      } else if (hurtWalls) {
        if (!walkTo(f, hurtWalls.x - hurtWalls.side * (44 + f.seed * 16), 170, dt)) continue;
        const w = hurtWalls, more = dt * Math.max(TUNE.mend, w.max / 25), side = w.side; f.mode = 'build'; f.face = side; knock(f, dt);
        w.hp = Math.min(w.max, w.hp + more);
      } else if (workHours() && todo.length && (f.waits = waitBefore(f, todo[0].x)) !== null && clearWay(f, f.waits)) walkTo(f, f.waits, 150, dt, 8);
      else if (near = workHours() && jobs.find(j => beyond(j.x) && guarded(j.x) && Math.abs(f.x - j.x) < 420 && clearWay(f, j.x - TUNE.flee.back))) { f.out = near.x; walkTo(f, near.x - TUNE.flee.back - f.seed * 40, 170, dt, 8); } // chased off a guarded place: they wait a few steps behind it, not back in town
      else if (workHours() && !scared && (f.far = jobs.find(j => beyond(j.x) && j.x > front(1))) && clearWay(f, front(1) - 80)) walkTo(f, front(1) - 80 - f.seed * 46, 170, dt, 8); // work waits out on the road: they wait for a quiet moment behind the last wall, not back at the hall
      else if (baseOf(f) > HUT.x && !scared && clearWay(f, baseOf(f))) walkTo(f, baseOf(f) + (f.seed - 0.5) * 90, Math.abs(f.x - baseOf(f)) > 200 ? 170 : 60, dt, 8);
      else if (clock.part === 'day' && !scared && goFishing(f, dt)) {}
      else if (!clearWay(f, HUT.x)) hideAt(f, shelter, dt); else walkTo(f, scared || clock.part !== 'day' ? shelter : HUT.x + (f.seed - 0.5) * 70, Math.abs(f.x - HUT.x) > 200 ? 170 : 60, dt, 8);
    } else {
      const farm = f.farm; if (lost(farm)) farm.grow = f.crop = 0; if (clock.part !== 'day' || lost(farm) || !calm4work(farm.x) || !clearWay(f, farm.x)) { hideAt(f, shelter, dt); continue; }
      if (!walkTo(f, farm.x + (folk.find(o => o.farm === farm) === f ? -34 : 12) + (f.row || 0) * 11, Math.abs(f.x - farm.x) > 90 ? 165 : 40, dt)) continue;
      f.mode = 'work'; if (Math.random() < dt / 7) { f.row = Math.floor(Math.random() * 3); f.mode = 'stand'; }
      // Each farmer earns their own coins (Arnaud, 2026-12-23): one per crop, seen above their head.
      if ((f.coins || 0) < TUNE.carry.farmer) { f.crop = (f.crop || 0) + dt / TUNE.cropTime; farm.grow = Math.max(...folk.filter(o => o.farm === farm).map(o => o.crop || 0)); if (f.crop >= 1) { f.crop = 0; earn(f, 1); } }
    }
  }
  for (const f of farms) f.age += dt; courtship();
}
// An enemy's hit costs someone their job. They walk back to the camp, enemies leave them alone, and you can hire them again there (Arnaud, 2026-12-23).
function hurtFolk(f) {
  if (f.home || !folk.includes(f)) return; spill(f); f.hurt = 1.4; burst(f.x, f.y - 20, ['#ff7a5c', '#fff'], 8);
  if (f.task && !f.task.group.over) waitlist.unshift({x: f.task.x, done: f.task.done}); say(f.x, f.y - 46, `Your ${f.job === 'free' ? 'villager' : f.job} goes back to the camp`, '#ffb0a0');
  f.home = true; f.job = 'free'; f.farm = f.task = null; f.arrived = false; f.mode = 'stand';
}
const targets = () => [...units.filter(u => !(u.lift > 9)), ...folk.filter(f => !f.home && !f.inside && !young(f))]; // whom enemies go for. Never archers up on a tower or a wall, never children, and nobody indoors
// Farmers, builders and soldiers carry what they earn, and hand it over when they meet you, as in Kingdom Two Crowns (Arnaud, 2026-12-23).
// earn() gives back what they had no room for.
function earn(who, n) {
  const more = Math.min(n, Math.max(0, (who.job === 'farmer' ? TUNE.carry.farmer : TUNE.carry.other) - (who.coins || 0)));
  if (more > 0) { who.coins = (who.coins || 0) + more; who.earned = 1.1; } return n - more;
}
// Whoever is hit out of their job or dies leaves the coins where they stood.
function spill(who) { if (who.coins) dropCoins(who.x, (who.y ?? standAt(who.x)) - 14, who.coins); who.coins = 0; }
function stepCarried(dt) {
  for (const who of [...folk, ...units]) {
    if (who.earned > 0) who.earned -= dt;
    if (!who.coins || state !== 'play' || Math.abs(p.x - who.x) > TUNE.carry.meet || p.y < standAt(who.x) - 80) continue;
    for (let i = 0; i < who.coins; i++) coins.push({x: who.x, y: (who.y ?? standAt(who.x)) - 26, vx: (Math.random() - 0.5) * 90 + p.vx * 0.5, vy: -130 - Math.random() * 90, age: -i * 0.07, mine: true});
    who.coins = 0;
  }
}
// Where they wait around the fire of the camp.
const SEATS = [47, 91, 142, 176, 8], campSpot = o => camp.x + SEATS[o.seat] + o.way;
const freeSeat = () => Math.max(0, SEATS.findIndex((_, i) => !camp.guests.some(o => o.seat === i)));
const cheer = () => { for (const f of idle()) f.cheer = 1.4 + f.seed; };
function dawnFolk() {
  growUp(); for (const f of folk) f.inside = false; cheer();
  camp.came = 0; camp.soon = TUNE.newcomer - 1;
  for (const t of trees) if (t.cut && clock.day - t.cut >= TUNE.regrow) t.cut = 0;
}
// What the people add to the list of things you can use with E.
function folkSpots(add, work) {
  const full = people() >= room(), c = camp;
  // You ask the one you stand next to, wherever they sit (Arnaud, 2026-12-24: "a better hitbox").
  for (const o of c.guests) add(campSpot(o), full ? 'Your houses are full. Extend or raise your base' : 'Invite a villager to your town', full ? 0 : TUNE.invite, full ? null : () => {
    const x = campSpot(o); c.guests = c.guests.filter(g => g !== o); folk.push(newFolk('free', x, o.look)); chord([523, 659]); say(x, 262, 'A villager joins you');
  }, {reach: 62, who: o});
  hirePlace(add, HUT.x, "Builder's hut: hire a builder", TUNE.builder, f => { f.job = 'builder'; chord([392, 523]); }, {reach: 30});
  for (const farm of farms) if (!lost(farm)) {
    const coming = folk.filter(f => f.task?.x === farm.x).length + waitingAt(farm.x);
    if (farmers(farm) + coming < TUNE.farmHands) hirePlace(add, farm.x, `Hire a farmer (${farmers(farm) + coming} of ${TUNE.farmHands})`, TUNE.farmer, f => { f.job = 'farmer'; f.farm = farm; chord([392, 494]); }, {reach: 40});
  }
  // Every tree up to the next portal can be cut (Arnaud, 2026-12-23: "we should"). Builders walk there by day, and at night once every portal is closed.
  for (const t of trees) if (!t.cut && !farTree(t) && !LEVEL.covers?.(t.x) && t.x > 0 && !inTown(t.x, 60) && t.x < (nextRift()?.x ?? WORLD.max) - 120)
    work('tree' + t.x, t.x, 'Cut this tree', TUNE.tree, 5, f => { t.cut = clock.day; earn(f, TUNE.wood); burst(t.x, floorAt(t.x) - 42, ['#7ccb4a', '#c98d45', '#fff'], 24, 130); }, {reach: 21, last: 30, tree: t});
  for (const c of chests) if (!c.open) add(c.x, 'Open the chest', 0, () => {
    c.open = true; dropCoins(c.x, c.y, c.coins); chestLoot(c); sfx.loot(); burst(c.x, c.y - 14, [RARITY[c.q].color, '#ffd766', '#fff'], 20 + c.q * 10, 150);
  }, {y: c.y, first: 20});
}
