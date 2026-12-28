// The land of Cormorant Night: a road of moored boats on a black canal, the quay behind it with houses, willows and bamboo, basins with red bridges, lanterns, and the castle's round wall far behind.
// Same shape as the garden's (levels/01/view/world.js): makeWorld() returns W with trees(), fell(), falls(), update() ... for core/view/view.js.
import {createLiquid} from '../water/canal-water.js';
import * as T from 'three';
import {makeFestival} from './festival.js';
import {X, S, rnd, lerp, clamp01, smooth} from './kit.js';
import {shared, FINE, PHONE} from './mat.js';
import {split} from './parts.js';
import {M, still, many, relod} from './models.js';
import {loadGlb} from './glb.js';
import {inside} from './inside.js';
import {makeSparks} from './sparks.js';
import {createBambooFall} from '../fishing/bamboo-fall.js';
import {AREA_GLSL, LOOK, weigh} from './areas.js';

// The trial is desktop only. Keep the level's normal monster loading order.
const grass = !PHONE && /^[abc]$/.test(new URLSearchParams(location.search).get('grass'))
  ? await import('./grass.js') : null;
if (grass) await grass.loadGrass();

const lin = h => { const c = new T.Color(h); return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`; }, C = LOOK;
export const LAND = {from: -138, to: 340, water: -0.9, bank: 1.45, soil: 0.39}, EDGE = -2.0, BED = -2.6; // bank: where those who fish stand, at the front of the boats. soil: how high the farm's bed lies. EDGE: where the quay ends and the water begins, behind the boats
export const NATURE = [];
const own = {}, FIXED = {joints: false}, TREES = ['bamboo-a', 'bamboo-b'];
export async function loadLand(onPart) {
  const lods = async (name, n, o = FIXED) => { await loadGlb(Object.fromEntries(Array.from({length: n}, (_, i) => [name + (i ? '.' + i : ''), {url: `fishing/${name}${i ? '.' + i : ''}.glb`, ...o}])), '', onPart); for (let i = 1; i < n; i++) M[name].solid[i] = M[`${name}.${i}`].solid[0]; };
  await Promise.all([...['boat-a', 'boat-b', 'front-a', 'front-b', 'front-c', 'lantern-boat'].map(k => lods(k, 2)), lods('bridge', 3), lods('willow', 3, {joints: false}), ...['gang', 'fire-basket', 'quay', 'perch', 'iris', 'reed', 'lily', 'net-rack', 'fish-traps', 'way-in'].map(k => loadGlb({[k]: {url: `fishing/${k}.glb`, ...FIXED}}, '', onPart).catch(() => console.info('no model yet', k))), loadGlb(Object.fromEntries(TREES.map(k => [k, {url: `fishing/${k}.glb`}])), '', onPart).then(() => { for (const k of TREES) split(k, 'trunk', k + '-top', k + '-stump'); }), inside('fishing/vault.glb', {near: 0.42, far: 0.8}).then(h => { own.hall = h; onPart?.(); })]);
}

/* ---------- where the road's boats lie: one every 10 m with a gangway between, and in the boss's basin so that a raft covers each place where it comes up ---------- */
const RAFTS = HOLES.map(x => x * S), BOATS = []; for (let x = -106.5; x <= RAFTS[0] - 15; x += 10) BOATS.push(x); BOATS.push(...[-1, 0, 1, 2].map(i => i < 0 ? RAFTS[0] - 6.25 : i > 1 ? RAFTS[2] + 6.25 : (RAFTS[i] + RAFTS[i + 1]) / 2)); BOATS.push(...[16.3, 26.3, 36.3].map(d => RAFTS[2] + d)); // the last ones lie beyond the end of the road
const GANGS = BOATS.slice(1).map((x, i) => [(x + BOATS[i]) / 2, x - BOATS[i]]).filter(([x]) => !RAFTS.some(r => Math.abs(r - x) < 2.5));
const SEA = WORLD.max * S - 2, basin = x => BASINS.some(([a, b]) => x > a * S && x < b * S) || x > SEA; // open water behind the road
const grove = x => GROVES.some(([a, b]) => x > a * S - 1 && x < b * S + 1);
export function groundAt(x, z) { return z > EDGE || basin(x) ? BED : 0; }
const GROUND = `${AREA_GLSL}float h21(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
vec3 dt(float l,vec2 p){vec3 t=texture(uDetail,vec3(p,l)).rgb;return vec3(t.rg*2.-1.,t.b*2.);}
vec3 slab(vec2 p,vec2 size,float shift,out float gap){float r=floor(p.y/size.y);vec2 q=vec2(p.x/size.x+mod(r,2.)*shift,p.y/size.y);vec2 f=fract(q),id=floor(q);float e=min(min(f.x,1.-f.x)*size.x,min(f.y,1.-f.y)*size.y);gap=smoothstep(.012,.05,e+(vn(p*9.)-.5)*.02);return vec3(h21(id+3.),h21(id+9.),e);}
`;

export function makeWorld(scene, sky) {
  shared.uTownDay = own.hall.day;
  shared.uCanalHour = own.hall.hour;
  const W = {}; scene.add(sky.mesh); W.sparks = makeSparks(scene);
  const inject = (m, tag, f) => { m.onBeforeCompile = s => { Object.assign(s.uniforms, shared); f(s); }; m.customProgramCacheKey = () => tag; return m; };
  /* ---------- the quay: stone slabs, wet and darker near the water, moss in the joints away from it ---------- */
  const xs = new Set(); for (let x = LAND.from; x <= LAND.to; x += 2.5) xs.add(x); for (const [a, b] of BASINS) for (const v of [a, b]) { xs.add(v * S - 0.02); xs.add(v * S + 0.02); } xs.add(SEA).add(SEA + 0.04); const cols = [...xs].sort((a, b) => a - b), zs = [-110, -80, -60, -45, -34, -26, -20, -15, -11, -8, -5.5, -3.5, EDGE - 0.02, EDGE + 0.02, 6, 24, 44];
  const gp = [], gi = []; for (const z of zs) for (const x of cols) gp.push(x, z < -30 ? 0 : groundAt(x, z), z); for (let i = 0; i < cols.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) { const a = j * cols.length + i, b = a + cols.length; gi.push(a, b, a + 1, b, b + 1, a + 1); }
  const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(gp, 3)); gg.setIndex(gi); gg.setAttribute('normal', new T.Float32BufferAttribute(gp.map((_, i) => i % 3 === 1 ? 1 : 0), 3));
  const ground = W.ground = new T.Mesh(gg, inject(new T.MeshStandardMaterial({roughness: 1, envMapIntensity: 0.6}), 'quay', s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nprecision highp sampler2DArray;uniform sampler2DArray uDetail;varying vec3 vW;uniform float uTime,uNight;vec3 gN;float gR;${GROUND}`).replace('#include <color_fragment>', `
      vec2 q=vW.xz;float gap;vec3 k=slab(q,vec2(1.45,.86),.5,gap);gN=dt(2.,q*.5+k.xy*5.);vec3 gc=mix(${lin(C.stone[0])},${lin(C.stone[1])},k.x*.7+.3*vn(q*.6))*gN.z*.85;gR=.62-.2*k.y;
      float wild=smoothstep(-6.,-11.,q.y),green=smoothstep(.5,.8,vn(q*.7+3.)+.25*vn(q*4.)+.35*wild);gc=mix(${lin(C.stone[2])},gc,gap);gc=mix(gc,${lin(C.moss)}*(.55+.5*vn(q*5.)),green*.75);gR=mix(gR,.95,green);
      gc*=mix(.62,1.,smoothstep(${(EDGE).toFixed(1)},${(EDGE - 1.6).toFixed(1)},q.y));if(vW.y<-.05)gc*=.25;
      diffuseColor.rgb=gc;`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gR;').replace('#include <normal_fragment_maps>', 'normal=normalize(normal+(viewMatrix*vec4(-gN.x,0.,gN.y,0.)).xyz*.4);');
  })); ground.receiveShadow = true; ground.frustumCulled = false; ground.renderOrder = 2; ground.layers.set(1); scene.add(ground);
  W.lay = (x, r = 1e4) => { const n = cols.length - 1, one = (zs.length - 1) * 6; let a = 0, b = n; while (a < n - 1 && cols[a + 1] < x - r) a++; while (b > a + 1 && cols[b - 1] > x + r) b--; gg.setDrawRange(a * one, (b - a) * one); }; W.thick = W.graze = () => {}; // there is no meadow here
  W.grass = new T.Group(); W.water = {material: {uniforms: Object.fromEntries(['fogColor', 'deep', 'shallow', 'glint'].map(k => [k, {value: new T.Color()}]))}, getRenderTarget: () => ({setSize() {}})}; W.farMats = []; W.far = new T.Group(); // what view.js asks for and this land doesn't have
  W.hall = own.hall; scene.add(W.hall.group); W.hall.group.userData.rear3 = true; /* the great vault stands wholly behind the road: core/view/backdrop.js */ W.hall.group.traverse(m => m.layers.enable(0)); shared.uMoss.value.set(C.overgrow);

  /* ---------- planting ---------- */
  const chunks = [], plant = (names, cx, o = {}) => { for (const [name, list] of Object.entries(names)) { if (!list.length || !M[name]) continue; const g = many(name, list, o.lod || 0, {shadow: o.shadow, solid: o.solid}); g.children[0].name = 'solid'; /* for relod: all of these are solid */ if (o.layer) g.traverse(m => m.layers.set(o.layer)); g.userData.model = name; g.userData.lod = o.lod || 0; scene.add(g); chunks.push({g, x: cx, r: o.r || 90, wild: !!o.wild, fine: !!o.fine, fades: o.fades, lod: o.lod || 0}); } }, put = (o, name, e) => (o[name] ||= []).push(e);
  // Willow leaves and water plants bend in the wind and let the light through; trunks stay still.
  const plantMat = new T.MeshStandardMaterial({vertexColors: true, side: T.DoubleSide, roughness: 0.7, envMapIntensity: 0.5}); inject(plantMat, 'willow', s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime,uWind;varying float vLeaf;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{vec3 w0=instanceMatrix[3].xyz;vLeaf=step(color.r*1.12,color.g);float r=length(position.xz),h=vLeaf*(.25+.75*smoothstep(.6,3.5,r))*clamp(position.y+.4,0.,1.);transformed.xz+=vec2(.13,.06)*h*uWind*(sin(uTime*.9+w0.x+position.x*.8)+.45*sin(uTime*2.1+position.z*1.7+position.y+w0.x));}');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLeaf;uniform vec3 uSunDir,uSunCol;').replace('#include <opaque_fragment>', '{vec3 sv=normalize((viewMatrix*vec4(uSunDir,0.)).xyz);float back=pow(clamp(dot(normalize(vViewPosition),-sv),0.,1.),2.);outgoingLight+=diffuseColor.rgb*uSunCol*(.10+.6*back)*vLeaf;}\n#include <opaque_fragment>');
    if (FINE) {
      // Occlusion inside a willow or a clump of bamboo. Derive it once per vertex
      // from the same radius as the wind, retaining the original leaf motion.
      s.vertexShader = s.vertexShader.replace('varying float vLeaf;', 'varying float vLeaf, vCrown;')
        .replace('transformed.xz+=', 'vCrown=smoothstep(.35,4.6,.64*r+.58*position.y);transformed.xz+=');
      s.fragmentShader = s.fragmentShader.replace('varying float vLeaf;', 'varying float vLeaf, vCrown;uniform float uFine,uBlood;')
        .replace('#include <opaque_fragment>', `
          if (uFine>0.) {
            vec3 leaf = outgoingLight*mix(vec3(.39,.46,.61), vec3(.88,1.04,1.12), vCrown);
            // Return the leaf pigment in shadow. Copper catches only the
            // exposed tips that face the moon above the left bank.
            if (uBlood>0.) {
              float rim = smoothstep(.43,.88,dot(normal,vec3(-.62,.78,.08)));
              leaf *= 1.+uBlood*vLeaf*vec3(-.38,.29,.12);
              leaf += uBlood*vLeaf*vCrown*vCrown*rim*rim*vec3(1.05,.21,.03)*(.28+leaf.g);
            }
            outgoingLight=mix(outgoingLight,leaf,uFine);
          }
          #include <opaque_fragment>`);
    }
  });
  makeFestival({scene, plantMat});
  const lights = W.lamps = []; // where something burns: [x, y, z, colour, strength], for the lights and their streaks on the water
  const FRONTS = ['front-a', 'front-b', 'front-c'];
  // The phone backdrop cuts instances to each strip. Give it three
  // blocks per batch, keeping the middle row in the mirror as before.
  const rowWidth = PHONE ? 72 : 24;
  let mid = {}, far = {}, start = LAND.from;
  for (let cx = LAND.from; cx < LAND.to; cx += 24) { // houses behind the quay in three rows, willows between them
    const near = {}, will = {}; const wet = x => basin(x) || basin(x - 5) || basin(x + 5);
    // Astra's fronts are 9 m wide and stand side by side in rows, open at the back; here and there one is missing.
    const row = (o, wide, z, s, gaps, seed, deep, ok = () => true) => { for (let k = Math.ceil(cx / wide); k * wide < cx + 24; k++) { const x = k * wide; if (ok(x) && rnd(k, seed) > gaps) put(o, FRONTS[(k + 300 + (rnd(k, seed + 1) < 0.5 ? 0 : 1)) % 3], {x, y: 0, z: z - rnd(k, seed + 2) * deep, s}); } };
    row(near, 9, -14.6, 1, 0.26, 40, 0.7, x => !wet(x)); row(mid, 10.4, -31, 1.15, 0.16, 43, 2); row(far, 14.6, -47, 1.6, 0.1, 46, 6);
    for (let i = 0; i < 2; i++) { const x = cx + (i + 0.2 + rnd(i, cx + 30) * 0.6) * 12; if (basin(x) || grove(x) || rnd(i, cx + 31) < 0.3) continue; const s = 0.85 + rnd(i, cx + 32) * 0.4; put(will, 'willow', {x, z: -8.4 - rnd(i, cx + 33) * 2, s, turn: rnd(i, cx + 34) * 6.28}); }
    plant(near, cx + 12, {r: 56, wild: true, shadow: true, fades: true});
    if (cx + 24 - start === rowWidth || cx + 24 >= LAND.to) {
      const centre = (start + cx + 24) / 2, extra = centre - start - 12;
      plant(mid, centre, {lod: 1, r: 74 + extra});
      plant(far, centre, {lod: 1, r: 96 + extra, layer: 1});
      mid = {}; far = {}; start = cx + 24;
    }
    plant(will, cx + 12, {r: 50, wild: true, shadow: true, solid: plantMat, fades: true});
  }
  /* ---------- the quay's edge, what stands on it, and what floats beside it ---------- */
  for (let cx = LAND.from; cx < LAND.to; cx += 24) {
    const edge = {}, small = {}, bits = {}; for (let i = 0; i < 3; i++) { const x = cx + i * 8 + 4; if (!basin(x - 3.9) && !basin(x + 3.9) || !basin(x)) put(edge, 'quay', {x, y: 0, z: EDGE}); }
    for (let i = 0; i < 6; i++) { const x = cx + (i + rnd(i, cx + 50)) * 4, k = rnd(i, cx + 51); if (basin(x)) continue; if (k < 0.16) put(small, 'net-rack', {x, z: -3.4 - rnd(i, cx + 52), turn: (rnd(i, cx + 53) - 0.5) * 0.8}); else if (k < 0.3) put(small, 'fish-traps', {x, z: -3 - rnd(i, cx + 52), turn: rnd(i, cx + 53) * 6.28}); else if (k < 0.75) put(bits, k < 0.52 ? 'iris' : 'reed', {x, y: 0, z: -2.7 - rnd(i, cx + 52) * 2.5, s: 0.8 + rnd(i, cx + 54) * 0.5, turn: rnd(i, cx + 53) * 6.28}); }
    for (let i = 0; i < 7; i++) { const x = cx + (i + rnd(i, cx + 60)) * 3.4; if (i < 4) put(bits, 'lily', {x, y: LAND.water, z: 4.2 + rnd(i, cx + 61) * 5.5, s: 0.55 + rnd(i, cx + 62) * 0.35, turn: rnd(i, cx + 63) * 6.28}); else if (basin(x)) put(bits, i % 2 ? 'reed' : 'lily', {x, y: LAND.water, z: i % 2 ? -11 - rnd(i, cx + 61) * 5 : -4 - rnd(i, cx + 61) * 7, s: 0.8, turn: i}); }
    plant(edge, cx + 12, {r: 48}); plant(small, cx + 12, {r: 40, wild: true, fine: true, shadow: true}); plant(bits, cx + 12, {r: 38, fine: true, solid: plantMat, layer: 1});
  }
  // The bamboo grove: stems close together in three rows behind the road. Nothing here is cut.
  for (const [a, b] of GROVES) { for (let r = 0; r < 3; r++) { const o = {}; for (let x = a * S + 0.4 + r * 0.5, i = 0; x < b * S - 0.3; x += 1.25 + rnd(i, a + r) * 0.7, i++) put(o, TREES[rnd(i, a + 7 + r) < 0.55 ? 0 : 1], {x, y: 0, z: -6 - r * 2.3 - rnd(i, a + 13 + r) * 1.5, s: 1.05 + r * 0.14 + rnd(i, a + 19 + r) * 0.3, turn: rnd(i, a + 23 + r) * 6.28}); plant(o, (a + b) / 2 * S, {r: 34, shadow: !r, solid: plantMat, layer: r ? 1 : 0}); } }
  for (const [a, b] of BASINS) { const mid = (a + b) / 2 * S, long = (b - a) * S, big = long > 30, s = Math.min(1.45, Math.max(0.62, (long + 3) / 27)); // a red bridge over each basin, lantern boats on it, houses on the far bank
    if (long > 12) plant({bridge: [{x: mid, y: LAND.water, z: big ? -10.5 : -8.5, s}]}, mid, {r: 60, shadow: true, fades: true}); const n = Math.round(long / 9); plant({'lantern-boat': Array.from({length: n}, (_, i) => { const x = a * S + (i + 0.5) * long / n + (rnd(i, a) - 0.5) * 3, z = -5.2 - rnd(i, a + 1) * 2 - (i % 2) * 10; lights.push([x, 0.9, z + 0.6, '#ff6a34', 0.8]); return {x, y: 0, z, s: 0.9, turn: (rnd(i, a + 2) - 0.5) * 0.7}; })}, mid, {r: 60, fades: true}); }

  /* ---------- the road: boats, gangways, fire baskets, the birds' posts ---------- */
  const alongRoad = (list, make, r = 46) => { for (let i = 0; i < list.length; i += 5) { const part = list.slice(i, i + 5), o = {}; for (const e of part) { const [name, q] = make(e, i + part.indexOf(e)); put(o, name, q); } const cx = part.reduce((v, e) => v + (e[0] ?? e), 0) / part.length; plant(o, cx, {r, shadow: true, fades: true}); } };
  alongRoad(BOATS, (x, i) => [i % 2 ? 'boat-b' : 'boat-a', {x, z: 0}]); alongRoad(GANGS, ([x, d]) => ['gang', {x, z: 0, y: 0.02}]);
  alongRoad(BOATS.filter((x, i) => i % 2 && Math.abs(x + 2.9 - X(HALL.at)) > 8 /* none before the music hall */), (x, i) => { lights.push([x + 3.4, 1.4, -1.3, '#ff8a3a', 1]); return ['fire-basket', {x: x + 2.9, y: 0, z: -1.75}]; }); W.fires = lights.filter(l => l[4] === 1).map(l => [l[0], l[2]]);
  alongRoad(LEVEL.perches.map(x => x * S), x => ['perch', {x, y: 0, z: PERCH_Z}]);
  // The rafts over the three places where the boss comes up: they tip into the water and float back.
  const rafts = RAFTS.map(x => { const g = new T.Group(), halves = [-1, 1].map(d => { const h = new T.Group(), m = still('gang'); m.scale.set(0.96, 1, 1.05); m.position.x = -d * 0; h.add(m); h.position.x = d * 1.13; g.add(h); return h; }); g.position.x = x; scene.add(g); return {g, halves, x, k: 0}; });
  W.rafts = (b, dt) => { for (const r of rafts) { r.g.visible = Math.abs(r.x - shared.uCam.value) < 60; const up = b.mode !== 'fallen' && b.deep < 0.8 && Math.abs(b.x * S - r.x) < 1.5 ? 1 : 0; r.k += (up - r.k) * (1 - Math.exp(-dt * (up ? 14 : 2.6))); r.halves.forEach((h, i) => { const d = i ? 1 : -1; h.position.set(d * (1.13 + 1.5 * r.k), -1.5 * r.k + 0.02, 0); h.rotation.z = -d * 0.75 * r.k; }); } };

  /* ---------- the canal: black water from the far bank to the camera, on layer 1: the mirror leaves it out ---------- */
  const NEAR = 17, FAR = -42, canal = W.canal = createLiquid(T, {preset: 'silver', x: (LAND.from + LAND.to) / 2, length: LAND.to - LAND.from, farZ: FAR, nearZ: NEAR, y: LAND.water, own: false, most: [1100, 720]}); canal.uniforms.style.value.set(0.98, 0.8, 0.72, 0); canal.mesh.renderOrder = 3; canal.mesh.layers.set(1); scene.add(canal.mesh); W.mirror = (renderer, c) => canal.mesh.visible && canal.mirror(renderer, scene, c);
  let drop = 1; W.wet = (dt, x) => { canal.update(dt); if ((drop -= dt) < 0) { drop = 0.7 + Math.random() * 1.5; canal.ripple(x + (Math.random() - 0.5) * 24, 3 + Math.random() * 6, 0.2 + Math.random() * 0.3); } };
  const marks = W.marks = []; if (M['way-in']) { const g = still('way-in'); g.position.set(-54.2, LAND.water, 0); scene.add(g); marks.push({g, x: -54.2}); }

  /* ---------- bamboo that can be cut stands behind the road. Inside the town it moves behind the wall ---------- */
  const D = new T.Object3D(), kindOf = o => TREES[/teal|pink/.test(o.kind) ? 1 : 0], road = {}; for (const k of TREES.flatMap(k => [k, k + '-stump'])) { road[k] = many(k, [], 0, {max: 90, shadow: true, wide: true, solid: /stump/.test(k) ? undefined : plantMat}); scene.add(road[k]); }
  const sizeOf = i => 0.9 + rnd(i, 61) * 0.25, treeZ = (x, r) => -3.3 - r * 2.6;
  let grown = {}, stood = [0, 1e4]; W.trees = (list, hidden) => { grown = {}; list.forEach((o, i) => { const k = kindOf(o) + (o.cut ? '-stump' : ''), inn = hidden(o.x), r = rnd(i, 60); if (o.cut && inn) return; D.position.set(X(o.x), 0, inn ? -12.2 - r * 2 : treeZ(o.x, r)); if (basin(D.position.x)) return; D.rotation.set(0, r * 6.28, 0); D.scale.setScalar(sizeOf(i)); D.updateMatrix(); (grown[k] ||= []).push([D.position.x, D.matrix.clone()]); }); W.stand(); };
  W.stand = (x = stood[0], r = stood[1]) => { stood = [x, r]; for (const k in road) { let n = 0; for (const [at, matrix] of grown[k] || []) if (Math.abs(at - x) < r) { for (const m of road[k].children) m.setMatrixAt(n, matrix); n++; } for (const m of road[k].children) { m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; } } }; // only what is in the picture
  const falling = []; W.fell = (o, i, side) => { const id = kindOf(o), k = id + '-top', g = new T.Group(), trunk = new T.Group(), m = still(k), r = rnd(i, 60), s = sizeOf(i); trunk.name = 'trunk'; trunk.position.set(...M[k].pivot); m.rotation.y = r * 6.28; trunk.add(m); g.add(trunk); const fall = createBambooFall(T, g, id, side); g.position.set(X(o.x), 0, treeZ(o.x, r)); g.scale.setScalar(s); scene.add(g); falling.push({g, t: 0, fall}); };
  W.falls = dt => { for (const f of [...falling]) { f.t += dt; const k = clamp01(f.t / 1.1), hop = f.t > 1.1 ? 0.06 * Math.exp(-(f.t - 1.1) * 5) * Math.abs(Math.sin((f.t - 1.1) * 13)) : 0; f.fall(k ** 3 - hop); f.g.position.y = -Math.max(0, f.t - 1.9) * 1.5; if (f.t > 3.8) { scene.remove(f.g); falling.splice(falling.indexOf(f), 1); } } };

  /* ---------- the air: a little mist on the water far back, fireflies and sparks from the baskets ---------- */
  const NOISE = 'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}';
  const mist = {value: new T.Color(C.mist)}, sheets = [[-12, 2.4, 0.10, 0.04], [-27, 6, 0.26, 0.03]].map(([z, high, a, v]) => { const m = new T.Mesh(new T.PlaneGeometry(130, high), new T.ShaderMaterial({transparent: true, depthWrite: false, uniforms: {uTime: shared.uTime, c: mist, a: {value: a}, v: {value: v}}, vertexShader: 'varying vec2 u;varying vec3 w;void main(){u=uv;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}', fragmentShader: `uniform float uTime,a,v;uniform vec3 c;varying vec2 u;varying vec3 w;${NOISE}void main(){vec2 p=vec2(w.x*.12-uTime*v*3.,w.y*.4+w.z);float k=n(p)*.6+n(p*2.3+4.)*.4;gl_FragColor=vec4(c,min(.8,a*smoothstep(.2,.8,k+.2)*pow(max(0.,1.-u.y),1.4)*smoothstep(0.,.2,u.y)*2.));}`})); m.position.set(0, high / 2 - 1, z); m.renderOrder = 4; m.layers.set(1); m.frustumCulled = false; scene.add(m); return m; });
  // Keep the willow crowns below the arc, also in shadows and reflections.
  const willows = chunks.filter(c => c.g.userData.model === 'willow');
  // The plants, boats and houses are placed by their instance matrices.
  // Cache their identity transforms across phone strips, shadows and mirror.
  if (PHONE) for (const {g} of chunks) {
    if (g.userData.model === 'willow') continue;
    // Narrow roofs and long hulls straddle the phone backdrop's clipping
    // plane only in their bounding spheres. Supply the actual depth span.
    const bounds = new T.Box3();
    g.traverse(o => {
      o.updateMatrix();
      o.matrixAutoUpdate = false;
      if (o.isInstancedMesh) {
        o.computeBoundingBox();
        bounds.union(o.boundingBox);
      }
    });
    // Margin for the lighter meshes and flexing stems.
    if (!bounds.isEmpty()) g.userData.span3 = [bounds.min.z - .5, bounds.max.z + .5];
  }
  W.air = (x, dir, day, fog) => {
    for (const {g} of willows) g.scale.y = 1 - .16 * W.hall.day.value;
    for (const m of sheets) m.position.x = x;
    mist.value.copy(fog).lerp(new T.Color(C.mist), 0.35);
  };
  { const N = 165, p = new Float32Array(N * 3); for (let i = 0; i < N; i++) p.set([rnd(i, 1) * 50, 0.2 + rnd(i, 2) * 7, -13 + rnd(i, 3) * 15], i * 3); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3));
    // The existing firefly points turn into falling petals in daylight.
    W.motes = new T.Points(g, new T.ShaderMaterial({
      transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      uniforms: {uTime: shared.uTime, uCam: shared.uCam, uNight: shared.uNight, high: {value: 720}, day: W.hall.day},
      vertexShader: `
        uniform float uTime,uCam,uNight,high,day;
        varying float a,petal;
        varying vec2 spin;
        void main(){
          vec3 p=position;
          float k=p.x*7.3;
          petal=day;
          float turn=k+uTime*(1.12+.6*fract(k));
          spin=vec2(cos(turn),sin(turn));
          float drift=step(.5,petal);
          float id=float(gl_VertexID);
          p.x=mix(p.x,50.*fract(.618034*id),drift);
          p.x=mod(p.x+uTime*(.13+(.36+.081*fract(k))*drift)+sin(uTime*.3+k)*.5-uCam+25.,50.)-25.+uCam;
          p.y=mod(p.y+uTime*(.09-(.46+.18*fract(k))*drift),7.+6.*drift)+sin(uTime*.4+k)*.25;
          float afloat=drift*max(step(135.,id),step(.845,fract(k*.36)));
          // Scatter the nearer petals towards the open sky, keeping the
          // walking lane clear. Every petal has downward drift.
          p.z+=drift*4.4;
          p.z=mix(p.z,3.1+4.9*fract(k*.27),afloat);
          p.y=mix(p.y,-.86,afloat);
          vec4 m=modelViewMatrix*vec4(p,1.);
          a=(.2+.8*smoothstep(.2,.9,sin(uTime*.8+k*3.)*.5+.5))*(1.-smoothstep(20.,25.,abs(p.x-uCam)))*(.35+.65*uNight);
          a*=1.-step(89.5,id);
          a*=1.-smoothstep(0.,.5,day);
          a+=smoothstep(.5,1.,petal)*mix(smoothstep(.15,1.3,p.y)*(1.-smoothstep(11.,13.,p.y)),.62,afloat);
          spin=mix(spin,vec2(1.,.12*spin.y),afloat);
          gl_Position=projectionMatrix*m;
          if(day<=.5 && id>=90.)gl_Position=vec4(2.,2.,2.,1.);
          gl_PointSize=mix(1.,.51+.7*fract(k*2.7),afloat)*(.055+.157*petal)*(.6+.8*fract(k))*high/-m.z*1.6;
        }`,
      fragmentShader: `
        varying float a,petal;
        varying vec2 spin;
        void main(){
          vec2 uv=2.*gl_PointCoord-1.;
          vec2 leaf=vec2(dot(spin,uv),dot(vec2(-spin.y,spin.x),uv));
          leaf.y=(leaf.y+.22*leaf.x*leaf.x)*(1.55+abs(spin.y));
          leaf.y*=.78;
          float d=length(mix(uv,leaf,petal));
          d+=petal*.17*smoothstep(.35,.8,leaf.x)*(1.-smoothstep(.0,.32,abs(leaf.y)));
          if(petal>0. && d>1.) discard;
          vec3 c=mix(vec3(1.5,.92,.34),mix(vec3(.64,.134,.21),vec3(1.,.51,.49),smoothstep(.15,.83,d)),petal);
          gl_FragColor=vec4(c*(1.-smoothstep(.55*petal,1.,d))*a,1.);
        }`
    })); W.motes.material.name = 'Petals'; W.motes.frustumCulled = false; W.motes.layers.set(1); scene.add(W.motes); }

  W.castle = new T.Group(); W.castle.userData = {haze: {value: new T.Color()}, hazeAmount: {value: 0}, first: {value: 0}, relod() {}}; // no floating castle: we are inside it
  W.update = (x, hidden, near = 1, coarse = 0, behind = 0) => {
    for (const c of chunks) {
      const d = Math.abs(c.x - x);
      c.g.visible = d < (c.fine ? c.r * near * (1 + behind * 0.5) : c.r) && !(c.wild && hidden(c.x));
      // The phone detail selector visits meshes directly, even in hidden groups.
      if (PHONE) for (const m of c.g.children) m.visible = c.g.visible;
      if (c.g.visible && c.fades) relod(c.g, (d < 30 ? 0 : 1) + coarse);
    }
    for (const m of marks) m.g.visible = Math.abs(m.x - x) < 90;
  };
  grass?.plant(W, scene, groundAt, treeZ, LAND);
  return W;
}
export const PERCH_Z = -1.62;
