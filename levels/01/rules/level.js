// Level 1, Glasshouse gardens: its places, monsters, nights, loot and words. Read right after the shared rules/data.js. Lengths are pixels, x = 0 is the town hall.
const WORLD = {min: -600, max: 5680};
// TOWER DEFENCE TEST (Arnaud, 2026-12-25): "the goal is to extend the city". One wall for the start and one in every garden: forest, flooded garden, night garden, winter garden (the one in the meadow, 1080, went on 2026-12-25: "maybe less area"). `at` in view/areas.js moves the old land to these places.
const LINES = [560, 1740, 2520, 3800, 4740], TOWERS = LINES.map(x => x - 104); // distances from the hall. A tower needs its wall line first
const LAST = LINES.length - 1, STONE_TO = LINES[LAST]; // STONE_TO: so far the long wall stands behind the town. It follows every new wall to the last one (Arnaud, 2026-12-28). LINES[1]: it stops at the second, and the land beyond stays to be seen
const TOWN = {fire: -48, banner: 108, lamps: [-590, -355, -122, 162, 378, 620, 900, 1130, 1400, 1640, 2140, 2300, 3345, 3556, 4580],
  homes: [[-410, 'home-a'], [300, 'home-b'], [935, 'home-a']]};
// Homes in the gardens: builders live there, so the walk to the far walls is short, and there is room for more people. They come by themselves with the wall (Arnaud, 2026-12-25: farms everywhere, but no archer house each time).
const COTTAGES = [[2255, 'home-a']];
// You pay only for walls, towers and the level of the base (Arnaud, 2026-12-23). New walls and towers start at level 1 and are raised one by one, each on its own. Every new wall line also opens a plot where a builder makes a farm for 5 coins. Everything else appears by itself: homes with every new wall line, the houses that hire troops (SHOPS) with the level of the base, once the walls reach their place.
const HUT = {x: -300}, PRIEST = {x: -112, look: 6}, // the priest by the fire heals you (Arnaud, 2026-12-23)
  FARMS = [420, 690, 2060, 3400, 4375]; // one for the start and one for every new area (Arnaud, 2026-12-25: "1 per new area max")
// One camp on the whole map, where villagers join (Arnaud, 2026-12-23). The second wall line takes it into the town.
// The land, from the town to the right (2026-12-23: twice as wide). The first woods, a rift, the old gardens, a second rift, the land of the boss. An open rift blocks the way.
const CAMP = 1180, RIFTS = [2862, 4160], BOSS_HOME = 5290, ARENA = 4860;
// Forest and open plain along the road (Arnaud, 2026-12-23: "more tree/forest area, forest/plain"). The forest stands close to the town and makes room when the town grows. view/areas.js reads these too.
const WOODS = [[1360, 1790]], PLAINS = [];
// Few chests, in four qualities (Arnaud, 2026-12-23): q = quality, as in RARITY. A chest gives coins and one piece of gear of its own quality.
// The better ones lie further out, higher up and guarded (guard = who stands there, letters as in WILD; the second one has the monsters of the first rift around it).
const CHESTS = [{x: 1590, y: 312, q: 0, coins: 4}, {x: 2756, y: 172, q: 0, coins: 6, guard: 'td'}, {x: 4034, y: 172, q: 1, coins: 10, guard: 'tstb'}, {x: 4960, y: 312, q: 1, coins: 14, guard: 'bpk'}];
// Ruins to climb: two steps between the wall and each portal, so nothing stands in front of farms and houses. art = which model; its width and height must match (ledge-0 to 6: src/g_ledges.py, SPOTS).
const RUINS = [[2572, 236, 120, 0], [2696, 172, 120, 3], [3850, 236, 120, 2], [3974, 172, 120, 3]].map(([x, y, w, art]) => ({x, y, w, h: 12, art}));
const SHOPS = [ // who sells what, from which base level on
  {x: -190, kind: 'kip', level: 0, art: 'bowmaker', name: 'Archer house'},
  {x: 200, kind: 'knight', level: 1, art: 'armourer', name: 'Armour house'},
  {x: 815, kind: 'catapult', level: 2, art: 'workshop', name: 'Siege workshop'},
];

// hw = half width, h = height, warn = time between the warning and the blow
const MOBS = { // trick: how often it hops over your arrow, or catches it (never the same enemy twice). steals: it takes coins instead of a heart
  dewcap: {trick: {dodge: 0.2}, does: 'leap', hp: 1, speed: 88, hw: 12, h: 26, reach: 82, warn: 0.42, rest: 0.45, wall: 1, coins: 0.06, spiky: true, jumps: true},
  tuskling: {trick: {dodge: 0.12, catch: 0.16}, does: 'swing', hp: 1, speed: 84, hw: 13, h: 38, reach: 42, warn: 0.36, rest: 0.4, wall: 1, coins: 0.18, jumps: true, shoots: true, steals: true},
  stinger: {trick: {dodge: 0.2}, does: 'sting', hp: 1, speed: 105, hw: 13, h: 36, reach: 145, warn: 0.4, rest: 0.95, wall: 1, coins: 0.18, flies: true},
  thornboar: {does: 'charge', hp: 4, speed: 62, hw: 26, h: 44, reach: 210, warn: 0.56, rest: 0.55, wall: 4, coins: 0.6, spiky: true},
  pebbler: {does: 'slam', hp: 5, speed: 38, hw: 20, h: 52, reach: 56, warn: 0.54, rest: 0.8, wall: 5, coins: 0.6, shield: true},
  stiltwick: {does: 'lob', hp: 2, speed: 50, hw: 11, h: 70, reach: 230, warn: 0.52, rest: 1.25, wall: 3, coins: 0.36},
};
// Each garden brings its own monsters (tower defence test): who comes when that many walls have been built. d dewcap, t tuskling, s stinger, b thornboar, p pebbler, k stiltwick.
const WILD = ['dt', 'dttdb', 'dtbtds', 'tstbdsk', 'tsbpkts'];
const NIGHT = {first: 6, more: 2.2, grow: 0.18, most: 80, freed: 0.58, army: {from: 10, each: 0.6}, group: 5, heavy: 0.03, calm: 12}; // how many come in the first night, how many more each night, and how much faster that grows; which part of it is left once a portal is closed, though never fewer than the night before. army: a big army draws more of them, so many for each soldier beyond the first ones; so a rich town has to fight too. heavy: from night 4 on this part more of them each night is one of the big ones. calm: seconds a night lasts once no portal is left (Arnaud, 2026-12-25: "if there is no portal left there should be no wave")
const LETTER = {d: 'dewcap', t: 'tuskling', s: 'stinger', b: 'thornboar', p: 'pebbler', k: 'stiltwick'};

// Level 1 gives nothing better than blue (BEST), and blue only from the two far, guarded chests and always from the boss (Arnaud, 2026-12-25: "there is too much loots", "legendary at the end level not as soon as level 1", "we should still have blue rarity for level 1 when we kill boss"). Later levels raise BEST and LUCK.
// LUCK: chance of rare, epic and legendary by day; the rest is common.
const BEST = 1, LUCK = [[0, 0, 0]];
const DROP = {dewcap: 0, tuskling: 0.004, stinger: 0.004, thornboar: 0.015, pebbler: 0.02, stiltwick: 0.01, tough: 0.02, night: 0.3}; // night: the last monster of a night

/* ---------- what the shared rules ask a level ---------- */
const LEVEL = {number: 1, name: 'Glasshouse gardens', boss: 'The Wintering House',
  hall: true, // the band was taken from it in the opening, so it stands empty (core/rules/hall.js)
  elite: {name: 'The Orchid Mantis', model: true, like: 'thornboar', hw: 20, h: 73}, // the red moon's strong one (core/rules/redmoon.js), as big as its model. By Astra, picked by Arnaud on 2026-12-26 ("Pick the orchid !"). like: the monster that stands in for it if its file doesn't come
  hits: [3, 3, 3], // how many hits the boss takes in each part, the same as TUNE.boss.hitsPerPhase. One more in each part than before (Arnaud, 2026-12-28, every boss)
  cracked: true, // the musician waits in the castle's cage that Sella's arrow cracked in the opening (core/view/band.js)
  way: () => gate.open ? 'Board the zeppelin' : 'A zeppelin is coming for you', how: 'Climb on your arrows and hit its core from above', wake: 'Wake the house in the snow with the Eye',
  ways: {1740: 1486, 2520: 2350, 3800: 3612, 4740: 4470}, // last wall -> where the travel portal stands behind it
  siege: {560: 320, 1740: 1552, 2520: 2285, 3800: 3530, 4740: 4545}, // last wall -> where the catapult stands behind it
  merchant: 1425,
  // Which monsters walk alone on the road by day (day 1, later days), stand at an open portal, are the big ones of late nights, and hunt you outside at night (n: how many have come)
  strays: [['dewcap', 'tuskling'], ['dewcap', 'tuskling', 'tuskling', 'stinger']], guards: ['dewcap', 'tuskling', 'dewcap', 'tuskling', 'stinger', 'thornboar', 'pebbler'], heavy: ['thornboar', 'pebbler', 'stiltwick'],
  hunters: n => n < 3 ? [n % 2 ? 'stinger' : 'dewcap'] : ['stinger', n % 4 ? 'dewcap' : 'thornboar'],
  // No tree to cut stands in front of the palm house, the fan window, the weeping tree and the winter dome.
  vistas: [[1790, 2560], [2870, 3340], [3440, 3630], [4200, 5900]], // and none in the land of the boss (Arnaud, 2026-12-25)
  // No animals at the camp or in the passages. In the flooded glasshouses (wet) they keep to the edge of the road (view.js).
  quiet: [[CAMP - 230, CAMP + 230], [1800, 2120], [2880, 3340], [4200, 4560]], wet: [1900, 2700],
  // The developer menu (rules/dev.js)
  nights: [
    {group: 'Nights', id: 'night1', name: 'Night 1', day: 1, part: 'dusk', t: 8, town: 0, x: 440, more: () => { devTroop('kip', 2); }},
    {group: 'Nights', id: 'night2', name: 'Night 2', day: 2, part: 'dusk', t: 8, town: 1, x: 440},
    {group: 'Nights', id: 'night4', name: 'Night 4', day: 4, part: 'dusk', t: 8, town: 2, x: 1610},
    {group: 'Nights', id: 'night6', name: 'Night 5', day: 5, part: 'dusk', t: 8, town: 3, x: 2400},
    {group: 'Nights', id: 'night8', name: 'Night 7', day: 7, part: 'dusk', t: 8, town: 4, rifts: 1, x: 3680},
  ],
  places: [
    {group: 'Places', id: 'forest', name: 'Forest', day: 2, town: 1, x: 1560},
    {group: 'Places', id: 'flood', name: 'Flooded glasshouses', day: 4, town: 2, x: 2230},
    {group: 'Places', id: 'garden', name: 'Night garden', day: 6, town: 3, rifts: 1, x: 3440},
    {group: 'Places', id: 'winter', name: 'Winter garden', day: 8, town: 4, rifts: 2, x: 4620},
  ],
  fights: [
    {group: 'Fights', id: 'boss1', name: 'The sleeping house', day: 8, town: 5, rifts: 2, x: LINES[LAST] - 40},
    {group: 'Fights', id: 'boss2', name: 'Boss, second part', day: 8, town: 5, rifts: 2, x: BOSS_HOME - 420, army: true, more: () => devBoss(2)},
    {group: 'Fights', id: 'boss3', name: 'Boss, last part', day: 8, town: 5, rifts: 2, x: BOSS_HOME - 420, army: true, more: () => devBoss(3)},
    {group: 'Fights', id: 'ending', name: 'The zeppelin to the castle', day: 8, town: 5, rifts: 2, x: BOSS_HOME - 420, more: () => { devBoss(3); boss.hits = TUNE.boss.hitsPerPhase - 1; hitCore(); p.x = boss.x - 330; mobs = []; }},
  ],
};
Object.assign(TUNE, {riftHp: [2, 2]}); // how many beams each portal takes
TUNE.boss = {
  hitsPerPhase: 3, slamWarn: 1.1, wallWarn: 1.25, callWarn: 0.95, waveSpeed: 235, waveReach: 430, rockWarn: 1, fireWarn: 1.15, fires: 5, fireGap: 0.16, fireLife: 2.6, rockGravity: 500, shellShut: 3.5, twice: 0.6, twiceGap: 0.06, topTime: 3.5,
  gap: [2.4, 1.8, 2],        // pause between attacks, per phase
  arrowHold: [14, 6.5, 5.5], // seconds an arrow stays planted in the stone, per phase
  walk: 46, roam: 30, chase: [24, 32], sight: 430, flinch: 0.3, calls: [13, 10, 9], guards: [3, 5, 6], wallShare: 0.25, // each blow takes a quarter of a wall or of the hall
  losesYou: 6,               // seconds you can be far away before it gives up and heals (phases 1 and 2)
};
