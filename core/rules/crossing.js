// Your arrow and an enemy's arrow that cross in the air knock each other down (Arnaud, 2026-12-25). Both drop to the ground, and yours is there to pick up. The same in every level: this file comes after the level's own rules.
// The whole way of both in one step is looked at, so fast ones can't skip past each other. A shot that must not be stopped (a boss's big one) has `big` or `strong`.
let fallen = []; // enemy arrows that were knocked down: they do nothing, they only lie there for a moment (drawn in view/view.js)
const CROSS = {near: 11, shaft: [0, 14], lies: 2.5}; // px between the two; the tip of your arrow and a point on its shaft; seconds
function crossing(a, s, dt) { // the moment in this step (0 to 1) at which they are close enough, or null
  const wx = (a.vx - s.vx) * dt, wy = (a.vy - s.vy) * dt, w2 = wx * wx + wy * wy || 1; let when = null;
  for (const back of CROSS.shaft) {
    const dx = a.x - Math.cos(a.a) * back - s.x, dy = a.y - Math.sin(a.a) * back - s.y, t = clamp(-(dx * wx + dy * wy) / w2, 0, 1);
    if (Math.hypot(dx + wx * t, dy + wy * t) < CROSS.near && (when === null || t < when)) when = t;
  }
  return when;
}
function crossArrows(dt) {
  for (const a of arrows) {
    if (a.mode !== 'fly' || a.gone) continue; let hitBy = null, at = 2;
    for (const s of shots) { if (s.ally || s.gone || s.big || s.strong) continue; const t = crossing(a, s, dt); if (t !== null && t < at) { at = t; hitBy = s; } }
    if (!hitBy) continue; const s = hitBy; s.gone = true; window.feel?.('clash');
    a.x += a.vx * dt * at; a.y += a.vy * dt * at; const x = s.x + s.vx * dt * at, y = s.y + s.vy * dt * at;
    fallen.push({still: true, x, y, vx: -s.vx * 0.2, vy: -120, a: s.a ?? Math.atan2(s.vy, s.vx), turn: s.vx < 0 ? 8 : -8, age: 0});
    if (a.ghost) a.gone = true; else { a.mode = 'loose'; a.age = 0; a.vx *= -0.12; a.vy = -100; }
    burst((a.x + x) / 2, (a.y + y) / 2, ['#fff', '#ffd766', '#d9b3ff'], 9, 120); sfx.block();
  }
  shots = shots.filter(s => !s.gone); arrows = arrows.filter(a => !a.gone);
  for (const f of fallen) {
    f.age += dt; if (f.down) { f.down += dt; if (f.down > CROSS.lies) f.y += 14 * dt; continue; } // at the end it sinks into the ground
    f.vy = Math.min(300, f.vy + 700 * dt); f.a += f.turn * dt; fall(f, dt, 0); if (f.ground) { f.down = dt; f.a = f.turn > 0 ? Math.PI - 0.12 : 0.12; f.y -= 2; }
  }
  if (fallen.length) fallen = fallen.filter(f => (f.down || 0) < CROSS.lies + 0.5 && f.age < 6);
}
{ const before = stepArrows; stepArrows = dt => { crossArrows(dt); before(dt); }; }
