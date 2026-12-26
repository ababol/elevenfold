// What the bosses of all levels share. Everything else about a boss is the level's own (levels/NN/rules/).
// Every level brings: GOLEM (its measures), TUNE.boss, LEVEL.hits (how many hits each part takes) and the functions calmBoss, wakeBoss, stepBoss, roamFrom, footholds (what you can stand on) and arrowMeetsBoss.
const awake = () => boss.mode !== 'roam' && boss.mode !== 'fallen';
// How badly it is hurt, 0 to 1. The view shows it as glowing cracks.
const bossHurt = () => boss.mode === 'fallen' ? 1 : (LEVEL.hits.slice(0, boss.phase - 1).reduce((n, k) => n + k, 0) + boss.hits) / LEVEL.hits.reduce((n, k) => n + k, 0);
function throwOff() { p.vy = -260; p.vx = -290; p.thrown = 0.8; p.drop = 0.95; p.bounce = true; p.dodge = 0; p.jumps = 1 + K.jumps; p.airDodge = 1 + K.airDodges; } // she keeps her second jump and her dodge (Arnaud, 2026-12-24: "dont prevent double jump")

/* What a boss throws and sends along the ground: waves, rocks, flames. LEVEL.hazards: a level's own ones. LEVEL.rockLands(r): what else happens where a rock comes down; true = that is all. */
function stepHazards(dt) {
  LEVEL.hazards?.(dt);
  for (const w of waves) {
    w.x += w.d * TUNE.boss.waveSpeed * dt;
    if (Math.abs(w.x - p.x) < 11 && p.y > GROUND_Y - 16) hurtPlayer(w.x);
    if (Math.abs(w.x - w.from) > TUNE.boss.waveReach || (w.d < 0 && town.walls.some(o => o.hp > 0 && o.x < w.from && w.x < o.x + 24 && w.x > o.x - 24))) w.gone = true;
  }
  for (const r of rocks) {
    r.vy += TUNE.boss.rockGravity * dt; r.x += r.vx * dt; r.y += r.vy * dt;
    const d = Math.hypot(r.x - p.x, r.y - (p.y - 19)), a = arrows.find(a => a.mode === 'fly' && Math.hypot(a.x - r.x, a.y - r.y) < 14);
    if (a) { a.mode = 'loose'; a.vx *= -0.1; a.vy = -80; if (a.ghost) a.gone = true; r.gone = true; }
    else if (p.catching > 0 && d < TUNE.catchReach + K.catchReach + 8) { window.feel?.('parry'); p.catching = 0; r.gone = true; sfx.caught(); hit(0.06, 2); say(p.x, p.y - 50, 'Parry!', '#ffd766'); }
    else if (d < 22 && hurtPlayer(r.x)) r.gone = true;
    else if (r.y > 304) r.gone = true;
    if (r.gone && LEVEL.rockLands?.(r)) continue;
    if (r.gone && r.fire) { burst(r.x, r.y, ['#ff7a3d', '#ffd766', '#5a3b3b'], 12, 110); if (r.y > 300) flames.push({x: r.x, t: TUNE.boss.fireLife}); if (near(r.x)) tone(120, 60, 0.14, 'triangle', 0.05); }
    else if (r.gone) { burst(r.x, r.y, ['#c9c2cf', '#8d8798', '#5f5a6b'], 14, 130); tone(150, 60, 0.12, 'square', 0.05); }
  }
  for (const f of flames) { if (f.wait > 0 && (f.wait -= dt) > 0) continue; f.t -= dt; if (Math.abs(f.x - p.x) < 15 && p.y > GROUND_Y - 20 && p.dodge <= 0) hurtPlayer(f.x); } // what it spat burns on the ground for a while
  flames = flames.filter(f => f.t > 0); waves = waves.filter(w => !w.gone); rocks = rocks.filter(r => !r.gone);
}
