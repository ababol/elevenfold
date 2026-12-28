// THE RULE OF THE FLOOR: the ground is cloud. When she jumps off it, it swells where she stood: a small cloud rises in less than a second (Arnaud, 2026-12-28: "i like the mechanisms of hitting down arrow and it does a small cloud but maybe do that on jump instead this way mobile can do it too"). It carries whoever stands on it, throws monsters into the air (flock.js), and stands for a few seconds.
// Each player has one at a time: the next one lets the last one sink. A jump off a cloud that stands springs higher and keeps it up. A Dew Finch pops it (flock.js). Nothing swells inside the town, under a wall, in the light of an open portal, or from a ledge or a second jump.
// swells: [{x, up: 0 to 1, high: px at the top, mode: 'tell' | 'rise' | 'hold' | 'sink', t, by: whose it is (p.who), a: always null, tossed: who has been thrown already}]. The view reads it (view/world.js, hills).
const SWELL = {tell: 0.16, rise: 0.62, hold: 4, sink: 1.5, drop: 0.45, high: 62, half: 92, near: 70, clear: 84, lift: 105, rest: 0.6, zeus: 260}; // seconds, px. half: from the middle to the foot. near: closer than this to a hill a jump only keeps that hill up. clear: so far from walls and portals. lift: how much higher she jumps off a hill. zeus: no hill this close to him while he is awake, it would hide the curls of his beard. rest: from one new hill to her next. It was 2.2 until Arnaud found it too hard to get one (28 Dec 2026): now every jump off the ground brings one
let swells = [];
const hump = (s, x) => { const d = Math.abs(x - s.x) / SWELL.half; return d >= 1 ? 0 : Math.cos(d * Math.PI / 2) ** 2; };
const swellAt = x => { let y = 0; for (const s of swells) if (s.up) y = Math.max(y, s.up * s.high * hump(s, x)); return y; };
const hillAt = (x, reach = SWELL.half * 0.5) => swells.find(s => s.mode !== 'sink' && s.up > 0.3 && Math.abs(s.x - x) < reach); // a hill that stands here
const mayRise = x => !(awake() && Math.abs(x - boss.x) < SWELL.zeus) && x > edge(1) + SWELL.clear && x < WORLD.max - 40 && !rifts.some(r => r.open && Math.abs(r.x - x) < SWELL.clear) && !(gate && x > gate.foot - SWELL.half);
Object.assign(sfx, {swell: () => { tone(120, 330, 0.5, 'sine', 0.09); tone(660, 990, 0.35, 'triangle', 0.03); }, sigh: () => tone(300, 110, 0.5, 'sine', 0.05)});

function startSwell(x, by) {
  const old = swells.find(s => s.mode !== 'sink' && Math.abs(s.x - x) < SWELL.near);
  if (old) { if (old.mode === 'hold') old.t = SWELL.hold; return old; }
  for (const s of swells) if (s.by === by) sinkSwell(s);
  const s = {x, up: 0, high: SWELL.high, mode: 'tell', t: SWELL.tell, by, a: null, tossed: []}; swells.push(s); return s;
}
function sinkSwell(s, fast) { if (s.mode === 'sink') return; s.mode = 'sink'; s.fast = !!fast; if (near(s.x)) sfx.sigh(); }
const ease01 = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
function stepSwells(dt) {
  if (!dt) return;
  for (const s of swells) {
    s.t -= dt; s.v = 0; const was = s.up;
    if (s.mode === 'tell') { if (s.t <= 0) { s.mode = 'rise'; s.t = SWELL.rise; if (near(s.x)) { sfx.swell(); burst(s.x, GROUND_Y - 4, ['#fff', '#ffe0c4', '#d8ccf4'], 16, 150); } } }
    else if (s.mode === 'rise') { s.up = ease01(1 - s.t / SWELL.rise); if (s.t <= 0) { s.up = 1; s.mode = 'hold'; s.t = SWELL.hold; } }
    else if (s.mode === 'hold') { if (s.t <= 0) sinkSwell(s); }
    else s.up = Math.max(0, s.up - dt / (s.fast ? SWELL.drop : SWELL.sink));
    s.v = (s.up - was) * s.high / dt; // px a second, up is plus
  }
  swells = swells.filter(s => s.mode !== 'sink' || s.up > 0);
  for (const list of [coins, bags]) for (const c of list) if (c.y > floorAt(c.x)) c.y = floorAt(c.x);
}
Object.assign(LEVEL, {
  // The ground: flat cloud, the hills on it, and at the end the open hand of Zeus (zeus.js).
  floor: x => GROUND_Y - Math.max(swellAt(x), handAt(x)),
  arrow(a) { // an arrow in the cloud rides on it
    if (a.mode === 'stuck' && a.cloud) a.y = floorAt(a.x) + 1; return false;
  },
  lands(a) { // an arrow meets the cloud. It flies through a hill
    if (a.y <= floorAt(a.x)) return false; if (a.y < GROUND_Y) return true; if (a.ghost) return false; a.mode = 'stuck'; a.age = 0; a.rests = true; a.cloud = true; a.y = floorAt(a.x) + 1; if (K.blast) blast(a);
    burst(a.x, a.y, ['#fff', '#ffe0c4'], 5, 60); return true;
  },
  player(dt) { // she leaves the ground with a jump: the cloud swells where she stood
    p.puffRest = Math.max(0, (p.puffRest || 0) - dt); const floor = floorAt(p.x);
    if (p.rooted && !p.coyote && !p.ground && p.vy < 0) { // only a jump ends the coyote time at once
      const s = swells.find(s => s.mode !== 'sink' && s.up > 0.5 && hump(s, p.x) > 0.4);
      if (s) { if (s.mode === 'hold') s.t = SWELL.hold; p.vy = -TUNE.jump - SWELL.lift; p.bounce = true; burst(p.x, p.y, ['#fff', '#dff0ff'], 8, 90); }
      else if (!p.puffRest) { const wall = edge(1), x = p.x > wall + 20 ? Math.max(p.x, wall + SWELL.clear + 1) : p.x; if (mayRise(x)) { startSwell(x, p.who); p.puffRest = SWELL.rest; } } // right in front of the last wall it rises a step further out
      p.rooted = false;
    } else p.rooted = p.ground ? p.y > floor - 3 : p.rooted && p.coyote > dt;
    overHer(dt);
  },
});
