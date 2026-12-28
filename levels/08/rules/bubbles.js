// Springs in the road send up bubbles. Made for level 8, usable in any level.
// THE RULE: a bubble catches your arrow and carries it straight up. A second arrow bursts it, and the first one flies on, the way you shot it, from that height.
// A level fills LEVEL.springs with {x, wait} and calls resetBubbles() at the start, stepBubbles(dt) every tick, and bubbleArrow, bubbleShot, bubbleMob and bubblePlayer from its hooks (LEVEL.fly, shot, mob and player: rules/trench.js).
// LEVEL.volley() true (a boss fight): the arrow that bursts a bubble flies on too, freed arrows burst every bubble on their way, and a burst sets off the full bubbles around it. So many arrows can be in the air at once.
// spring: mode still (closed) -> tell (the shells open, small bubbles) -> a bubble leaves -> still. shut: covered with planks. held: waits until it is let go (the boss does).
// bubble: arrow = the arrow inside, foe = a light monster inside. An arrow inside has mode 'bubble' and moves only with it.
const BUBBLE = {every: 4.1, tell: 0.75, r: 21, first: 12, grow: 0.7, rise: 58, high: 178, release: 560, flat: 0.95, power: 2, falls: 2, bounce: 415, near: 115, fuse: 0.07}; // near, fuse: how far and how fast a burst sets off the next full bubble
const volley = () => !!LEVEL.volley?.();
// high: the roof, just inside the top of the picture. flat: seconds a freed arrow flies straight. bounce: how a bubble throws up who lands on it
for (const k of ['gurgle', 'blub', 'pop', 'catchBubble']) sfx[k] ||= () => {}; // heard in own.js
let springs = [], bubbles = [];
function resetBubbles(list) { springs = list.map((g, i) => ({x: g.x, mode: 'still', t: g.wait ?? (i * 2.3) % BUBBLE.every + 0.5, every: g.every, shut: false, held: false, boss: !!g.boss, open: 0, n: 0})); bubbles = []; }
const bubbleAt = (x, y, more = 0) => bubbles.find(b => !b.gone && Math.hypot(x - b.x, y - b.y) < b.r + more);
function stepBubbles(dt) {
  for (const g of springs) {
    g.open = toward(g.open, g.shut || g.mode === 'still' ? 0 : 1, dt * (g.mode === 'still' ? 1.8 : 3.2));
    if (g.shut) { g.mode = 'still'; g.t = BUBBLE.every; continue; }
    if (g.held || (g.t -= dt) > 0) continue;
    if (g.mode === 'still') { g.mode = 'tell'; g.t = BUBBLE.tell; if (near(g.x)) sfx.gurgle(); }
    else { g.mode = 'still'; g.t = (g.every || BUBBLE.every) - BUBBLE.tell; g.n++; bubbles.push({x: g.x, y: GROUND_Y - 16, r: BUBBLE.first, age: 0, from: g, sway: Math.random() * 6, arrow: null, foe: null}); if (near(g.x)) sfx.blub(); }
  }
  for (const b of bubbles) {
    b.age += dt; b.r = BUBBLE.first + (BUBBLE.r - BUBBLE.first) * Math.min(1, b.age / BUBBLE.grow); b.y -= BUBBLE.rise * Math.min(1, 0.45 + b.age) * dt; b.x = b.from.x + Math.sin(b.age * 1.9 + b.sway) * 3.5 * Math.min(1, b.age);
    if (b.arrow) { b.arrow.x = b.x + Math.cos(b.arrow.a) * 9; b.arrow.y = b.y + Math.sin(b.arrow.a) * 9; if (b.arrow.gone || b.arrow.mode !== 'bubble') b.arrow = null; }
    if (b.fuse > 0 && (b.fuse -= dt) <= 0) popBubble(b, 'shot'); else if (b.y < GROUND_Y - BUBBLE.high) popBubble(b, 'roof');
  }
  bubbles = bubbles.filter(b => !b.gone);
}
// how: 'shot' = burst by an arrow, 'jump' = Sella landed on it, 'roof' = it met the top, 'foe' = something else broke it
function popBubble(b, how) {
  if (b.gone) return; b.gone = true; sfx.pop(b.x); burst(b.x, b.y, ['#ffffff', '#9fe8ff', '#d9b8ff'], 16, 130);
  const a = b.arrow; if (a) { a.age = a.out = 0; /* it counts from now until it flies home */ a.struck = new Set();
    if (how === 'roof') { a.mode = 'fly'; a.fell = BUBBLE.falls; a.freed = 0; a.vx = 0; a.vy = 60; a.a = Math.PI / 2; } // the roof of the hall: it drops, point first
    else { a.mode = 'fly'; a.fell = 0; a.freed = BUBBLE.flat; a.power = BUBBLE.power; a.pierce = Math.max(a.pierce || 0, 1); a.vx = a.way[0] * BUBBLE.release; a.vy = a.way[1] * BUBBLE.release; a.a = Math.atan2(a.vy, a.vx); sfx.shoot(); if (volley()) { for (const q of bubbles) if (!q.gone && q.arrow && !q.fuse && Math.hypot(q.x - b.x, q.y - b.y) < BUBBLE.near) q.fuse = BUBBLE.fuse; } else hit(0.025, 1); } }
  const m = b.foe; if (m && !m.dead) { m.inside = null; m.falls = m.y < GROUND_Y - 40; m.mode = 'stun'; m.t = 1.1; m.vy = 0; m.vx = 0; }
  LEVEL.popped?.(b, how);
}
// An arrow in flight. Returns true when this has moved it.
function bubbleArrow(a, dt) {
  const b = bubbleAt(a.x, a.y, 2); if (b && !(a.freed > 0 && a.age < 0.06)) {
    if (volley() && !a.fell && (a.freed > 0 || b.arrow && !a.ghost)) { popBubble(b, 'shot'); if (!(a.freed > 0)) { const n = Math.round(Math.atan2(a.vy, a.vx) / (Math.PI / 4)) * Math.PI / 4; a.age = 0; a.struck = new Set(); a.freed = BUBBLE.flat; a.power = BUBBLE.power; a.vx = Math.cos(n) * BUBBLE.release; a.vy = Math.sin(n) * BUBBLE.release; } }
    else if (b.arrow || b.foe) { popBubble(b, 'shot'); if (a.ghost) a.gone = true; else { a.mode = 'loose'; a.vx = -Math.sign(a.vx) * 45 || 30; a.vy = -90; a.fell = a.freed = 0; } return true; }
    else if (!a.ghost && !a.fell && !(a.freed > 0) && b.age > 0.15) { const v = Math.hypot(a.vx, a.vy) || 1; a.way = [a.vx / v, a.vy / v]; // the eight directions of the keys, so that a little aim help or gravity doesn't spoil a level shot
      const turn = Math.round(Math.atan2(a.way[1], a.way[0]) / (Math.PI / 4)) * Math.PI / 4; a.way = [Math.cos(turn), Math.sin(turn)]; a.a = turn; a.mode = 'bubble'; a.freed = 0; b.arrow = a; sfx.catchBubble(); burst(a.x, a.y, ['#fff', '#9fe8ff'], 6, 60); return true; }
  }
  if (a.fell) { a.vy = Math.min(430, a.vy + 620 * dt); a.y += a.vy * dt; a.a = Math.PI / 2; return true; }
  if (a.freed > 0) { a.freed -= dt; if (a.freed <= 0) a.age = 0.25; a.x += a.vx * dt; a.y += a.vy * dt; a.a = Math.atan2(a.vy, a.vx); return true; }
  return false;
}
// What enemies shoot breaks a bubble and is gone with it. Your soldiers' arrows go past: they would only spoil your shot.
function bubbleShot(s) { if (s.ally) return false; const b = bubbleAt(s.x, s.y, 3); if (!b) return false; popBubble(b, 'foe'); s.gone = true; return true; }
// Light monsters are lifted: they kick inside until the bubble bursts, and fall. Returns true while the bubble has it.
function bubbleMob(m, dt) {
  if (m.inside) { const b = m.inside; if (b.gone || m.dead) { m.inside = null; return false; } m.mode = 'stun'; m.t = 0.5; m.x = b.x; m.y = b.y + kindOf(m).h / 2; m.vx = m.vy = 0; m.ground = false; return true; }
  if (m.falls && m.ground) { m.falls = false; m.mode = 'stun'; m.t = 0.8; damage(m, 1, m.x, false); return !!m.dead; }
  if (!MOBS[m.kind].light || m.floated > now) return false; const b = bubbleAt(m.x, middle(m), 2); if (!b || b.arrow || b.foe || b.age > 1.6) return false;
  b.foe = m; m.inside = b; m.floated = now + 6; return true;
}
// Landing on a bubble bursts it and throws her up, higher than her own jump. An arrow inside flies off as if it had been shot.
function bubblePlayer() {
  if (p.vy < 60 || p.dodge > 0) return; const b = bubbles.find(b => b.age > 0.3 && Math.abs(p.x - b.x) < b.r + 5 && p.y > b.y - b.r - 5 && p.y < b.y - b.r * 0.2); if (!b) return;
  popBubble(b, 'jump'); p.vy = -BUBBLE.bounce; p.bounce = p.lofty = true; /* lofty: up from a bubble, until she stands again */ p.jumps = 1 + K.jumps; p.airDodge = 1 + K.airDodges;
}
