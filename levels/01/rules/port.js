// The end of level 1 (Arnaud, 2026-12-25: "the boss could die transforming as a zeppelin port, and a zeppelin is coming to take you to the castle and you see it flying").
// The fallen boss turns into a port: four steps and a deck. A zeppelin comes down from the castle and lets its gangway down. Walk to it and it takes you up (state 'ending'; the film is view/ending/film.js).
// Numbers in rules px and seconds. The view reads PORT, gate and air.
const PORT = {change: 8, from: 0.44, to: 0.72, left: 230, wide: 40, steps: 4, rise: 24, deck: 200, board: 30, calls: 0.6, coming: 11, door: 1.6, going: 43, enter: 1.6, rest: 1.6}; // from, to: the part of the change in which stairs and deck come up; left: how far the first step stands left of the boss; board: the gangway, right of its middle; calls: when in the change the zeppelin sets out; enter: the last seconds of going, when we follow Sella through the castle's door as we came into the level from the title screen; rest: the light and the last of the vibration, before the panel comes
let air = null; // the zeppelin: {t: seconds since it set out, ready: gangway is down, skip: you asked to skip the flight}
const portGrown = () => 1 - boss.crumble / PORT.change, portRise = (k = portGrown()) => { const v = clamp((k - PORT.from) / (PORT.to - PORT.from), 0, 1); return v * v * (3 - 2 * v); };
// The army boards first, by itself (Arnaud, 2026-12-26: "They board the zeppelin automatically and fill it you can see that"): it climbs the port as soon as that stands, waits on the deck on both sides of the way to the gangway, and goes aboard one after the other. Then the way is free for Sella.
// crew: who is aboard or on the gangway: {u, n: the how manyth, x: where on the deck they stood, aside, t: seconds since they set out}. The view knows the way on the ship (view/ending/zeppelin.js).
const CREW = {every: 0.13, horse: 0.45, walk: 7, door: 5.4, most: 8}; // seconds between two of them, and after a horse; metres a second; metres from the middle of the deck to the ship's door; Sella never waits longer than this many seconds
let crew = [];
const berth = u => TROOPS[u.kind].rides ? [70, u.march % 2 ? 0.85 : -0.95] : (i => i % 9 < 7 ? [-20 - i % 9 * 12, i >= 9 ? 0.95 : -1] : [i % 9 === 7 ? 19 : 32, i >= 9 ? 0.95 : -1])(u.march - march.rider); // px beside the gangway, metres in front of the middle of the deck
const wayAboard = c => Math.abs(c.x - gate.x) * 0.05 + CREW.door, docked = () => air?.t > PORT.coming + PORT.door - 0.3;
const boarded = () => !units.some(u => u.march !== undefined) && crew.every(c => c.t * CREW.walk > wayAboard(c)) && (!mate || mate.free === null || mate.aboard > GUEST.gangway);
// The musician comes along (Arnaud, 2026-12-27: "they should take zeppelin from ground floor"). Once they have played their first notes they run up the port, play on the deck, and are the first to go aboard. mate.aboard: seconds since they set foot on the gangway. The view knows the way on the ship (view/ending/zeppelin.js).
const GUEST = {plays: 5, hurry: 1.6, most: 11, speed: 48, late: 90, x: 48, back: -1.35, front: 0.75, walk: 3, gangway: 2.6, settles: 6.88, up: 0.9}; // seconds they play where they were freed, and when the zeppelin waits already; how many seconds after that it waits for them; px a second, and when the zeppelin waits already; px beside the gangway; metres behind the road where they were freed, and in front of the soldiers on the deck; metres a second on the gangway and aboard (as in crew.js); seconds until they are over the gangway, and at their place; seconds to get up from their seat or to sit down on it: they stand still meanwhile (Arnaud, 2026-12-30: "musician didnt animate himself walking in zeppelin??", they set off while they still sat)
LEVEL.guest = dt => {
  const runs = on => { if (on && mate.sits && mate.walk > 0) on = false; /* down first, then up again */ mate.sits = !on; mateRuns(dt, on, GUEST.up); return mate.walk === 1; }; mate.way ??= 0;
  if (state === 'ending' && mate.aboard === undefined) { mate.aboard = 99; mate.from = gate.x + GUEST.x; mate.walk = 0; } // the ship leaves: whoever was freed at the last moment is with them all the same
  if (mate.aboard !== undefined) { mate.aboard += dt; mate.way += mate.aboard < GUEST.settles ? GUEST.walk * dt : 0; runs(mate.aboard < GUEST.settles); return; }
  const far = gate.x + GUEST.x - mate.x, goes = gate.firm && mate.free > (docked() ? GUEST.hurry : GUEST.plays) && Math.abs(far) > 1, boards = docked() && Math.abs(far) <= 1; mate.face = boards ? -1 : 1; const up = runs(goes || boards);
  if (goes && up) { const v = Math.min(Math.abs(far), (docked() ? GUEST.late : GUEST.speed) * dt); mate.x += Math.sign(far) * v; mate.way += v * 0.05; }
  mate.z = GUEST.back + (GUEST.front - GUEST.back) * clamp(1 - (Math.abs(far) - 20) / 90, 0, 1);
  mate.y = mateHigh(goes && up);
  if (boards && up) { mate.aboard = 0; mate.from = mate.x; }
};
LEVEL.guestComes = () => state === 'play' && mate.free < GUEST.most && !(mate.aboard > GUEST.gangway); // freed only now: the zeppelin waits until they are over the gangway
LEVEL.marches = (u, dt) => {
  if (!gate.firm) return false; const [dx, aside] = berth(u), x = gate.x + dx; u.aside = aside; if (u.x < gate.foot - 10) u.lined = true;
  if (docked() && Math.abs(u.x - x) < 4 && u.march === march.through && now >= (march.next || 0)) { march.through++; march.next = now + (TROOPS[u.kind].rides ? CREW.horse : CREW.every); units.splice(units.indexOf(u), 1); crew.push({u, n: u.march, x: u.x, aside, t: 0}); tone(300 + 20 * (u.march % 5), 210, 0.05, 'triangle', 0.03); return true; }
  walkMarch(u, u.lined ? x : gate.foot - MARCH.wait - u.back, dt, MARCH.hurry, Math.sign(gate.x - x) || 1); return true;
};
function stepCrew(dt) { for (const c of crew) c.t += dt; }
function makePort() {
  const x0 = boss.x - PORT.left, P = PORT, steps = [...Array(P.steps + 1)].map((_, i) => ({x: x0 + i * P.wide, y: GROUND_Y, high: (i + 1) * P.rise, w: i < P.steps ? P.wide : P.deck, h: 12, stair: true, solid: true}));
  air = null; crew = []; gate = {x: boss.x + P.board, y: GROUND_Y - (P.steps + 1) * P.rise, steps, foot: x0, up: false, lift: false, open: false};
}
// Stairs and deck come up out of the ground and carry whoever stands there.
function stepPort(dt) {
  stepCrew(dt);
  const r = portRise(); if (globe?.storm) globe.storm = Math.max(0, globe.storm - dt * 0.6); // the wind of the fight dies down
  if (r > 0 && !gate.up) { gate.up = true; buildLand(); }
  if (gate.up && !gate.firm) {
    for (const s of gate.steps) s.y = GROUND_Y - s.high * r;
    const s = gate.steps.find(s => p.x > s.x - 5 && p.x < s.x + s.w + 5); if (s && p.y >= s.y - 0.5) { p.y = s.y; p.vy = Math.min(0, p.vy); p.ground = p.vy === 0; p.on = s; }
    if (r === 1) gate.firm = true;
  }
  if (portGrown() >= PORT.calls) { air ||= {t: 0, ready: false, skip: false, entered: false}; air.t += dt; }
  if (air && !air.ready && air.t > PORT.coming + PORT.door && (boarded() || air.t > PORT.coming + PORT.door + CREW.most && !(mate && mate.free < GUEST.most && mate.free !== null))) air.ready = gate.open = true;
  if (leavesNow()) { state = 'ending'; ending = 0; air.from = p.x; p.vx = p.vy = 0; held.clear(); }
}
// The flight. Any key for jumping, paying or shooting goes straight to the castle's door.
function stepFlight(dt) {
  now += dt; ending += dt; air.t += dt; stepCrew(dt); const door = PORT.going - PORT.enter; if (air.skip) ending = Math.max(ending, door);
  if (ending >= door && !air.entered) { air.entered = true; window.throughPortal?.(); window.feel?.('enter'); }
  if (ending >= PORT.going + (window.upAtOnce ? 0 : PORT.rest) /* the next floor begins in this white; without it the picture opens once more, behind the panel */ && state === 'ending') { state = 'won'; won(); }
}
LEVEL.skip = () => { if (state === 'ending' && ending > 1.5) air.skip = true; };
addEventListener('keydown', e => { if (!team && !e.repeat /* E is still held from boarding */ && /^(KeyW|KeyE|Space|Enter|Escape|Arrow\w+)$/.test(e.code)) LEVEL.skip(); }); // two players: the key goes to both computers first (core/coop)
