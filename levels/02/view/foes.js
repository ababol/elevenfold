// The bulls of the plain and Old Barley, with their red reins. Bodies, joints and the poses they are blended from are Astra's (pitches/l2-beasts/shots.js).
import * as T from 'three';
import {ownLamp} from './own-lamps.js';
import {figure, still, M} from './models.js';
import {flat} from './flat.js';
import {GAITS} from './gaits.js';
import {rnd, smooth} from './kit.js';
import {tellBarley, castTime} from './barley-tells.js';
import {doze, resetDoze, prepareDoze} from './waking.js';
import {poseCalf} from './calf.js';
const S = 0.05, SIZE = {redmane: 0.92, yearling: 0.95, drumox: 0.92}, MODEL = {redmane: 'bull', yearling: 'calf', drumox: 'ox'}, K = {bull: 1.5, ox: 1.74, calf: 0.775, barley: 3.6}, lerp = (a, b, k) => a + (b - a) * k;
/* ---------- a rein: a red band with a pale hem, bent anew for every picture ---------- */
const STEMS = 52, SEG = 26, red = new T.MeshStandardMaterial({vertexColors: true, roughness: 0.7, side: T.DoubleSide, emissive: '#7a0a06', emissiveIntensity: 0.35});
export function rein(width = 0.34, heap = false) { const g = new T.BufferGeometry(), rows = [-1, -0.8, 0.8, 1], n = (SEG + 1) * 4 + (heap ? STEMS*4 : 0), col = new Float32Array(n * 3), idx = [], hem = new T.Color('#ffe9d2'), mid = new T.Color('#e01812'); g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(n * 3).fill(0).map((_, i) => i % 3 === 1 ? 0.8 : i % 3 === 2 ? 0.6 : 0), 3));
  for (let i = 0; i <= SEG; i++) for (let j = 0; j < 4; j++) { (j % 3 ? mid : hem).toArray(col, (i * 4 + j) * 3); if (i < SEG && j < 3) { const a = i * 4 + j; idx.push(a, a + 4, a + 1, a + 1, a + 4, a + 5); } }
  // The cut straw under the horn shares the first band's dynamic buffer.
  if (heap) {
    for (let i=0; i<STEMS; i++) {
      const k = 4*(SEG+1+i);
      idx.push(k,k+1,k+2,k,k+2,k+3);
      for (let j=0; j<4; j++) {
        const straw = i>=32, light = straw ? (i%4 ? 2.45 : 1.18) : .014+.038*rnd(i,7);
        col[3*(k+j)] = light;
        col[3*(k+j)+1] = light*(straw && i%4 ? .93 : .35);
        col[3*(k+j)+2] = light*(straw && i%4 ? .67 : .08);
      }
    }
    g.setDrawRange(0,SEG*18);
  }
  g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setIndex(idx); const m = new T.Mesh(g, red.clone()); m.frustumCulled = false; m.castShadow = true;
  // The rein glows red. Keep that emission off the soil and straw batched
  // with it. Only their vertices fall outside the band's red range (.75–1).
  if (heap) m.material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>',
      'if (vColor.r < .1 || vColor.r > 1.1) outgoingLight = vColor.rgb;\n#include <opaque_fragment>');
  };
  const p = g.attributes.position;
  m.segments = SEG;
  m.row = (i, x, y, z, twist = 0) => {
    const dy = width / 2 * Math.sin(.95 + twist), dz = width / 2 * Math.cos(.95 + twist);
    for (let j = 0; j < 4; j++) p.setXYZ(i * 4 + j, x, y + rows[j]*dy + width*.36, z + rows[j]*dz);
    if (i === SEG) p.needsUpdate = true;
  };
  m.bend = f => { for (let i = 0; i <= SEG; i++) m.row(i, ...f(i / SEG)); };
  return m;
}
// up(d): height in metres d metres behind the neck. Held: a tight line to the arrow.
function drape(m, neck, face, long, time, held, up) {
  if (held) { const tight = Math.min(1, Math.abs(neck[0] - held[0]) / held[1]), sag = (1 - tight) * 0.9, hum = tight > 0.98 ? Math.sin(time * 70) * 0.012 : 0; m.bend(t => [lerp(neck[0], held[0], t), Math.max(0.05, lerp(neck[1], 0.06, t) - Math.sin(t * Math.PI) * sag + hum * Math.sin(t * Math.PI)), lerp(neck[2], 0.15, t), 0.2]); return; }
  m.bend(t => { const d = t * long, y = up(d); return [neck[0] - face * d, Math.max(0.045, y + Math.sin(d * 3.2 - time * 9) * 0.10 * Math.min(1, d) * (0.4 + t)), lerp(neck[2], 0.35, Math.min(1, t * 2)) + Math.sin(d * 2.1 - time * 6) * 0.16 * t, Math.sin(d * 2 - time * 5) * 0.35 * t]; });
}
/* ---------- poses ---------- */
// [body up, body pitch, neck, head, jaw, then for the feet FL FR BL BR: how far forward, how high], in units of the animal's size.
const POSES = {stand: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], ram: [-.107, .071, .238, .109, .028, .45, 0, -.228, .07, .073, 0, -.298, 0], skid: [-.231, -.101, -.568, -.32, .086, .609, 0, .516, 0, .061, 0, -.103, 0], hit: [-.09, -.136, -.255, -.27, .241, .2, 0, -.1, 0, .05, 0, -.1, 0], duck: [-.277, .033, .218, .048, 0, .335, 0, -.231, .061, .046, 0, -.274, .025],
  stomp: [-.075, -.145, -.097, .05, .1, .61, .91, -.021, 0, .211, 0, -.216, 0], charge: [-.192, .132, .231, .178, .035, .598, .1, -.415, 0, -.542, .135, .364, 0], kneel: [-.725, .266, .122, -.382, 0, -.346, 0, -.346, 0, .048, 0, .048, 0], collapse: [-.916, .095, .013, -.106, .153, -.2069, 0, -.2069, 0, -.092, 0, -.092, 0]};
const mixed = Array(13).fill(0), wrap = v => ((v % 1) + 1) % 1;
// Between the eight moments of the gallop, evenly round.
function gallop(phase, G) { const n = G.at.length, f = wrap(phase) * n, i = Math.floor(f), t = f - i, a = G.at[(i + n - 1) % n], b = G.at[i], c = G.at[(i + 1) % n], d = G.at[(i + 2) % n]; for (let j = 0; j < 13; j++) mixed[j] = 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); for (let j = 6; j < 13; j += 2) mixed[j] = Math.max(0, mixed[j]); return mixed; }
// A walk on four beats: a foot stands for two thirds of the time and moves back with the ground.
const BEAT = [0.25, 0.75, 0, 0.5], LONG = 0.62, STAND = 0.66; function walk(phase, go = 1) { mixed.fill(0); mixed[0] = -0.02 + Math.sin(phase * 4 * Math.PI) * 0.012; mixed[2] = 0.06 + Math.sin(phase * 4 * Math.PI + 1) * 0.05; for (let i = 0; i < 4; i++) { const p = wrap(phase + BEAT[i]), t = (p - STAND) / (1 - STAND); mixed[5 + i * 2] = (p < STAND ? 0.5 - p / STAND : t * t * (3 - 2 * t) - 0.5) * LONG * STAND * go; mixed[6 + i * 2] = p < STAND ? 0 : Math.sin(t * Math.PI) * 0.16 * go; } return mixed; }
const ac = x => Math.acos(Math.min(1, Math.max(-1, x))), LEGS = ['FL', 'FR', 'BL', 'BR'];
// Puts the joints where the pose wants them; the legs are worked out from the feet.
export function take(f, P, size, sole) { const J = f.J, b = J.body, R = f.rest ||= Object.fromEntries(f.joints.map(j => [j.name, j.at])), by = R.body[1] + P[0] * size, c = Math.cos(P[1]), s = Math.sin(P[1]); b.position.y = by; b.rotation.x = P[1]; J.neck.rotation.x = P[2]; J.head.rotation.x = P[3]; J.jaw.rotation.x = P[4];
  LEGS.forEach((n, i) => { const a = R['leg' + n], v = R['shin' + n], w = R['hoof' + n], hy = by + a[1] * c - a[2] * s, hz = R.body[2] + a[1] * s + a[2] * c, l = Math.hypot(v[1], v[2]), m = Math.hypot(w[1], w[2]), z = a[2] + R.body[2] + v[2] + w[2] + P[5 + i * 2] * size - hz, h = hy - size * (sole + P[6 + i * 2]), r = Math.min(l + m - 0.001, Math.hypot(z, h)), angle = Math.atan2(-z, h), sign = i < 2 ? -1 : 1, up = angle + sign * ac((l * l + r * r - m * m) / (2 * l * r)) - Math.atan2(-v[2], -v[1]), down = angle - sign * ac((m * m + r * r - l * l) / (2 * m * r)) - Math.atan2(-w[2], -w[1]); J['leg' + n].rotation.x = up - P[1]; J['shin' + n].rotation.x = down - up; J['hoof' + n].rotation.x = -down; }); }
const toward3 = (P, goal, k) => { for (let i = 0; i < 13; i++) P[i] += (goal[i] - P[i]) * k; };
/* ---------- bulls ---------- */
export const file = kind => MODEL[kind];
export function foe(kind, tough) { const name = MODEL[kind], f = flat(figure(name), M[name].solid); f.kind = kind; f.size = SIZE[kind]; f.body = K[name]; f.gait = GAITS[name]; f.edge.value = 0.9; f.tough.value = tough ? 1 : 0; f.P = [...POSES.stand]; f.shown = {turn: 0, phase: Math.random(), was: null}; f.lod = () => {};
  f.strap = kind === 'yearling' ? null : rein(kind === 'drumox' ? 0.42 : 0.34); if (f.strap) { f.root.add(f.strap); f.ring = still('rein-ring'); f.root.add(f.ring); }
  if (kind === 'drumox') { f.drum = figure('drum'); f.rig.add(f.drum.root); } return f; }
export function poseFoe(f, m, s, dt) {
  if (m.kind === 'yearling') return poseCalf(f, m, s, dt);
  const T0 = MOBS[m.kind], v = f.shown, near = r => 1 - Math.exp(-dt * r), pinned = m.mode === 'pinned', fast = m.mode === 'act', k = f.size, unit = f.body * k; if (f.fresh) { v.turn = m.face; v.was = s.run; f.fresh = false; f.P = [...POSES.stand]; } v.turn += (m.face - v.turn) * near(9);
  const went = Math.max(0, s.run - (v.was ?? s.run)); v.was = s.run; v.phase += went / (unit * (fast ? f.gait.long : LONG)); const J = f.J, P = f.P, w = v.phase * 6.283;
  if (pinned) { toward3(P, POSES.skid, near(20)); P[2] += Math.sin(s.time * 17) * 0.03; P[0] += Math.sin(s.time * 23) * 0.006; } else if (s.stun) { toward3(P, POSES.hit, near(16)); } else if (s.warn) { toward3(P, POSES.ram, near(12)); const paw = Math.sin(s.time * 11); P[5] = 0.25 + paw * 0.28; P[6] = Math.max(0, Math.cos(s.time * 11)) * 0.2; } else if (fast) toward3(P, gallop(v.phase, f.gait), near(40)); else if (s.moving) toward3(P, walk(v.phase), near(26)); else { toward3(P, POSES.stand, near(8)); P[2] += Math.sin(s.time * 1.3) * 0.004; }
  take(f, P, f.body, 0.123); J.head.rotation.y = s.stun ? 0.2 * Math.sin(s.time * 3) : 0; J.head.rotation.z = s.stun ? -0.22 : 0; const go = fast ? 1 : 0; J.tailA.rotation.x = pinned ? 0.55 : go * (0.55 + 0.38 * Math.cos(w)) + 0.15; J.tailA.rotation.y = Math.sin(s.time * 2.1) * 0.25 * (1 - go); J.tailB.rotation.set(go * 0.26, 0.2 * Math.sin(s.time * 2.1 - 0.8), 0); for (let i = 0; i < 3; i++) J['mane' + i].rotation.x = 0.1 * Math.sin((fast ? w : s.time * 1.5) - i) * (fast ? 1 : 0.35);
  const yaw = v.turn * (Math.PI / 2 - (pinned ? 0.30 : 0.34)); f.rig.scale.setScalar(k); f.rig.rotation.set(0, yaw, 0); f.hot.value = s.warn ? 1 : 0;
  if (f.drum) { // both shafts turn about the axle, so that the roller stays on the road while the shoulders rise
    const R = f.rest, y = P[0] * f.body + R.body[1], c = Math.cos(P[1]), q = Math.sin(P[1]), at = f.joints.find(j => j.name === 'yokeL').world, ly = at[1] - R.body[1], lz = at[2] - R.body[2], hy = y + ly * c - lz * q, hz = R.body[2] + ly * q + lz * c, r = 0.919, dy = 0.955 * 1.74 - r, reach = 3.7, a = Math.atan2(dy, reach) - Math.asin(Math.min(1, (hy - r) / Math.hypot(reach, dy))); f.drum.J.frame.rotation.x = a; f.drum.J.roller.rotation.x = s.run * m.face * v.turn / (0.919 * k) - a; f.drum.root.position.set(0, 0, hz - (reach * Math.cos(a) + dy * Math.sin(a)) + 1.482); }
  if (f.strap) { const call = !m.held && (s.warn || fast) ? (stats.pins ? 0.25 : 0.9) * (0.6 + 0.4 * Math.sin(s.time * 14)) : 0; f.strap.material.emissive.set('#ff2a12'); f.strap.material.emissiveIntensity = 0.18 + call; // it lights up when it can be nailed down, most of all until you have done it once
    const side = 1.12 * k * (m.kind === 'drumox' ? 1.16 : 1), up = (f.rest.body[1] + P[0] * f.body - 0.05) * k, n = T0.h * 0.62 * S, neck = [-m.face * 0.12 + Math.cos(yaw) * side * -v.turn * 0.35, up, side * 0.95], back = T0.rein * S; f.ring.position.set(neck[0], neck[1] - 0.2, neck[2] + 0.06); f.ring.rotation.set(0, 0, m.face * -0.9);
    drape(f.strap, neck, m.face, back, s.time, m.held && [(m.held.x - m.x) * S, m.held.long * S], d => up * Math.max(0, 1 - d / (back * 0.55)) ** 1.6); }
}
/* ---------- Old Barley ---------- */
export function barley() { const f = flat(figure('barley'), M.barley.solid); f.straps = [rein(0.62,true), rein(0.62)]; f.straps.forEach(r => f.root.add(r)); f.shown = {turn: -1, phase: 0, was: null, gone: [0, 0, 0, 0]}; f.P = [...POSES.stand]; f.lod = () => {}; f.eye = ownLamp('#38a8ff', 12); f.root.add(f.eye); prepareDoze(f); return f; }
const spot = new T.Vector3();
function furrow(g,face,t) {
  const p = g.attributes.position, rake = smooth(.45,1,t), load = smooth(.39,.91,t);
  const x = 7.9-2.65*rake;
  g.setDrawRange(0,SEG*18+STEMS*6);
  for (let i=0; i<STEMS; i++) {
    const k = 4*(SEG+1+i), a = rnd(i,1), b = rnd(i,2), z = .35+.65*rnd(i,3);
    if (i<4) {
      const y = .095+i*.008, d = -.84+i*.43;
      p.setXYZ(k,face*(x-1.1*load),y,d);
      p.setXYZ(k+1,face*(8.1+a*.6),y,d+.08);
      p.setXYZ(k+2,face*(7.8+b*.85),y,d+.4);
      p.setXYZ(k+3,face*(x-load),y,d+.52);
      continue;
    }
    const straw = i>=32, u = straw ? (i-32)/20 : (i-4)/28;
    const root = x+load*(u*3.1-1.91);
    const top = .08+(.19+Math.sin(Math.PI*u)*(.96+.19*b))*load;
    const width = (straw ? .29 : .51)*load;
    const y = straw ? top-.09*load : .05, h = straw ? top+(.09+.2*a)*load : top;
    const depth = z*.44+(straw ? .69 : 0);
    p.setXYZ(k,face*(root-width),y,depth);
    p.setXYZ(k+1,face*(root+width*(a-.6)),h,depth);
    p.setXYZ(k+2,face*(root+width),h-(.04+b*.16)*load,depth);
    p.setXYZ(k+3,face*(root+width*.61),y,depth);
  }
}
export function poseBarley(f, b, time, dt) {
  const heap = f.straps[0].geometry;
  heap.setDrawRange(0,SEG*18);
  if (b.mode === 'roam' || barleyWaking(b)) {
    doze(f, b, time, take, POSES.kneel);
    return;
  }
  if (f.dozing) resetDoze(f);
  const v = f.shown, near = r => 1 - Math.exp(-dt * r), kneel = b.mode === 'kneel', run = b.mode === 'charge' || b.mode === 'brake' && b.v > 60, k = 0.8, unit = 3.6 * k, P = f.P, J = f.J; v.turn += (b.face - v.turn) * near(4.5); const went = v.was === null ? 0 : Math.max(0, b.step - v.was) * S; v.was = b.step; v.phase += went / (unit * (run ? GAITS.bull.long : LONG)); const w = v.phase * 6.283;
  // During the scoop and its recovery the underlying pose must not accumulate
  // a breath per rendered picture. Meet the ordinary walk at its actual stride.
  const dig = b.mode === 'ploughWarn', prior = f.tell;
  const recovery = b.mode === 'idle' && (b.tossed>0 || prior?.boss===b && prior.fromPlough) && castTime(b)<=.6;
  if (dig || recovery) {
    P.fill(0);
    if (recovery) toward3(P,walk(v.phase),smooth(0,6,b.step-(prior?.ploughStep ?? b.step)));
  } else if (b.mode === 'fallen') toward3(P, POSES.collapse, near(6)); else if (kneel) { toward3(P, POSES.kneel, near(8)); if (dt) P[2] += Math.sin(time * 5) * 0.01; } else if (b.mode === 'slamWarn') toward3(P, POSES.stomp, near(9)); else if (b.slammed > 0) toward3(P, POSES.ram, near(30)); else if (b.mode === 'chargeWarn') { toward3(P, POSES.ram, near(8)); P[5] = 0.25 + Math.sin(time * 9) * 0.25; P[6] = Math.max(0, Math.cos(time * 9)) * 0.16; } else if (b.mode === 'roar') { toward3(P, POSES.hit, near(10)); P[4] = 0.25; } else if (b.mode === 'rockWarn') { toward3(P, POSES.duck, near(7)); if (dt) P[2] += Math.sin(time * 14) * 0.05; } else if (b.mode === 'brake' && !run) toward3(P, POSES.skid, near(9)); else if (run) { const g = gallop(v.phase, GAITS.bull); for (let i = 0; i < 5; i++) g[i] = g[i] * 0.6 + POSES.charge[i] * 0.6; toward3(P, g, near(26)); } else if (went > 0.0005) toward3(P, walk(v.phase), near(20)); else { toward3(P, POSES.stand, near(6)); if (dt) P[2] += Math.sin(time * 1.1) * 0.004; }
  take(f, P, 3.6, 0.15); const hit = b.flash > 0; J.head.rotation.y = hit ? 0.21 : 0; J.head.rotation.z = hit ? -0.2 : 0; J.guard.rotation.z = kneel ? Math.sin(time * 3) * 0.2 : 0; J.ringL.rotation.z = kneel ? -0.5 : -1.1; J.ringR.rotation.z = kneel ? 0.5 : 1.1; J.tailA.rotation.set(run ? 0.6 + 0.3 * Math.cos(w) : 0.18, Math.sin(time * 1.4) * 0.3, 0); for (let i = 0; i < 3; i++) J['mane' + i].rotation.x = 0.09 * Math.sin((run ? w : time * 1.3) - i) * (run ? 1 : 0.4);
  const off = (b.phase - 1) * 2; for (let i = 0; i < 4; i++) { const o = v.gone, q = J['plate' + i]; o[i] = i < off ? Math.min(1.6, o[i] + dt) : 0; const t = o[i]; q.rotation.z = (i < 2 ? -1 : 1) * Math.min(0.7, t * 3); q.position.y = f.rest['plate' + i][1] - Math.max(0, t - 0.25) ** 2 * 14; q.scale.setScalar(t > 1 ? 0.0001 : 1); } // each part of the fight costs him two plates of his armour
  f.rig.scale.setScalar(k); f.rig.rotation.set(0, v.turn * (Math.PI / 2 - 0.36), 0); f.rig.position.set(0, 0, -0.9); f.hot.value = 0;
  if (b.mode !== 'roar') f.root.position.x = b.x * S;
  tellBarley(f, b, dt);
  f.root.updateMatrixWorld(true);
  J.eye.getWorldPosition(spot); f.root.worldToLocal(spot); f.eye.position.set(spot.x + b.face * 0.8, spot.y, spot.z + 1); f.eye.intensity = 14;
  const cast = f.tell.cast;
  if (dig && f.tell.t>.39) furrow(heap,b.face,f.tell.t);
  // A bend travels down the loose band. A nailed one still takes the strain.
  const clock = dig ? time - Math.max(0,.15-b.t) : cast<0 ? time : time - .15*(1-cast/.6);
  for (let i=0; i<2; i++) {
    const r = f.straps[i], held = b.reins?.[i];
    J[i ? 'reinR' : 'reinL'].getWorldPosition(spot); f.root.worldToLocal(spot);
    r.visible = b.mode!=='fallen'; r.material.emissive.setHex(0xff2a12); r.material.emissiveIntensity = .2+(!held && run ? .4 : 0);
    const length = (TUNE.boss.rein+i*30-BARLEY.ring[i])*S + Math.abs(spot.x);
    const pin = held ? (held.x-b.x)*S : 0, span = Math.abs(pin-spot.x);
    const tight = span/(span*1.001+.01), hum = tight>.98 ? Math.sin((clock+i)*70)*.012 : 0;
    for (let j=0; j<=SEG; j++) {
      const u = j/SEG, d = u*length, t = clock+i;
      if (held) {
        const sag = Math.sin(u*Math.PI)*((1-tight)*.9-hum);
        r.row(j,lerp(spot.x,pin,u),Math.max(.05,lerp(spot.y,.06,u)-sag),lerp(spot.z,.15,u),.2);
        continue;
      }
      const wave = (cast-.31*u)/.28;
      const sweep = wave>0 && wave<1 ? Math.sin(Math.PI*wave)*Math.sin(Math.PI*u) : 0;
      const h = spot.y*Math.max(0,1-2*u)**1.6;
      const flutter = Math.sin(d*3.2-t*9)*.1*Math.min(1,d)*(.4+u);
      r.row(j,spot.x-b.face*(d+1.85*sweep),Math.max(.045,h+flutter)+1.85*sweep,
        lerp(spot.z,.35,Math.min(1,u*2))+Math.sin(d*2.1-t*6)*.16*u,Math.sin(d*2-t*5)*.35*u+sweep);
    }
  }
}
