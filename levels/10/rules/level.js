// Level 10, The Library of Silk (picked by Arnaud, 2026-12-24): its places, monsters, nights, loot and words. Read right after the shared rules/data.js. Lengths are pixels, x = 0 is the town hall.
// The road is 5920 long (Arnaud, 2026-12-25: "shorter, removing empty area while keeping diversity"). From the town to the right: the reading hall, a mulberry grove, the study with its desks, portal 1 under hanging shelves, the dyers' coloured silks, portal 2, the second grove, the griffin's hall (view/world.js).
// THE RULE OF THE FLOOR: silk pages hang across the road (rules/silk.js). An arrow cuts a hole and drops; through the hole both sides can shoot. Low holes serve the Quill Knights, high ones the owls, whole silk shelters your people.
const WORLD = {min: -600, max: 5920};
const LINES = [560, 1740, 2520, 3800, 4740], TOWERS = LINES.map(x => x - 104); // like level 1, the wall at 1080 went ("maybe less area"). A tower needs its wall line first
const LAST = LINES.length - 1, STONE_TO = LINES[LAST]; // STONE_TO: so far the long wall stands behind the town. It follows every new wall to the last one (Arnaud, 2026-12-28). LINES[1]: it stops at the second, and the land beyond stays to be seen
const TOWN = {fire: -48, banner: 108, lamps: [-590, -355, -122, 162, 378, 620, 900, 1130, 1400, 1640, 2140, 2300, 3345, 3556, 4580],
  homes: [[-410, 'home-a'], [300, 'home-b'], [935, 'home-a']]};
const COTTAGES = [[2255, 'home-a']];
const HUT = {x: -300}, PRIEST = {x: -112, look: 6},
  FARMS = [420, 690, 2060, 3400, 4375]; // one for the start and one for every new area
const CAMP = 1180, RIFTS = [2862, 4160], BOSS_HOME = 5250, ARENA = 4860;
const WOODS = [[1230, 1700], [2240, 2470], [2990, 3400], [4230, 4700]], PLAINS = []; // groves of mulberry trees; none in the study and among the dyers' silks
// Hanging shelves to stand on: [x, y, width, model]. The two climbs lead to the better chests.
const RUINS = [[2572, 236, 90, 1], [2750, 172, 70, 2], [3170, 236, 90, 1], [3262, 172, 70, 2], [3352, 110, 70, 2], [3852, 236, 90, 1], [4030, 172, 70, 2], [4236, 236, 70, 2], [4296, 172, 70, 2], [4386, 110, 70, 2]].map(([x, y, w, art]) => ({x, y, w, h: 12, art}));
// q = quality, as in RARITY. guard = who stands there, letters as in WILD. No guards at the chests between a wall and its portal: they scared the builders away from a broken wall.
const CHESTS = [{x: 1590, y: 312, q: 0, coins: 4}, {x: 2785, y: 172, q: 1, coins: 6}, {x: 3387, y: 110, q: 2, coins: 8, guard: 'lkm'}, {x: 4065, y: 172, q: 1, coins: 10}, {x: 4421, y: 110, q: 3, coins: 14, guard: 'pkmpk'}];
const SHOPS = [ // who sells what, from which base level on
  {x: -190, kind: 'kip', level: 0, art: 'bowmaker', name: 'Archer house'},
  {x: 200, kind: 'knight', level: 1, art: 'armourer', name: 'Armour house'},
  {x: 815, kind: 'catapult', level: 2, art: 'workshop', name: 'Siege workshop'},
];
// How high the floors of Astra's towers and walls of this level are.
[[82, 0], [94, 72], [106, 86], [119, 99]].forEach(([deck, top], i) => Object.assign(STAGES[i], {deck, top}));

const MOBS = {
  louse: {trick: {dodge: 0.12}, does: 'leap', hp: 1, speed: 108, hw: 13, h: 16, reach: 80, warn: 0.4, rest: 0.4, wall: 1, coins: 0.06, spiky: true, jumps: true}, // crawls under the silk
  knight: {trick: {dodge: 0.12, catch: 0.1}, does: 'swing', hp: 2, speed: 78, hw: 13, h: 36, reach: 44, warn: 0.44, rest: 0.5, wall: 2, coins: 0.25, jumps: true}, // waits behind a page and shoots back through the first low hole
  owl: {does: 'dive', act: 0.95, hp: 1, speed: 100, hw: 15, h: 26, reach: 165, warn: 0.5, rest: 0.9, wall: 1, coins: 0.2, flies: true, high: 146}, // over the silk, or a quill through a high hole
  moth: {trick: {dodge: 0.3}, does: 'sting', hp: 1, speed: 92, hw: 10, h: 16, reach: 120, warn: 0.5, rest: 1.3, wall: 1, coins: 0.18, flies: true, high: 84}, // sews holes shut
  press: {does: 'slam', hp: 5, speed: 40, hw: 21, h: 42, reach: 54, warn: 0.6, rest: 0.8, wall: 5, coins: 0.7, spiky: true, wants: 'wall'}, // its plates stop arrows while they are shut
};
const LETTER = {l: 'louse', k: 'knight', o: 'owl', m: 'moth', p: 'press'}, WILD = ['llk', 'lklmo', 'lkoklp', 'lkolmkl', 'koklpmlo']; // who comes, by the number of walls that have been built
const NIGHT = {first: 6, more: 2.2, grow: 0.18, most: 80, freed: 0.58, army: {from: 10, each: 0.5}, group: 5, heavy: 0.03, calm: 12};
// Loot (approved by Arnaud, 2026-12-26: levels 9 to 12 legendary).
const BEST = 3, LUCK = [[0.4, 0.1, 0.01], [0.45, 0.14, 0.02], [0.45, 0.2, 0.04]];
const DROP = {louse: 0.002, knight: 0.008, owl: 0.008, moth: 0.004, press: 0.025, tough: 0.02, night: 0.3};
Object.assign(TUNE, {riftHp: [2, 2], startCoins: 16});
TUNE.boss = {
  gap: [1.9, 1.1, 1.3], leaf: [14, 12.5, 11], perLeaf: 2, second: 0.4, turnTime: 1.15, sweepWarn: 0.75, quillWarn: 1, gustWarn: 1.2, pounceWarn: 1, pounce: 0.95, waveSpeed: 265, waveReach: 420, rockGravity: 500, fireLife: 2.6, flinch: 0.3, arrowHold: [10, 7, 5.5], // gap: pause between attacks, per part: then its head is down. aimEnds: the beak stops following her so long before the blow. leaf: seconds until it turns its pages, perLeaf: or so many hits
  turnHall: 4.4, lampsOut: 4.5, binding: 4.65, stabWarn: 1.2, aimEnds: 0.6, stabStays: 2.4,
  stack: 1.5, beatWarn: 0.8, bookFalls: 1.3, sit: 2.3, hopWarn: 1.2, hop: 0.5, dazed: 1.2, // the Tower of Books (rules/tower.js): it stacks them, raises its wings, books fall for so long, it sits until the next beat, hops, lies on its back
  calls: [15, 15, 16], guards: [1, 2, 0], every: [4, 3, 3], topTime: 3,
  losesYou: 6}; // seconds you can be far away before it gives up and heals

/* ---------- what the shared rules ask a level ---------- */
const LEVEL = {number: 10, hall: true, mateWaits: () => gate.x - 30, id: 'silk', dry: true, name: 'The Library of Silk', boss: 'The Binding Griffin',
  elite: {name: 'The Bookend Lion', model: true, like: 'press', hw: 33, h: 66}, // the red moon's strong one (core/rules/redmoon.js), as big as its model. By Astra, approved by Arnaud on 2026-12-26. like: the monster that stands in for it if its file doesn't come
  hits: [5, 4, 6], // one more in each part than before (Arnaud, 2026-12-28, every boss). The last part: two hits each time the beak comes through the silk, so it shows up at least three times
  way: 'Step into the open book', wake: 'Wake the griffin with the Eye', leaving: ['The book is open', 'The next floor is waiting'],
  how: () => boss.phase === 3 ? 'Get out of the red. When its beak breaks through the silk, shoot it' : boss.phase === 2 ? 'Shoot the books out from under it, one arrow each, until it falls' : 'Cut a hole in both pages. When it bows its head, shoot its open beak through them',
  ways: {1740: 1486, 2520: 2350, 3800: 3612, 4740: 4470}, // last wall -> where the travel portal stands behind it
  siege: {560: 320, 1740: 1552, 2520: 2285, 3800: 3530, 4740: 4545}, // last wall -> where the catapult stands behind it
  merchant: 1425,
  vistas: [[1810, 2190], [3425, 3775], [4800, 6200]], // no tree to cut in the study, among the coloured silks and in the hall of the boss
  quiet: [[CAMP - 230, CAMP + 230]],
  // Where the pages hang: one before every wall but the last, and more along the road. None beyond the last wall: the griffin brings its own.
  pages: [710, 1300, 1520, 1890, 2200, 2705, 3090, 3345, 3600, 3985, 4400, 4620],
  strays: [['louse', 'louse', 'knight'], ['louse', 'knight', 'moth', 'owl']], heavy: ['press', 'press', 'owl'], hunters: n => n < 3 ? [n % 2 ? 'owl' : 'louse'] : ['owl', n % 4 ? 'louse' : 'knight'],
  each: ['onTop'], // what the griffin counts for each of two players: seconds on its back
  nights: [
    {group: 'Nights', id: 'night1', name: 'Night 1', day: 1, part: 'dusk', t: 8, town: 0, x: 440, more: () => { devTroop('kip', 2); }},
    {group: 'Nights', id: 'night2', name: 'Night 2', day: 2, part: 'dusk', t: 8, town: 1, x: 440},
    {group: 'Nights', id: 'night4', name: 'Night 4', day: 4, part: 'dusk', t: 8, town: 2, x: 1610},
    {group: 'Nights', id: 'night6', name: 'Night 5', day: 5, part: 'dusk', t: 8, town: 3, x: 2400},
    {group: 'Nights', id: 'night8', name: 'Night 7', day: 7, part: 'dusk', t: 8, town: 4, rifts: 1, x: 3680},
  ],
  places: [
    {group: 'Places', id: 'page', name: 'A silk page', day: 2, town: 1, x: 2060, more: () => { mobs = []; spawnMob('knight', 2290, {home: true, awake: true}); }},
    {group: 'Places', id: 'study', name: 'Study', day: 3, town: 2, x: 1990},
    {group: 'Places', id: 'crowns', name: 'Up on the shelves', day: 5, town: 3, rifts: 1, x: 3130},
    {group: 'Places', id: 'silks', name: 'Coloured silks', day: 6, town: 3, rifts: 1, x: 3560},
    {group: 'Places', id: 'nest', name: "The griffin's hall from afar", day: 8, town: 5, rifts: 2, x: 4700},
  ],
  fights: [
    {group: 'Fights', id: 'five', name: 'All five monsters', day: 4, town: 2, x: 1980, more: () => { mobs = []; ['louse', 'knight', 'owl', 'moth', 'press'].forEach((k, i) => { spawnMob(k, 2230 + i * 80, {awake: true}); mobs.at(-1).sway = i; }); }},
    {group: 'Fights', id: 'boss1', name: 'Boss', day: 8, town: 5, rifts: 2, x: LINES[LAST] - 40},
    {group: 'Fights', id: 'boss2', name: 'Boss, second part', day: 8, town: 5, rifts: 2, x: BOSS_HOME - 420, army: true, more: () => devBoss(2)},
    {group: 'Fights', id: 'boss3', name: 'Boss, last part', day: 8, town: 5, rifts: 2, x: BOSS_HOME - 420, army: true, more: () => devBoss(3)},
    {group: 'Fights', id: 'ending', name: 'Way to the next floor', day: 8, town: 5, rifts: 2, x: BOSS_HOME - 420, more: () => { devBoss(3); bossFalls(); p.x = boss.x - 330; mobs = []; }},
  ],
};
