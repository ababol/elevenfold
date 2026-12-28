// What the bosses of all levels share. Everything else about a boss is the level's own (levels/NN/rules/).
// Every level brings: GOLEM (its measures), TUNE.boss, LEVEL.hits (how many hits each part takes) and its own versions of the functions under "What a level's boss replaces".
const awake = () => boss.mode !== 'roam' && boss.mode !== 'fallen';
// How badly it is hurt, 0 to 1. The view shows it as glowing cracks.
const bossFell = () => boss.mode === 'fallen' || boss.mode === 'burst'; // beaten for good; 'burst': it still sinks down with the ground it stands on (level 2)
const bossHurt = () => bossFell() ? 1 : (LEVEL.hits.slice(0, boss.phase - 1).reduce((n, k) => n + k, 0) + boss.hits) / LEVEL.hits.reduce((n, k) => n + k, 0);
function throwOff() { p.vy = -260; p.vx = -290; p.thrown = 0.8; p.drop = 0.95; p.bounce = true; p.dodge = 0; p.jumps = 1 + K.jumps; p.airDodge = 1 + K.airDodges; } // she keeps her second jump and her dodge (Arnaud, 2026-12-24: "dont prevent double jump")

/* ---------- what a level's boss replaces, by writing a function of the same name in its own rules ---------- */
const roamFrom = () => LINES[LAST] + 340; // the boss never comes to the city (Arnaud, 2026-12-25)
function calmBoss(x) {} // sets `boss`, asleep (mode 'roam')
function wakeBoss() {} // the Eye has woken it
function stepBoss(dt) {}
function footholds() { return []; } // what you can stand on
function arrowMeetsBoss(a) { return false; }
function hitCore() {}
function devBoss(phase) { calmBoss(BOSS_HOME - 60); boss.phase = phase; boss.mode = 'idle'; boss.t = 2.5; boss.dir = -1; } // the developer menu starts a part of the fight
// The ordinary end: its body becomes the staircase to the next floor. It begins a step in front of you, and always rises to the right.
function bossFalls() {
  window.feel?.('fall'); flames = []; for (const m of mobs) m.mode = 'flee';
  boss.mode = 'fallen'; boss.crumble = 1.6; tone(140, 30, 1.4, 'sawtooth', 0.12);
  for (const a of arrows) if (a.mode === 'planted') { a.mode = 'loose'; a.vx = a.vy = 0; }
  const x0 = Math.min(Math.max(boss.x - 80, p.x + 30), WORLD.max - 286), steps = [...Array(6)].map((_, i) => ({x: x0 + i * 48, y: 276 - i * 34, w: 46, h: 12, stair: true, solid: true}));
  gate = {x: steps[5].x + 26, y: steps[5].y, steps, up: true, foot: x0, lift: p.x > x0 - 5, open: false}; buildLand(); chestLoot({x: x0 - 50, y: 200, q: BEST}); dropCoins(x0 - 20, 220, 12);
}
// Nobody leaves by mistake (Arnaud, 2026-12-27: "so we dont leave level by mistake without looting items", then "we should hold E to leave"): the way out only takes who stands in it and holds E for TUNE.leave seconds. p.leave counts them (stepLeave), below 0 while the key is still down from something else, like picking up gear beside the gate.
const EXIT = 30; // px to each side of the middle of the way out
const atExit = () => !!gate?.open && state === 'play' && p.ground && !p.down && Math.abs(p.x - gate.x) < EXIT && p.y < gate.y + 6 && p.y > gate.y - 60;
const wayFree = () => atExit() && !shut(); // and the musician of this level is free (band.js)
function stepLeave(dt) { p.leave = !held.has('KeyE') ? 0 : p.leave < 0 ? p.leave : wayFree() ? (p.leave || 0) + dt : 0; }
const leavesNow = () => wayFree() && p.leave >= TUNE.leave;
function climbOut() { if (leavesNow()) { state = 'ending'; ending = 0; for (const q of heroes()) q.vx = 0; held.clear(); chord([392, 494, 587, 784, 988, 1175], 0.16, 0.1); } } // at the top of the stairs
// For a boss that would wake by itself: it sleeps until the Eye has shone on it (boss.lit, orb.js), not by an arrow and not because it sees you. Called at the end of the level's boss rules.
function sleepUntilEye() {
  const calm0 = calmBoss, wake0 = wakeBoss, orb0 = stepOrb;
  calmBoss = () => { calm0(BOSS_HOME); boss.x = BOSS_HOME; boss.lit = 0; boss.t = 9; };
  wakeBoss = () => { if (boss.mode === 'roam' && boss.lit >= 1) { window.feel?.('wake'); wake0(); } };
  stepOrb = dt => { if (boss.mode === 'roam') { boss.t = 9; if (orb.on !== 'boss') boss.lit = Math.max(0, (boss.lit || 0) - dt * 0.25); } orb0(dt); }; // t: it stays where it lies
}

/* What a boss throws and sends along the ground: waves, rocks, flames. LEVEL.hazards: a level's own ones. LEVEL.rockLands(r): what else happens where a rock comes down; true = that is all. */
function stepHazards(dt) {
  LEVEL.hazards?.(dt);
  for (const w of waves) {
    w.x += w.d * (w.fast || TUNE.boss.waveSpeed) * dt; // fast, tall: a wave that is quicker or higher than the others
    if (Math.abs(w.x - p.x) < 11 && p.y > standAt(w.x) - (w.tall || 16)) hurtPlayer(w.x);
    if (Math.abs(w.x - w.from) > (w.reach || TUNE.boss.waveReach) || (w.d < 0 && town.walls.some(o => o.hp > 0 && o.x < w.from && w.x < o.x + 24 && w.x > o.x - 24))) w.gone = true;
  }
  for (const r of rocks) {
    r.vy += TUNE.boss.rockGravity * dt; r.x += r.vx * dt; r.y += r.vy * dt;
    const d = Math.hypot(r.x - p.x, r.y - (p.y - 19)), a = arrows.find(a => a.mode === 'fly' && Math.hypot(a.x - r.x, a.y - r.y) < 14);
    if (a) { a.mode = 'loose'; a.vx *= -0.1; a.vy = -80; if (a.ghost) a.gone = true; r.gone = true; }
    else if (p.catching > 0 && d < TUNE.catchReach + K.catchReach + 8) { window.feel?.('parry'); p.catching = 0; r.gone = true; sfx.caught(); hit(0.06, 2); say(p.x, p.y - 50, 'Parry!', '#ffd766'); }
    else if (d < 22 && hurtPlayer(r.x)) r.gone = true;
    else if (r.y > standAt(r.x) - 8) r.gone = true;
    if (r.gone && LEVEL.rockLands?.(r)) continue;
    if (r.gone && r.fire) { burst(r.x, r.y, ['#ff7a3d', '#ffd766', '#5a3b3b'], 12, 110); if (r.y > standAt(r.x) - 12) flames.push({x: r.x, t: TUNE.boss.fireLife}); if (near(r.x)) tone(120, 60, 0.14, 'triangle', 0.05); }
    else if (r.gone) { burst(r.x, r.y, ['#c9c2cf', '#8d8798', '#5f5a6b'], 14, 130); tone(150, 60, 0.12, 'square', 0.05); }
  }
  for (const f of flames) { if (f.wait > 0 && (f.wait -= dt) > 0) continue; f.t -= dt; if (Math.abs(f.x - p.x) < 15 && p.y > standAt(f.x) - 20 && p.dodge <= 0) hurtPlayer(f.x); } // what it spat burns on the ground for a while
  flames = flames.filter(f => f.t > 0); waves = waves.filter(w => !w.gone); rocks = rocks.filter(r => !r.gone);
}
