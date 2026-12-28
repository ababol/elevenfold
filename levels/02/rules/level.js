// Level 2, The Threshing Plain (picked by Arnaud, 2026-12-24): its places, monsters, nights, loot and words. Read right after the shared rules/data.js. Lengths are pixels, x = 0 is the town hall.
// The road is 5200 long (Arnaud, 2026-12-25: "shorter, removing empty area while keeping diversity"). Each stretch between two walls is a place of its own (view/world.js): the town, the red tents and the mill yard, the mown field with its sheaves, the grove, and Old Barley's floor between the silos.
const WORLD = {min: -600, max: 5200};
const LINES = [560, 1740, 2380, 3320, 4260], TOWERS = LINES.map(x => x - 104); // like level 1, the wall at 1080 went ("maybe less area"). A tower needs its wall line first
const LAST = LINES.length - 1, STONE_TO = LINES[LAST]; // STONE_TO: so far the long wall stands behind the town. It follows every new wall to the last one (Arnaud, 2026-12-28). LINES[1]: it stops at the second, and the land beyond stays to be seen
const TOWN = {fire: -48, banner: 108, lamps: [-590, -355, -122, 162, 378, 620, 900, 1130, 1400, 1640, 1990, 2170, 2905, 3090, 4100],
  homes: [[-410, 'home-a'], [300, 'home-b'], [935, 'home-a']]};
const COTTAGES = [[2120, 'home-a']];
const HUT = {x: -300}, PRIEST = {x: -112, look: 6},
  FARMS = [420, 690, 2020, 2960, 3895]; // one for the start and one for every new area
const CAMP = 1180, RIFTS = [2722, 3680], BOSS_HOME = 4810, ARENA = 4380;
const WOODS = [], PLAINS = [[560, 2560], [2820, 3620]];
// q = quality, as in RARITY. guard = who stands there, letters as in WILD.
const CHESTS = [{x: 1590, y: 312, q: 0, coins: 4}, {x: 2616, y: 172, q: 1, coins: 6, guard: 'yr'}, {x: 3554, y: 172, q: 1, coins: 10, guard: 'yryr'}, {x: 4480, y: 312, q: 1, coins: 14, guard: 'ryo'}];
const RUINS = [[2432, 236, 120, 0], [2556, 172, 120, 3], [3370, 236, 120, 2], [3494, 172, 120, 3]].map(([x, y, w, art]) => ({x, y, w, h: 12, art}));
const SHOPS = [ // who sells what, from which base level on
  {x: -190, kind: 'kip', level: 0, art: 'bowmaker', name: 'Archer house'},
  {x: 200, kind: 'knight', level: 1, art: 'armourer', name: 'Armour house'},
  {x: 815, kind: 'catapult', level: 2, art: 'workshop', name: 'Siege workshop'},
];
// Astra's walls and towers of this level are higher than level 1's: how high their floors are.
[[68, 0], [90, 82], [102, 99], [108, 106]].forEach(([deck, top], i) => Object.assign(STAGES[i], {deck, top}));

const MOBS = {
  // horns: arrows from the front bounce off while it warns and charges. rein: how far the red rein trails behind it. dash: speed of a charge, time: how long it lasts at most, runup: from how far it runs at a building.
  redmane: {does: 'charge', hp: 3, speed: 74, hw: 27, h: 50, reach: 280, warn: 0.62, rest: 0.8, wall: 2, coins: 1, spiky: true, horns: true, rein: 118, dash: 300, time: 1.7, runup: 330},
  yearling: {does: 'leap', trick: {dodge: 0.15}, hp: 1, speed: 128, hw: 13, h: 24, reach: 78, warn: 0.36, rest: 0.45, wall: 1, coins: 0.15, jumps: true},
  drumox: {does: 'charge', hp: 6, speed: 46, hw: 34, h: 58, reach: 300, warn: 0.95, rest: 1.3, wall: 5, coins: 3, spiky: true, horns: true, rein: 150, dash: 215, time: 2.4, runup: 300, roller: true},
};
const LETTER = {r: 'redmane', y: 'yearling', o: 'drumox'}, WILD = ['y', 'yyr', 'yyyr', 'yyryyo', 'yyorryy']; // who comes, by the number of walls that have been built
const NIGHT = {first: 4, more: 1.2, grow: 0.05, most: 36, freed: 0.58, army: {from: 10, each: 0.2}, group: 5, heavy: 0.01, calm: 12}; // as in level 1, but fewer: a bull is worth two or three of its monsters. With these numbers the computer player (tests/games.js) wins about as often as in level 1
// Loot (approved by Arnaud, 2026-12-26: levels 1 to 3 nothing better than blue, 4 to 8 purple, 9 to 12 legendary). A little more blue than in level 1.
const BEST = 1, LUCK = [[0.1, 0, 0], [0.15, 0, 0], [0.2, 0, 0]];
const DROP = {redmane: 0.012, yearling: 0.004, drumox: 0.03, tough: 0.02, night: 0.3};
Object.assign(TUNE, {riftHp: [2, 2], startCoins: 16, crowd: 18, crowdAll: 30, huntMost: 8,
  pin: {holds: 5.5, tough: 4, slack: 14, jolt: 1, double: 2, crash: 4, dazed: 1.7, reach: 9}}); // the red reins, rules/plain.js
TOUGH.from = 5; TROOPS.kip.hp = 4;
EYE.mast = 6.3; // the Eye on poles, this many metres up: the archers on the flat deck would stand in front of it
TUNE.boss = {
  dash: [300, 345, 390], lower: [1.1, 0.95, 0.85], slamWarn: 0.8 / 0.75, ploughWarn: 1.15, waveSpeed: 235, waveReach: 430, rockWarn: 0.95, rockGravity: 500, fireLife: 2.6, topTime: 3.5, gap: [1.5, 1.2, 0.95], // pause between attacks, per part
  pin: [9, 7.5, 6.5], kneels: 4.6, rein: 290, sight: 460, roam: 30, chase: [24, 32], flinch: 0.3, calls: [13, 10, 9], guards: [3, 5, 6], wallShare: 0.25, losesYou: 6};

/* ---------- what the shared rules ask a level ---------- */
const LEVEL = {number: 2, hall: true, id: 'plain', name: 'The Threshing Plain', boss: 'Old Barley',
  elite: {name: 'The Moon Reaper', model: true, like: 'drumox', hw: 20, h: 67}, // the red moon's strong one (core/rules/redmoon.js), as big as its model. By Astra, approved by Arnaud on 2026-12-26. like: the monster that stands in for it if its file doesn't come
  hits: [3, 3, 3], // one more in each part than before (Arnaud, 2026-12-28, every boss)
  mateAt: () => gate.foot - 132, // the musician sits clear of what the boss drops
  way: 'Climb the stairs to the next floor', wake: 'Wake Old Barley with the Eye', done: 'The stairs to the next floor are open.', leaving: ['The way up is open', 'The next floor is waiting'],
  how: () => boss.phase === 3 ? 'Nail both reins when he bows, then shoot the eye' : boss.phase === 2 ? 'Nail both reins when he is dizzy, then shoot the eye' : 'Nail both red reins to the planks, then shoot the blue eye',
  ways: {1740: 1486, 2380: 2215, 3320: 3132, 4260: 3990}, // last wall -> where the travel portal stands behind it
  siege: {560: 320, 1740: 1552, 2380: 2145, 3320: 3050, 4260: 4065}, // last wall -> where the catapult stands behind it
  merchant: 1425, camp: {deck: 51, back: 0}, // camp: the floor of the first, wooden wall
  vistas: [[4340, 5400]], // no tree to cut in the land of the boss (Arnaud, 2026-12-25, for level 1)
  quiet: [[CAMP - 230, CAMP + 230]],
  strays: [['yearling', 'yearling', 'redmane'], ['yearling', 'redmane']], heavy: ['drumox'], hunters: n => n < 3 ? ['yearling'] : ['yearling', n % 3 ? 'yearling' : 'redmane'],
  nights: [
    {group: 'Nights', id: 'night1', name: 'Night 1', day: 1, part: 'dusk', t: 8, town: 0, x: 440, more: () => { devTroop('kip', 2); }},
    {group: 'Nights', id: 'night2', name: 'Night 2', day: 2, part: 'dusk', t: 8, town: 1, x: 440},
    {group: 'Nights', id: 'night4', name: 'Night 4', day: 4, part: 'dusk', t: 8, town: 2, x: 1610},
    {group: 'Nights', id: 'night6', name: 'Night 5', day: 5, part: 'dusk', t: 8, town: 3, x: 2260},
    {group: 'Nights', id: 'night8', name: 'Night 7', day: 7, part: 'dusk', t: 8, town: 4, rifts: 1, x: 3200},
  ],
  places: [
    {group: 'Places', id: 'yard', name: 'Mill yard', day: 3, town: 2, x: 1960},
    {group: 'Places', id: 'mown', name: 'Mown field', day: 5, town: 3, rifts: 1, x: 3020},
    {group: 'Places', id: 'grove', name: 'Grove', day: 7, town: 4, rifts: 2, x: 3840},
  ],
  fights: [
    {group: 'Fights', id: 'herd', name: 'A herd of bulls', day: 2, town: 1, x: 760, more: () => { for (let i = 0; i < 4; i++) spawnMob('redmane', 1120 + i * 95, {raid: true, awake: true}); }},
    {group: 'Fights', id: 'boss1', name: 'Boss', day: 8, town: 5, rifts: 2, x: LINES[LAST] - 40},
    {group: 'Fights', id: 'boss2', name: 'Boss, second part', day: 8, town: 5, rifts: 2, x: BOSS_HOME - 420, army: true, more: () => devBoss(2)},
    {group: 'Fights', id: 'boss3', name: 'Boss, last part', day: 8, town: 5, rifts: 2, x: BOSS_HOME - 420, army: true, more: () => devBoss(3)},
    {group: 'Fights', id: 'ending', name: 'Way to the next floor', day: 8, town: 5, rifts: 2, x: BOSS_HOME - 420, more: () => { devBoss(3); bossFalls(); p.x = boss.x - 330; mobs = []; }},
  ],
};
