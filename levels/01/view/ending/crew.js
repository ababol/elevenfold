// Where the soldiers walk and stand on the zeppelin (Arnaud, 2026-12-26: they "fill it you can see that"). Measured on Astra's model: the floor lies at 3.4 m in the middle and rises to both ends; outside the cabin a deck runs along each side, open to the sky.
// Metres of the ship: nose to +z, the door on its -x side. Free for Sella: the door, the middle aisle and the tip of the prow.
// [x, z, where they look: 0 = ahead, 1 = over the rail]. HORSES: on the decks beside the cabin, where everybody sees them. SPOTS: prow and stern in turn, so that a small army doesn't stand in one heap. BESIDE: where a horse would stand.
const HORSES = [[-2.78, 2.55, 0], [2.78, 2.45, 0]], BESIDE = [[[-2.72, 2.7, 0.9], [-2.72, 1.4, 1.1], [-2.72, 3.8, 0.7]], [[2.72, 2.4, 0.8], [2.72, 1.2, 1], [2.72, 3.7, 0.9]]];
const SPOTS = [[-2.35, 5.1, 0.6], [2.35, 5.2, 0.5], [-2.3, -3.5, 1.2], [2.3, -3.6, 1.1], [-1.5, 7.3, 0.25], [1.5, 7.2, 0.3], [-2.35, 5.75, 0.9], [2.38, 5.85, 0.8], [-2.25, -4.3, 0.9], [2.25, -4.35, 1.4], [-2.2, 6.75, 0.4], [2.2, 6.65, 0.5], [-2.35, -2.8, 1], [2.35, -2.85, 0.8], [-2.15, -5, 1.5], [2.2, -5.05, 1.2], [-1.75, -5.65, 1.9], [1.8, -5.65, 1.7]];
// The musician plays where they are seen behind Sella when she stands at the prow, turned to the eye there: [x, z, yaw], no soldier within ROOM metres.
export const GUEST = {spot: [1.95, 7.5, -0.95], walk: 3, aside: 0.75}; const ROOM = 1.2; // walk: metres a second on the gangway and aboard, aside: where they come from, in front of the soldiers (GUEST.front in rules/port.js)
// The musicians of the other levels, once they are free: they came down with the ship and play on its decks, big instruments where the deck is wide. [x, z, yaw]
export const BAND = {2: [-2.3, -3.5, -1.3], 3: [2.65, 4.75, 1.1], 4: [-1.95, -4.9, -1.6], 5: [-2.5, 5.3, -1.2], 6: [1.95, -5.3, 1.7], 7: [-2.8, 3.4, -1.1], 8: [2.4, 6.1, 0.5], 9: [2.2, -3.9, 1.4], 10: [-2.1, 6.55, -1], 11: [-1.75, 7.8, -0.7], 12: [-2.8, 1.75, -1.2]};
// Inside, between the door, which stays free for Sella, and the flower beds: for soldiers who find no place outside any more.
const HALL = [-1.8, 1.8, -0.75, 0.75].flatMap(x => [1.9, 0.9, -0.1, -1.1].map(z => [x, z, 0.4])).filter(([x, z]) => Math.hypot(x + 2.4, z + 0.65) > 1.6), HALL_HORSES = [[-1.2, 0.7, 0], [1.2, 0.7, 0]];
/** who: the musicians on board (keys of BAND); gives the places left for the soldiers: {horses, foot} */
export function left(who = [], riders = march?.rider || 0) {
  const taken = [GUEST.spot, ...who.map(n => BAND[n])], free = (room, [x, z]) => taken.every(q => Math.hypot(x - q[0], z - q[1]) > room), horses = HORSES.map((h, i) => free(1.5, h) ? h : HALL_HORSES[i]), inside = horses.slice(0, riders).some(h => HALL_HORSES.includes(h));
  return {horses, foot: [...BESIDE.slice(riders).flat(), ...SPOTS].filter(q => free(ROOM, q)).concat(inside ? HALL.filter(q => HALL_HORSES.every(h => Math.abs(q[0] - h[0]) > 0.5 || Math.abs(q[1] - h[1]) > 1.2)) : HALL)};
}
const WALK = 7, INSIDE = 4.2, AISLE = 1.95; // metres a second on the gangway and aboard
export const lift = z => z > 7.6 ? 3.8 : z > 5.9 ? 3.6 : z > 4.7 ? 3.48 : z > -3 ? 3.4 : z > -3.8 ? 3.5 : z > -5 ? 3.6 : 3.7;
// The way as a list of points, and how far along it somebody is.
function along(points, far) {
  for (let i = 1; i < points.length; i++) { const [a, b] = [points[i - 1], points[i]], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (far <= d) return {x: a[0] + (b[0] - a[0]) * far / d, z: a[1] + (b[1] - a[1]) * far / d, yaw: Math.atan2(b[0] - a[0], b[1] - a[1]), walks: true, left: 0}; far -= d; }
  const e = points.at(-1); return {x: e[0], z: e[1], walks: false, left: far};
}
/** c: one of the crew (rules/port.js); middle and from: metres where the gangway begins and where they stood, both from the boss; free: left(); gives a place in the port's frame ('world') or in the ship's own ('ship') */
export function onTheWay(c, middle, from, door, dock, free = left()) {
  const pace = c.guest ? GUEST.walk : WALK, far = c.t * pace, quay = along([[from, c.aside], [middle, c.aside * 0.25], [middle, dock.z - door[0]]], far); if (quay.walks) return {on: 'world', x: quay.x, y: 6, z: quay.z, yaw: quay.yaw, walks: true, run: far};
  const riders = march?.rider || 0, horse = !c.guest && c.u.kind === 'rider', [x, z, out] = c.guest ? [...GUEST.spot.slice(0, 2), 0] : horse ? free.horses[c.n % free.horses.length] : free.foot[(c.n - riders) % free.foot.length], side = Math.sign(x), lane = horse ? x : AISLE * side, on = quay.left / pace * (c.guest ? pace : INSIDE);
  const s = along([[door[0], door[2]], [-AISLE, 0.1], ...(side > 0 ? [[AISLE, 0.1]] : []), [lane, z], [x, z]].filter((q, i, l) => !i || Math.hypot(q[0] - l[i - 1][0], q[1] - l[i - 1][1]) > 0.01), on);
  return {on: 'ship', x: s.x, y: lift(s.z), z: s.z, yaw: s.walks ? s.yaw : c.guest ? GUEST.spot[2] : side * out * Math.PI / 2, walks: s.walks, run: far};
}
