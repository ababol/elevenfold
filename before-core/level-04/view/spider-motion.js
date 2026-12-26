// The Hoist. Targets in metres from the deck centre, rotations in radians.
// Keep the springs separate from the constraints. A planted hand should not
// trail its hit box, but the shoulders above it should still carry momentum.
export const S = .05;
const {sin, cos, sign, PI, min, max, ceil} = Math;
const clamp = (x, a = 0, b = 1) => max(a, min(x, b));
const mix = (a, b, t) => a + (b - a) * t;
function ramp(t, a, b) {
  const u = clamp((t - a) / (b - a));
  return u * u * (3 - 2 * u);
}
const beat = (t, a, b, c) => ramp(t, a, b) * ramp(t, c, b);
const CLOSED = -Math.atan2(.23566128, 2.30639982) / .46;
const GRIP = [-6.6, 6.6, -10.6, 10.6];
const slip = [.22, .45, .04, .135];
const hand = () => ({x: 0, y: 0, z: 0, turn: 0, open: 0});
const rig = () => ({
  body: {x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0},
  claws: [hand(), hand()], brace: [hand(), hand()]
});
function place(c, x, y, turn, open = 0) {
  c.x = x; c.y = y; c.turn = turn; c.open = open;
}
// Spring the actual wrist in space. Convert back to tip coordinates for
// the view, so changing jaw width or turn cannot fling a wrist sideways.
function offset(c, direction) {
  const length = direction * (2.30639982 * cos(.46 * c.open) - .23566128 * sin(.46 * c.open));
  c.x -= length * sin(c.turn);
  c.y += length * cos(c.turn);
}

function spring(p, v, target, frequency, damping, dt, limit) {
  // Implicit midpoint step for a damped mass, stable even on slow frames.
  const half = .5 * frequency * dt, inv = 1 / (1 + half * (damping + half));
  const x = p.x, y = p.y, z = p.z;
  for (const key in target) {
    const mid = (v[key] + half * frequency * (target[key] - p[key])) * inv;
    p[key] += dt * mid;
    v[key] = 2 * mid - v[key];
  }
  // Bound translation along the path, leaving the rotational springs free.
  const length = Math.hypot(p.x - x, p.y - y, p.z - z);
  if (length > limit * dt) {
    const k = limit * dt / length;
    p.x = mix(x, p.x, k); p.y = mix(y, p.y, k); p.z = mix(z, p.z, k);
    v.x *= k; v.y *= k; v.z *= k;
  }
}
function blend(p, a, b, k) {
  for (const key in a) p[key] = mix(a[key], b[key], k);
}

function drive(d, b, now, t, x, ago = 0) {
  const m = b.mode, o = d.body, c = b.claw, s = c?.side < 0 ? -1 : 1;
  const wind = sin(2.5 * now), heave = sin(3.7 * now);
  o.x = .55 * wind; o.y = 10.9 + .32 * heave; o.z = -3.55 + .16 * wind;
  o.rx = .085 + .07 * heave; o.ry = .17 * wind; o.rz = .13 * sin(now * 2.5 + 1);
  d.pin = d.both = d.ramX = d.ramY = 0;
  for (let i = 0; i < 2; i++) {
    const q = 2 * i - 1, swing = sin(now * 3.7 + q * 1.3);
    d.claws[i].z = -.85;
    place(d.claws[i], q * (8.7 + .55 * swing), 3.4 + .67 * swing, -q * (.24 + .18 * wind), .72 + .24 * swing);
    place(d.brace[i], q * (11.5 - .4 * swing), 6.6 + .6 * swing, -q * .48);
  }
  if (m === 'punchWarn' || m === 'punch') {
    // Raise outside the support legs, point into the lane, then fold
    // the jaws into a spike during the downstroke. t = 0 is contact.
    const a = s > 0 ? 1 : 0, fist = d.claws[a], cock = ramp(t, -1.05, -.74);
    const line = ramp(t, -.89, -.26), hit = ramp(t, -.21, .08);
    const pry = ramp(t, .33, .71), recover = ramp(t, .38, .92);
    const high = cock * (1 - hit), torque = high - .8 * hit * (1 - pry);
    o.x = mix(-s * .8, clamp(x - s * 6.6, -2.12, 2.12), line) * (1 - recover);
    const bounce = beat(t, -.04, .075, .32);
    o.y = 10.7 + .6 * high - 1.95 * hit + 2.1 * pry - .86 * bounce;
    o.x += s * .55 * bounce;
    o.rz = s * (.6 * torque - .17 * bounce + .1 * beat(t, -.42, -.27, -.12));
    o.z -= .75 * high * ramp(t, -.71, -.34);
    o.ry = -s * .32 * torque; o.rx = -.1 * high + .29 * hit * (1 - pry);
    const drop = clamp((t + .17) / .17), shut = ramp(drop, .08, .96);
    const lift = 8.25 + 1.45 * ramp(t, -.67, -.19);
    const aim = mix(10.95, clamp(s * x + 1.4, 7.25, 12.45), ramp(t, -.72, -.225));
    const distance = aim - s * x;
    place(fist, mix(mix(s * aim, x, shut), s * 8.6, recover),
      lift * (1 - drop * drop) + 3.6 * pry + .74 * beat(t, .43, .64, .79),
      -s * (min(.54, distance / 10) * (1 - shut) + .22 * pry),
      mix(.94 + .23 * line, CLOSED, shut) + .82 * pry);
    fist.z -= 1.15 * ramp(Math.abs(Math.abs(x) - 5.2), 3.8, 1.5) * ramp(t, -.7, -.25) * (1 - pry);
    place(d.claws[1-a], -s * (8.1 - .9 * hit + .95 * pry) + o.x * .45, 1.1 + 4 * hit - 2 * pry, s * .55, .22);
    place(d.brace[a], s * (4.8 + 5.6 * hit) + o.x * .22, 3.15 + 5.25 * hit, -s * (.2 + .75 * hit));
    place(d.brace[1-a], -s * (11 - 3 * hit), 3 + 6 * hit, s * .5);
    d.pin = ramp(t, -.38, -.174) * ramp(t, .55, .22);
    d.index = a;
  } else if (m === 'sweepWarn' || m === 'sweep') {
    // Drop wide, drag the blades towards the eyes of the raft, wrench
    // the wrists apart one last time, then scissor in low.
    const k = clamp(t / TUNE.boss.sweep), close = ramp(k, .06, .94);
    const sink = ramp(t, -1.14, -.14), scrape = ramp(t, -.96, -.26);
    const wrench = ramp(t, -.24, -.015), width = sweepAt(k) * S;
    o.x = 0; o.y = 9.65 - 2.8 * sink - .64 * beat(t, -.36, -.1, .19)
      + 3.95 * close - 1.4 * ramp(k, .77, 1);
    o.rz = .035 * (1 - 2 * sink); o.ry = 0; o.rx = .1 + .34 * sink - .6 * close;
    for (let i = 0; i < 2; i++) {
      const q = 2 * i - 1;
      place(d.claws[i], q * (width - 3.45 + 1.85 * scrape + 1.6 * wrench),
        2.36 - 1.95 * scrape + .49 * wrench + .28 * sin(PI * k),
        -q * (.95 + .36 * scrape + .23 * close), CLOSED + 1.16 * (1 - scrape));
      place(d.brace[i], q * (13.7 + .65 * sink - 5.05 * close),
        8.2 + 3.4 * sink - 7.1 * close, q * (1.17 + .64 * sink - .39 * close));
    }
    d.both = ramp(t, -.63, -.32);
  } else if (m === 'swingWarn' || m === 'swing') {
    // The incoming timber dips into the hand. Take up slack, haul on the
    // near binding, then throw through and let the pendulum run free.
    const q = b.ram?.side < 0 ? -1 : 1, i = q > 0 ? 1 : 0;
    const pull = ramp(t, -.91, -.09), catchLog = beat(t, -1.25, -.94, -.48);
    const pitch = beat(t, -.14, .29, .83), follow = ramp(t, .14, .95);
    const release = ramp(t, 0, .4), track = cos(PI * clamp(t / TUNE.boss.swing));
    // The rule creates ram with zero coordinates for one tick.
    const ready = m === 'swingWarn' && b.ram?.y > 0;
    const dx = mix(10, ready ? q * (b.ram.x - b.x) * S : 21.7 * sin(.86), pull);
    d.ramX = q * dx;
    d.ramY = mix(4.05, ready ? b.ram.y * S : 1.05 + 21.7 * (1 - cos(.86)), pull)
      + 15 * ramp(t, -.99, -1.25) - .85 * sin(pull * PI);
    o.x = q * (2.1 + .95 * catchLog + 1.68 * pull - 5.85 * pitch - 3.78 * follow);
    o.y = 10.5 - 1.6 * catchLog + .9 * pull - 1.1 * pitch - 1.3 * ramp(t, 1.34, 1.83);
    o.ry = q * (.48 - .88 * pitch - .44 * follow);
    o.rz = q * (-.48 * catchLog + .27 * pull - .73 * pitch - .27 * follow);
    o.rx = .15 * catchLog - .15 * pull + .28 * pitch + .15 * follow;
    const scoop = ramp(t, -1.04, -.92);
    place(d.claws[i], q * mix(dx - 2.52, 7.8 - 3.3 * pitch, release),
      mix(4.4, d.ramY + .15, scoop) + 2.12 * beat(t, 0, .17, .41) - 4.4 * release,
      -q * (.65 - .46 * pull - .18 * release), 1.45 - .94 * scoop + 1.02 * release - .6 * follow);
    place(d.claws[1-i], -q * (10.7 - 2.5 * pull + 2 * pitch + .5 * follow), 6.1 - 2.5 * follow,
      -q * (1.53 - 1.92 * follow), .4 + .45 * follow);
    place(d.brace[i], q * (12.8 - 2 * pull - 2 * pitch), 8.2 - 5 * pull + 3 * pitch, q * .74);
    place(d.brace[1-i], -q * (8 + 3 * pitch + 2 * follow), 10.25 - 3.65 * follow, -q * 1.2);
    o.ry += q * .25 * follow * (track + 1) * .5;
    d.index = i; d.pin = ramp(t, -1.09, -.96) * ramp(t, .33, .09);
    d.claws[i].z += .44 * d.pin;
  } else if (m === 'breath') {
    // Buckle onto the four rail hooks, then heave about the centre
    // of the opening. The hands pool at deck height.
    const pant = sin(5.48 * t - 2.61), sag = beat(t, 0, .28, .56);
    o.rz = .155 * sin(3.2 * t) + .14 * sag; o.ry = .076 * sin(3.2 * t - .8);
    o.rx = -.13 + .215 * pant - .122 * sag;
    o.z = -3.55 + .26 * pant;
    o.x = 0; o.y = 8.1;
    for (let i = 0; i < 2; i++) {
      const q = 2 * i - 1;
      place(d.claws[i], q * (7.85 + .48 * sin(t * 3.2 + q)), .26 + .15 * pant, .16 * sin(4 * t + q), .29 + .19 * pant);
      place(d.brace[i], q * 11.6, 2.06 + .5 * sin(5.48 * t - 2.5), q * .17);
    }
  }
  const kick = b.flash > 0 && b.flash + ago <= .350001 ? ((b.flash + ago) / .35) ** 2 : 0;
  o.z -= .45 * kick; o.rx -= .085 * kick; o.rz += .34 * kick;
  for (let i = 0; i < 2; i++) offset(d.claws[i], 1);
}

// YXZ transform of [0, .48, 2.8]. Steer the mass first, then
// constrain the opening itself once the upper legs have caught it.
function opening(target, o, t) {
  const pant = sin(5.48 * t - 2.61);
  const z = 2.8 * cos(o.rx) + .48 * cos(o.rz) * sin(o.rx);
  target.x = .13 * sin(3.2 * t) + .48 * sin(o.rz) * cos(o.ry) - z * sin(o.ry);
  target.y = 9.42 + .15 * pant - .48 * cos(o.rz) * cos(o.rx) + 2.8 * sin(o.rx);
}

// A long haul at nearly constant line speed with a short take-up
// and brake. Leave enough time for the hooks to bite during the roll.
function travel(t, end, ease) {
  t = clamp(t, 0, end);
  return (t < ease ? t*t / (2*ease) : t > end-ease
    ? end-ease - (end-t)**2 / (2*ease) : t - ease*.5) / (end-ease);
}

export function spiderMotion(b, now, dt, life) {
  const T = TUNE.boss, m = b.mode;
  const fresh = !life.pose || (life.mode === 'fallen' && m !== 'fallen');
  if (fresh) life.speed = rig();
  const pose = life.pose ||= {...rig(), grips: GRIP.map(x => ({x, y: 15.05})), fold: Array(8).fill(0)};
  const d = life.goal ||= rig(), v = life.speed, p = life.mass ||= rig();
  const x = ((b.claw?.x ?? b.x) - b.x) * S;
  const t = m === 'fallen' ? T.fall - (b.crumble ?? T.fall) : (T[m] || 0) - (b.t || 0)
    - (m.endsWith('Warn') ? T[m] || 0 : 0);
  // Start a free motion from the last displayed contacts. Preserve the
  // spring history across each warning/strike pair.
  const changed = !fresh && life.mode !== m && life.mode !== m + 'Warn';
  if (changed && m === 'fallen') life.release = {...pose.body};
  if (changed && life.mode === 'hoist' && life.aloft < .62) {
    life.unfold = {age: 0, fold: pose.fold.slice(), grips: pose.grips.map(g => ({...g}))};
  }
  if (fresh || (m !== 'idle' && m !== 'roar')) life.unfold = null;
  life.aloft = b.aloft ?? 0;
  if (changed) {
    Object.assign(p.body, pose.body);
    for (let i = 0; i < 2; i++) {
      const c = pose.claws[i];
      Object.assign(p.claws[i], c);
      offset(p.claws[i], 1);
      Object.assign(p.brace[i], pose.brace[i]);
      v.claws[i].x = clamp(v.claws[i].x, -12, 12);
      v.claws[i].y = clamp(v.claws[i].y, -8, 8);
    }
    // A successful parry bypasses the punch frame in the rules.
    if (life.mode === 'punchWarn' && m === 'breath' && life.left <= .11) {
      const fist = p.claws[b.claw?.side > 0 ? 1 : 0];
      place(fist, x, 0, 0, CLOSED);
      offset(fist, 1);
    }
  }
  life.mode = m; life.left = b.t;
  const elapsed = m.endsWith('Warn') ? t + T[m] : t;
  const delta = changed && T[m] ? min(dt, max(0, elapsed)) : dt;
  const steps = fresh ? 1 : max(1, ceil(delta * 240)), h = fresh ? 0 : delta / steps;
  for (let n = 1; n <= steps; n++) {
    const ago = (steps - n + .5) * h;
    drive(d, b, now - ago, t - ago, h ? mix(life.x ?? x, x, (n - .5) / steps) : x, ago);
    if (fresh) {
      Object.assign(p.body, d.body);
      for (let i = 0; i < 2; i++) {
        Object.assign(p.claws[i], d.claws[i]);
        Object.assign(p.brace[i], d.brace[i]);
      }
    } else {
      const returning = m === 'idle' || m === 'roar';
      const oldX = p.body.x, oldY = p.body.y, oldZ = p.body.z;
      const at = t - ago + .5 * h;
      // Take up the load progressively on the first tenth of a warning.
      const load = m.endsWith('Warn') ? .24 + .76 * ramp(at + T[m], 0, .1) : 1;
      spring(p.body, v.body, d.body, returning ? 8 : 19, 1.35, h, 7.7 * load);
      if (m === 'breath' && at > .12 && h) {
        // Spend the first half-second taking up the slack after a parry.
        // Transfer translation to the opening without snapping to its axis.
        opening(d.body, p.body, at);
        const w = ramp(at, .12, .39);
        const dx = mix(p.body.x, d.body.x, w) - oldX;
        const dy = mix(p.body.y, d.body.y, w) - oldY;
        const dz = p.body.z - oldZ;
        const f = at >= .5 ? 1 : min(1, 7.8 * h / max(.000001, Math.hypot(dx, dy, dz)));
        p.body.x = oldX + f * dx;
        p.body.y = oldY + f * dy;
        p.body.z = oldZ + f * dz;
        v.body.x = f * dx / h; v.body.y = f * dy / h;
      }
      for (let i = 0; i < 2; i++) {
        spring(p.claws[i], v.claws[i], d.claws[i], returning ? 8 : 19, 1.37, h, 27 * load);
        spring(p.brace[i], v.brace[i], d.brace[i], returning ? 8 : 13, 1.38, h, 26 * load);
      }
    }
  }
  if (h) drive(d, b, now, t, x);
  life.x = x;
  const o = pose.body;
  Object.assign(o, p.body);
  for (let i = 0; i < 2; i++) {
    blend(pose.claws[i], p.claws[i], d.claws[i], i === d.index ? max(d.pin, d.both) : d.both);
    offset(pose.claws[i], -1);
    Object.assign(pose.brace[i], p.brace[i]);
  }
  pose.fire = 1; pose.gone = false; pose.limp = 0;
  pose.deck = .005 * sin(now * 2.2) * (1 - d.pin); pose.fold.fill(0);
  pose.ramX = d.ramX; pose.ramY = d.ramY;
  if (m === 'breath') {
    if (t >= .5) opening(o, o, t);
    pose.fire = 1.24 + .32 * sin(5.48 * t - 2.61);
  }
  if (m === 'hoist') {
    const was = ((b.wasX ?? b.x) - b.x) * S, q = sign(was) || 1;
    // On a long crossing, trade some vertical travel for time to get
    // under the rails. Start reaching for them while still in the slings.
    const far = ramp(Math.abs(was), 20, 31);
    const dock = max(3.08, Math.abs(was) / (6.4 + .93 * far) + .22);
    const cross = travel(t, dock, .22), flip = ramp(t, .26, 1.95 + .48 * far);
    const settle = ramp(t, min(dock, 3.98), 4.55), load = beat(t, 1.06, 1.91, 2.78);
    // Skip the overshoot if the idle springs have to finish the crossing.
    const recoil = -q * .61 * beat(t, dock - .04, dock + .33, dock + 1.17);
    o.x = was * (1 - cross) + mix(recoil, o.x, settle) * ramp(dock, 4.28, 4.02);
    o.y = mix(8.9 - .32 * beat(t, 0, .13, .43) + (2.72 - .83 * far) * ramp(t, .23, 1.17 + .13 * far)
      - (2.08 - .85 * far) * load - (.75 - .83 * far) * ramp(t, 2.71, 3.41), o.y, settle);
    o.z = mix(-.3, o.z, travel(t, min(dock, 4.55), .22));
    o.rz = mix(q * (-PI * (1 - flip) + .4 * beat(t, 1.54, 2.09, 2.69) + .12 * sin(5 * t) * flip), o.rz, settle);
    o.ry = mix(-q * .59, o.ry, flip);
    o.rx = mix(.36 * sin(PI * flip) - .33 * load, o.rx, settle);
    pose.deck += q * .016 * load;
    for (let i = 0; i < 8; i++) {
      const start = i < 4 ? mix(.88 + i * .12, .03 + i * .017, far * far) : .39 + (i - 4) * .115;
      pose.fold[i] = 1 - ramp(t, start, start + 1.35);
    }
    for (let i = 0; i < 4; i++) {
      const catchRail = ramp(b.aloft ?? 0, .34 + i * .023, .56 + i * .02);
      const g = pose.grips[i];
      g.y = mix(12 + .8 * sin(6 * t + i), 15.05, catchRail);
      const start = .34 + i * .023 - .32 * far;
      const reach = travel((b.aloft ?? 0) - start, mix(.56 + i * .02, .62, far) - start, .1 - .05 * far);
      g.x = mix(o.x + sign(GRIP[i]) * (i < 2 ? 5 : 10.6), GRIP[i], mix(catchRail, reach, far));
    }
    const sway = 1 - ramp(t, 2.88, 3.84 + .65 * far);
    for (let i = 0; i < 2; i++) {
      pose.claws[i].x += o.x * sway;
      pose.brace[i].x += o.x * sway;
    }
  } else {
    for (let i = 0; i < 4; i++) { pose.grips[i].x = GRIP[i]; pose.grips[i].y = 15.05; }
    // A roar may interrupt the lift before the feet have unfolded.
    const u = life.unfold;
    if (u) {
      u.age += dt;
      const weight = ramp(u.age, .36, 0);
      for (let i = 0; i < 8; i++) pose.fold[i] = u.fold[i] * weight;
      for (let i = 0; i < 4; i++) blend(pose.grips[i], pose.grips[i], u.grips[i], weight);
      if (!weight) life.unfold = null;
    }
  }
  if (m === 'fallen') {
    const f = clamp((t - .45) / 1.25);
    pose.limp = ramp(t, 0, .5); pose.gone = t >= 1.7;
    o.x = (1 - f) * (1.6 * sin(t * 5) * ramp(t, .08, .55) - 8 * f);
    o.y = 10.6 - 1.9 * ramp(t, .05, .45) - 120.7 * f * f;
    o.z = -3.5 - 296.5 * f ** 2.35;
    o.rz = .58 * ramp(t, 0, .45) - 5.2 * f * f;
    o.rx = -.75 * ramp(t, 0, .57) + 4.5 * f; o.ry = 2.4 * f;
    if (life.release && t < .23) blend(o, life.release, o, ramp(t, 0, .23));
    for (let i = 0; i < 8; i++) {
      const start = i < 4 ? slip[i] : .07 * (i - 4);
      pose.fold[i] = ramp(t, start, start + .18);
    }
  }
  return pose;
}
