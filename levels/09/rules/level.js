// Level 9, Aurora Works (picked by Arnaud, 2026-12-24): its places, monsters, nights, loot and words. Read right after the shared rules/data.js. Lengths are pixels, x = 0 is the town hall.
// The road is the rim of a giant brass wheel, 5860 long (Arnaud, 2026-12-25: "shorter, removing empty area while keeping diversity"): town and camp, dead wood with bats, train of big gears, first portal and brass steps, second wood, second portal, chimneys and brass steps, the land of the hand.
const WORLD = {min: -600, max: 5860}; // the fight needs more room than level 1's
const LINES = [560, 1740, 2520, 3800, 4740], TOWERS = LINES.map(x => x - 104); // like level 1, the wall at 1080 went ("maybe less area"). A tower needs its wall line first
const LAST = LINES.length - 1, STONE_TO = LINES[LAST]; // STONE_TO: so far the long wall stands behind the town. It follows every new wall to the last one (Arnaud, 2026-12-28)
const TOWN = {fire: -48, banner: 108, lamps: [-590, -355, -122, 162, 378, 620, 900, 1130, 1400, 1640, 2140, 2300, 3345, 3556, 4580],
  homes: [[-410, 'home-a'], [300, 'home-b'], [935, 'home-a']]};
const COTTAGES = [[2255, 'home-a']];
const HUT = {x: -300}, PRIEST = {x: -112, look: 6},
  FARMS = [420, 690, 2060, 3400, 4375]; // one for the start and one for every new area
const CAMP = 1180, RIFTS = [2862, 4160], BOSS_HOME = 5240, ARENA = 4860;
const WOODS = [[1400, 1840], [2900, 3780], [4560, 4700]], PLAINS = [[1940, 2500], [4210, 4550]];
// q = quality, as in RARITY. guard = who stands there, letters as in WILD.
const CHESTS = [{x: 1590, y: 312, q: 0, coins: 4}, {x: 3245, y: 110, q: 1, coins: 6, guard: 'dt'}, {x: 4495, y: 110, q: 2, coins: 10, guard: 'tst'}, {x: 4985, y: 312, q: 3, coins: 14, guard: 'bpt'}];
const RUINS = [[2960, 236, 110, 'c'], [3085, 172, 100, 'b'], [3210, 110, 70, 'a'], [4210, 236, 110, 'c'], [4335, 172, 100, 'b'], [4460, 110, 70, 'a']].map(([x, y, w, art]) => ({x, y, w, h: 12, art})); // brass steps, Astra's ledge-a to c
const SHOPS = [ // who sells what, from which base level on
  {x: -190, kind: 'kip', level: 0, art: 'bowmaker', name: 'Archer house'},
  {x: 200, kind: 'knight', level: 1, art: 'armourer', name: 'Armour house'},
  {x: 815, kind: 'catapult', level: 2, art: 'workshop', name: 'Siege workshop'},
];
// Astra's walls and towers of this level: how high their floors are, measured on the models (view/level.js: loadTown).
[[97, 0], [111, 72], [125, 87], [141, 99]].forEach(([deck, top], i) => Object.assign(STAGES[i], {deck, top}));

const MOBS = {
  cog: {trick: {dodge: 0.18}, does: 'leap', hp: 1, speed: 96, hw: 12, h: 22, reach: 78, warn: 0.4, rest: 0.42, wall: 1, coins: 0.06, jumps: true},
  rat: {trick: {dodge: 0.12}, does: 'swing', hp: 2, speed: 96, hw: 17, h: 28, reach: 54, warn: 0.42, rest: 0.5, wall: 2, coins: 0.2, jumps: true, steals: true}, // runs along the teeth in front of the road and jumps up behind you
  bat: {does: 'dive', act: 0.95, hp: 1, speed: 100, hw: 15, h: 24, reach: 165, warn: 0.5, rest: 0.9, wall: 1, coins: 0.2, flies: true, high: 104}, // by day it hangs from a bare branch and drops when you reach for an arrow
  saw: {does: 'charge', hp: 5, speed: 64, hw: 27, h: 44, reach: 230, warn: 0.62, rest: 0.8, wall: 4, coins: 0.7, spiky: true}, // the lowered head throws straight shots back. A low blade stops it dead; then, or from above, it can be hurt
  anvil: {does: 'slam', hp: 5, speed: 44, hw: 22, h: 40, reach: 52, warn: 0.52, rest: 0.6, wall: 5, coins: 0.6, spiky: true, wants: 'wall'}, // iron plate in front: bend the arrow over it
};
const LETTER = {d: 'cog', t: 'rat', s: 'bat', b: 'saw', p: 'anvil'}, WILD = ['dt', 'dtb', 'dtsbd', 'tsbpdts', 'tsbpdbpt']; // who comes, by the number of walls that have been built
const NIGHT = {first: 6, more: 4, grow: 0.2, most: 70, freed: 0.58, army: {from: 10, each: 0.4}, group: 5, heavy: 0.02, calm: 12}; // chosen with whole games by the computer player (tests/games.js): on floor 10, after 5 days a floor, it wins 5 of 8
// Loot (approved by Arnaud, 2026-12-26: levels 9 to 12 up to legendary, and the hand always gives one).
const BEST = 3, LUCK = [[0.25, 0.05, 0], [0.3, 0.1, 0.01], [0.35, 0.15, 0.03]];
const DROP = {cog: 0.004, rat: 0.008, bat: 0.008, saw: 0.03, anvil: 0.03, tough: 0.03, night: 0.3};
Object.assign(TUNE, {riftHp: [2, 2]});
EYE.mast = 6.05; // the Eye on poles, this many metres up, so the archers on the highest wall (99, so 4.95 m) don't hide it
TUNE.boss = { // wind-ups long enough to read the body (Arnaud, 2026-12-24)
  waveSpeed: 235, waveReach: 430, rockGravity: 500, fireLife: 2.6, flinch: 0.3, losesYou: 6,
  // per part: gap = the pause between two attacks, stuck = how long its fingers are within a crane's reach, reach = how far to each side of a crane, jam = how long the crane holds them: without the first 0.62 s (HAND.bare) the heart is open for 2.5, 2.2 and 2 s (Arnaud, 2026-12-28)
  perJam: 2, gap: [0.5, 0.45, 0.4], stuck: [2.9, 2.5, 2.9], reach: [120, 150, 135], jam: [3.12, 2.82, 2.62], home: 0.75,
  walk: 125, close: 150, raise: 1.15, raise2: 0.8, chase: 330, lock: 0.34, slam: 0.17, // 1: fist
  float: 260, apart: 214, aim: 0.95, every: 0.48, flight: 0.62, // 2: flying fingers
  beat: 0.42, keyWarn: 0.75, keyUp: 0.4, chord: 1.25, lift: 0.2, leap: 520, // 3: piano. leap: how fast it slides over her between two tunes
  calls: [14, 13, 12], guards: [1, 1, 2]};

/* ---------- what is only here: cranes, brass branches ---------- */
// Each wall has a crane 140 px ahead of it. Cranes inside the city retract. PALMS mark the three taller cranes.
const MACHINES = [700, 970, 1880, 2190, 2660, 3290, 3940, 4880], PALMS = [5040, 5310, 5580];
const FIGHT = {from: LINES[LAST] + 110, to: WORLD.max - 90}; // the hand never comes closer to the city than this
const BRANCHES = [1420, 1540, 2790, 3060, 3440, 3640, 4070, 4600]; // trees whose branch hangs over the road: the bats' places. None within 140 px of a wall, or it can't be rebuilt

/* ---------- what the shared rules ask a level ---------- */
const LEVEL = {number: 9, hall: true, id: 'aurora', name: 'Aurora Works', boss: 'The Ivory Hand',
  elite: {name: 'The Magnet Ape', model: true, like: 'anvil', hw: 28, h: 68}, // the red moon's strong one (core/rules/redmoon.js), as big as its model. By Astra, approved by Arnaud on 2026-12-26. like: the monster that stands in for it if its file doesn't come
  hits: [3, 4, 4], // one more in each part than before (Arnaud, 2026-12-28, every boss)
  way: 'Step through the clockwork gate', wake: 'Wake the Ivory Hand with the Eye', done: () => `The great wheel turns freely again. ${comesNext()}`, leaving: ['You climbed to the next floor', 'The next floor is waiting'],
  how: () => boss.jam ? 'Shoot the amber heart' : ['Lure the fist under a crane, dodge, and shoot the crane\'s round eye', 'Let the fingers fly at you beside a crane, then shoot its round eye', 'Stand on the free key and shoot up, at the finger that doesn\'t play'][boss.phase - 1],
  ways: {1740: 1486, 2520: 2350, 3800: 3612, 4740: 4470}, // last wall -> where the travel portal stands behind it
  siege: {560: 320, 1740: 1552, 2520: 2285, 3800: 3530, 4740: 4545}, // last wall -> where the catapult stands behind it
  merchant: 1425, camp: {deck: 41, back: 24},
  tops: {gap: 8, back: 0}, // the walls are only 32 wide up there: the archers stand close together, each a little further back (PERCH in view/level.js)
  magnets: [...MACHINES.map(x => ({x})), ...PALMS.map(x => ({x, bare: true, boss: true}))], charger: 'saw',
  dry: true, // nobody fishes here
  // No tree to cut stands in front of a machine, and none in the land of the boss (Arnaud, 2026-12-25, for level 1).
  vistas: [...MACHINES.map(x => [x - 100, x + 186]), [4860, 6100]],
  quiet: [[CAMP - 230, CAMP + 230]],
  strays: [['cog', 'rat'], ['cog', 'rat', 'rat', 'bat']], heavy: ['saw', 'anvil'], hunters: n => n < 3 ? [n % 2 ? 'bat' : 'cog'] : ['bat', n % 4 ? 'cog' : 'saw'],
  // The developer menu (rules/dev.js)
  nights: [
    {group: 'Nights', id: 'night1', name: 'Night 1', day: 1, part: 'dusk', t: 8, town: 0, x: 440, more: () => { devTroop('kip', 2); }},
    {group: 'Nights', id: 'night2', name: 'Night 2', day: 2, part: 'dusk', t: 8, town: 1, x: 440},
    {group: 'Nights', id: 'night4', name: 'Night 4', day: 4, part: 'dusk', t: 8, town: 2, x: 1610},
    {group: 'Nights', id: 'night6', name: 'Night 5', day: 5, part: 'dusk', t: 8, town: 3, x: 2400},
    {group: 'Nights', id: 'night8', name: 'Night 7', day: 7, part: 'dusk', t: 8, town: 4, rifts: 1, x: 3680},
  ],
  places: [
    {group: 'Places', id: 'ring', name: 'A magnet and a blade', day: 2, town: 1, x: 1700, more: () => { mobs = []; spawnMob('saw', 2170, {awake: true}); }},
    {group: 'Places', id: 'crowns', name: 'Brass steps', day: 5, town: 3, x: 2880, rifts: 1},
    {group: 'Places', id: 'nest', name: 'The hand from afar', day: 8, town: 5, rifts: 2, x: 4860},
  ],
  fights: [
    {group: 'Fights', id: 'birds', name: 'All monsters', day: 4, town: 2, x: 2100, more: () => { mobs = []; ['cog', 'rat', 'bat', 'saw', 'anvil'].forEach((k, i) => { spawnMob(k, 2320 + i * 80, {awake: true}); mobs.at(-1).sway = i; }); }},
    {group: 'Fights', id: 'boss1', name: 'Boss', day: 8, town: 5, rifts: 2, x: LINES[LAST] - 40},
    {group: 'Fights', id: 'boss2', name: 'Boss, second part', day: 8, town: 5, rifts: 2, x: 5150, army: true, more: () => devBoss(2)},
    {group: 'Fights', id: 'boss3', name: 'Boss, last part', day: 8, town: 5, rifts: 2, x: 5150, army: true, more: () => devBoss(3)},
    {group: 'Fights', id: 'ending', name: 'Way to the next floor', day: 8, town: 5, rifts: 2, x: 5150, more: () => { devBoss(3); boss.hits = LEVEL.hits[2] - 1; hitCore(); mobs = []; }},
  ],
};
