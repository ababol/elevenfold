// Level 5, Pearl Lowlands: its places, monsters, nights, loot and words. Read right after the shared rules/data.js. Lengths are pixels, x = 0 is the town hall.
// A coast at low tide. The town stands on a high quay (y = GROUND_Y) that grows with its walls; everything beyond is the sea floor, 48 px lower (tide.js). At night the water rises to the edge of the quay.
const WORLD = {min: -600, max: 5980}; // the Kraken needs its bay: a little longer than level 1
const LINES = [560, 1740, 2520, 3800, 4740], TOWERS = LINES.map(x => x - 104); // like level 1, the wall at 1080 went ("maybe less area"). A tower needs its wall line first
const LAST = LINES.length - 1, STONE_TO = LINES[LAST]; // STONE_TO: so far the long wall stands behind the town. It follows every new wall to the last one (Arnaud, 2026-12-28). LINES[1]: it stops at the second, and the land beyond stays to be seen
const TOWN = {fire: -48, banner: 108, lamps: [-590, -355, -122, 162, 378, 620, 900, 1130, 1400, 1640, 2140, 2300, 3445, 3556, 4580],
  homes: [[-410, 'home-a'], [300, 'home-b'], [935, 'home-a']]};
const COTTAGES = [[2215, 'home-a']];
const HUT = {x: -300}, PRIEST = {x: -112, look: 6},
  FARMS = [420, 690, 2060, 2900, 4160]; // one for the start and one for every new area, between the ledges
const CAMP = 1180, RIFTS = [2940, 4230], BOSS_HOME = 5290, ARENA = 4860; // the portals stand a little further from the walls than in level 1: their guards don't fill the gap where a broken wall has to be rebuilt
const WOODS = [[1560, 2420], [3000, 3380], [4300, 4720]], PLAINS = []; // corals
// Ledges to stand on: [x, y, width, model]. They stay above the water at high tide. 0 a giant clam, 1 a low rock or wreck, 2 a high one (view/world.js)
const RUINS = [[1870, 284, 120, 1], [2560, 236, 120, 1], [2690, 168, 110, 2], [3030, 284, 120, 0], [3180, 216, 120, 1], [3320, 150, 110, 2], [3850, 236, 120, 1], [3980, 168, 110, 2], [4300, 222, 110, 1], [4965, 288, 120, 0]].map(([x, y, w, art]) => ({x, y, w, h: 12, art}));
// q = quality, as in RARITY. guard = who stands there, letters as in WILD.
const CHESTS = [{x: 1930, y: 284, q: 0, coins: 4}, {x: 2745, y: 168, q: 1, coins: 6, guard: 'td'}, {x: 3375, y: 150, q: 1, coins: 8, guard: 'ds'}, {x: 4035, y: 168, q: 1, coins: 10, guard: 'tskd'}, {x: 4355, y: 222, q: 2, coins: 14, guard: 'bskt'}];
const SHOPS = [ // who sells what, from which base level on
  {x: -190, kind: 'kip', level: 0, art: 'bowmaker', name: 'Archer house'},
  {x: 200, kind: 'knight', level: 1, art: 'armourer', name: 'Armour house'},
  {x: 815, kind: 'catapult', level: 2, art: 'workshop', name: 'Siege workshop'},
];
// The decks of Astra's towers (metres, drawn at TOWER_SIZE) and the flat tops of her walls, where the archers stand.
const TOWER_SIZE = 0.85;
[[5.24, 0], [5.94, 72], [6.64, 86], [7.44, 99]].forEach(([deck, top], i) => Object.assign(STAGES[i], {deck: Math.round(deck * TOWER_SIZE * 20) - 7, top}));

const MOBS = { // tide.js says what is special about each
  crab: {does: 'leap', hp: 1, speed: 92, hw: 15, h: 26, reach: 80, warn: 0.42, rest: 0.45, wall: 1, coins: 0.09, jumps: true, spiky: true}, // its jar takes one arrow and breaks
  hound: {trick: {dodge: 0.15}, does: 'charge', hp: 2, speed: 104, hw: 17, h: 27, reach: 190, warn: 0.5, rest: 0.7, wall: 2, coins: 0.21}, // on wet ground it charges further
  kite: {does: 'dive', act: 0.95, hp: 1, speed: 100, hw: 18, h: 22, reach: 165, warn: 0.5, rest: 0.9, wall: 1, coins: 0.21, flies: true, high: 118}, // the shell on its back stops what comes from above
  spitter: {does: 'lob', hp: 3, speed: 50, hw: 12, h: 40, reach: 235, warn: 0.55, rest: 2, wall: 3, coins: 0.42},
  turtle: {does: 'slam', hp: 7, speed: 34, hw: 28, h: 42, reach: 60, warn: 0.62, rest: 0.85, wall: 7, coins: 0.78, spiky: true, wants: 'wall'}, // its bell rings off everything that doesn't come at its head
};
// Who comes, by the number of walls that have been built. Kites and spitters reach the archers on a wall: more than one in seven or eight, and a town never gets its army together.
const LETTER = {d: 'crab', t: 'hound', s: 'kite', b: 'turtle', k: 'spitter'}, WILD = ['d', 'dddts', 'dtddtsdd', 'dtdbdddtk', 'dtdbdtsdd'];
const NIGHT = {first: 5, more: 2.2, grow: 0.12, most: 44, freed: 0.5, army: {from: 10, each: 0.3}, group: 5, heavy: 0.015, calm: 12};
const BEST = 2, LUCK = [[0.2, 0.01, 0], [0.25, 0.03, 0], [0.25, 0.05, 0]]; // levels 4 to 8: nothing better than purple
const DROP = {crab: 0.006, hound: 0.012, kite: 0.012, turtle: 0.04, spitter: 0.025, tough: 0.025, night: 0.35};
Object.assign(TUNE, {riftHp: [2, 2]});

/* ---------- what the shared rules ask a level ---------- */
const LEVEL = {number: 5, hall: true, id: 'tide', name: 'Pearl Lowlands', boss: 'the Net Kraken',
  elite: {name: 'The Pearl Admiral', model: true, like: 'turtle', hw: 20, h: 68}, // the red moon's strong one (core/rules/redmoon.js), as big as its model. By Astra, approved by Arnaud on 2026-12-26. like: the monster that stands in for it if its file doesn't come
  hits: [3, 3, 3], // one more in each part than before (Arnaud, 2026-12-28, every boss)
  dry: true, // nobody fishes: the sea is where the monsters come from
  way: 'Walk up to the pearl gate', wake: 'Wake the Net Kraken with the Eye', leaving: ['The pearl gate is open', 'The next floor is waiting'],
  how: () => boss.phase === 2 ? 'Jump over its rush. Shoot the eye when it comes out of the water' : boss.phase === 3 ? 'Climb the pillar on your arrows and shoot the eye' : 'Shoot arrows into the arm it plants, climb up and shoot the eye',
  ways: {1740: 1486, 2520: 2350, 3800: 3612, 4740: 4475}, // last wall -> where the travel portal stands behind it
  siege: {560: 320, 1740: 1552, 2520: 2285, 3800: 3530, 4740: 4552}, // last wall -> where the catapult stands behind it
  merchant: 1425, // on the deck of the wreck (DECK in tide.js), beside the camp
  covers: x => x < quay.end + 30, // the quay stands on these corals
  vistas: [[ARENA, 6400]], // no corals to cut in the land of the boss (Arnaud, 2026-12-25)
  quiet: [[CAMP - 230, CAMP + 400]],
  strays: [['crab', 'hound'], ['crab', 'hound', 'hound', 'kite']], heavy: ['turtle'], hunters: n => n < 3 ? [n % 2 ? 'kite' : 'crab'] : ['kite', n % 4 ? 'crab' : 'hound'],
  nights: [
    {group: 'Nights', id: 'night1', name: 'Night 1', day: 1, part: 'dusk', t: 8, town: 0, x: 440, more: () => { devTroop('kip', 2); }},
    {group: 'Nights', id: 'night2', name: 'Night 2', day: 2, part: 'dusk', t: 8, town: 1, x: 440},
    {group: 'Nights', id: 'night4', name: 'Night 4', day: 4, part: 'dusk', t: 8, town: 2, x: 1610},
    {group: 'Nights', id: 'night6', name: 'Night 5', day: 5, part: 'dusk', t: 8, town: 3, x: 2400},
    {group: 'Nights', id: 'night8', name: 'Night 7', day: 7, part: 'dusk', t: 8, town: 4, rifts: 1, x: 3680},
  ],
  places: [
    {group: 'Places', id: 'wave', name: 'A wave on the sea floor', day: 2, town: 1, x: 2100, more: () => { sea.next = 1; for (const x of [2000, 2180]) arrows.push({x, y: SEA - 2, vx: 0, vy: 0, a: 1.4, age: 0, mode: 'stuck', rests: true, struck: new Set()}); p.arrows -= 2; }},
    {group: 'Places', id: 'ledges', name: 'Up on the ledges', day: 5, town: 3, rifts: 1, x: 3120},
    {group: 'Places', id: 'bay', name: 'The bay of the Kraken', day: 8, town: 5, rifts: 2, x: 4900},
  ],
  fights: [
    {group: 'Fights', id: 'foes', name: 'All five monsters', day: 4, town: 2, x: 1900, more: () => { mobs = []; Object.values(LETTER).forEach((k, i) => { spawnMob(k, 2230 + i * 90, {awake: true}); mobs.at(-1).sway = i; }); }},
    {group: 'Fights', id: 'boss1', name: 'Boss', day: 8, town: 5, rifts: 2, x: LINES[LAST] - 40},
    {group: 'Fights', id: 'boss2', name: 'Boss, second part', day: 8, town: 5, rifts: 2, x: 5220, army: true, more: () => devBoss(2)},
    {group: 'Fights', id: 'boss3', name: 'Boss, last part', day: 8, town: 5, rifts: 2, x: 5220, army: true, more: () => devBoss(3)},
    {group: 'Fights', id: 'ending', name: 'Way to the next floor', day: 8, town: 5, rifts: 2, x: 5220, more: () => { devBoss(3); bossFalls(); p.x = boss.x - 330; mobs = []; }},
  ],
};
// Two hits a part since 25 December (Arnaud, for every boss: "1/3 less life its too hard"), and time for both in one opening for who is quick (blink, second). The warnings last as long as the movements in view/kraken-motion.js.
TUNE.boss = {perClimb: 2, blink: 0.12, second: 1.6, gap: [1.1, 0.9, 0.7], attacks: [2, 3, 2], slams: [1, 2, 2], slamWarn: 1.15, slamLie: 0.7, slamR: 30, sweepWarn: 1.2, inkWarn: 1.15, plant: 1.1, dashWarn: 1.15, press: [0, 7, 0], climb: [11, 10, 11],
  waveSpeed: 270, waveReach: 760, rockGravity: 500, fireLife: 2.6, arrowHold: [12, 9, 10], calls: [15, 12, 10], guards: [1, 1, 1], sight: 470, flinch: 0.3, wallShare: 0.25, losesYou: 6};
