// Level 3, The Breathing Wood (picked by Arnaud, 2026-12-24): its places, monsters, nights, loot and words. Read right after the shared rules/data.js. Lengths are pixels, x = 0 is the town hall.
// The road is 5800 long (Arnaud, 2026-12-25: "shorter ... remove empty area while keeping diversity"). Each stretch between two walls is a place of its own (view/world.js): the town, the fallen giants, the yard of the small bellows, the fern glade, and the clearing of the Root Hydra.
const WORLD = {min: -600, max: 5800};
const LINES = [560, 1740, 2520, 3800, 4740], TOWERS = LINES.map(x => x - 104); // as in levels 1 and 2, the wall at 1080 went ("maybe less area"). A tower needs its wall line first
const LAST = LINES.length - 1, STONE_TO = LINES[LAST]; // STONE_TO: so far the long wall stands behind the town. It follows every new wall to the last one (Arnaud, 2026-12-28). LINES[1]: it stops at the second, and the land beyond stays to be seen
const TOWN = {fire: -48, banner: 108, lamps: [-590, -355, -122, 162, 378, 620, 900, 1130, 1400, 1640, 2140, 2300, 3345, 3556, 4580],
  homes: [[-410, 'home-a'], [300, 'home-b'], [935, 'home-a']]};
const COTTAGES = [[2255, 'home-a']];
const HUT = {x: -300}, PRIEST = {x: -112, look: 6},
  FARMS = [420, 690, 2060, 3400, 4375]; // one for the start and one for every new area
const CAMP = 1180, RIFTS = [2900, 4180], BOSS_HOME = 5270, ARENA = 4790;
const WOODS = [[1360, 2450], [2900, 3340], [4180, 4340]], PLAINS = [];
// Branches to stand on. The high ones are reached on the wind. art = which ledge, its width and height must match
const RUINS = [[1310, 236, 120, 2], [1890, 236, 120, 0], [2542, 110, 70, 4], [2662, 172, 120, 3], [3090, 160, 130, 5], [3822, 110, 70, 4], [3942, 172, 120, 3], [4528, 172, 90, 6]].map(([x, y, w, art]) => ({x, y, w, h: 12, art}));
// q = quality, as in RARITY. guard = who stands there, letters as in WILD. None in the clearing of the boss: its guards would join the fight.
const CHESTS = [{x: 1590, y: 312, q: 0, coins: 4}, {x: 2577, y: 110, q: 0, coins: 6}, {x: 3155, y: 160, q: 0, coins: 5, guard: 'dt'}, {x: 3857, y: 110, q: 1, coins: 10, guard: 'tsb'}, {x: 4245, y: 312, q: 1, coins: 14, guard: 'btp'}, {x: 4573, y: 172, q: 0, coins: 5}];
const SHOPS = [ // who sells what, from which base level on
  {x: -190, kind: 'kip', level: 0, art: 'bowmaker', name: 'Archer house'},
  {x: 200, kind: 'knight', level: 1, art: 'armourer', name: 'Armour house'},
  {x: 815, kind: 'catapult', level: 2, art: 'workshop', name: 'Siege workshop'},
];
// Astra's walls and towers of this level are higher than level 1's: how high their floors are.
const TOWER_SIZE = 0.85; [5.24, 5.94, 6.64, 7.44].forEach((m, i) => STAGES[i].deck = Math.round(m * TOWER_SIZE * 20) - 7); [0, 72, 86, 99].forEach((top, i) => STAGES[i].top = top);

// Five birds of wood and bronze. hw = half width, h = height, warn = time between the warning and the blow
const MOBS = {
  chick: {trick: {dodge: 0.18}, does: 'leap', hp: 1, speed: 96, hw: 11, h: 20, reach: 78, warn: 0.4, rest: 0.42, wall: 1, coins: 0.06, jumps: true, light: true},
  needle: {does: 'swing', hp: 2, speed: 98, hw: 15, h: 30, reach: 56, warn: 0.42, rest: 0.5, wall: 2, coins: 0.2, jumps: true, spiky: true}, // its beak stops one arrow from the front, then it is open for a moment
  kite: {does: 'dive', act: 0.95, hp: 1, speed: 100, hw: 15, h: 26, reach: 165, warn: 0.5, rest: 0.9, wall: 1, coins: 0.2, flies: true, high: 132}, // above every straight shot
  hen: {does: 'slam', hp: 6, speed: 34, hw: 30, h: 48, reach: 58, warn: 0.62, rest: 0.9, wall: 4, coins: 0.7, spiky: true}, // her roof stops all arrows, for the runners below it too, until the wind or her own blow opens it
  hammer: {does: 'slam', hp: 5, speed: 46, hw: 17, h: 40, reach: 52, warn: 0.5, rest: 0.55, wall: 6, coins: 0.6, spiky: true, wants: 'wall'},
};
const LETTER = {d: 'chick', t: 'needle', s: 'kite', b: 'hen', p: 'hammer'}, WILD = ['ddt', 'dtdts', 'dtsdtb', 'tdbtsdp', 'tsdbtpds']; // who comes, by the number of walls that have been built
const NIGHT = {first: 4, more: 1.5, grow: 0.08, most: 50, freed: 0.58, army: {from: 10, each: 0.25}, group: 5, heavy: 0.02, calm: 12}; // as in level 1, explained there. With these numbers the computer player (tests/games.js) wins 6 of 10 games, half of them within 15 minutes
// Loot (approved by Arnaud, 2026-12-26: levels 1 to 3 nothing better than blue, 4 to 8 purple, 9 to 12 legendary).
const BEST = 2, LUCK = [[0.2, 0.01, 0], [0.25, 0.03, 0], [0.25, 0.05, 0]]; // floors 3 to 7: nothing better than purple. It was blue while this was floor 2
const DROP = {chick: 0, needle: 0.006, kite: 0.006, hen: 0.02, hammer: 0.02, tough: 0.02, night: 0.3};
TUNE.riftHp = [2, 2];
TUNE.boss = {
  regrow: 3, // seconds until a head that was shot off is back: all three have to be off within this time (Arnaud, 2026-12-27: first "after a sec", then after playing "a bit hard, there should be maybe a long timer"). THE number to change if the fight is too hard or too easy
  change: [0, 0, 4.4, 4.8], nest: 4.65, reel: 2.3, // seconds: into part 2 and 3, until the way out stands, staggering without a head
  gap: [1.4, 1.15, 1], stoop: 0.95, breath: [3.6, 3.4, 3.2], walk: [52, 66, 60], hurry: 135, // per part: pause between attacks, how long the heads hold still, how fast it walks; hurry: while she is far away
  beatWarn: 1.1, biteWarn: 1.05, biteEvery: 0.72, aimed: 0.42, rainWarn: 1.1, sweepWarn: 1.45, sweep: 1.6, sweepReach: 235, sweepHigh: 32, stay: 1.25, // warnings are long since Arnaud found it "a bit hard to dodge" (2026-12-27). aimed: seconds before a bite or the beam lands from which on its place no longer moves
  beamWarn: 1.5, beam: [1.5, 1.8, 2.1], beamSpeed: [70, 85, 100], beamWide: 15, // the beam of light: seconds of warning, how long it shines, how fast it follows her along the road (she runs much faster), half its width
  flinch: 0.3, waveSpeed: 225, waveReach: 520, rockGravity: 500, fireLife: 2.6, sight: 400, calls: [16, 14, 12], guards: [1, 1, 1], losesYou: 6};

/* ---------- what the shared rules ask a level ---------- */
const LEVEL = {number: 3, hall: true, name: 'The Breathing Wood', boss: 'The Root Hydra',
  elite: {name: 'The Bellows Bear', model: true, like: 'hen', hw: 32, h: 68}, // the red moon's strong one (core/rules/redmoon.js), as big as its model. By Astra, approved by Arnaud on 2026-12-26. like: the monster that stands in for it if its file doesn't come
  hits: [3, 3, 3], // how often all three heads have to come off at the same time. One more in each part than before (Arnaud, 2026-12-28, every boss)
  way: 'Step through the woven gate', wake: 'Wake the Root Hydra with the Eye', how: 'Shoot off all three heads before the first one has grown back', leaving: ['You climbed to the next floor', 'The next floor is waiting'],
  ways: {1740: 1486, 2520: 2350, 3800: 3612, 4740: 4470}, // last wall -> where the travel portal stands behind it
  siege: {560: 320, 1740: 1552, 2520: 2285, 3800: 3530, 4740: 4545}, // last wall -> where the catapult stands behind it
  merchant: 1480, dry: true,
  vistas: [[ARENA, 5900]], // no tree to cut in the land of the boss (Arnaud, 2026-12-25, for level 1)
  quiet: [[CAMP - 230, CAMP + 230], [ARENA, WORLD.max]],
  strays: [['chick', 'needle'], ['chick', 'needle', 'needle', 'kite']], heavy: ['hen', 'hammer'], hunters: n => n < 3 ? [n % 2 ? 'kite' : 'chick'] : ['kite', n % 4 ? 'chick' : 'hen'],
  nights: [
    {group: 'Nights', id: 'night1', name: 'Night 1', day: 1, part: 'dusk', t: 8, town: 0, x: 440, more: () => { devTroop('kip', 2); }},
    {group: 'Nights', id: 'night2', name: 'Night 2', day: 2, part: 'dusk', t: 8, town: 1, x: 440},
    {group: 'Nights', id: 'night4', name: 'Night 4', day: 4, part: 'dusk', t: 8, town: 2, x: 1610},
    {group: 'Nights', id: 'night6', name: 'Night 5', day: 5, part: 'dusk', t: 8, town: 3, x: 2400},
    {group: 'Nights', id: 'night8', name: 'Night 7', day: 7, part: 'dusk', t: 8, town: 4, rifts: 1, x: 3680},
  ],
  places: [
    {group: 'Places', id: 'grate', name: 'A grate in the road', day: 2, town: 1, x: 1215, more: () => { callDraft(drafts.find(g => g.x === 1285), 1.5, 4); }},
    {group: 'Places', id: 'giants', name: 'Fallen giants', day: 4, town: 2, x: 2060},
    {group: 'Places', id: 'crowns', name: 'Up in the branches', day: 5, town: 3, x: 2690},
    {group: 'Places', id: 'yard', name: 'Yard of the small bellows', day: 5, town: 3, rifts: 1, x: 3440},
    {group: 'Places', id: 'glade', name: 'Fern glade', day: 7, town: 4, rifts: 2, x: 4440},
    {group: 'Places', id: 'nest', name: 'The nest from afar', day: 8, town: 5, rifts: 2, x: 4660},
  ],
  fights: [
    {group: 'Fights', id: 'birds', name: 'All five monsters', day: 4, town: 2, x: 1420, more: () => { mobs = []; Object.keys(MOBS).forEach((k, i) => { spawnMob(k, 1900 + i * 90, {awake: true}); mobs.at(-1).sway = i; }); }},
    {group: 'Fights', id: 'boss1', name: 'Boss', day: 8, town: 5, rifts: 2, x: LINES[LAST] - 40},
    {group: 'Fights', id: 'boss2', name: 'Boss, second part', day: 8, town: 5, rifts: 2, x: BOSS_HOME - 420, army: true, more: () => devBoss(2)},
    {group: 'Fights', id: 'boss3', name: 'Boss, last part', day: 8, town: 5, rifts: 2, x: BOSS_HOME - 420, army: true, more: () => devBoss(3)},
    {group: 'Fights', id: 'ending', name: 'Way to the next floor', day: 8, town: 5, rifts: 2, x: BOSS_HOME - 420, more: () => { devBoss(3); boss.hits = LEVEL.hits[2] - 1; for (const h of [...boss.heads]) cutHead(h); p.x = boss.x - 330; mobs = []; }},
  ],
};
// One grate just outside every wall, where the attackers gather; some more out on the road; three in the clearing of the Root Hydra.
LEVEL.grates = [...LINES.map((x, i) => ({x: x + 112, wait: 1 + i * 1.3})), ...[1285, 3060, 3290, 4290, 4505].map((x, i) => ({x, wait: 1 + (i * 2.6) % 6})), ...[5030, 5270, 5520].map(x => ({x, boss: true}))];
