const {sin, cos, exp, abs, min, max, PI, hypot, atan2, acos} = Math;
const TAU = 2 * PI, SIZE = .775, YAW = PI / 2 - .34;
const mix = (a, b, t) => a + (b - a) * t;
const clamp = x => max(0, min(1, x));
const smooth = t => t * t * (3 - 2 * t);
const ease = (a, b, x) => smooth(clamp((x - a) / (b - a)));
const wrap = x => x - Math.floor(x);
const pulse = t => sin(PI * clamp(t)) ** 2;
const follow = (a, b, rate, dt) => mix(a, b, 1 - exp(-rate * dt));

// Limit the turn of a joint if another action cuts the pose short.
function bend(a, b, rate, dt) {
  const d = 5.95 * dt;
  return a + max(-d, min(d, (b - a) * (1 - exp(-rate * dt))));
}

function start(f, m, s) {
  const seed = wrap((f.shown?.phase ?? Math.random()) + (m.sway || 0) * .37);
  const feet = ['FL','FR','BL','BR'].map((name, i) => {
    const leg = f.J['leg' + name], shin = f.J['shin' + name], hoof = f.J['hoof' + name];
    const a = shin.position, b = hoof.position;
    return {leg, shin, hoof, front:i < 2, side:i % 2 ? -1 : 1,
      l:hypot(a.y, a.z) / SIZE, r:hypot(b.y, b.z) / SIZE,
      upper:atan2(-a.z, -a.y), lower:atan2(-b.z, -b.y),
      x:0, y:0, toe:0, lock:0, last:1, target:0, fromX:0, fromY:0, fromToe:0};
  });
  f.fresh = false;
  return {feet, phase:seed, run:s.run, speed:abs(m.vx) / 20, vy:m.vy,
    scale:SIZE * f.size * (m.tough ? 1.1 : 1) * cos(.34),
    rhythm:1 + .036 * sin(31 * seed), bounce:1 + .09 * cos(23 * seed),
    quiet:0, pawAt:1.55 + 1.65*seed, time:seed * 11, face:m.face, turn:m.face, pivot:1, turnFrom:m.face,
    state:'', age:0, landed:1, travel:0, flash:0, hit:1,
    up:0, proud:0, height:0, bank:0, hop:0, impact:1, pitch:0, shift:0, neck:0, head:0, jaw:0, look:0, roll:0,
    tail:0, tip:0, tuft:0, sway:0, flick:0};
}

// Work in the calf's own units. The front knees point forward, the hocks back.
function solve(v, foot) {
  const {leg, shin, hoof, l, r} = foot, a = leg.position;
  const c = cos(v.pitch), s = sin(v.pitch);
  const lift = mix(foot.y, .405, v.hop**.56) + .14*v.kick;
  const z = foot.x * (1 - .76*v.hop) - v.shift + (a.z * (1 - c) - a.y * s) / SIZE;
  const h = 1.18 + v.up + (a.y * c - a.z * s) / SIZE - .123 - lift;
  const d = hypot(z, h), soft = .049 - .041*v.proud, limit = l + r - soft - .006 + .004*v.proud;
  const reach = d < limit ? max(d, abs(l - r) + .001) : limit + soft * (1 - exp((limit - d) / soft));
  const axis = atan2(-z, h), sign = foot.front ? -1 : 1;
  const up = axis + sign * acos((l*l + reach*reach - r*r) / (2*l*reach)) - foot.upper;
  const down = axis - sign * acos((r*r + reach*reach - l*l) / (2*r*reach)) - foot.lower;
  leg.rotation.x = up - v.pitch;
  shin.rotation.x = down - up;
  hoof.rotation.x = mix(foot.toe, .6, v.hop) - down;
}

function change(v, state) {
  if (v.state === 'air') {
    v.impact = .7 + .3*ease(60, 260, v.vy);
    v.landed = 0;
    v.travel = 0;
  }
  v.fromUp = v.height - .13*v.hop;
  v.fromPitch = v.pitch + .095*v.hop;
  v.fromNeck = v.neck;
  v.fromHead = v.head;
  v.age = v.state ? 0 : 1;
  v.entrySpeed = v.speed;
  v.brake = 0;
  v.state = state;
  for (let i = 0; i < 4; i++) {
    const p = v.feet[i];
    p.fromX = p.x;
    p.fromY = p.y;
    p.fromToe = p.toe;
    p.lock = 0;
    p.last = 1;
  }
}

function step(v, m, dt, distance, vy) {
  const speed = abs(m.vx) / 20;
  const state = !m.ground ? 'air' : m.mode === 'walk' || m.mode === 'flee' ? 'go' : m.mode;
  if (state !== v.state || (state === 'go' && speed && v.quiet > 1)) change(v, state);
  if (m.face !== v.face) {
    v.face = m.face;
    v.turnFrom = v.turn;
    v.pivot = 0;
  }
  const warn = state === 'warn';
  v.pivot = min(1, v.pivot + dt / (warn ? .14 : .235));
  v.turn = mix(v.turnFrom, v.face, smooth(v.pivot));
  const hop = max(pulse(v.pivot) * (warn ? .46 : 1), v.hop - 13*dt), lean = hop * v.face;
  v.hop = hop;
  v.bank = bend(v.bank, -.18*lean, 56, dt);
  v.age += dt;
  v.hit += dt;
  v.landed += dt;
  if (v.landed < .32) v.travel += distance;
  v.brake = min(.37, v.brake + distance / v.scale);
  v.time += dt * v.rhythm;
  const time = v.time, kick = ease(0, .068, v.hit) * ease(.233, .118, v.hit);
  v.kick = kick;
  v.speed = follow(v.speed, speed, 14 + 6*max(0, speed - v.speed - 2), dt);

  // Phase advances only by the distance travelled.
  // Finish the last stride before spreading the feet in a stun.
  const dazed = state === 'stun', pace = dazed ? v.entrySpeed : v.speed;
  const trot = ease(1.35, 3.45, pace), bound = ease(3.55, 5.85, pace);
  const fast = ease(6.4, 12, pace), moving = ease(.05, .95, v.speed);
  const stride = (.84 + .63 * trot + .83 * bound + .81 * fast) * v.rhythm;
  v.phase = wrap(v.phase + distance / stride);
  const w = TAU * v.phase, length = stride / v.scale;
  const duty = mix(mix(.62, .405, trot), .195 - .041 * fast, bound);

  const t = v.landed, land = v.impact * pulse(t / .19), rebound = pulse((t - .13) / .19);
  const breath = sin(2.85*time), scan = time % 6.1;
  const glance = ease(.5, 1.34, scan) * ease(3.08, 2.14, scan);
  v.quiet = (state === 'rest' || state === 'go') && !speed ? v.quiet + dt*v.rhythm : 0;
  const scrape = v.quiet % 8.3 - v.pawAt, paw = wrap(scrape / .78);
  const rock = pulse((scan - 3.4)/2.3);
  const wait = state === 'go' ? 1 - moving : state === 'rest' ? ease(.42, .78, v.age) : 0;
  const rise = ease(10, -155, vy), fall = ease(-20, 165, vy);
  const high = ease(170, 375, abs(vy)), fly = state === 'air';
  const gait = state === 'go' ? moving : dazed ? ease(0, 1.5, speed) : 0;

  const pawing = wait * ease(-.38, 0, scrape) * ease(1.95, 1.56, scrape);
  const idle = wait * (1 - pawing);
  const rake = scrape > 0 && scrape < 1.56 ? pawing * pulse((paw - .34)/.62) : 0;
  v.proud = follow(v.proud, wait, 16, dt);
  let up = mix(-.018, .014 + .005*breath - .012*rock, wait) - .06*pawing - .035*rake;
  let pitch = -.004*wait - .005*breath*idle + .016*rock*wait + .06*pawing;
  let neck = -.055 - .125*wait + .072*breath*wait - .077*glance*idle + .205*pawing + .083*rake;
  let head = .035 - .042*glance*idle + .065*rock*wait + .09*pawing;
  let shift = wait*(.052 - .145*rock + .027*breath) + .05*pawing - .065*rake;
  let look = -v.turn * idle * (.87*glance - .24*rock);
  let jaw = .025 + .025 * breath;
  if (state === 'go') {
    const bounce = mix(-(.015 + .022 * trot) * cos(2*w + .7), (.092 - .043 * fast) * cos(w + 2.2), bound);
    up = mix(up, -.06 - .039*trot + bounce * v.bounce, moving);
    pitch = mix(pitch, mix(.023 * sin(2*w), -(.108 - .043*fast) * cos(w + .32), bound), moving);
    neck = mix(neck, -.055 + .053 * sin(2*w) * (1-bound) + bound * (.045 + .084*cos(w - .65)), moving);
    head = mix(head, .03 + .055 * sin(w - .5) * bound, moving);
    shift *= 1 - moving;
    look *= 1 - moving;
    jaw = .03 + .036 * bound * (1 + sin(w - .7));
  } else if (warn) {
    // Fold the hocks under the rump, keeping the eyes on the target.
    const gather = ease(.36, .225, m.t), release = ease(.115, 0, m.t);
    up = -.14 - .18*gather + .234*release;
    pitch = -.055 - .071*gather - .095*release;
    shift = -.075 - .195*gather + .355*release;
    neck = .2 + .275*gather - .55*release;
    head = -.145 - .22*gather + .365*release;
    look = 0;
    jaw = .018;
  } else if (fly) {
    up = -.045 + .065 * rise;
    pitch = (.225 + .11*high) * (fall - rise);
    neck = -.14 * rise - .065 * fall;
    head = -.055 * rise + .055 * fall;
    shift = look = 0;
    jaw = .115;
  } else if (dazed) {
    const sway = sin(5.1*time);
    up = -.122 + .021 * breath;
    shift = .046 + .086*sway;
    pitch = .04 - .04*sway;
    neck = .232 + .079*sin(5.1*time - .6);
    head = -.025 + .06*sway;
    look = -v.turn * (.165 + .535*sway);
    jaw = .063;
  }

  const blend = ease(0, warn ? .09 : fly ? .1 : .116, v.age);
  const load = land * (warn ? .25 : 1);
  up = mix(mix(v.fromUp, up, blend), .054, kick) + .13*hop - .164*load + .042*rebound;
  pitch = mix(mix(v.fromPitch, pitch, blend), -.216, kick) - .095*hop + .082*load - .06*rebound;
  shift = mix(shift, -.34, kick);
  neck = mix(mix(v.fromNeck, neck, blend), -.215, kick) + .105*load;
  head = mix(mix(v.fromHead, head, blend), -.105, kick) + .085*load;
  v.height = follow(v.height, up, 74, dt);
  v.up = follow(v.up, v.height, 74, dt);
  v.shift = follow(v.shift, shift, 30, dt);
  v.pitch = bend(v.pitch, pitch, 41, dt);
  v.neck = bend(v.neck, neck, 25, dt);
  v.head = bend(v.head, head, 20, dt);
  v.jaw = follow(v.jaw, jaw + .23*kick, 16, dt);
  v.look = bend(v.look, look + .48*lean, 22, dt);
  v.roll = bend(v.roll, dazed ? -.168 + .15*cos(5.1*time) : -.23*lean - .045*idle*glance, 19, dt);

  v.tuft = follow(v.tuft, .12*gait*sin(w) + .36*v.pitch + .23*kick + .04*breath, 19, dt);
  const flick = pulse((time % 3.7 - 1) / .7);
  v.tail = follow(v.tail, .13 + .61*gait + .33*bound*gait*sin(w) + .45*flick + (fly ? .66 : 0), 16, dt);
  v.tip = follow(v.tip, .6*v.tail - .14 + .65*gait*bound*sin(w - 1.48), 20, dt);
  v.sway = follow(v.sway, .21*sin(time*2) + .95*flick - .65*lean, 13, dt);
  v.flick = follow(v.flick, v.sway, 9, dt);

  for (let i = 0; i < 4; i++) {
    const p = v.feet[i], front = p.front, side = p.side;
    let x = (.132 - .015*wait)*side*v.turn + (front ? .035 : -.012)*wait, y = 0, toe = 0;
    if (gait) {
      const beat = front ? .25 + side*.25 : .25*side - .25*trot;
      const center = mix(beat, (front ? .36 : 0) + side*.053, bound);
      const phase = wrap(v.phase - center + duty/2);
      const swing = clamp((phase - duty) / (1 - duty));
      const lift = sin(PI*swing) ** 1.24;
      const sweep = mix(smooth(swing), swing**3 * (10 + swing * (6*swing - 15)), .35);
      const target = length * (duty/2 - phase + sweep);
      // Keep the planted hoof fixed as the stride and beats change.
      if (p.last < .115 && lift < .115 && v.age > dt && v.speed > .9)
        p.lock = max(-.35, min(.35, p.lock + p.target - target - distance / v.scale));
      else p.lock *= exp(-dt * 100 * ease(.115, .45, lift));
      p.target = target;
      p.last = lift;
      const gatherLeg = (front ? 1 : -1) * lift**2 * bound * (.065 + .095*fast);
      x = mix(x, target + p.lock + gatherLeg, gait);
      y = lift * (.17 + .124*trot + .104*bound - .018*fast) * gait;
      toe = lift**1.65 * (.42 + .315*bound) * (1.35 - swing) * gait;
    }
    if (warn) {
      x = front ? .402 + .031*side*v.turn : -.105 + .09*side*v.turn;
      x += min(.34, speed*speed / (90*v.scale));
    } else if (fly) {
      x = front ? .81 - 1.07*rise - .265*fall : -.76 - .1*rise + .8*fall;
      x += side * (front ? .145 : -.145);
      y = front ? .325 + .15*rise - .325*fall : .33 - .2*rise + .012*fall;
      toe = front ? .17 + .87*rise - .17*fall : .68 - .36*fall;
    } else if (dazed) {
      const stop = (4.38 + .38*side - (front ? 0 : .42) - speed) / 3.25;
      const settle = ease(.15,.83,stop);
      x = mix(x, (front ? .025 : -.15) + side*.21*v.turn + min(.44, speed*speed/(40*v.scale)), settle);
      y = mix(y, 0, settle) + .15*pulse(stop)**.74;
      toe *= 1 - settle;
    } else if (t < .32 && state === 'rest') {
      // One more step as the rules slow the calf to a stop.
      const d = v.travel / v.scale;
      const u = front ? (t - .066 - side*.022)/.132 : t/(.184 + .018*side);
      const catchX = front ? .545 + .145*side - d : -.12 - side*.14;
      x += speed*speed / (70*v.scale);
      x = mix(catchX, x, ease(.125,.875,u));
      y = front ? .22*pulse(u) : .32*(1-ease(.28,1,u));
      toe = y * 1.45;
    } else if (wait && scrape >= 0 && scrape < 1.56 && front && side === Math.sign(v.turn)) {
      // Twice: lift, extend, rake the ground, replace.
      const weight = pawing * v.turn**2;
      x += weight * (.405*ease(.08,.35,paw) - .69*ease(.46,.79,paw) + .285*ease(.8,1,paw));
      y += weight * (.318*pulse(paw/.48) + .09*pulse((paw-.77)/.23));
      toe = mix(toe, y*1.55, weight);
    }
    const braking = dazed && v.entrySpeed > 4 && t > .25;
    const stepIn = warn || (state === 'go' && moving && t > .25) || (dazed && !braking);
    const u = v.age / (front ? .136 : .151);
    let plant = ease(0, fly ? .104 : .127, v.age);
    if (stepIn) plant = ease(.16,.84,u);
    if (braking || (state === 'rest' && t < .32 && front)) plant = 1;
    const brace = stepIn ? v.brake : 0;
    p.x = mix(p.fromX - brace, x, plant);
    p.y = mix(p.fromY, y, plant) + (stepIn ? .161*pulse(u)**.72 : 0);
    p.toe = mix(p.fromToe, toe, plant);
    if (t < .13 && state === 'go') {
      // Catch the landing on the forefeet before returning to the stride.
      const catchStep = 1 - ease(.032, .13, t);
      p.x = mix(p.x, front ? .5 + side*.1 - v.travel/v.scale : -.08, catchStep);
      p.y = mix(p.y, front ? 0 : .3, catchStep);
      p.toe = mix(p.toe, front ? 0 : .35, catchStep);
    }
  }
}

export function poseCalf(f, m, s, dt) {
  if (f.fresh || !f.calf) f.calf = start(f, m, s);
  else if (!dt) return;
  const v = f.calf, J = f.J;
  if (m.flash > v.flash) v.hit = 0;
  v.flash = m.flash;
  // Sample the stance and the follow-through even on a long frame.
  const steps = max(1, Math.ceil(dt * 120)), distance = max(0, s.run - v.run);
  for (let i = 1; i <= steps; i++)
    step(v, m, dt/steps, distance/steps, mix(v.vy, m.vy, i/steps));
  v.run = s.run;
  v.vy = m.vy;
  f.rig.scale.setScalar(f.size);
  f.rig.rotation.set(0, v.turn * YAW, 0);
  f.hot.value = s.warn ? 1 : 0;
  J.body.position.set(0, (1.18 + v.up)*SIZE, (v.shift - .009)*SIZE);
  J.body.rotation.set(v.pitch, 0, v.bank);
  J.neck.rotation.set(v.neck, .4*v.look, 0);
  J.head.rotation.set(v.head, .6*v.look, v.roll);
  J.jaw.rotation.x = v.jaw;
  J.tailA.rotation.set(v.tail, v.sway, 0);
  J.tailB.rotation.set(v.tip, v.flick, 0);
  J.mane0.rotation.x = v.tuft;
  J.mane1.rotation.x = v.tuft * .85;
  J.mane2.rotation.x = v.tuft * .65;
  for (let i = 0; i < 4; i++) solve(v, v.feet[i]);
}
