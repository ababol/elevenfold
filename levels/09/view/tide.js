// What the second and third part of the fight look like: the coat of living iron, spikes and crest, the dry canal, the iron flower and what it does. The rules are in rules/tide.js, the models are Astra's (aurora/tide-coat, tide-spikes, canal-bed, iron-bloom).
import * as T from 'three';
import {figure, still, M} from './models.js';
import {flat} from './flat.js';
import {split} from './parts.js';
import {X, S, clamp01, lerp, smooth, rnd} from './kit.js';
import {shared} from './mat.js';
import {halo} from './magnets.js';
import {storm, WORKS} from './areas.js';
import {FAN} from './hand-rig.js';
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
  const f = flat(figure('tide-coat'), M['tide-coat'].solid), J = f.J, fromArm = new T.Matrix4();
  D3.side.add(f.root); f.root.visible = false;
  const fingers = [], shells = [];
  for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) {
    const n = 'f' + i + 'abcd'[j];
    fingers.push({joint: J[n], bone: D3.H.J[n], skin: J['coat-' + n], i, j});
  }
  for (const n of ['shell-gearL','shell-gearR','shell-seedL','shell-seedR'])
    shells.push({joint: J[n], base: J[n].position.clone(), seed: n.includes('seed'), side: n.endsWith('L') ? -1 : 1});
  f.pose = b => {
    const drink = b.mode === 'drink', rise = b.mode === 'rise', t = drink || rise ? TIDE[b.mode] - b.t : 0;
    f.root.visible = D3.root.visible && (drink ? t > .68 : rise ? t < 2.04 : b.coat > .01);
    if (!f.root.visible) return;
    const H = D3.H, A = D3.A;
    f.root.position.copy(H.root.position); f.root.quaternion.copy(H.root.quaternion); f.root.scale.copy(H.root.scale);
    f.root.updateMatrix(); A.root.updateMatrix();
    fromArm.copy(f.root.matrix).invert().multiply(A.root.matrix).decompose(J.arm.position, J.arm.quaternion, J.arm.scale);
    const wrist = drink ? smooth(.68, 1.53, t) : rise ? 1 - smooth(1.21, 2.04, t) : smooth(0, .45, b.coat);
    const palm = drink ? smooth(1.18, 2.23, t) : rise ? 1 - smooth(.85, 1.87, t) : smooth(.09, .54, b.coat);
    J['coat-wrist'].scale.setScalar(max(.001, wrist));
    J['coat-palm'].scale.setScalar(max(.001, palm));
    J['coat-palm'].position.set(-.46 - 1.4 * (1 - palm), 3.87 - 2.74 * (1 - palm), 2.09 - (1 - palm));
    for (const {joint, bone, skin, i, j} of fingers) {
      joint.position.copy(bone.position); joint.quaternion.copy(bone.quaternion); joint.scale.copy(bone.scale);
      // The first fork pulls out past its steel blade before its twin.
      const at = 1.46 + .30 * i + .30 * j;
      const back = .24 + .19 * (4 - i) + .17 * (3 - j);
      const k = drink ? smooth(at, at + .72, t) : rise ? 1 - smooth(back, back + .64, t) : smooth(.18 + .09*j, .63 + .09*j, b.coat);
      skin.scale.setScalar(max(.001, k + (drink && j > 1 ? .12 * sin(PI * k) : 0)));
    }
    for (const {joint, base, seed, side} of shells) {
      const open = rise ? (seed ? b.iris : b.gear) * (1 - smooth(.55, 1.55, t)) : seed ? b.eyes : b.lids;
      const at = (seed ? 1.59 : .86) + side * .11;
      const g = max(.001, drink ? smooth(at, at + .88, t) : rise ? seed ? 1 - smooth(.47, 1.34, t) : wrist : smooth(.3, .85, b.coat));
      joint.position.set(base.x + side * (seed ? 1.47 : 1.76) * open, base.y + (seed ? .64 : -.22) * open, base.z - (seed ? 0 : .26 * open));
      joint.rotation.y = -side * .16 * open;
      joint.scale.set(g * (1 - .58 * open), g * (1 - (seed ? .21 : .22) * open), g * (1 - .24 * open));
    }
  };
  return f;
}

/* ---------- the iron flower ---------- */
// Which move, which part of it and how far (0..1), from the state of the fight; a wind-up lasts as long as the warning in the rules.
const AFTER = {budLow: ['bud', 'back'], tear: ['tear', 'back'], saws: ['saws', 'back']};
function bloomMove(f, b) {
  const W = TIDE, part = (clip, phase, t) => ({clip, n: max(0, CLIPS[clip].findIndex(c => c.phase === phase)), t: clamp01(t)}), len = (clip, phase) => CLIPS[clip].find(c => c.phase === phase).len, since = (clip, phase) => part(clip, phase, f.age / len(clip, phase));
  switch (b.mode) {
    case 'aim': return part('needle', 'wind', 1 - b.t / max(0.1, b.all)); case 'stab': return part('needle', 'stab', 1 - b.t / W.stab); case 'stuck': return part('needle', 'stuck', 1 - b.t / W.stuck);
    case 'bud': return part('bud', 'fold', 1 - b.t / W.budWind); case 'budUp': return part('bud', 'rise', 1 - b.t / W.budUp); case 'budFall': return since('bud', 'drop'); case 'budLow': return part('bud', 'low', 1 - b.t / W.budLow);
    case 'tear': return b.thrown ? since('tear', 'cut') : part('tear', 'wind', 1 - b.t / W.tearWind);
    case 'saws': return b.thrown ? part('saws', 'throw', 1 - b.t / W.sawEvery) : part('saws', 'wind', 1 - b.t / W.sawsWind);
    case 'open': return since('open', 'settle'); case 'jam': return {...since('strain', 'strain'), t: f.age / len('strain', 'strain') % 1};
    case 'idle': { const a = AFTER[f.was]; return a && f.age < len(...a) ? since(...a) : null; }
  } return null;
}
function makeBloom(scene) {
  const f = flat(figure('iron-bloom'), M['iron-bloom'].solid), J = f.J, seed = halo('#ffb12f', 5), heart = halo('#38e6b0', 8), at = {x: J.needle.position.x, y: J.needle.position.y}, rib = [1, 2, 3, 4].map(i => J['cage' + i]); f.spin = 0; f.seed = seed; f.halo = heart; f.pose3 = rig(T, f.root, J); f.C = f.from = rest(); f.mix = 1; f.age = 0; f.side = 1; f.turned = 0; f.t = 0; f.tip = new T.Vector3();
  seed.position.set(0, 0, 1.6); heart.position.set(0, 0, -1.2); f.root.add(seed, heart); scene.add(f.root);
  f.pose = (b, now, dt) => {
    if (f.owner !== b || f.mode === 'rise') {
      f.key = 'rest'; f.mode = f.was = null; f.spin = f.turned = 0; f.side = p.x > b.x ? -1 : 1;
      f.mix = 1; f.owner = b;
      f.C = f.from = rest();
    }
    f.root.visible = b.flower > 0.02; if (!f.root.visible) return; const fell = b.mode === 'fallen' ? smooth(b.fell, b.fell * 0.35, b.crumble) : 0, k = smooth(0, 0.85, b.flower), low = ['aim', 'stab', 'stuck'].includes(b.mode);
    if (b.mode !== f.mode) { f.was = f.mode; f.mode = b.mode; f.age = 0; } let m = CLIPS && bloomMove(f, b); const key = m ? m.clip + m.n : 'rest'; const fresh = key !== f.key; if (fresh) { f.key = key; f.from = f.C; f.mix = 0; f.age = 0; m = CLIPS && bloomMove(f, b); } else f.age += dt; f.mix = min(1, f.mix + dt / (m ? 0.08 : 0.35));
    const C = m ? sample(CLIPS[m.clip], m.n, m.t, m.clip === 'strain' ? sample(CLIPS.open, 0, 1) : undefined) : rest(); 
    if (fresh) f.turned = Math.round((f.from.ring - C.ring) / 360) * 360; else if (m?.clip === 'saws' && m.t < f.t) f.turned += 360; f.t = m ? m.t : 0; C.ring += f.turned; // the rings go on from where they are and never wind back
    if (m && (m.clip === 'open' || m.clip === 'strain')) C.y = C.y * (TIDE.hover - TIDE.low) * S / 2.21 + (TIDE.hover - b.hover) * S; // the magnet drags it down as far as the rules say, so the amber heart is where an arrow hits it
    if (!m) { C.tilt = 3 * sin(now * 0.8); C.p.forEach((q, i) => { const s = sin(now * 1.5 - i * 1.25); q.a = 4 * s; q.b = 2.4 * s; }); } // between its blows it breathes
    const P = f.C = blend(f.from, C, f.mix * f.mix * (3 - 2 * f.mix)); const side = p.x > b.x ? -1 : 1; f.side += (side - f.side) * (1 - exp(-dt * 9)); f.spin += dt * (fell || b.mode === 'saws' ? 0 : b.jam ? 0.1 : 0.55) / D;
    f.pose3({...P, x: X(b.x) + P.x * f.side + (b.flash > 0.2 ? sin(now * 60) * 0.1 : 0), tilt: P.tilt * f.side, ring: P.ring + f.spin, p: fell ? P.p.map(q => ({a: lerp(q.a, -12, fell), b: q.b * (1 - fell)})) : P.p}, (b.hover + b.lift) * S + (low || /^bud/.test(b.mode) ? 0 : sin(now * 1.3) * 0.12));
    const R = f.root; if (fell) { R.position.y = lerp(R.position.y, 0.35, fell); R.position.z = lerp(R.position.z, 0.2, fell); R.rotation.set(lerp(R.rotation.x, -1.45, fell), 0, R.rotation.z * (1 - fell)); }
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

export function makeWild(scene, crowd, storm3, marks) {
  const wheels = marks.filter(m => m.near && m.x > 236).map(m => ({g: m.g, y: m.g.position.y})); // the near wheels of its land sink out of sight for the flower, or it could not be read in front of them
  let change = null, bloom = null, coat = null, beds = null, streams = null, decks = null; const flashes = [], struck = new WeakSet(); // struck: strips of light that have come down
  const spikes3 = crowd(() => { const g = new T.Group(), put = {}; for (const k of ['low', 'mid', 'tall']) { const n = 'spikes-' + k; split('tide-spikes', n, n); const m = still(n, 0, {solid: ink()}); g.add(m); put[k] = m; } const pool = new T.Mesh(new T.SphereGeometry(1, 20, 10), ink()); pool.geometry.setAttribute('color', new T.BufferAttribute(new Float32Array(pool.geometry.attributes.position.count * 3), 3)); g.add(pool); g.userData = {put, pool}; return g; }, 18);
  const crest3 = crowd(() => { split('tide-spikes', 'crest', 'tide-crest'); const g = new T.Group(); g.add(still('tide-crest', 0, {solid: ink()})); return g; }, 3);
  const sheets = crowd(() => { const m = new T.Mesh(new T.PlaneGeometry(1.9, 13, 1, 20), sheetMat()); m.position.y = 6.5; m.renderOrder = 13; const g = new T.Group(); g.add(m); g.userData.u = m.material.uniforms; return g; }, 9);
  function place() { // the bed of the canal: three bays that follow the camera
    const G = new T.Group(); beds = [0, 1, 2].map(() => { const f = figure('canal-bed'); G.add(f.root); return f; }); G.userData.turn = now => { const mid = Math.round(storm.eye / 24); beds.forEach((f, i) => { f.root.position.x = (mid + i - 1) * 24; for (let n = 1; n < 7; n++) f.J['wheel' + n].rotation.z = now * 0.5 * (n % 2 ? 1 : -1.5); }); }; storm3.bed(G);
    streams = ironRopes(scene);
    decks = DECKS.map((d, i) => { const g = still(['ledge-b', 'ledge-a'][i % 2]); g.visible = false; scene.add(g); const box = new T.Box3().setFromObject(g); g.userData.k = d.w * S / (box.max.x - box.min.x); g.userData.mid = (box.min.x + box.max.x) / 2; g.userData.top = box.max.y; g.scale.setScalar(g.userData.k); return g; });
  }
  return {get bloom() { return bloom; }, get coat() { return coat; }, update(dt, now, golem, hide) { const b = boss; storm.tide = smooth(0, 1, b.tide); storm.bloom = smooth(0, 1, b.storm);
    for (const w of wheels) w.g.position.y = w.y - 34 * smooth(0, 1, b.storm);
    if (!wildReady()) return; if (!beds) place(); bloom ||= makeBloom(scene); if (golem) coat ||= makeCoat(golem);
    if (golem) change ||= opening(golem, bloom);
    const rising = b.mode === 'rise' && change;
    if (rising) change(b, now);
    else {
      if (change) change(null);
      bloom.pose(b, now, dt);
      if (golem) {
        const gone = b.phase === 3;
        golem.H.rig.visible = golem.seed.visible = !gone;
        if (gone) golem.A.root.visible = golem.shutter.visible = golem.spark.visible = false;
      }
    }
    if (coat) { coat.pose(b); coat.behind.value.copy(golem.behind.value); coat.hurt.value = 0; coat.flash.w = golem.flash.w; }
    bloom.behind.value.copy(hide);
    if (golem && golem.root.visible && b.phase === 3) {
      // The old point light used to ride inside the shrunken hand.
      // Carry it to the same place without scaling the rig.
      const k = rising ? smooth(2.2,4.24,TIDE.rise-b.t) : 1;
      const light = golem.light.position;
      golem.H.root.worldToLocal(light.set(X(b.x),(b.hover+b.lift)*S,3));
      light.set(lerp(-.4,light.x,k),lerp(2.3,light.y,k),lerp(3.4,light.z,k));
    }
    streams(b, golem);
    decks.forEach((g, i) => { const d = DECKS[i], k = smooth(0, 1, b.decks), u = g.userData; g.visible = k > 0.01; g.position.set(X(d.x + d.w / 2) - u.mid * u.k, lerp(-3, (GROUND_Y - d.y) * S, k) - u.top * u.k + (1 - k) * sin(now * 9) * 0.05, 0); g.rotation.z = (1 - k) * 0.5; });
    spikes3(spikes, (g, s) => { const {put, pool} = g.userData, up = s.t < 0 ? 0 : s.h, swell = s.t < 0 ? clamp01(1 + s.t / 0.5) : up; g.position.set(X(s.x), 0.02, 0.15); for (const k in put) { put[k].visible = k === s.kind && (up > 0 || swell > 0.3); put[k].scale.set(0.8 + 0.2 * up, max(0.02, up || 0.16 * swell * (1 + 0.3 * sin(now * 30))), 0.8 + 0.2 * up); } pool.scale.set(0.9 * swell + 0.01, 0.12 * swell + 0.005, 0.75 * swell + 0.01); });
    crest3(waves.filter(w => w.crest), (g, w) => { g.position.set(X(w.x), -0.05, 0); g.scale.set(-w.d, max(0.02, w.h), 1); });
    for (const s of snips) if (s.light) { if (s.t < 0.06 && !struck.has(s)) { struck.add(s); flashes.push({x: s.x, t: 0.42}); } } for (const f of flashes) f.t -= dt; while (flashes.length && flashes[0].t <= 0) flashes.shift();
    sheets([...snips.filter(s => s.light && !struck.has(s)).map(s => ({x: s.x, k: 1 - s.t / s.all, on: 0})), ...flashes.map(f => ({x: f.x, k: 1, on: min(1, f.t / 0.3)}))], (g, s) => { g.position.set(X(s.x), 0, 0.2); g.userData.u.k.value = s.k; g.userData.u.on.value = s.on; g.userData.u.n.value = s.x; });
  }};
}

// A single mesh for five channels of iron. Trace a moving section of
// each arch so the ends leave the water and arrive at the actual joint.
function ironRopes(scene) {
  const N = 24, W = 6, count = 5 * (N + 1) * W, geometry = new T.BufferGeometry();
  const pos = new T.BufferAttribute(new Float32Array(count * 3), 3);
  const normal = new T.BufferAttribute(new Float32Array(count * 3), 3), indices = [];
  for (let j = 0; j < count; j++) {
    if (Math.floor(j / W) % (N + 1) === N) continue;
    const v = j % W === W - 1 ? j + 1 - W : j + 1;
    indices.push(j,j+W,v,v,j+W,v+W);
  }
  geometry.setIndex(indices); geometry.setAttribute('position', pos); geometry.setAttribute('normal', normal);
  geometry.setAttribute('color', new T.BufferAttribute(new Float32Array(count * 3), 3));
  const mesh = new T.Mesh(geometry, ink()), end = new T.Vector3();
  const cx = new Float32Array(W), cz = new Float32Array(W);
  for (let w = 0; w < W; w++) { cx[w] = cos(w*PI*2/W); cz[w] = sin(w*PI*2/W); }
  scene.add(mesh); mesh.frustumCulled = false;
  return (b, hand) => {
    const rise = b.mode === 'rise', drink = b.mode === 'drink';
    mesh.visible = !!hand && hand.root.visible && (drink || rise);
    if (!mesh.visible) return;
    const t = TIDE[b.mode] - b.t;
    if (t <= .19 || t > (rise ? 2.64 : 3.25)) { mesh.visible = false; return; }
    let v = 0;
    for (let i = 0; i < 5; i++) {
      const delay = rise ? .19 * (4 - i) : i * .12;
      const a = t - delay, head = smooth(.19,.89,a), tail = rise ? smooth(.92,1.88,a) : smooth(1.74,2.77,a);
      if (head === tail) continue;
      if (rise) hand.H.J['f'+i+'b'].getWorldPosition(end);
      else {
        end.set(-1.3 + i * .74, 1.4, -.35);
        hand.A.root.localToWorld(end);
      }
      const x = X(b.x) - b.side * (i - 2) * 2.35;
      for (let j = 0; j <= N; j++) {
        const u = lerp(tail, head, j/N), k = rise ? 1-u : u, arc = sin(k*PI);
        const y = lerp(-2.2, end.y, k) + (rise ? .6 : 2.3 + .28 * i) * arc;
        const r = (rise ? .135 : .19) * smooth(.19,.46,a) * (1-(rise ? smooth(1.23,1.88,a) : smooth(2.23,2.77,a))) * (.76 + .25*sin(23*u-11*a+i)) *
          (1 - .92*smooth(head-.21,head,u)*(1-head)) * (1+.64*(1-k));
        for (let w = 0; w < W; w++,v++) {
          const c = cx[w], s = cz[w];
          pos.setXYZ(v,lerp(x,end.x,k)+arc*.38*sin(6*k+i)+r*c,y+r*s*.65,lerp(5.2,end.z,k)+arc*.86+r*s);
          normal.setXYZ(v,c,.38*s,(rise ? -1.3 : 1.3)*s);
        }
      }
    }
    geometry.setDrawRange(0, v / (W * (N + 1)) * N * W * 6);
    pos.needsUpdate = normal.needsUpdate = true;
  };
}

// Curl the coarse cuff into the bottom of the hoop. Only the casing
// bends. The two wheels are still rigid and will ride its ends.
function cuffBand(arm) {
  const geo = M.arm.solid[1] || arm.mesh.geometry, {position, _kj} = geo.attributes;
  const ids = [], original = position.array, working = original.slice(), curled = new Float32Array(original.length);
  for (let i = 0; i < position.count; i++) {
    if (arm.joints[_kj.getY(i)].name.startsWith('body')) ids.push(i * 3);
  }
  for (const j of ids) {
    const angle = (original[j] - 1) * .28, r = 4.32 - (original[j+1] - 1.45) * .28;
    curled[j] = 1 + sin(angle) * r;
    curled[j+1] = 1.45 + 4.32 - cos(angle) * r;
    curled[j+2] = (original[j+2] + 1) * .33;
  }
  let last = 0;
  return k => {
    if (k === last) return;
    last = k;
    // Restoring an interrupted cuff is a pointer change, even on a
    // frame where the hoop also needs all of its vertices restored.
    position.array = k ? working : original;
    position.needsUpdate = true;
    if (!k) return;
    const a = working;
    for (const j of ids) {
      a[j] = lerp(original[j], curled[j], k);
      a[j+1] = lerp(original[j+1], curled[j+1], k);
      a[j+2] = lerp(original[j+2], curled[j+2], k);
    }
  };
}

// Unroll two runs of teeth up the sides from six o'clock. At the moving
// ends the section narrows down to a wire. Split triangles at twelve
// o'clock so they cannot draw a chord through the middle while opening.
function hoop(f) {
  const g = f.mesh.geometry, p = g.attributes.position, kj = g.attributes._kj;
  const points = [], side = new Int8Array(p.count), seam = new Map(), index = g.index;
  for (let i = 0; i < p.count; i++) {
    if (!f.joints[kj.getY(i)].name.startsWith('ring-gears')) continue;
    points.push(i); side[i] = p.getX(i) < 0 ? -1 : 1;
  }
  for (let j = 0; j < index.count; j += 3) {
    const a = index.getX(j), b = index.getX(j+1), c = index.getX(j+2);
    if (!side[a] || p.getY(a) < 0 || side[a] === side[b] && side[a] === side[c]) continue;
    for (let l = j; l < j+3; l++) {
      const i = index.getX(l);
      if (side[i] > 0) continue;
      if (!seam.has(i)) { seam.set(i, p.count + seam.size); points.push(seam.get(i)); }
      index.setX(l, seam.get(i));
    }
  }
  if (seam.size) {
    for (const name in g.attributes) {
      const old = g.attributes[name], size = old.itemSize, a = old.array;
      const data = new a.constructor(a.length + size * seam.size);
      data.set(a);
      for (const [i,j] of seam) data.set(a.subarray(i*size,(i+1)*size), j*size);
      g.setAttribute(name, new T.BufferAttribute(data, size, old.normalized));
    }
    index.needsUpdate = true;
  }
  const at = g.attributes.position, angles = new Float32Array(points.length), home = new Float32Array(points.length * 3);
  for (let n = 0; n < points.length; n++) {
    const i = points[n], x = at.getX(i), y = at.getY(i);
    let angle = Math.atan2(x, -y);
    if (i >= p.count) angle += 2*PI;
    angles[n] = angle;
    home[n*3] = x; home[n*3+1] = y; home[n*3+2] = at.getZ(i);
  }
  // This ring is the last contiguous run in the flower. Keep all the
  // other vertices off the upload path while the teeth are travelling.
  const range = {start: points[0]*3, count: (points[points.length-1]-points[0]+1)*3};
  let last = 1;
  return k => {
    if (k === last) return;
    const reach = k * 4.1, tip = min(PI, reach), x = sin(tip) * 4.32, y = -cos(tip) * 4.32;
    for (let n = 0; n < points.length; n++) {
      const angle = angles[n], d = abs(angle);
      if (d + .72 < min(k,last) * 4.1) continue;
      const w = k === 1 ? 1 : smooth(d, d+.72, reach), j = n*3;
      at.setXYZ(points[n], lerp(angle < 0 ? -x : x, home[j], w),
        lerp(y, home[j+1], w), lerp(-1.6, home[j+2], w));
    }
    at.clearUpdateRanges();
    at.updateRanges.push(range);
    at.needsUpdate = true; last = k;
  };
}

function opening(hand, f) {
  const {H, A} = hand, J = f.J, R = f.root, band = cuffBand(A), rim = hoop(f);
  const old = [], petals = [], drift = [], shell = J['body-mesh'];
  const damage = .8 * (LEVEL.hits[0]+LEVEL.hits[1]) / (LEVEL.hits[0]+LEVEL.hits[1]+LEVEL.hits[2]);
  const controls = rest(), target = new T.Vector3(), center = new T.Vector3();
  const ribs = [J.cage1,J.cage2,J.cage3,J.cage4];
  for (let i = 0; i < 5; i++) {
    const base = H.J['f'+i+'a'], blade = J['petal'+(i+1)+'a'];
    old.push({base, pivot: base.position.clone()});
    petals.push({blade, pivot: blade.position.clone()});
  }
  for (let i = 1; i <= 4; i++) {
    const g = J['drift'+i];
    drift.push({g, pivot: g.position.clone()});
  }
  const order = [3,2,1,0,4], mirror = [4,0,1,2,3];
  const gears = [A.J.gearS,A.J.gearB], feet = gears.map(j => j.position.clone());
  const reset = [H.J.palm, H.J.petalL, H.J.petalR, A.root, ...gears,
    J.heart, J['cage-gear'], ...ribs, ...petals.map(q => q.blade), ...drift.map(q => q.g)];
  if (shell) reset.push(shell);
  // Restore before the ordinary rigs pose the next frame, including after
  // a direct jump to another fight. Never sample a deformed rest position.
  let active = false, restored = true;
  hand.restore = () => {
    if (restored) return;
    restored = true;
    H.J.palm.position.set(0,0,0);
    for (const {base,pivot} of old) { base.position.copy(pivot); base.scale.setScalar(1); }
    for (const {g,pivot} of drift) g.position.copy(pivot);
    for (const {blade,pivot} of petals) blade.position.copy(pivot);
    for (let i = 0; i < 2; i++) gears[i].position.copy(feet[i]);
    for (const j of reset) j.scale.setScalar(1);
    H.rig.visible = hand.seed.visible = true;
  };
  return (b, now) => {
    if (!b) {
      if (active) {
        hand.restore(); band(0); rim(1); A.lod(0); H.lod(0); active = false;
      }
      return;
    }
    active = true; restored = false;
    const t = TIDE.rise - b.t, sign = -b.side, map = sign === 1 ? order : mirror;
    const lift = smooth(.69, 2.92, t), settle = smooth(3.83, 4.49, t);
    const high = TIDE.hover * S + .12 * sin(now * 1.3) * settle;
    H.lod(t > .24 ? 1 : 0); A.lod(t > .24 ? 1 : 0);
    H.root.position.y += (high - 3.671) * lift;
    H.root.position.x += .094 * lift;
    center.set(-.46, 2.39, 1.55);
    H.root.localToWorld(center);
    // Keep the new centre on the old seed as the palm straightens.
    R.visible = t > 2.04;
    const ring = smooth(2.16, 3.85, t), release = smooth(3.53, 4.62, t);
    const tilt = 3 * sin(now*.8) * settle * (p.x > b.x ? -1 : 1);
    controls.x = center.x; controls.tilt = tilt; controls.ring = release * (t - TIDE.rise) * .55 / D;
    for (let i = 0; i < 5; i++) {
      const s = sin(now * 1.5 - i * 1.25);
      const open = smooth(2.53 + i*.16, 3.74 + i*.16, t);
      controls.p[i].a = 38 * (1-open) - 14 * sin(PI*open) + 4*s*settle;
      controls.p[i].b = 26 * (1-open) + 2.4*s*settle;
    }
    f.pose3(controls, center.y);
    f.mode = 'rise'; f.flash.w = f.hot.value = 0; f.hurt.value = damage * smooth(2.44,4,t);
    f.seed.material.opacity = .08 * smooth(2.55,3.35,t); f.seed.scale.setScalar(2.4);
    f.halo.material.opacity = .22 * smooth(2,3.6,t);
    J.heart.scale.setScalar(max(.001,smooth(2.04,2.93,t)));
    J['cage-gear'].scale.setScalar(max(.001,smooth(2.23,3.08,t)));
    J['cage-gear'].rotation.z = 0;
    for (let i = 0; i < 4; i++) {
      const k = smooth(2.34+.1*i,3.17+.1*i,t);
      ribs[i].scale.setScalar(max(.001,k)); ribs[i].quaternion.setFromAxisAngle(RIBS[i], -1.3*(1-k));
    }
    if (shell) shell.scale.setScalar(max(.001,smooth(2.1,3.48,t)));
    J.needle.position.set(0,0,0); J.needle.rotation.z = -b.needle - 206*D;
    J.needle.scale.setScalar(max(.001,.8 * smooth(3.48,4.52,t) * (1 - max(0, controls.p[0].a/50))));
    storm.from = null;
    // The old casing takes the bottom arc. Let both wheel hubs escape
    // along that arc just as its teeth are extruded around the lamp.
    const curl = smooth(1.05,2.02,t), stow = smooth(2.27,3.19,t);
    band(t > 4 ? 0 : curl);
    // Fold the hidden hoop after the hit pause, before the cuff starts.
    rim(t < .68 ? 1 : ring);
    A.root.visible = t < 3.19;
    const width = 1 - .999*stow;
    A.root.scale.setScalar(width);
    A.root.position.lerp(target.set(3.3 - width, (center.y-4.32) - width*1.45, -2.2),curl);
    for (let i = 0; i < 2; i++) {
      const g = gears[i], angle = (i ? 1 : -1) * (.78 + ring*2.35);
      g.position.lerp(target.set(1 + 4.32*sin(angle)/width, 1.45 + 4.32*(1-cos(angle))/width, .27), curl);
    }
    J['ring-gears'].scale.setScalar(1);
    const shears = smooth(2.99,4.3,t);
    J['ring-blades'].scale.setScalar(max(.001, shears + .13*sin(PI*shears)));
    for (let i = 0; i < 4; i++) {
      const {g,pivot} = drift[i], k = smooth(3.21 + i*.14,4.04 + i*.14,t);
      g.position.copy(pivot).multiplyScalar(.69 + .31*k + .05*sin(PI*k));
      g.scale.setScalar(max(.001,k));
      g.rotation.z = i === 2 ? now*.4 : .1*sin(now*.7 + (i===3 ? 4 : 2*i));
    }
    // Draw the roots in a fan about the lamp, then telescope the steel
    // fingers into their opposing pairs of porcelain blades.
    const palm = 1 - .999*smooth(1.95,3.22,t);
    H.J.palm.scale.setScalar(palm); H.J.palm.position.set(-.46,2.39,1.55).multiplyScalar(1-palm);
    for (let i = 0; i < 5; i++) {
      const {base,pivot} = old[i], {blade,pivot: to} = petals[map[i]];
      const fan = smooth(.89+i*.12,2.51+i*.12,t), start = 2.12 + i*.2;
      const transfer = smooth(start,start+.94,t), fold = smooth(start+.45,start+1.22,t);
      const angle = Math.atan2(to.x*sign,to.y), a = (FAN[i] - angle) * fan;
      base.rotation.z += a;
      target.set(-.46 + sin(angle)*1.54, 2.39 + cos(angle)*1.54, 1.55);
      base.position.copy(pivot).lerp(target,fan).sub(H.J.palm.position).divideScalar(palm);
      base.scale.setScalar((1-.999*fold)/palm);
      blade.position.copy(to); blade.scale.setScalar(max(.001,transfer));
    }
    H.rig.visible = t < 4.14;
    hand.seed.material.opacity *= (1-.61*smooth(.28,1.51,t)) * (1-smooth(2.24,3.34,t));
    hand.seed.scale.multiplyScalar(1-.27*smooth(.28,1.74,t));
    hand.light.intensity = lerp(hand.light.intensity,2,smooth(2.05,3.61,t));
  };
}
