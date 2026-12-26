// Everything worth tuning. Distances are pixels in a 640x360 view, times are seconds.
// The level runs to the right only (Arnaud, 2026-12-23). x = 0 is the town hall, with a small yard behind it that ends at a cliff.
// Walls can stand on three lines to the right (LINES); wild land and the rift lie beyond, the boss at the far end.
const TUNE = {
  runSpeed: 150, sprint: 235, sprintAfter: 0.9, runAccel: 1800, airAccel: 1300, gravity: 900, maxFall: 430,
  jump: 384, doubleJump: 345, jumpCut: 150, coyote: 0.09, jumpBuffer: 0.1,
  doubleTap: 0.24, dodgeSpeed: 340, dodgeTime: 0.17, dodgeSafe: 0.22, dodgeCooldown: 0.4,
  catchTime: 0.2, catchMiss: 0.3, catchReach: 30,
  hearts: 4, arrows: 5, arrowSpeed: 520, diagonalWait: 0.05, assistAngle: 0.3, assistRange: 260, assistTurn: 1.5,
  stun: 1.3,
  day: 70, dusk: 8, spawnOver: 28, nightMin: 3, nightMax: 75, // a night ends once its wave is beaten, or after this long
  huntAfter: 2.5, huntEvery: 0.75, huntMost: 22, huntSpeed: 1.9, rush: 330, // rush: how fast attackers cross the land while you can't see them.
  // nobody survives outside the walls at night (Arnaud, 2026-12-23): fast hunters keep coming until you are back inside
  bagsMax: 5, bagLife: 70, // loot on the ground: at most this many pieces, and each for this long
  coinFly: 0.22, // seconds a coin takes from your hand to its slot
  hold: 0.45, // seconds E is held before the eye steps back
  startCoins: 13, heal: 2, // what the priest asks for one heart
  // The economy runs on people: farms pay, enemies hardly do. four wait at the camp when the game starts; after that at most campDay new ones walk in each day, newcomer seconds apart, while fewer than campFolk wait there (Arnaud, 2026-12-25: "it should not refill as fast as right now, maybe 2 max a day")
  startFolk: 2, hallRoom: 6, campFolk: 4, campMost: 5, newcomer: 14, campDay: 2, invite: 1, builder: 2, farmer: 2, farmHands: 3, cropTime: 9, // one coin per crop
  // The army by day (Arnaud, 2026-12-23): guards for whoever works outside the walls, hunters for the animals. back: they are home this long before dusk.
  duty: {guards: 2, hunters: 3, back: 14, far: 1500}, animals: 7, animalEvery: 5, // animals: how many live in the garden at a time, and how many seconds until the next one comes (2026-12-25: "slightly more", was 5 and 7)
  // Families: couples go home at night, a child is born now and then, grows up in days and can then be given a job. births 0 until the models are approved.
  waitMost: 4, // so many people you can pay for in advance at one place
  family: {births: 1, chance: 0.6, teen: 2, adult: 4, most: 4},
  beat: 1.5, // blows a second of a builder's hammer or axe
  flee: {sees: 270, clear: 330, idle: 150, guarded: 80, speed: 225, calm: 1}, // people without a weapon run from a monster this close, and come back once none is that close to their way. idle: from one that has not noticed anybody. guarded: with you or a soldier beside them
  carry: {farmer: 6, other: 12, meet: 44}, // how many coins someone can carry until you meet, and how close that is
  tree: 0, wood: 2, regrow: 3, mend: 0.8,
  riftHp: [2, 2], riftCoins: 10, riftCalls: 2.4, riftSees: 340, riftCrowd: 6, // riftSees: an open portal sends out more monsters while you are this close, riftCrowd: until so many are there
  // how many full beams of the Eye close it (Arnaud, 2026-12-25). It never heals (their nephew's game, 2026-12-25), and while it is hurt it calls a guard every few seconds: the army has to hold them
  extend: [0, 3, 3, 3, 3], tower: 4, farm: 5, inTower: {dmg: 2, wait: 0.75}, palisade: 64, rebuild: 1, rebuildTime: 5, arrowStays: 15, arrowHome: 6, // a broken wall costs this many coins to stand again; seconds after which an arrow that is still out flies back to you, and at most how long it flies
 
  strays: 3, // lone enemies between the town and each rift by day: early coins
  wallSight: 240, sight: 330, roamSight: 270, march: 140, // enemies see you from this far, and hurry across empty land
  nightMore: 1.2, // every night this many times the plan in NIGHT (Arnaud, 2026-12-23: "a bit higher", then "much more enemy, and you have to back up")
  raidsAt: [42, 42], crowd: 28, crowdAll: 48,   // raids by daylight: one on days 1 to 3, then two a day. No more than `crowd` attackers walk at once, the others wait their turn
  boss: {
    hitsPerPhase: 2, slamWarn: 1.1, wallWarn: 1.25, callWarn: 0.95, waveSpeed: 235, waveReach: 430, rockWarn: 1, fireWarn: 1.15, fires: 5, fireGap: 0.16, fireLife: 2.6, rockGravity: 500, shellShut: 3.5, twice: 0.6, twiceGap: 0.06, topTime: 3.5,
    gap: [2.4, 1.8, 2],        // pause between attacks, per phase
    arrowHold: [14, 6.5, 5.5], // seconds an arrow stays planted in the stone, per phase
    walk: 46, roam: 30, chase: [24, 32], sight: 430, flinch: 0.3, calls: [13, 10, 9], guards: [3, 5, 6], wallShare: 0.25, // each blow takes a quarter of a wall or of the hall
    losesYou: 6,               // seconds you can be far away before it gives up and heals (phases 1 and 2)
  },
};
// The Eye on the last wall (Arnaud, 2026-12-25): coins for a beam, how far it sees, seconds to charge, to burn and to rest, what a monster under the beam loses, and how long it needs to wake the house in the snow.
const EYE = {cost: 3, reach: 480, charge: 1.2, burn: 3, rest: 7, dmg: 2, power: 6, wake: 4.5, high: 150, moves: 1.2, stand: -40};
const noise = (x, y = 0, s = 0) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
const VIEW = {w: 640, h: 360}, GROUND_Y = 312, WORLD = {min: -600, max: 5680}, YARD = 700, LEFT = -545; // LEFT: an invisible wall. The view keeps it at the left edge of the screen, so no one can walk out of sight
// TOWER DEFENCE TEST (Arnaud, 2026-12-25): "the goal is to extend the city". One wall for the start and one in every garden: forest, flooded garden, night garden, winter garden (the one in the meadow, 1080, went on 2026-12-25: "maybe less area"). `at` in view/areas.js moves the old land to these places.
const LINES = [560, 1740, 2520, 3800, 4740], TOWERS = LINES.map(x => x - 104); // distances from the hall. A tower needs its wall line first
const LAST = LINES.length - 1, STONE_TO = 1740; // STONE_TO: so far the long wall stands behind the town. In the gardens beyond, the garden stays to be seen
const TOWN = {fire: -48, banner: 108, lamps: [-590, -355, -122, 162, 378, 620, 900, 1130, 1400, 1640, 2140, 2300, 3345, 3556, 4580],
  homes: [[-410, 'home-a'], [300, 'home-b'], [935, 'home-a']]};
// Homes in the gardens: builders live there, so the walk to the far walls is short, and there is room for more people. They come by themselves with the wall (Arnaud, 2026-12-25: farms everywhere, but no archer house each time).
const COTTAGES = [[2255, 'home-a']];
// You pay only for walls, towers and the level of the base (Arnaud, 2026-12-23). New walls and towers start at level 1 and are raised one by one, each on its own. Every new wall line also opens a plot where a builder makes a farm for 5 coins. Everything else appears by itself: homes with every new wall line, the houses that hire troops (SHOPS) with the level of the base, once the walls reach their place.
const HUT = {x: -300}, PRIEST = {x: -112, look: 6}, // the priest by the fire heals you (Arnaud, 2026-12-23)
  FARMS = [420, 690, 2060, 3400, 4375]; // one for the start and one for every new area (Arnaud, 2026-12-25: "1 per new area max")
// One camp on the whole map, where villagers join (Arnaud, 2026-12-23). The second wall line takes it into the town.
// The land, from the town to the right (2026-12-23: twice as wide). The first woods, a rift, the old gardens, a second rift, the land of the boss. An open rift blocks the way.
const CAMP = 1180, RIFTS = [2862, 4160], BOSS_HOME = 5290, ARENA = 4860;
// Forest and open plain along the road (Arnaud, 2026-12-23: "more tree/forest area, forest/plain"). The forest stands close to the town and makes room when the town grows. view/areas.js reads these too.
const WOODS = [[1360, 1790]], PLAINS = [];
// Few chests, in four qualities (Arnaud, 2026-12-23): q = quality, as in RARITY. A chest gives coins and one piece of gear of its own quality.
// The better ones lie further out, higher up and guarded (guard = who stands there, letters as in WILD; the second one has the monsters of the first rift around it).
const CHESTS = [{x: 1590, y: 312, q: 0, coins: 4}, {x: 2756, y: 172, q: 0, coins: 6, guard: 'td'}, {x: 4034, y: 172, q: 1, coins: 10, guard: 'tstb'}, {x: 4960, y: 312, q: 1, coins: 14, guard: 'bpk'}];
// Ruins to climb: two steps between the wall and each portal, so nothing stands in front of farms and houses. art = which model; its width and height must match (ledge-0 to 6: src/g_ledges.py, SPOTS).
const RUINS = [[2572, 236, 120, 0], [2696, 172, 120, 3], [3850, 236, 120, 2], [3974, 172, 120, 3]].map(([x, y, w, art]) => ({x, y, w, h: 12, art}));

// The base has four levels. Raising the town hall (cost) lifts the hall and the houses, makes room for more people (home = people per house)
// and unlocks the wall and tower of that level, plus one building that sells a new kind of troop (SHOPS).
// Walls (wallCost) and towers (towerCost) are raised one by one, up to the level of the base; the long wall behind the town follows the wall of its part.
const STAGES = [
  {id: 'camp', name: 'camp', walls: 'palisades', tower: 'watchtower', cost: 0, wallCost: 0, towerCost: 0, wall: 26, hall: 26, home: 3, top: 0, deck: 46, seats: 1, range: 90},
  {id: 'timber', name: 'timber town', walls: 'timber walls', tower: 'timber tower', cost: 8, wallCost: 3, towerCost: 3, wall: 56, hall: 38, home: 5, top: 74, deck: 54, seats: 2, range: 120},
  {id: 'stone', name: 'stone town', walls: 'stone walls', tower: 'stone tower', cost: 14, wallCost: 4, towerCost: 4, wall: 100, hall: 52, home: 7, top: 76, deck: 62, seats: 3, range: 130},
  {id: 'citadel', name: 'citadel', walls: 'citadel walls', tower: 'citadel tower', cost: 24, wallCost: 6, towerCost: 6, wall: 170, hall: 74, home: 9, top: 82, deck: 66, seats: 4, range: 150},
]; // deck and seats: how high the archers of a tower stand, and how many fit
const SHOPS = [ // who sells what, from which base level on
  {x: -190, kind: 'kip', level: 0, art: 'bowmaker', name: 'Archer house'},
  {x: 200, kind: 'knight', level: 1, art: 'armourer', name: 'Armour house'},
  {x: 815, kind: 'catapult', level: 2, art: 'workshop', name: 'Siege workshop'},
];
const TROOPS = {
  kip: {name: 'an archer', cost: 2, people: 1, range: 220, wait: 1.6, dmg: 1, hp: 3, speed: 245, seat: 1},
  // Fights up close (Arnaud, 2026-12-23: a knight in place of the longbow). Holds the ground behind the front wall and steps out as far as `guard` to meet enemies. The shield stops arrows from the front.
  knight: {name: 'a knight', cost: 4, people: 1, melee: true, range: 30, guard: 170, wait: 0.8, dmg: 2, hp: 6, speed: 215, tired: 1, rest: 4}, // less health and a later retreat since 2026-12-25 (Arnaud: "they should die a bit more easily"); a blow of a big monster takes 2 (hurtUnit). tired: with this much health left a knight steps back behind the wall, and gets 1 back every `rest` seconds
  rider: {name: 'a mounted knight', cost: 12, people: 1, melee: true, rides: true, range: 30, guard: 0, wait: 7, dmg: 3, hp: 8, speed: 190, tired: 1, rest: 9}, // rules/siege.js
};

// hw = half width, h = height, warn = time between the warning and the blow
const MOBS = { // trick: how often it hops over your arrow, or catches it (never the same enemy twice)
  dewcap: {trick: {dodge: 0.2}, does: 'leap', hp: 1, speed: 88, hw: 12, h: 26, reach: 82, warn: 0.42, rest: 0.45, wall: 1, coins: 0.06, spiky: true, jumps: true},
  tuskling: {trick: {dodge: 0.12, catch: 0.16}, does: 'swing', hp: 1, speed: 84, hw: 13, h: 38, reach: 42, warn: 0.36, rest: 0.4, wall: 1, coins: 0.18, jumps: true, shoots: true},
  stinger: {trick: {dodge: 0.2}, does: 'sting', hp: 1, speed: 105, hw: 13, h: 36, reach: 145, warn: 0.4, rest: 0.95, wall: 1, coins: 0.18, flies: true},
  thornboar: {does: 'charge', hp: 4, speed: 62, hw: 26, h: 44, reach: 210, warn: 0.56, rest: 0.55, wall: 4, coins: 0.6, spiky: true},
  pebbler: {does: 'slam', hp: 5, speed: 38, hw: 20, h: 52, reach: 56, warn: 0.54, rest: 0.8, wall: 5, coins: 0.6, shield: true},
  stiltwick: {does: 'lob', hp: 2, speed: 50, hw: 11, h: 70, reach: 230, warn: 0.52, rest: 1.25, wall: 3, coins: 0.36},
};
// Animals of the garden, hunted by day (Arnaud, 2026-12-23). scare: how close anybody may come before it runs. top: how high an arrow may fly over the ground and still hit (Arnaud, 2026-12-25: "i have trouble killing rabbit": a level shot leaves the bow at 20 and passed over every hare nearer than 200 px).
const BEASTS = {
  hare: {hp: 1, hw: 13, h: 12, top: 32, walk: 11, run: 92, scare: 92, coins: 1},
  deer: {hp: 2, hw: 16, h: 30, top: 38, walk: 18, run: 130, scare: 125, coins: 3},
};
const TOUGH = {hp: 2, speed: 1.12, coins: 2, from: 3, chance: 0.1}; // violet ones, from night 3, more each night
// Each garden brings its own monsters (tower defence test): who comes when that many walls have been built. d dewcap, t tuskling, s stinger, b thornboar, p pebbler, k stiltwick.
const WILD = ['dt', 'dttdb', 'dtbtds', 'tstbdsk', 'tsbpkts'];
const NIGHT = {first: 6, more: 2.2, grow: 0.18, most: 80, freed: 0.58, army: {from: 10, each: 0.6}, group: 5, heavy: 0.03, calm: 12}; // how many come in the first night, how many more each night, and how much faster that grows; which part of it is left once a portal is closed, though never fewer than the night before. army: a big army draws more of them, so many for each soldier beyond the first ones; so a rich town has to fight too. heavy: from night 4 on this part more of them each night is one of the big ones. calm: seconds a night lasts once no portal is left (Arnaud, 2026-12-25: "if there is no portal left there should be no wave")
const LETTER = {d: 'dewcap', t: 'tuskling', s: 'stinger', b: 'thornboar', p: 'pebbler', k: 'stiltwick'};

// Loot. Five slots, no levels, no upgrades: a rarer piece changes how you play. The order matches the icon sheets.
const RARITY = [{name: 'Common', color: '#b9b2a0', ink: '#6d6a5e'}, {name: 'Rare', color: '#5aa9ee', ink: '#2464a8'}, {name: 'Epic', color: '#a978e8', ink: '#6f3fb3'}, {name: 'Legendary', color: '#e9a63a', ink: '#a8651a'}];
const SLOTS = ['weapon', 'helm', 'chest', 'pants', 'gloves'];
const LOOT = {
  weapon: [
    ['Ash waybow', 'Arrows fly faster', {speed: 1.2}], ['Tideline recurve', 'Arrows go through one enemy', {pierce: 1}],
    ['Vesper span', 'Shoots two arrows for one', {twin: true}], ['Dawnglass', 'Arrows fly back to you', {back: true}],
    ['Upland longbow', 'Arrows fly straight for longer', {flat: 0.35}], ['Bastion crossbow', 'Double damage, slower to shoot', {dmg: 2, cooldown: 0.42}],
    ['Stormward crescent', 'Arrows burst and hit everything near', {blast: 52}], ['Meridian', 'Arrows hunt enemies and go through two', {seek: 7, pierce: 2}]],
  helm: [
    ['Road band', 'A little more aim help', {assist: 0.12}], ['Tideline hood', 'More aim help', {assist: 0.24}],
    ['Vesper half helm', 'Caught shots fly back at the shooter', {reflect: true}], ['Dawnglass circlet', 'Arrows bend hard towards enemies', {assist: 0.4, seek: 4}],
    ['Upland cap', 'Pick arrows up from further away', {pick: 22}], ['Bastion cap', 'More time to catch and parry', {catchTime: 0.12}],
    ['Stormward hat', 'Stomps knock out everyone around', {stomp: 90}], ['Meridian halo', 'Catch from far, and shots fly back', {reflect: true, catchTime: 0.12, catchReach: 18}]],
  chest: [
    ['Road tunic', '1 more heart', {hearts: 1}], ['Tideline coat', '1 more heart, coins fly to you', {hearts: 1, magnet: 110}],
    ['Vesper plate', '2 more hearts', {hearts: 2}], ['Dawnglass plate', '3 more hearts, dawn heals you fully', {hearts: 3, dawn: true}],
    ['Upland jerkin', '1 more heart', {hearts: 1}], ['Bastion tabard', '1 more heart, troops shoot faster', {hearts: 1, rally: 0.7}],
    ['Stormward mantle', '2 more hearts, blasts back who hurts you', {hearts: 2, thunder: 100}], ['Meridian robe', '3 more hearts, blocks one hit every day', {hearts: 3, shield: true}]],
  pants: [
    ['Road breeches', 'Run a little faster', {run: 1.08}], ['Tideline boots', 'Dodge again sooner', {dodgeWait: 0.2}],
    ['Vesper greaves', 'Your dodge hurts enemies', {ram: 1}], ['Dawnglass greaves', 'Jump three times', {jumps: 1}],
    ['Upland breeches', 'Dodge further', {dodge: 0.06}], ['Bastion boots', 'Run faster', {run: 1.16}],
    ['Stormward boots', 'Dodge twice in the air', {airDodges: 1}], ['Meridian greaves', 'Dodge far, right through enemies, and hurt them', {ram: 2, dodge: 0.08}]],
  gloves: [
    ['Road bracers', '1 more arrow', {arrows: 1}], ['Tideline gloves', '2 more arrows', {arrows: 2}],
    ['Vesper gauntlets', '2 more arrows, a catch gives two', {arrows: 2, catch2: true}], ['Dawnglass gauntlets', '3 more arrows, and they grow back', {arrows: 3, regrow: 4}],
    ['Upland mitts', '1 more arrow', {arrows: 1}], ['Bastion gloves', '2 more arrows', {arrows: 2}],
    ['Stormward gloves', '2 more arrows, missed ones come back', {arrows: 2, recall: true}], ['Meridian gauntlets', '5 more arrows', {arrows: 5}]],
};
// Level 1 gives nothing better than blue (BEST), and blue only from the two far, guarded chests and always from the boss (Arnaud, 2026-12-25: "there is too much loots", "legendary at the end level not as soon as level 1", "we should still have blue rarity for level 1 when we kill boss"). Later levels raise BEST and LUCK.
// LUCK: chance of rare, epic and legendary by day; the rest is common.
const BEST = 1, LUCK = [[0, 0, 0]];
const DROP = {dewcap: 0, tuskling: 0.004, stinger: 0.004, thornboar: 0.015, pebbler: 0.02, stiltwick: 0.01, tough: 0.02, night: 0.3}; // night: the last monster of a night
