// Everything worth tuning. Distances are pixels in a 640x360 view, times are seconds.
// Shared by all levels. What belongs to one level (its places, monsters, nights, loot and boss) is in that level's rules/level.js, which is read right after this file and may change any number here: Object.assign(TUNE, {...}).
// The level runs to the right only (Arnaud, 2026-12-23). x = 0 is the town hall, with a small yard behind it that ends at a cliff.
const TUNE = {
  runSpeed: 150, sprint: 235, sprintAfter: 0.9, runAccel: 1800, airAccel: 1300, gravity: 900, maxFall: 430,
  jump: 384, doubleJump: 345, jumpCut: 150, coyote: 0.09, jumpBuffer: 0.1,
  doubleTap: 0.24, dodgeSpeed: 340, dodgeTime: 0.17, dodgeSafe: 0.22, dodgeCooldown: 0.4,
  catchTime: 0.2, catchMiss: 0.3, catchReach: 30,
  hearts: 4, arrows: 5, most: {hearts: 10, arrows: 15}, /* with all gear and all that was bought on the way up (Arnaud, 2026-12-30: "mayeb limit the number of heart to 10 or something") */ arrowSpeed: 520, diagonalWait: 0.05, assistAngle: 0.3, assistRange: 260, assistTurn: 1.5,
  stun: 1.3,
  day: 70, dusk: 8, spawnOver: 28, nightMin: 3, nightMax: 75, // a night ends once its wave is beaten, or after this long
  huntAfter: 2.5, huntEvery: 0.75, huntMost: 22, huntSpeed: 1.9, rush: 330, // rush: how fast attackers cross the land while you can't see them.
  // nobody survives outside the walls at night (Arnaud, 2026-12-23): fast hunters keep coming until you are back inside
  bagsMax: 5, bagLife: 70, // loot on the ground: at most this many pieces, and each for this long
  coinFly: 0.22, // seconds a coin takes from your hand to its slot
  hold: 0.45, // seconds E is held before the eye steps back
  leave: 0.9, // seconds E is held at the way out before the level is left
  startCoins: 13, heal: 2, // what the priest asks for one heart
  // The economy runs on people: farms pay, enemies hardly do. four wait at the camp when the game starts; after that at most campDay new ones walk in each day, newcomer seconds apart, while fewer than campFolk wait there (Arnaud, 2026-12-25: "it should not refill as fast as right now, maybe 2 max a day")
  startFolk: 2, hallRoom: 6, campFolk: 4, campMost: 5, newcomer: 14, campDay: 2, invite: 1, builder: 2, farmer: 2, farmHands: 3, cropTime: 9, // one coin per crop
  // The army by day (Arnaud, 2026-12-23): guards for whoever works outside the walls, hunters for the animals. back: they are home this long before dusk.
  duty: {guards: 2, hunters: 3, back: 14, far: 1500}, animals: 7, animalEvery: 5, // animals: how many live in the garden at a time, and how many seconds until the next one comes (2026-12-25: "slightly more", was 5 and 7)
  // Families: couples go home at night, a child is born now and then, grows up in days and can then be given a job. births 0 until the models are approved.
  waitMost: 4, // so many people you can pay for in advance at one place
  family: {births: 1, chance: 0.6, teen: 2, adult: 4, most: 4},
  beat: 1.5, // blows a second of a builder's hammer or axe
  flee: {sees: 270, clear: 330, idle: 150, guarded: 80, holds: 110, back: 150, speed: 225, calm: 1}, // people without a weapon run from a monster this close, and come back once none is that close to their way. idle: from one that has not noticed anybody. guarded: with you or a soldier beside them. holds: a guarded builder hammers on until one is this close, and waits for it `back` pixels behind the place
  carry: {farmer: 6, other: 12, meet: 44}, // how many coins someone can carry until you meet, and how close that is
  tree: 0, wood: 2, regrow: 3, mend: 0.8,
  riftCoins: 10, riftCalls: 2.4, riftSees: 260, riftCrowd: 6, // riftSees: an open portal sends out more monsters while you are this close (it was 340 until 2026-12-28, as far as the next wall stands from it: guarding its builders called one monster after the other), riftCrowd: until so many are there
  // how many full beams of the Eye close it (Arnaud, 2026-12-25). It never heals, and while it is hurt it calls a guard every few seconds: the army has to hold them
  extend: [0, 3, 3, 3, 3], tower: 4, farm: 5, inTower: {dmg: 2, wait: 0.75}, palisade: 64, rebuild: 1, rebuildTime: 5, arrowStays: 15, arrowHome: 6, // a broken wall costs this many coins to stand again; seconds after which an arrow that is still out flies back to you, and at most how long it flies
 
  strays: 3, // lone enemies between the town and each rift by day: early coins
  wallSight: 240, sight: 330, roamSight: 270, aside: 440, stays: 460, march: 140, // enemies see you from this far, and hurry across empty land. stays: with an open portal this close to the front wall the archers stay behind it when you go out (Arnaud, 2026-12-30). aside: so far from a wall that is being built the monsters that live there wait: behind their portal
  nightMore: 1.2, // every night this many times the plan in NIGHT (Arnaud, 2026-12-23: "a bit higher", then "much more enemy, and you have to back up")
  raidsAt: [42, 42], crowd: 28, crowdAll: 48,   // raids by daylight: one on days 1 to 3, then two a day. No more than `crowd` attackers walk at once, the others wait their turn
};
// The Eye on the last wall (Arnaud, 2026-12-25): coins for a beam, how far it sees, seconds to charge, to burn and to rest, what a monster under the beam loses, and how long it needs to wake the house in the snow.
const EYE = {cost: 3, reach: 480, charge: 1.2, burn: 3, rest: 7, dmg: 2, power: 6, elite: 0.75, ring: 90, wake: 4.5, knocks: [0.24, 0.5, 0.76, 1], shows: 2, high: 150, moves: 1.2, stand: -40};
const noise = (x, y = 0, s = 0) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
const VIEW = {w: 640, h: 360}, GROUND_Y = 312;

// The base has four levels. Raising the town hall (cost) lifts the hall and the houses, makes room for more people (home = people per house)
// and unlocks the wall and tower of that level, plus one building that sells a new kind of troop (SHOPS).
// Walls (wallCost) and towers (towerCost) are raised one by one, up to the level of the base; the long wall behind the town follows the wall of its part.
const STAGES = [
  {id: 'camp', name: 'camp', walls: 'palisades', tower: 'watchtower', cost: 0, wallCost: 0, towerCost: 0, wall: 26, hall: 26, home: 3, top: 0, deck: 46, seats: 1, range: 90},
  {id: 'timber', name: 'timber town', walls: 'timber walls', tower: 'timber tower', cost: 8, wallCost: 3, towerCost: 3, wall: 56, hall: 38, home: 5, top: 74, deck: 54, seats: 2, range: 120},
  {id: 'stone', name: 'stone town', walls: 'stone walls', tower: 'stone tower', cost: 14, wallCost: 4, towerCost: 4, wall: 100, hall: 52, home: 7, top: 76, deck: 62, seats: 3, range: 130},
  {id: 'citadel', name: 'citadel', walls: 'citadel walls', tower: 'citadel tower', cost: 24, wallCost: 6, towerCost: 6, wall: 170, hall: 74, home: 9, top: 82, deck: 66, seats: 4, range: 150},
]; // deck and seats: how high the archers of a tower stand, and how many fit
const TROOPS = {
  // Tougher and a bit faster since 2026-12-30 (Arnaud: "archer seem really weak and knight (not mounted) too strong"): it had 3 lives, shot every 1.6 s and never healed before dawn. rest: seconds without a blow until 1 life comes back.
  kip: {name: 'an archer', cost: 2, people: 1, range: 220, wait: 1.35, dmg: 1, hp: 5, speed: 245, seat: 1, rest: 5},
  // Fights up close (Arnaud, 2026-12-23: a knight in place of the longbow). Holds the ground behind the front wall and steps out as far as `guard` to meet enemies. The shield stops arrows from the front.
  knight: {name: 'a knight', cost: 4, people: 1, melee: true, range: 30, guard: 170, wait: 1, dmg: 2, hp: 5, speed: 215, tired: 1, rest: 6}, // less health and a later retreat since 2026-12-25 (Arnaud: "they should die a bit more easily"); a blow of a big monster takes 2 (hurtUnit). tired: with this much health left a knight steps back behind the wall, and gets 1 back every `rest` seconds; when the wall itself is attacked it strikes from behind it, half as hard. Weaker since 2026-12-30: it had 6 lives, a blow every 0.8 s and a rest of 4
  rider: {name: 'a mounted knight', cost: 12, people: 1, melee: true, rides: true, range: 30, guard: 0, wait: 0.7, dmg: 2, hp: 10, speed: 190, tired: 1, rest: 9}, // Weaker since 2026-12-30 (Arnaud: "mounted knight seem a bit too strong?"): it had a pause of 0.5 s, rode back with 2 lives left, and healed in the middle of a fight. wait, dmg: its normal blows. How it fights and charges: RIDER in rules/siege.js
};

// Animals of the garden, hunted by day (Arnaud, 2026-12-23). scare: how close anybody may come before it runs. top: how high an arrow may fly over the ground and still hit (Arnaud, 2026-12-25: "i have trouble killing rabbit": a level shot leaves the bow at 20 and passed over every hare nearer than 200 px).
const BEASTS = {
  hare: {hp: 1, hw: 13, h: 12, top: 32, walk: 11, run: 92, scare: 92, coins: 1},
  deer: {hp: 2, hw: 16, h: 30, top: 38, walk: 18, run: 130, scare: 125, coins: 3},
};
const TOUGH = {hp: 2, speed: 1.12, coins: 2, from: 3, chance: 0.1}; // violet ones, from night 3, more each night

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

// The order of the floors (Arnaud, 2026-12-28: "i like the reorg of level otherwise"): the levels by their number, from the ground up. This is the only place that says it; tools/build.js reads it here too, and server/saves/api/_game.js has a copy.
// LEVEL.number says what a level is: its saved games, its musician, its elite. It never changes. Where it stands may change, and only these ask for that: the name players read, the next page, the musicians you have already met, the menu's song, loot (BEST and LUCK, by hand).
// 13 is The Sleeping Hills (levels/sky). 4, The Hanging Sawmill, was taken out; only its musician stays.
const TOWER = [1, 2, 13, 3, 5, 7, 6, 8, 11, 10, 9, 12], ELSEWHERE = {13: 4}; // ELSEWHERE: level: whose musician waits there. Old Ivo and his hand drums (4) moved from the sawmill to the hills. Everybody else has the number of their level
const placeOf = (n = LEVEL.number) => TOWER.indexOf(n) + 1 || n; // 1 = the ground
const mateOf = (n = LEVEL.number) => ELSEWHERE[n] || n;
