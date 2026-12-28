import {wakeOf} from './wake.js';

const {sin} = Math;
const mix = (a, b, k) => a + (b - a) * k;
function ramp(t, a, b) {
  const x = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return x*x*(3 - 2*x);
}
const pulse = (t, a, b, c) => ramp(t, a, b) * ramp(t, c, b);

// Start from the first frame of the real high idle. The legs solve against
// the lowered shoulders before the folded neck and wings go on top.
export function binding(f, solids) {
  const J = f.J, idle = {mode: 'high', t: 3, length: 3, phase: 1, face: -1, side: 1, headY: 2.8};
  const lid = eyelids(f, solids);
  const skull = J.head.quaternion.clone(), angle = J.head.rotation.clone(), pin = J.head.position.clone();
  const head = skull.clone(), to = skull.clone(), hinge = pin.clone();
  let active = false, impact, up, rise, cry, snap, brace, fan, time, breath, height, first, second, third, since, jolt, flick, peek, stir, lift;
  const pose = {settle, fold};
  function settle(body, chest, legs) {
    const low = 1 - rise;
    body.position.x *= rise;
    body.position.y = mix(height, body.position.y, rise) + 0.12*fan;
    body.position.z = mix(-0.55, body.position.z, rise);
    body.rotation.x = body.rotation.x*rise - 0.12*fan;
    body.rotation.z *= rise;
    chest.rotation.x = chest.rotation.x*rise - 0.17*cry;
    chest.rotation.y *= rise; chest.rotation.z *= rise;
    for (const leg of legs) leg.z += low * (leg.front ? -0.26 : 0.38);
  }
  function fold(wings) {
    if (up >= 2.41) return;
    const neck = J.neck1.rotation.x, nape = J.neck2.rotation.x;
    const yaw = J.neck1.rotation.y, turn = J.neck2.rotation.y;
    const jaw = J.jaw.rotation.x;
    head.copy(J.head.quaternion);
    J.neck1.position.y -= 0.22 * (1 - peek);
    J.neck1.rotation.set(1.05 - 0.53*peek - 0.4*stir, 0.94*(1-peek), 0, 'YXZ');
    J.neck2.rotation.set(0.25 - 0.18*peek, 0.66*(1-peek), 0);
    const clack = impact*pulse(third, 0.39, 0.57, 0.65);
    skull.setFromEuler(angle.set(0.18 + 0.16*peek - 0.31*stir - 0.14*clack,
      2.36 - 2.18*peek, 0.18 - 0.38*peek, 'YXZ'));
    J.head.quaternion.copy(J.neck1.quaternion).multiply(J.neck2.quaternion).invert().multiply(skull);
    J.neck1.rotation.x = mix(J.neck1.rotation.x + 0.18*brace, neck, rise) - 0.28*fan;
    J.neck1.rotation.y = mix(J.neck1.rotation.y, yaw, rise);
    J.neck2.rotation.x = mix(J.neck2.rotation.x, nape, rise) - 0.08*fan;
    J.neck2.rotation.y = mix(J.neck2.rotation.y, turn, rise);
    J.head.quaternion.slerp(head, ramp(up, 0.24, 0.69));
    J.head.rotation.x += -0.18*fan - 0.16*cry + 0.032*cry*sin(28*up);
    J.jaw.rotation.x = mix(0.67*clack, jaw, rise) + cry*(0.78 + 0.055*sin(28*up));
    for (const w of wings) {
      const near = w.s > 0;
      const delay = near ? 0 : 0.045, t = up - delay;
      const spread = ramp(t, 0.19, 0.51) * ramp(t, 1.93, 1.03);
      const open = ramp(t, 0.19, 0.56);
      const settle = ramp(t, 1.11, 2.02);
      const sweep = 0.16*pulse(t, 0.32, 0.54, 0.89);
      w.crest.rotation.x += 0.38*cry - 0.45*brace;
      w.crest.rotation.y += w.s*0.24*cry;
      hinge.copy(w.a.position);
      to.copy(w.a.quaternion);
      w.a.scale.setScalar(mix(0.88, 1, open));
      w.a.rotation.x = -0.18 + 0.045*breath + (near ? 0.54*jolt + 0.86*flick + lift - 0.26*brace : 0.22*stir);
      w.a.rotation.z = w.s * (1.51 - (near ? 0.26*flick : 0));
      if (near) {
        // Pin this outer vane to the Eye even while the elbow swats.
        pin.set(0.03452, -0.4005, 0.10092).multiplyScalar(0.88).applyQuaternion(w.a.quaternion);
        w.a.position.set(2.264, 0.672, 1.496).sub(pin);
      } else {
        w.a.position.set(-1.12, 0.597, 1.033);
      }
      w.a.position.lerp(hinge, open);
      const arm = near ? 0.42 : -0.53, elbow = near ? 0.32 : -0.78;
      const wrist = near ? -0.12 : -1.53;
      w.a.rotation.x = mix(w.a.rotation.x, (near ? 0.33 : 0.18) + sweep, open);
      w.a.rotation.y = mix(w.a.rotation.y, w.s*arm, open);
      w.a.rotation.z = mix(w.a.rotation.z, w.s*(1.24 + sweep), open);
      w.a.quaternion.slerp(to, settle);
      w.b2.rotation.y = mix(w.b2.rotation.y, w.s*(elbow-arm), spread);
      w.b2.rotation.z = mix(-0.14*w.s*(1-spread), w.b2.rotation.z, settle);
      w.c.rotation.y = mix(w.c.rotation.y, w.s*(wrist-elbow), spread);
      for (let i = 0; i < 12; i++) {
        const q = w.quills[i], lag = i < 7 ? 11 - i : i - 7;
        const t = since - 0.018*lag - (near ? 0 : 0.1);
        const ripple = impact*pulse(t, 0, 0.09, 0.49) * (0.44 + 0.21*sin(24*t));
        const row = up - delay - 0.021*lag;
        const show = ramp(row, 0.24, 0.52) * ramp(row, 2.12, 1.17);
        q.rotation.x += (1-open)*(0.075*griffinBreath(time - lag*0.072) + (near ? 1 : 0.4)*ripple);
        q.rotation.x = mix(q.rotation.x, 0.1*sin(10*row), show);
        q.rotation.y = mix(q.rotation.y, w.s*(i < 7 ? -0.07*i : -0.38 + 0.08*(i-7)), show);
        q.rotation.z *= 1 - show;
      }
    }
    const uncurl = ramp(up, 0.31, 1.16);
    J.tail1.rotation.x = mix(0.08 + 0.13*stir, J.tail1.rotation.x, uncurl);
    J.tail1.rotation.y = mix(-0.52, J.tail1.rotation.y, uncurl);
    J.tail2.rotation.x = mix(-0.18, J.tail2.rotation.x, uncurl);
    J.tail2.rotation.y = mix(-0.67, J.tail2.rotation.y, uncurl);
    J.tail3.rotation.x = mix(-0.76, J.tail3.rotation.x, uncurl);
    J.tail3.rotation.y = mix(-0.55, J.tail3.rotation.y, uncurl);
    J.tail4.rotation.x = mix(-0.94 + 0.09*breath + 0.42*impact*pulse(second, 0.18, 0.41, 0.87), J.tail4.rotation.x, uncurl);
    J.tail4.rotation.y = mix(-0.62, J.tail4.rotation.y, uncurl);
  }
  // Let one short secondary go. It rolls onto its edge and slips
  // onto the floor. Return it to the hidden row on the far wing.
  const page = J.secR3, home = page.position.clone(), parent = page.parent;
  const leaf = pageTone(f, solids, page.name);
  const inv = page.matrix.clone(), flight = page.position.clone();
  const turn = page.quaternion.clone();
  function shed(t) {
    leaf(pulse(t, 0.07, 0.23, 1.44));
    if (t <= 0 || t >= 1.53) return;
    const k = ramp(t, 0, 0.13) * ramp(t, 1.49, 1.44);
    // Plane of flight in rig space. Cancel the wing's movement.
    parent.updateWorldMatrix(true, false);
    inv.copy(parent.matrixWorld).invert().multiply(f.rig.matrixWorld);
    flight.set(2.84 + 0.33 * sin(7*t), 2.45 + 2.45 * sin(Math.min(1,t/0.61)*Math.PI)
      - 2.4 * ramp(t, 0.52, 1.49) + 0.23 * sin(12*t), 1.95 + 4.52 * ramp(t, 0, 0.84) + 0.5 * sin(8*t));
    page.position.lerp(flight.applyMatrix4(inv), k);
    turn.setFromRotationMatrix(inv.extractRotation(inv));
    angle.set(0.35 + 0.42 * sin(10*t), 0.32 * sin(7*t), 1.5 + t * 5, 'YXZ');
    page.quaternion.slerp(turn.multiply(skull.setFromEuler(angle)), k);
    page.scale.set(1 + 0.54*k, 1, 1 + 0.17*k).multiplyScalar(1 - 0.999*ramp(t, 1.13, 1.44)*ramp(t, 1.53, 1.49));
  }
  f.releasePose = () => {
    if (!active) return;
    active = false; leaf(0); f.eye = 0;
    page.position.copy(home); page.scale.setScalar(1); lid(1, 1);
  };
  return (b, now) => {
    active = true;
    const w = wakeOf(b);
    up = w.up;
    // Freeze the last breath. Shoulders lead, followed by wrists and tips.
    time = now - Math.max(0, up);
    brace = pulse(up, 0, 0.085, 0.29);
    snap = ramp(up, 0.18, 0.245);
    rise = ramp(up, 0.19, 0.69);
    fan = pulse(up, 0.26, 0.68, 1.23);
    cry = ramp(up, 0.27, 0.51) * ramp(up, 1.72, 1.11);
    breath = griffinBreath(time);
    // When the wall falls, lit recedes. Let the body curl up again
    // without knocking backwards or sucking the page back into the air.
    const broken = w.asleep && orb.on !== 'boss';
    const dark = broken && orb.mode === 'dark' ? orb.t : 0;
    impact = broken ? (orb.mode === 'dark' ? ramp(dark, 0.25, 0) : 0) : 1;
    since = w.since; jolt = w.jolt * impact;
    first = (w.lit - EYE.knocks[0])*EYE.wake;
    second = (w.lit - EYE.knocks[1])*EYE.wake;
    third = (w.lit - EYE.knocks[2])*EYE.wake;
    lift = 0.25*impact*pulse(first, 0.07, 0.27, 0.59) + 0.057*ramp(first, 0, 0.2) + 0.092*ramp(second, 0, 0.2);
    flick = impact*pulse(second, 0.04, 0.22, 0.78);
    peek = ramp(third, 0.045, 0.48);
    stir = impact*pulse(third, 0.07, 0.34, 0.92);
    height = griffinHeight(time) + griffinStir(w.lit) - 0.17*brace;
    page.position.copy(home); page.scale.setScalar(1);
    f.motion.reset(idle, pose);
    const light = 2.8*pulse(up, 0.18, 0.26, 0.81);
    lid(mix(0.52*ramp(third, 0.24, 0.43)*(1-brace), 1, snap) + light, snap + light);
    const release = second + dark * EYE.wake * 0.25 - 0.11;
    f.eye = 0.32*peek*(1-brace)*(1-snap) + 0.94*cry + 1.9*pulse(up, 0.18, 0.265, 0.72);
    if (!broken || release > 0 && dark > 0) shed(release + dark);
    else leaf(0);
  };
}

// Cache the upload spans once. An undrawn pose can still have pending
// updates, especially when the player jumps straight into another phase.
function uploads(rows, key) {
  const spans = [];
  for (const row of rows) {
    const attr = row[key], start = row.i * 3, prev = spans.at(-1);
    if (prev && prev.attr === attr && prev.range.start + prev.range.count === start)
      prev.range.count += 3;
    else spans.push({attr, range: {start, count: 3}});
  }
  return () => {
    for (const {attr, range} of spans) {
      if (!attr.updateRanges.includes(range)) attr.updateRanges.push(range);
      attr.needsUpdate = true;
    }
  };
}

// The pale underside catches the light as the loose feather turns.
function pageTone(f, solids, name) {
  const joint = f.joints.findIndex(j => j.name === name), rows = [];
  for (const g of solids) {
    const {color: c, _kj: k} = g.attributes;
    for (let i = 0; i < c.count; i++) if (k.getY(i) === joint)
      rows.push({c, i, r: c.getX(i), g: c.getY(i), b: c.getZ(i)});
  }
  const tint = uploads(rows, 'c');
  let last = 0;
  return amount => {
    if (last === amount) return;
    last = amount;
    for (const v of rows) {
      v.c.setXYZ(v.i, v.r + 1.65*amount, v.g + 1.27*amount, v.b + 0.91*amount);
    }
    tint();
  };
}

// Both irises are on the skull joint. Close just the violet enamel into
// a dark seam in bind space. The outline and shadow read this same buffer.
function eyelids(f, solids) {
  const head = f.joints.findIndex(j => j.name === 'head'), rows = [];
  for (const g of solids) {
    const {position: p, color: c, _kj: k} = g.attributes;
    for (let i = 0; i < p.count; i++) {
      if (k.getY(i) !== head || k.getX(i) !== 13 || c.getZ(i) < 0.8) continue;
      rows.push({p, c, i, y: p.getY(i), mid: f.joints[head].world[1] + 0.06,
        r: c.getX(i), g: c.getY(i), b: c.getZ(i), side: p.getX(i) > 0});
    }
  }
  const tint = uploads(rows, 'c'), shape = uploads(rows, 'p');
  let last = 1, far = 1;
  return (left, right) => {
    if (left === last && right === far) return;
    for (const v of rows) {
      const a = v.side ? left : right;
      if (a === (v.side ? last : far)) continue;
      v.p.setY(v.i, a === 1 ? v.y : mix(v.mid, v.y, Math.max(0.055, Math.min(1, a))));
      v.c.setXYZ(v.i, v.r * a, v.g * a, v.b * a);
    }
    shape(); tint();
    last = left; far = right;
  };
}
