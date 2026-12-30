// What rules/siege.js knows, drawn: the catapult with its villager, stones and fire, the mounted knights, and the two bronze statues beside the door of the hall where you hire them.
// Models and moves by Astra 6.3, picked by Arnaud on 2026-12-26: The Tall Swing, The Ivory Charger, the statues. Each model's moves are in view/siege/<name>.js.
//   const siege3 = createSiege({scene, S, X, Y, FACES, actor, fine});
//   siege3.show(dt, now, seen, at once)    before the people; siege3.rider(unit, dt, now), siege3.fall(downed, dt, now) for a knight; siege3.flames(monster, its actor, dt, now) for a burning monster
//   siege3.lit(camera, renderer, light, V) the statues' light, before each picture. Everything else is an actor (view.js) and is lit there
import * as T from 'three';
import {lerp, smooth} from './kit.js';
import {M, figure, have} from './models.js';
import {flat} from './flat.js';
import {newPerson, havePerson} from './people.js';
import {horseHelp, handHelp} from './siege/tools.js';
import * as RIDE from './siege/rider-a.js';
import * as POST from './siege/post-a.js';
import * as CATA from './siege/cata-b.js';
import * as FIELD from './siege/fire-field.js';
import * as BURNS from './siege/fire-mob.js';
import * as FIRE from './siege/fire-shot.js';
import * as HIT from './siege/stone-hit.js';
import * as STONE from './siege/stone-shot.js';
export const FILES = ['rider-a', 'post-a', 'cata-b', 'stone-shot', 'fire-shot', 'stone-hit', 'fire-field', 'fire-mob'], riderFile = face => 'rider-a-' + face;
const BUY = 0.65, WAITS = [0.3, 0.52], STAND_Z = -1.9, POST_Z = -3.1, LANE_Z = -0.85, DOOR_Z = -0.1; // BUY: seconds into the statue's clip `buy` when the living knight appears. STAND_Z: beside the road, close to you (Arnaud, 2026-12-30: "also maybe its a bit too much in bg"; -2.75 before). LANE_Z, DOOR_Z: on its way along the road, and through the door of a wall. WAITS: paid for, and still on the way: the gold climbs up the statue and stays there

const still = f => { for (const j of f.joints) { const b = f.J[j.name]; b.position.set(...j.at); b.rotation.set(0, 0, 0); b.scale.setScalar(1); } };
// A model with a person: the knight sits on the horse's joint `seat`, the villager stands beside the catapult. Both are drawn like everyone else.
//   update(dt, {clip, t: seconds since it began, time, cut: soften the change although the clip stays the same, ...what the model's own file asks for})
function crewed(name, who, MOVES, ride) {
  if (!have(name) || !havePerson(who)) return null; const f = flat(figure(name), M[name].solid), root = new T.Group(), person = newPerson(who), rest = {}, body = {}, P = person.J; root.add(f.root);
  for (const j of f.joints) rest[j.name] = {at: [...j.at], world: [...j.world]}; const bones = Object.values(P).filter(b => !b.name.startsWith('sway_')); for (const b of bones) body[b.name] = b.position.toArray();
  const H = ride && horseHelp(f, {F: [rest.footFL.world[0], 0, rest.footFL.world[2] + 0.03], B: [rest.footBL.world[0], 0, rest.footBL.world[2] + 0.02]}), R = handHelp(root, f, person, body), tool = new T.Quaternion(), was4 = new T.Quaternion(), flash = {w: 0}, joints = f.joints.map(j => f.J[j.name]), all = [...joints, ...bones];
  if (ride) { f.J.seat.add(person.root); person.root.position.set(0, -body.hips[1], 0); } else root.add(person.root); P.held.scale.setScalar(0.001); let fresh = true, was = '', from = null, mixed = 1;
  const blend = (list, n) => { if (mixed >= 1 || !from) return; const k = mixed * mixed * (3 - 2 * mixed); list.forEach((b, i) => { const [p, q] = from[n + i]; b.position.lerpVectors(p, b.position, k); b.quaternion.copy(was4.copy(q).slerp(b.quaternion, k)); }); };
  return {root, f, person, flash, yaw: null, clips: MOVES.clips, rest() { fresh = true; this.yaw = null; }, lod: f.lod,
    update(dt, o) {
      const c = MOVES.clips[o.clip], s = {seed: 0, run: 0, strength: 1, ...o, rest}, change = o.clip !== was; if (change || o.cut) { from = !fresh && was && (!change || MOVES.clips[was].next !== o.clip || MOVES.clips[was].stride) ? all.map(b => [b.position.clone(), b.quaternion.clone()]) : null; mixed = from ? 0 : 1; was = o.clip; } mixed = Math.min(1, mixed + dt / (c.blend ?? 0.2));
      still(f); if (ride) { const g = {}; MOVES.horse(g, o.clip, s, H); for (const j of f.joints) { const b = f.J[j.name], r = g[j.name], q = g['@' + j.name], z = g['*' + j.name]; if (r) b.rotation.set(...r); if (q) b.position.set(j.at[0] + q[0], j.at[1] + q[1], j.at[2] + q[2]); if (z !== undefined) b.scale.setScalar(z); } } else MOVES.pose(f.J, o.clip, o.t, s);
      blend(joints, 0); root.updateMatrixWorld(true); person.flash.w = flash.w; f.flash.set(1, 1, 1, flash.w);
      person.update(fresh ? 0.001 : dt, {mode: 'slash', time: o.time, pose() { for (const b of bones) { b.position.fromArray(body[b.name]); b.rotation.set(0, 0, 0); } person.root.updateMatrixWorld(true); (MOVES.ride || MOVES.man)(P, o.clip, s, R); blend(bones, joints.length); tool.copy(P.tool.quaternion); P.nock.position.y = -0.2; }}); // people.js adds the wrist to nock again
      P.tool.quaternion.copy(tool); fresh = false;
    },
    lit(cam, renderer, p, light) { f.lit(cam, renderer, p, light, ride ? 2.4 : 2); person.lit(cam, renderer, p, light); }};
}
// One without a person: stones, flames, statues.
function thing(name, MOVES) {
  if (!have(name)) return null; const f = flat(figure(name), M[name].solid);
  return {f, root: f.root, clips: MOVES.clips, lod: f.lod, rest() {}, update(clip, t, s = {}) { still(f); const c = MOVES.clips[clip]; MOVES.pose(f.J, clip, c.loop ? t % c.time : t, s); }, lit(cam, renderer, p, light) { f.lit(cam, renderer, p, light, 1.6); }};
}
export function createSiege({scene, S, X, Y, FACES, actor, fine, floor = () => 0, ledges = () => []}) {
  const posts = []; let swing = null;
  const place = (a, x, y, z) => { a.root.position.set(X(x), y, z); a.root.scale.set(1, 1, 1); a.lod(fine(X(x))); return a; }, turn = (a, face, dt) => { const want = (face > 0 ? 1 : -1) * (Math.PI / 2 - 0.16); a.yaw = a.yaw === null ? want : a.yaw + (want - a.yaw) * (1 - Math.exp(-dt * 7)); a.root.rotation.y = a.yaw; };
  // Which move, and how far into it: the blow and the rearing by the clock of the rules, the gaits by the way it has gone
  const gait = (u, c) => [c, u.run * S / RIDE.clips[c].speed], clipOf = u => u.mode === 'blow' ? [u.blow, RIDER.blows[u.blow].time - u.t] : u.mode === 'rear' ? ['rear', RIDER.rear - u.t] : u.mode === 'charge' ? u.strike > 0 ? ['strike', 0.55 - u.strike] : gait(u, 'charge') : u.hurt > 0.35 ? ['hurt', 0.7 - u.hurt] : u.mode === 'go' ? gait(u, u.trot ? 'trot' : 'ride') : [u.ready ? 'guard' : 'stand', 0];
  const knight = (u, dt) => { const face = FACES[u.look % 8], a = actor(u, 'rider-' + face, () => crewed('rider-a', riderFile(face), RIDE, true)); if (!a) return null; if (a.fresh) { a.rest(); a.fresh = false; } place(a, u.x, Y(u.y), -0.75 - (u.place || 0) * 0.2); turn(a, u.face, dt); if (u.at3) { a.root.position.copy(u.at3); a.root.rotation.y = a.yaw = u.at3.yaw; } return a; }; // at3: the level says where it is (levels/01/view/ending/zeppelin.js)
  function statues(dt, now, seen, near) {
    if (!have('post-a')) return;
    RIDER.places.forEach((x, n) => {
      const q = posts[n] ||= Object.assign(thing('post-a', POST), {x, taken: null, rise: 0, clip: '', t: 0}), set = c => { q.clip = c; q.t = 0; }, on = town.stage >= RIDER.level && town.build <= 0, u = units.find(u => u.place === n) || null; if (!q.root.parent) scene.add(q.root);
      if (!q.clip) { set(u ? 'taken' : 'free'); q.taken = u; } if (u !== q.taken) { set(u ? near ? 'taken' : 'buy' : 'back'); q.taken = u; }
      q.rise = on ? Math.min(1, q.rise + (near ? 1 : dt * 1.4)) : 0; q.root.visible = q.rise > 0.01 && seen(x); q.t += dt; const c = q.clips[q.clip]; if (q.t >= c.time && !c.loop) set(c.next); if (!q.root.visible) return;
      place(q, x, 0, POST_Z); q.root.scale.y = 1 - (1 - q.rise) ** 3; if (!u && q.clip === 'free' && comingTo(x) > 0) q.update('buy', WAITS[0] + (WAITS[1] - WAITS[0]) * (0.5 - 0.5 * Math.cos(now * 2.6))); else q.update(q.clip, q.t);
    });
  }
  // How far back it is at x: beside the road where it stands, on the road in between, in the middle of the road where a wall stands, and past the pillars of a ledge to climb on.
  const REST = 0.1, HALF = 1.05, high = x => { const y = standAt(x); return Y(y) + (floor(x, y) || 0); }, full = new Map(), corner = new T.Vector3();
  // What of a ledge is as low as the folded catapult: for every half metre along the road, which depths are taken, in tenths of a metre from -5 to 2.
  function taken(g) {
    let f = full.get(g); if (f) return f; full.set(g, f = new Map()); g.updateMatrixWorld(true);
    g.traverse(m => {
      const P = m.isMesh && m.geometry.attributes.position; if (!P) return; const I = m.geometry.index, n = I ? I.count : P.count;
      for (let k = 0; k < n; k += 3) {
        const lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9]; for (let q = 0; q < 3; q++) corner.fromBufferAttribute(P, I ? I.getX(k + q) : k + q).applyMatrix4(m.matrixWorld).toArray().forEach((v, c) => { lo[c] = Math.min(lo[c], v); hi[c] = Math.max(hi[c], v); });
        if (lo[1] > 1.95 || hi[1] < 0.15) continue; for (let x = Math.floor(lo[0] * 2); x <= hi[0] * 2; x++) { let row = f.get(x); if (!row) f.set(x, row = new Uint8Array(71)); for (let z = Math.max(0, Math.round(lo[2] * 10 + 50)); z <= Math.min(70, hi[2] * 10 + 50); z++) row[z] = 1; }
      }
    }); return f;
  }
  // The depth nearest to z, between back and front, where it touches least of what stands from a to b.
  function free(g, a, b, z, back, front) { let best = z, least = 1e9; const f = taken(g); for (let q = back; q <= front + 0.01; q += 0.1) { let n = 0; for (const [x, row] of f) if (x / 2 + 0.5 > a && x / 2 < b) for (let c = Math.max(0, Math.round((q - HALF) * 10 + 50)); c <= Math.min(70, (q + HALF) * 10 + 50); c++) n += row[c]; n = n * 4 + Math.abs(q - z); if (n < least) { least = n; best = q; } } return best; }
  const near3 = x => ledges().filter(g => Math.abs(g.position.x - x) < 14), rests = new Map();
  const rest = x => { let z = rests.get(x); if (z === undefined) { z = STAND_Z; for (const g of near3(X(x))) z = Math.min(z, free(g, X(x) - 2.6, X(x) + 1.7, STAND_Z, -2.9, STAND_Z)); rests.set(x, z); } return z; };
  function lane(Q, x) {
    if (!Q.road) return rest(Q.x); const a = Math.abs(x - Q.left) * S, b = Math.abs(x - Q.to) * S; let z = LANE_Z;
    for (const g of near3(X(x))) { const f = taken(g); if (!f.size) continue; const [from, to] = g.wide3 ||= [Math.min(...f.keys()) / 2, Math.max(...f.keys()) / 2 + 0.5]; const its = [Q.left, Q.to].find(q => rest(q) < STAND_Z && X(q) > from - 2.6 && X(q) < to + 2.6); z = lerp(z, its !== undefined ? rest(its) : g.lane3 ??= free(g, -1e9, 1e9, LANE_Z, -1.1, 1.4), 1 - smooth(0.2, 3.5, Math.max(from - X(x) - 2.1, X(x) - 3.2 - to))); }
    for (const w of town.walls) if (w.hp > 0) z = lerp(z, DOOR_Z, 1 - smooth(3.2, 6.5, Math.abs(x - w.x) * S)); return lerp(rest(a < b ? Q.left : Q.to), z, smooth(0, 5, Math.min(a, b)));
  }
  function catapult(dt, now, seen) {
    swing = null; const Q = stand; if (!Q || !seen(Q.x)) return; const face = FACES[Q.look % 8], a = actor(Q, 'cata-' + face, () => crewed('cata-b', 'villager-' + face, CATA)); if (!a) return; if (a.fresh) { a.rest(); a.fresh = false; a.paid = Q.lit !== null; }
    const k = Math.min(1, Q.moved * 1.5), up = 1 - (1 - k) ** 3, paid = Q.lit !== null, cut = paid && !a.paid && Q.clip === 'load', here = lane(Q, Q.x), ease = a.z3 === undefined || a.far3 !== undefined && Math.abs(Q.x - a.far3) > 40 ? 1 : 1 - Math.exp(-dt * 9); a.paid = paid; a.far3 = Q.x;
    // It comes out onto the road, keeps to its middle in the door of a wall, and follows the ground.
    const on = Q.road ? 1 : 0, ahead = [Q.x - 24, Q.x + 24], rise = high(ahead[1]) - high(ahead[0]), want = on ? -Math.atan2(lane(Q, Q.x + 6) - lane(Q, Q.x - 6), 12 * S) : 0; a.z3 = lerp(a.z3 ?? here, here, ease); a.turn3 = lerp(a.turn3 ?? want, want, ease); a.tilt3 = lerp(a.tilt3 ?? 0, Math.atan2(rise, 48 * S), ease);
    place(a, Q.x, high(Q.x), a.z3); a.root.rotation.set(0, (Q.road ? REST * smooth(LANE_Z, STAND_Z, a.z3) : REST) + a.turn3, a.tilt3, 'YXZ'); a.root.scale.y = Math.max(0.001, up); a.root.visible = up > 0.01; swing = a;
    const clip = Q.clip === 'light' ? 'empty' : Q.clip, c = CATA.clips[clip];
    a.update(dt, {clip, t: c.loop ? Q.t % c.time : Q.t, stones: Q.stones, hot: Q.hot, bowl: Q.bowl === 'fire', light: Q.lit ?? undefined, from: paid ? Q.from : undefined, run: (Q.run || 0) * S, back: !!Q.back, time: now, cut});
  }
  return {
    show(dt, now, seen, near) {
      statues(dt, now, seen, near); catapult(dt, now, seen);
      for (const s of stones) if (seen(s.x)) { const a = actor(s, s.lit ? 'fire-shot' : 'stone-shot', () => thing(s.lit ? 'fire-shot' : 'stone-shot', s.lit ? FIRE : STONE)); if (!a) continue; place(a, s.x, Y(s.y), (rest(stand?.x ?? s.x) - 0.29) * Math.max(0, 1 - s.age / 0.8)); a.root.rotation.z = Math.atan2(-s.vy, s.vx); a.update('fly', s.age); }
      for (const h of hits) if (seen(h.x)) { const a = actor(h, 'stone-hit', () => thing('stone-hit', HIT)); if (a) place(a, h.x, Y(standAt(h.x)), 0).update('hit', h.age); }
      for (const f of fires) if (seen(f.x, 50)) { const a = actor(f, 'fire-field', () => thing('fire-field', FIELD)), out = SIEGE.fire - FIELD.clips.out.time, burst = FIELD.clips.burst.time; if (a) place(a, f.x, Y(standAt(f.x)), 0).update(...f.age < burst ? ['burst', f.age] : f.age < out ? ['burn', f.age - burst] : ['out', f.age - out]); }
    },
    // The knight steps out of the light of the statue: not before its flash.
    first: () => crewed('rider-a', riderFile(FACES[0]), RIDE, true)?.root, // a knight, only to prepare the drawing programs
    rider(u, dt, now) { const q = posts[u.place]; if (q && q.taken === u && q.clip === 'buy' && q.t < BUY) return null; const a = knight(u, dt); if (!a) return null; const [clip, t] = clipOf(u); const waits = clip === 'stand' || clip === 'guard'; if (waits && u.pose3 !== clip) u.since3 = now; u.pose3 = clip; a.flash.w += ((u.hurt > 0.6 ? 0.5 : 0) - a.flash.w) * 0.5; a.update(dt, {clip, t: waits ? (now - u.since3 + u.place * 2.3) % RIDE.clips[clip].time : t, run: u.run * S, time: now}); return a; },
    fall({unit: u, age}, dt, now) { const a = knight(u, dt); if (!a) return; a.flash.w = age < 0.1 ? 0.8 : 0; a.root.position.y -= Math.max(0, age - 2.6) * 1.6; a.update(dt, {clip: 'fall', t: Math.min(age, RIDE.clips.fall.time), run: u.run * S, time: now}); },
    // Fire on a monster. The model is made for one that walks to the left.
    flames(m, b, dt, now) {
      const burns = m.fire > 0 && !m.dead; if (!burns && !m.flame3) return; const F = m.flame3 ||= {since: now, out: null}; if (burns && F.out !== null) Object.assign(F, {since: now, out: null}); if (!burns && F.out === null) F.out = now; if (F.out !== null && now - F.out > BURNS.clips.out.time) { m.flame3 = null; return; }
      const a = actor(F, 'fire-mob', () => thing('fire-mob', BURNS)); if (!a) return; const on = now - F.since, start = BURNS.clips.catch.time; place(a, m.x, b.root.position.y, b.root.position.z); if (m.face > 0) a.root.scale.x = -1;
      a.update(...F.out !== null ? ['out', now - F.out] : on < start ? ['catch', on] : ['burn', on - start], {w: MOBS[m.kind].hw * 2 * S, h: MOBS[m.kind].h * S});
    },
    // For the gold line round what you would pay for, and how high its price hangs: [metres, depth].
    at(x) { const q = posts.find(q => q.x === x && q.root.visible); return q ? {figure: q.f, at: [X(x), 1.2, POST_Z], top: [2.9, POST_Z]} : swing && stand && stand.x === x ? {figure: swing.f, at: [X(x), 2, swing.z3], top: [stand.road ? 3.4 : 5.2, swing.z3]} : null; },
    lit(cam, renderer, light, V) { for (const q of posts) if (q.root.visible) q.lit(cam, renderer, V.copy(q.root.position).setY(1.2), light); },
    glow: () => fires.map(f => [f.x, Math.min(1, f.age * 5, (SIEGE.fire - f.age) * 1.6)]), // how strongly each fire lights the ground
    // Whoever walks past the catapult walks in front of it, not through it: how far back somebody at x may be who wants to be at z.
    clear(x, z) { const q = stand, at = !q ? 0 : swing?.z3 ?? rest(q.x); return !q || x < q.x - (q.road ? 74 : 58) || x > q.x + (q.road ? 50 : 40) || z < at - 1.2 ? z : Math.max(z, Math.min(2.2, at + 1.25)); },
    lampOff: x => !!stand && x > stand.x - 62 && x < stand.x + 42 && !(stand.road && swing && swing.z3 > -1.2), // a street lamp gives way to it, but not on its way along the road
  };
}
