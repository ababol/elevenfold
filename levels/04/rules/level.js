// Level 4, The Hanging Sawmill (picked by Arnaud, 2026-12-24): its places, monsters, nights, loot and words. Read right after the shared rules/data.js. Lengths are pixels, x = 0 is the town hall.
// THE RULE OF THE FLOOR: logs hang from a moving cable (rules/ropeway.js). An arrow shot into one is a step to ride. At night the cable runs home, and what you left in the wood carries Cinder Pups over the wall.
// The road is 5900 long. Between every two walls lies a place of its own (view/world.js): the raft town, the camp with its small wood, the first portal, the hoist tower and the deep wood, the second portal and the last mill, the pond of the boss.
const WORLD = {min: -600, max: 5900};
const LINES = [560, 1740, 2520, 3800, 4740], TOWERS = LINES.map(x => x - 104); // like level 1, the wall at 1080 went ("maybe less area"). A tower needs its wall line first
const LAST = LINES.length - 1, STONE_TO = 1740; // STONE_TO: so far the long wall stands behind the town
const TOWN = {fire: -48, banner: 108, lamps: [-590, -355, -122, 162, 378, 620, 900, 1130, 1400, 1640, 2140, 2300, 3345, 3556, 4580],
  homes: [[-410, 'home-a'], [300, 'home-b'], [935, 'home-a']]};
const COTTAGES = [[2255, 'home-a']];
const HUT = {x: -300}, PRIEST = {x: -112, look: 6},
  FARMS = [420, 690, 2060, 3400, 4375]; // one for the start and one for every new area
const CAMP = 1180, RIFTS = [2862, 4160], BOSS_HOME = 5250, ARENA = 4980;
const WOODS = [[1360, 1790], [2960, 3660]], PLAINS = [];
// q = quality, as in RARITY. guard = who stands there, letters as in WILD. The chests at 3115 and 4270 lie on hoist towers: only a log takes you up there.
const CHESTS = [{x: 1590, y: 312, q: 0, coins: 4}, {x: 1906, y: 236, q: 0, coins: 4}, {x: 2756, y: 172, q: 1, coins: 6, guard: 'td'}, {x: 3115, y: 110, q: 1, coins: 8}, {x: 4034, y: 172, q: 1, coins: 10, guard: 'tstb'}, {x: 4270, y: 110, q: 2, coins: 12}, {x: 4960, y: 312, q: 2, coins: 14, guard: 'bpt'}];
// Log stacks to stand on: art = which model, 2 is a hoist tower.
const RUINS = [[1846, 236, 120, 0], [2572, 236, 120, 0], [2696, 172, 120, 1], [3080, 110, 70, 2], [3850, 236, 120, 0], [3974, 172, 120, 1], [4235, 110, 70, 2]].map(([x, y, w, art]) => ({x, y, w, h: 12, art}));
const SHOPS = [ // who sells what, from which base level on
  {x: -190, kind: 'kip', level: 0, art: 'bowmaker', name: 'Archer house'},
  {x: 200, kind: 'knight', level: 1, art: 'armourer', name: 'Armour house'},
  {x: 815, kind: 'catapult', level: 2, art: 'workshop', name: 'Siege workshop'},
];
[4.45, 5.05, 5.65, 6.3].forEach((m, i) => Object.assign(STAGES[i], {deck: Math.round(m * 20) - 7, top: [0, 74, 76, 82][i]})); // how high the archers stand on this level's towers and walls

const MOBS = {
  pup: {trick: {dodge: 0.18}, does: 'leap', hp: 1, speed: 100, hw: 12, h: 19, reach: 82, warn: 0.42, rest: 0.42, wall: 1, coins: 0.06, jumps: true, rides: true}, // Cinder Pup: jumps onto low arrows
  jaw: {does: 'swing', hp: 2, speed: 78, hw: 24, h: 17, reach: 48, warn: 0.42, rest: 0.55, wall: 2, coins: 0.2, spiky: true, snaps: 104}, // Longjaw: rears up and snaps at whoever rides low above it
  moth: {trick: {dodge: 0.15}, does: 'drop', act: 0.5, hp: 1, speed: 92, hw: 15, h: 22, reach: 46, warn: 0.5, rest: 1.1, wall: 2, coins: 0.2, flies: true, high: 150}, // Kiln Moth: lets an ember fall on what is below
  hound: {does: 'charge', hp: 4, speed: 66, hw: 24, h: 36, reach: 210, warn: 0.56, rest: 0.55, wall: 4, coins: 0.6, spiky: true}, // Hearth Hound: runs its tusks into you or a wall, then hangs there a moment
  stump: {does: 'slam', hp: 4, speed: 38, hw: 17, h: 42, reach: 54, warn: 0.56, rest: 0.8, wall: 7, coins: 0.65, spiky: true, wants: 'wall'}, // Stumpback: bark stops arrows from the front. Its glowing top is open to shots from above
};
const LETTER = {d: 'pup', t: 'jaw', s: 'moth', b: 'hound', p: 'stump'}, WILD = ['dt', 'dttsd', 'dtbtds', 'tstbdsp', 'tsbptds']; // who comes, by the number of walls that have been built
const NIGHT = {first: 6, more: 2.2, grow: 0.18, most: 80, freed: 0.58, army: {from: 10, each: 0.6}, group: 5, heavy: 0.03, calm: 12}; // as in level 1
// Loot (approved by Arnaud, 2026-12-26: levels 1 to 3 nothing better than blue, 4 to 8 purple, 9 to 12 legendary). Purple comes from the two last chests and always from the boss, and very rarely from a monster.
const BEST = 2, LUCK = [[0.15, 0, 0], [0.2, 0.01, 0], [0.25, 0.03, 0]];
const DROP = {pup: 0.002, jaw: 0.006, moth: 0.006, hound: 0.015, stump: 0.02, tough: 0.02, night: 0.3};
Object.assign(TUNE, {riftHp: [2, 2], startCoins: 16}); EYE.mast = true; // the Eye stands on poles behind the wall, above the archers
TUNE.boss = {
  gap: [1.25, 1, 0.75], perLift: 2, lift: [3, 2.5, 2.1], up: 36, liftTime: 0.75, dropTime: 0.13, grabWarn: [1.05, 0.95, 0.85], coalWarn: 1, chase: [34, 44, 56], waveSpeed: 275, waveReach: 400, arrowHold: [18, 15, 13], calls: [14, 11, 9], guards: [1, 2, 3], sight: 430, flinch: 0.3, fireLife: 2.2, rockGravity: 500, losesYou: 6,
  // part two, the great saw
  rise: 3.4, cutWarn: 1.3, cutLock: 0.68, cut: 0.62, rollWarn: 1.15, stuck: 3.6, stuckCaught: 4.6, free: 0.85, sawGap: 0.8, sawChase: 60, sawGuards: 1,
  // part three, the hoist
  unbolt: 1.85, hoist: 3, punchWarn: 1.05, punchLock: 0.32, punch: 0.75, sweepWarn: 1.2, sweep: 0.85, swingWarn: 1.25, swing: 1.9, breath: 3.9, clawGap: 0.55, fall: 4.65};

/* ---------- what the shared rules ask a level ---------- */
const LEVEL = {number: 4, hall: true, id: 'mill', name: 'The Hanging Sawmill', boss: 'The Master of Tongs',
  red: {strong: 0}, // the red moon's wave: no strong ones, its elite and logs are enough (tests/games.js)
  elite: {name: 'The Sawhorn', model: true, like: 'hound', soldiers: 5, z: 1.7, hw: 32, h: 68}, // the red moon's strong one (core/rules/redmoon.js), as big as its model. z: in front of the logs on the ropeway, which would hide it. By Astra, approved by Arnaud on 2026-12-26. like: the monster that stands in for it if its file doesn't come
  hits: [2, 3, 3],
  way: 'Take the hoist to the next floor', wake: 'Wake the Master of Tongs with the Eye', done: 'The fourth floor of the castle comes next.', leaving: ['You climbed to the next floor', 'The fourth floor of the castle is waiting'],
  how: () => ['Climb its log on your arrows and shoot into the open furnace', 'Jump over the saw. When it sticks, shoot into the open furnace', 'Dodge the claws and the log. Then shoot into the open furnace'][boss.phase - 1],
  ways: {1740: 1486, 2520: 2350, 3800: 3612, 4740: 4470}, // last wall -> where the travel portal stands behind it
  siege: {560: 320, 1740: 1552, 2520: 2285, 3800: 3530, 4740: 4545}, // last wall -> where the catapult stands behind it
  merchant: 1425, dry: true, ember: 2, // ember: what a moth's ember does to a wall
  vistas: [[4700, 6100]], // no tree to cut in the land of the boss (Arnaud, 2026-12-25, for level 1)
  quiet: [[CAMP - 230, CAMP + 230]],
  strays: [['pup', 'jaw'], ['pup', 'jaw', 'jaw', 'moth']], guards: ['pup', 'jaw', 'pup', 'jaw', 'moth', 'hound', 'stump'], heavy: ['hound', 'stump'],
  hunters: n => n < 3 ? [n % 2 ? 'moth' : 'pup'] : ['moth', n % 4 ? 'pup' : 'hound'],
  nights: [
    {group: 'Nights', id: 'night1', name: 'Night 1', day: 1, part: 'dusk', t: 8, town: 0, x: 440, more: () => { devTroop('kip', 2); }},
    {group: 'Nights', id: 'night2', name: 'Night 2', day: 2, part: 'dusk', t: 8, town: 1, x: 440},
    {group: 'Nights', id: 'riders', name: 'Pups on your arrows', day: 3, part: 'dusk', t: 8, town: 1, x: 470, more: () => devRiders()},
    {group: 'Nights', id: 'night4', name: 'Night 4', day: 4, part: 'dusk', t: 8, town: 2, x: 1610},
    {group: 'Nights', id: 'night6', name: 'Night 5', day: 5, part: 'dusk', t: 8, town: 3, x: 2400},
    {group: 'Nights', id: 'night8', name: 'Night 7', day: 7, part: 'dusk', t: 8, town: 4, rifts: 1, x: 3680},
  ],
  places: [
    {group: 'Places', id: 'ropeway', name: 'Logs over the road', day: 2, town: 1, x: 2000},
    {group: 'Places', id: 'hoist', name: 'The high hoist tower', day: 5, town: 3, rifts: 1, x: 2990},
    {group: 'Places', id: 'rails', name: 'The boss from afar', day: 8, town: 5, rifts: 2, x: 4720},
  ],
  fights: [
    {group: 'Fights', id: 'five', name: 'All five monsters', day: 4, town: 2, x: 3000, rifts: 1, more: () => { mobs = []; Object.keys(MOBS).forEach((k, i) => { spawnMob(k, 3330 + i * 90, {awake: true}); mobs.at(-1).sway = i; }); }},
    {group: 'Fights', id: 'boss1', name: 'Boss', day: 8, town: 5, rifts: 2, x: LINES[LAST] - 40},
    {group: 'Fights', id: 'boss2', name: 'Boss, second part', day: 8, town: 5, rifts: 2, x: BOSS_HOME - 420, army: true, more: () => devBoss(2)},
    {group: 'Fights', id: 'boss3', name: 'Boss, last part', day: 8, town: 5, rifts: 2, x: BOSS_HOME - 420, army: true, more: () => devBoss(3)},
    {group: 'Fights', id: 'ending', name: 'Way to the next floor', day: 8, town: 5, rifts: 2, x: BOSS_HOME - 420, more: () => { devBoss(3); boss.aloft = 1; boss.hits = LEVEL.hits[2] - 1; hitCore(); mobs = []; shots = []; }},
  ],
};
