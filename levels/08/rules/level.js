// Level 8, Bubble Trench: its places, monsters, nights, loot and words. Read right after the shared rules/data.js. Lengths are pixels, x = 0 is the town hall.
// The road is a little longer than level 1's: this boss rolls and needs the room. Each stretch between two walls is a place of its own (view/world.js): the town, the kelp forest, the giant shells, the ship graveyard, the coral garden and the nautilus's lair.
const WORLD = {min: -600, max: 6000};
const LINES = [560, 1740, 2520, 3800, 4740], TOWERS = LINES.map(x => x - 104); // like level 1, the wall at 1080 went ("maybe less area"). A tower needs its wall line first
const LAST = LINES.length - 1, STONE_TO = LINES[LAST]; // STONE_TO: so far the long wall stands behind the town. It follows every new wall to the last one (Arnaud, 2026-12-28). LINES[1]: it stops at the second, and the land beyond stays to be seen
const TOWN = {fire: -48, banner: 108, lamps: [-590, -355, -122, 162, 378, 620, 900, 1130, 1400, 1640, 2140, 2300, 3345, 3556, 4580],
  homes: [[-410, 'home-a'], [300, 'home-b'], [935, 'home-a']]};
const COTTAGES = [[2255, 'home-a']];
const HUT = {x: -300}, PRIEST = {x: -112, look: 6},
  FARMS = [420, 690, 2060, 3400, 4375]; // one for the start and one for every new area
const CAMP = 1180, RIFTS = [2862, 4160], BOSS_HOME = 5290, ARENA = 4860;
const WOODS = [[1360, 1710], [1790, 2470], [3340, 3560]], PLAINS = []; // the kelp forest, and some between the ships
// q = quality, as in RARITY. guard = who stands there, letters as in WILD. None at the second one: it lies beside the first portal, whose own guards are enough.
const CHESTS = [{x: 1590, y: 312, q: 0, coins: 4}, {x: 2770, y: 172, q: 0, coins: 6}, {x: 4052, y: 172, q: 2, coins: 10, guard: 'ts'}, {x: 4960, y: 312, q: 2, coins: 14, guard: 'bpk'}];
// Broken decks to stand on. art: 0, 3 and 4 are Astra's three (view/level.js).
const RUINS = [[2622, 236, 120, 0], [2708, 172, 120, 3], [3010, 236, 120, 0], [3110, 172, 120, 3], [3210, 110, 70, 4], [3896, 236, 120, 0], [3990, 172, 120, 3]].map(([x, y, w, art]) => ({x, y, w, h: 12, art}));
const SHOPS = [ // who sells what, from which base level on
  {x: -190, kind: 'kip', level: 0, art: 'bowmaker', name: 'Archer house'},
  {x: 200, kind: 'knight', level: 1, art: 'armourer', name: 'Armour house'},
  {x: 815, kind: 'catapult', level: 2, art: 'workshop', name: 'Siege workshop'},
];
// Astra's walls and towers of this level are higher than level 1's: how high their floors are.
const TOWER_SIZE = 0.85; // the towers are drawn at this size (view/level.js)
[[5.24, 0], [5.94, 75], [6.64, 90], [7.44, 102]].forEach(([deck, top], i) => Object.assign(STAGES[i], {deck: Math.round(deck * TOWER_SIZE * 20) - 7, top}));

const MOBS = { // light: a bubble lifts it. high: how far over the road it flies. act: how long its blow takes
  flea: {trick: {dodge: 0.2}, does: 'leap', hp: 1, speed: 100, hw: 11, h: 19, reach: 88, warn: 0.38, rest: 0.4, wall: 1, coins: 0.06, jumps: true, light: true},
  shrimp: {trick: {dodge: 0.1, catch: 0.14}, does: 'swing', hp: 2, speed: 104, hw: 15, h: 25, reach: 50, warn: 0.38, rest: 0.45, wall: 2, coins: 0.2, jumps: true},
  skate: {does: 'dive', act: 0.95, hp: 1, speed: 108, hw: 17, h: 24, reach: 170, warn: 0.5, rest: 0.85, wall: 1, coins: 0.2, flies: true, high: 118}, // over every fin and every low shot
  slug: {does: 'slam', hp: 5, speed: 34, hw: 30, h: 28, reach: 56, warn: 0.62, rest: 0.9, wall: 4, coins: 0.7, spiky: true}, // its fin: rules/trench.js
  crab: {does: 'slam', hp: 6, speed: 46, hw: 20, h: 36, reach: 56, warn: 0.52, rest: 0.55, wall: 8, coins: 0.6, spiky: true, wants: 'wall'},
  angler: {does: 'sting', hp: 3, speed: 62, hw: 15, h: 26, reach: 190, warn: 0.6, rest: 1.5, wall: 2, coins: 0.36, flies: true, high: 78},
};
const LETTER = {d: 'flea', t: 'shrimp', s: 'skate', b: 'slug', p: 'crab', k: 'angler'}, WILD = ['dt', 'dttds', 'dtbtdp', 'tstbpdsk', 'tsbpktbs']; // who comes, by the number of walls that have been built
const NIGHT = {first: 7, more: 3.4, grow: 0.2, most: 60, freed: 0.58, army: {from: 10, each: 0.4}, group: 5, heavy: 0.02, calm: 12}; // fewer than level 1: these monsters have more life. As floor 7 (tests/games.js), after 5 days a floor, the computer player wins 4 of 8; with 8, 4.5 and 0.28 it won 1
// Loot (approved by Arnaud, 2026-12-26: levels 1 to 3 nothing better than blue, 4 to 8 purple, 9 to 12 legendary).
const BEST = 2, LUCK = [[0.2, 0, 0], [0.25, 0.03, 0], [0.3, 0.06, 0]];
const DROP = {flea: 0.002, shrimp: 0.006, skate: 0.006, slug: 0.02, crab: 0.025, angler: 0.012, tough: 0.03, night: 0.3};
Object.assign(TUNE, {riftHp: [2, 1], startCoins: 20});
TROOPS.kip.hp = 4;
TUNE.boss = {
  gap: [0.9, 0.9, 0.55], crawl: [44, 54, 54], come: [130, 0, 150], near: [205, 0, 270], // per part: the pause between attacks, how fast it moves, how fast it comes close before it strikes, how close
  slapWarn: 0.97, tuckWarn: 1.1, slamWarn: 1.4, // the moment of the blow in Astra's moves (view/boss-moves.js)
  down: 3.2, stuck: 3.7, free: 0.9, roll: 1.9, dizzy: 3.6, crack: 4.2, rise: 4.9, descent: 4.8, swap: 3.65,
  shellShut: 0, again: 0.4, // every arrow that reaches the open hole counts, however quick (Arnaud, 2026-12-24)
  bubble: 0.42, // seconds between two bubbles of the fight
  sight: 400, topTime: 4, flinch: 0.3, wallShare: 0.25, losesYou: 6, waveSpeed: 285, waveReach: 560, rockGravity: 500, fireLife: 2.6};

/* ---------- what the shared rules ask a level ---------- */
const LEVEL = {number: 8, hall: true, id: 'trench', name: 'Bubble Trench', boss: 'The Old Nautilus',
  red: {size: 1.2, strong: 0}, // the red moon's wave: this level's nights are the biggest already. With 1.4 the computer player (tests/games.js) lost 7 of 8 games in it
  elite: {name: 'The Crescent Hammerhead', model: true, like: 'crab', hw: 38, h: 67}, // the red moon's strong one (core/rules/redmoon.js), as big as its model. By Astra, approved by Arnaud on 2026-12-26. like: the monster that stands in for it if its file doesn't come
  hits: [7, 7, 7], // a plain arrow takes 1, one out of a bubble 2. One more in each part than before (Arnaud, 2026-12-28, every boss)
  dry: true, // nobody fishes
  mateAt: () => gate.foot - 136, // the musician sits beside the big shell, not behind it
  way: () => gate.open ? 'Step into the diving bell' : 'The Old Nautilus turns into a diving bell', how: 'Jump on a bubble. High up, shoot into the glowing hole', wake: 'Wake the Old Nautilus with the Eye',
  leaving: ['The way up is open', 'The next floor is waiting'],
  ways: {1740: 1486, 2520: 2350, 3800: 3612, 4740: 4470}, // last wall -> where the travel portal stands behind it
  siege: {560: 320, 1740: 1552, 2520: 2285, 3800: 3530, 4740: 4545}, // last wall -> where the catapult stands behind it
  merchant: 1425,
  // Springs in the road (rules/bubbles.js): one in front of every wall, some along the road, and those of the boss.
  springs: [...LINES.map((x, i) => ({x: x + [112, 112, 78, 72, 112][i], wait: 1 + i * 1.3})), ...[860, 1310, 1960, 2430, 2960, 3300, 3700, 4250, 4590].map((x, i) => ({x, wait: 0.6 + (i * 1.7) % 4})), ...[5170, 5320, 5470, 5620, 5770].map((x, i) => ({x, boss: true, every: 5, wait: 0.4 + (i * 1.9) % 5}))],
  strays: [['flea', 'shrimp'], ['flea', 'shrimp', 'shrimp', 'skate']], guards: ['flea', 'shrimp', 'flea', 'shrimp', 'skate', 'slug', 'crab'], heavy: ['slug', 'crab', 'angler'],
  hunters: n => n < 3 ? [n % 2 ? 'skate' : 'flea'] : ['skate', n % 4 ? 'flea' : 'slug'],
  vistas: [[4860, 6000]], // no kelp to cut in the land of the boss
  quiet: [[CAMP - 230, CAMP + 230], [5000, 6000]],
  nights: [
    {group: 'Nights', id: 'night1', name: 'Night 1', day: 1, part: 'dusk', t: 8, town: 0, x: 440, more: () => { devTroop('kip', 2); }},
    {group: 'Nights', id: 'night2', name: 'Night 2', day: 2, part: 'dusk', t: 8, town: 1, x: 440},
    {group: 'Nights', id: 'night4', name: 'Night 4', day: 4, part: 'dusk', t: 8, town: 2, x: 1610},
    {group: 'Nights', id: 'night6', name: 'Night 5', day: 5, part: 'dusk', t: 8, town: 3, x: 2400},
    {group: 'Nights', id: 'night8', name: 'Night 7', day: 7, part: 'dusk', t: 8, town: 4, rifts: 1, x: 3680},
  ],
  places: [
    {group: 'Places', id: 'spring', name: 'A bubble spring', day: 1, town: 0, x: 780},
    {group: 'Places', id: 'kelp', name: 'Kelp forest', day: 4, town: 2, x: 2150},
    {group: 'Places', id: 'shells', name: 'Giant shells', day: 5, town: 3, x: 2700},
    {group: 'Places', id: 'ships', name: 'Ship graveyard', day: 6, town: 3, rifts: 1, x: 3440},
    {group: 'Places', id: 'coral', name: 'Coral garden', day: 8, town: 4, rifts: 2, x: 4420},
    {group: 'Places', id: 'lair', name: 'The lair', day: 8, town: 5, rifts: 2, x: 4960},
  ],
  fights: [
    {group: 'Fights', id: 'six', name: 'All six monsters', day: 3, town: 1, x: 760, more: () => { mobs = []; ['flea', 'shrimp', 'slug', 'crab', 'skate', 'angler'].forEach((k, i) => spawnMob(k, 960 + i * 80, {raid: true, awake: true})); }},
    {group: 'Fights', id: 'fin', name: 'The rule: a slug and a skate', day: 2, town: 1, x: 780, more: () => { mobs = []; spawnMob('slug', 1010, {raid: true, awake: true}); spawnMob('skate', 1120, {raid: true, awake: true}); }},
    {group: 'Fights', id: 'boss1', name: 'Boss', day: 8, town: 5, rifts: 2, x: LINES[LAST] - 40},
    {group: 'Fights', id: 'boss2', name: 'Boss, second part', day: 8, town: 5, rifts: 2, x: BOSS_HOME - 330, army: true, more: () => devBoss(2)},
    {group: 'Fights', id: 'boss3', name: 'Boss, last part', day: 8, town: 5, rifts: 2, x: BOSS_HOME - 330, army: true, more: () => devBoss(3)},
    {group: 'Fights', id: 'ending', name: 'Way to the next floor', day: 8, town: 5, rifts: 2, x: BOSS_HOME - 330, more: () => { devBoss(2); boss.phase = 3; bossFalls(); mobs = []; }},
  ],
};
