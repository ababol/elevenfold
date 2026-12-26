// The Great Saw. Distances in metres, angles in radians. All horizontal
// choreography is written facing right, then reflected into the road.
import {bakeRise} from './change.js';
export const S = .05;
const {sin, cos, abs, min, max} = Math;
const step = 1 / 240;
const clamp = (x, a = 0, b = 1) => max(a, min(b, x));
function ramp(x, a, b) {
  const u = clamp((x - a) / (b - a));
  return u * u * (3 - 2 * u);
}
const beat = (t, a, b, c) => ramp(t, a, b) * ramp(t, c, b);

// Drive the two derricks independently. jib is the height of the saw
// sheave, reach its horizontal distance from the turntable. The other
// boom always has to clear the top of the playable log.
function score(p, mode, t, now, hit, distance) {
  const breath = sin(now * 3.2), sway = sin(now * 4.7);
  p.lean = .04 + .028 * breath;
  p.y = .065 * breath;
  p.jib = 11.6 + .39 * breath;
  p.reach = 10.4 + .44 * sway;
  p.log = -.02 + .032 * sway;
  p.arm = -.32 + .115 * sway;
  p.spread = .57 + .08 * breath;
  p.teeth = .64 + .14 * sway;
  p.plates = .035 + .022 * breath;
  p.track = 0;
  p.dx = 0;
  p.dy = 0;
  p.speed = 1.15;
  if (mode === 'idle') {
    // Take the load on one side, then let the wheel swing underneath.
    // The short rest after the entrance still gets a full weight shift.
    const shift = sin(6.7 * t + .74), swing = sin(6.7 * t - 1.04);
    p.lean = .025 + .12 * shift;
    p.y = -.16 * shift;
    p.jib = 11.6 - .95 * shift;
    p.log = .075 * shift;
    p.reach = 10.15 + .85 * shift;
    p.arm = -.41 + .22 * swing;
    p.dx = .50 * swing;
    p.dy = -.24 * swing * ramp(t, .73, .5);
    p.spread = .60 - .24 * shift;
    p.teeth = .64 + .23 * swing;
    p.speed = 1.05 + .25 * shift;
  } else if (mode === 'rise') {
    // Cast the empty jaws out, sink into the catch, break surface,
    // take the load a second time as the wheel clears the boards.
    const cast = beat(t, 0, .28, .62);
    const bow = ramp(t, .21, .71) * ramp(t, 1.04, .76);
    const heave = ramp(t, .78, 1.48) * ramp(t, 2.45, 1.64);
    const check = beat(t, 1.57, 2.06, 2.48);
    const strain = bow * sin(47 * t);
    p.lean = -.15 * cast + .32 * bow - .32 * heave + .18 * check + .017 * strain;
    p.y = -.38 * bow + .25 * heave - .26 * check;
    p.jib += 2.25 * cast - 7.5 * bow + 4.05 * heave - 2.4 * check + .18 * strain;
    p.reach = 10 + 2.6 * cast - 2.2 * heave + 2.3 * check;
    p.log = -.15 * cast + .17 * bow - .2 * heave + .21 * check;
    p.arm = .28 * heave - .62 * check - .29 * ramp(t, 2.15, 2.85);
    p.spread = .12 + .98 * ramp(t, 1.03, 1.8) - .5 * ramp(t, 2.22, 3.2);
    p.teeth = ramp(t, 1.26, 1.75) - .4 * ramp(t, 2.57, 3.16);
    p.speed = ramp(t, 1.06, 1.99) * (1.2 + 5.4 * ramp(t, 3.1, 2.1));
    p.dy = .67 * beat(t, 1.83, 2.13, 2.55);
  } else if (mode === 'cutWarn') {
    // The dive takes up the slack. Each pull gives a little back,
    // but leaves the boiler lower. Brace the log boom on the last dip.
    const dive = ramp(t, 0, .16), catchLoad = beat(t, .14, .21, .41);
    const pull = .54 * ramp(t, .38, .56) + .46 * ramp(t, .72, .92);
    const give = beat(t, .56, .71, .84) + beat(t, .93, 1.07, 1.18);
    const dip = ramp(t, 1.09, 1.21);
    p.lean = .22 * dive + .12 * catchLoad + .255 * pull - .086 * give + .13 * dip;
    p.y = -.13 * dive - .21 * catchLoad - .35 * pull + .14 * give - .25 * dip;
    p.jib = 11.6 - 4.65 * dive - 2.46 * catchLoad - 3.22 * pull + 1.56 * give - 1.61 * dip;
    p.log = .09 * dive + .06 * catchLoad - .12 * pull - .11 * dip - .04 * give;
    p.track = ramp(t, .06, .33);
    p.arm = -.32 * (1 - dive);
    p.spread = .66 - .29 * catchLoad - .48 * pull + .09 * give - .14 * dip;
    p.teeth = .15 + .7 * pull + .15 * dip;
    p.speed = 3 + 6 * pull;
    p.dy = -.5 * beat(t, 0, .13, .32);
  } else if (mode === 'cut') {
    const yank = ramp(t, 0, .075), drop = ramp(t, .34, .52);
    p.lean = .37 - .46 * yank + .18 * drop;
    p.y = -.4 + .53 * yank - .31 * drop;
    p.jib = 3.45 + 10.5 * yank - 6.7 * drop;
    p.log = .16 - .43 * yank + .41 * drop;
    p.track = 1;
    p.arm = 0;
    p.spread = .16 + .91 * yank - .69 * drop;
    p.teeth = 1 - .6 * drop;
    p.speed = 9.5 - 4 * drop;
  } else if (mode === 'rollWarn') {
    // Cock early, then reel the sheave steadily up and back. The
    // shudder dies away just before the full weight goes forward.
    const cock = ramp(t, 0, .17), draw = ramp(t, .23, .835);
    const cast = ramp(t, .88, 1.07);
    const strain = ramp(t, .30, .71) * ramp(t, .84, .75) * sin(32 * t - 2.45);
    p.lean = -.245 * cock - .24 * draw + .64 * cast + .069 * strain;
    p.y = -.08 * cock + .35 * draw - .49 * cast + .09 * strain;
    p.jib = 11.6 + 2.58 * cock + 2.19 * draw - 9.52 * cast - .69 * strain;
    p.reach = 10.4 - 1.62 * cock - 8.19 * draw + 11.06 * cast + .53 * strain;
    p.log = -.09 * cock + .22 * draw + .07 * cast;
    p.arm = -.32 - .75 * cock + .73 * draw + .1 * cast;
    p.spread = .57 + .17 * cock + .38 * draw - .39 * cast;
    p.teeth = .55 + .45 * draw;
    p.dx = -(.09 * cock + .26 * draw) * (1 - cast);
    p.dy = (.14 * cock + .30 * draw) * (1 - cast);
    p.speed = 1.2 + 3 * cock + 3 * draw - 4.82 * cast;
  } else if (mode === 'roll') {
    const throwOut = ramp(t, 0, .33), brake = ramp(t, .67, 1.54);
    const impact = beat(t, 0, .055, .24);
    p.lean = .07 + .11 * impact - .14 * brake;
    p.y = -.23 * impact + .05 * sway;
    p.jib = 6.7 - 2 * impact + 2.6 * throwOut - 2.4 * brake;
    p.reach = 10.8 + 3.2 * throwOut - 1.7 * brake;
    p.log = .23 + .11 * impact - .32 * throwOut + .16 * brake;
    p.arm = -.36 + 1.32 * ramp(t, .03, 1.28);
    p.spread = .97 - .47 * brake;
    p.teeth = .95 - .54 * brake;
    p.speed = 2.38;
  } else if (mode === 'stuck') {
    // The pawl catches instantly. Repeated short pulls, a long sag
    // between them. The third pull is a double take.
    const stop = beat(t, 0, .06, .29);
    const tug = beat(t, .31, .54, .99) + beat(t, 1.39, 1.58, 2.11)
      + beat(t, 2.43, 2.64, 2.96) + beat(t, 2.88, 3.05, 3.47)
      + beat(t, 3.73, 3.94, 4.51);
    p.plates = 1;
    p.speed = 0;
    p.lean = .068 + .07 * stop - .15 * tug;
    p.y = -.115 + .21 * tug - .12 * stop + .034 * sway;
    p.jib = 5.3 - 2.2 * stop + 6.5 * tug + .26 * breath;
    p.reach = 12.35 - 3.4 * tug + 1.6 * stop;
    p.log = .28 - .39 * tug + .08 * stop;
    // A close parry leaves the wheel inside the sheave, so the
    // shackle kicks outwards instead of folding through the wheels.
    const far = ramp(distance, 6, 21);
    p.arm = -.63 + 1.5 * far + (.31 - .81 * far) * tug;
    p.spread = .66 + .42 * tug + .08 * breath;
    p.teeth = .29 + .67 * tug;
  } else if (mode === 'free') {
    const rip = ramp(t, .045, .27), rebound = ramp(t, .41, .81);
    p.lean = .095 - .47 * rip + .46 * rebound;
    p.y = -.15 + .43 * rip - .49 * rebound;
    p.jib = 4.6 + 11.7 * rip - 6.1 * rebound;
    p.reach = 12.5 - 5.6 * rip + 4.4 * rebound;
    p.log = .32 - .46 * rip + .27 * rebound;
    const far = ramp(distance, 6, 21);
    p.arm = -.63 + 1.47 * far + (.41 - .93 * far) * rip + .4 * far * rebound;
    p.spread = .34 + .72 * rip - .49 * rebound;
    p.teeth = .24 + .76 * rip;
    p.dy = -1.02 * beat(t, 0, .22, .39) + 1.45 * beat(t, .35, .59, .81);
    p.speed = 4.6 * rip - 3.4 * rebound;
  }
  p.lean -= .18 * hit;
  p.y += .19 * hit;
  p.jib += 2.45 * hit;
  p.reach -= 1.1 * hit;
  p.log -= .21 * hit;
  p.spread -= .47 * hit;
  p.teeth -= .71 * hit;
}

const rates = {lean: 24, y: 29, jib: 25, reach: 21, log: 22, arm: 16,
  spread: 17, teeth: 14, plates: 32, track: 32, dx: 30, dy: 30, speed: 22};
const keys = Object.keys(rates);
const rise = bakeRise(score,rates,keys,step);
function elapsed(b, life) {
  const T = TUNE.boss;
  if (b.mode === 'idle') return (life.mode === 'rise' ? .5 : T.sawGap) - b.t;
  if (b.mode === 'roll') return 380 / 238 - b.t;
  if (b.mode === 'stuck') return (b.t > T.stuck ? T.stuckCaught : T.stuck) - b.t;
  return (T[b.mode] || 0) - b.t;
}

export function sawMotion(b, now, dt, life) {
  const s = b.saw || {x: b.x, y: -150}, mode = b.mode, dir = b.aim, jam = mode === 'stuck';
  const x = s.x * S, y = s.y * S, range = ((b.spot ?? s.x) - b.x) * S;
  const distance = abs(x - b.x * S);
  const fresh = !life.pose, changed = life.mode !== mode;
  // now advances on the 120 Hz rule clock, which can tick zero or
  // several times between draws. Discard gaps from a suspended view.
  const delta = now - (life.now ?? now);
  if (dt && abs(delta - dt) < 1 / 120 + 1e-8) dt = max(0, delta);
  const t = (jam || mode === 'idle') && !changed ? life.age + dt : max(0, elapsed(b, life));
  const hit = max(0, b.flash || 0);
  if (fresh) {
    life.goal = {};
    score(life.goal, mode, t, now, hit > 0 ? 1 : 0, distance);
    life.pose = {...life.goal};
    life.v = {};
    for (const k of keys) life.v[k] = 0;
    life.spin = life.rest = 0;
    life.dir = dir;
  }
  const p = life.pose, v = life.v, goal = life.goal;
  // Sample the countdown inside each fixed step, including the tail of
  // the previous gesture when a rule tick crosses a mode boundary.
  if (mode==='rise') rise(life,t,dir);
  else if (!fresh) life.rest += dt;
  if (hit > (life.flash || 0)) life.kick = clamp(.35 - hit, 0, .1) - dt;
  life.kick ??= 1;
  while (life.rest >= step - 1e-9) {
    life.rest -= step;
    const back = life.rest, old = changed && back > t + 1e-9;
    const h = life.kick + dt - back;
    score(goal, old ? life.mode : mode, old ? life.age + dt - back : t - back,
      now - back, beat(h, 0, .032, .17), distance);
    for (const k of keys) {
      const rate = rates[k], drag = k === 'arm' || k === 'spread' ? 1.15 : 1.52;
      v[k] += step * rate * (rate * (goal[k] - p[k]) - drag * v[k]);
      p[k] += step * v[k];
    }
    const a = life.dir + (dir - life.dir) * (1 - back / dt);
    const at = old ? life.mode : mode;
    if (at !== 'stuck' && at !== 'roll') life.spin -= a * p.speed * step;
  }
  // No slip on the road. Integrate distance even on the last rule tick.
  if (mode === 'roll' || (jam && life.mode === 'roll')) {
    if (!fresh && dt > 0) life.spin -= (x - (changed && !jam ? b.x * S + dir * 4.8 : life.x)) / 5;
    p.speed = 2.38;
    v.speed = 0;
  }
  if (jam) p.speed = v.speed = 0;
  // If a roar interrupts the entrance, finish unfurling from the
  // current fraction instead of snapping both tackle and crown into place.
  life.entrance = mode === 'rise' ? t : min(3.4, (life.entrance ?? 3.4) + dt);
  life.now = now;
  life.mode = mode;
  life.age = t;
  life.kick += dt;
  life.flash = hit;
  life.x = x;
  life.dir = dir;

  // The rules finish the recovery from below with a 1.27 m step
  // on the second rollWarn tick. Take up half before and half after.
  const winding = mode === 'rollWarn';
  if (mode === 'idle') life.low = y < 1.4;
  let dy = p.dy;
  if (mode === 'idle') dy += .58 * ramp(b.t, .24, 0) * ramp(y, 2.2, .92);
  if (winding && life.low) dy += (t < 1e-8 ? .58 : -.58 * ramp(t, .105, 0));
  const warning = winding || mode === 'cutWarn';
  const weight = warning ? ramp(b.t, 0, .13) * min(1, .58 / max(.01, Math.hypot(p.dx, dy)))
    : mode === 'rise' || mode === 'idle' || mode === 'free' ? 1 : 0;
  const ax = x + dir * weight * p.dx, ay = y + weight * dy;
  const diving = mode === 'cutWarn';
  const plumb = diving ? ramp(t, .23, .4) : mode === 'cut' ? 1 : 0;
  const track = max(plumb, clamp(p.track));
  const arm = dir * p.arm * (1 - plumb);
  // Below the planks the rule transfers the blade to the mark in one
  // tick. Feed the last visible span across before that tick.
  const lead = diving ? (b.x * S + range - ax) * ramp(t, .28, .4) : 0;
  const jawY = ay + 5.75 * cos(arm) + 1.48;
  return {
    axle: {x: ax, y: ay, z: 3.12 - 3.7 * ramp(abs(ax + lead - b.x * S), 10, 17)},
    spin: life.spin, arm, lead,
    // Match the old open lean in the furnace's local frame. Most of
    // the strain now goes into the sheaves, stacks and counterweight.
    house: {lean: jam ? clamp(.075 + .55 * p.lean, .008, .124) : p.lean,
      y: jam ? clamp(p.y, -.105, .105) : p.y},
    log: p.log, jib: max(p.jib, jawY + .85), reach: dir * p.reach * (1 - track) + range * track,
    plates: jam ? 1 : clamp(max(p.plates, b.doors || 0)),
    flex: clamp(.034 * v.spread, -.21, .21),
    spread: clamp(p.spread, .06, 1.13), teeth: clamp(p.teeth),
    grown: ramp(life.entrance, .66, 2.08),
    cast: ramp(life.entrance, 0, .44),
    dive: ramp(life.entrance, .18, .83),
    grip: ramp(life.entrance, .79, .98)
  };
}
