// How the Master of Tongs announces each attack with its whole body (motion by Astra 6.3): offsets added to the pose in boss.js. Springs, stepped at 240 a second; `life` is kept between frames.
export const REST = {
  bodyX: 0, bodyY: 0, bodyPitch: 0, bodyRoll: 0,
  houseTwist: 0, housePitch: 0, houseRoll: 0, houseY: 0,
  jibL: 0, jibR: 0, slewR: 0, funnelPitch: 0, funnelStretch: 1,
  freeClawX: 0, freeClawY: 0, freeClawZ: 0, freeGrip: null, logSwing: 0, wheelSpin: 0
};
const {sin, cos, min, max} = Math;
const step = 1 / 240;
function ease(x) {
  x = max(0, min(1, x));
  return x * x * (3 - 2 * x);
}
const ramp = (t, a, b) => ease((t - a) / (b - a));
const pulse = (t, a, b, c) => ramp(t, a, b) * ramp(t, c, b);

function pose(b, life, t, now, call) {
  const {action: mode, short, parry} = life;
  const p = Object.assign(life.goal ||= {}, REST);
  if (mode === 'fallen') return p;
  const breath = sin(now * 2.4);
  p.houseY = .026 * breath;
  p.housePitch = -.009 * breath;
  p.funnelStretch += .021 * breath;

  if (mode === 'lift' || mode === 'drop') {
    // Lift against the cable, cock high, shudder under load, then drive through the rails.
    const load = min(1, b.lift / 36) * ramp(t, .15, .8);
    const cock = (short ? ramp(t, .3, .185) : ramp(t, .7, .39)) * ramp(t, -.085, .13);
    const shake = pulse(t, .3, .17, .04) * sin(t * 66);
    const ram = pulse(t, .13, -.085, -.29);
    const rock = pulse(t, -.19, -.32, -.56);
    const lean = -cock + .75 * ram - .21 * rock + .055 * shake;
    p.bodyX = .48 * lean;
    p.bodyPitch = .031 * lean;
    p.bodyY = -.15 * cock - .2 * ram + .09 * rock;
    p.housePitch += .222 * lean - .035 * load;
    p.houseTwist = -.13 * lean;
    p.houseY += -.125 * cock + .08 * ram;
    p.jibL = -.068 * load - .226 * cock + .14 * ram - .044 * rock + .015 * shake;
    p.jibR = .24 * cock - .21 * ram;
    p.funnelPitch = -.14 * lean;
    p.logSwing = -.028 * cock + .038 * ram - .014 * rock;
  } else if (mode === 'grabWarn') {
    // Cock the boom, sweep forward over the target, then drive it down.
    const draw = ramp(t, .93, .6) * ramp(t, .2, .443);
    const snap = pulse(t, .415, .125, -.26);
    p.bodyX = -.37 * draw + .48 * snap;
    p.bodyY = .15 * draw - .13 * snap;
    p.bodyPitch = -.03 * draw + .043 * snap;
    p.housePitch += -.165 * draw + .18 * snap;
    const turn = (b.aim > 0 ? .29 : -.14) + .24 * ramp(life.range, 6, 12);
    p.houseTwist = -.42 * draw + turn * snap;
    p.houseY += .24 * snap;
    p.houseRoll = .07 * draw;
    p.jibL = .23 * draw - .17 * snap;
  } else if (mode === 'coalWarn') {
    // Vent low and wide, then fire the piston up through the stack.
    const inwards = ramp(t, 1, .48) * ramp(t, .01, .235);
    const kick = pulse(t, .21, .035, -.17);
    const recoil = pulse(t, -.1, -.24, -.49);
    p.bodyY = -.275 * inwards + .21 * kick - .08 * recoil;
    p.bodyPitch = .044 * kick;
    p.bodyX = -.16 * inwards + .32 * kick;
    p.housePitch += -.195 * inwards + .15 * kick - .045 * recoil;
    p.houseRoll = .095 * inwards;
    p.houseY += -.31 * inwards + .23 * kick;
    p.jibL = .36 * inwards - .19 * kick;
    p.freeClawY = 1.05 * inwards;
    p.jibR = .29 * inwards - .19 * kick;
    p.funnelPitch = -.25 * inwards + .29 * kick;
    p.funnelStretch += -.59 * inwards + .86 * kick - .18 * recoil;
  } else if (mode === 'roar' && b.phase === 1) {
    // Swing the furnace from cheek to cheek with the stack trailing.
    const up = ramp(t, 1.22, .97) * ramp(t, 0, .28);
    const turn = up * sin(t * 14);
    p.houseTwist = .49 * turn;
    p.houseRoll = -.15 * turn;
    p.housePitch += -.145 * up + .095 * turn;
    p.bodyX = .23 * turn;
    p.houseY += .16 * up;
    p.jibR = -.22 * up;
    p.funnelPitch = -.27 * turn;
    p.funnelStretch += .27 * up;
  } else if (mode === 'stagger') {
    // Sag onto one side and drift in a slow circle around the exposed fire.
    const sag = ramp(t, 2.1, 1.82) * ramp(t, 0, .3);
    const sway = sin(t * 4.8) * sag;
    p.bodyX = .3 * sway;
    p.bodyY = -.125 * sag;
    p.housePitch += .16 * sag + .065 * sway;
    p.houseRoll = -.175 * sag - .08 * sway;
    p.houseTwist = -.18 * sag + .19 * sway;
    p.houseY += -.14 * sag;
    p.jibL = .094 * sag;
    p.jibR = .37 * sag * (1 - b.reach);
    p.freeClawY = .7 * sag * (1 - b.reach);
    p.funnelPitch = .29 * sag + .14 * sway;
    p.funnelStretch -= .21 * sag;
  }

  // Reserve room beside the wheels for a close catch. Keep the arm
  // out on the camera side until the jaws clear, even after a parry.
  if (mode === 'grabWarn' || parry) {
    const u = parry ? t - 2.1 : t;
    const right = b.aim > 0;
    const retract = ramp(u, -.91, -.57);
    const out = ramp(u, .94, .55) * retract;
    const far = ramp(life.range, 5, 13);
    const sweep = ramp(u, .438, .24) * ramp(u, -.68, -.3);
    const cock = ramp(u, life.warning, life.warning - .345) * ramp(u, .085, .355);
    const swivel = right ? -1.04 + 1.02 * sweep : -.71 + .68 * sweep;
    // Never far from where the rules let arrows hit it.
    p.bodyX += (max(-1.6, min(0, life.range - 6.4)) + 1.15 * far * sweep) * out;
    const swivelWeight = right ? ramp(u, life.warning, life.warning - .145) * retract : out;
    p.slewR = (swivel - life.slew) * swivelWeight;
    const recover = ramp(u, -.29, -.62) * ramp(u, -1.13, -.8);
    const liftBack = right ? .31 : parry ? 1.18 : .74;
    p.jibR -= (right ? 1.24 : 1.085) * cock + .26 * sweep + liftBack * recover;
  }

  // Two whistle strokes can ride any of the larger gestures.
  const toot = pulse(call, .7, .56, .42) + pulse(call, .38, .23, .065);
  p.houseY += (b.open ? .085 : .19) * toot;
  p.funnelStretch += .53 * toot;
  p.funnelPitch += .085 * toot;
  return p;
}

// Horizontal projection of the free pulley in facing and camera axes.
function pulley(b, m, base, now) {
  const turn = max(-3.05, min(.35, base + m.slewR));
  const shoulder = -1.9 - 1.19 * max(0, min(1, (-turn * 180 / Math.PI - 68) / 55));
  const yaw = b.aim * (.74 + m.houseTwist);
  const a = .1 + .5 * b.reach + m.jibR;
  const length = 7.5 * cos(a) + 2.9 * sin(a);
  const height = 2.6 + 2.9 * cos(a) - 7.5 * sin(a);
  const along = b.aim * (shoulder * cos(yaw) + length * sin(yaw + turn));
  const depth = -shoulder * sin(yaw) + length * cos(yaw + turn);
  const lean = m.housePitch + m.bodyPitch + b.aim * .03 * sin(now * 1.1);
  return [m.bodyX + 6 * m.bodyPitch + along * cos(lean) + height * sin(lean),
    depth + height * m.houseRoll - .3];
}

const joints = Object.keys(REST).filter(k => k !== 'wheelSpin' && k !== 'freeGrip');
export function craneMotion(b, now, dt, life) {
  const m = life.position ||= {...REST};
  const v = life.speed ||= {...REST, funnelStretch: 0};
  // Match poseCrane's underlying swivel, which wraps for some target distances.
  const yaw = .74 * b.aim;
  const reaching = b.arm && (b.reach > .02 || b.mode === 'grabWarn');
  const angle = reaching ? Math.atan2(b.reachX - b.x, 44) - yaw : -1.9 * yaw;
  const slew = angle > .35 ? -3.05 : max(-3.05, min(0, angle));
  life.slew = slew + ((life.slew || 0) - slew) * Math.exp(-4.5 * dt);

  if (b.mode === 'grabWarn') life.range = b.aim * (b.reachX - b.x) * .05;
  life.range ??= 4.75;
  if (b.mode === 'grabWarn' && life.mode !== b.mode) life.warning = max(.85, b.t);
  life.warning ??= .95;

  // Carry the countdown through release and recoil across rounded rule ticks.
  const changed = life.mode !== b.mode;
  const cut = !changed && Math.abs(life.left - dt - b.t) > .001;
  if (changed || cut) {
    const ended = life.left >= 0 && life.left <= dt + 1e-6;
    const follow = ended && (
      b.mode === 'drop' && life.mode === 'lift' ||
      b.mode === 'idle' && (b.slammed > 0 || b.grabbed > 0 || life.mode === 'coalWarn')
    );
    if (!follow) {
      // If interrupted, start from the last visible claw position.
      if (life.claw) {
        m.freeClawX = life.claw.freeClawX;
        m.freeClawY = b.grabbed > 0 ? 0 : life.claw.freeClawY;
        m.freeClawZ = life.claw.freeClawZ;
        life.claw = null;
      }
      life.action = b.mode;
      life.parry = b.mode === 'stagger' && b.grabbed > 0;
      life.short = cut && b.mode === 'lift' && life.left > .55 && b.t <= .3;
      life.time = b.t + (ended ? life.left : dt);
      if (b.mode === 'drop') life.time -= .13;
      if (b.mode === 'idle' && b.slammed > 0) {
        life.action = 'drop';
        life.time = b.slammed - .43 + dt;
      } else if (b.mode === 'idle' && b.grabbed > 0) {
        life.action = 'grabWarn';
        life.time = b.grabbed - .35 + dt;
      }
    }
    life.mode = b.mode;
  }
  life.left = b.t;
  life.time -= dt;
  const mode = life.action, t = life.time;
  life.rest = (life.rest || 0) + dt;
  while (life.rest >= step - 1e-9) {
    life.rest -= step;
    const goal = pose(b, life, t + life.rest, now - life.rest, b.call + life.rest);
    for (const k of joints) {
      const rate = mode === 'fallen' ? 13 : k === 'funnelStretch' ? 36 : 27;
      v[k] += step * (rate * rate * (goal[k] - m[k]) - 1.62 * rate * v[k]);
      m[k] += step * v[k];
    }
  }
  m.wheelSpin = m.bodyX / .72;
  if (mode !== 'grabWarn' && !life.parry) return m;

  return life.claw = grabClaw(b, life, now);
}

function grabClaw(b, life, now) {
  const {position: m, time: t, range, parry} = life;
  const right = b.aim > 0;
  const strike = b.mode === 'grabWarn' ? b.t : (b.grabbed || 0) - .35;
  const u = strike === 0 ? 0 : parry ? t - 2.1 : t;

  // Cancel the stock reach under the raised pulley, then cast over
  // the log. Lead the renderer's smoothing to finish directly above X.
  const [x, z] = pulley(b, m, life.slew, now);
  const carry = ease(b.reach) * ramp(u, .195, .374);
  const high = ramp(u, life.warning, life.warning - .31) * ramp(u, .09, .295);
  const swing = (x + (right ? -.22 : .42) - range) * carry;
  const cast = ((right ? .44 : .02) + .43 * ramp(range, 5, 13)) * pulse(u, .27, .188, .125);
  const arc = right ? 7.28 * high + 1.28 * pulse(u, .405, .27, .14) : 8.15 * high;

  // Pass on the camera side. The left-facing pulley parks behind
  // the boiler, so guide the returning jaws around its outside edge.
  const front = ramp(u, .7, .52) * ramp(u, .09, .265);
  const back = ramp(u, -.15, -.4) * ramp(u, -.94, -.59);
  const clear = right ? 0 : 2.85 * ramp(range, 8, 2.25) * pulse(u, -.4, -.79, -1.08);
  const depth = (z - .4) * carry + front * (4.6 - min(z, 4.6) * carry) + 5.2 * back;

  // The jaws hang below their pivot. Brake to zero at the actual hit
  // tick, then winch up as they close, including on a parry.
  const brake = min(1.55, .42 + 17 * strike) * ramp(strike, 0, .016) * ramp(u, .26, .115);
  const close = .62 * ramp(strike, 0, -.035) + .88 * ramp(u, -.065, -.16);
  const hoist = close * ramp(u, -.62, -.37);
  const caught = parry ? ramp(strike, 0, -.16) * m.freeClawY + (right ? 0 : 1.6 * back) : 0;
  return {...m, freeGrip: strike > -.135 ? 1 : null,
    freeClawX: swing + cast + clear, freeClawY: arc + brake + hoist + caught, freeClawZ: depth};
}
