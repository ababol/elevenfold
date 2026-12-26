// How the test player fights The Pruning Hand: not very good, it reacts to what it saw a moment ago. god: it can't die. slow: how much later still it sees things, in seconds. Magnet first (an arrow bent over it jams the gears), then the amber seed.
function fight(from, god, slow = 0) {
  devJump(from); boss.lit = 1; if (boss.mode === 'roam') wakeBoss(); units = []; p.hp = K.maxHp; const hurtBy = {}, log = [], seen = [], lag = 0.2 + slow; let t = 0, taken = 0, last = '', shotAt = -9, jumpAt = -9, n = 0; stats.time = 0;
  const key = (c, on) => { if (on) { if (!held.has(c)) { press(c); held.add(c); } } else held.delete(c); }, go = x => { const d = x - p.x; key('KeyD', d > 8); key('KeyA', d < -8); return Math.abs(d) <= 12; }, shoot = (...k) => { shotAt = t; for (const c of k) shootAt(c); }, away = d => dodge(d || 1);
  function think() {
    p.tapKey = ''; for (const k of ['ArrowUp', 'ArrowRight', 'ArrowLeft', 'KeyS']) held.delete(k); if (t - jumpAt > 0.3) held.delete('KeyW');
    seen.push({t, mode: boss.mode, bx: boss.x, side: boss.side, cuff: boss.cuff, locked: boss.locked, falling: [...snips.map(s => s.x), ...spikes.filter(s => s.t < 0.3).map(s => s.x)]}); while (seen.length > 1 && seen[1].t <= t - lag) seen.shift(); const b = seen[0], d = p.x - b.bx, R = Math.random(), some = () => Math.random() < 0.5 ? 1 : -1;
    if (waves.some(w => Math.abs(w.x - p.x) < 62 && (p.x - w.x) * w.d > 0) && p.ground && R < 0.4) { key('KeyW', true); jumpAt = t; }
    if (b.falling.some(x => Math.abs(x - p.x) < 24) && R < 0.25) return away(some());
    if ((b.mode === 'up' || b.mode === 'fall') && Math.abs(d) < 60 && R < 0.4 || (b.mode === 'budUp' || b.mode === 'budFall') && Math.abs(d) < 66 && R < 0.4) return away(Math.sign(d));
    if ((b.mode === 'swatWarn' || b.mode === 'swat') && d * b.side < 165 && d * b.side > 0 && R < 0.22) return away(d * b.side > 110 ? b.side : -b.side);
    if ((b.mode === 'aim' && b.locked || b.mode === 'stab') && R < 0.3) return away(some());
    const f = mobs.filter(m => Math.abs(m.x - p.x) < 170).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0]; if (f && Math.abs(f.x - p.x) < 60 && ['warn', 'act'].includes(f.mode) && Math.random() < 0.3) return away(-Math.sign(f.x - p.x));
    if (['open', 'slide', 'hop'].includes(b.mode) && boss.magnet) { const s = Math.sign(boss.magnet.x - boss.goal) || b.side; if (go(boss.magnet.x + s * 75) && b.mode === 'open' && t - shotAt > 0.8 && p.arrows && b.cuff < 0.5 && Math.random() < 0.35) shoot('ArrowUp', s > 0 ? 'ArrowLeft' : 'ArrowRight'); return; }
    if (b.mode === 'jam') { const s = boss.phase === 3 ? Math.sign(d) || 1 : b.side; if (go(b.bx + s * (boss.phase === 3 ? 74 : 62)) && t - shotAt > 0.5 && p.arrows && Math.random() < 0.4) shoot('ArrowUp', s > 0 ? 'ArrowLeft' : 'ArrowRight'); return; }
    if (f && t - shotAt > 0.45 && p.arrows > 1) { const dx = f.x - p.x, dy = middle(f) - (p.y - 20); if (Math.abs(dy) > Math.abs(dx) * 2) shoot('ArrowUp'); else shoot(...(dy < -Math.abs(dx) * 0.5 ? ['ArrowUp'] : []), dx > 0 ? 'ArrowRight' : 'ArrowLeft'); }
    const a = arrows.find(a => a.mode === 'stuck' && Math.abs(a.x - p.x) < 200); go(a ? a.x : clamp(p.x, 5010, 5660));
  }
  for (; t < 240 && state === 'play' && !gate; t += STEP) {
    if (god) p.hp = K.maxHp; for (const w of town.walls) w.hp = w.max; if (n++ % 6 === 0) think(); const b = boss, m = b.mode, hp = p.hp, h0 = b.hits + b.phase * 9; if (m !== last) log.push([+t.toFixed(1), b.phase, last = m]);
    byItself(); step(STEP); if (!isFinite(boss.x + boss.lift + p.x)) throw Error('NaN in ' + m); if (p.hp < hp) { taken += hp - p.hp; hurtBy[m] = (hurtBy[m] || 0) + 1; } if (boss.hits + boss.phase * 9 !== h0) log.push([+t.toFixed(1), 'HIT']);
  }
  return {t: +t.toFixed(0), state, gate: !!gate, phase: boss.phase, mode: boss.mode, taken, hurtBy, log};
}
FIGHTS = ['boss1', 'boss2', 'boss3'].map(id => [id, slow => fight(id, true, slow)]);
