// Level 6, Cormorant Night (picked by Arnaud, 2026-12-24): its places, monsters, nights, loot and words. Read right after the shared rules/data.js. Lengths are pixels, x = 0 is the town hall.
// The road is 5770 long and lies on moored boats (Arnaud, 2026-12-25: "shorter, removing empty area while keeping diversity"): the town, the camp under the willows with the small red bridge, the fields and the first portal below two balconies, the great bridge with a balcony of three floors, the bamboo grove round the second portal, and the deep basin of the Long Whisker.
const WORLD = {min: -600, max: 5770};
const LINES = [560, 1740, 2520, 3800, 4740], TOWERS = LINES.map(x => x - 104); // like level 1, the wall at 1080 went ("maybe less area"). A tower needs its wall line first
const LAST = LINES.length - 1, STONE_TO = LINES[LAST]; // STONE_TO: so far the long wall stands behind the town. It follows every new wall to the last one (Arnaud, 2026-12-28). LINES[1]: it stops at the second, and the land beyond stays to be seen
const TOWN = {fire: -48, banner: 108, lamps: [-590, -355, -122, 162, 378, 620, 900, 1130, 1400, 1640, 2140, 2300, 3345, 3556, 4580],
  homes: [[-410, 'home-a'], [300, 'home-b'], [935, 'home-a']]};
const COTTAGES = [[2255, 'home-a']];
const HUT = {x: -300}, PRIEST = {x: -112, look: 6},
  FARMS = [420, 690, 2060, 3400, 4375]; // one for the start and one for every new area
const CAMP = 1180, RIFTS = [2862, 4160], BOSS_HOME = 5250, ARENA = 4860; // the Eye on the last wall can't see further than about 5260
const WOODS = [[1330, 1790], [3370, 3790]], PLAINS = []; // bamboo, cut for wood
const GROVES = [[3850, 4195], [4340, 4720]]; // the bamboo grove around the second portal: only to look at, not to cut
const HOLES = [5000, 5250, 5500]; // where the road is a raft and the boss comes up
const BASINS = [[1772, 2018], [2930, 3330], [4200, 4335], [4830, 5730]]; // open water behind the road, with the red bridges: nothing of the town stands there
// q = quality, as in RARITY. guard = who stands there, letters as in WILD.
const CHESTS = [{x: 1590, y: 312, q: 0, coins: 4}, {x: 2756, y: 172, q: 0, coins: 5, guard: 'td'}, {x: 3305, y: 110, q: 1, coins: 9, guard: 'tstb'}, {x: 4034, y: 172, q: 1, coins: 6, guard: 'td'}, {x: 4845, y: 312, q: 2, coins: 12, guard: 'bpt'}];
// Balconies, a moored roof and a mast top to stand on: two steps before each portal, three along the great bridge. art = which model (fishing/ledge-a, -b, -c)
const RUINS = [[2572, 236, 120, 'a'], [2696, 172, 120, 'b'], [2960, 236, 120, 'a'], [3115, 172, 120, 'b'], [3270, 110, 70, 'c'], [3850, 236, 120, 'a'], [3974, 172, 120, 'b']].map(([x, y, w, art]) => ({x, y, w, h: 12, art}));
const SHOPS = [ // who sells what, from which base level on
  {x: -190, kind: 'kip', level: 0, art: 'bowmaker', name: 'Archer house'},
  {x: 200, kind: 'knight', level: 1, art: 'armourer', name: 'Armour house'},
  {x: 815, kind: 'catapult', level: 2, art: 'workshop', name: 'Siege workshop'},
];
[[82, 0], [94, 72], [106, 86], [119, 99]].forEach(([deck, top], i) => Object.assign(STAGES[i], {deck, top})); // where the archers of Astra's towers and walls stand

const MOBS = {
  fantail: {trick: {dodge: 0.18}, does: 'leap', hp: 1, speed: 94, hw: 12, h: 24, reach: 80, warn: 0.4, rest: 0.44, wall: 1, coins: 0.06, jumps: true}, // a fish that swims through the air just above the boards
  imp: {trick: {dodge: 0.1}, does: 'swing', hp: 1, speed: 92, hw: 13, h: 32, reach: 46, warn: 0.4, rest: 0.45, wall: 2, coins: 0.2, jumps: true, spiky: true}, // holds its oar over its head: nothing hurts it from above
  mink: {does: 'charge', hp: 3, speed: 66, hw: 24, h: 34, reach: 200, warn: 0.56, rest: 0.6, wall: 4, coins: 0.6, spiky: true}, // pushes an eel trap in front of it. The bird comes from behind
  lantern: {does: 'sting', hp: 1, speed: 100, hw: 13, h: 34, reach: 165, warn: 0.5, rest: 1.05, wall: 1, coins: 0.2, flies: true, high: 124}, // above every straight shot
  toad: {does: 'slam', hp: 5, speed: 40, hw: 24, h: 44, reach: 56, warn: 0.56, rest: 0.75, wall: 7, coins: 0.65, spiky: true, wants: 'wall'},
};
const LETTER = {d: 'fantail', t: 'imp', s: 'lantern', b: 'mink', p: 'toad'}, WILD = ['dt', 'dttdb', 'dtbtds', 'tsdbtd', 'tsbdpts']; // who comes, by the number of walls that have been built
const NIGHT = {first: 7, more: 2.2, grow: 0.16, most: 70, freed: 0.58, army: {from: 10, each: 0.5}, group: 5, heavy: 0.025, calm: 12}; // what each number means: level 1. Tried with the computer player (tests/games.js)
// Loot (approved by Arnaud, 2026-12-26: levels 1 to 3 nothing better than blue, 4 to 8 purple, 9 to 12 legendary).
const BEST = 2, LUCK = [[0.14, 0.02, 0], [0.2, 0.05, 0], [0.26, 0.08, 0]];
const DROP = {fantail: 0.004, imp: 0.008, lantern: 0.008, mink: 0.02, toad: 0.03, tough: 0.02, night: 0.3};
Object.assign(TUNE, {riftHp: [2, 2]});
TUNE.boss = {
  waveSpeed: 270, waveReach: 520, rockGravity: 500, fireLife: 2.6, topTime: 3.5, arrowHold: [12, 7, 5.5], calls: [14, 11, 9], guards: [1, 2, 2], sight: 420, losesYou: 6, flinch: 0.3, wallShare: 0.25,
  // 1, the catfish (rules/whisker.js)
  perOpen: 2, perGulp: 2, second: [0.8, 0.65, 0.6], gap: [0.85, 0.65, 0.7], lashWarn: 1, lash: 0.42, spitWarn: 1, washWarn: 0.6, diveTime: 0.7, under: [1.25, 1.05, 0.9], rise: 0.45, suckWarn: 1, suck: [2.3, 2, 2.2], gulp: 1.55, gulpWait: [4.5, 5, 6], pull: [80, 100, 96],
  // 2, the Lantern Moon (rules/shapes.js)
  swallow: 4.7, pour: 4.5, float: 128, floatGap: 0.6, near: 135, follow: 150, // how high and how far from you it swims, and how fast it comes after you
  rakeWarn: 1.1, rake: 0.72, rakes: 2, rakeReach: 172, lampWarn: 1, lamps: 4, dropWarn: 1.15, dropAim: 0.75, drop: 0.24, lying: 2.2, inhaleWarn: 1, inhale: 2.2, lift: 620, inhaleHigh: 34,
  // 3, the Living Ink (rules/shapes.js)
  paintWarn: 1, paint: 1.55, paintEach: 0.85, paints: 2, inkSpeed: 225, boltWarn: 1, bolt: 1.25, boltEach: 0.52, boltSpeed: 255,
};

/* ---------- what the shared rules ask a level ---------- */
const LEVEL = {number: 6, hall: true, id: 'canal', name: 'Cormorant Night', boss: 'The Long Whisker',
  elite: {name: 'The Crescent Tengu', model: true, like: 'toad', hp: 14, soldiers: 6, hw: 20, h: 68}, // the red moon's strong one (core/rules/redmoon.js), as big as its model. By Astra, approved by Arnaud on 2026-12-26. like: the monster that stands in for it if its file doesn't come
  hits: [4, 4, 3], // one more in each part than before (Arnaud, 2026-12-28, every boss)
  way: 'Step into the red shrine', wake: 'Wake the Long Whisker with the Eye', leaving: ['The shrine stands open', 'The next floor is waiting'],
  how: () => boss.phase === 3 ? 'Shoot the pearl when it drinks, or let a wet bird pass its nose' : boss.phase === 2 ? 'Shoot the pearl when it lies on the boats or breathes in' : 'Shoot the pearl when its mouth is open. A bird before its nose opens it',
  ways: {1740: 1486, 2520: 2350, 3800: 3625, 4740: 4490}, // last wall -> where the travel portal stands behind it
  siege: {560: 320, 1740: 1552, 2520: 2285, 3800: 3530, 4740: 4585}, // last wall -> where the catapult stands behind it
  merchant: 1425,
  tops: {gap: 3, back: 4}, // on real walls the archers stand one behind the other, over the gate
  noWall: BASINS, // no long wall over open water
  vistas: BASINS, // nothing to cut over open water, and nothing behind the boss
  quiet: [[CAMP - 230, CAMP + 230]],
  strays: [['fantail', 'imp'], ['fantail', 'imp', 'imp', 'lantern']], heavy: ['mink', 'toad'], hunters: n => n < 3 ? [n % 2 ? 'lantern' : 'fantail'] : ['lantern', n % 4 ? 'fantail' : 'mink'],
  nights: [
    {group: 'Nights', id: 'night1', name: 'Night 1', day: 1, part: 'dusk', t: 8, town: 0, x: 440, more: () => { devTroop('kip', 2); }},
    {group: 'Nights', id: 'night2', name: 'Night 2', day: 2, part: 'dusk', t: 8, town: 1, x: 440},
    {group: 'Nights', id: 'night4', name: 'Night 4', day: 4, part: 'dusk', t: 8, town: 2, x: 1610},
    {group: 'Nights', id: 'night6', name: 'Night 5', day: 5, part: 'dusk', t: 8, town: 3, x: 2400},
    {group: 'Nights', id: 'night8', name: 'Night 7', day: 7, part: 'dusk', t: 8, town: 4, rifts: 1, x: 3680},
  ],
  places: [
    {group: 'Places', id: 'catch', name: 'A bird fetches an arrow', day: 2, town: 1, x: 1850, more: () => { settleBirds(); mobs = []; for (const x of [1950, 1990, 2025]) spawnMob('fantail', x, {awake: true}); arrows.push({x: 2080, y: 250, vx: 90, vy: 260, a: 1.2, age: 0.4, mode: 'fly', pierce: 0, struck: new Set()}); }},
    {group: 'Places', id: 'balconies', name: 'Up on the balconies', day: 5, town: 3, rifts: 1, x: 2930, more: () => settleBirds()},
    {group: 'Places', id: 'pool', name: 'The deep basin from afar', day: 8, town: 5, rifts: 2, x: 4700, more: () => settleBirds()},
  ],
  fights: [
    {group: 'Fights', id: 'five', name: 'All five monsters', day: 4, town: 2, x: 1800, more: () => { settleBirds(); mobs = []; ['fantail', 'imp', 'lantern', 'mink', 'toad'].forEach((k, i) => { spawnMob(k, 2110 + i * 90, {awake: true}); mobs.at(-1).sway = i; }); }},
    {group: 'Fights', id: 'boss1', name: 'Boss', day: 8, town: 5, rifts: 2, x: LINES[LAST] - 40, more: () => settleBirds()},
    {group: 'Fights', id: 'boss2', name: 'Boss, second part', day: 8, town: 5, rifts: 2, x: BOSS_HOME - 420, army: true, more: () => { settleBirds(); devBoss(2); }},
    {group: 'Fights', id: 'boss3', name: 'Boss, last part', day: 8, town: 5, rifts: 2, x: BOSS_HOME - 420, army: true, more: () => { settleBirds(); devBoss(3); }},
    {group: 'Fights', id: 'ending', name: 'Way to the next floor', day: 8, town: 5, rifts: 2, x: BOSS_HOME - 420, more: () => { settleBirds(); devBoss(3); boss.hits = LEVEL.hits[2] - 1; hitCore(); p.x = boss.x - 330; mobs = []; }},
  ],
};
