// Silk pages that hang across the road: your arrow cuts a hole and drops, the next one flies through. A hole serves both sides. Made for level 10, usable in any level.
// A level calls resetPages([{x}]) at the start, stepPages(dt) every tick, and silkArrow / silkShot from the hooks LEVEL.fly and LEVEL.shot of rules/game.js.
// page: {x, up, holes: [{y, t, age}], flap, wear, boss}. up: 0 hangs, 1 rolled up (inside the town, or while its owner jumps).
const SILK = {top: 132, foot: 4, hole: 15, holes: 3, life: 18, wear: 2, aim: 26, quick: 52, ahead: 190}; // px above the road; hole: half its height; holes: the oldest one closes when a fourth is cut; aim: how far off an arrow is still drawn into a hole, quick: the same for the second of two quick arrows, so that two fit in one jump; wear: so many arrows of the soldiers open a hole
let pages = [];
Object.assign(sfx, {rip: sfx.swish, page: sfx.swish, quill: sfx.swish}); // the level's own sounds: own.js
const newPage = (x, more = {}) => ({x, was: x, up: 0, want: 0, holes: [], flap: 0, wear: [], seed: x * 0.37 % 10, ...more});
function resetPages(list) { pages = list.map(o => newPage(o.x, o)); }
const hangs = g => g.up < 0.35, topOf = g => GROUND_Y - SILK.top * (1 - g.up), holeAt = (g, y, r = SILK.hole) => g.holes.reduce((best, h) => h.age > 0 && Math.abs(h.y - y) < (best ? Math.abs(best.y - y) : r) ? h : best, undefined); // the nearest one
// Pages between two places, the nearest to a first.
const between = (a, b) => pages.filter(g => hangs(g) && (g.x - a) * (g.x - b) < 0).sort((p, q) => Math.abs(p.x - a) - Math.abs(q.x - a));
const lineFree = (a, b, y) => between(a, b).every(g => holeAt(g, y));
function cutHole(g, y, dir, again) { // a folded page (g.fold: the height of its fold) opens in two places at once
  if (g.fold && !again) cutHole(g, 2 * g.fold - y, dir, true);
  y = clamp(y, topOf(g) + 27, GROUND_Y - SILK.foot - 14); if (g.holes.filter(h => !h.shut).length >= SILK.holes * (g.fold ? 2 : 1)) g.holes.find(h => !h.shut).shut = true;
  const h = {y, t: g.life || SILK.life, age: 0.001, turn: Math.random() * 6.28, kind: Math.floor(Math.random() * 3)}; g.holes.push(h); g.flap = dir * 1; burst(g.x, y, ['#fff2dd', '#e9d2c0', '#a02b48'], 14, 110); if (near(g.x)) sfx.rip(); return h;
}
function freshPage(g) { for (const h of g.holes) h.shut = true; g.wear = []; }
function stepPages(dt) {
  for (const g of pages) {
    g.up = toward(g.up, g.want, dt * 1.6); g.flap *= Math.exp(-dt * 2.4);
    for (const h of g.holes) { h.age += dt; h.t -= dt; if (h.t <= 0) h.shut = true; h.open = toward(h.open ?? 0.55, h.shut ? 0 : 1, dt * (h.shut ? 2.6 : 6)); } // open: for the picture; a hole that closes is closed for arrows at once
    g.holes = g.holes.filter(h => !(h.shut && h.open <= 0)); for (const h of g.holes) if (h.shut) h.age = -1;
    if (!hangs(g)) { g.holes = []; continue; }
    for (const o of [...heroes(), ...mobs, ...units]) if (o.y > GROUND_Y - 70 && Math.abs(o.x - g.x) < 12 && Math.abs(o.vx || 0) > 20) g.flap = toward(g.flap, Math.sign(o.vx) * 0.8, dt * 7); // whoever walks through pushes it aside
  }
}
// Does something that flies from x to nx cross a page? Returns the page and the height, or null.
function crosses(s, dt) {
  const nx = s.x + s.vx * dt; for (const g of pages) { if (!hangs(g) || (s.x - g.x) * (nx - g.x) > 0 || s.x === g.x || s.vx === 0) continue; const y = s.y + s.vy * (g.x - s.x) / s.vx; if (y > topOf(g) && y < GROUND_Y - SILK.foot) return {g, y}; } return null;
}
// Your arrow. Close to a hole it is drawn into it a little, so that a good shot is a sure one.
const twin = a => a.twin ??= arrows.some(o => o !== a && !o.ghost && !a.ghost && o.mode === 'fly' && o.vx * a.vx > 0 && o.age > a.age && o.age - a.age < 0.3); // shot right after another one
function silkArrow(a, dt) {
  if (Math.abs(a.vx) > 60) { const g = between(a.x, a.x + Math.sign(a.vx) * SILK.ahead)[0]; if (g) { const t = (g.x - a.x) / a.vx, late = Math.max(0, t - Math.max(0, 0.25 + (K.flat || 0) - a.age)), y = a.y + a.vy * t + 250 * late * late, quick = twin(a), h = holeAt(g, y, quick ? SILK.quick : SILK.aim) || quick && holeAt(g, a.y, SILK.quick); if (h && t > 0.02) { if (quick) a.vy = clamp((h.y - a.y) / Math.max(t * 0.5, 0.03), -520, 520); else a.vy += clamp((h.y - y) / t, -260, 260) * Math.min(1, dt * 14); } } }
  const c = crosses(a, dt); if (!c || holeAt(c.g, c.y)) return false;
  const dir = Math.sign(a.vx); cutHole(c.g, c.y, dir); if (a.pierce > 0) { a.pierce--; return false; }
  if (a.ghost) { a.gone = true; return true; } a.x = c.g.x - dir * 5; a.y = c.y; a.mode = 'loose'; a.vx = -dir * 55; a.vy = -40; a.age = 0; return true;
}
// Assistance towards monsters would pull an arrow out of the hole it is flying to.
const silkSteady = a => { const g = between(a.x, a.x + Math.sign(a.vx) * SILK.ahead)[0]; return !!g && !!holeAt(g, a.y + a.vy * (g.x - a.x) / (a.vx || 1), a.twin ? SILK.quick : SILK.aim); };
function silkShot(s, dt) {
  const c = crosses(s, dt); if (!c || holeAt(c.g, c.y)) return false; const {g, y} = c, dir = Math.sign(s.vx);
  if (s.pierce) { cutHole(g, y, dir); return false; } // the bolt of a ballista goes through anything
  s.gone = true; g.flap += dir * 0.12; burst(g.x, y, ['#fff2dd', '#d8c3b4'], 4, 50);
  if (s.ally && !g.boss) { const w = g.wear.find(w => Math.abs(w.y - y) < 20); if (w) { if (++w.n >= SILK.wear) { g.wear.splice(g.wear.indexOf(w), 1); cutHole(g, w.y, dir); } } else { g.wear.push({y, n: 1}); if (g.wear.length > 4) g.wear.shift(); } }
  return true;
}
