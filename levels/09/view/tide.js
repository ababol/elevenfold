// What the second and third part of the fight look like: the coat of living iron, spikes and crest, the dry canal, the iron flower and what it does. The rules are in rules/tide.js, the models are Astra's (aurora/tide-coat, tide-spikes, canal-bed, iron-bloom).
import * as T from 'three';
import {figure, still, M} from './models.js';
import {flat} from './flat.js';
import {split} from './parts.js';
import {X, S, clamp01, lerp, smooth, rnd} from './kit.js';
import {shared} from './mat.js';
import {halo} from './magnets.js';
import {storm, WORKS} from './areas.js';
import {rig, sample, blend, rest} from './bloom-rig.js';
let CLIPS = null; fetch('moves/bloom-moves.json').then(r => r.json()).then(c => { CLIPS = c; }); // the moves of the flower, animated by Astra
const {sin, cos, PI, min, max, exp, abs} = Math, D = PI / 180;
export const wildReady = () => ['tide-coat', 'tide-spikes', 'canal-bed', 'iron-bloom'].every(n => M[n]);
// Shiny black iron that flows: it mirrors the green curtain, the tall windows and a violet sky, and the picture in it creeps.
const inkMat = () => { const m = new T.MeshStandardMaterial({color: '#0b0c14', roughness: 0.2, metalness: 0.2, envMapIntensity: 0.6, side: T.DoubleSide}); m.name = 'ink';
  m.onBeforeCompile = s => { s.uniforms.uTime = shared.uTime; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP,vC;attribute vec3 color;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=(modelMatrix*vec4(position,1.)).xyz;vC=color;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vP,vC;uniform float uTime;${WORKS}`).replace('#include <opaque_fragment>', `vec3 ii=normalize(normal+.10*sin(vP.yzx*5.+uTime*vec3(1.7,2.3,1.9)));vec3 rw=(vec4(reflect(-normalize(vViewPosition),ii),0.)*viewMatrix).xyz;float fr=pow(1.-clamp(dot(normalize(vViewPosition),ii),0.,1.),2.6);outgoingLight=outgoingLight*.35+works(rw)*.12+vec3(.34,.26,.95)*fr*.5;outgoingLight+=vec3(1.3,.05,.09)*smoothstep(.16,.5,vC.r);\n#include <opaque_fragment>`); }; return m; };
let INK = null; const ink = () => INK ||= inkMat();
const AXES = [[0.43837, -0.89879], [0.99027, 0.13917], [0.17365, 0.98481], [-0.88295, 0.46947], [-0.71934, -0.69466]].map(v => new T.Vector3(v[0], v[1], 0)), RIBS = [[0.70711, -0.70711], [0.70711, 0.70711], [-0.70711, 0.70711], [-0.70711, -0.70711]].map(v => new T.Vector3(v[0], v[1], 0));

/* ---------- the coat ---------- */
// It is worn: every part follows the joint of the hand with the same name and grows out of it.
export function makeCoat(D3) { // D3: what hand() gives
  const f = flat(figure('tide-coat'), M['tide-coat'].solid), J = f.J, rest = Object.fromEntries(Object.entries(J).map(([n, b]) => [n, b.position.clone()])), parts = Object.keys(J).filter(n => /^coat-(?!.*-mesh)/.test(n)), order = ['coat-wrist', 'coat-palm', 'a', 'b', 'c', 'd'], fromArm = new T.Matrix4(); D3.side.add(f.root); f.root.visible = false;
  f.pose = b => {
    f.root.visible = b.coat > 0.01 && D3.root.visible; if (!f.root.visible) return; const H = D3.H, A = D3.A; f.root.position.copy(H.root.position); f.root.quaternion.copy(H.root.quaternion); f.root.scale.copy(H.root.scale);
    for (let i = 0; i < 5; i++) for (const k of 'abcd') { const q = J[`f${i}${k}`], h = H.J[`f${i}${k}`]; if (q && h) { q.position.copy(h.position); q.quaternion.copy(h.quaternion); q.scale.copy(h.scale); } }
    f.root.updateMatrix(); A.root.updateMatrix(); fromArm.copy(f.root.matrix).invert().multiply(A.root.matrix).decompose(J.arm.position, J.arm.quaternion, J.arm.scale);
    for (const n of parts) { const late = order.findIndex(o => n === o || o.length === 1 && n.endsWith(o)); J[n].scale.setScalar(max(0.001, smooth(late * 0.09, late * 0.09 + 0.45, b.coat))); }
    for (const [n, side, open, up] of [['shell-gearL', -1, b.lids, -0.22], ['shell-gearR', 1, b.lids, -0.22], ['shell-seedL', -1, b.eyes, 0.64], ['shell-seedR', 1, b.eyes, 0.64]]) { const seed = n.includes('seed'), t = open, g = max(0.001, smooth(0.3, 0.85, b.coat)), r = rest[n], w = seed ? 1.47 : 1.76; J[n].position.set(r.x + side * w * t, r.y + up * t, r.z - (seed ? 0 : 0.26 * t)); J[n].rotation.y = -side * 0.16 * t; J[n].scale.set(g * (1 - 0.58 * t), g * (1 - (seed ? 0.21 : 0.22) * t), g * (1 - 0.24 * t)); }
  }; return f;
}

/* ---------- the iron flower ---------- */
// Which move, which part of it and how far (0..1), from the state of the fight; a wind-up lasts as long as the warning in the rules.
const AFTER = {budLow: ['bud', 'back'], tear: ['tear', 'back'], saws: ['saws', 'back']};
function bloomMove(f, b) {
  const W = TIDE, part = (clip, phase, t) => ({clip, n: max(0, CLIPS[clip].findIndex(c => c.phase === phase)), t: clamp01(t)}), len = (clip, phase) => CLIPS[clip].find(c => c.phase === phase).len, since = (clip, phase) => part(clip, phase, f.age / len(clip, phase));
  switch (b.mode) {
    case 'rise': return part('birth', 'birth', 1 - (b.t - 0.1) / 1.4);
    case 'aim': return part('needle', 'wind', 1 - b.t / max(0.1, b.all)); case 'stab': return part('needle', 'stab', 1 - b.t / W.stab); case 'stuck': return part('needle', 'stuck', 1 - b.t / W.stuck);
    case 'bud': return part('bud', 'fold', 1 - b.t / W.budWind); case 'budUp': return part('bud', 'rise', 1 - b.t / W.budUp); case 'budFall': return since('bud', 'drop'); case 'budLow': return part('bud', 'low', 1 - b.t / W.budLow);
    case 'tear': return b.thrown ? since('tear', 'cut') : part('tear', 'wind', 1 - b.t / W.tearWind);
    case 'saws': return b.thrown ? part('saws', 'throw', 1 - b.t / W.sawEvery) : part('saws', 'wind', 1 - b.t / W.sawsWind);
    case 'open': return since('open', 'settle'); case 'jam': return {...since('strain', 'strain'), t: f.age / len('strain', 'strain') % 1};
    case 'idle': { const a = AFTER[f.was]; return a && f.age < len(...a) ? since(...a) : null; }
  } return null;
}
function makeBloom(scene) {
  const f = flat(figure('iron-bloom'), M['iron-bloom'].solid), J = f.J, seed = halo('#ffb12f', 5), heart = halo('#38e6b0', 8), at = {x: J.needle.position.x, y: J.needle.position.y}, rib = [1, 2, 3, 4].map(i => J['cage' + i]); f.spin = 0; f.seed = seed; f.pose3 = rig(T, f.root, J); f.C = f.from = rest(); f.mix = 1; f.age = 0; f.side = 1; f.turned = 0; f.t = 0; f.tip = new T.Vector3();
  seed.position.set(0, 0, 1.6); heart.position.set(0, 0, -1.2); f.root.add(seed, heart); scene.add(f.root);
  f.pose = (b, now, dt) => {
    f.root.visible = b.flower > 0.02; if (!f.root.visible) return; const fell = b.mode === 'fallen' ? smooth(b.fell, b.fell * 0.35, b.crumble) : 0, k = smooth(0, 0.85, b.flower), low = ['aim', 'stab', 'stuck'].includes(b.mode);
    if (b.mode !== f.mode) { f.was = f.mode; f.mode = b.mode; f.age = 0; } let m = CLIPS && bloomMove(f, b); const key = m ? m.clip + m.n : 'rest'; const fresh = key !== f.key; if (fresh) { f.key = key; f.from = f.C; f.mix = 0; f.age = 0; m = CLIPS && bloomMove(f, b); } else f.age += dt; f.mix = min(1, f.mix + dt / (m ? 0.08 : 0.35));
    const C = m ? sample(CLIPS[m.clip], m.n, m.t, m.clip === 'strain' ? sample(CLIPS.open, 0, 1) : undefined) : rest(); 
    if (fresh) f.turned = Math.round((f.from.ring - C.ring) / 360) * 360; else if (m?.clip === 'saws' && m.t < f.t) f.turned += 360; f.t = m ? m.t : 0; C.ring += f.turned; // the rings go on from where they are and never wind back
    if (m && (m.clip === 'open' || m.clip === 'strain')) C.y = C.y * (TIDE.hover - TIDE.low) * S / 2.21 + (TIDE.hover - b.hover) * S; // the magnet drags it down as far as the rules say, so the amber heart is where an arrow hits it
    if (!m) { C.tilt = 3 * sin(now * 0.8); C.p.forEach((q, i) => { const s = sin(now * 1.5 - i * 1.25); q.a = 4 * s; q.b = 2.4 * s; }); } // between its blows it breathes
    const P = f.C = blend(f.from, C, f.mix * f.mix * (3 - 2 * f.mix)); const side = p.x > b.x ? -1 : 1; f.side += (side - f.side) * (1 - exp(-dt * 9)); f.spin += dt * (fell || b.mode === 'saws' ? 0 : b.jam ? 0.1 : 0.55) / D;
    f.pose3({...P, x: X(b.x) + P.x * f.side + (b.flash > 0.2 ? sin(now * 60) * 0.1 : 0), tilt: P.tilt * f.side, ring: P.ring + f.spin, p: fell ? P.p.map(q => ({a: lerp(q.a, -12, fell), b: q.b * (1 - fell)})) : P.p}, (b.hover + b.lift) * S + (low || /^bud/.test(b.mode) ? 0 : sin(now * 1.3) * 0.12));
    const R = f.root; R.scale.multiplyScalar(0.12 + 0.88 * k); R.rotation.z += (1 - k) * 2.4 * (1 - fell); if (fell) { R.position.y = lerp(R.position.y, 0.35, fell); R.position.z = lerp(R.position.z, 0.2, fell); R.rotation.set(lerp(R.rotation.x, -1.45, fell), 0, R.rotation.z * (1 - fell)); }
    rib.forEach((r, i) => r.quaternion.setFromAxisAngle(RIBS[i], -83 * D * max(b.eyes, fell))); J['cage-gear'].rotation.z = 19.77 * D * b.eyes;
    J.drift3.rotation.z = now * 0.4; for (const [i, n] of [1, 2, 4].entries()) J['drift' + n].rotation.z = 0.1 * sin(now * 0.7 + i * 2);
    for (const n of ['ring-gears', 'ring-blades', 'drift1', 'drift2', 'drift3', 'drift4']) J[n].scale.setScalar(max(0.001, 1 - fell));
    // the needle: idle it swings slowly like a compass (rules/tide.js); it takes aim, draws back, and shoots out
    // while it aims and strikes, the needle points from wherever the flower has flown to the place on the road that the rules hit
    let aim = -b.needle, far = 0; if (low) { const down = sin(b.needle), len = b.locked ? b.far : down > 0.12 ? min(400, (b.hover + b.lift) / down) : 400; f.tip.set(X(b.x + cos(b.needle) * len), (b.hover + b.lift - down * len) * S, R.position.z); R.updateMatrixWorld(); J.needle.parent.worldToLocal(f.tip); aim = Math.atan2(f.tip.y - at.y, f.tip.x - at.x); far = Math.hypot(f.tip.x - at.x, f.tip.y - at.y); }
    const shake = b.mode === 'aim' && !b.locked ? sin(now * 34) * 0.035 : 0, back = -P.back, fold = max(0, min(1, P.p[0].a / 50)) * (low ? 0 : 1), out = low ? lerp(back, max(0, far - 5.9), b.reach) : 0, c = cos(aim), s = sin(aim); J.needle.rotation.z = aim + shake - 206 * D; J.needle.position.set(at.x + c * out, at.y + s * out, 0); storm.from = low ? J.needle.getWorldPosition(f.from3 ||= new T.Vector3()) : null; J.needle.scale.setScalar(max(0.001, (1 - fold) * (1 - fell) * (low ? 0.92 : 0.8)));
    const glow = max(b.eyes, 0) * (1 - fell * 0.6); seed.material.opacity = 0.08 + 0.85 * glow; seed.scale.setScalar(2.4 + 3.4 * glow); heart.material.opacity = 0.22 * k * (1 - fell);
    f.hot.value = ['bud', 'budUp', 'budFall', 'aim', 'tear'].includes(b.mode) ? 1 : 0; f.hurt.value = bossHurt() * 0.8; f.flash.w = b.flash > 0 ? 0.5 : 0;
  }; return f;
}

/* ---------- the rest ---------- */
const sheetMat = () => new T.ShaderMaterial({transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: {uTime: shared.uTime, k: {value: 0}, on: {value: 0}, n: {value: 0}}, vertexShader: 'varying vec2 u;uniform float uTime,n;void main(){u=uv;vec3 p=position;p.x+=sin(uv.y*7.+uTime*2.+n)*.22*uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
  fragmentShader: 'varying vec2 u;uniform float uTime,k,on,n;void main(){float x=abs(u.x-.5)*2.,e=1.-x*x,fold=.6+.4*sin(u.x*26.+sin(u.y*5.+uTime*2.)*2.+n);float thin=(1.-smoothstep(.0,.16,x))*.45*k*(1.-on)*smoothstep(1.,.2,u.y);vec3 c=mix(vec3(.10,1.,.5),vec3(.45,.35,1.4),u.y);gl_FragColor=vec4(c*(thin+on*(e*fold*1.5+pow(e,6.)*1.8)*(1.-smoothstep(.55,1.,u.y))),1.);}'});
const heartY3 = b => (b.hover + b.lift) * S;
export function makeWild(scene, crowd, storm3, marks) {
  const wheels = marks.filter(m => m.near && m.x > 236).map(m => ({g: m.g, y: m.g.position.y})); // the near wheels of its land sink out of sight for the flower, or it could not be read in front of them
  let bloom = null, coat = null, beds = null, streams = null, decks = null; const flashes = [], struck = new WeakSet(); // struck: strips of light that have come down
  const spikes3 = crowd(() => { const g = new T.Group(), put = {}; for (const k of ['low', 'mid', 'tall']) { const n = 'spikes-' + k; split('tide-spikes', n, n); const m = still(n, 0, {solid: ink()}); g.add(m); put[k] = m; } const pool = new T.Mesh(new T.SphereGeometry(1, 20, 10), ink()); pool.geometry.setAttribute('color', new T.BufferAttribute(new Float32Array(pool.geometry.attributes.position.count * 3), 3)); g.add(pool); g.userData = {put, pool}; return g; }, 18);
  const crest3 = crowd(() => { split('tide-spikes', 'crest', 'tide-crest'); const g = new T.Group(); g.add(still('tide-crest', 0, {solid: ink()})); return g; }, 3);
  const sheets = crowd(() => { const m = new T.Mesh(new T.PlaneGeometry(1.9, 13, 1, 20), sheetMat()); m.position.y = 6.5; m.renderOrder = 13; const g = new T.Group(); g.add(m); g.userData.u = m.material.uniforms; return g; }, 9);
  function place() { // the bed of the canal: three bays that follow the camera
    const G = new T.Group(); beds = [0, 1, 2].map(() => { const f = figure('canal-bed'); G.add(f.root); return f; }); G.userData.turn = now => { const mid = Math.round(storm.eye / 24); beds.forEach((f, i) => { f.root.position.x = (mid + i - 1) * 24; for (let n = 1; n < 7; n++) f.J['wheel' + n].rotation.z = now * 0.5 * (n % 2 ? 1 : -1.5); }); }; storm3.bed(G);
    streams = new T.Group(); scene.add(streams); for (let i = 0; i < 5; i++) { const x = (i - 2) * 1.7, path = new T.CatmullRomCurve3([new T.Vector3(x * 1.8, -1.6, 5.2), new T.Vector3(x * 1.5, 1.2 + rnd(i, 71), 4.4), new T.Vector3(x * 0.7, 3.4 + rnd(i, 72) * 2, 2.6), new T.Vector3(x * 0.2, 2.2 + rnd(i, 73) * 2.6, 0)]), g = new T.TubeGeometry(path, 30, 0.2, 8), P = g.attributes.position, q = new T.Vector3(); for (let n = 0; n < P.count; n++) { const u = Math.floor(n / 9) / 30, c = path.getPointAt(u); q.fromBufferAttribute(P, n).sub(c).multiplyScalar(0.55 + 1.5 * (1 - u) ** 3 + 0.35 * sin(u * 23 + i)); P.setXYZ(n, c.x + q.x, c.y + q.y, c.z + q.z); } g.setAttribute('color', new T.BufferAttribute(new Float32Array(P.count * 3), 3)); g.computeVertexNormals(); streams.add(new T.Mesh(g, ink())); }
    decks = DECKS.map((d, i) => { const g = still(['ledge-b', 'ledge-a'][i % 2]); g.visible = false; scene.add(g); const box = new T.Box3().setFromObject(g); g.userData.k = d.w * S / (box.max.x - box.min.x); g.userData.mid = (box.min.x + box.max.x) / 2; g.userData.top = box.max.y; g.scale.setScalar(g.userData.k); return g; });
  }
  return {get bloom() { return bloom; }, get coat() { return coat; }, update(dt, now, golem, hide) { const b = boss; storm.tide = smooth(0, 1, b.tide); storm.bloom = smooth(0, 1, b.storm);
    for (const w of wheels) w.g.position.y = w.y - 34 * smooth(0, 1, b.storm);
    if (!wildReady()) return; if (!beds) place(); bloom ||= makeBloom(scene); if (golem) coat ||= makeCoat(golem);
    bloom.pose(b, now, dt); if (coat) { coat.pose(b); coat.behind.value.copy(golem.behind.value); coat.hurt.value = 0; coat.flash.w = golem.flash.w; } bloom.behind.value.copy(hide);
    const gone = smooth(0.1, 0.55, b.flower); if (golem) { golem.root.scale.setScalar(max(0.01, 1 - gone)); golem.H.rig.visible = gone < 0.99; if (gone >= 0.99) golem.A.root.visible = golem.seed.visible = golem.shutter.visible = golem.spark.visible = false; else golem.seed.visible = true; if (gone) golem.root.position.set(lerp(golem.root.position.x, X(b.x), gone), lerp(golem.root.position.y, heartY3(b), gone), gone * 3); } // the hand shrinks into the flower's heart; its lamp stays and lights the flower
    const pull = b.mode === 'drink' ? smooth(0, 0.35, 1 - b.t / TIDE.drink) * (1 - smooth(0.7, 1, 1 - b.t / TIDE.drink)) : 0; streams.visible = pull > 0.01; streams.position.set(X(b.x), 0, 0); streams.children.forEach((m, i) => { m.scale.set(1, pull, 1); m.rotation.y = 0.12 * sin(now * 2 + i); });
    decks.forEach((g, i) => { const d = DECKS[i], k = smooth(0, 1, b.decks), u = g.userData; g.visible = k > 0.01; g.position.set(X(d.x + d.w / 2) - u.mid * u.k, lerp(-3, (GROUND_Y - d.y) * S - u.top * u.k, k) + (1 - k) * sin(now * 9) * 0.05, 0); g.rotation.z = (1 - k) * 0.5; });
    spikes3(spikes, (g, s) => { const {put, pool} = g.userData, up = s.t < 0 ? 0 : s.h, swell = s.t < 0 ? clamp01(1 + s.t / 0.5) : up; g.position.set(X(s.x), 0.02, 0.15); for (const k in put) { put[k].visible = k === s.kind && (up > 0 || swell > 0.3); put[k].scale.set(0.8 + 0.2 * up, max(0.02, up || 0.16 * swell * (1 + 0.3 * sin(now * 30))), 0.8 + 0.2 * up); } pool.scale.set(0.9 * swell + 0.01, 0.12 * swell + 0.005, 0.75 * swell + 0.01); });
    crest3(waves.filter(w => w.crest), (g, w) => { g.position.set(X(w.x), -0.05, 0); g.scale.set(-w.d, max(0.02, w.h), 1); });
    for (const s of snips) if (s.light) { if (s.t < 0.06 && !struck.has(s)) { struck.add(s); flashes.push({x: s.x, t: 0.42}); } } for (const f of flashes) f.t -= dt; while (flashes.length && flashes[0].t <= 0) flashes.shift();
    sheets([...snips.filter(s => s.light && !struck.has(s)).map(s => ({x: s.x, k: 1 - s.t / s.all, on: 0})), ...flashes.map(f => ({x: f.x, k: 1, on: min(1, f.t / 0.3)}))], (g, s) => { g.position.set(X(s.x), 0, 0.2); g.userData.u.k.value = s.k; g.userData.u.on.value = s.on; g.userData.u.n.value = s.x; });
  }};
}
