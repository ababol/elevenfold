// The guide's tips, for LEVEL 1 ONLY. Levels 2 to 12 load only boss-hints.js. Runs after the other rules and only reads them.
// stand: where the player has to stand, if not there. side: 1 = the guide hangs to the right of it, -1 to the left, else on the side the player comes from. up, beside: metres it hangs above it and next to it.
// say: one short line. at: the place it points at (rules px). high: metres above the ground it points at. done: the player did it. need: from when on the tip makes sense.
// On a phone Sella shoots by herself (25 December), so that tip is left out there; walking needs no sign on phone or controller.
// keys: signs to draw before the line, as the key the player really has (keyName). padKeys: the same on a controller, R = the right stick.
const kips = () => units.filter(u => u.kind === 'kip').length + waitingAt(SHOPS[0].x), farmHands = () => folk.filter(f => f.job === 'farmer').length + farms.reduce((n, f) => n + waitingAt(f.x), 0) + folk.filter(f => f.task && farms.some(q => q.x === f.task.x)).length;
const nextLine_ = () => { const n = town.walls.length; return n < LINES.length && LINES[n] < (nextRift()?.x ?? 1e9) ? LINES[n] : null; }, firstFarm = () => farmPlots()[0] ?? farms[0]?.x ?? FARMS[0], daylight = () => clock.part === 'day' ? TUNE.day - clock.t : 0;
// Several places will do: the one closest to Sella (Arnaud, 27 December 2026: "it should show the closest one"). It stays with a place until another is clearly closer, so that the guide doesn't fly to and fro between two.
const CLEARLY = 120, pointed = {}, closest = (what, places) => { const far = x => Math.abs(x - p.x), best = places.reduce((a, b) => a === undefined || far(b) < far(a) ? b : a, undefined), last = pointed[what]; return pointed[what] = places.includes(last) && far(last) - far(best) < CLEARLY ? last : best; }; // CLEARLY: rules px
// No tip about the knights, on foot or mounted: the player finds them (Arnaud, 27 December 2026).
const TIPS = [
  {id: 'walk', say: 'Follow me', keys: ['KeyA', 'KeyD'], at: firstFarm, done: () => Math.abs(p.x - firstFarm()) < 90 || clock.day > 1},
  {id: 'farmer', say: 'Hire a farmer to work here', at: () => closest('farmer', farms.map(f => f.x)), cost: () => TUNE.farmer, need: () => farms.length > 0, done: () => farmHands() > 0},
  {id: 'camp', say: 'Invite villagers. They take the jobs', up: 2.7, at: () => camp.guests.length ? campSpot(camp.guests[0]) : CAMP, cost: () => TUNE.invite, need: () => camp.guests.length > 0 && daylight() > 14, done: () => people() >= 5},
  {id: 'archers', say: 'Hire two archers. They guard your wall', at: () => SHOPS[0].x, cost: () => TROOPS.kip.cost, done: () => kips() >= 2},
  {id: 'wall', say: 'Build your next wall here', at: nextLine_, cost: () => TUNE.extend[town.walls.length], need: () => nextLine_() !== null && daylight() > 14, done: () => town.walls.length > 1 || jobs.some(j => /^line/.test(j.key))},
  {id: 'farm', say: 'New land! Build a farm for more coins', up: 2.9, at: () => closest('farm', farmPlots().filter(x => !jobAt('farm' + x))), cost: () => TUNE.farm, need: () => town.walls.length > 1 && farmPlots().length > 0 && daylight() > 10, done: () => farms.length > 1 || jobs.some(j => /^farm/.test(j.key))},
  {id: 'hall', say: 'Raise your town. It unlocks stronger walls', at: () => 20, cost: () => STAGES[1].cost, need: () => town.walls.length > 1 && run.coins >= STAGES[1].cost, done: () => town.stage > 0 || !!jobAt('hall')},
  {id: 'portal', say: 'A portal blocks the road. Pay the Eye', at: () => orb.x, stand: () => orb.x + EYE.stand, high: 7.7, side: 1, up: .5, cost: () => EYE.cost, need: () => !!nextRift() && orbSees(nextRift().x) && orbReady() && clock.part === 'day', done: () => rifts.some(r => !r.open)},
  {id: 'way', say: 'Tired of walking? This door takes you home', at: () => way?.x, need: () => wayOpen() && Math.abs(p.x - way.x) < 500, done: () => !!trip},
  {id: 'boss', say: 'Ready? Pay the Eye to wake the boss', at: () => orb.x, stand: () => orb.x + EYE.stand, high: 7.7, side: 1, up: .5, cost: () => EYE.cost, need: () => !nextRift() && town.walls.length === LINES.length && orbReady() && !underAttack(), done: () => awake() || !!gate},
];
// Help that comes when it is needed, before the list above. once: only until the player has done it one time.
const HELPS_ = [
  {id: 'shoot', once: true, say: 'Shoot', keys: ['ArrowLeft', 'ArrowUp', 'ArrowRight'], padKeys: ['R'], at: () => tipFoe()?.x, high: 1.2, need: () => !!tipFoe() && tipDevice() !== 'touch', done: () => stats.kills > 0},
  {id: 'night', once: true, say: 'Night is coming. Get behind your wall', warn: true, at: () => front(1), high: 2.5, need: () => clock.part !== 'night' && (clock.part === 'dusk' || daylight() < 10) && clock.day < 3 && p.x > front(1) + 10, done: () => p.x < front(1) - 5},
  {id: 'eye', once: true, say: 'Pay the Eye. It burns the monsters', warn: true, at: () => orb.x, stand: () => orb.x + EYE.stand, high: 7.7, side: 1, up: .5, cost: () => EYE.cost, need: () => clock.part === 'night' && run.coins >= EYE.cost && orbReady() && orbGoal() === 'foe' && mobs.filter(m => orbSees(m.x)).length > 2, done: () => orb.on === 'foe' || orb.beams > 0},
  {id: 'rebuild', once: true, say: 'Your wall fell. One coin rebuilds it', at: () => closest('rebuild', town.walls.filter(w => w.hp <= 0 && !jobAt('rebuild' + w.x)).map(w => w.x)), cost: () => TUNE.rebuild, need: () => clock.part === 'day' && town.walls.some(w => w.hp <= 0 && !jobAt('rebuild' + w.x)) && builders().length > 0, done: () => jobs.some(j => /^rebuild/.test(j.key))},
  {id: 'heal', once: true, say: 'Hurt? The priest heals you', at: () => PRIEST.x, cost: () => TUNE.heal, need: () => typeof PRIEST !== 'undefined' && p.hp <= 2 && clock.part === 'day' && run.coins >= TUNE.heal, done: () => p.hp > 2},
];
const tipDevice = () => globalThis.document?.documentElement.dataset.controls || 'keys'; // 'keys', 'pad' or 'touch'
const tipFoe = () => mobs.filter(m => Math.abs(m.x - p.x) < (tip?.id === 'shoot' ? 330 : 230) && m.hp > 0).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0];
// Every tip is shown once, ever (Arnaud, 26 December 2026: "make sure you display those tip once, only on level 1"). What was shown for three seconds, or done, is kept in the browser by boss-hints.js (keepTip, tipsSaid), which is loaded before this file.
// So after a restart the guide goes on where it stopped. Within one game a tip stays, or comes back after a monster, until the player has done it.
let tipSeen = new Set(tipsSaid), tip = null, tipFor = 0, tipLast = 0, tipRun = null; for (const t of [...TIPS, ...HELPS_]) t.over = () => tipSeen.has(t.id);
// What the guide shows now, or null: nothing to say. Called every step or picture. It stays with a tip while you pay for it, and at least two seconds, so it never jumps to and fro.
let tipAt = -9; const listed = t => TIPS.includes(t) || t.once, wants = t => !t.need || t.need();
function nextTip() {
  if (run !== tipRun) { tipRun = run; tipSeen = new Set(tipsSaid); tip = null; } // a new game
  const boss_ = bossHint(); if (boss_) return tip = boss_; if (tip?.boss) tip = null; if (gate) return tip = null; /* the boss falls, the zeppelin comes: nothing in the way */ // the one line about the boss, only for a player who hasn't hit it for 25 seconds
  if (tip) { tipFor += Math.max(0, Math.min(now - tipLast, 0.5)); if (tipFor > 3) keepTip(tip.id); } tipLast = now;
  for (const t of [...TIPS, ...HELPS_]) if (listed(t) && !tipSeen.has(t.id) && (wants(t) || tip === t) && t.done()) { tipSeen.add(t.id); keepTip(t.id); }
  const open = t => t && !(listed(t) && tipSeen.has(t.id)) && t.at() !== null && t.at() !== undefined;
  if (open(tip) && tip.cost && pay && Math.abs(pay.x - (tip.stand || tip.at)()) < 45) return tip; if (open(tip) && !tip.done() && now - tipAt < 2) return tip;
  const goal = awake() ? t => false : t => (clock.part === 'day' || t.id === 'boss') && wants(t) && open(t), /* by night only the boss, once nothing attacks any more */ found = HELPS_.find(t => t.need() && open(t) && !t.done()) || TIPS.find(goal) || null; // one that can't be done yet doesn't hold up the next
  if (found !== tip) { tip = found; tipAt = now; tipFor = 0; } return tip;
}
// In the developer menu: see both again.
HELPS.push({id: 'tips', name: 'Show the tips again', act: () => { forgetTips(); tipRun = null; }});
JUMPS.push({group: 'Places', id: 'opening', name: 'The opening shot', day: 1, town: 0, x: 30, more: () => window.showOpening?.()});
// The goal on the pause screen (core/goal.js): one sentence, what to do now.
function goalLine() {
  const n = town.walls.filter(w => w.hp > 0).length; if (state === 'ending' || state === 'won') return ''; if (gate && locked()) return goalText(); if (gate) return gate.open ? 'Board the zeppelin' : 'A zeppelin is coming for you'; if (awake()) return 'Beat the guardian of the castle';
  if (underAttack()) return 'Hold your wall until morning'; if (n < town.walls.length) return 'Rebuild your wall'; if (nextRift() && nextLine_() === null) return 'Burn the monster portal shut with the Eye';
  if (n < LINES.length) return 'Build a wall in every garden'; return 'Wake the guardian with the Eye';
}
