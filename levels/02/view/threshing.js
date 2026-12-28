// The Great Threshing, how it looks: Old Barley's fight once the stone floor has torn itself loose (rules/threshing.js, rules/threshing-fight.js).
// The stone, the fighters and the camera stay where they are; the whole plain hangs on a turntable, sinks below the stone and turns round it.
import * as T from 'three';
import {ownLamp} from './own-lamps.js';
import {X, Y, S, rnd, lerp, clamp01, smooth} from './kit.js';
import {PHONE, shared, solid} from './mat.js';
import {still, figure, many, M} from './models.js';
import {loadGlb, split} from './glb.js';
import {flat, prepare} from './flat.js';
import {makeChange, makeEnding, settlePlain} from './change.js';
import {rein} from './foes.js';
import {poseRoller, poseGiant} from './crazy/crazy-moves.js'; // by Astra
const MIDDLE = -16, DROP = 6, CLEAR = 27, UP = new T.Vector3(0, 1, 0), v = new T.Vector3(), m4 = new T.Matrix4(), c1 = new T.Color();
const hidden = o => { o.visible = false; };
// How the storm of part 3 colours the hour (from Astra's pictures).
const STORM = {top: '#21172c', mid: '#281932', low: '#8f4038', cloud: '#603344', sunC: '#ffce8f', sun: 4.5, dir: new T.Vector3(-0.81, 0.46, -0.38).normalize(), above: '#ffddd6', below: '#ec936d', power: 1.37, fog: '#382238', wall: '#271c37', near: 61, far: 124};

export async function loadThreshing() {
  const look = {kinds: {'glow*': 'ember', '*': 'enamel'}};
  await loadGlb({'l2-disc': {url: 'plain/threshing-disc.glb', kinds: {'metal*': 'iron', '*': 'stone'}}, roller: {url: 'plain/barley-roller.glb', ...look}, giant: {url: 'plain/barley-giant.glb', loose: 0.16 /* he never comes nearer than 28 m */, ...look}});
  prepare(M.roller); prepare(M.giant);
}

// fixed: things of the world that do not turn (the sky, the castle's wall, dust in the air).
export function makeThreshing({scene, halo, W, land, fixed, sun, sky, sky3, screen, camera, lights}) {
  /* ---------- the plain on its turntable ---------- */
  const table = new T.Group(); table.name = 'plain'; scene.add(table); for (const o of land) if (!o.isLight && !fixed.has(o) && o.parent === scene) table.add(o);
  const brook = new T.Mesh(new T.PlaneGeometry(1100, 4).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({color: '#2f8f92', roughness: 0.18, metalness: 0.35})); brook.position.set(175, -0.7, 6.5); brook.visible = false; brook.layers.set(1); table.add(brook);
  const field = W.roundField(MIDDLE); field.visible = false; table.add(field);
  // The side of the plain that nobody sees in the rest of the level: it lies behind the camera until the plain turns.
  const front = new T.Group(); front.visible = false; table.add(front); let planted = null; const things = [];
  const set = (name, angle, r, o = {}) => { const g = still(name, 0, {solid: skin()}); g.position.set(Math.sin(angle) * r, -0.3, MIDDLE + Math.cos(angle) * r); g.rotation.y = o.turn ?? angle + Math.PI + (rnd(r, angle) - 0.5) * 0.5; g.scale.setScalar(o.s || 1); front.add(g); return g; };
  let both = null; const skin = () => both ||= solid({tag: 'own', side: T.DoubleSide});
  function plant() {
    if (planted) return; planted = true;
    for (const [n, a, r, s] of [['l2-mill', -0.9, 92, 0.95], ['l2-mill', 0.75, 104, 1], ['l2-mill-small', 0.1, 74, 1.1], ['l2-mill-small', -0.42, 66, 1.1], ['l2-mill-small', 1.15, 70, 1.1], ['l2-tent', -0.2, 48, 1], ['l2-tent-small', 0.42, 45, 1], ['l2-tent', 0.92, 50, 1], ['l2-tent-small', -1.02, 47, 1], ['l2-cart', 0.2, 41, 1], ['l2-cart', -0.6, 42, 1], ['l2-sheaf', 0.27, 40, 1], ['l2-sheaf', 0.3, 42, 1], ['l2-sheaf', -0.64, 40, 1], ['l2-sheaf', 0.8, 41, 1]]) set(n, a, r, {s});
    for (let i = 0; i < 15; i++) set(i % 3 === 1 ? 'l2-tree-b' : 'l2-tree-a', -1.25 + i * 0.178, 40 + rnd(i, 81) * 42, {s: 0.95 + rnd(i, 3) * 0.35, turn: rnd(i, 4) * 6.28}); for (let i = 0; i < 9; i++) set(i % 2 ? 'l2-bins-a' : 'l2-bins-b', -1.2 + i * 0.3, 128 + rnd(i, 82) * 30, {s: 0.9 + rnd(i, 3) * 0.4});
    // Where each thing of the plain stands, in metres from the middle of the level's own ground. Flat things may lie anywhere, high ones never in front of the stone.
    for (const o of table.children) { if ([W.ground, W.grass, W.water, W.canal.mesh, brook, field, front].includes(o)) continue; const one = o.children[0]; let at = null;
      if (o.position.lengthSq() > 0) at = o.position.clone(); else if (one?.isInstancedMesh && one.count === 1) { one.getMatrixAt(0, m4); at = new T.Vector3().setFromMatrixPosition(m4); } if (!at) continue;
      const low = ['l2-road-plank', 'l2-road-stone', 'l2-road-mix', 'l2-channel', 'l2-channel-bridge'].includes(o.userData.model); things.push({o, at, low, tree: o.userData.model?.startsWith('l2-tree'), y: o.position.y}); }
    for (const o of front.children) things.push({o, at: o.position, low: false, mine: true});
  }
  // Seen from the stone: is this place free for something high? Called with places on the turned plain.
  const stands = (x, z, low) => { const r = Math.hypot(x, z - MIDDLE); return low ? r < 95 : r > CLEAR && !(z > 8); };
  function sort(fx) { // every picture while the plain turns
    const co = Math.cos(stage.turn), si = Math.sin(stage.turn), away = stage.lift > 0.02;
    for (const t of things) { const ax = t.mine ? t.at.x : t.at.x - fx, az = t.at.z - MIDDLE, x = ax * co + az * si, z = -ax * si + az * co + MIDDLE; t.o.visible = away ? Math.hypot(ax, az) < 210 && stands(x, z, t.low) : !t.mine && Math.abs(ax) < 120; }
  }
  /* ---------- the stone ---------- */
  const ending = makeEnding(scene, halo);
  let change, disc = null, cogs = null, roller = null, old = null, giant = null, straps = null, eyeLight = null; // old: the bull he is while he has burst out of the wheel
  const build = () => {
    if (disc) return; const part = split('l2-disc', 'cogs'); disc = still('l2-disc', 0, {solid: skin()}); cogs = new T.Mesh(part.geometry, skin()); cogs.position.fromArray(part.at); cogs.castShadow = cogs.receiveShadow = true; disc.add(cogs); disc.traverse(o => o.layers.enable(1)); disc.visible = false; scene.add(disc);
    // Light stone beyond the carpet separates the small defenders from
    // the floor. Keep the red lane, metal, vertical faces and actors intact.
    if(W.fieldAir)for(const m of disc.children)if(m.name==='solid'){
      const {normal,position,color}=m.geometry.attributes;
      for(let i=0;i<position.count;i++){
        const r=color.getX(i),g=color.getY(i),b=color.getZ(i);
        if(normal.getY(i)<.6||position.getY(i)<-.15||g<r*.29)continue;
        const back=-position.getZ(i);
        const dust=PHONE?4.05*smooth(-1.,1.3,back):smooth(1.1,3.8,back);
        color.setXYZ(i,r*(1+.42*dust),g*(1+.465*dust),b*(1+(PHONE?.78:.51)*dust));
      }
      color.needsUpdate=true;
    }
    const body = name => { const f = flat(figure(name), M[name].solid); f.root.visible = false; scene.add(f.root); return f; };
    roller = body('roller'); old = body('barley'); old.root.scale.setScalar(0.8); giant = body('giant'); { const far = giant.meshes[0].geometry.userData.far; if (far) for (const hull of giant.look.hulls) { far.setAttribute('_sn', giant.meshes[0].geometry.attributes._sn); hull[0].geometry = far; hull[2] = true; } } /* phones: the line round him in fewer triangles; hull[2]: it keeps its own shape (ink.js) */ straps = [0, 1].map(() => { const r = rein(0.55); r.visible = false; scene.add(r); return r; }); eyeLight = ownLamp('#38a8ff', 14); eyeLight.layers.enable(1); scene.add(eyeLight);
    change = makeChange(old, roller, giant, straps, eyeLight);
  };
  /* ---------- the storm of straw ---------- */
  const COUNT = 1300, straw = (() => { const g = new T.InstancedBufferGeometry(), o = new T.OctahedronGeometry(); if (PHONE) { g.setAttribute('position', new T.Float32BufferAttribute([1, 0, 0, 0, 1, 0, 0, -1, 0, -1, 0, 0], 3)); g.setIndex([0, 1, 2, 2, 1, 3]); } /* a straw is a point or two wide there: only its outline */ else g.setAttribute('position', o.attributes.position); g.setAttribute('seed', new T.InstancedBufferAttribute(new Float32Array(COUNT * 4).map((_, i) => rnd(i, 91)), 4)); g.instanceCount = COUNT;
    const m = new T.Mesh(g, new T.ShaderMaterial({side: PHONE ? T.DoubleSide : T.FrontSide, uniforms: {uTime: shared.uTime, k: {value: 0}, burst: {value: 0}}, vertexShader: `uniform float uTime,k,burst;attribute vec4 seed;varying vec3 c;
      vec3 way(float t){float a=t*14.8-1.56-uTime*1.7,r=25.+2.*cos(6.*t)+5.*t;return vec3(sin(a)*r,-6.+t*34.,-21.+cos(a)*14.-6.*t);}
      void main(){float t=fract(seed.x+uTime*.035);vec3 q=way(t),d=normalize(way(t+.004)-q+vec3(.0001));float w=.36+seed.y*seed.y*seed.y*2.6;q+=(vec3(seed.y,seed.z,seed.w)-.5)*w*vec3(3.,2.,3.);
        q=mix(q,vec3((seed.y-.5)*62.,34.*fract(seed.x-uTime*(.07+.05*seed.w)),-34.+seed.z*36.),burst); float near=step(-23.,q.z),s=(.32+.9*seed.w*seed.w)*mix(.9,1.25,near)*smoothstep(0.,.06,t)*smoothstep(1.,.9,t)*step(seed.z,k*1.02);
        if(q.z>-17.&&abs(q.x)<12.5&&q.y>4.&&burst<.5)s=0.; vec3 side=normalize(cross(d,vec3(0.,0.,1.))+vec3(0.,.0001,0.));vec3 p=q+d*position.x*s+side*position.y*(.035+.03*s)+cross(d,side)*position.z*.036;
        float i=fract(seed.y*37.);c=mix(vec3(1.,.55,.13),i<.33?vec3(.80,.25,.04):vec3(1.,.72,.30),step(.3,i))*mix(mix(.5,.86,near),1.3,burst);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`, fragmentShader: 'varying vec3 c;void main(){gl_FragColor=vec4(c,1.);}'})); m.frustumCulled = false; m.visible = false; m.layers.set(1); scene.add(m); return m; })();
  const glow = (() => { const g = new T.PlaneGeometry(130, 26, 50, 22), p = g.attributes.position, rgb = []; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i) - 0.6 * Math.sin(x * 0.41) - 0.28 * Math.sin(x * 0.87), a = Math.max(0, 1 - (x / 64) ** 2) ** 2, q = a * (Math.exp(-0.4 * y * y) * 0.8 + 0.46 * Math.exp(-0.038 * y * y)) * Math.max(0, 1 - (p.getY(i) / 13) ** 2); rgb.push(q * 1.64, q * 0.29, q * 0.024); } g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3)); const m = new T.Mesh(g, new T.MeshBasicMaterial({vertexColors: true, transparent: true, depthWrite: false, fog: false, blending: T.AdditiveBlending})); m.visible = false; m.layers.set(1); scene.add(m); return m; })();
  const funnel = new T.Mesh(new T.CylinderGeometry(33, 7, 43, 48, 1, true), new T.MeshBasicMaterial({color: '#1d1028', transparent: true, opacity: 0, depthWrite: false, fog: false, side: T.BackSide})); funnel.visible = false; funnel.layers.set(1); scene.add(funnel);

  // His two reins: from his head down to the planks, tight to the arrow that holds one, or loose in the wind.
  const line = new T.CatmullRomCurve3([]), at = (x, y, z) => new T.Vector3(x, y, z);
  function bridle(facts, b, time, big) {
    const low = ['dizzy', 'bowed', 'kneel'].includes(b.mode), gone = facts.loose > 0.02 || b.mode === 'fallen';
    straps.forEach((r, i) => { r.visible = !gone; if (gone) return; const side = i ? 1 : -1, near = [facts.reinL, facts.reinR].sort((a, c) => a.x - c.x)[i], a = at(near.x, near.y, near.z), held = b.reins?.[i]; // 0 hangs on the left of the picture, 1 on the right
      r.material.emissive.set('#ff2a12'); r.material.emissiveIntensity = low && !held ? 0.6 + 0.25 * Math.sin(time * 6) : 0.25;
      if (held) { const x = X(held.x); r.bend(t => [lerp(a.x, x, t), lerp(a.y, 0.07, t) - Math.sin(t * Math.PI) * 0.2, lerp(a.z, 0.15, t), 0.2]); return; }
      const x = X(b.x), way = big || !travel ? side : -travel; line.points = low ? big ? [a, at(lerp(a.x, X(stage.x) + side * 6.4, 0.45), a.y * 0.45, lerp(a.z, 0, 0.6)), at(X(stage.x) + side * 5, 0.12, 0.3), at(X(stage.x) + side * 6.9, 0.07, 0.2), at(X(stage.x) + side * 9.3, 0.07, 0)] : [a, at(lerp(a.x, x + side * 3, 0.5), a.y * 0.35, a.z * 0.6 + 0.3), at(x + side * 3.4, 0.09, 0.7), at(x + side * 5.6, 0.06, 0.5), at(x + side * 8, 0.06, 0.4)]
        : big ? [a, at(a.x + side * 0.3, a.y - 2.7, a.z + 0.9), at(a.x + side * 0.93, a.y - 5.2, a.z + 1.2), at(a.x + side * 2.1, a.y - 6.6, a.z + 1), at(a.x + side * 4.6, a.y - 7.2, a.z - 0.8)] : [a, at(a.x + way * 1.4, a.y + 0.2, a.z + 0.2), at(a.x + way * 3.4, a.y * 0.8 + side * 0.3, a.z), at(a.x + way * 5.4, Math.max(0.5, a.y * 0.7) + side * 0.3, a.z - 0.3), at(a.x + way * 7.2, Math.max(0.4, a.y * 0.5) + side * 0.2, a.z - 0.7)];
      for (const q of line.points) q.y = Math.max(0.06, q.y); line.updateArcLengths(); r.bend(t => { const q = line.getPoint(t); return [q.x, Math.max(0.05, q.y + Math.sin(t * 9 - time * 7) * (low ? 0.02 : 0.09) * t), q.z + Math.sin(t * 7 - time * 5) * 0.12 * t, Math.sin(t * 6 - time * 4) * 0.35 * t]; }); });
  }
  // Straw and dust that his body throws up. where: metres
  const puff = (q, n, speed, colours = ['#ffd766', '#fff3c0', '#e4b575']) => { const from = bits.length; burst(q.x / S, 312 - q.y / S, colours, n, speed); for (const o of bits.slice(from)) o.z = q.z + (Math.random() - 0.5) * 2; };
  let dusty = 0, x0 = 0, travel = 0;

  let mists = null, was = false; const shadow = {...pick(sun.shadow.camera)}; function pick(c) { return {left: c.left, right: c.right, top: c.top, bottom: c.bottom, far: c.far}; }
  const T3 = {
    field: turn => field.userData.turn(turn), get figures() { return [roller, old, giant].filter(Boolean); },
    keeps: (x, z) => { if (!stage.on || stage.lift <= 0.02) return true; const ax = x - X(stage.x), az = z - MIDDLE, co = Math.cos(stage.turn), si = Math.sin(stage.turn); return stands(ax * co + az * si, -ax * si + az * co + MIDDLE, false); }, // for the trees one can cut
    // Before anything else is drawn. Returns true while the stone is loose.
    set(dt) {
      if (!stage.on) { if (was) { was = false; settlePlain(W,field,things,0); table.position.set(0, 0, 0); table.rotation.y = 0; brook.visible = field.visible = front.visible = straw.visible = glow.visible = funnel.visible = false; if (disc) { for (const o of [disc, roller.root, old.root, giant.root, ...straps]) hidden(o); eyeLight.intensity = 0; } W.grass.visible = true; Object.assign(sun.shadow.camera, shadow); sun.shadow.camera.updateProjectionMatrix(); for (const o of mists || []) o.visible = true; return 'over'; } return false; }
      if (!M.giant) return false; plant(); build(); was = true; const fx = X(stage.x), loose = stage.lift > 0.02; shared.uStageX.value = fx;
      table.rotation.y = stage.turn; table.position.set(fx, 0, MIDDLE).sub(v.set(fx, 0, MIDDLE).applyAxisAngle(UP, stage.turn)); table.position.y = -DROP * stage.lift;
      front.position.x = fx; field.position.x = 0; front.visible = loose; field.visible = loose; W.grass.visible = !loose; disc.visible = loose; disc.position.set(fx, boss.mode === 'burst' ? 0.03 - 0.58 * smooth(2.9, 3.56, 4 - boss.t) : loose ? 0.03 : 0, 0); cogs.rotation.y -= stage.spin * 3 * dt; sort(fx); settlePlain(W,field,things,fx);
      Object.assign(sun.shadow.camera, loose ? {left: -40, right: 40, top: 34, bottom: -32, far: 170} : shadow); sun.shadow.camera.updateProjectionMatrix();
      return true;
    },
    // After the level has shown its own things and the light is set.
    late(dt, time) {
      if (!was) return; const fx = X(stage.x), k = stage.storm, end = boss.mode === 'burst' ? smooth(0, 0.8, 4 - boss.t) : 0, loose = stage.lift > 0.02; if (loose) { W.canal.mesh.visible = W.water.visible = false; brook.visible = true; } else brook.visible = false;
      mists ||= (() => { const l = []; scene.traverse(o => { if (o.isMesh && o.material.uniforms?.c && o.geometry.parameters?.width > 20) l.push(o); }); return l; })(); for (const o of mists) o.visible = !loose;
      straw.visible = k > 0.01; straw.position.x = glow.position.x = funnel.position.x = fx; straw.material.uniforms.k.value = k; straw.material.uniforms.burst.value = end;
      glow.visible = funnel.visible = k > 0.01; glow.position.set(fx, 5.4, -58); glow.material.color.setScalar(k); funnel.position.y = 13; funnel.position.z = -57; funnel.material.opacity = 0.32 * k;
      if (k > 0.001) { const u = sky3.u, n = sky3.now, mix = (a, b) => a.lerp(c1.set(b), k); for (const [w, h] of [[u.top, STORM.top], [u.mid, STORM.mid], [u.low, STORM.low], [u.cloud, STORM.cloud], [u.sunC, STORM.sunC]]) mix(w.value, h);
        mix(sun.color, STORM.sunC); sun.intensity = lerp(sun.intensity, STORM.sun, k); shared.uSunCol.value.lerp(c1.set(STORM.sunC).multiplyScalar(STORM.sun * 0.3), k); mix(sky.color, STORM.above); mix(sky.groundColor, STORM.below); sky.intensity = lerp(sky.intensity, STORM.power, k); mix(scene.fog.color, STORM.fog); mix(n.fog, STORM.fog); scene.fog.near = lerp(scene.fog.near, STORM.near, k); scene.fog.far = lerp(scene.fog.far, STORM.far, k);
        shared.uSunDir.value.lerp(STORM.dir, k).normalize(); const d = shared.uSunDir.value; u.sunD.value.set(d.x, d.y, -Math.abs(d.z)).normalize(); W.around(camera, n, 1); mix(W.vault.haze.value, STORM.wall); }
      sun.target.position.set(fx, 0, -10); sun.position.copy(sun.target.position).addScaledVector(shared.uSunDir.value, 80);
      lights()[3].position.set(X(p.x) + 1, 2.2, 1.4); lights()[3].color.set('#ffdaae'); lights()[3].intensity = lerp(lights()[3].intensity, 8, k); lights()[3].distance = 5;
    },
    // He himself, as roller or giant.
    boss(dt, time, behind, bull) {
      if (bull && M.giant && !disc) build();
      const b = boss, exit = ending(b, giant, straps, eyeLight);
      if (change && change(b, bull, behind, was, time)) { x0 = boss.x; travel = 0; return true; }
      if (exit) { if (roller) roller.root.visible = old.root.visible = false; return true; }
      if (!was) return !!stage.after; if (b.mode === 'fallen') return true;
      const wheel = b.phase === 2, big = b.phase === 3; let facts = null; giant.root.visible = big; if (!wheel) roller.root.visible = old.root.visible = false;
      const went = b.x - x0; x0 = b.x; if (Math.abs(went) > 0.01) travel = Math.sign(went); else if (b.mode === 'idle') travel = 0;
      if (wheel) { roller.root.position.y = (b.up || 0) * S; poseRoller(roller, b, stage, dt, time, old); facts = roller.facts; for (const g of [roller, old]) { if (b.mode !== 'ride') behind(g.behind.value); else g.behind.value.set(1, 0); g.flash.w = b.flash > 0 ? 0.5 : 0; g.hurt.value = bossHurt(); } for (const n of ['plate0', 'plate1']) old.J[n].scale.setScalar(0.0001);
        if (facts.dust > 0.5 && dusty <= 0.5) puff(facts.dustAt, 26, 190, ['#fff7cc', '#e4b575', '#a98a5c']); dusty = facts.dust; }
      if (big) { giant.root.position.set(X(stage.x), 0, MIDDLE); giant.hurt.value = bossHurt(); poseGiant(giant, b, stage, dt, time, p); giant.flash.w = b.flash > 0 ? 0.5 : 0; if (!wheel) facts = giant.facts; for (const q of giant.facts.bursts) if (Math.random() < dt * 24 * q.k) puff(q, Math.round(5 + q.size * 1.6), 90 + q.size * 26);
        if (b.mode === 'breath' && Math.random() < dt * 45) { const from = bits.length; puff(giant.facts.mouth, 5, 60); for (const o of bits.slice(from)) { o.vx = b.blow * (260 + Math.random() * 260); o.vy = 40 + Math.random() * 120; o.vz = 4 + Math.random() * 5; } } } // the wind he blows is full of straw
      bridle(facts, b, time, !wheel); eyeLight.position.set(facts.eye.x, facts.eye.y, facts.eye.z + 1.3); eyeLight.intensity = 10 * (1 - (facts.loose || 0)); T3.facts = facts;
      return true;
    },
  };
  return T3;
}
