// Level 11, The Last Hunt (picked by Arnaud, 2026-12-24): its places, monsters, nights, loot and words. Read right after the shared rules/data.js. Lengths are pixels, x = 0 is the town hall.
// THE RULE OF THE FLOOR: an arrow of Sella's that meets an enemy arrow head on strikes it down, and whoever shot it stands wide open for a moment (rules/hunt.js).
// The ride is 5410 long. Each stretch between two walls is a place of its own (view/world.js): the town, the open lawn with the hunters' tents, the first glade, the fountain court, and the last lawn, where the White Archer waits.
const WORLD = {min: -600, max: 5410};
const LINES = [560, 1740, 2520, 3500, 4200], TOWERS = LINES.map(x => x - 104); // as in level 1, the wall at 1080 went ("maybe less area"). A tower needs its wall line first
const LAST = LINES.length - 1, STONE_TO = LINES[LAST]; // STONE_TO: so far the long wall stands behind the town. It follows every new wall to the last one (Arnaud, 2026-12-28). LINES[1]: it stops at the second, and the land beyond stays to be seen
const TOWN = {fire: -48, banner: 108, lamps: [-590, -355, -122, 162, 378, 620, 900, 1130, 1400, 1640, 2140, 2300, 3045, 3256, 3840],
  homes: [[-410, 'home-a'], [300, 'home-b'], [935, 'home-a']]};
const COTTAGES = [[2255, 'home-a']];
const HUT = {x: -300}, PRIEST = {x: -112, look: 6},
  FARMS = [420, 690, 2060, 3100, 3700]; // one for the start and one for every new area
const CAMP = 1180, RIFTS = [2862, 3920], BOSS_HOME = 4720, ARENA = 4260;
const WOODS = [[1360, 1860], [2560, 3020], [3680, 4120]], PLAINS = [[1910, 2500], [3060, 3640]];
// q = quality, as in RARITY. guard = who stands there, letters as in WILD.
const CHESTS = [{x: 1590, y: 312, q: 0, coins: 4}, {x: 2751, y: 192, q: 1, coins: 6, guard: 'sp'}, {x: 3791, y: 192, q: 2, coins: 10, guard: 'pkp'}, {x: 4360, y: 312, q: 3, coins: 14, guard: 'bpk'}];
// Hunting stands to climb, two between the wall and each portal: [middle, y of the platform, art]. The width comes from the model (view/level.js: stand a, b, c). Every one can be reached with a double jump from the ground or from the one before it.
const RUINS = [[2609, 242, 0], [2751, 192, 2], [3649, 242, 0], [3791, 192, 2]].map(([x, y, art]) => { const w = [70, 90, 120][art]; return {x: x - w / 2, y, w, h: 10, art}; });
const SHOPS = [ // who sells what, from which base level on
  {x: -190, kind: 'kip', level: 0, art: 'bowmaker', name: 'Archer house'},
  {x: 200, kind: 'knight', level: 1, art: 'armourer', name: 'Armour house'},
  {x: 815, kind: 'catapult', level: 2, art: 'workshop', name: 'Siege workshop'},
];
// The wagons that close the ride: an archer stands on top of each. deck: the floors of the towers, which are drawn at 0.85 of their size (view/level.js).
[[82, 41], [94, 72], [106, 86], [119, 99]].forEach(([deck, top], i) => Object.assign(STAGES[i], {deck, top}));

const MOBS = {
  page: {trick: {dodge: 0.45}, does: 'sting', hp: 2, speed: 76, hw: 12, h: 44, reach: 235, warn: 0.66, rest: 1.05, wall: 2, coins: 0.25, jumps: true}, // a bronze hare in a green coat: crouches, aims, shoots level. Hops over your arrow while it isn't aiming
  setter: {does: 'leap', hp: 1, speed: 112, hw: 17, h: 24, reach: 84, warn: 0.42, rest: 0.45, wall: 1, coins: 0.08, jumps: true, mouth: [24, 17]}, // a hound that runs for fallen arrows and carries them off. mouth: where it holds one
  kite: {does: 'dive', act: 1.05, hp: 1, speed: 104, hw: 17, h: 24, reach: 170, warn: 0.55, rest: 1.2, wall: 1, coins: 0.25, flies: true, high: 132}, // above every straight shot; shoots down as it dives
  boar: {does: 'charge', hp: 5, speed: 56, hw: 27, h: 42, reach: 210, warn: 0.62, rest: 0.8, wall: 6, coins: 0.8, spiky: true, wants: 'wall'}, // iron in front, soft behind
};
const LETTER = {p: 'page', s: 'setter', k: 'kite', b: 'boar'}, WILD = ['sp', 'spps', 'spksp', 'spskpb', 'pskbspks']; // who comes, by the number of walls the town has: hounds and hares first, kites over the third garden, boars from the fourth
const NIGHT = {first: 6, more: 2.3, grow: 0.14, most: 60, freed: 0.58, army: {from: 10, each: 0.4}, group: 5, heavy: 0.02, calm: 12}; // as floor 8 (tests/games.js): after 5 days a floor the computer player wins 7 of 8
// Loot (approved by Arnaud, 2026-12-26: levels 9 to 12 up to legendary). LUCK: chance of rare, epic and legendary by day.
const BEST = 3, LUCK = [[0.2, 0.04, 0], [0.26, 0.07, 0.01], [0.32, 0.1, 0.02]];
const DROP = {page: 0.012, setter: 0.006, kite: 0.014, boar: 0.03, tough: 0.03, night: 0.4};
Object.assign(TUNE, {riftHp: [2, 2], startCoins: 17, nightMax: 52, spawnOver: 22, riftCrowd: 4, riftSees: 310}); // shorter nights, smaller guards at the portals and a quicker first day than in level 1
TUNE.boss = { // lists: one number for each part of the fight. Part 1 is the Archer, part 2 the Hedge Stag, part 3 the Garden Bow (WILDS in rules/forms.js has the rest of those two)
  gap: 0.85, draw: 1.2, open: 3, perOpen: 2, shot: 275, stompWarn: 1, sweepWarn: 1.1, gallopWarn: 0.95, gallop: 430, waveSpeed: 265, waveReach: 430, rockGravity: 500, arrowHold: 12, calls: [17, 13, 11], guards: [1, 2, 3], topTime: 2.6, walk: 70, roar: 1.05, flinch: 0.3, losesYou: 6,
  tineWarn: 1.15, rakeWarn: 1.05, bellWarn: 1, leapWarn: 0.95, bigDraw: 1.55, pluckWarn: 0.95, shakeWarn: 0.85, sinkWarn: 0.8};

/* ---------- what the shared rules ask a level ---------- */
const LEVEL = {number: 11, hall: true, id: 'hunt', name: 'The Last Hunt', boss: 'The White Archer', dry: true,
  elite: {name: 'The Huntmaster', model: true, like: 'boar', hw: 28, h: 68}, // the red moon's strong one (core/rules/redmoon.js), as big as its model. By Astra, approved by Arnaud on 2026-12-26. like: the monster that stands in for it if its file doesn't come
  hits: [4, 5, 4], // one more in each part than before (Arnaud, 2026-12-28, every boss). The stag gives three an opening: two climbs
  way: 'Go through the royal gate', wake: 'Wake the White Archer with the Eye', leaving: ['The royal gate stands open', 'The next floor is waiting'],
  how: () => boss.form === 'bow' ? 'Strike the red tip of the tree, then hit her mask' : boss.form === 'stag' ? 'Break the glowing antler in the air, then climb to the mask' : 'Shoot her arrow out of the air, then hit her mask',
  ways: {1740: 1486, 2520: 2350, 3500: 3312, 4200: 3930}, // last wall -> where the travel portal stands behind it
  siege: {560: 320, 1740: 1552, 2520: 2285, 3500: 3230, 4200: 4010}, // last wall -> where the catapult stands behind it
  merchant: 1425,
  vistas: [[4200, 5600]], // no tree to cut on the last lawn, the land of the boss (Arnaud, 2026-12-25, for level 1)
  quiet: [[CAMP - 230, CAMP + 230]],
  strays: [['setter', 'page'], ['setter', 'page', 'page', 'kite']], heavy: ['boar'], hunters: n => n < 3 ? [n % 2 ? 'kite' : 'setter'] : ['kite', n % 4 ? 'setter' : 'boar'],
  nights: [
    {group: 'Nights', id: 'night1', name: 'Night 1', day: 1, part: 'dusk', t: 8, town: 0, x: 440, more: () => { devTroop('kip', 2); }},
    {group: 'Nights', id: 'night2', name: 'Night 2', day: 2, part: 'dusk', t: 8, town: 1, x: 440},
    {group: 'Nights', id: 'night4', name: 'Night 4', day: 4, part: 'dusk', t: 8, town: 2, x: 1610},
    {group: 'Nights', id: 'night6', name: 'Night 5', day: 5, part: 'dusk', t: 8, town: 3, x: 2400},
    {group: 'Nights', id: 'night8', name: 'Night 7', day: 7, part: 'dusk', t: 8, town: 4, rifts: 1, x: 3380},
  ],
  places: [
    {group: 'Places', id: 'duel', name: 'Arrow against arrow', day: 2, town: 1, x: 1240, more: () => { mobs = []; for (let i = 0; i < 2; i++) { spawnMob('page', 1430 + i * 170, {awake: true}); mobs.at(-1).home = true; } }},
    {group: 'Places', id: 'tents', name: 'Tents of the hunt', day: 4, town: 2, x: 2190},
    {group: 'Places', id: 'stands', name: 'Hunting stands', day: 5, town: 3, x: 2600},
    {group: 'Places', id: 'court', name: 'Fountain court', day: 7, town: 4, rifts: 1, x: 3200},
    {group: 'Places', id: 'glade', name: 'The last lawn from afar', day: 8, town: 5, rifts: 2, x: 4160},
  ],
  fights: [
    {group: 'Fights', id: 'pack', name: 'All four monsters', day: 4, town: 1, x: 1330, more: () => { mobs = []; ['page', 'setter', 'kite', 'boar'].forEach((k, i) => { spawnMob(k, 1440 + i * 62, {awake: true}); mobs.at(-1).sway = i; }); }},
    {group: 'Fights', id: 'boss1', name: 'Boss, the whole fight', day: 8, town: 5, rifts: 2, x: LINES[LAST] - 40},
    {group: 'Fights', id: 'boss2', name: 'Boss, the giant stag', day: 8, town: 5, rifts: 2, x: BOSS_HOME - 420, army: true, more: () => devBoss(2)},
    {group: 'Fights', id: 'boss3', name: 'Boss, the garden bow', day: 8, town: 5, rifts: 2, x: BOSS_HOME - 420, army: true, more: () => devBoss(3)},
    {group: 'Fights', id: 'ending', name: 'The royal gate', day: 8, town: 5, rifts: 2, x: BOSS_HOME - 420, more: () => { devBoss(3); boss.form = 'bow'; boss.hits = LEVEL.hits[2] - 1; boss.mode = 'open'; hitCore(); p.x = boss.x - 330; mobs = []; }},
  ],
};
