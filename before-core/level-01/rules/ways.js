// The travel portals (Arnaud, 2026-12-25): "a portal to teleport quickly", then "only have 2 portals one at the beginning and one at the end just before the last wall", and "the portal could actually display the base camp".
// One beside the hall, one behind the outermost wall that stands. It stands by itself soon after the first wall that extends the city (Arnaud, 2026-12-25: "when you build you first wall to extend it should auto construct"). You pay a coin, step in, and come out of the other one; each shows what is at the other end (view/ways.js).
// The outer one follows the last wall outwards and back, like the Eye. Only you and the soldiers who follow you travel: builders walk, so a far wall stays a risk.
const WAY = {home: 108, at: {1740: 1486, 2520: 2350, 3800: 3612, 4740: 4470}, after: 1.6, trip: 1, go: 1, back: 0.6, moves: 0.7}; // at: wall -> place behind it. after: seconds from the new wall to the portal
let way = null, trip = null; // way: {x: where the outer one stands, age, moved: seconds since it came there, gone: seconds it has been leaving}. trip: {from, to, mode: 'go' | 'back', t}
function resetWays() { way = trip = null; }
const wayGoal = () => WAY.at[front(1)] ?? null;
const wayOpen = () => !!way && way.x === wayGoal() && way.moved > 1.2 && way.gone === 0;
function openWay() { way = {x: wayGoal(), age: 0, moved: 0, gone: 0}; sfx.build(); chord([392, 523, 659, 988]); burst(way.x, 262, ['#ffe9a8', '#ffd766', '#9ff0dc'], 26, 150); }
function waySpots(add) {
  if (wayOpen()) for (const [from, to] of [[WAY.home, way.x], [way.x, WAY.home]]) add(from, 'Travel portal', WAY.trip, () => startTrip(from, to), {reach: 28, first: 6});
}
function stepWay(dt) {
  if (!way) { if (wayGoal() && town.build <= 0 && town.walls.find(w => w.x === front(1)).age > WAY.after) openWay(); return; } way.age += dt; way.moved += dt; const goal = wayGoal(); if (way.x === goal) { way.gone = 0; return; }
  way.gone += dt; if (way.gone > WAY.moves && goal) { way.x = goal; way.moved = way.gone = 0; }
}
function startTrip(from, to) { trip = {from, to, mode: 'go', t: 0}; held.clear(); p.vx = 0; sfx.dawn(); }
// The world stands still while you step through.
function stepTrip(dt) {
  const o = trip; o.t += dt;
  if (o.mode === 'back') { if (o.t >= WAY.back) trip = null; return; } if (o.t < WAY.go) return;
  p.x = o.to; p.y = GROUND_Y; p.vx = p.vy = 0; p.safe = 1.2; p.on = null; p.ground = true; cam = p.x + p.face * 46 - VIEW.w / 2;
  units.filter(u => u.follow && Math.abs(u.x - o.from) < 420).forEach((u, i) => { u.x = o.to + (i % 2 ? 1 : -1) * (16 + (i >> 1) * 13); u.y = GROUND_Y; u.lift = 0; u.mode = 'stand'; });
  burst(o.to, 280, ['#ffe9a8', '#fff', '#9ff0dc'], 22, 130); sfx.dawn(); o.mode = 'back'; o.t = 0;
}
const tripVeil = () => trip.mode === 'go' ? clamp((trip.t - 0.66) / 0.3, 0, 1) : clamp(1 - trip.t / WAY.back * 1.3, 0, 1); // how much light covers the picture
