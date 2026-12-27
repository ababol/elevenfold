// The land of The Hanging Sawmill: a road of rafts over a lake, a bank with the town and its pines, kilns and wheels in the water behind, and the castle's round wall far away.
// Same shape as level 1's world.js: makeWorld() returns W with trees(), fell(), falls(), update() ... for core/view/view.js.
import {createLiquid} from '../water/canal-water.js';
import * as T from 'three';
import {X, S, rnd, lerp, clamp01, smooth} from './kit.js';
import {shared, solid, KINDS} from './mat.js';
import {split} from './parts.js';
import {M, still, many, relod} from './models.js';
import {loadMill} from './standins.js';
import {inside} from './inside.js';
import {tone} from './town.js';
import {AREA_GLSL, weigh} from './areas.js';

const lin = h => { const c = new T.Color(h); return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`; };
export const WATER = -0.46, BANK = -12.2, LAND = {from: -138, to: 326, water: WATER, cast: 4.9};
export const NATURE = [];
export const KILNS = [];
const own = {}, SMALL = ['small-a', 'small-b'], g = (k, o = {}) => ({url: `mill/${k}.glb`, joints: false, ...o});
// The firs of the pictures are blue and green, their rocks slate.
const VALLEY = {fir0: '#0b2f42', fir1: '#0c4a4e', fir2: '#0f635c', fir3: '#1a7c69', fir4: '#2b9b7c', fir5: '#57b089', shale0: '#2e3a58', shale1: '#3e4d74', shale2: '#53628c', shale3: '#1e2946', growth: '#4a7a62'};
export async function loadLand(onPart) {
  await Promise.all([loadMill({raft: g('raft'), 'raft-b': g('raft-b'), log: {url: 'mill/log.glb'}, kiln: g('bg-kiln', {kinds: {'glow*': 'lamp', glass: 'lamp'}}), wheel: g('bg-wheel'), pylon: g('bg-pylon'), rack: g('bg-rack'), 'way-in': g('way-in', {kinds: {'glow*': 'lamp'}}), spur: g('bg-spur', {tint: VALLEY}), 'pine-a': g('pine-a', {kinds: {leaf: 'leafy'}}), 'pine-b': g('pine-b', {kinds: {leaf: 'leafy'}}), 'pine-far': g('pine-far', {kinds: {leaf: 'leafy'}}), drift: g('drift'), 'small-a': {url: 'mill/small-a.glb'}, 'small-b': {url: 'mill/small-b.glb'}, rail: g('rail')}, onPart).then(() => { for (const k of SMALL) split(k, 'trunk', k + '-top', k + '-stump'); }), inside('mill/vault.glb', {near: 0.5, far: 0.84}).then(h => { own.hall = h; onPart?.(); })]);
  // Under the evening light Astra's dark pines and planks need a little more colour than in the studio, so that the way stays readable.
  const lift = (n, k, only) => { for (const g of [...M[n].solid, ...M[n].leaf]) { const c = g.attributes.color, q = g.attributes._kj; if (c.lifted) continue; c.lifted = true; for (let i = 0; i < c.count; i++) if (!only || only.includes(q.getX(i))) c.setXYZ(i, c.getX(i) * k[0], c.getY(i) * k[1], c.getZ(i) * k[2]); } };
  for (const n of ['pine-a', 'pine-b', 'small-a', 'small-b']) lift(n, [1.35, 1.55, 1.45]); lift('pine-far', [1.3, 1.45, 1.5]); for (const n of ['raft', 'raft-b']) lift(n, [1.5, 1.42, 1.35], [KINDS.findIndex(k => k[0] === 'wood')]);
}

/* ---------- shape of the ground: the bank behind the road. The road itself floats ---------- */
const wave = (x, z) => Math.sin(x * 0.17 + 1) * Math.cos(z * 0.21 + x * 0.05) + 0.5 * Math.sin(x * 0.31 + z * 0.24), shore = x => BANK + 0.7 * Math.sin(x * 0.23) + 0.5 * Math.sin(x * 0.61 + 2);
export const SPOUTS = []; // where a mill wheel turns in the water, in rules px, for the sound
export function groundAt(x, z) { return smooth(-3.4, -7, z) * (0.1 + 0.13 * wave(x, z)) - 0.03 - smooth(shore(x) + 0.9, shore(x) - 0.6, z) * 1.9; }

const GROUND = `${AREA_GLSL}float h21(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float inTown(float x){return smoothstep(uTownL-.05,uTownL+.05,x)*(1.-smoothstep(uTownR-.05,uTownR+.05,x));}
vec3 dt(float l,vec2 p){vec3 t=texture(uDetail,vec3(p,l)).rgb;return vec3(t.rg*2.-1.,t.b*2.);}
vec3 slab(vec2 p,vec2 size,float shift,out float gap){float r=floor(p.y/size.y);vec2 q=vec2(p.x/size.x+mod(r,2.)*shift,p.y/size.y);vec2 f=fract(q),id=floor(q);float e=min(min(f.x,1.-f.x)*size.x,min(f.y,1.-f.y)*size.y);gap=smoothstep(.012,.05,e+(vn(p*9.)-.5)*.02);return vec3(h21(id+3.),h21(id+9.),e);}
vec3 needles(vec2 p){float n=vn(p*.22)*.65+vn(p*.9+7.)*.35;vec3 c=mix(${lin('#2b4a50')},${lin('#3f6a5c')},smoothstep(.2,.8,n));c=mix(c,${lin('#8a6a4c')},smoothstep(.55,.85,vn(p*.31+31.))*.75);return mix(c,${lin('#c69a63')},smoothstep(.66,.9,vn(p*.7+3.)+.2*vn(p*5.))*.55);}
`;

// All the land hangs in one group, and the town with it (W.place, for core/view/view.js): it sinks when the boss lifts your raft.
export function makeWorld(stage3, sky) {
  const W = {}, scene = W.place = new T.Group(); stage3.add(sky.mesh, scene); tone();
  const inject = (m, tag, f) => { m.onBeforeCompile = s => { Object.assign(s.uniforms, shared); f(s); }; m.customProgramCacheKey = () => tag; return m; };
  /* ---------- the bank ---------- */
  const xs = [], zs = [-17, -14.6, -13.8, -13.2, -12.7, -12.2, -11.7, -11.2, -10.6, -9.6, -8.4, -7.2, -6, -4.9, -3.9, -3, -2.2, -1.7]; for (let x = LAND.from; x <= LAND.to; x += 1.3) xs.push(x);
  const gp = [], gi = []; for (const z of zs) for (const x of xs) gp.push(x, groundAt(x, z), z);
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) { /* column by column: a stretch of road is one run of the list */ const a = j * xs.length + i, b = a + xs.length; gi.push(a, b, a + 1, b, b + 1, a + 1); }
  const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(gp, 3)); gg.setIndex(gi); gg.computeVertexNormals();
  const ground = W.ground = new T.Mesh(gg, inject(new T.MeshStandardMaterial({roughness: 1, envMapIntensity: 0.55}), 'millground', s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nprecision highp sampler2DArray;uniform sampler2DArray uDetail;varying vec3 vW;uniform float uTime,uTownL,uTownR,uNight;vec3 gN;float gR;${GROUND}`).replace('#include <color_fragment>', `
      vec2 q=vW.xz;float it=inTown(q.x)*smoothstep(-9.6,-9.5,q.y),gap;vec3 g1=dt(9.,q*.4),p=slab(q.yx,vec2(3.1,.34),.41,gap),g2=dt(4.,vec2(q.y*.5+p.x*7.,q.x*.5));
      vec3 gc=needles(q)*mix(.74,1.14,g1.z*.5);gN=vec3(g1.xy*.6,0.);gR=.95;
      vec3 pl=mix(${lin('#3a2830')},mix(${lin('#7d5a50')},${lin('#a87e66')},p.x)*mix(.7,1.15,g2.z*.5),gap);gc=mix(gc,pl,it);gN=mix(gN,vec3(g2.xy*.7,0.),it);gR=mix(gR,.75,it);
      gc=mix(gc,${lin('#4a4660')}*mix(.7,1.2,vn(q*1.7+vW.y*3.)),smoothstep(-.12,-.3,vW.y)*(1.-it));gc*=mix(1.,.62,smoothstep(.5,.0,abs(q.y+1.95)));
      diffuseColor.rgb=gc;`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gR;').replace('#include <normal_fragment_maps>', 'normal=normalize(normal+(viewMatrix*vec4(-gN.x,0.,gN.y,0.)).xyz*.5);');
  })); ground.receiveShadow = true; ground.frustumCulled = false; ground.renderOrder = 2; ground.layers.set(1); scene.add(ground);
  W.lay = (x, r = 1e4) => { const n = xs.length - 1, one = (zs.length - 1) * 6; let a = 0, b = n; while (a < n - 1 && xs[a + 1] < x - r) a++; while (b > a + 1 && xs[b - 1] > x + r) b--; gg.setDrawRange(a * one, (b - a) * one); }; W.thick = W.graze = () => {}; // there is no meadow here
  // what view.js asks for and this land doesn't have
  W.grass = {geometry: {}}; W.water = {material: {uniforms: Object.fromEntries(['fogColor', 'deep', 'shallow', 'glint'].map(k => [k, {value: new T.Color()}]))}, getRenderTarget: () => ({setSize() {}})}; W.farMats = []; W.far = new T.Group();
  W.hall = own.hall; scene.add(W.hall.group); W.hall.group.userData.rear3 = true; /* the great vault stands wholly behind the road: core/view/backdrop.js */ shared.uMoss.value.set('#41685c');

  /* ---------- planting ---------- */
  const chunks = [], plant = (names, cx, o = {}) => { for (const [name, list] of Object.entries(names)) { if (!list.length) continue; const g = many(name, list, o.lod || 0, {shadow: o.shadow, solid: o.solid}); if (o.layer) g.traverse(m => m.layers.set(o.layer)); scene.add(g); chunks.push({g, x: cx, r: o.r || 90, wild: !!o.wild, fine: !!o.fine}); } }, put = (o, name, e) => (o[name] ||= []).push(e);
  const put2 = (o, name, x, z, s, k, sink = 0.1) => put(o, name, {x, z, y: groundAt(x, z) - sink, s, tall: 0.94 + rnd(k, 3) * 0.2, turn: rnd(k, 4) * 6.28});
  const road3 = W.arenaRoad = []; // the boss saws this stretch into rafts: view/phases.js
  for (let i = 0; i * 8 < LAND.to - LAND.from; i += 6) { const list = {}; for (let k = 0; k < 6; k++) put(list, (i + k) % 2 ? 'raft-b' : 'raft', {x: LAND.from + (i + k) * 8 + 4, y: 0, z: 0}); plant(list, LAND.from + i * 8 + 24, {r: 62, layer: 1, shadow: true}); if (LAND.from + i * 8 >= 246) road3.push(chunks.at(-1), chunks.at(-2)); } // the road
  { const list = {rail: []}; for (let x = 250; x < 306; x += 8) put(list, 'rail', {x: x + 4, y: 0, z: 0}); plant(list, 278, {r: 70, layer: 1}); road3.push(chunks.at(-1)); }
  // Free water and sky between groups of tall pines, as in the pictures: thick in the woods, a few at the edges elsewhere.
  const deepAt = x => weigh('deep', x), rails = x => weigh('rails', x);
  for (let cx = LAND.from; cx < LAND.to; cx += 24) {
    const near = {}, isle = {}, far = {}, floats = {}, wood = deepAt(cx + 12), open = rails(cx + 12);
    for (let i = 0; i < 6; i++) { const x = cx + (i + rnd(i, cx) * 0.9) * 4, group = 0.5 + 0.5 * Math.sin(x * 0.11 + 1.7) * Math.cos(x * 0.043); if (rnd(i, cx + 40) > (wood ? 0.8 : 0.52 * group) * (1 - 0.75 * open)) continue; put2(near, rnd(i, cx + 5) < 0.5 ? 'pine-a' : 'pine-b', x, -8.6 - rnd(i, cx + 1) * 2.6, 0.62 + rnd(i, cx + 2) * 0.42, i + cx); }
    // islands of pines in the lake, then the far shore
    for (let i = 0; i < 9; i++) { const x = cx + (i + rnd(i, cx + 10)) * 2.7, k = 0.5 + 0.5 * Math.sin(x * 0.052 + 0.6); if (k < 0.62) continue; put(isle, rnd(i, cx + 14) < 0.5 ? 'pine-a' : 'pine-b', {x, z: -33 - rnd(i, cx + 11) * 7, y: -0.4, s: 0.7 + rnd(i, cx + 12) * 0.5 * k, tall: 1.05, turn: rnd(i, cx + 13) * 6.28}); }
    for (let i = 0; i < 12; i++) put(far, 'pine-far', {x: cx + (i + rnd(i, cx + 20)) * 2, z: -56 - rnd(i, cx + 21) * 18, y: 0.4, s: 0.62 + rnd(i, cx + 22) * 0.6 + 0.25 * Math.sin(cx * 0.031 + i * 0.1), tall: 1.05, turn: rnd(i, cx + 23) * 6.28});
    plant(near, cx + 12, {shadow: true, r: 50, wild: true}); plant(isle, cx + 12, {r: 72}); plant(far, cx + 12, {r: 100});
  }
  // Shores of slate under the far pines and the islands
  { const mat = new T.MeshStandardMaterial({color: '#3c4a70', roughness: 1, flatShading: true}), hill = (z0, z1, high, at) => { const p = [], ix = [], n = Math.ceil((LAND.to - LAND.from + 160) / 3); for (let i = 0; i <= n; i++) { const x = LAND.from - 80 + i * 3, k = at(x), j = i - 16; [[z0 + rnd(j, 7) * 1.6, WATER - 0.4], [z0 - 1.6 - rnd(j, 8), k * high * (0.5 + 0.3 * rnd(j, 9))], [(z0 + z1) / 2, k * high * (0.85 + 0.3 * rnd(j, 10))], [z1, k * high]].forEach(([z, y]) => p.push(x + (rnd(j, z) - 0.5) * 1.5, k <= 0 ? -2 : y, z)); if (i) for (let j = 0; j < 3; j++) { const a = (i - 1) * 4 + j, b = i * 4 + j; ix.push(a, b, a + 1, a + 1, b, b + 1); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); const m = new T.Mesh(g, mat); m.frustumCulled = false; scene.add(m); };
    hill(-31.5, -42, 0.9, x => Math.max(0, Math.min(1, (0.5 + 0.5 * Math.sin(x * 0.052 + 0.6) - 0.56) * 6))); hill(-53, -78, 2.2, () => 1); }
  /* ---------- the lake: one mirror from the far shore to our side of the road ---------- */
  const canal = W.canal = createLiquid(T, {preset: 'silver', x: (LAND.from + LAND.to) / 2, length: LAND.to - LAND.from + 160, farZ: -56, nearZ: 34, y: WATER, own: false, most: [960, 640]}); canal.uniforms.style.value.x = 1.02; canal.uniforms.style.value.z = 0.8; canal.mesh.renderOrder = 1; canal.mesh.layers.set(1); scene.add(canal.mesh); W.mirror = (renderer, camera) => canal.mesh.visible && canal.mirror(renderer, stage3, camera);
  let drop = 1; W.wet = (dt, x) => { canal.update(dt); if ((drop -= dt) < 0) { drop = 0.8 + Math.random() * 1.6; canal.ripple(x + (Math.random() - 0.5) * 24, 3.6 + Math.random() * 5, 0.25 + Math.random() * 0.3); } for (const f of floats) { const t = shared.uTime.value; f.g.position.x = f.x + ((t * f.v + f.k * 40) % 40) - 20; f.g.position.y = WATER + 0.02 + 0.03 * Math.sin(t * 0.9 + f.k * 9); f.g.rotation.x = 0.06 * Math.sin(t * 0.7 + f.k * 5); f.g.visible = Math.abs(f.g.position.x - x) < 30; } };
  const floats = []; for (let x = LAND.from; x < LAND.to; x += 20) for (let i = 0; i < 2; i++) { const k = rnd(x, i + 90), g = still('drift'); g.rotation.y = (rnd(x, i + 91) - 0.5) * 0.7; g.scale.setScalar(0.85 + rnd(x, i + 92) * 0.35); g.position.set(x, WATER, i ? 6.9 + rnd(x, 93) * 2.4 : -17 - rnd(x, 94) * 9); scene.add(g); floats.push({g, x: x + 10 * k, k, v: 0.22 + 0.16 * rnd(x, i + 95)}); }
  /* ---------- landmarks: kilns on their piles, mill wheels, islands of slate ---------- */
  const marks = W.marks = [], mark = (name, x, z, o = {}) => { const g = still(name, 1, {shadow: false}); g.position.set(x, o.y ?? WATER + 0.3, z); g.rotation.y = o.turn || 0; g.scale.setScalar(o.s || 1); scene.add(g); marks.push({g, x, wild: !!o.wild}); return g; };
  own.kilns = KILNS; own.wheels = []; for (const [x, z, s, t] of [[-26, -21, 1.1, 0.25], [20, -23, 1.25, -0.2], [62, -20, 1.05, 0.3], [104, -22, 1.2, -0.25], [139, -20, 1, 0.2], [214, -19.5, 1.05, -0.3], [256, -22, 1.15, 0.35], [302, -23, 1.3, -0.35]]) { const m = mark('kiln', x, z, {s, turn: t, y: WATER + 1.6}); own.kilns.push({x, z, s}); const w = new T.Group(), q = still('wheel', 0, {shadow: false}); for (const o of q.children) o.position.y = -2.24; w.add(q); w.position.set(x + Math.cos(t) * 8.6 * s, WATER + 1.7, z + 0.6); w.rotation.y = t; w.scale.setScalar(1.15); scene.add(w); marks.push({g: w, x}); own.wheels.push(q); SPOUTS.push((x + 8.6 * s) * 20); }
  mark('way-in', -54.6, -0.6, {y: 0}); // the shed at the end of the stairs from the floor below: here Sella came in
  for (const [x, z, s, t] of [[-42, -26, 1.1, 0.4], [0, -28, 1, 1.1], [44, -29, 1.2, 0], [86, -27, 1.1, 2.4], [122, -29, 1.3, 0.6], [160, -28, 1.1, 1.8], [197, -29, 1.2, 0.2], [234, -28, 1.1, 2.9], [278, -34, 1.5, 0.1], [322, -26, 1.3, 1.3]]) mark('spur', x, z, {s, turn: t, y: WATER - 1.2});
  own.racks = many('rack', [[-70, -1.0], [89.5, 0.3], [95, -0.4], [113.5, 0.2], [119, -0.3], [146, 0.4], [204, 0.2], [222.5, -0.3]].map(([x, t]) => ({x, y: 0, z: -7.6, s: 1, turn: t * 0.3})), 0, {shadow: true}); scene.add(own.racks);
  // Smoke and sparks from the chimneys, crimson and amber leaves over the water
  const smoke = own.smoke = new T.InstancedMesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({transparent: true, depthWrite: false, uniforms: {uTime: shared.uTime, c: own.smokeCol = {value: new T.Color('#8f8fb4')}, w: own.fireCol = {value: new T.Color('#ffb066')}}, vertexShader: `uniform float uTime;varying vec2 u;varying float k,l;float r(float n){return fract(sin(n*91.7)*4375.5);}void main(){u=uv*2.-1.;float id=float(gl_InstanceID);vec3 at=instanceMatrix[3].xyz;l=fract(uTime*.045+r(id));k=r(id+3.);float s=mix(.7,4.6,l)*(.8+.5*k);vec3 c=at+vec3(l*l*5.+sin(uTime*.4+k*6.)*.5*l,l*9.5,0.);float a=k*6.28+uTime*.1*(k-.5);vec2 q=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy*s;vec4 m=viewMatrix*vec4(c,1.);m.xy+=q;gl_Position=projectionMatrix*m;}`, fragmentShader: 'uniform vec3 c,w;varying vec2 u;varying float k,l;void main(){float d=length(u)+.22*sin(u.x*5.+k*9.)*sin(u.y*4.+k*4.);float a=smoothstep(1.,.15,d)*smoothstep(0.,.08,l)*(1.-l)*.42;gl_FragColor=vec4(mix(w,c,smoothstep(0.,.3,l)),a);}'}), own.kilns.length * 8); smoke.frustumCulled = false; smoke.renderOrder = 4; { const D = new T.Object3D(); own.kilns.forEach((k, i) => { for (let j = 0; j < 8; j++) { D.position.set(k.x - 3.9 * k.s, WATER + 1.6 + 9.9 * k.s, k.z); D.updateMatrix(); smoke.setMatrixAt(i * 8 + j, D.matrix); } }); } scene.add(smoke);

  /* ---------- trees that can be cut stand along the road. Inside the town they move behind its wall ---------- */
  const D = new T.Object3D(), kindOf = o => SMALL[/teal|pink/.test(o.kind) ? 1 : 0], road = {}; for (const k of SMALL.flatMap(k => [k, k + '-stump'])) { road[k] = many(k, [], 0, {max: 90, shadow: true, wide: true}); scene.add(road[k]); }
  const sizeOf = i => 0.9 + rnd(i, 61) * 0.22, treeZ = (x, r) => (x > ARENA ? -6.6 : -3.4) - r * 2.6;
  let grown = {}, stood = [0, 1e4]; W.trees = (list, hidden) => { grown = {}; list.forEach((o, i) => { const k = kindOf(o) + (o.cut ? '-stump' : ''), inn = hidden(o.x), r = rnd(i, 60); if (o.cut && inn) return; if (inn) return; D.position.set(X(o.x), 0, treeZ(o.x, r)); D.position.y = groundAt(D.position.x, D.position.z) - 0.08; D.rotation.set(0, r * 6.28, 0); D.scale.setScalar(sizeOf(i)); D.updateMatrix(); (grown[k] ||= []).push([D.position.x, D.matrix.clone()]); }); W.stand(); };
  W.stand = (x = stood[0], r = stood[1]) => { stood = [x, r]; for (const k in road) { let n = 0; for (const [at, matrix] of grown[k] || []) if (Math.abs(at - x) < r) { for (const m of road[k].children) m.setMatrixAt(n, matrix); n++; } for (const m of road[k].children) { m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; } } }; // only the trees in the picture
  // A cut tree tips over its stump; its branches carry it, so the trunk comes to rest above the ground and then settles.
  const falling = []; W.fell = (o, i, side) => { const k = kindOf(o) + '-top', g = new T.Group(), m = still(k), r = rnd(i, 60), z = treeZ(o.x, r), s = sizeOf(i); m.rotation.y = r * 6.28; g.add(m); g.position.set(X(o.x), groundAt(X(o.x), z) - 0.08 + M[k].pivot[1] * s, z); g.scale.setScalar(s); scene.add(g); falling.push({g, t: 0, side, y: g.position.y}); };
  W.falls = dt => { for (const f of [...falling]) { f.t += dt; const k = clamp01(f.t / 1.1), hop = f.t > 1.1 ? 0.06 * Math.exp(-(f.t - 1.1) * 5) * Math.abs(Math.sin((f.t - 1.1) * 13)) : 0; f.g.rotation.z = -f.side * (1.06 * k ** 3 - hop); f.g.position.y = f.y + 0.3 * k ** 4 - Math.max(0, f.t - 1.9) * 1.5; if (f.t > 3.8) { scene.remove(f.g); falling.splice(falling.indexOf(f), 1); } } };

  /* ---------- the air: thin haze over the lake, leaves and sparks that drift by ---------- */
  const NOISE = 'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}';
  const mistU = {color: {value: new T.Color('#8a94c8')}}, sheets = [[-30.5, 3.4, 0.30, 0.03], [-50, 6, 0.4, 0.02]].map(([z, high, a, v]) => { const m = new T.Mesh(new T.PlaneGeometry(190, high), new T.ShaderMaterial({transparent: true, depthWrite: false, uniforms: {uTime: shared.uTime, c: mistU.color, a: {value: a}, v: {value: v}}, vertexShader: 'varying vec2 u;varying vec3 w;void main(){u=uv;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}', fragmentShader: `uniform float uTime,a,v;uniform vec3 c;varying vec2 u;varying vec3 w;${NOISE}void main(){vec2 p=vec2(w.x*.1-uTime*v*3.,w.y*.4+w.z);float k=n(p)*.6+n(p*2.3+4.)*.4;gl_FragColor=vec4(c,min(.8,a*smoothstep(.2,.8,k+.2)*pow(max(0.,1.-u.y),1.4)*2.));}`})); m.position.set(0, high / 2 + WATER, z); m.renderOrder = 3; m.layers.set(1); m.frustumCulled = false; scene.add(m); return m; });
  W.air = (x, dir, day, fog) => { for (const m of sheets) m.position.x = x; mistU.color.value.set('#a3a6cc').lerp(fog, 0.6); own.smokeCol.value.set('#a6a0ba').lerp(fog, 0.55); for (const q of own.wheels) q.rotation.z = -shared.uTime.value * 0.35; };
  { const N = 70, geo = new T.InstancedBufferGeometry(), leafy = new T.OctahedronGeometry(1); geo.setAttribute('position', leafy.attributes.position); geo.setAttribute('normal', leafy.attributes.normal); geo.instanceCount = N; const at = new Float32Array(N * 4), col = new Float32Array(N * 3), C = new T.Color(); for (let i = 0; i < N; i++) { at.set([rnd(i, 1) * 50, rnd(i, 2) * 10, -13 + rnd(i, 3) * 19, rnd(i, 4)], i * 4); C.set(['#e0402f', '#f07a48', '#ffbf48', '#b02a50', '#ffd58a'][i % 5]).toArray(col, i * 3); } geo.setAttribute('at', new T.InstancedBufferAttribute(at, 4)); geo.setAttribute('col', new T.InstancedBufferAttribute(col, 3));
    W.motes = new T.Mesh(geo, new T.ShaderMaterial({uniforms: {uTime: shared.uTime, uCam: shared.uCam, uNight: shared.uNight, high: {value: 720}}, vertexShader: 'attribute vec4 at;attribute vec3 col;uniform float uTime,uCam,uNight;varying vec3 c;void main(){float k=at.w,t=uTime;vec3 p=at.xyz;p.x=mod(p.x+t*(.5+.5*k)-uCam+25.,50.)-25.+uCam+sin(t*.8+k*9.)*.4;p.y=mod(p.y-t*(.25+.3*k),10.)-.3;float a=t*(1.+k*2.)+k*20.,b=t*(.7+k)+k*7.;vec3 q=position*vec3(.10,.018,.055)*(.8+k*.5);q.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*q.xy;q.yz=mat2(cos(b),sin(b),-sin(b),cos(b))*q.yz;c=col*(.55+.45*abs(sin(a+b)))*mix(1.05,.55,uNight);gl_Position=projectionMatrix*viewMatrix*vec4(p+q,1.);}', fragmentShader: 'varying vec3 c;void main(){gl_FragColor=vec4(c,1.);}'})); W.motes.frustumCulled = false; W.motes.layers.set(1); scene.add(W.motes); }

  W.castle = new T.Group(); W.castle.userData = {haze: {value: new T.Color()}, hazeAmount: {value: 0}, first: {value: 0}, relod() {}}; // no floating castle: we are inside it
  W.update = (x, hidden, near = 1, coarse = 0, behind = 0) => {
    for (const c of chunks) { const d = Math.abs(c.x - x); c.g.visible = d < (c.fine ? c.r * near * (1 + behind * 0.5) : c.r) && !(c.wild && hidden(c.x)) && !c.away; }
    for (const m of marks) { const d = Math.abs(m.x - x); m.g.visible = d < 90 && !(m.wild && hidden(m.x));  }
  };
  return W;
}
