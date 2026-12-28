// The Sleeping Hills (picked by Arnaud, 2026-12-27: "implement sleeping hills same as other level with different biome ... as a separate level, i will play it and decide if its good enough"): its places, monsters, nights, loot and words. Read right after the shared rules/data.js. Lengths are pixels, x = 0 is the town hall.
// Its number is 13, its place is floor 2, between The Threshing Plain and The Breathing Wood (Arnaud, 2026-12-28; TOWER in core/rules/data.js). Old Ivo waits here with his hand drums.
const WORLD = {min: -600, max: 5980}; // Zeus is wide: a little longer than level 1
const LINES = [560, 1740, 2520, 3800, 4740], TOWERS = LINES.map(x => x - 104); // as in all levels. A tower needs its wall line first
const LAST = LINES.length - 1, STONE_TO = LINES[LAST]; // STONE_TO: so far the long wall stands behind the town. Here it follows every new wall to the last one (Arnaud, 2026-12-28: "i ma building wall but dont see them in the background")
const TOWN = {fire: -48, banner: 108, lamps: [-590, -355, -122, 162, 378, 620, 900, 1130, 1400, 1640, 2140, 2300, 3345, 3556, 4580],
  homes: [[-410, 'home-a'], [300, 'home-b'], [935, 'home-a']]};
const COTTAGES = [[2215, 'home-a']];
const HUT = {x: -300}, PRIEST = {x: -112, look: 6},
  FARMS = [420, 690, 2060, 3400, 4375]; // one for the start and one for every new area
const CAMP = 1180, RIFTS = [2920, 4200], BOSS_HOME = 5260, ARENA = 4830;
const WOODS = [[1560, 2420], [3000, 3340], [4260, 4340]], PLAINS = []; // pink trees
TUNE.wood = 4; // only the front trees can be cut (LEVEL.front), about half of all: each brings twice as much as elsewhere
// Small islands of cloud to stand on. The high ones are reached from a hill. art: which model, its width and height must match
const RUINS = [[1870, 236, 120, 0], [2560, 236, 120, 0], [2690, 158, 110, 1], [3060, 236, 120, 0], [3190, 140, 120, 2], [3850, 236, 120, 0], [3985, 150, 110, 1], [4450, 132, 120, 2]].map(([x, y, w, art]) => ({x, y, w, h: 12, art}));
// q = quality, as in RARITY. guard = who stands there, letters as in WILD. None in the land of the boss.
const CHESTS = [{x: 1590, y: 312, q: 0, coins: 4}, {x: 2745, y: 158, q: 1, coins: 6, guard: 'td'}, {x: 3250, y: 140, q: 1, coins: 8, guard: 'ds'}, {x: 4040, y: 150, q: 1, coins: 10, guard: 'tskd'}, {x: 4510, y: 132, q: 2, coins: 14, guard: 'bst'}];
const SHOPS = [ // who sells what, from which base level on
  {x: -190, kind: 'kip', level: 0, art: 'bowmaker', name: 'Archer house'},
  {x: 200, kind: 'knight', level: 1, art: 'armourer', name: 'Armour house'},
  {x: 815, kind: 'catapult', level: 2, art: 'workshop', name: 'Siege workshop'},
];

// The creatures of Zeus. The names lamb, kid and brass are older than the ant, the nymph and the giant. hw = half width, h = height, warn = time between the warning and the blow. What a hill does to each: rules/flock.js
const MOBS = {
  lamb: {trick: {dodge: 0.16}, does: 'leap', hp: 1, speed: 98, hw: 12, h: 21, reach: 80, warn: 0.4, rest: 0.43, wall: 1, coins: 0.08, jumps: true, light: true}, // the Myrmidon: an ant in a helmet far too large for it
  ram: {does: 'charge', hp: 2, speed: 100, hw: 18, h: 32, reach: 190, warn: 0.62, rest: 0.75, wall: 2, coins: 0.21}, // the Bell Ram: its hollow horns whistle just before it runs
  finch: {does: 'dive', act: 0.95, hp: 1, speed: 104, hw: 15, h: 20, reach: 165, warn: 0.5, rest: 0.9, wall: 1, coins: 0.2, flies: true, high: 126}, // the Dew Finch: pops the small clouds
  kid: {does: 'lob', hp: 3, speed: 52, hw: 13, h: 34, reach: 230, warn: 0.6, rest: 2, wall: 3, coins: 0.42}, // the Jar Nymph: a small storm flies out of her jar, over the wall
  brass: {does: 'slam', hp: 7, speed: 36, hw: 28, h: 46, reach: 60, warn: 0.62, rest: 0.9, wall: 7, coins: 0.78, spiky: true, wants: 'wall'}, // the Temple Giant: arrows ring off its broken temple front, until a hill rolls it apart
};
const LETTER = {d: 'lamb', t: 'ram', s: 'finch', b: 'brass', k: 'kid'}, WILD = ['d', 'dddts', 'dtddtsdd', 'dtdbdddtk', 'tdtbdtskd']; // who comes, by the number of walls that have been built
const NIGHT = {first: 5, more: 2.3, grow: 0.12, most: 46, freed: 0.5, army: {from: 10, each: 0.3}, group: 5, heavy: 0.015, calm: 12}; // explained in level 1
const BEST = 1, LUCK = [[0.15, 0, 0], [0.2, 0, 0], [0.25, 0, 0]]; // floor 2: nothing better than blue
const DROP = {lamb: 0.006, ram: 0.012, finch: 0.012, brass: 0.04, kid: 0.025, tough: 0.025, night: 0.35};
TUNE.riftHp = [2, 2];
// Two hits a part, and time for both in one opening for who is quick (blink). Every attack begins with a movement of his body: the modes that end in Warn.
TUNE.boss = {
  change: [0, 0, 5, 5.4], lies: 6, // seconds: into part 2 and 3; until he lies again and his hand is open
  gap: [1.2, 1, 0.9], blink: 0.35, bare: [5.2, 5.2, 5.6], // pause between two attacks, how long the sun is closed after a hit, how long it stays bare
  pinchWarn: 1.25, pinch: 0.5, pinchR: 32, aimed: 0.42, // aimed: seconds before the blow from which on its place no longer moves
  flickWarn: 1.05, waveSpeed: 250, waveReach: 640,
  sparkWarn: 1.2, sparkGap: 0.24, sparkStep: 64, // three bolts, one after the other, each a step further
  lies1: 5.5, // part 1: how long his hand lies on the cloud in front of the sun. A hill under it lifts it off
  ballWarn: 1.5, ball: [0, 205, 235], ballR: 26, dazed: 5.2, // part 2: the ball of thunder he rolls. A hill sends it back
  boltWarn: 1.15, clapWarn: 1.15,
  inhale: 1.7, hold: 0.45, laugh: 3.3, pull: 62, treeEvery: 1.05, treeWarn: 0.95, treeR: 17, treeGap: 116, // part 3: he breathes in, holds it, laughs. Trees of lightning grow, then others in the gaps between them
  crackle: 1.35, crackleHigh: 26, // while his sun is bare in part 3 the lightning still runs along the cloud: every so many seconds, this high. On a hill it can't reach you
  rockGravity: 500, fireLife: 2.6, calls: [16, 14, 13], guards: [1, 1, 1], sight: 470, flinch: 0.3, losesYou: 6};

/* ---------- what the shared rules ask a level ---------- */
const LEVEL = {number: 13, key: 'sky', hall: true, name: 'The Sleeping Hills', boss: 'Zeus',
  elite: {name: 'Brontes', model: true, like: 'brass', hw: 42, h: 78}, // the red moon's strong one (core/rules/redmoon.js). like: the monster that stands in for it if its file doesn't come
  hits: [2, 2, 2],
  dry: true, // nobody fishes in dew
  way: 'Step onto his open hand', wake: 'Wake Zeus with the Eye', leaving: ['Zeus lifts you up in his hand', 'The next floor is waiting'],
  how: () => boss.phase === 2 ? 'Jump before his ball of thunder comes. The cloud sends it back to him' : boss.phase === 3 ? 'Jump after his laugh, stand on the cloud and shoot his sun' : 'Jump beside his hand. The cloud lifts it, then shoot the sun behind it',
  ways: {1740: 1486, 2520: 2350, 3800: 3612, 4740: 4470}, // last wall -> where the travel portal stands behind it
  siege: {560: 320, 1740: 1552, 2520: 2285, 3800: 3530, 4740: 4552}, // last wall -> where the catapult stands behind it
  merchant: 1480,
  vistas: [[ARENA, 6400]], // no tree to cut in the land of the boss (Arnaud, 2026-12-25, for level 1)
  lifted: 70, // on a cloud that rose under her she still reaches what stands on the ground. The lowest island is higher
  front: {apart: 110, under: 200}, // the other trees are small, stand in the haze and can't be cut
  quiet: [[CAMP - 230, CAMP + 230], [ARENA, WORLD.max]],
  strays: [['lamb', 'ram'], ['lamb', 'ram', 'ram', 'finch']], heavy: ['brass'], hunters: n => n < 3 ? [n % 2 ? 'finch' : 'lamb'] : ['finch', n % 4 ? 'lamb' : 'ram'],
  nights: [
    {group: 'Nights', id: 'night1', name: 'Night 1', day: 1, part: 'dusk', t: 8, town: 0, x: 440, more: () => { devTroop('kip', 2); }},
    {group: 'Nights', id: 'night2', name: 'Night 2', day: 2, part: 'dusk', t: 8, town: 1, x: 440},
    {group: 'Nights', id: 'night4', name: 'Night 4', day: 4, part: 'dusk', t: 8, town: 2, x: 1610},
    {group: 'Nights', id: 'night6', name: 'Night 5', day: 5, part: 'dusk', t: 8, town: 3, x: 2400},
    {group: 'Nights', id: 'night8', name: 'Night 7', day: 7, part: 'dusk', t: 8, town: 4, rifts: 1, x: 3680},
  ],
  places: [
    {group: 'Places', id: 'hill', name: 'A cloud rises under a ram', day: 2, town: 1, x: 2000, more: () => { mobs = []; spawnMob('ram', 2120, {awake: true}); mobs.at(-1).t = 1.6; startSwell(2112, p.who); }},
    {group: 'Places', id: 'trees', name: 'The pink trees', day: 4, town: 2, x: 2060},
    {group: 'Places', id: 'isles', name: 'Up on the small islands', day: 5, town: 3, rifts: 1, x: 3160},
    {group: 'Places', id: 'mills', name: 'The windmills', day: 5, town: 3, rifts: 1, x: 3500},
    {group: 'Places', id: 'sleeper', name: 'Zeus from afar', day: 8, town: 5, rifts: 2, x: 4900},
  ],
  fights: [
    {group: 'Fights', id: 'foes', name: 'All five monsters', day: 4, town: 2, x: 1900, more: () => { mobs = []; Object.values(LETTER).forEach((k, i) => { spawnMob(k, 2210 + i * 90, {awake: true}); mobs.at(-1).sway = i; }); }},
    {group: 'Fights', id: 'boss1', name: 'Boss', day: 8, town: 5, rifts: 2, x: LINES[LAST] - 40},
    {group: 'Fights', id: 'boss2', name: 'Boss, second part', day: 8, town: 5, rifts: 2, x: BOSS_HOME - 330, army: true, more: () => devBoss(2)},
    {group: 'Fights', id: 'boss3', name: 'Boss, last part', day: 8, town: 5, rifts: 2, x: BOSS_HOME - 330, army: true, more: () => devBoss(3)},
    {group: 'Fights', id: 'ending', name: 'Way to the next floor', day: 8, town: 5, rifts: 2, x: BOSS_HOME - 420, more: () => { devBoss(3); bossFalls(); p.x = boss.x - 420; mobs = []; }},
  ],
};
