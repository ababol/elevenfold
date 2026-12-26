// Gusts from grates in the road: air goes straight up and takes light things with it. Made for level 3, usable in any level.
// A level fills LEVEL.grates with {x, wait} and calls resetDrafts() at the start, stepDrafts(dt) every tick, and liftArrow, liftShot and liftPlayer from the hooks of rules/game.js.
// mode: still (closed) -> tell (the shutters open, the first feathers rise) -> blow -> still. shut: covered with boards, never blows.
const DRAFT = {still: 4.2, tell: 0.9, blow: 2.6, half: 27, high: 178, rise: 470, turn: 15, lift: 235, falls: 2}; // high: where arrows hang, just inside the top of the picture. falls: damage of an arrow that comes down from there
let drafts = [];
function resetDrafts(list) { drafts = list.map((g, i) => ({x: g.x, mode: 'still', t: g.wait ?? (i * 2.9) % 6 + 1, shut: false, held: false, boss: !!g.boss, open: 0, wind: 0, n: 0})); }
// Makes one blow now, whatever its own rhythm says. held: it then waits until someone calls again (the boss does).
function callDraft(g, tell = DRAFT.tell, blow = DRAFT.blow) { g.mode = 'tell'; g.t = tell; g.next = blow; g.shut = false; }
function stepDrafts(dt) {
  for (const g of drafts) {
    g.open = toward(g.open, g.mode === 'still' || g.shut ? 0 : 1, dt * (g.mode === 'still' ? 2.2 : 3)); g.wind = toward(g.wind, g.mode === 'blow' ? 1 : g.mode === 'tell' ? 0.22 : 0, dt * 5); // for the picture
    if (g.shut) { g.mode = 'still'; g.t = DRAFT.still; continue; }
    if (g.mode === 'still' && g.held) continue;
    if ((g.t -= dt) > 0) continue;
    if (g.mode === 'still') { g.mode = 'tell'; g.t = DRAFT.tell; if (near(g.x)) sfx.swish(); }
    else if (g.mode === 'tell') { g.mode = 'blow'; g.t = g.next || DRAFT.blow; g.next = 0; g.n = 0; if (near(g.x)) (sfx.gust || sfx.swish)(); }
    else { g.mode = 'still'; g.t = DRAFT.still; }
  }
}
const draftAt = (x, y, wide = DRAFT.half) => drafts.find(g => g.mode === 'blow' && Math.abs(x - g.x) < wide && y > GROUND_Y - DRAFT.high - 24 && y < GROUND_Y + 4);
// Turns anything that flies straight up, lets it hang at the top while the wind blows, then drops it. Returns true while the wind has it.
function carry(a, dt) {
  if (!a.lift) { const g = !a.fell && draftAt(a.x, a.y); if (!g) return false; a.lift = g; a.slot = (g.n++ % 5 - 2) * 8; }
  const g = a.lift, top = GROUND_Y - DRAFT.high;
  if (g.mode !== 'blow') { a.lift = null; a.fell = DRAFT.falls; a.vx = 0; a.vy = 30; a.g = a.g ? 500 : a.g; return false; }
  const dir = Math.atan2(a.vy, a.vx), off = Math.atan2(Math.sin(-Math.PI / 2 - dir), Math.cos(-Math.PI / 2 - dir)), n = dir + clamp(off, -DRAFT.turn * dt, DRAFT.turn * dt), up = Math.abs(off) < 0.2, speed = up ? Math.min(DRAFT.rise, Math.max(0, (a.y - top) * 7)) : DRAFT.rise;
  a.vx = up ? clamp((g.x + a.slot - a.x) * 9, -160, 160) : Math.cos(n) * speed; a.vy = Math.sin(n) * speed; a.x += a.vx * dt; a.y += a.vy * dt; a.a = up ? -Math.PI / 2 + Math.sin(now * 9 + a.slot) * 0.05 : n; return true;
}
function liftArrow(a, dt) {
  const up = carry(a, dt);
  if ((a.lift || a.fell) && !a.ghost && a.age > 0.3 && Math.abs(a.x - p.x) < 17 + K.pick && Math.abs(a.y - p.y + 20) < 30 + K.pick && p.arrows < K.quiver + 3) { a.gone = true; p.arrows++; sfx.pick(); burst(a.x, a.y, ['#fff', '#ffd766'], 6, 70); } // jump and take it out of the air
  if (!up && a.fell && a.mode === 'fly') { a.vy = Math.min(430, a.vy + 620 * dt); a.y += a.vy * dt; a.a = Math.PI / 2; return true; }
  return up;
}
function liftShot(s, dt) {
  const up = carry(s, dt); if (up) { s.age = Math.min(s.age || 0, 1); return true; }
  if (s.fell) { s.vy = Math.min(430, s.vy + 620 * dt); s.y += s.vy * dt; s.a = Math.PI / 2; s.age = Math.min(s.age, 1); return true; } return false;
}
// In the air she is carried up; with both feet on the grate nothing happens, so nobody is thrown about while walking over it.
function liftPlayer(dt) {
  const g = !p.ground && p.dodge <= 0 && draftAt(p.x, p.y, DRAFT.half + 3); p.lifted = !!g; if (!g) return;
  p.vy = toward(p.vy, p.y < GROUND_Y - DRAFT.high + 30 ? 0 : -DRAFT.lift, 2100 * dt); p.jumps = Math.max(p.jumps, 1); p.bounce = true;
}
