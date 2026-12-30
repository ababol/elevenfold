// Level 12, Night Meridian: its places, monsters, nights, loot and words. Read right after the shared rules/data.js. Lengths are pixels, x = 0 is the town hall.
// One long bridge from star bowl to star bowl over a sea of cloud. The rings of light and the dragon are in orbit.js, its later forms in turn.js.
let other = null; // the state of the world while the dragon folds it (turn.js)
const WORLD = {min: -600, get max() { return other?.far ? 9e5 : 5920; }}; // the last form of the dragon carries the fight far out on the road
const LINES = [560, 1740, 2520, 3800, 4740], TOWERS = LINES.map(x => x - 104); // like level 1, the wall at 1080 went ("maybe less area"). A tower needs its wall line first
const LAST = LINES.length - 1, STONE_TO = LINES[LAST]; // STONE_TO: so far the long wall stands behind the town. It follows every new wall to the last one (Arnaud, 2026-12-28)
const TOWN = {fire: -48, banner: 108, lamps: [-590, -355, -122, 162, 378, 620, 900, 1130, 1400, 1640, 2140, 2300, 3345, 3556, 4580],
  homes: [[-410, 'home-a'], [300, 'home-b'], [935, 'home-a']]};
const COTTAGES = [[2255, 'home-a']];
const HUT = {x: -300}, PRIEST = {x: -112, look: 6},
  FARMS = [420, 690, 2060, 3400, 4375]; // one for the start and one for every new area
const CAMP = 1180, RIFTS = [2862, 4160], BOSS_HOME = 5230, ARENA = 4860;
const WOODS = [[1400, 1800], [1930, 2480], [2980, 3500], [4230, 4640]], PLAINS = [];
// q = quality, as in RARITY. guard = who stands there, letters as in WILD. Never close to a wall line: guards would keep a broken wall from being rebuilt. The three at y 70 lie at the top of the stairs of light (STAIRS in turn.js).
const CHESTS = [{x: 1590, y: 312, q: 0, coins: 4}, {x: 2770, y: 236, q: 1, coins: 6, guard: 'dt'}, {x: 4041, y: 110, q: 2, coins: 10, guard: 'tst'}, {x: 4965, y: 312, q: 3, coins: 14, guard: 'bsk'},
  {x: 1895, y: 70, q: 1, coins: 6}, {x: 3435, y: 70, q: 1, coins: 8}, {x: 4545, y: 70, q: 2, coins: 11}];
// Floating platforms: [x, y, width, model]
const RUINS = [[2700, 236, 130, 2], [2585, 172, 100, 1], [3984, 236, 130, 2], [3868, 172, 100, 1], [4006, 110, 70, 0]].map(([x, y, w, art]) => ({x, y, w, h: 12, art}));
const SHOPS = [ // who sells what, from which base level on
  {x: -190, kind: 'kip', level: 0, art: 'bowmaker', name: 'Archer house'},
  {x: 200, kind: 'knight', level: 1, art: 'armourer', name: 'Armour house'},
  {x: 815, kind: 'catapult', level: 2, art: 'workshop', name: 'Siege workshop'},
];
// The flat tops of Astra's walls and the decks of her towers, where the archers stand: 5.2, 5.9, 6.6 and 7.4 m up.
[[97, 68], [111, 90], [125, 104], [141, 118]].forEach(([deck, top], i) => Object.assign(STAGES[i], {deck, top}));

const MOBS = {
  pup: {trick: {dodge: 0.18}, does: 'leap', hp: 1, speed: 98, hw: 12, h: 20, reach: 78, warn: 0.4, rest: 0.42, wall: 1, coins: 0.06, jumps: true}, // a young lens rat, its lens still folded
  rat: {does: 'swing', hp: 2, speed: 96, hw: 17, h: 28, reach: 54, warn: 0.42, rest: 0.5, wall: 2, coins: 0.2, jumps: true}, // its lens throws one arrow back from the front, then it is open for a moment
  midge: {does: 'dive', act: 0.95, hp: 1, speed: 100, hw: 15, h: 24, reach: 165, warn: 0.5, rest: 0.9, wall: 1, coins: 0.2, flies: true, high: 104}, // flies straight through the top of the rings
  sail: {does: 'lob', hp: 2, speed: 62, hw: 18, h: 34, reach: 215, warn: 0.55, rest: 1.3, wall: 3, coins: 0.36, flies: true, high: 62}, // drifts through the middle of the rings; its silver wing stops arrows from the front and below, except while it throws
  mantis: {does: 'slam', hp: 6, speed: 36, hw: 24, h: 62, reach: 58, warn: 0.62, rest: 0.85, wall: 4, coins: 0.7, spiky: true}, // the dial it carries stops every level shot from the front: aim slanted, use a ring, or wait for its blow
  beetle: {does: 'slam', hp: 5, speed: 46, hw: 22, h: 36, reach: 52, warn: 0.5, rest: 0.55, wall: 5, coins: 0.6, spiky: true, wants: 'wall'},
};
const LETTER = {d: 'pup', t: 'rat', s: 'midge', b: 'mantis', p: 'beetle', k: 'sail'}, WILD = ['dt', 'dttsd', 'dtsbtd', 'tdskbt', 'tskbpts']; // who comes, by the number of walls that have been built
const NIGHT = {first: 7, more: 2.6, grow: 0.2, most: 80, freed: 0.58, army: {from: 10, each: 0.6}, group: 5, heavy: 0.03, calm: 12};
// The last floor gives the best: legendary pieces, from its far chest and always from the dragon.
const BEST = 3, LUCK = [[0.25, 0.05, 0], [0.3, 0.1, 0.01], [0.3, 0.15, 0.03]];
const DROP = {pup: 0.004, rat: 0.008, midge: 0.008, sail: 0.015, mantis: 0.03, beetle: 0.03, tough: 0.03, night: 0.4};
Object.assign(TUNE, {riftHp: [2, 2]}); // how many beams each portal takes
Object.defineProperty(TUNE, 'gravity', {get: () => other?.round ? 720 : 900}); // she is lighter on the dragon's little planet

/* ---------- what the shared rules ask a level ---------- */
const LEVEL = {number: 12, hall: true, close: 50 /* the low platforms float 66 above the road */, id: 'orbit', name: 'Night Meridian', boss: 'The Long Comet',
  elite: {name: 'The Eclipse Warden', model: true, like: 'beetle', hw: 20, h: 67}, // the red moon's strong one (core/rules/redmoon.js), as big as its model. By Astra, approved by Arnaud on 2026-12-26. like: the monster that stands in for it if its file doesn't come
  hits: [3, 4, 5], // for each form of the dragon. One more in each part than before (Arnaud, 2026-12-28, every boss)
  dry: true, wet: [0, 7000], // wet: hares and deer stay on the bridge, there is no meadow behind it
  wallHalf: 17, // wallHalf: the tops of these walls are 1.7 m wide
  wake: 'Wake the Long Comet with the Eye', way: () => gate.open ? 'Climb the stairs to the top' : 'The dragon becomes the way up',
  how: () => boss.phase === 1 ? 'Let your arrows circle in the amber ring' : boss.phase === 3 ? 'Shoot away from it: your arrow flies round the world' : boss.mode === 'cold' ? 'Shoot its heart now' : 'Dodge until it is out of breath',
  done: 'All eleven floors of the castle are free. There is only morning above you now.', leaving: ['You reached the top of the castle', 'All eleven floors are free, and morning comes'],
  ways: {1740: 1486, 2520: 2350, 3800: 3612, 4740: 4470}, // last wall -> where the travel portal stands behind it
  siege: {560: 320, 1740: 1552, 2520: 2285, 3800: 3530, 4740: 4545}, // last wall -> where the catapult stands behind it
  merchant: 1425,
  vistas: [[ARENA, 6400]], // no tree to cut in the land of the boss (Arnaud, 2026-12-25)
  quiet: [[CAMP - 230, CAMP + 230]],
  strays: [['pup', 'rat'], ['pup', 'rat', 'rat', 'midge']], heavy: ['mantis', 'beetle', 'sail'], hunters: n => n < 3 ? [n % 2 ? 'midge' : 'pup'] : ['midge', n % 4 ? 'pup' : 'rat'],
  nights: [
    {group: 'Nights', id: 'night1', name: 'Night 1', day: 1, part: 'dusk', t: 8, town: 0, x: 440, more: () => { devTroop('kip', 2); }},
    {group: 'Nights', id: 'night2', name: 'Night 2', day: 2, part: 'dusk', t: 8, town: 1, x: 440},
    {group: 'Nights', id: 'night4', name: 'Night 4', day: 4, part: 'dusk', t: 8, town: 2, x: 1610},
    {group: 'Nights', id: 'night6', name: 'Night 5', day: 5, part: 'dusk', t: 8, town: 3, x: 2400},
    {group: 'Nights', id: 'night8', name: 'Night 7', day: 7, part: 'dusk', t: 8, town: 4, rifts: 1, x: 3680},
  ],
  places: [
    {group: 'Places', id: 'ring', name: 'A ring of light', day: 4, town: 2, x: 2120, more: () => { mobs = []; spawnMob('pup', 2500, {awake: true}); }},
    {group: 'Places', id: 'crowns', name: 'Floating platforms', day: 5, town: 3, x: 2600},
    {group: 'Places', id: 'nest', name: 'The dragon from afar', day: 8, town: 5, rifts: 2, x: 4700},
  ],
  fights: [
    {group: 'Fights', id: 'birds', name: 'All monsters', day: 4, town: 2, x: 1930, more: () => { mobs = []; Object.values(LETTER).forEach((k, i) => { spawnMob(k, 2130 + i * 80, {awake: true}); mobs.at(-1).sway = i; }); }},
    {group: 'Fights', id: 'boss1', name: 'Boss', day: 8, town: 5, rifts: 2, x: LINES[LAST] - 40},
    {group: 'Fights', id: 'boss2', name: 'Boss, second part', day: 8, town: 5, rifts: 2, x: 5250, army: true, more: () => devBoss(2)},
    {group: 'Fights', id: 'boss3', name: 'Boss, last part', day: 8, town: 5, rifts: 2, x: 5250, army: true, more: () => devBoss(3)},
    {group: 'Fights', id: 'ending', name: 'After the boss', day: 8, town: 5, rifts: 2, x: 5250, more: () => { calmBoss(); boss.phase = 3; boss.vx = -90; bossFalls(); mobs = []; }},
    {group: 'Fights', id: 'band', name: 'The whole band on stage', day: 8, town: 5, rifts: 2, x: 5250, more: () => { mate = {x: 5250, age: 9, free: 30}; window.paradise?.({band: true}); }}, {group: 'Fights', id: 'paradise', name: 'Paradise with the voice', day: 8, town: 5, rifts: 2, x: 5250, more: () => { mate = {x: 5250, age: 9, free: 30}; window.paradise?.(); }}, {group: 'Fights', id: 'paradise11', name: 'Paradise without the voice', day: 8, town: 5, rifts: 2, x: 5250, more: () => { mate = {x: 5250, age: 9, free: null}; window.paradise?.(); }}, // the party at the top (view/party.js)
  ],
};
// The warnings last as long as the dragon's movements before them: the same seconds as TELL in view/dragon-tells.js. Two hits in one pass for who is really quick (Arnaud, 2026-12-24): the first makes it reel, so for `reel` seconds the head goes through the ring slowly.
TUNE.boss = {perPass: 2, reel: 1.45, gap: [0.6, 0.45, 0.32], speed: [300, 330, 360], cross: [180, 198, 216], tell: [1.2, 1.2, 1.2], starWarn: 1.1, lowWarn: 1.3, low: [440, 475, 510], fallWarn: 1.25, stars: [4, 5, 6],
  sight: 430, rockGravity: 500, fireLife: 2.6, flinch: 0.3, wallShare: 0.25, waveSpeed: 235, waveReach: 430, losesYou: 6};
