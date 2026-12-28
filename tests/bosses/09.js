// How the test player fights The Ivory Hand: not very good, it reacts to what it saw a moment ago. god: it can't die. slow: how much later still it sees things, in seconds.
// It never shoots diagonally at a crane or at the heart: the fight must be won with straight shots alone (Arnaud, 2026-12-28).
function fight(from, god, slow = 0) {
  devJump(from); boss.lit = 1; if (boss.mode === 'roam') wakeBoss(); units = []; p.hp = K.maxHp; const hurtBy = {}, log = [], seen = [], lag = 0.2 + slow; let t = 0, taken = 0, last = '', shotAt = -9, n = 0; stats.time = 0;
  const count = {openings: 0, cranes: 0, hits: 0, shots: 0};
  const key = (c, on) => { if (on) { if (!held.has(c)) { press(c); held.add(c); } } else held.delete(c); }, go = (x, near = 12) => { const d = x - p.x; key('KeyD', d > near * 0.7); key('KeyA', d < -near * 0.7); return Math.abs(d) <= near; }, shoot = (...k) => { shotAt = t; count.shots++; for (const c of k) shootAt(c); }, away = d => dodge(d || 1);
  const crane = () => magnets.filter(g => g.boss).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0];
  // Beside the thing, turned to it: a straight shot
  const face = (x, gap) => { const s = Math.sign(p.x - x) || 1, want = clamp(x + s * gap, LEFT + 20, WORLD.max - 30); if (Math.abs(p.x - x) > gap - 45 && Math.abs(p.x - x) < gap + 60 && Math.abs(p.y - GROUND_Y) < 3) { key('KeyA', false); key('KeyD', false); return true; } go(want); return false; };
  function think() {
    p.tapKey = ''; for (const k of ['ArrowUp', 'ArrowRight', 'ArrowLeft', 'KeyS', 'KeyW']) held.delete(k);
    seen.push({t, mode: boss.mode, bx: boss.x, target: boss.target, red: dangers().filter(d => !d.run), since: boss.t}); while (seen.length > 1 && seen[1].t <= t - lag) seen.shift(); const b = seen[0], R = Math.random(), some = () => Math.random() < 0.5 ? 1 : -1;
    const under = b.red.find(d => p.x > d.a - 14 && p.x < d.b + 14);
    if (under && under.k > 0.45 && R < 0.4) { const mid = (under.a + under.b) / 2; return away(Math.sign(p.x - mid) || some()); }
    if (under && boss.mode !== 'raise') { const spot = [-3, -2, -1, 1, 2, 3].map(i => p.x + i * 22).filter(x => !b.red.some(d => x > d.a - 10 && x < d.b + 10)).sort((q, r) => Math.abs(q - p.x) - Math.abs(r - p.x))[0]; if (spot) return void go(spot, 5); }
    const f = mobs.filter(m => !m.hoist && Math.abs(m.x - p.x) < 170).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0]; if (f && Math.abs(f.x - p.x) < 60 && ['warn', 'act'].includes(f.mode) && Math.random() < 0.3) return away(-Math.sign(f.x - p.x));
    if (b.mode === 'held' && boss.jam) { if (face(boss.x, 90) && b.since > HAND.bare - 0.1 && t - shotAt > 0.3 && p.arrows && R < 0.5) shoot(boss.x > p.x ? 'ArrowRight' : 'ArrowLeft'); return; }
    if (boss.phase === 3 && ['chord', 'stuck'].includes(b.mode) && boss.hole >= 0) { const s = spareAt(); if (go(keyX(boss.hole), 8) && s && b.mode === 'stuck' && t - shotAt > 0.45 && p.arrows && R < 0.4) shoot('ArrowUp'); return; } // below the finger that stays up
    const g = magnets.find(g => readyCrane(g) && LEVEL.pull(g)); if (g && ['stuck', 'throw', 'bare'].includes(b.mode)) { const near = eyesOf(g).slice(1).sort((q, r) => Math.abs(q[0] - p.x) - Math.abs(r[0] - p.x))[0]; if (Math.abs(near[0] - p.x) > 14 && Math.abs(near[0] - p.x) < 210) { key('KeyA', false); key('KeyD', false); if (t - shotAt > 0.45 && p.arrows && R < 0.4) shoot(near[0] > p.x ? 'ArrowRight' : 'ArrowLeft'); return; } go(near[0] + (near[0] < g.x ? -60 : 60)); return; }
    if (f && t - shotAt > 0.45 && p.arrows > 1) { const dx = f.x - p.x, dy = middle(f) - (p.y - 20); if (Math.abs(dy) > Math.abs(dx) * 2) shoot('ArrowUp'); else shoot(...(dy < -Math.abs(dx) * 0.5 ? ['ArrowUp'] : []), dx > 0 ? 'ArrowRight' : 'ArrowLeft'); }
    const a = arrows.find(a => a.mode === 'stuck' && Math.abs(a.x - p.x) < 200); if (a && p.arrows < 3) return void go(a.x); go(crane().x + (boss.phase === 2 ? 0 : 20)); // it waits under a crane, so that the blow comes there
  }
  for (; t < 240 && state === 'play' && !gate; t += STEP) {
    if (god) p.hp = K.maxHp; for (const w of town.walls) w.hp = w.max; if (n++ % 6 === 0) think(); const b = boss, m = b.mode, hp = p.hp, h0 = b.hits + b.phase * 9, j0 = b.jam; if (m !== last) { log.push([+t.toFixed(1), b.phase, last = m]); if (m === 'stuck' || m === 'throw') count.openings++; }
    byItself(); step(STEP); if (!isFinite(boss.x + boss.hover + p.x + boss.fingers[0].x)) throw Error('NaN in ' + m); if (p.hp < hp) { taken += hp - p.hp; hurtBy[m] = (hurtBy[m] || 0) + 1; } if (!j0 && boss.jam) { count.cranes++; log.push([+t.toFixed(1), 'CRANE']); } if (boss.hits + boss.phase * 9 !== h0) { count.hits++; log.push([+t.toFixed(1), 'HIT']); }
  }
  return {t: +t.toFixed(0), state, gate: !!gate, phase: boss.phase, mode: boss.mode, taken, hurtBy, count, log};
}
FIGHTS = ['boss1', 'boss2', 'boss3'].map(id => [id, slow => fight(id, true, slow)]);
