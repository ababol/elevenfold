// The developer menu (Arnaud, 2026-12-23: "jump to different part of scenario when i press esc"). Pause, then Developer.
// Each jump starts a new run and sets the garden up as it would be at that moment: the town, the army, the people, the coins, the time.
// To add one: a line in JUMPS. day, part ('day' | 'dusk' | 'night'), t = seconds into that part, x = where you stand, town = a line of DEV_TOWNS, rifts = how many are closed, more = anything else.
const DEV_TOWNS = [ // hall = level of the base (0 to 3), lines = walls to the right, wall = level of walls and towers
  {hall: 0, lines: 1, wall: 0, towers: 0, farms: 1, coins: 10},
  {hall: 1, lines: 1, wall: 1, towers: 1, farms: 1, builders: 1, farmers: 2, free: 2, archers: 3, knights: 1, coins: 12, gear: 1},
  {hall: 2, lines: 2, wall: 2, towers: 2, farms: 2, builders: 2, farmers: 4, free: 2, archers: 6, knights: 3, ballistas: 1, coins: 18, gear: 2},
  {hall: 2, lines: 4, wall: 2, towers: 4, farms: 4, houses: 1, builders: 3, farmers: 8, free: 2, archers: 10, knights: 5, coins: 25, gear: 4},
  {hall: 3, lines: 5, wall: 3, towers: 5, farms: 6, houses: 2, builders: 3, farmers: 9, free: 2, archers: 14, knights: 7, ballistas: 1, coins: 40, gear: 5},
  {hall: 3, lines: 6, wall: 3, towers: 6, farms: 8, houses: 2, builders: 4, farmers: 12, free: 2, archers: 18, knights: 8, ballistas: 1, coins: 50, gear: 5},
];
const JUMPS = [
  {group: 'Days', id: 'day1', name: 'Day 1', day: 1, town: 0, x: 30},
  {group: 'Days', id: 'day2', name: 'Day 2', day: 2, town: 1, x: 60},
  {group: 'Days', id: 'day4', name: 'Day 4', day: 4, town: 2, x: 60},
  {group: 'Days', id: 'day6', name: 'Day 5', day: 5, town: 3, x: 60},
  {group: 'Days', id: 'day8', name: 'Day 7', day: 7, town: 4, rifts: 1, x: 60},
  {group: 'Nights', id: 'night1', name: 'Night 1', day: 1, part: 'dusk', t: 8, town: 0, x: 440, more: () => { devTroop('kip', 2); }},
  {group: 'Nights', id: 'night2', name: 'Night 2', day: 2, part: 'dusk', t: 8, town: 1, x: 440},
  {group: 'Nights', id: 'night4', name: 'Night 4', day: 4, part: 'dusk', t: 8, town: 2, x: 960},
  {group: 'Nights', id: 'night6', name: 'Night 5', day: 5, part: 'dusk', t: 8, town: 3, x: 2400},
  {group: 'Nights', id: 'night8', name: 'Night 7', day: 7, part: 'dusk', t: 8, town: 4, rifts: 1, x: 3680},
  {group: 'Places', id: 'camp', name: 'Camp', day: 2, town: 1, x: CAMP - 70},
  {group: 'Places', id: 'ropeway', name: 'Logs over the road', day: 2, town: 1, x: 3130},
  {group: 'Places', id: 'hoist', name: 'The high hoist tower', day: 5, town: 3, rifts: 1, x: 2990},
  {group: 'Places', id: 'rails', name: 'The boss from afar', day: 8, town: 5, rifts: 2, x: 4720},
  {group: 'Nights', id: 'riders', name: 'Pups on your arrows', day: 3, part: 'dusk', t: 8, town: 1, x: 470, more: () => { rope.dir = -1; rope.v = -ROPE.speed; for (const l of logs) if (l.front && l.x > 700 && l.x < 2600) { const y = GROUND_Y - l.up + 118; arrows.push({x: l.x - 9, y, vx: 300, vy: 0, a: 0, age: 0, mode: 'planted', log: l, hold: 90, struck: new Set(), ghost: true}); } }},
  {group: 'Fights', id: 'five', name: 'All five monsters', day: 4, town: 2, x: 3000, more: () => { mobs = []; ['dewcap', 'tuskling', 'stinger', 'thornboar', 'pebbler'].forEach((k, i) => { spawnMob(k, 3330 + i * 90, {awake: true}); mobs.at(-1).sway = i; }); }},
  {group: 'Fights', id: 'rift1', name: 'Portal 1', day: 5, town: 3, x: RIFTS[0] - 350, army: true},
  {group: 'Fights', id: 'rift2', name: 'Portal 2', day: 7, town: 4, rifts: 1, x: RIFTS[1] - 400, army: true},
  {group: 'Fights', id: 'boss1', name: 'Boss', day: 8, town: 5, rifts: 2, x: LINES[LAST] - 40},
  {group: 'Fights', id: 'boss2', name: 'Boss, second part', day: 8, town: 5, rifts: 2, x: BOSS_HOME - 420, army: true, more: () => devBoss(2)},
  {group: 'Fights', id: 'boss3', name: 'Boss, last part', day: 8, town: 5, rifts: 2, x: BOSS_HOME - 420, army: true, more: () => devBoss(3)},
  {group: 'Fights', id: 'ending', name: 'Way to the castle', day: 8, town: 5, rifts: 2, x: BOSS_HOME - 420, more: () => { devBoss(3); boss.aloft = 1; boss.hits = TUNE.boss.lives[2] - 1; hitCore(); mobs = []; shots = []; }},
];
const HELPS = [ // these change the game you are in
  {id: 'coins', name: '20 coins', act: () => { run.coins += 20; }},
  {id: 'hearts', name: 'Full hearts', act: () => { p.hp = K.maxHp; p.arrows = K.quiver; }},
  {id: 'folk', name: '3 villagers', act: () => { for (let i = 0; i < 3; i++) folk.push(newFolk('free', p.x - 30 - i * 24)); }},
  {id: 'dusk', name: 'Evening now', act: () => { if (clock.part === 'day') clock.t = TUNE.day; }},
  {id: 'dawn', name: 'Next morning', act: () => { mobs = mobs.filter(m => !m.wave && !m.raid); clock.due = null; dawn(); }},
];
function devTroop(kind, n) { for (let i = 0; i < n; i++) { recruit(SHOPS.find(o => o.kind === kind), i % 8); units.at(-1).x = -40; } }
function devBoss(phase) {
  calmBoss(BOSS_HOME - 60); boss.phase = phase; boss.mode = 'idle'; boss.t = 2.5; boss.dir = -1;
  if (phase === 2) sawBegins(); if (phase === 3) hoistBegins();
}
function devTown(T) {
  town.stage = town.from = T.hall; town.hall = {hp: STAGES[T.hall].hall, max: STAGES[T.hall].hall, hit: 0};
  for (let i = 1; i < T.lines; i++) town.walls.push(newWall(i));
  for (const w of town.walls) { w.stage = w.from = T.wall; w.hp = w.max = wallHp(T.wall); }
  town.towers = TOWERS.slice(0, T.towers).map(x => ({x, age: 99, stage: T.wall, from: T.wall}));
  for (const x of FARMS.slice(1, T.farms)) farms.push({x, age: 99, grow: 0, purse: 0}); for (const [x] of COTTAGES.slice(0, T.houses || 0)) town.cottages.push({x, age: 99});
  buildLand(); orb.x = front(1); orb.look[0] = orb.x + 260;
  if (T.free !== undefined) folk = [];
  const far = edge(1) - 120, join = (job, n = 0, at) => { for (let i = 0; i < n; i++) { const f = newFolk(job, at(i), folk.length % 8); folk.push(f); } };
  join('free', T.free, i => -20 - i * 26); join('builder', T.builders, i => 90 + i * 60);
  join('farmer', T.farmers, i => farms[i % farms.length].x - 20 + i * 7); folk.filter(f => f.job === 'farmer').forEach((f, i) => { f.farm = farms[i % farms.length]; });
  devTroop('kip', T.archers || 0); devTroop('knight', T.knights || 0); devTroop('ballista', T.ballistas || 0);
  for (let i = 0; i < (T.gear || 0); i++) run.gear[SLOTS[i]] = T.gear > 3 ? 1 : 0;
  run.coins = T.coins; for (const t of trees) if (t.x < far) t.cut = 0;
}
function devJump(id) {
  const j = JUMPS.find(o => o.id === id); if (!j) return false;
  reset(); state = 'play'; 
  clock.day = j.day; mobs = []; p.x = j.x; p.y = GROUND_Y;
  rifts.forEach((r, i) => { if (i < (j.rifts || 0)) { r.open = false; r.hp = 0; } });
  devTown(DEV_TOWNS[j.town]); equipChanged(); p.hp = K.maxHp; p.arrows = K.quiver;
  clock.part = j.part || 'day'; clock.t = j.t ?? (j.day > 1 ? 4 : 0); clock.light = clock.part === 'day' ? 0 : 0.7; clock.raids = j.x > 1500 ? 2 : 0;
  posts(); town.out = false; stepArmy(); roamers(); mobs = mobs.filter(m => Math.abs(m.x - p.x) > 260);
  // Everyone stands at their place already. With `army` the troops that follow you are right behind you.
  posts(); units.forEach((u, i) => { u.x = u.follow && j.army ? p.x - 40 - i * 9 : u.follow ? Math.min(p.x - 40, edge(1)) - i * 6 : u.post; u.mode = 'stand'; });
  j.more?.(); if (j.id === 'night1') units.forEach(u => { u.x = u.post; });
  bits = []; window.hush = true; cam = p.x - VIEW.w / 2; shake = 0; freeze = 0; return true;
}
