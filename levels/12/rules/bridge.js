// Level 12: the shape of the bridge. It rises between two star bowls and dips at every bowl and wall line; in the town and at the camp it is level. Read after orbit.js.
// The rules and the picture (view/world.js) ask the same function, so feet, arrows and coins are where you see them.
const RISE = 8.4, CAMP_END = [1080, 1480]; // how much higher the middle is, in pixels; the wide square of the camp and the merchant
const PIECES = (() => {
  const stops = [...new Set([-1180, -700, ...LINES, ...LEVEL.rings.map(g => g.x), ...CAMP_END, 5920 + 440])].sort((a, b) => a - b), out = [];
  for (let i = 0; i < stops.length - 1; i++) { const a = stops[i], b = stops[i + 1], n = Math.max(1, Math.round((b - a) / 240)), camp = a >= CAMP_END[0] && b <= CAMP_END[1]; for (let k = 0; k < n; k++) out.push({a: a + (b - a) * k / n, b: a + (b - a) * (k + 1) / n, camp, line: LINES.findIndex(l => b <= l)}); }
  return out;
})();
let decks = LINES.map((x, i) => i ? 0 : 1); // for each wall: how far the wide square behind it has come up, 0 to 1. A new wall lifts it into place, level and broad enough for houses
const deckAt = q => q.camp ? 1 : q.line < 0 ? 0 : decks[q.line];
const pieceAt = x => { let lo = 0, hi = PIECES.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (PIECES[m].b < x) lo = m + 1; else hi = m; } return PIECES[lo]; };
const hump = k => RISE * (0.5 - 0.5 * Math.cos(k * 2 * Math.PI));
LEVEL.floor = x => {
  if (other?.globe) return GROUND_Y - hump((x - BOWLS[0]) / 270); // the little planet: a ring of three bowls
  const q = pieceAt(x), flat = deckAt(q); return flat >= 1 || x < q.a ? GROUND_Y : GROUND_Y - (1 - flat) * hump((x - q.a) / (q.b - q.a));
};
{ const was = {reset: LEVEL.reset, step: LEVEL.step};
  const lie = () => { for (const c of chests) if (c.y > 290) c.y = floorAt(c.x); }; // the chests on the road rise and sink with it
  LEVEL.reset = () => { was.reset(); decks = LINES.map((x, i) => i ? 0 : 1); };
  LEVEL.jumped = () => { const wall = edge(1); decks = LINES.map(x => x <= wall ? 1 : 0); lie(); };
  LEVEL.step = dt => { was.step(dt); const wall = edge(1); for (let i = 1; i < decks.length; i++) decks[i] = toward(decks[i], LINES[i] <= wall ? 1 : 0, dt * 0.7); lie(); }; }
