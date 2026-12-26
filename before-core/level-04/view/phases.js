// Parts two and three of the Master of Tongs as they look (rules: rules/phases.js). Models and movements by Astra: mill/boss-crown, -saw, -cut (the road, cut into rafts), -hoist (your raft), -spider; saw-motion.js, spider-motion.js.
// In part three nothing you play with changes its place: the land sinks. After some metres a curtain of mist closes, and when it opens the lake lies far below, on a picture (mill/vault-view.jpg).
import * as T from 'three';
import {figure, still, M} from './models.js';
import {flat} from './flat.js';
import {S, X, lerp, clamp01, smooth} from './kit.js';
import {shared} from './mat.js';
import {sawMotion} from './saw-motion.js';
import {spiderMotion} from './spider-motion.js';
export const PHASE_FILES = ['boss-crown', 'boss-saw', 'boss-cut', 'boss-hoist', 'boss-spider'];
const {PI, sin, cos, min, max, abs, exp, hypot, atan2, acos, sqrt} = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), V = (...a) => new T.Vector3(...a), UP = V(0, 1, 0), Z = V(0, 0, 1), Y1 = V(0, 1, 0), Q = new T.Quaternion(), Q2 = new T.Quaternion(), A = V(), B = V();
const LONG = 1.06, PITCH = 10.3, FROM = 246, COUNT = 9, DECK = 13.3, HIGH = 15; // the rafts: how much Astra's is stretched, from one to the next, the first metre, how many; half of your raft; how far the land sinks before the mist
const steel = new T.MeshStandardMaterial({color: '#241f30', roughness: 0.6}), rail3 = new T.MeshStandardMaterial({color: '#2d3a5e', roughness: 0.6, metalness: 0.3});
const rod = (r = 0.05) => { const m = new T.Mesh(new T.CylinderGeometry(r, r, 1, 7), steel); m.castShadow = true; return m; }, span = (m, from, to) => { A.subVectors(to, from); const l = max(0.01, A.length()); m.position.copy(from).addScaledVector(A, 0.5); m.quaternion.setFromUnitVectors(UP, A.divideScalar(l)); m.scale.set(1, l, 1); };
const NOISE = 'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}', PLAIN = 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';

/* ---------- sparks, spray and chips ---------- */
function makeDust(scene, most = 700) {
  const im = new T.InstancedMesh(new T.OctahedronGeometry(1), new T.MeshBasicMaterial({fog: false}), most), L = [], D = new T.Object3D(), C = new T.Color(), R = Math.random; im.frustumCulled = false; im.setColorAt(0, C); scene.add(im);
  const add = o => { if (L.length < most) L.push({g: 9, life: 1, age: 0, w: 0.03, l: 3, hot: 1, ...o}); };
  return {R, add, clear() { L.length = 0; }, step(dt) {
    for (let i = L.length - 1; i >= 0; i--) { const q = L[i]; q.age += dt; if (q.age > q.life || q.floor !== undefined && q.y < q.floor && q.vy < 0) { L[i] = L.at(-1); L.pop(); continue; } q.vy -= q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += (q.vz || 0) * dt; }
    im.count = L.length; im.visible = L.length > 0; L.forEach((q, i) => { const k = 0.4 + 0.6 * (1 - q.age / q.life); D.position.set(q.x, q.y, q.z); D.rotation.set(0, 0, atan2(q.vy, q.vx) - PI / 2); D.scale.set(q.w * k, q.w * q.l * k, q.w * k); D.updateMatrix(); im.setMatrixAt(i, D.matrix); im.setColorAt(i, C.set(q.c).multiplyScalar(q.hot)); }); im.instanceMatrix.needsUpdate = im.instanceColor.needsUpdate = true; },
    sparks(n, x, y, z, dir, k = 1) { for (let i = 0; i < n; i++) { const a = 0.25 + R() ** 1.4 * 0.95, v = (5 + R() * 9) * k; add({x: x + (R() - 0.5) * 0.4, y, z: z + R() * 1.4, vx: dir * v * cos(a), vy: v * sin(a), g: 11, life: 0.35 + R() * 0.6, w: 0.02 + R() * 0.045, l: 3 + R() * 3, c: R() < 0.25 ? '#faab56' : '#ff7a14', hot: R() < 0.6 ? 4 : 2, floor: -0.33}); } },
    spray(n, x, z, w = 3, h = 5, y = -0.3) { for (let i = 0; i < n; i++) add({x: x + (R() * 2 - 1) * w, y, z: z + R() * 1.5, vx: (R() * 2 - 1) * 3, vy: h * (0.3 + R() * 0.8), g: 10, life: 0.5 + R() * 0.8, w: 0.02 + R() * 0.05, l: 2.4, c: '#8fd6ef', hot: 1.15, floor: y - 0.05}); },
    burst(n, x, y, z, v = 8, c = ['#fff3c0', '#ffa02a'], hot = 3) { for (let i = 0; i < n; i++) { const a = R() * 6.3, k = v * (0.3 + R() * 0.8); add({x, y, z, vx: cos(a) * k, vy: sin(a) * k, vz: (R() - 0.5) * 3, g: 8, life: 0.4 + R() * 0.5, w: 0.04 + R() * 0.05, l: 2.5, c: R() < 0.4 ? c[0] : c[1], hot}); } }};
}

export async function makePhases({scene, renderer, halo, land, W, screen, behindRoad, still: calmly}) {
  const picture = await new T.TextureLoader().loadAsync('mill/vault-view.jpg').catch(() => null); if (picture) { picture.colorSpace = T.SRGBColorSpace; picture.minFilter = T.LinearMipmapLinearFilter; picture.anisotropy = 4; }
  const wood = (n, k) => { for (const g of M[n].solid) { const c = g.attributes.color; for (let i = 0; i < c.count; i++) c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k); } }; wood('boss-cut', 1.35); wood('boss-hoist', 1.25);
  const dust = makeDust(scene), inked = n => { const f = flat(figure(n), M[n].solid); f.root.visible = false; scene.add(f.root); return f; }, twin = r => [rod(r), rod(r)].map(m => { scene.add(m); m.visible = false; return m; });
  const show = (on, ...l) => { for (const o of l) o.visible = on; };

  /* ---------- part two: crown, saw, the road in pieces ---------- */
  const crown = inked('boss-crown'), saw = inked('boss-saw'), sawRopes = twin(0.055), PIPES = [0.88, 0.5, 0.16, -0.16, -0.5, -0.88]; let shoulder = null;
  const rafts = [...Array(COUNT)].map((_, i) => { const g = new T.Group(), cut = still('boss-cut'), r = still('rail'); cut.scale.x = LONG; r.scale.x = 9.54 / 8; g.add(cut, r); g.traverse(o => o.layers.set(1)); g.visible = false; scene.add(g); return {g, cut, r, x: FROM + PITCH * (i + 0.5), i}; });
  const road = {on: false, open: 0, x: 0, y: -9, bend: 0}; W.arena = on => { for (const o of W.arenaRoad) { o.away = on; o.g.visible = !on; } };
  // the teeth glow up through the gaps between the planks, where the saw is about to come
  const embers = new T.Mesh(new T.PlaneGeometry(9, 4.35).rotateX(-PI / 2), new T.ShaderMaterial({transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: {k: {value: 0}, uTime: shared.uTime}, vertexShader: PLAIN, fragmentShader: `uniform float k,uTime;varying vec2 u;${NOISE}void main(){vec2 p=(u-.5)*vec2(9.,4.35);float d=length(p*vec2(1.,.8));float gap=smoothstep(.86,.98,abs(fract(p.x*1.9)*2.-1.))+.6*smoothstep(.9,.98,abs(fract(p.y*.7+.2)*2.-1.));float f=smoothstep(3.6,.2,d);float a=f*(.16+gap*1.3)*(.7+.5*n(p*2.+uTime*3.));gl_FragColor=vec4(vec3(1.9,.62,.12)*a*k,1.);}`})); embers.renderOrder = 4; embers.layers.set(1); embers.visible = false; scene.add(embers);
  function crownOn(golem, m, b) {
    const J = golem.J, c = crown.J, on = !!m; if (crown.root.parent !== J.house) J.house.add(crown.root); crown.root.visible = on; for (const k of ['doorL', 'doorR', 'funnel']) if (on) J[k].scale.setScalar(max(0.0001, 1 - m.grown * 1.2)); else if (k !== 'funnel') J[k].scale.setScalar(1);
    if (!on) return;
    const g = max(.02, m.grown);
    crown.root.scale.set(lerp(.8, 1, g), g, lerp(.8, 1, g));
    c.plateL.rotation.y = lerp(.12, 2.36, m.plates);
    c.plateR.rotation.y = -c.plateL.rotation.y;
    for (let i = 0; i < 6; i++) {
      const q = c['pipe' + i], outer = abs(PIPES[i]);
      const spread = m.spread - outer * m.flex;
      q.rotation.z = PIPES[i] * spread;
      q.scale.y = lerp(.5, 1.08, spread) * (1 + (calmly ? 0 : .022 * sin(now3 * 23 + i * 2)));
    }
    crown.rack ||= c.teeth.position.clone(); c.teeth.position.copy(crown.rack); c.teeth.position.x -= (1 - m.teeth) * 0.91; c.teeth.position.y -= (1 - m.teeth) * 0.38;
  }
  let now3 = 0, life2 = {}, life3 = {}, lastMode = '';
  function showSaw(golem, b, now, dt) {
    const J = golem.J, m = sawMotion(b, now, dt, life2), h = m.house, s = b.saw; shoulder ??= J.slewR.position.clone();
    crownOn(golem, m, b);
    // The truck faces +X. Roll the boiler in the plane of the road.
    if (b.mode === 'stuck') J.house.rotateZ(-b.aim * h.lean);
    else J.house.quaternion.premultiply(Q.setFromAxisAngle(A.set(1, 0, 0), b.aim * h.lean));
    J.house.position.y += h.y - .03;
    J.jibL.rotation.x += m.log;
    J.slewR.position.set(lerp(shoulder.x, -2.72, m.cast), shoulder.y - .53 * m.cast, shoulder.z);

    // Aim the telescoping jib in house space. Solve for the actual pulley
    // (7.5 along the boom, 2.9 above it), even as the boiler pitches.
    const a = m.axle, l = m.arm, f = golem.free, jaw = f.root.position;
    J.house.worldToLocal(A.set(X(b.x) + m.reach, m.jib, a.z)).sub(J.slewR.position);
    const length = sqrt(max(1, A.lengthSq() - 2.9 * 2.9));
    const yaw = atan2(A.x, A.z);
    const pitch = atan2(2.9, length) - atan2(A.y, hypot(A.x, A.z));
    J.slewR.rotation.y = lerp(J.slewR.rotation.y, yaw, m.cast);
    J.jibR.rotation.x = lerp(J.jibR.rotation.x, pitch, m.cast);
    J.jibR.scale.z = lerp(1, length / 7.5, m.cast);
    golem.root.updateMatrixWorld(true);
    // Re-seat the log line without moving the climbable log.
    const line = golem.ropes[0];
    J.tipL.getWorldPosition(A).sub(line.position);
    line.scale.y = max(.01, A.length());
    line.quaternion.setFromUnitVectors(UP, A.normalize());
    J.fire.getWorldPosition(A);
    golem.fireAt?.copy(A);
    golem.glow.position.copy(A);
    golem.glow.position.x += sin(.74 * b.aim) * .6;

    saw.root.visible = true;
    saw.root.position.set(a.x - 5.75 * sin(l), a.y + 5.75 * cos(l), a.z);
    saw.root.rotation.z = l;
    saw.J.blade.rotation.z = m.spin - l;
    saw.root.updateMatrixWorld(true);
    // Lower the empty tongs, close on the shackle and keep the load in
    // those same jaws. The original twin cable ends at this crosshead.
    f.root.visible = true;
    golem.ropes[1].visible = false;
    J.tipR.getWorldPosition(B);
    jaw.copy(B);
    jaw.y -= 3.2;
    jaw.lerp(A.copy(saw.root.position).addScaledVector(UP, 1.48), m.dive);
    jaw.x += m.lead;
    f.root.rotation.set(0, 0, 0);
    f.J.clawL.rotation.z = .83 - .76 * m.grip;
    f.J.clawR.rotation.z = -f.J.clawL.rotation.z;
    for (let i = 0; i < 2; i++) {
      const rope = sawRopes[i], offset = i ? .21 : -.21;
      rope.visible = true;
      span(rope, jaw, B);
      rope.position.x += offset;
    }
    // water, wood and sparks
    const R = Math.random, out = s.y > -100, x = a.x, up = b.mode === 'rise' && s.y > -60 && s.y < 30; if (up) dust.spray(22, x, a.z, 4.4, 9); else if (out && b.mode !== 'stuck' && R() < 0.6) dust.spray(3, x, a.z, 4.2, 3);
    if (b.mode === 'cutWarn') { const k = clamp01(1 - b.t / TUNE.boss.cutWarn); if (k > 0.25) dust.spray(2 + 9 * k, X(b.spot), 2.2, 1 + k, 1.6 + 3 * k); } if (b.mode === 'cut') { dust.spray(20, x, a.z, 4, 10); for (const q of [-1, 1]) dust.sparks(8, x + q * sqrt(max(0, 25 - a.y * a.y)), 0.1, 1, q, 0.8); }
    if (b.mode === 'roll') { dust.sparks(17, x - s.dir * 4.4, 0.1, 1, -s.dir); dust.spray(14, x, a.z, 4, 5); } if (b.mode === 'stuck' && lastMode === 'roll') { dust.sparks(60, x + s.dir * 3.6, 1.2, 1, -s.dir, 0.9); dust.sparks(30, x + s.dir * 3.6, 1.2, 1, s.dir, 0.7); }
    for (let i = 0; i < 6; i++) if (R() < 0.5 * m.spread) { crown.J['pipe' + i].localToWorld(A.set((R() - 0.5) * 0.5, [2.6, 3.11, 3.62, 3.62, 3.11, 2.6][i], 0.1)); dust.add({x: A.x, y: A.y, z: A.z, vx: (R() - 0.3) * 2, vy: 2 + R() * 3, g: -1, life: 0.5 + R() * 0.6, w: 0.03, l: 2.6, c: '#ff7a20', hot: 3.4}); }
    embers.material.uniforms.k.value = b.mode === 'cutWarn' ? clamp01((1 - b.t / TUNE.boss.cutWarn) * 1.6 - 0.35) : max(0, embers.material.uniforms.k.value - dt * 6); embers.visible = embers.material.uniforms.k.value > 0.01; embers.position.set(X(b.spot), 0.14, 0.2);
    road.x = a.x; road.y = a.y;
  }
  function showRoad(b, dt, now) {
    const cut = b.phase === 2 && b.sawOn && (road.on || b.mode !== 'rise' || b.saw.y > -40) || b.phase === 3 && !!b.claw; if (cut !== road.on) { road.on = cut; W.arena(cut); road.open = 0; } for (const r of rafts) r.g.visible = cut && !top3; if (!cut || top3) return;
    road.open = min(1, road.open + dt * 0.8); const press = b.phase === 2 ? clamp01((road.y + 4) / 4) * (/^(cut|roll|stuck)$/.test(b.mode) ? 1 : 0.35) : 0, bx = X(b.x), side = i => i - round3(b); road.press = (road.press || 0) + (press - (road.press || 0)) * (1 - exp(-dt * 14));
    for (const r of rafts) {
      let x = FROM + PITCH * (r.i + 0.5); if (b.phase === 3) { const j = r.i - mid(b), q = j >= 0 ? 1 : -1; x = bx + q * (DECK + 0.4 + PITCH * ((j >= 0 ? j : -j - 1) + 0.5)); }
      r.x = b.phase === 3 ? r.x + (x - r.x) * (1 - exp(-dt * 5)) : x; r.cut.scale.x = lerp(1.144, LONG, road.open); const d = road.x - r.x, near = road.press * clamp01(1 - (abs(d) - 6.4) / 3) * (abs(r.x - bx) < 5 ? 0.12 : 1), quiet = calmly ? 0 : 1; r.tilt = 0.11 * Math.tanh(d / 1.6) * near + 0.006 * sin(now * 1.7 + r.i * 2) * quiet; r.up = 0.3 * near + 0.025 * sin(now * 1.3 + r.i) * quiet; r.g.position.set(r.x, r.up - sink, 0); r.g.rotation.z = r.tilt; r.r.visible = true;
    }
  }
  const mid = b => clamp(Math.round((X(b.x) - FROM) / PITCH), 1, COUNT - 1), round3 = mid;

  /* ---------- part three: your raft, the rails under the vault, the spider ---------- */
  const deck = figure('boss-hoist'), spider = inked('boss-spider'), high = new T.Group(), cables = [0, 1, 2, 3].map(() => rod(0.062)), rails = [-10.6, -6.6, 6.6, 10.6].map(x => { const g = new T.Group(); for (const y of [0, 0.62]) { const m = new T.Mesh(new T.BoxGeometry(0.7, 0.16, 90), rail3); m.position.set(0, y, -28); g.add(m); } const w = new T.Mesh(new T.BoxGeometry(0.26, 0.62, 90), rail3); w.position.set(0, 0.31, -28); g.add(w); g.userData.x = x; high.add(g); return g; });
  const logs3 = [-1, 1].map(side => { const g = still('boss-timber'), c = twin(0.06); return {g, c, side}; }), ram = {g: still('boss-timber'), c: twin(0.06)}; for (const l of [...logs3, ram]) { l.g.visible = false; scene.add(l.g); } deck.root.visible = high.visible = false; scene.add(deck.root, high, ...cables); show(false, ...cables); const slings = twin(0.08);
  const shade = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-PI / 2), new T.ShaderMaterial({transparent: true, depthWrite: false, uniforms: {k: {value: 0}}, vertexShader: PLAIN, fragmentShader: 'uniform float k;varying vec2 u;void main(){float d=length(u-.5)*2.;gl_FragColor=vec4(.03,.01,.05,k*smoothstep(1.,.35,d));}'})); shade.position.y = 0.04; shade.visible = false; scene.add(shade); // the shadow of the claw on the planks
  const far = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({map: picture, color: picture ? '#ffffff' : '#263a86', fog: false})); far.layers.set(1); far.renderOrder = -5; far.frustumCulled = false; far.visible = false; scene.add(far); far.scale.set(2 * 640 * Math.tan(25 * PI / 180) * 16 / 9, 2 * 640 * Math.tan(25 * PI / 180), 1);
  const curtain = new T.Mesh(new T.PlaneGeometry(130, 90), new T.ShaderMaterial({transparent: true, depthWrite: false, uniforms: {k: {value: 0}, d: {value: 0}, c: {value: new T.Color('#4a50a0')}}, vertexShader: PLAIN, fragmentShader: `uniform float k,d;uniform vec3 c;varying vec2 u;${NOISE}void main(){vec2 p=u*vec2(9.,14.);p.y+=d;float f=n(p*.5)*.55+n(p*1.3+7.)*.3+n(p*3.1)*.15;gl_FragColor=vec4(c*(.45+1.*f),smoothstep(1.02-k*1.25,1.35-k*1.25,f+.35));}`})); curtain.renderOrder = 6; curtain.layers.set(1); curtain.visible = false; scene.add(curtain);
  const wave = new T.Mesh(new T.RingGeometry(0.62, 1, 90, 1).rotateX(-PI / 2), new T.ShaderMaterial({transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: {k: {value: 0}}, vertexShader: 'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float k;varying vec3 v;${NOISE}void main(){float r=length(v.xz),a=atan(v.z,v.x);float f=smoothstep(.62,.93,r)*smoothstep(1.,.96,r);float q=.55+.6*n(vec2(a*14.,r*9.-k*6.));gl_FragColor=vec4(vec3(.62,1.15,1.35)*q,f*(1.-k*k)*1.2);}`})); wave.visible = false; wave.layers.set(1); scene.add(wave);
  const key3 = new T.PointLight('#ff7a30', 0, 16, 1.5); key3.layers.enable(1); scene.add(key3);
  let sink = 0, top3 = false; // how far the land lies below
  const J = spider.J, rest = Object.fromEntries(spider.joints.map(j => [j.name, j.at])), world = new T.Quaternion();
  // Orient each link along its solved 3D vector, keeping the hinge facing
  // the camera. The foot cancels the link rotations so its aim is absolute.
  const link = V(), knee = V(), axis = V(), pole = V(), upper = new T.Quaternion(), lower = new T.Quaternion();
  function aim(q, rest, dir) {
    const tilt = atan2(rest[2], hypot(rest[0], rest[1])) - atan2(dir.z, hypot(dir.x, dir.y));
    q.setFromAxisAngle(Z, atan2(dir.y, dir.x)).multiply(Q.setFromAxisAngle(Y1, tilt))
      .multiply(Q.setFromAxisAngle(Z, -atan2(rest[1], rest[0])));
  }
  // Keep the same arc through a half-turn, even as the house rolls
  // past vertical. Apply the thrashing *after* leaving the rail.
  function foldJoint(joint, angle, k, spin) {
    const q = joint.quaternion;
    if (k === 0 || k === 1) {
      joint.userData.turn = null;
      if (k) q.setFromAxisAngle(Z, angle + spin);
      return;
    }
    const goal = Q.setFromAxisAngle(Z, angle);
    if (q.dot(joint.userData.turn || goal) < 0) q.set(-q.x, -q.y, -q.z, -q.w);
    (joint.userData.turn ||= new T.Quaternion()).copy(q);
    q.set(lerp(q.x, goal.x, k), lerp(q.y, goal.y, k), lerp(q.z, goal.z, k), lerp(q.w, goal.w, k)).normalize();
    q.multiply(Q.setFromAxisAngle(Z, spin * k));
  }
  function pose(i, up, lo, tip, k, scale, flail) {
    const leg = J['leg' + i], mid = J['knee' + i], foot = J['foot' + i];
    leg.quaternion.copy(world).invert().multiply(upper);
    mid.quaternion.copy(upper).invert().multiply(lower);
    foot.quaternion.copy(lower).invert().multiply(Q.setFromAxisAngle(Z, tip));
    foldJoint(leg, up, k, flail);
    foldJoint(mid, lo - up, k, -1.6 * flail);
    foldJoint(foot, -lo, k, .4 * flail);
    const size = lerp(scale, 1, k);
    leg.scale.setScalar(size); foot.scale.setScalar(min(1.35, 1 / size));
  }
  function reach(i, x, y, z, tip, fold, falling, flail) {
    const b = rest['knee' + i], c = rest['foot' + i], s = i % 2 ? 1 : -1;
    const l1 = hypot(...b), l2 = hypot(...c);
    J['leg' + i].getWorldPosition(B);
    axis.set(x - B.x, y - B.y, z - B.z);
    const packed = falling ? 0 : fold;
    if (packed) {
      // Unwind at the wrist, not by blending three moving rotations.
      // Carry the bundled feet with the house as it turns over.
      link.set(s * (i < 4 ? 2 : 2.6), i < 4 ? 2 : -1.9, i < 4 ? -.8 : .7)
        .applyQuaternion(world);
      axis.lerp(link, packed);
    }
    const d = max(.001, axis.length()), size = clamp(1 - .55 * packed, d / ((l1 + l2) * .998), d / (abs(l1 - l2) + .002));
    axis.divideScalar(d);
    const h = (d * d + size * size * (l1 * l1 - l2 * l2)) / (2 * d);
    pole.set(-s * axis.y, s * axis.x, -.14);
    if (i >= 6) {
      // As the fist crosses the midline, keep the elbow on the
      // outside of the shoulder instead of turning it inside out.
      pole.set(s, lerp(-.95, .87, smooth(-.85, .55, s * axis.x)), -.65);
    }
    pole.addScaledVector(axis, -pole.dot(axis)).normalize();
    knee.copy(axis).multiplyScalar(h).addScaledVector(pole, sqrt(max(0, (l1 * size) ** 2 - h * h)));
    link.copy(axis).multiplyScalar(d).sub(knee);
    aim(upper, b, knee); aim(lower, c, link);
    const up = i < 4 ? -.66 : -1.24, lo = i < 4 ? .33 : -.72;
    pose(i, s * up, s * lo, tip, falling ? fold : 0, size, s * flail);
  }
  function showSpider(golem, b, now, dt) {
    const m = spiderMotion(b, now, dt, life3), o = m.body, bx = X(b.x), up = b.aloft, root = spider.root, R = Math.random; root.visible = !m.gone && !(b.mode === 'fallen' && up <= 0); 
    root.position.set(bx + o.x, o.y, o.z); root.rotation.set(o.rx, o.ry, o.rz, 'YXZ'); root.updateMatrixWorld(true); world.copy(root.quaternion);
    if (root.visible) {
      for (let i = 0; i < 8; i++) {
        const g = i < 4 ? m.grips[i] : i < 6 ? m.brace[i-4] : m.claws[i-6];
        const turn = g.turn || 0, flail = m.limp * (1.14 + 1.28 * sin(13 * now + i * 2.4));
        // Blade ends are (+/-.2357,-2.3064) in the wrist frame.
        const L = i < 6 ? 0 : 2.30639982 * cos(.46 * g.open) - .23566128 * sin(.46 * g.open);
        const z = i < 4 ? -5.2 - (i < 2 ? 1 : 0) : i < 6 ? -3.1 : g.z;
        reach(i, bx + g.x - L * sin(turn), g.y + L * cos(turn), z, turn, m.fold[i], m.limp > 0, flail);
        if (i >= 6) {
          J['bladeA' + i].rotation.z = -.46 * g.open;
          J['bladeB' + i].rotation.z = .46 * g.open;
        }
      }
      const doors = max(b.doors, m.doors || 0, m.limp); J.doorL.rotation.y = 2.19 * doors + 0.12; J.doorR.rotation.y = -J.doorL.rotation.y; J.fire.scale.set(1, (0.25 + 0.95 * doors + 0.06 * sin(now * 21) + 1.6 * m.limp) * m.fire, 1); J.fire.rotation.z = 0.12 * sin(now * 7) - o.rz * 0.5; J.fire.getWorldPosition(A); key3.position.set(A.x, A.y - 0.4, A.z + 3.4); key3.intensity = 18 + 46 * doors; if (R() < 0.35 + doors * 0.6) dust.add({x: A.x + (R() - 0.5) * 1.6, y: A.y + 1, z: A.z, vx: (R() - 0.5) * 2, vy: 3 + R() * 3, g: -2, life: 0.5 + R() * 0.7, w: 0.025, l: 2.6, c: '#ff7a20', hot: 3.4});
      golem.fireAt = A.clone();
    } else key3.intensity = 0;
    // your raft hangs on four cables
    deck.root.visible = true;
    const j = !calmly && up > 0 ? m.deck * smooth(0, .3, up) : 0;
    const hung = up > 0 && !(b.mode === 'fallen' && b.crumble < .2);
    deck.root.position.set(bx, 0, 0); deck.root.rotation.z = j;
    const pull = b.mode === 'hoist' ? smooth(.5, 1.1, TUNE.boss.hoist - b.t) : 1;
    for (let i = 0; i < 4; i++) {
      const hook = deck.J['hook' + i], s = i % 2 ? 1 : -1;
      hook.position.y = -.51 + 21 * (1 - pull);
      hook.rotation.z = s * (.05 + .32 * (1 - pull));
      const e = deck.J['eye' + i].getWorldPosition(B);
      cables[i].visible = hung;
      if (hung) span(cables[i], link.set(e.x + s * (i < 2 ? -1 : 2), 30, e.z), e);
    }
    const beams = smooth(0.32, 0.62, up); high.visible = up > 0.3 && beams > 0; high.position.x = bx; for (const g of rails) g.position.set(g.userData.x, 15.35 + (1 - beams) * 16, 0);
    show(up > 0 && beams < 1 && root.visible, ...slings); if (slings[0].visible) for (const q of [-1, 1]) span(slings[(q + 1) / 2], root.localToWorld(V(q * 1.17, 2.9, 1.13)), V(root.position.x + q * 3, 32, -5));
    const come = b.mode === 'fallen' ? smooth(0.5, 1, up) : smooth(0.35, 0.9, up); for (const l of logs3) { const x = X(hangX({side: l.side})), y = (CRANE.low + CRANE.log) * S + (1 - come) * 17, sway = calmly ? 0 : 0.012 * sin(now * 1.3 + l.side); l.g.visible = come > 0.02; show(come > 0.02, ...l.c); l.g.position.set(x, y, 0.6); l.g.rotation.set(0, 0.6, sway * come); for (const q of [-1, 1]) span(l.c[(q + 1) / 2], V(x + q * 0.22, y - 0.1, 0.6), V(x + q * 0.5, 32, -0.6)); }
    // Haul against the two lines until release. From there ramAt owns
    // the entire arc, including the passage through the player's lane.
    const r = b.ram;
    if (r && up >= 1 && (b.mode === 'swingWarn' || b.mode === 'swing')) {
      ram.at ||= {};
      ram.at.x = b.mode === 'swingWarn' ? bx + m.ramX : X(r.x);
      ram.at.y = b.mode === 'swingWarn' ? m.ramY : r.y * S;
      ram.at.side = r.side;
      ram.out = 0;
    } else ram.out = (ram.out || 0) + dt;
    ram.g.visible = !!ram.at && ram.out < 1.1;
    show(ram.g.visible, ...ram.c);
    if (ram.g.visible) {
      const x = ram.at.x - ram.at.side * ram.out ** 2 * 16, y = ram.at.y + ram.out * 4;
      ram.g.position.set(x - 3.2, y, .3);
      ram.g.rotation.set(0, 0, PI / 2);
      for (let e = -1; e <= 1; e += 2) {
        span(ram.c[(e + 1) / 2], B.set(x + e * 2.5, y + .6, .3),
          link.set(bx + e * 2.5, (HOIST.swingLow + HOIST.rope) * S, .3));
      }
    }
    // the claw's shadow grows under it as it is raised, and stands still when the blow is certain
    const c = b.claw, warn = b.mode === 'punchWarn' ? clamp01((1 - b.t / TUNE.boss.punchWarn) * 1.5) : 0; shade.material.uniforms.k.value = 0.62 * warn; shade.visible = warn > 0.02; shade.position.x = X(c.x); shade.scale.set(3.4 - 0.9 * warn, 1, 3);
    if (b.mode !== lastMode) { if (b.mode === 'punch') { dust.burst(46, X(c.x), 0.3, 1, 8, ['#e8c49a', '#ffb060'], 1.3); } if (b.mode === 'hoist') dust.spray(120, bx, 1.5, 13, 7); if (b.mode === 'idle' && lastMode === 'sweep') dust.burst(40, bx, 1, 1.5, 8); }
    if (b.mode === 'hoist' && up > 0.001 && up < 0.4) for (let i = 0; i < 12; i++) dust.add({x: bx + (R() - 0.5) * 25, y: -0.6, z: R() * 2.4, vx: 0, vy: -1, g: 9, life: 1, w: 0.03 + R() * 0.03, l: 4, c: '#7fd6e6', hot: 1.1, floor: -sink - 0.4});
    if (b.mode === 'fallen') { const k = TUNE.boss.fall - b.crumble, w = clamp01((k - 1.7) / 1.3); wave.visible = k > 1.7 && w < 1; wave.material.uniforms.k.value = w; const e = 6 + 60 * (1 - (1 - w) ** 2); wave.position.set(bx, -112, -300); wave.scale.set(e, 1, e); } else wave.visible = false;
  }

  /* ---------- the way up and down ---------- */
  function lift(camera, b) {
    const up = b.phase === 3 ? b.aloft || 0 : 0; sink = HIGH * smooth(0, 1, clamp01(up / 0.42) ** 1.6 * 1); top3 = up > 0.44; const veil = smooth(0.24, 0.4, up) * (1 - smooth(0.5, 0.72, up)); land.position.y = -sink; W.canal.lower(sink); land.visible = !top3;
    far.visible = top3; if (top3) { const slide = (1 - up) * 0.55; far.quaternion.copy(camera.quaternion); far.position.copy(camera.position).add(A.set(0, 0, -640).applyQuaternion(camera.quaternion)).add(B.set((X(b.x) - camera.position.x) * 3, 640 * 0.38 * -slide + (camera.position.y - 10.3) * -3, 0).applyQuaternion(camera.quaternion)); }
    curtain.visible = veil > 0.002; curtain.material.uniforms.k.value = veil; curtain.material.uniforms.d.value = up * 14; curtain.position.set(camera.position.x, 4, -7);
    return up;
  }
  const NIGHT = {sun: new T.Color('#8fd2ff'), top: new T.Color('#7fa6f2'), low: new T.Color('#8a72c8'), fog: new T.Color('#414790'), dir: V(-0.5, 0.72, 0.48).normalize()};
  return {files: PHASE_FILES, dust, figures: [[crown, 9, 9], [saw, 0, 11], [spider, 0, 15]], get sink() { return sink; }, get high() { return top3; }, rig: {crown, saw, spider, deck, rafts, logs3, ram, reach, pose},
    // before everything else of the picture
    begin(camera, b) { return lift(camera, b); },
    light(n, b) { const k = b.phase === 3 ? smooth(0.2, 0.6, b.aloft || 0) : 0; if (!k) return; n.sun.lerp(NIGHT.sun, k); n.light.lerp(NIGHT.dir, k).normalize(); n.strength = lerp(n.strength, 3.4, k); n.hemi[0].lerp(NIGHT.top, k); n.hemi[1].lerp(NIGHT.low, k); n.power = lerp(n.power, 1.7, k); n.fog.lerp(NIGHT.fog, k); n.exposure = lerp(n.exposure, 1.05, k); },
    // floor under someone at x (px): the rafts bob
    floor(x) { if (!road.on || sink > 0 || boss.phase !== 2) return 0; const r = rafts.find(r => abs(X(x) - r.x) < PITCH / 2); return r ? r.up + Math.tan(r.tilt) * (X(x) - r.x) : 0; },
    // what poseCrane draws in part three: the truck alone, pushed aside
    truck(b) { if (b.phase !== 3 || !b.claw) return b; const t = b.mode === 'hoist' ? TUNE.boss.hoist - b.t : 9, dir = Math.sign(b.wasX - b.x) || 1, to = b.x + dir * 380, k = smooth(0.1, 1.1, t); const x = lerp(b.wasX, abs(b.wasX - b.x) > 380 ? b.wasX : to, k); return {...b, x, step: x, mode: 'idle', phase: 3, t: 9, doors: 0, open: false, arm: false, lift: 0, flash: 0}; },
    update(golem, b, now, dt) {
      now3 = now; dt = min(dt, 0.1); const two = b.phase === 2 && !!b.saw, three = b.phase === 3 && !!b.claw;
      if (two) showSaw(golem, b, now, dt); else { if (saw.root.visible || crown.root.visible) { show(false, saw.root, crown.root, embers, ...sawRopes); if (shoulder) { golem.J.slewR.position.copy(shoulder); golem.J.jibR.scale.z = 1; } life2 = {}; } if (golem.J.doorL.scale.x < 1) for (const k of ['doorL', 'doorR']) golem.J[k].scale.setScalar(1); }
      showRoad(b, dt, now);
      if (three) { showSpider(golem, b, now, dt); golem.J.house.scale.setScalar(0.0001); show(false, golem.big.root, golem.free.root, golem.timber, ...golem.ropes, golem.glow); golem.root.position.y -= sink; golem.coal.position.y -= sink; golem.root.visible = golem.coal.visible = !top3; for (const f of [spider]) behindRoad(f.behind.value); }
      else if (deck.root.visible) { golem.J.house.scale.setScalar(1); life3 = {}; key3.intensity = 0; show(false, deck.root, spider.root, high, shade, wave, ram.g, ...cables, ...slings, ...ram.c, ...logs3.flatMap(l => [l.g, ...l.c])); ram.at = null; }
      if (two) for (const f of [saw, crown]) behindRoad(f.behind.value); for (const f of [crown, saw, spider]) { f.flash.w = golem.flash.w; f.hurt.value = golem.hurt.value; } dust.step(dt); lastMode = b.mode;
    }};
}
