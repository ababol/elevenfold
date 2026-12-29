// The Long Comet, boss of level 12: a glass dragon without wings (models by Astra: orbit/dragon-*.glb).
// The rules move only its head and keep the line it flew (boss.track). Here the body, one straight piece in the file, is bent along that line; legs and tail hang on it.
import * as T from 'three';
import {makeWake} from './waking.js';
import {ownLamp} from './own-lamps.js';
import {figure, M} from './models.js';
import {flat} from './flat.js';
import {X, Y, S} from './kit.js';
import {FILES} from './art.js';
import {createTells, createSpine} from './dragon-tells.js'; // Before each attack the whole body shows which one comes (Arnaud, 2026-12-24); movement by Astra. Lines of it carry the mark TELLS
const {PI, sin, cos, min, max, abs, exp} = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), mix = (a, b, t) => a + (b - a) * t, soft = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const N = 34, V = () => new T.Vector3(), UP = new T.Vector3(0, 1, 0), v0 = V(), v1 = V(), v2 = V(), v3 = V(), m4 = new T.Matrix4(), OUT = [];
let LONG = 17; // metres of the body in the file
// Gives the straight body a chain of joints: every point belongs to the two nearest.
export function prepareBody() {
  for (const n of ['head', 'body', 'legs', 'tail']) { const m = M['dragon-' + n]; if (!m || m.dark) continue; m.dark = true; const seen = new Set(); for (const g of [...m.solid, ...m.glass]) { const c = g.attributes.color, k = g.attributes._kj; if (seen.has(c)) continue; seen.add(c); for (let i = 0; i < c.count; i++) if (k.getX(i) !== 13 && c.getZ(i) > c.getX(i)) c.setXYZ(i, c.getX(i) * 0.42, c.getY(i) * 0.5, c.getZ(i) * 0.62); } } // deeper blue: the night light of the game is brighter than Astra's studio
  const m = M['dragon-body']; if (m.ready) return; m.ready = true; let low = 0; for (const g of m.solid) { g.computeBoundingBox(); low = min(low, g.boundingBox.min.z); } LONG = -low; const gap = LONG / (N - 1);
  m.joints = Array.from({length: N}, (_, i) => ({name: 'b' + i, parent: null, at: [0, 0, -i * gap], world: [0, 0, -i * gap]}));
  for (const g of m.solid) { const p = g.attributes.position, n = p.count, si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4), k = g.attributes._kj; for (let i = 0; i < n; i++) { const s = clamp(-p.getZ(i) / gap, 0, N - 1.001), a = Math.floor(s), f = Math.round((s - a) * 255); si[i * 4] = a; si[i * 4 + 1] = a + 1; sw[i * 4] = 255 - f; sw[i * 4 + 1] = f; k.setY(i, 0); } g.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(sw, 4, true)); }
}
// Glass: dark inside, bright where a facet turns away from you, a slow glimmer running from head to tail.
// Until Astra's models of the other two forms are in: the same body as molten sun (x), cooled to a dark crust (y), or black with a burning edge (z).
export const skin3 = {value: new T.Vector3()}, dusk = {value: 0}; // dusk: 1 = only a dark shape against the night, with bright eyes (the opening shot of level 1)
const glassy = f => { for (const o of f.meshes) { const m = o.material, before = m.onBeforeCompile; m.roughness = 0.34; m.envMapIntensity = 1.5; m.onBeforeCompile = s => { before(s); s.uniforms.skin3 = skin3; s.uniforms.dusk = dusk; s.fragmentShader = 'uniform vec3 skin3;\nuniform float dusk;\n' + s.fragmentShader.replace('if (crack > 0.)', `if (ki != 13 && ki != 14) { vec3 N3 = normalize(normal), E3 = normalize(vViewPosition), ray = reflect(-E3, N3); float e = pow(max(0., 1. - abs(dot(N3, E3))), 2.1), glim = smoothstep(.72, .76, ray.y) * (1. - smoothstep(.76, .87, ray.y)), facet = dot(ray, normalize(vec3(-.69, .75, .32))), bl = smoothstep(.03, .24, diffuseColor.b - diffuseColor.r), ice = smoothstep(.02, .16, diffuseColor.b); // Astra's own light for it
          gl_FragColor.rgb += ice * (vec3(.12, .93, 1.42) * e * (.38 + .41 * bl) + vec3(.18, .31, .54) * glim + vec3(.14, .41, .69) * bl * (smoothstep(.72, .93, facet) * .47 + smoothstep(.93, .99, facet))); gl_FragColor.rgb += vec3(.25, .55, .9) * pow(max(0., sin(vP.z * 1.7 + vP.y * 2.3 + uTime2 * 1.3)), 18.) * .22; }
          if (dusk > .001) { vec3 n4 = normalize(normal), e4 = normalize(vViewPosition); vec3 dark4 = gl_FragColor.rgb * .07 + vec3(.08, .192, .384) * pow(max(0., 1. - abs(dot(n4, e4))), 2.6); if (ki == 13 || ki == 14) dark4 = dark4 * 3.2 + vec3(.34, .17, .03); gl_FragColor.rgb = mix(gl_FragColor.rgb, dark4, dusk); }
          if (skin3.x + skin3.y + skin3.z > .001 && ki != 13 && ki != 14) { vec3 n3 = normalize(normal), e3 = normalize(vViewPosition); float g = dot(gl_FragColor.rgb, vec3(.3, .5, .2)), rim = pow(max(0., 1. - abs(dot(n3, e3))), 2.2), flow = .5 + .5 * sin(vP.z * 2.1 + vP.y * 3.7 - uTime2 * 3.); vec3 base = gl_FragColor.rgb;
            vec3 sun3 = mix(vec3(.26, .012, .0), vec3(1.5, .26, .015), smoothstep(.10, .85, g * .8 + .26 * flow)) + vec3(2.0, 1.05, .22) * rim * rim * 1.1, cold3 = vec3(g) * vec3(.34, .36, .46) + vec3(1.5, .35, .05) * pow(flow, 10.) * .5, black3 = base * vec3(.10, .07, .14) + vec3(2.1, .62, .30) * rim * rim * 1.3 + vec3(.55, .16, .75) * rim * .5;
            gl_FragColor.rgb = base * max(0., 1. - skin3.x - skin3.y - skin3.z) + sun3 * skin3.x + cold3 * skin3.y + black3 * skin3.z; }\n if (crack > 0.)`); }; m.customProgramCacheKey = () => 'dragon'; } f.look.U.uInk.value.set('#071038'); return f; };
export function dragon() {
  prepareBody(); const root = new T.Group(), part = n => { const f = glassy(flat(figure('dragon-' + n), M['dragon-' + n].solid)); root.add(f.root); return f; }, head = part('head'), body = part('body'), legs = M['dragon-legs'] ? part('legs') : null, tail = M['dragon-tail'] ? part('tail') : null, parts = [head, body, legs, tail].filter(Boolean);
  // legs: one figure whose four roots are moved each to its place on the body
  const D = {root, head, body, legs, tail, parts, J: head.J, z: -1.2, jaw: 0, lids: 0, hurt: {value: 0}, flash: {w: 0}, behind: {value: new T.Vector2(1, 0)}, time: 0, whisk: 0, fresh: true, prev: null, roll: 0};
  const at = ownLamp('#5fd0ff', 11); at.layers.enable(1); root.add(at); D.light = at;
  D.rests = legs ? legs.joints.filter(j => j.parent === 'base' || j.parent === null).filter(j => j.name !== 'base').map(j => ({name: j.name, at: [...j.world]})) : [];
  D.tells = createTells(); // TELLS
  D.spine = createSpine(T, N); D.wake = makeWake(D); /*TELLS*/
  D.lit = (camera, renderer, pos, now) => { for (const f of parts) { v3.setFromMatrixPosition(f === body ? body.J['b12'].matrixWorld : f === tail ? tail.root.matrixWorld : head.root.matrixWorld); f.lit(camera, renderer, v3, now, 7); } };
  return D;
}
const frameOf = (t, q, to) => { v0.crossVectors(q, t).normalize(); v1.crossVectors(t, v0); return m4.makeBasis(v0, v1, t).setPosition(to); };
// Every point of the track gets its depth and its own "up" once, when the head passes: so the body follows the head like a train, and rolls back upright softly after a loop.
function newPoints(D, b, dt) {
  const T0 = b.track; for (let i = T0.length - 1; i >= 0; i--) { const p = T0[i]; if (p.up) continue; const o = T0[i + 1], low = /low/i.test(b.mode), calm = b.mode === 'cross' || low || b.mode === 'come'; D.walk = (D.walk || 0) + (o ? Math.hypot(p.x - o.x, p.y - o.y) * S : 0.2);
    const want = calm ? 0 : -1.3 + 0.8 * sin(D.walk * 0.33); D.z += (want - D.z) * (1 - exp(-0.2 / (calm ? 1.4 : 3))); p.z = D.z; p.up = new T.Vector3(0, 1, 0); if (!o) continue;
    v0.set((p.x - o.x) * S, -(p.y - o.y) * S, p.z - o.z).normalize(); p.up.copy(o.up).addScaledVector(v0, -o.up.dot(v0)); if (p.up.lengthSq() < 1e-4) p.up.set(0, 0, 1); p.up.normalize(); v1.copy(UP).addScaledVector(v0, -v0.y); const flat2 = v1.length(); if (flat2 > 0.2) { v1.normalize(); const turn = Math.atan2(v2.crossVectors(p.up, v1).dot(v0), p.up.dot(v1)); p.up.applyAxisAngle(v0, turn * (1 - exp(-0.2 / 1.1)) * flat2); } }
}
const pts = Array.from({length: 140}, () => ({p: V(), up: V(), s: 0})), here = {p: V(), up: V(), t: V()};
function at(s, n) { let i = 1; while (i < n - 1 && pts[i].s < s) i++; const a = pts[i - 1], b = pts[i], k = (s - a.s) / max(1e-4, b.s - a.s); here.p.lerpVectors(a.p, b.p, k); here.up.lerpVectors(a.up, b.up, clamp(k)).normalize(); here.t.subVectors(a.p, b.p).normalize(); return here; }
const neutral = [0, 0, 0], noTells = {mode: 'idle'}, legPose = {reach: 0}; // TELLS
const EYE = FILES.eye ?? 1.75; // TELLS: legacy track sample, distinct from the eye pivot
export function poseDragon(D, b, now, dt, shake = 0) {
  dt = min(dt, 0.1); const sleeping = b.phase === 1 && (b.mode === 'roam' || b.mode === 'roar');
  if (sleeping) D.time = b.sweep; else D.time += dt;
  { const hot = b.phase === 2 && b.mode !== 'cold' && (b.mode !== 'change' || b.change > .45) || b.phase === 3 && b.mode === 'change' && !b.ate, cold = b.phase === 2 && b.mode === 'cold', black = b.phase === 3 && !hot, s = skin3.value, k = 1 - exp(-dt * 5); s.x += (hot - s.x) * k; s.y += (cold - s.y) * k; s.z += (black - s.z) * k; }
  if (sleeping) { skin3.value.setScalar(0); D.hurt.value = 0; }
  if (D.of !== b) { if (sleeping) { D.walk = 0; D.z = -1.2; } D.of = b; D.fresh = true; } newPoints(D, b, dt); const track = b.track;
  // the line of the body, in metres, from the head backwards
  const hz = track[0]?.z ?? D.z; let n = 0; const add = (x, y, z, up) => { const q = pts[n]; q.p.set(X(x), Y(y), z); q.up.copy(up); q.s = n ? pts[n - 1].s + q.p.distanceTo(pts[n - 1].p) : 0; if (n && q.s - pts[n - 1].s < 0.02) return; n++; };
  add(b.x + shake, b.y, hz, track[0]?.up || UP); for (const p of track) if (n < 139) add(p.x, p.y, p.z, p.up);
  const live = b.mode === 'fallen' ? clamp(b.crumble / b.fell) : 1, gap = LONG / (N - 1), swim = 0.10;
  // TELLS: sample one shared spine for skin, head, legs and fan.
  const tell = D.tells, line = D.spine.line;
  if (sleeping) tell.update(b, 0, b.face);
  else if (window.NOTELLS) tell.update(noTells, dt, b.face);
  else tell.update(b, dt, window.AIM?.(b) ?? b.face);
  for (let i = 0; i < N; i++) {
    const s = EYE + i * gap, path = at(s, n), q = line[i];
    q.path.copy(path.p).addScaledVector(path.up, sin(s * .9 - D.time * 3.2) * swim * clamp(s / 5));
    q.pathUp.copy(path.up);
  }
  const rot = D.spine.solve(tell, pts[0].p, D.head.J.eyeL.position.z, gap, dt, sleeping); // TELLS
  D.wake.spine(b, sleeping, gap);
  const on = s => {
    const x = clamp(s / gap, 0, N - 1.001), i = Math.floor(x), k = x - i, o = line[i], e = line[i + 1];
    here.p.lerpVectors(o.p, e.p, k); here.up.lerpVectors(o.up, e.up, k).normalize(); here.t.lerpVectors(o.t, e.t, k).normalize();
    return here;
  };
  const put = (bone, s, size, wide = 1) => { const q = on(s); bone.position.copy(q.p); frameOf(q.t, q.up, bone.position); bone.quaternion.setFromRotationMatrix(m4); bone.scale.set(max(0.0001, size * wide), max(0.0001, size * wide), max(0.0001, size)); };
  for (let i = 0; i < N; i++) { const k = clamp((live * (LONG + 3) - i * gap) / 2.2); put(D.body.J['b' + i], i * gap, k, line[i].size); }
  // the head: looks along its line, and towards what it aims at
  put(D.head.root, 0, clamp(live * 9)); { const h = tell.head, q = on(0); D.head.root.position.addScaledVector(q.up, h.up).addScaledVector(q.t, -h.back); D.head.root.quaternion.multiply(rot); } /*TELLS*/ const J = D.head.J, set = (name, x, y, z) => { const j = J[name]; if (j) j.rotation.set(x, y, z); };
  const open = b.jaw > 0 ? 0.55 : b.flash > 0 ? 0.6 : b.mode === 'low' || b.mode === 'lowWarn' ? 0.4 : 0.08 + 0.05 * sin(D.time * 1.7); if (sleeping) D.jaw = open; else D.jaw += (open - D.jaw) * (1 - exp(-dt * 11)); set('jaw', D.jaw * (1 - tell.weight) + tell.jaw * .6, 0, 0); /*TELLS*/
  const closed = b.shut > 0 && b.mode !== 'fallen' || b.flash > 0.2 ? 1 : (D.time * 0.31) % 1 > 0.975 ? 1 : 0; const wide = b.mode === 'come' && b.shut <= 0; D.lids += ((wide ? 0 : closed) - D.lids) * (1 - exp(-dt * 16)); FILES.lids?.(J, D.lids); // TELLS
  // TELLS: keep a little wind in posed joints. Eye sockets have no swim.
  const wind = 1 - .85 * tell.weight;
  for (const k in J) {
    const o = J[k].rotation, t = tell.turns[k];
    if (k.startsWith('whisker')) {
      const w = D.time * 3.4 - Number(k[8]) * .9;
      const flutter = t ? 1 : wind;
      o.set(flutter * (.10 * sin(w) + clamp(b.v / 900) * .1), flutter * .16 * sin(w * .8 + (k[7] === 'R' ? 1 : 0)), 0);
    }
    if (k.startsWith('horn')) J[k].scale.setScalar(b.arm ? 1 : .0001);
    if (k.startsWith('crest')) o.x = .05 * sin(D.time * 4);
    if (t) {
      const gain = k.startsWith('eye') ? 0 : wind;
      o.set(o.x * gain + t[0], o.y * gain + t[1], o.z * gain + t[2]);
    }
  }
  // legs swim: folded back when it is fast, reaching forward before a low pass
  if (D.legs) for (const r of D.rests) { const s = -r.at[2], q = on(s), k = clamp((live * (LONG + 3) + r.at[2]) / 1.5), J2 = D.legs.J, bone = J2[r.name], front = r.name[3] === 'F', right = r.name[4] === 'R', ph = D.time * 2.6 + (front ? 0 : PI) + (right ? 1.2 : 0); // TELLS
    frameOf(q.t, q.up, q.p); bone.position.set(r.at[0], r.at[1], 0).applyMatrix4(m4); bone.quaternion.setFromRotationMatrix(m4); bone.scale.setScalar(max(0.0001, k));
    legPose.ph = ph; legPose.front = front; legPose.right = right; legPose.bone = bone;
    if (sleeping) D.wake.fold(bone);
    FILES.leg?.(J2, r.name, legPose); tell.leg(J2, r.name, legPose);
    if (sleeping) D.wake.leg(J2, r.name, front);
  }
  if (D.tail) { // TELLS
    put(D.tail.root, LONG - .05, clamp((live * (LONG + 3) - LONG) / 1.5));
    for (let i = 1; i < D.tail.joints.length; i++) {
      const name = D.tail.joints[i].name, t = tell.turns[name] || neutral, amp = (i === 1 ? .2 : .1) * wind;
      D.tail.J[name].rotation.set(amp * sin(D.time * 3.1 - i * .7) + t[0], amp * sin(D.time * 2.3 - i * .8) + t[1], t[2]);
    }
  }
  for (const f of D.parts) { f.flash.w = D.flash.w; f.hurt.value = D.hurt.value; f.behind.value.copy(D.behind.value); }
  D.light.position.set(X(b.x), Y(b.y), hz + 1.4); D.light.intensity = b.mode === 'fallen' ? 14 * live : 7; D.at = pts[0].p; D.fresh = false;
  if (sleeping) D.wake.details();
}
