// The Wintering House, boss of level 1: a glasshouse that tore itself out of the ground. Model: src/g_boss.py.
// The rules decide where the fists and the deck are; everything else (legs, back links, head, lids, things that hang) is worked out here.
import {shutters, settle, pinBrow} from './waking.js';
import * as T from 'three';
import {figure, M} from './models.js';
import {flat} from './flat.js';
import {shared} from './mat.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, soft = t => t * t * (3 - 2 * t);
const hip = V(), end = V(), link = V(), axis = V(), inverse = new T.Quaternion();
const UP = V(0, 1, 0), a1 = V(), a2 = V(), a3 = V(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), M4 = new T.Matrix4();
const PX = 0.05, STRIDE = 3.1, STANCE = 0.58, WRIST = 3.9; // metres walked per full cycle of both legs, share of it a foot stands
// A turn from one rest direction and side to another: no twist, unlike the shortest way.
function frame(dir, side, out) { a1.copy(dir).normalize(); a2.copy(side).addScaledVector(a1, -side.dot(a1)).normalize(); a3.crossVectors(a1, a2); return out.setFromRotationMatrix(M4.makeBasis(a1, a2, a3)); }
class Limb { // two rigid links from a hip to a foot; the middle joint bends towards `pole`
  constructor(f, upper, lower, end, pole) { const at = n => V(...f.joints.find(j => j.name === n).world); this.f = f; this.up = f.J[upper]; this.low = f.J[lower]; this.h = at(upper); this.k = at(lower); this.n = end.clone(); this.l1 = this.k.distanceTo(this.h); this.l2 = this.n.distanceTo(this.k); this.pole = pole; this.side = V().crossVectors(pole, UP).normalize();
    this.r1 = frame(V().subVectors(this.k, this.h), this.side, new T.Quaternion()).invert(); this.r2 = frame(V().subVectors(this.n, this.k), this.side, new T.Quaternion()).invert(); this.d = V(); this.p = V(); this.m = V(); this.w = new T.Quaternion(); }
  // hip and foot in the boss's own metres
  reach(hip, foot) { const {d, p, m, l1, l2} = this; d.subVectors(foot, hip); const len = clamp(d.length(), Math.abs(l1 - l2) + 0.02, l1 + l2 - 0.005); d.normalize(); p.copy(this.pole).addScaledVector(d, -this.pole.dot(d)).normalize(); const a = (l1 * l1 - l2 * l2 + len * len) / (2 * len), b = Math.sqrt(Math.max(0, l1 * l1 - a * a)); m.copy(hip).addScaledVector(d, a).addScaledVector(p, b);
    frame(link.subVectors(m, hip), this.side, q1).multiply(this.r1); this.up.quaternion.copy(q1); link.copy(hip).addScaledVector(d, len); frame(link.sub(m), this.side, q2).multiply(this.r2); this.w.copy(q2); this.low.quaternion.copy(q1.invert()).multiply(q2); }
}
// Breath from the chimneys: a few soft puffs that belong to the figure.
const PUFFS = 9; let puffMap = null;
function smoke(f) { if (!puffMap) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); for (const [x, y, r] of [[32, 32, 30], [24, 28, 18], [41, 36, 18], [34, 22, 16]]) { const k = g.createRadialGradient(x, y, 0, x, y, r); k.addColorStop(0, '#ffffff66'); k.addColorStop(1, '#ffffff00'); g.fillStyle = k; g.fillRect(0, 0, 64, 64); } puffMap = new T.CanvasTexture(c); }
  f.puffs = [...Array(PUFFS)].map((_, i) => { const m = new T.Sprite(new T.SpriteMaterial({map: puffMap, transparent: true, depthWrite: false, opacity: 0})); m.userData = {t: i / PUFFS, side: i % 3 ? 0 : 1, turn: i * 2.4}; m.material.rotation = i * 2.4; f.root.add(m); return m; }); }
export function gatekeeper(name = 'boss') {
  return rig(flat(figure(name), M[name].solid));
}
function rig(f) {
  if (f.model === 'boss') f.shutters = shutters(M.boss.solid, f);
  f.at = {};
  for (const j of f.joints) f.at[j.name] = V(...j.world);
  f.legs = [['L', 0], ['R', 0.5]].map(([s, phase]) => ({s, phase, limb: new Limb(f, 'leg' + s, 'shin' + s, f.at['foot' + s], V(s === 'L' ? -0.55 : 0.55, 0, 0.85).normalize()), foot: f.J['foot' + s], home: f.at['foot' + s], hip: f.at['leg' + s]}));
  f.arms = ['L', 'R'].map(s => ({s, sign: s === 'L' ? -1 : 1, angle: 0, turn: 0, depth: 0, limb: new Limb(f, 'arm' + s, 'fore' + s, V(f.at['arm' + s].x, WRIST, f.at['arm' + s].z), V(0, 0, -1)), top: f.at['arm' + s]}));
  f.live = motion(); f.stump = V(); smoke(f); return f;
}
function motion() {
  return {go: 0, dir: -1, step: null, rest: 1, lids: 0, lidsV: 0, head: 0, headV: 0, yaw: 0, tilt: 0, jaw: 0,
    roll: 0, pitch: 0, twist: 0, swing: 0, swingV: 0, fan: 0, spin: 0, x: null, shrug: 0, dip: 0, neck: 0, reach: 0, thrust: 0, throwArm: 0, elbow: 0};
}
const ease = (t, a, b) => soft(clamp((t - a) / (b - a), 0, 1));
const near = (dt, rate) => 1 - Math.exp(-dt * rate);
const spring = (o, k, goal, dt, stiff, damp) => { const v = k + 'V'; for (let left = Math.min(dt, 0.1); left > 0; left -= 0.012) { const h = Math.min(left, 0.012); o[v] += ((goal - o[k]) * stiff - o[v] * damp) * h; o[k] += o[v] * h; } };
const dome = V(), direction = V(), aim = new T.Quaternion(), wrist = new T.Quaternion();
// The rim is 3.12 m above the sleeve pivot. Keep it embedded in the moving
// dome, even when the wrist comes forward across the windows.
function arm(f, g, w, dt, turn, depth, shrug, to, direct, crown) {
  const {J, at} = f, {s, sign, limb} = g, fist = J['fist' + s], sleeve = J['sleeve' + s];
  const home = at['fist' + s], x = home.x + w.x * PX, y = home.y + w.up * PX + (direct ? direct.buried : 0);
  dome.set(home.x, 8, home.z).sub(at.body).applyQuaternion(J.body.quaternion).add(J.body.position);
  if (direct && sign > 0) dome.y += direct.shrug * 1.24;
  g.depth = lerp(g.depth, depth, near(dt, 26));
  g.turn = lerp(g.turn, turn, near(dt, 24));
  if (direct) { g.depth = depth; g.turn = turn; }
  fist.position.set(x, y, home.z + g.depth);
  direction.subVectors(dome, fist.position);
  const length = direction.length();
  direction.normalize();

  // Roll around the outside of the house.
  const angle = Math.atan2(x - sign * 4.25, 8.15 - f.live.dip - y - sign * shrug * 0.7);
  g.angle += clamp((angle - g.angle) * near(dt, 35), -dt * 14, dt * 14);
  if (direct) g.angle = angle;
  axis.set(-Math.sin(g.angle), Math.cos(g.angle), 0);
  aim.setFromUnitVectors(axis, direction).multiply(wrist.setFromAxisAngle(link.set(0, 0, 1), g.angle));
  // During a cast the elbow comes forward with the hand. Turn in the
  // picture plane first, then tip the sleeve only enough to clear the dome.
  const throwing = sign < 0 ? f.live.throwArm : 0, bend = 1 - (1 - throwing) ** 2;
  if (throwing) {
    const lead = (to < 0 ? 0.79 : -0.26) * ease(y - dome.y, 0, 2.4) * (1 - ease(y - dome.y, 3.2, 4.5));
    const arc = Math.atan2(x - dome.x - lead, dome.y - y) + f.live.elbow;
    q1.setFromAxisAngle(link, arc).multiply(q2.setFromAxisAngle(a1.set(1, 0, 0), -0.49));
    aim.slerp(q1, bend);
  }
  if (direct || crown) sleeve.quaternion.copy(aim); else sleeve.quaternion.rotateTowards(aim, dt * 24);
  wrist.setFromAxisAngle(link, sign * g.turn);
  if (throwing) wrist.slerp(q2.setFromAxisAngle(a1, -0.02), throwing);
  fist.quaternion.copy(sleeve.quaternion).multiply(wrist);
  // Gather the fabric on short reaches and let it out at full stretch.
  const slide = 0.5 * ease(length, 5, 9), span = clamp(length - slide, 3.3, 8.85);
  sleeve.scale.y = span / 6.12;
  sleeve.position.copy(dome).addScaledVector(direction, -slide)
    .addScaledVector(link.copy(UP).applyQuaternion(sleeve.quaternion), -3.12 * sleeve.scale.y);

  if (throwing) {
    // Let out the sleeve as the elbow rolls clear of the roof. The fist
    // has a rigid shank extending four metres back into the fabric.
    const reach = clamp(Math.hypot(dome.x - x, dome.y - y) / Math.cos(0.49), 4.1, 8) + 1.7 * (1 - bend);
    sleeve.scale.y = lerp(sleeve.scale.y, reach / 6.12, throwing);
    sleeve.position.lerp(end.copy(fist.position).addScaledVector(link, reach * 3 / 6.12), bend);
    axis.lerp(end.set(link.x, link.y, 0).normalize(), throwing).normalize();
  }
  if (crown) {
    // Fold the bud back over the parapet. The shank points OUT to the
    // elbow, so the sleeve can run up the outside wall to meet it.
    const high = y - dome.y, bend = ease(high, -4.8, 2.4);
    if (bend) {
      const curl = 1.2 + 1.96 * ease(high, -4.5, 5) + g.turn;
      wrist.setFromAxisAngle(link.set(0, 0, 1), sign * curl);
      fist.quaternion.slerp(wrist, bend);
      end.set(0, 3.8, 0).applyQuaternion(fist.quaternion).add(fist.position);
      hip.copy(dome); hip.x = sign * 7.65;
      link.subVectors(hip, end);
      const span = link.length();
      const arc = Math.atan2(-link.x, link.y);
      aim.setFromAxisAngle(a2.set(0, 0, 1), arc)
        .multiply(q1.setFromAxisAngle(a1.set(1, 0, 0), Math.atan2(link.z, Math.hypot(link.x, link.y))));
      sleeve.quaternion.slerp(aim, bend);
      sleeve.scale.y = lerp(sleeve.scale.y, span / 4.5, bend);
      sleeve.position.lerp(end.addScaledVector(link, .33), bend);
    }
  }
  // The iron elbow folds behind the fabric.
  hip.copy(dome); hip.z = (dome.z + fist.position.z) * 0.5 - 1.3;
  link.set(dome.x - x, dome.y - y, 0);
  const reach = link.length();
  axis.lerp(link.normalize(), ease(reach, 1.8, 4.5)).normalize();
  end.copy(hip).addScaledVector(axis, -clamp(reach - 1.55, 1.4, 4.92));
  limb.side.set(axis.y, -axis.x, 0);
  limb.reach(hip, end);
  limb.up.position.copy(hip).sub(J.body.position).applyQuaternion(inverse);
  limb.up.quaternion.premultiply(inverse);
}
function legs(f, cycle) {
  const L = f.live;
  for (const g of f.legs) {
    const p = ((cycle + g.phase) % 1 + 1) % 1;
    let fx, fy = 0, tip = 0;
    if (p < STANCE) fx = 0.5 - p / STANCE;
    else {
      const t = (p - STANCE) / (1 - STANCE);
      fx = soft(t) - 0.5; fy = Math.sin(t * Math.PI) ** 0.8; tip = Math.sin(t * Math.PI * 2) * 0.22;
    }
    end.copy(g.home); end.x += fx * STRIDE * STANCE * L.dir * L.go; end.y += fy * 0.68 * L.go;
    hip.copy(g.hip); hip.x += L.roll * 2.4;
    hip.y += clamp(-L.dip + g.hip.x * L.roll, -1.1, 0.52);
    g.limb.up.position.copy(hip); g.limb.reach(hip, end);
    g.foot.quaternion.copy(g.limb.w).invert().multiply(q2.setFromAxisAngle(a1.set(0, 0, 1), -tip * L.dir * L.go));
  }
}
// s includes the attack clock from bossmoves.js and the actual fists and dip after speed limits.
export function poseGate(f, s, dt) {
  const kind = s.wake ? '' : s.kind;
  const L = f.live, J = f.J, {k, since: t, time} = s, wind = t > 90, x = f.root.position.x;
  const went = L.step === null ? 0 : s.step - L.step;
  L.step = s.step; L.rest = went > 0.001 ? 0 : L.rest + dt;
  const moving = s.walking && L.rest < 0.25;
  if (L.x !== null && moving && Math.abs(x - L.x) > 0.002 && Math.abs(x - L.x) < 1.5)
    L.dir += (Math.sign(x - L.x) - L.dir) * near(dt, 7);
  L.x = x; L.go += ((moving ? 1 : 0) - L.go) * near(dt, moving ? 5 : 6);
  const cycle = s.step * PX / STRIDE, stride = Math.sin(cycle * 2 * Math.PI) * L.go;
  const breath = Math.sin(time * 2.1), to = s.to || -1;
  let pitch = 0.012 * breath, roll = 0.014 * Math.sin(time * 1.24) + 0.036 * stride, twist = 0.06 * stride;
  let chin = 0.045 + 0.036 * breath, yaw = 0.34 * to, tilt = stride * 0.055, jaw = 0.02;
  let reach = 0, thrust = 0, turn = 0, neck = 0, front = 0, spin = 0, swing = stride * 0.23, shake = 0;
  let throwArm = 0, elbow = 0;
  if (kind === 'change') {
    const fire = globe.to === 3;
    const bow = ease(k, 0, .15) - ease(k, .16, .39);
    const strain = ease(k, .29, .47) - ease(k, .47, .68);
    const rise = ease(k, .47, .73) - ease(k, .75, .932);
    const open = ease(k, .19, .45) - ease(k, .726, .919);
    const nod = ease(k, .74, .838) - ease(k, .838, .935);
    pitch += .094 * bow + .07 * strain - .075 * rise;
    roll += .044 * bow - .052 * strain + .034 * rise;
    twist += .085 * open - .14 * rise;
    chin += .38 * bow + (fire ? .32 : .15) * strain - .22 * rise + .085 * nod;
    yaw *= 1 - .91 * open;
    tilt += .19 * bow - .12 * strain + .09 * nod;
    neck = -.54 * bow - .42 * strain + .37 * rise;
    jaw += .24 * bow + (fire ? .42 : .12) * rise;
    thrust = .48 * bow + .34 * rise;
    turn = -.29 * bow + .41 * open - .32 * rise;
    front = .68 * open; swing += .34 * (bow - strain + rise);
    spin = 4 * open;
  } else if (kind === 'slam') {
    const rise = wind ? ease(k, 0, 0.42) : 1, drop = wind ? ease(k, 0.86, 1) : 1;
    const hit = wind ? drop : 1 - ease(t, 0.09, 0.45), back = wind ? rise - drop : 0;
    pitch = -0.11 * back + 0.14 * hit; chin += -0.46 * back + 0.53 * hit;
    yaw *= 1 - 0.7 * back; jaw += 0.27 * back; spin = 4 * back; neck = 0.45 * back - 0.22 * hit;
    swing += 0.52 * hit; turn = 0.15 * back;
  } else if (kind === 'crown') {
    const look = wind ? ease(k, 0, .14) - ease(k, .82, .97) : 0;
    const cock = wind ? ease(k, 0, .17) - ease(k, .22, .58) : 0;
    const tall = wind ? ease(k, .2, .72) - ease(k, .87, 1) : 0;
    const brace = wind ? ease(k, .86, 1) : 1 - ease(t, .87, 1.08);
    // The heavy flower follows the duck, flicks back and settles.
    const ouch = wind ? 0 : 1 - ease(t, .055, .155);
    const bounce = wind ? 0 : ease(t, .06, .16) - ease(t, .16, .32);
    const strain = wind ? 0 : Math.sin(t * 52) * (ease(t, .04, .1) - ease(t, .39, .46));
    const hook = wind ? ease(k, .51, .78) : 1 - ease(t, .87, .99);
    pitch += .05 * cock - .06 * tall + .09 * ouch;
    roll += .026 * to * (cock - ouch) + .014 * strain;
    twist += to * (.11 * cock - .06 * ouch);
    chin += -.54 * look + .2 * brace + .37 * ouch - .32 * bounce;
    yaw += to * (.32 * cock + .05 * look - .3 * brace);
    tilt += to * (.19 * cock - .17 * brace - .2 * ouch + .28 * bounce) + .19 * strain;
    neck = .58 * cock + .65 * tall - .12 * brace - .56 * ouch + .55 * bounce + .16 * strain;
    reach = .56 * brace + to * (.4 * cock - .45 * look) + .17 * strain;
    // Close ahead of the blow so the hinge has time to bite down.
    thrust = .6 * brace;
    jaw += .4 * look - .1 * brace - .08 * ouch + .03 * strain;
    swing += -.52 * tall + 2.7 * ouch - .62 * bounce + .24 * brace;
    turn = .98 * hook + .58 * brace + .15 * strain;
    front = 1.26 * (wind ? ease(k, .22, .59) : 1 - ease(t, .97, 1.17));
  } else if (kind === 'wall') {
    const coil = wind ? ease(k, 0, 0.4) - ease(k, 0.83, 1) : 0;
    const punch = wind ? ease(k, 0.83, 1) : 1 - ease(t, 0.1, 0.63);
    twist = 0.44 * coil - 0.36 * punch; roll = -0.135 * coil + 0.135 * punch;
    front = 3.7 * (wind ? ease(k, 0, 0.22) : 1 - ease(t, 0, 0.15));
    yaw -= 0.69 * coil; tilt = 0.26 * coil - 0.24 * punch; chin += 0.28 * punch;
    swing += 0.5 * (coil - punch); turn = 0.31 * punch;
  } else if (kind === 'rock') {
    const dig = wind ? ease(k, 0, 0.2) - ease(k, 0.26, 0.63) : 0;
    const load = wind ? ease(k, 0.28, 0.7) - ease(k, 0.73, 0.96)
      : s.n < 3 ? ease(t, 0.06, 0.16) - ease(t, 0.16, 0.3) : 0;
    const cast = wind ? ease(k, 0.74, 0.98) : 1 - ease(t, 0.05, s.n < 3 ? 0.16 : 0.42);
    roll = 0.14 * (dig - to * cast - load); twist = -0.32 * load + 0.35 * cast;
    pitch = 0.115 * (dig + cast) - 0.07 * load;
    chin += 0.37 * dig - 0.24 * load + 0.22 * cast; tilt = -0.2 * (dig - load);
    yaw -= 0.4 * dig + 0.2 * cast; jaw += cast * 0.22;
    front = wind ? 2 * ease(k, 0.52, 0.73) + 2.45 * ease(k, 0.74, 0.92)
      : s.n < 3 ? 4.45 - 1.15 * load : 4.45 * (1 - ease(t, to < 0 ? 0.02 : 0.18, 0.57));
    throwArm = wind ? clamp((k - 0.85) / 0.15, 0, 1) : s.n < 3 ? 1 : 1 - ease(t, 0.22, 0.5);
    // The longer return across the windows starts at the elbow.
    if (!wind && s.n < 3 && to > 0) elbow = 0.22 * (ease(t, 0.077, 0.113) - ease(t, 0.113, 0.171));
    const drive = cast + (!wind && s.n < 3 ? ease(t, 0.19, 0.305) : 0);
    roll = lerp(roll, 0.14 * drive - 0.08 * load, throwArm);
    twist = lerp(twist, 0.35 * drive + 0.12 * load, throwArm);
    front = lerp(front, 4.08, throwArm);
    turn = -0.29 * cast; swing += 0.48 * (load - cast);
  } else if (kind === 'fire') {
    const draw = wind ? ease(k, 0, 0.31) - ease(k, 0.75, 0.98) : 0;
    const spit = wind ? ease(k, 0.75, 0.99) : s.n < 5 ? 1 : 1 - ease(t, 0.1, 0.58);
    const kick = wind ? 0 : ease(t, 0, 0.04) - ease(t, 0.04, 0.14);
    twist = -0.55 * draw - 0.17 * spit - 0.34 * kick;
    pitch = -0.14 * draw + 0.14 * spit - 0.28 * kick;
    roll = to * (0.14 * draw - 0.14 * spit + 0.37 * kick);
    yaw += 0.58 * draw; chin += -0.59 * draw + 0.4 * spit - 0.58 * kick;
    jaw += 0.19 * draw + 0.6 * spit; tilt = 0.38 * to * (draw - spit + kick);
    neck = 0.19 * draw - 0.38 * spit + 0.45 * kick;
    front = 3.1 * (draw + spit); swing -= 0.57 * draw;
    reach = to * (-0.2 * draw + 0.62 * spit - 1.1 * kick);
    thrust = 0.86 * spit - 0.8 * kick;
  } else if (kind === 'call' || kind === 'roar') {
    const roar = kind === 'roar', howl = roar ? ease(k, 0, 0.25) - ease(k, 0.83, 1)
      : wind ? ease(k, 0, 0.32) : 1 - ease(t, 0.08, 0.64);
    shake = howl * (roar ? 2 : 0.6); spin = howl * (roar ? 9 : 15);
    pitch = (roar ? 0.075 : -0.095) * howl;
    chin -= howl * (roar ? 0.49 : 0.59); yaw *= 1 - howl;
    jaw += howl * (roar ? 0.95 : 0.67); swing += howl * Math.sin(time * 11) * 0.9;
    turn = (roar ? 0.15 : 0.3) * howl; neck = (roar ? -0.76 : 0.86) * howl;
    if (roar) {
      front = 2.7 * (ease(k, 0, 0.19) - ease(k, 0.41, 0.67));
      thrust = 0.85 * howl;
      twist += 0.1 * howl * Math.sin(k * 40);
    }
  }
  L.elbow = lerp(L.elbow, elbow, near(dt, 75));
  L.throwArm += clamp(throwArm - L.throwArm, -dt * 10, dt * 12);
  const shrug = !s.wake && s.shrug ? bossShake(s.shrug) : 0;
  L.shrug += (shrug - L.shrug) * near(dt, 30);
  roll -= 0.14 * shrug; twist += 0.35 * shrug; tilt += 0.68 * shrug;
  swing += 0.72 * shrug; chin -= 0.32 * (s.shrug || 0);
  reach -= 0.75 * shrug; neck += 0.38 * shrug;
  // Ease toward the lean, with a hard stop when Sella lands mid-swing.
  const follow = near(dt, kind === 'fire' && !wind && t < 0.16 ? 34 : 19), limit = s.ridden ? 0.03 : 0.14;
  L.roll = clamp(lerp(L.roll, roll, follow), -limit, limit);
  L.pitch = clamp(lerp(L.pitch, pitch, follow), -limit, limit);
  L.twist = lerp(L.twist, twist, follow); L.dip = s.dip * PX;
  if (s.wake) {
    settle(f, s.wake, time, to);
    turn = s.wake.turn; front = s.wake.front;
  } else f.shutters?.(1, 1);
  // Pivot around the terrace. Keep the lily on its mark even while twisting.
  J.body.rotation.set(L.pitch, L.twist, L.roll, 'YXZ');
  const deck = axis.copy(f.at.core); deck.x = 0;
  if (s.wake) deck.lerp(link.set(-5.6, 7.86, .9), s.wake.buried / 1.75);
  J.body.position.copy(f.at.body).sub(deck).applyQuaternion(J.body.quaternion).add(deck);
  J.body.position.y -= L.dip;
  inverse.copy(J.body.quaternion).invert();
  J.core.position.copy(f.at.core); J.core.position.y -= L.dip;
  J.core.position.sub(J.body.position).applyQuaternion(inverse);
  f.stump.set(5.6, 6.6, 0.6).sub(f.at.body).applyQuaternion(J.body.quaternion).add(J.body.position);
  f.stump.sub(axis.set(5.6, 6.6 - L.dip, 0.6));
  legs(f, cycle);
  for (const g of f.arms) {
    const active = s.wake || g.s === 'L' || kind === 'call' || kind === 'roar' || kind === 'slam' || kind === 'crown' || kind === 'change';
    arm(f, g, s.fists[g.s], dt, active ? turn : 0, active ? front : 0, L.shrug, to, s.wake, kind === 'crown');
  }
  if (!s.wake) {
    spring(L, 'head', chin, dt, 285, 23);
    L.yaw = lerp(L.yaw, yaw, near(dt, 7)); L.tilt = lerp(L.tilt, tilt + 0.11 * shake * Math.sin(time * 34), follow);
    L.neck = lerp(L.neck, neck, follow);
    L.reach = lerp(L.reach, reach, follow); L.thrust = lerp(L.thrust, thrust, follow);
    L.jaw = lerp(L.jaw, jaw, follow);
    spring(L, 'swing', swing + 0.04 * breath, dt, 84, 9);
    L.spin = lerp(L.spin, spin, follow); L.fan += dt * (0.5 + L.spin);
    spring(L, 'lids', s.closed ? 0 : 1, dt, s.closed ? 130 : 42, s.closed ? 21 : 8.5);
  }
  J.head.position.copy(f.at.head).sub(f.at.body).add(axis.set(L.reach, L.neck, L.thrust));
  J.head.rotation.set(L.head, L.yaw, L.tilt);
  if (s.wake) pinBrow(f, s.wake, time, inverse);
  J.jaw.rotation.x = L.jaw;
  // At full gape the lower jaw also slides forward along its hinge.
  const gape = ease(L.jaw, 0.7, 0.97);
  J.jaw.position.y = f.at.jaw.y - f.at.head.y + 0.24 * gape;
  J.jaw.position.z = f.at.jaw.z - f.at.head.z + 0.34 * gape;
  J.swing.rotation.set(L.swing * 0.35, 0, L.swing);
  J.fan.rotation.z = -L.fan;
  // The glass opens around the lily without scaling its hinges.
  const o = clamp(L.lids, -0.02, 1.08) * 1.92;
  J.lidL.rotation.z = o; J.lidR.rotation.z = -o;
  const b = lerp(0.8, 1.06 + 0.05 * Math.sin(time * 3.4), clamp(L.lids, 0, 1));
  J.core.scale.setScalar(b);
  for (const lid of J.core.children) {
    lid.scale.setScalar(1 / b);
    lid.position.copy(f.at[lid.name]).sub(f.at.core).divideScalar(b);
  }
  const day = 1 - 0.82 * shared.uNight.value, busy = 1 + L.spin * 0.1;
  for (const m of f.puffs) {
    const u = m.userData;
    if (s.wake) u.t = (time * .17 + u.turn / (PUFFS * 2.4)) % 1;
    else { u.t += dt * .17 * busy; if (u.t > 1) u.t -= 1; }
    const puff = s.wake ? 1 - ease(s.wake.up, .25, 1.64) : 0;
    const t = lerp(u.t, ((time + 3 - u.turn * .022) % 4) / 4, puff), r = 0.35 + t * 1.5;
    m.position.set(u.side ? 5.6 : 4.5, u.side ? 13.95 : 14.95, u.side ? -3.3 : -3.75)
      .sub(f.at.body).applyQuaternion(J.body.quaternion).add(J.body.position);
    m.position.x += t * t * 1.5 + Math.sin(u.turn + t * 4) * 0.18 * t;
    m.position.y += t * 3; m.position.z -= t * 0.3;
    m.scale.setScalar(r * 1.5); m.material.rotation = u.turn + t * 0.7;
    m.material.opacity = 0.62 * Math.min(1, t * 8) * (1 - t) ** 1.3;
    if (puff) {
      m.scale.multiplyScalar(1 + 1.25 * puff);
      m.material.opacity = lerp(m.material.opacity, .94 * ease(t, 0, .09) * (1 - ease(t, .18, .64)), puff);
      m.position.y += t * 3 * puff;
    }
    m.material.color.setRGB((.8 - .55 * puff) * day, (.8 - .5 * puff) * day, (.86 - .43 * puff) * day);
  }
  const scale = s.arm === false ? 0.0001 : 1;
  J.fistR.scale.setScalar(scale); J.sleeveR.scale.set(scale, J.sleeveR.scale.y * scale, scale); J.armR.scale.setScalar(scale);
}
// The arm that broke off: the same model with everything else folded away. It falls, tips over and stays on the ground.
const ARM = ['base', 'fistR', 'sleeveR'];
export function brokenArm() {
  const f = flat(figure('boss', 1), M.boss.solid); for (const j of f.joints) if (!ARM.includes(j.name)) f.J[j.name].scale.setScalar(0.0001);
  const turn = new T.Group(); f.root.remove(f.rig); f.rig.position.set(-5.6, -4, 1.3); turn.add(f.rig); f.root.add(turn); f.turn = turn; f.age = 0; return f;
}
export function dropArm(f, dt) { // turns round the middle of the arm
  f.age += dt; const t = f.age, fall = Math.min(1, t / 0.55), hop = t > 0.55 && t < 0.95 ? Math.sin((t - 0.55) / 0.4 * Math.PI) * 0.35 : 0, tip = soft(clamp((t - 0.12) / 0.85, 0, 1));
  f.turn.position.y = lerp(4.6, 1.75, fall * fall) + hop; f.turn.rotation.set(0.12 * tip, 0.35 * tip, -1.42 * tip);
}
// For tools/shoot.js. Keep the old 'warn' and 'slam' stills at the hold and impact.
export function showPose(f, pose, time = 1) {
  if (!f.live) rig(f);
  f.hot.value = 0;
  if (pose === 'rest') {
    for (const j of f.joints) {
      const bone = f.J[j.name];
      bone.position.fromArray(j.at); bone.quaternion.identity(); bone.scale.setScalar(1);
    }
    return;
  }
  f.live = motion();
  for (const g of f.arms) g.angle = g.depth = g.turn = 0;
  const lengths = {slam: 1.1, crown: .95, wall: 1.25, fire: 1.15, rock: 1, call: 0.95, roar: 1.4};
  const kind = pose === 'warn' ? 'slam' : lengths[pose] ? pose : '';
  const duration = lengths[kind] || 0.9, progress = pose === 'slam' ? 1.18 : duration * 0.65;
  const s = {kind, arm: kind !== 'wall' && kind !== 'fire', to: -1, ridden: pose === 'shrug',
    walking: pose === 'walk', closed: pose !== 'open', fists: {L: {}, R: {}}};
  for (let i = -90; i <= 0; i++) {
    const t = progress + i / 60;
    s.time = time + i / 60; s.step = s.walking ? 1000 + s.time * 46 : 0;
    s.k = clamp(t / duration, 0, 1); s.since = t > duration ? t - duration : 99;
    s.n = 0; s.shrug = s.ridden ? s.k : 0;
    s.dip = bossShape(s, s.fists).dip;
    poseGate(f, s, 1 / 60);
  }
}
