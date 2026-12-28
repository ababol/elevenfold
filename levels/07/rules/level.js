// Level 7, Canyon of Twins (picked by Arnaud, 2026-12-24): its places, monsters, nights, loot and words. Read right after the shared rules/data.js. Lengths are pixels, x = 0 is the town hall.
// THE RULE OF THE FLOOR: hoops stand in pairs (rules/hoops.js). What you shoot into one comes out of the other, the same way: over a wall, above a ledge, or, shot backwards, into the back of what comes at you.
const WORLD = {min: -600, max: 6140}; // a little longer than level 1: the Fossil Eater needs three bends
const LINES = [560, 1740, 2520, 3800, 4740], TOWERS = LINES.map(x => x - 104); // like level 1, the wall at 1080 went ("maybe less area"). A tower needs its wall line first
const LAST = LINES.length - 1, STONE_TO = LINES[LAST]; // STONE_TO: so far the long wall stands behind the town. It follows every new wall to the last one (Arnaud, 2026-12-28). LINES[1]: it stops at the second, and the land beyond stays to be seen
const TOWN = {fire: -48, banner: 108, lamps: [-590, -355, -122, 162, 378, 620, 900, 1130, 1400, 1640, 2140, 2300, 3418, 3626, 4580],
  homes: [[-410, 'home-a'], [300, 'home-b'], [935, 'home-a']]};
const COTTAGES = [[2255, 'home-a']];
const HUT = {x: -300}, PRIEST = {x: -112, look: 6},
  FARMS = [420, 690, 2060, 3470, 4375]; // one for the start and one for every new area
const CAMP = 1180, RIFTS = [2862, 4235], BOSS_HOME = 5290, ARENA = 4860;
const WOODS = [[1360, 1790], [2600, 3130], [3880, 4340]], PLAINS = [];
const NARROWS = [[1300, 1960], [2950, 3360], [4000, 4650]]; // where the canyon closes in (view/areas.js)
// Strata ledges by Astra to climb: a 3.8, b 7 and c 10.1 m high. Between a wall and the land that comes next, never before farms and houses.
const RUINS = [['a', 1960], ['a', 2742], ['a', 3060], ['b', 3215], ['c', 3350], ['a', 4028]].map(([art, x]) => { const [w, y] = {a: [124, 236], b: [124, 172], c: [72, 110]}[art]; return {x: x - w / 2, y, w, h: 12, art}; });
// q = quality, as in RARITY. guard = who stands there, letters as in WILD. No guards between a wall and its portal: builders would not come to a broken wall.
const CHESTS = [{x: 1590, y: 312, q: 0, coins: 4}, {x: 2742, y: 236, q: 0, coins: 5}, {x: 3350, y: 110, q: 1, coins: 10, guard: 'ts'}, {x: 3995, y: 236, q: 1, coins: 8}, {x: 4945, y: 312, q: 2, coins: 14, guard: 'bps'}];
const SHOPS = [ // who sells what, from which base level on
  {x: -190, kind: 'kip', level: 0, art: 'bowmaker', name: 'Archer house'},
  {x: 200, kind: 'knight', level: 1, art: 'armourer', name: 'Armour house'},
  {x: 815, kind: 'catapult', level: 2, art: 'workshop', name: 'Siege workshop'},
];
const TOWER_SIZE = 0.85; [[5.24, 0], [5.94, 72], [6.64, 86], [7.44, 99]].forEach(([m, top], i) => Object.assign(STAGES[i], {deck: Math.round(m * TOWER_SIZE * 20) - 7, top})); // Astra's towers (metres) and walls (px): how high their floors are

const MOBS = { // what each one does with arrows and hoops: rules/canyon.js
  hopper: {trick: {dodge: 0.24}, does: 'leap', hp: 1, speed: 104, hw: 11, h: 17, reach: 84, warn: 0.38, rest: 0.42, wall: 1, coins: 0.06, jumps: true},
  lizard: {does: 'swing', hp: 2, speed: 92, hw: 19, h: 23, reach: 50, warn: 0.42, rest: 0.5, wall: 2, coins: 0.2, spiky: true, shoots: true}, // the plate stops an arrow from the front, then it is up for a moment. From behind nothing protects it. It spits: catch it
  hook: {trick: {catch: 0.4}, does: 'dive', act: 0.95, hp: 1, speed: 112, hw: 17, h: 24, reach: 165, warn: 0.48, rest: 0.9, wall: 1, coins: 0.2, flies: true, high: 126}, // likes to hang before a high hoop and snaps up what comes out, once
  coil: {does: 'charge', hp: 5, speed: 58, hw: 27, h: 33, reach: 210, warn: 0.6, rest: 0.6, wall: 4, coins: 0.7, spiky: true}, // nothing gets past its collar from the front. From behind, steeply from above, or while it is dazed
  crab: {does: 'slam', hp: 6, speed: 44, hw: 19, h: 34, reach: 52, warn: 0.5, rest: 0.55, wall: 5, coins: 0.6, spiky: true, wants: 'wall'}, // soft in front, a rock on its back
};
const LETTER = {d: 'hopper', t: 'lizard', s: 'hook', b: 'coil', p: 'crab'}, WILD = ['dt', 'dtsdt', 'dtbtds', 'tstbdsp', 'tsbptsb']; // who comes, by the number of walls that have been built
const NIGHT = {first: 6, more: 2.2, grow: 0.15, most: 60, freed: 0.58, army: {from: 10, each: 0.5}, group: 5, heavy: 0.03, calm: 12};
// Loot (approved by Arnaud, 2026-12-26: levels 1 to 3 nothing better than blue, 4 to 8 purple, 9 to 12 legendary).
const BEST = 2, LUCK = [[0.2, 0, 0], [0.3, 0.03, 0], [0.4, 0.06, 0], [0.45, 0.1, 0]];
const DROP = {hopper: 0.002, lizard: 0.006, hook: 0.006, coil: 0.018, crab: 0.018, tough: 0.02, night: 0.3};
Object.assign(TUNE, {riftHp: [2, 2], startCoins: 18});
TUNE.boss = {
  perOpen: 2, open: [3.2, 2.7, 2.35], drops: 0.4, gap: [1.05, 0.7, 0.55], // hits per opening; how long its eye stays open; until its tail has dropped; pause between attacks. Lists: one number for each part
  strikeWarn: 1.1, strike: 0.35, back: [0.6, 0.6, 0.7], sweepWarn: 1.15, sweep: 0.4, spitWarn: 1.15, spit: 0.3, dive: 0.9, travel: 1.3, rise: 1, enter: [0, 2.6, 3.2], morph: [0, 4.8, 4.6], leapWarn: 1, leap: 1.5, slam: 0.55, swap: 1.4, rollWarn: 1.2, roll: 2.4,
  waveSpeed: 285, waveReach: 520, rockGravity: 500, fireLife: 2.6, arrowHold: 12, call: 14, guards: 1, sight: 400, topTime: 4, flinch: 0.3, losesYou: 6};

/* ---------- what the shared rules ask a level ---------- */
const LEVEL = {number: 7, hall: true, id: 'canyon', name: 'Canyon of Twins', boss: 'The Fossil Eater',
  elite: {name: 'The Moonsting', model: true, like: 'crab', hw: 27, h: 71}, // the red moon's strong one (core/rules/redmoon.js), as big as its model. By Astra, approved by Arnaud on 2026-12-26. like: the monster that stands in for it if its file doesn't come
  hits: [4, 5, 6], // one more in each part than before (Arnaud, 2026-12-28, every boss). A plain shot into its water body's eye in the second part counts half
  way: 'Walk up to the door in the cliff', wake: 'Wake the Fossil Eater with the Eye', leaving: ['You climbed to the next floor', 'The canyon lies behind you'],
  ways: {1740: 1486, 2520: 2350, 3800: 3612, 4740: 4470}, // last wall -> where the travel portal stands behind it
  siege: {560: 320, 1740: 1552, 2520: 2285, 3800: 3530, 4740: 4545}, // last wall -> where the catapult stands behind it
  merchant: 1425, dry: true, // nobody fishes in the red river
  vistas: [[4820, 6300]], // no tree to cut in the land of the boss (Arnaud, 2026-12-25, for level 1)
  quiet: [[CAMP - 230, CAMP + 230]],
  strays: [['hopper', 'lizard'], ['hopper', 'lizard', 'lizard', 'hook']], guards: ['hopper', 'lizard', 'hopper', 'lizard', 'hook', 'coil', 'crab'], heavy: ['coil', 'crab'], hunters: n => n < 3 ? [n % 2 ? 'hook' : 'hopper'] : ['hook', n % 4 ? 'hopper' : 'coil'],
  each: ['onTop', 'bitten'],
  nights: [
    {group: 'Nights', id: 'night1', name: 'Night 1', day: 1, part: 'dusk', t: 8, town: 0, x: 440, more: () => { devTroop('kip', 2); }},
    {group: 'Nights', id: 'night2', name: 'Night 2', day: 2, part: 'dusk', t: 8, town: 1, x: 440},
    {group: 'Nights', id: 'night4', name: 'Night 4', day: 4, part: 'dusk', t: 8, town: 2, x: 1610},
    {group: 'Nights', id: 'night6', name: 'Night 5', day: 5, part: 'dusk', t: 8, town: 3, x: 2400},
    {group: 'Nights', id: 'night8', name: 'Night 7', day: 7, part: 'dusk', t: 8, town: 4, rifts: 1, x: 3680},
  ],
  places: [
    {group: 'Places', id: 'hoops', name: 'A pair of hoops', day: 2, town: 3, rifts: 1, x: 3000},
    {group: 'Places', id: 'ledges', name: 'Up on the ledges', day: 5, town: 3, rifts: 1, x: 3130},
    {group: 'Places', id: 'lair', name: 'The boss from afar', day: 8, town: 5, rifts: 2, x: 4900},
  ],
  fights: [
    {group: 'Fights', id: 'five', name: 'All five monsters', day: 4, town: 2, x: 3000, more: () => { mobs = []; Object.keys(MOBS).forEach((k, i) => { spawnMob(k, 3330 + i * 90, {awake: true}); mobs.at(-1).sway = i; }); }},
    {group: 'Fights', id: 'boss1', name: 'Boss', day: 8, town: 5, rifts: 2, x: LINES[LAST] - 40},
    {group: 'Fights', id: 'boss2', name: 'Boss, second part', day: 8, town: 5, rifts: 2, x: BOSS_HOME - 220, army: true, more: () => devBoss(2)},
    {group: 'Fights', id: 'boss3', name: 'Boss, last part', day: 8, town: 5, rifts: 2, x: BOSS_HOME - 220, army: true, more: () => devBoss(3)},
    {group: 'Fights', id: 'ending', name: 'Way to the next floor', day: 8, town: 5, rifts: 2, x: BOSS_HOME - 220, more: () => { devBoss(3); bossDoes('idle', 1); boss.hits = LEVEL.hits[2] - 1; hitCore(); p.x = boss.x - 330; mobs = []; }},
  ],
};
