// How the test player fights the Long Comet. god: it can't die. slow: seconds before it sees what the dragon does.
function fight(from, god, slow = 0) {
  devJump(from); if (boss.mode === 'roam') { boss.lit = 1; wakeBoss(); } p.hp = K.maxHp; const seen = [], hurtBy = {}, key = (c, on) => { if (on) { if (!held.has(c)) { press(c); held.add(c); } } else held.delete(c); };
  let shotAt = -9, t = 0, taken = 0, i = 0, lastMode = '', log = []; const lag = 0.12 + slow;
  const go = (x, near = 8) => { const d = x - p.x; key('KeyD', d > near); key('KeyA', d < -near); return Math.abs(d) <= near + 6; }, shot = (d, wait = 0.22) => { if (now - shotAt > wait && p.arrows && Math.random() < 0.5) { shotAt = now; shootAt(d > 0 ? 'ArrowRight' : 'ArrowLeft'); } };
  const play = () => {
    p.tapKey = ''; for (const k of ['ArrowUp', 'ArrowRight', 'ArrowLeft', 'KeyS']) held.delete(k); if (p.vy > 60 || p.ground) held.delete('KeyW');
    seen.push({t: now, mode: boss.mode, call: rings.find(g => g.call > 0)?.x}); while (seen.length > 1 && seen[1].t <= now - lag) seen.shift(); const b = seen[0];
    if (shots.some(s => !s.ally && Math.hypot(s.x - p.x, s.y - p.y + 19) < 60) && Math.random() < 0.3) { if (Math.random() < 0.6) press('KeyS'); else dodge(p.face); }
    if (rocks.some(r => Math.abs(r.goal - p.x) < 24 && r.y > 200) && Math.random() < 0.3) dodge(Math.random() < 0.5 ? 1 : -1);
    if (b.mode === 'low' && Math.abs(boss.x - p.x) < 95 && Math.random() < 0.3) { if (p.ground) { press('KeyW'); held.add('KeyW'); } else dodge(Math.sign(boss.x - p.x)); }
    if (['beamWarn', 'beam'].includes(b.mode) && boss.beam?.t >= 0) { // the sun beam: in under it, away from it, or over it
      const q = boss.beam, B = BEAM[q.kind], front = (p.x - boss.x) * q.dir; if (q.kind === 'sweep') { if (q.t < B.load || front < 40) go(boss.x + q.dir * 18); else { go(p.x); const near = (p.x - sweepAt(boss)) * q.dir; if (near > 0 && near < 40) dodge(-q.dir); } }
      else if (q.kind === 'lens') { const d = p.x < 5200 ? 1 : p.x > 5700 ? -1 : Math.sign(p.x - q.spot) || 1; if (Math.abs(p.x - q.spot) < 75 && q.t > 0.8) go(p.x + d * 90); else go(p.x); if (Math.abs(p.x - q.spot) < 32 && q.t > B.load - 0.1) dodge(d); }
      else { go(p.x); if (front > 0 && q.t > B.load - 0.28 && p.vy > -120 && p.y > 200) { press('KeyW'); held.add('KeyW'); } } return; }
    if (boss.phase === 2 && b.mode === 'cold') { const d = boss.x - p.x; if (Math.abs(d) > 210) go(boss.x); else { go(p.x); if (Math.abs(d) > 40) shot(d); } return; } // its heart lies open
    if (boss.phase === 3 && b.mode === 'stare') { go(p.x); shot(p.x - boss.x); return; } // the other way, round the world
    if (boss.phase === 3 && b.mode === 'inhale') { key('KeyD', boss.x < p.x); key('KeyA', boss.x > p.x); shot(boss.x - p.x); return; }
    if (boss.phase === 1 && b.call) { const side = Math.sign(p.x - b.call) || 1; if (go(b.call + side * 125)) { if (p.face === side) p.face = -side; if (rings.find(g => g.x === b.call).on.length < 2 && ['come', 'cross'].includes(b.mode)) shot(-side, 0.7); } return; } // into the amber ring
    const f = mobs.filter(m => Math.abs(m.x - p.x) < 170).sort((a, c) => Math.abs(a.x - p.x) - Math.abs(c.x - p.x))[0]; if (f && p.arrows > 1) shot(f.x - p.x, 0.45);
    const a = arrows.find(a => a.mode === 'stuck' && Math.abs(a.x - p.x) < 200); go(a ? a.x : boss.phase === 3 ? p.x : clamp(p.x, 5180, 5580));
  };
  stats.time = 0; held.clear();
  for (; t < 240 && state === 'play' && !gate; t += STEP) {
    if (god) p.hp = K.maxHp; const hp = p.hp, was = boss.hits + boss.phase * 10, m = boss.mode; if (m !== lastMode) { lastMode = m; log.push([+t.toFixed(1), boss.phase, m]); }
    if (i++ % 6 === 0) play(); byItself(); step(STEP); if (p.hp < hp) { taken += hp - p.hp; hurtBy[boss.phase + m] = (hurtBy[boss.phase + m] || 0) + 1; } if (boss.hits + boss.phase * 10 !== was) log.push([+t.toFixed(1), 'HIT']);
    if (!isFinite(p.x + p.y + boss.x + boss.y + cam)) throw Error('a number is lost: ' + boss.phase + boss.mode);
  }
  const won = !!gate, end = {t: +t.toFixed(0), taken, hurtBy, log};
  // Then up the stairs, back from the planet, to the party.
  for (let k = 0; won && k < 60 * 120 && state === 'play'; k++) { held.clear(); if (k % 3 === 0 && !gate.open) go(gate.x - 220); else if (mate?.ask) { press('KeyA'); press('KeyE'); } /* leave her behind? */ else if (atExit() && k % 360 > 2) held.add('KeyE'); else if (gate.open) held.add(p.x < gate.x - 4 ? 'KeyD' : 'KeyA'); step(STEP); } end.gate = won && state === 'ending'; if (won && !(Math.abs(mate?.x - gate.foot) < 200)) { end.gate = false; end.log.push(['the musician is not beside the way out', mate?.x, gate.foot]); } if (won && !end.gate) end.log.push(['no way out at', p.x, p.y, gate.x]); return end;
}
FIGHTS = ['boss1', 'boss2', 'boss3'].map(id => [id, slow => fight(id, true, slow)]);
