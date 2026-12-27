// THE RULE OF THE FLOOR: the ground is cloud. An arrow that goes into it from above makes the cloud swell: a hill rises in less than a second. It carries whoever stands on it, throws monsters into the air (flock.js), and stands as long as the arrow is in it, a few seconds at most.
// The hill holds its arrow. When it sinks, the arrow flies back to her by itself. If a Dew Finch steals the arrow (flock.js), the hill drops at once. Nothing swells inside the town, under a wall, or in the light of an open portal.
// swells: [{x, up: 0 to 1, high: px at the top, mode: 'tell' | 'rise' | 'hold' | 'sink', t, a: its arrow, tossed: who has been thrown already}]. The view reads it (view/world.js, hills).
const SWELL = {tell: 0.16, rise: 0.62, hold: 5, sink: 1.5, drop: 0.45, high: 62, half: 92, most: 4, near: 70, clear: 84, lift: 105, steep: 200}; // seconds, px. half: from the middle to the foot. near: closer than this to a hill an arrow only keeps that hill up. clear: so far from walls and portals. lift: how much higher she jumps off a hill that is rising. steep: how fast an arrow has to come down, px a second: one shot down on purpose does, a level shot that drops at its end doesn't
let swells = [];
const hump = (s, x) => { const d = Math.abs(x - s.x) / SWELL.half; return d >= 1 ? 0 : Math.cos(d * Math.PI / 2) ** 2; };
const swellAt = x => { let y = 0; for (const s of swells) if (s.up) y = Math.max(y, s.up * s.high * hump(s, x)); return y; };
const hillAt = (x, reach = SWELL.half * 0.5) => swells.find(s => s.mode !== 'sink' && s.up > 0.3 && Math.abs(s.x - x) < reach); // a hill that stands here
const mayRise = x => x > edge(1) + SWELL.clear && x < WORLD.max - 40 && !rifts.some(r => r.open && Math.abs(r.x - x) < SWELL.clear) && !(gate && x > gate.foot - SWELL.half);
Object.assign(sfx, {swell: () => { tone(120, 330, 0.5, 'sine', 0.09); tone(660, 990, 0.35, 'triangle', 0.03); }, sigh: () => tone(300, 110, 0.5, 'sine', 0.05)});

function startSwell(x, a) {
  const old = swells.find(s => s.mode !== 'sink' && Math.abs(s.x - x) < SWELL.near);
  if (old) { if (old.a !== a && !arrows.includes(old.a)) old.a = a; if (old.mode === 'hold') old.t = SWELL.hold; return old; }
  if (swells.filter(s => s.mode !== 'sink').length >= SWELL.most) sinkSwell(swells.filter(s => s.mode !== 'sink')[0]);
  const s = {x, up: 0, high: SWELL.high, mode: 'tell', t: SWELL.tell, a, tossed: []}; swells.push(s); return s;
}
function sinkSwell(s, fast) { if (s.mode === 'sink') return; const a = s.a; s.mode = 'sink'; s.fast = !!fast; s.a = null; if (a && a.mode === 'stuck' && arrows.includes(a)) { own(a); comeBack(a); own(); } if (near(s.x)) sfx.sigh(); }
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
    if (s.a && s.mode !== 'sink' && (s.a.gone || s.a.mode !== 'stuck' || !arrows.includes(s.a))) sinkSwell(s, true); // its arrow is gone
  }
  swells = swells.filter(s => s.mode !== 'sink' || s.up > 0);
  for (const list of [coins, bags]) for (const c of list) if (c.y > floorAt(c.x)) c.y = floorAt(c.x);
}
Object.assign(LEVEL, {
  // The ground: flat cloud, the hills on it, and at the end the open hand of Zeus (zeus.js).
  floor: x => GROUND_Y - Math.max(swellAt(x), handAt(x)),
  arrow(a) { // an arrow in the cloud rides on it; the hill holds it until it sinks
    if (a.mode !== 'stuck' || !a.cloud) return false; a.y = floorAt(a.x) + 1; return swells.some(s => s.a === a && s.mode !== 'sink');
  },
  lands(a) { // an arrow meets the cloud. A level one flies through a hill
    if (a.y <= floorAt(a.x)) return false; if (a.vy < SWELL.steep && a.y < GROUND_Y) return true; if (a.ghost) return false; a.mode = 'stuck'; a.age = 0; a.rests = true; a.cloud = true; a.y = floorAt(a.x) + 1; if (K.blast) blast(a);
    burst(a.x, a.y, ['#fff', '#ffe0c4'], 5, 60); if (mayRise(a.x) && a.vy >= SWELL.steep) startSwell(a.x, a); return true; // a spent arrow that only slides in does nothing
  },
  player(dt) { // a hill that is just rising throws her higher when she jumps
    const s = swells.find(s => s.mode === 'rise' && hump(s, p.x) > 0.25), leaps = p.vy < -TUNE.jump * 0.97; if (s && leaps && !p.sprung && p.y > GROUND_Y - s.high - 12) { p.vy -= SWELL.lift; p.bounce = true; p.sprung = true; burst(p.x, p.y, ['#fff', '#ffe0c4'], 8, 90); } if (p.ground) p.sprung = false;
    overHer(dt);
  },
});
