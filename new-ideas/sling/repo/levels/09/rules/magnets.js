// The Sling Ring. Rules coordinates are pixels, tip first. The clock belongs to
// the ring, so even arrows from different players leave on the same tick.
const MAG = {low: 5, high: 81, y: GROUND_Y - 43, radius: 24, lap: .53,
  range: 530, reach: 110};
let magnets = [];
function resetMagnets() {
  magnets = LEVEL.magnets.map((g, id) => ({...g, id, shut: false, away: 0,
    flash: 0, call: 0, lap: 0, count: 0, dir: 1, pitch: 0}));
}
function stepMagnets(dt) {
  const wall = edge(1);
  for (const g of magnets) {
    g.shut = g.boss ? !!gate && Math.abs(g.x - gate.x) < 280 :
      g.x < wall || g.x > LINES[LAST] && awake();
    g.away = toward(g.away, g.shut && !g.lap ? 1 : 0, dt * .8);
    g.call = Math.max(0, g.call - dt);
    g.flash = Math.max(0, g.flash - dt * 2.45);
    if (g.lap > 0) {
      g.lap = Math.max(0, g.lap - dt);
      if (!g.lap) {
        g.flash = 1;
        if (near(g.x)) { sfx.swish(); hit(.028, 2); }
      }
    }
  }
}
function slingAim(g, d, a) {
  const lock = LEVEL.pull(g, d, a);
  if (lock) return lock;
  if (g.boss && boss.jam && (boss.x - g.x) * d > 0) return {...seedAt(), seed: true};
  let best = MAG.range, target;
  for (const m of mobs) {
    if (m.dead || m.under || LEVEL.hidden(m) || (m.x - g.x) * d <= 0 || a.struck.has(m)) continue;
    const dist = Math.hypot(m.x - g.x, middle(m) - MAG.y);
    if (dist < best) { best = dist; target = m; }
  }
  if (target) {
    const lead = best / (2 * Math.hypot(a.vx, a.vy));
    return {x: target.x + clamp(target.vx * lead, -best*.35, best*.35),
      y: Math.min(GROUND_Y - 6, middle(target) + target.vy * lead)};
  }
}
function bend(a, g, d, to, speed) {
  if (!g.lap) {
    g.lap = MAG.lap; g.count = 0; g.dir = d;
    if (near(g.x)) sfx.magnet();
  }
  a.bent = {g, d, to, speed, slot: g.count++};
  a.mode = 'orbit'; a.age = 0;
  if (g.count === 1) g.pitch = Math.atan2(MAG.y - to.y, Math.abs(to.x - g.x));
  // Redistribute the whole batch now, even when the last arrival was a wall shot.
  for (const q of arrows) if (q.mode === 'orbit' && q.bent.g === g && q !== a) rimPose(q);
  rimPose(a);
}
function launchSling(a, g, to, speed) {
  const angle = to ? Math.atan2(to.y - MAG.y, to.x - g.x) : Math.atan2(a.vy, a.vx);
  if (to) { a.x = g.x; a.y = MAG.y; }
  a.a = angle; a.vx = 2 * speed * Math.cos(angle); a.vy = 2 * speed * Math.sin(angle);
  a.mode = 'slung'; a.age = 0;
  a.bent = {g, to: to || {}, range: MAG.range, flight: 0};
}
function passRing(a, dt) {
  if (a.free || Math.abs(a.vx) < 50) return false;
  for (const g of magnets) {
    const t = (g.x - a.x) / a.vx;
    if (g.shut || t < 0 || t > dt) continue;
    const h = GROUND_Y - a.y - a.vy*t;
    if (h < MAG.low || h > MAG.high) continue;
    const d = Math.sign(a.vx), speed = Math.hypot(a.vx, a.vy);
    const to = slingAim(g, d, a);
    if (to) bend(a, g, d, to, speed);
    else {
      // No prey. Preserve the line and spend the rest of this tick at 2x.
      a.x = g.x; a.y += a.vy*t;
      launchSling(a, g, null, speed);
      flySlung(a, dt-t);
    }
    return true;
  }
  return false;
}
LEVEL.fly = passRing;
// Keep one shared lap clock. The leading arrow conducts the four coils.
// Parallel shafts share the same damage line, even against a small cog.
function slingLane(g, slot) {
  return (slot - (g.count-1)/2) * Math.min(17, 30/Math.max(1,g.count-1));
}
function rimPose(a) {
  const {g, slot} = a.bent, k = 1 - g.lap/MAG.lap;
  const angle = 2*Math.PI*(k + slot/g.count), d = g.dir;
  const tuck = clamp((k-.875)*8, 0, 1)**2, r = MAG.radius * (1-tuck);
  const lane = slingLane(g, slot)*tuck;
  a.x = g.x + d*Math.sin(angle)*r + Math.sin(g.pitch)*lane;
  a.y = MAG.y + Math.cos(angle)*r + d*Math.cos(g.pitch)*lane;
  const tangent = Math.atan2(-Math.sin(angle), d*Math.cos(angle));
  const turn = Math.atan2(-Math.sin(g.pitch), d*Math.cos(g.pitch)) - tangent;
  a.a = tangent + tuck*Math.atan2(Math.sin(turn), Math.cos(turn));
}
function orbit(a) {
  const {g, d, speed, slot} = a.bent;
  if (g.lap > 0) return rimPose(a);
  const to = slingAim(g, d, a);
  a.x = g.x; a.y = MAG.y;
  launchSling(a, g, to, speed);
  if (!slot) g.pitch = Math.atan2(-a.vy, Math.abs(a.vx));
  a.bent.lane = slingLane(g, slot);
  a.bent.volley = g.count;
}
function slingHome(a) {
  a.y = Math.min(a.y, GROUND_Y-2);
  a.bent = null;
  comeBack(a);
}
function flySlung(a, dt) {
  const b = a.bent, speed = Math.hypot(a.vx, a.vy);
  // A boosted arrow can cross an entire cog in one phone frame.
  const n = Math.ceil(speed*dt / 7);
  for (let i=0; i<n; i++) {
    a.x += a.vx*dt/n; a.y += a.vy*dt/n;
    b.flight += speed*dt/n;
    for (const m of mobs) if (!a.struck.has(m) && touches(m,a.x,a.y,6)) {
      a.struck.add(m);
      damage(m, 2 * (a.ally ? a.dmg : K.dmg * (a.fell || a.power || 1)), a.x-a.vx, !a.ally, a.by);
      if (!a.ally && K.blast) blast(a,m);
    }
    for (const r of rifts) if (r.open && !a.struck.has(r) && Math.hypot(a.x-r.x,a.y-floorAt(r.x)+44)<34) {
      a.struck.add(r); hitRift(r);
    }
    if (b.to.boss && Math.hypot(a.x-b.to.x,a.y-b.to.y)<11) {
      if (boss.mode === 'open' && boss.magnet === b.g) LEVEL.inWrist(a);
      return slingHome(a);
    }
    if (boss.jam && !boss.shut && !a.ally && Math.hypot(a.x-seedAt().x,a.y-seedAt().y)<HAND.seed) {
      hitCore(); return slingHome(a);
    }
    if (a.y >= GROUND_Y-2 || a.x <= LEFT+5 || a.x >= WORLD.max-5 || b.flight >= b.range) return slingHome(a);
  }
}
// Use the real wall shot, including its soldier and damage. High shots bank
// down from the parapet into the bore. Siege stones and hunting shots pass.
LEVEL.shot = (s, dt) => {
  if (!s.ally || s.by?.kind !== 'kip' || s.hunts || s.vx <= 0) return false;
  const g = magnets.find(g => !g.shut && g.x > s.x && g.x <= s.x + 200 && g.x-edge(1) === SLING_OFFSET);
  if (!g || !mobs.some(m => m.x > g.x && m.x < g.x+MAG.range)) return false;
  const angle = Math.atan2(MAG.y - s.y, g.x - s.x), speed = Math.hypot(s.vx,s.vy);
  s.a = angle; s.vx = speed*Math.cos(angle); s.vy = speed*Math.sin(angle); s.g = 0;
  if (s.x + s.vx*dt < g.x) return false;
  const a = {...s, ghost: true, struck: new Set()};
  if (!passRing(a,dt)) return false;
  s.gone = true; arrows.push(a); return true;
};
LEVEL.keeps = a => a.mode === 'orbit' || a.mode === 'slung';
LEVEL.arrow = (a, dt) => {
  if (a.mode === 'orbit') orbit(a);
  else if (a.mode === 'slung') flySlung(a,dt);
  else return false;
  return true;
};
LEVEL.reset = resetMagnets;
LEVEL.step = dt => { p.was = p.x; stepMagnets(dt); };
