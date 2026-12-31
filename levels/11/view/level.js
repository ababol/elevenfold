// What only level 11 has in its picture: the royal hunt's wagons, houses and kennels, the White Archer in her three shapes, arrows that meet in the air, the canal of wine and the royal gate.
// core/view/view.js calls createLevel once and then these functions for every picture (see README.md).
import * as T from 'three';
import {mergeGeometries} from '../vendor/utils/BufferGeometryUtils.js';
import {X, Y, clamp01, lerp, smooth, rnd} from './kit.js';
import {shared, PHONE, FINE} from './mat.js';
import {M, have, still as model, figure} from './models.js';
import {prepare} from './flat.js';
import {arrow} from './arrow.js';
import {setDoor} from './gates.js';
import {loadGlb} from './glb.js';
import {split} from './parts.js';
import {loadLand, SURFACES} from './world.js';
import {MIST, OPEN, KEYS} from './areas.js';
import {file as foeFile, teeth, fallen} from './foes.js';
import {makeChange, royalGate} from './change.js';
import {struckGlow} from './hunt-back.js';
import {archer, poseArcher} from './boss.js';
import {makeForms, loadForms} from './forms3.js';
export * as MATE from './mate.js'; // the musician to free here (people/mate.glb)
export {openTitle} from './wine-title.js';

/* ---------- Astra's models of this floor. One house and one workshop serve several trades; the banner beside the door says which ---------- */
export const BUILT = ['hall', 'home-a', 'home-b', 'builder-hut', 'bowmaker', 'armourer', 'workshop', 'gate-wall', 'town-wall', 'archer-tower', 'lamp', 'ledge'], SOON = ['boss-rock'], INSIDE = true, PERCH = [-2.7, -2.7]; // PERCH: an archer stands on the wagon beside the ride
const built = (name, o = {}) => ({url: `hunt/${name}.glb`, ...SURFACES, kinds: {...SURFACES.kinds, 'glow | window': 'window', 'glow | lamp': 'lamp', 'chased bronze': 'brass'}, tint: {'glow | window': '#ffc25a'}, joints: false, ...o});
const HOUSES = {'home-a': ['house', 0.9], 'home-b': ['house', 1], 'builder-hut': ['workshop', 0.9], bowmaker: ['workshop', 1], armourer: ['workshop', 0.9], workshop: ['workshop', 1.08], lamp: ['lamp', 1]}, TOWER = 0.85, STANDS = {0: 'stand-a', 2: 'stand-c'}; // as RUINS in rules/level.js names them
const merge = list => mergeGeometries(list.map(g => { const q = new T.BufferGeometry(); for (const n of ['position', 'normal', 'color', '_kj']) q.setAttribute(n, g.attributes[n]); q.setIndex(g.index); return q; })), alone = (name, solid) => { M[name] = {name, leaf: [], glass: [], joints: [], solid}; };
const lit = new Set(), brighten = names => { for (const n of names) for (const g of M[n].solid) { const c = g.attributes.color, k = g.attributes._kj; if (lit.has(c)) continue; lit.add(c); for (let i = 0; i < c.count; i++) if (k.getX(i) !== 13) c.setXYZ(i, c.getX(i) * 1.25, c.getY(i) * 1.25, c.getZ(i) * 1.25); } };
async function loadStage(i) { // hall, wagon, hurdles, door and tower of one stage of the town
  const own = {[`hall-${i}`]: built(`hall-${i + 1}`, {joints: true}), [`wagon-${i}`]: built(`wagon-${i + 1}`), [`hurdle-${i}`]: built(`hurdle-${i + 1}`), [`door-${i}`]: built(`door-${i + 1}`), [`tower-${i}`]: built(`tower-${i + 1}`, {size: TOWER})}; await loadGlb(own); brighten(Object.keys(own)); split(`hall-${i}`, 'flag', `vane-${i}`, `hall-${i}`); // the pennon on the lodge turns in the wind
  const wagon = M[`wagon-${i}`].solid[0], hurdle = M[`hurdle-${i}`].solid[0], put = (g, x, y, z, turn = 0) => g.clone().rotateY(turn).translate(x, y, z), rows = [merge([put(hurdle, -1.35, 0, 0, Math.PI / 2), put(hurdle, 1.35, 0, 0, Math.PI / 2)])];
  // How the ride is closed: a wagon stands beside it with the archers on top, hurdles run from there to the hedge, and a door hangs across the ride between the wagon and a lamp post on our side.
  alone(`town-wall-${i}`, rows); alone(`town-wall-${i}b`, rows); setDoor(i, {geometry: M[`door-${i}`].solid[0], at: [0, 0, -1.68]}); alone(`archer-tower-${i}`, M[`tower-${i}`].solid);
  alone(`gate-wall-${i}`, [merge([put(wagon, 0, 0, -2.9), put(hurdle, 0, 0, -5.7), put(hurdle, 0, 0, -8.7), put(M['lamp-0'].solid[0], 0, 0, 2.02)])]);
}
export const first = async () => {
  await Promise.all([loadLand(), loadGlb({...Object.fromEntries(Object.entries(HOUSES).map(([k, [file, size]]) => [k + '-0', built(file, {size})])), ...Object.fromEntries(Object.values(STANDS).map(k => [k, built(k)])), portal: {url: 'hunt/den.glb', ...SURFACES}, 'way-out': {url: 'hunt/way-out.glb', tint: {'glow | way out': '#ffc766'}, ...SURFACES}})]);
  brighten([...Object.keys(HOUSES).map(k => k + '-0'), ...Object.values(STANDS), 'way-out']); for (const k in HOUSES) for (const i of [1, 2, 3]) M[`${k}-${i}`] = M[k + '-0'];
  for (const [art, k] of Object.entries(STANDS)) alone('ledge-' + art, M[k].solid.map(g => g.clone().translate(0, Y(RUINS.find(l => l.art === +art).y), 0))); // the file has its platform at 0
  await loadStage(0);
};
let prepareHunt;
export const later = async () => {
  const look = {kinds: {'glow | mask': 'window', 'glow*': 'ember', '*': 'enamel'}, tint: {'glow | mask': '#f2b024'}}, get = (name, file) => loadGlb({[name]: {url: `hunt/${file}.glb`, ...look}}).then(() => prepare(M[name]));
  for (const k in MOBS) await get(foeFile(k), k); for (const i of [1, 2, 3]) await loadStage(i);
  await loadGlb({boss: {url: 'hunt/archer.glb', ...look}});
  bindLitter(M.boss);
  prepare(M.boss);
  await loadForms(); prepareHunt?.();
};

/* ---------- arrows and light: hers are cyan, theirs are red ---------- */
export const ARROWS = {mine: [0x2fd4ff, 1.1, 1.3, '#24eaff'], friend: [0x7dff6a, 1.1, 1.3, '#6dff7a'], foe: [0xff2038, 1.05, 1.35, '#ff1236', 2]}, RIFT_LIGHT = '#ff7a30'; // the friend's are green: blue would look like hers
const LIGHTEN = {blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.SrcAlphaFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor}; // adds light without touching alpha, which holds the outline
const redArrow = () => { const [c, long, wide] = ARROWS.foe, g = new T.Group(), m = arrow(c).children[0]; m.scale.set(wide, wide, long); m.rotation.y = Math.PI / 2; m.position.x = -long; g.add(m); return g; };
const trailGeo = new T.PlaneGeometry(1, 1).translate(-0.5, 0, 0), trailMat = new T.ShaderMaterial({transparent: true, depthWrite: false, ...LIGHTEN, side: T.DoubleSide, uniforms: {c: {value: new T.Color(ARROWS.foe[3])}}, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 c;varying vec2 u;void main(){gl_FragColor=vec4(c*u.x*u.x*(1.-abs(u.y-.5)*2.),1.);}'}), trail = (long, wide) => { const t = new T.Mesh(trailGeo, trailMat); t.scale.set(long, wide, 1); return t; };
// Two arrows meet: a star of white and gold, a ring that opens, streaks of both colours.
const starMat = new T.ShaderMaterial({transparent: true, depthWrite: false, ...LIGHTEN, side: T.DoubleSide, uniforms: {}, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;void main(){float r=length(u),a=atan(u.y,u.x),s=pow(abs(cos(a*2.)),26.)*.9+pow(abs(cos(a*5.+.7)),18.)*.5+.16;float k=smoothstep(1.,.0,r/s)*1.6;gl_FragColor=vec4(mix(vec3(1.7,.95,.25),vec3(2.6,2.4,2.1),smoothstep(.4,.0,r)),min(1.,k));}'});
const ringMat = new T.MeshBasicMaterial({color: new T.Color(2.2, 1.5, 0.6), transparent: true, depthWrite: false, ...LIGHTEN, fog: false, side: T.DoubleSide}), dustMat = new T.ShaderMaterial({transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: {uTime: shared.uTime}, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float uTime;varying vec2 u;void main(){float s=.5+.5*sin(u.x*34.+u.y*5.-uTime*26.);gl_FragColor=vec4(mix(vec3(.72,.38,.12),vec3(1.5,.95,.4),s),(.35+.5*s*s)*smoothstep(0.,.3,u.x)*smoothstep(1.,.6,u.x)*smoothstep(0.,.2,u.y)*smoothstep(1.,.8,u.y));}'});
// A monster portal: the door of a kennel with red-hot light inside, and a curtain of light across the ride. The shared view turns and lights it through userData (frame, ring, swirl).
const DEN = new T.Vector3(Math.sin(0.56), 0, Math.cos(0.56)); // the way the fire of a den faces
const den = (halo, beamMat) => {
  const g = new T.Group(), f = figure('portal'), h = halo('#ff7a30', 6), wall = new T.Mesh(new T.CylinderGeometry(0.34, 0.34, 15, 14, 1, true), beamMat('#ff7a30', {a: 0.34})), sheet = new T.Mesh(new T.PlaneGeometry(14, 9), beamMat('#ff6a2a', {a: 0.26, bands: 22, sheet: true}));
  f.root.position.z = -1.2; wall.position.set(0, 7.5, 0); sheet.rotation.y = Math.PI / 2; sheet.position.set(0, 4.5, -2.5); h.position.set(-0.3, 1.9, -1); g.add(f.root, wall, sheet, h);
  g.userData = {f, h, parts: [wall, sheet, h]}; return g;
};

// One beech leaf, including its little stem, from the first 12 triangles
// of the scatter on the road. Turn the fold towards the eye.
function beechLeaf() {
  const g = M.litter.solid[0], leaf = new T.BufferGeometry();
  leaf.setAttribute('position', new T.BufferAttribute(g.attributes.position.array.slice(0, 32 * 3), 3));
  leaf.setAttribute('normal', new T.BufferAttribute(g.attributes.normal.array.slice(0, 32 * 3), 3));
  leaf.setIndex(new T.BufferAttribute(g.index.array.slice(0, 36), 1));
  return leaf.translate(.286, -.006, .06).rotateX(Math.PI / 2).rotateZ(-1.24);
}

// Carry three small handfuls in the archer's existing skin. They close
// on the lower tines in succession, without a separate warning draw.
function bindLitter(model) {
  if (model.joints.some(j => j.name === 'rake0')) return;
  const first = model.joints.length, leaf = beechLeaf(), pile = [];
  for (let k = 0; k < 3; k++) {
    model.joints.push({name: 'rake' + k, parent: 'base', at: [0,0,0], world: [0,0,0]});
    for (let i = 0; i < 13; i++) {
      const n = k*13+i, a = rnd(n, 1), b = rnd(n, 2), c = rnd(n, 3);
      const g = leaf.clone().scale(1.95, 1.95, 1.95).rotateZ(2.6*b-1.3).rotateY(-Math.PI/2);
      g.translate(c-.5, .08+.47*b*(1-Math.abs(2*a-1)), (a-.5)*1.95);
      const colour = new T.Color(i%4 === 0 ? 0xffac20 : i%2 ? 0xd3280c : 0x91051a);
      const count = g.attributes.position.count;
      for (const [name, values, Type] of [['color', colour.toArray(), Float32Array], ['_kj', [13,first+k], Float32Array], ['skinIndex', [first+k,0,0,0], Uint8Array], ['skinWeight', [255,0,0,0], Uint8Array]]) {
        const data = new Type(count*values.length);
        for (let j = 0; j < count; j++) data.set(values, j*values.length);
        g.setAttribute(name, new T.BufferAttribute(data, values.length, name === 'skinWeight'));
      }
      pile.push(g);
    }
  }
  const leaves = mergeGeometries(pile);
  for (const g of model.solid) {
    // Preserve the names and relative displacements of the antler morphs.
    const extra = leaves.attributes.position.count, start = g.attributes.position.count;
    const extend = (a, data) => {
      const out = new a.array.constructor(a.array.length + extra*a.itemSize);
      out.set(a.array);
      if (data) out.set(data, a.array.length);
      a.array = out;
      a.count += extra;
    };
    for (const name in g.attributes) extend(g.attributes[name], leaves.attributes[name].array);
    for (const list of Object.values(g.morphAttributes)) for (const a of list) extend(a);
    const index = new Uint32Array(g.index.count + leaves.index.count);
    index.set(g.index.array);
    for (let i = 0; i < leaves.index.count; i++) index[g.index.count+i] = start + leaves.index.getX(i);
    g.setIndex(new T.BufferAttribute(index, 1));
  }
}

// The solid, the scales on the back and the pale leading edge share a
// profile. Local +X runs with the wave. The hit spans -.55 to +.55 m.
function leafWave(scene) {
  const {sin, cos, PI, atan2, min} = Math;
  const back = 3.03, length = back + 1, tipX = .37;
  let x, y, angle;
  function profile(s) {
    if (s <= back) {
      const t = s/back;
      x = s - 3.28;
      y = .035 + t*(.61 + .442*t);
      angle = atan2(.61 + .884*t, back);
    } else {
      // Cubic overhang, tangent to the back. Its tip points down.
      const t = s-back;
      x = -.25 + t*(.915 + t*(.18 - .475*t));
      y = 1.087 + t*(.45 - t*(.63 + .317*t));
      angle = atan2(.45 - t*(1.26 + .951*t), .915 + t*(.36 - 1.425*t));
    }
  }

  const section = new T.Shape();
  section.moveTo(-3.28, 0);
  for (let i=0; i<=48; i++) {
    profile(length*i/48);
    section.lineTo(x, y);
  }
  section.bezierCurveTo(.24, .69, -.08, .68, -.12, .43);
  section.bezierCurveTo(-.16, .15, .12, .095, .34, 0);
  section.closePath();
  const solid = new T.ExtrudeGeometry(section, {depth: .18, bevelEnabled: false}).translate(0, 0, -.09);
  // The forward cut is in shadow. Behind it the plum underside shows
  // between the courses of leaves, all in the same opaque draw.
  const points = solid.attributes.position;
  const shade = new T.BufferAttribute(new Float32Array(points.count*3), 3);
  const plum = new T.Color(0x50182a), hollow = new T.Color(0x12091a);
  for (let i=0; i<points.count; i++) {
    const t = smooth(-1.6, -.42, points.getX(i));
    shade.setXYZ(i, lerp(plum.r,hollow.r,t), lerp(plum.g,hollow.g,t), lerp(plum.b,hollow.b,t));
  }
  solid.setAttribute('color', shade);
  const body = new T.Mesh(solid, new T.MeshBasicMaterial({vertexColors: true, fog: false}));
  const leaf = beechLeaf(), q = new T.Object3D(), colour = new T.Color();
  // One side of the folded blade catches more light. Keep the stem dark.
  const tones = new T.BufferAttribute(new Float32Array(32*3), 3);
  for (let i=0; i<32; i++) {
    const k = i>=28 ? .34 : leaf.attributes.normal.getY(i)>0 ? .64 : 1;
    tones.setXYZ(i, k, k, k);
  }
  leaf.setAttribute('color', tones);
  const ridge = 30, row = 19, air = ridge + 2*row, road = air+6, count = road+6;
  const mesh = new T.InstancedMesh(leaf, new T.MeshBasicMaterial({side: T.DoubleSide, vertexColors: true, fog: false}), count);
  mesh.setColorAt(0, colour);
  mesh.instanceColor.setUsage(T.DynamicDrawUsage);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.visible = body.visible = false;
  mesh.frustumCulled = body.frustumCulled = false; // seen() culls the roll
  scene.add(body, mesh); // both collected by the title warm-up

  const seeds = new Float32Array(count*2);
  for (let i=0; i<seeds.length; i++) seeds[i] = rnd(i, 17);
  const wine = new T.Color(0x781735), copper = new T.Color(0xe59a5b), gold = new T.Color(0xffefb5);
  function put(i, px, py, z, tilt, pitch, size) {
    // Limit the whole blade, including the stalk, at the leading edge.
    const tip = .55 - size*(.136*Math.abs(cos(tilt)) + .055*Math.abs(sin(tilt)));
    q.position.set(min(tip, px), py, z);
    q.rotation.set(pitch, 0, tilt, 'ZXY');
    q.scale.setScalar(size);
    q.updateMatrix();
    mesh.setMatrixAt(i, q.matrix);
    mesh.setColorAt(i, colour);
  }

  return w => {
    body.visible = mesh.visible = !!w;
    if (!w) return;
    const dist = (w.x - w.from)*w.d*.05, travel = dist-4.8;
    const grow = smooth(0, 1, travel), fall = clamp01(1-(w.reach*.05-dist)/2);
    const wide = (.52+.48*grow)*(1-.68*smooth(0, 1, fall));
    const high = .86+.14*grow-.15*smooth(.28, 1, fall);
    const breakUp = smooth(.61, 1, fall);
    mesh.position.x = X(w.x);
    body.position.x = mesh.position.x + w.d*tipX*(1-wide);
    mesh.scale.x = w.d;
    body.scale.set(w.d*wide, high*(1-smooth(.60, .94, fall)), 1);
    body.visible = body.scale.y > .001;

    // Stream from tail to tip, in staggered courses. The recessed part of
    // the face stays bare, so the black opening survives at phone scale.
    for (let i=0; i<air; i++) {
      const a = seeds[2*i], b = seeds[2*i+1], top = i<ridge;
      const band = top ? 0 : i<ridge+row ? 1 : 2;
      const u = ((top ? i/ridge : (i-ridge+.5*band)/row) + travel*.09) % 1;
      const s = u*(top ? length : band===1 ? 2.84 : 2.38);
      profile(s);
      const depth = band*(.114+.176*u);
      const shed = smooth(.45*u+.16*a, .79+.21*b, fall);
      // Keep a few separate blades at jump height as the lip comes apart.
      const hold = top ? smooth(.49,.74,u) : 0;
      const loose = i%3===0 ? .07 : i%3===1 ? .46 : .84;
      const scatter = breakUp*hold;
      const drop = shed*(1-hold) + scatter*loose;
      const taper = smooth(0, .18, u)*(1-smooth(.957, 1, u));
      const size = (top ? 2.27 : 2.55)*taper*(.87+.13*grow)*(1-drop);
      const px = tipX+(x-tipX)*wide - drop*(.34+2.41*b*(1-hold)) - scatter*(.21*a*loose + 1.23*smooth(.90,.64,u));
      const py = (y-depth)*high*(1-drop) + .31*a*sin(PI*drop) - .56*scatter*smooth(.9,.65,u);
      colour.copy(wine).lerp(copper, (.29+.71*u)*(top ? 1 : .94-.84*a));
      if (top) colour.lerp(gold, smooth(.38,.73,u)*(1-scatter*loose));
      colour.multiplyScalar(top ? 1.12 : .71+.52*b);
      put(i, px, py, .123+.042*(2-band)+.022*b, angle+(top ? .05 : .22)*sin(i+travel*2)+drop-1.14*breakUp*a, .23*sin(12*a+travel), size);
    }
    // Six separate throws. A leaf lifts off just behind the lip and loses
    // speed in the air as the wave passes beneath it.
    for (let i=air; i<road; i++) {
      const a = seeds[2*i], b = seeds[2*i+1];
      const u = ((i-air)/6 + travel*.19) % 1, lift = sin(PI*u);
      const size = (2.35+.75*a)*smooth(0,.15,u)*(1-smooth(.78,1,u))*grow*(1-fall);
      colour.copy(copper).lerp(gold, .2+.8*b*b);
      put(i, .19-(2.56+.9*a)*u*u, (1.04+(.69+.08*b)*lift-.47*u)*(1-smooth(.31, .97, fall)), .32+.13*b,
        .99-1.75*u+.68*sin(7*u+9*a), .77*sin(8*u+5*b), size);
    }
    // Fixed landing sites. Subtracting travel leaves these still in world
    // space for a little over half a second before they sink.
    for (let i=road; i<count; i++) {
      const a = seeds[2*i], b = seeds[2*i+1];
      const age = (travel + (i-road+a*.51)*1.21) % 7.26; // metres since landing, 7.26 m at 13.25 m/s
      const rest = smooth(0,.56,age), sink = smooth(4.3,7.26,age);
      const size = (2.59+a)*rest*(1-sink)*smooth(0,1,travel-age)*(1-fall);
      colour.copy(wine).lerp(copper, .19+.81*b);
      if (i%3===0) colour.lerp(gold,.52);
      put(i, -2.83-age, .113+.15*(1-rest)-.22*sink, 1.48*a-.54, .58*(1-rest)+.11*sin(15*a), -.93-.42*b, size);
    }
    mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
  };
}

/* ---------- the light of each place ---------- */
let moods = {}; export function mood(m, x) { m.deep *= smooth(X(edge(1)) - 2, X(edge(1)) + 9, x); m.flood = 0.64; moods = m; } // no thick hedges inside the town. flood: only how strongly what is far steps back (0.55, see draw3)
const WINE = {deep: ['#6a0220', '#52061f', '#2c0420'], sky: ['#c05868', '#c25a52', '#4c2a56'], tint: ['#ffa4b0', '#ff9a80', '#a878b0']}; // the canal by day, dusk and night
// Things kept from the garden floor (rocks, wells, benches) take the colours of the park; the garden's ivy stays behind.
const TONE = {rock: [0.66, 0.58, 0.52], wood: [0.62, 0.44, 0.30]}, tone = (names, k, keep) => { for (const n of names) { const m = M[n]; if (!m) continue; m.leaf = []; for (const g of m.solid) { const c = g.attributes.color, q = new Float32Array(c.count * 3); for (let i = 0; i < c.count; i++) { const v = [c.getX(i), c.getY(i), c.getZ(i)], l = v[0] * 0.3 + v[1] * 0.59 + v[2] * 0.11; for (let j = 0; j < 3; j++) q[i * 3 + j] = v[j] * keep + l * TONE[k][j] * (1 - keep) * 1.05; } g.setAttribute('color', new T.BufferAttribute(q, 3)); } } };

export function createLevel(o) {
  const {scene, camera, screen, W, focus, still, crowd, halo, seen, quality3, sky3, mixed, actors, beamMat} = o, dens = crowd(() => den(halo, beamMat), 2); tone(['rock-a', 'rock-b', 'rock-c', 'cliff-a', 'rubble'], 'rock', 0.12); tone(['well', 'bench', 'fence', 'planter-a', 'planter-b', 'signpost'], 'wood', 0.25);
  // The posts sit half a metre to the left of the glass. The gate
  // lanterns are built into the wagons and have no street light of their own.
  const posts = [], openings = [];
  const nearest = (a, b) => Math.abs(a - focus.x) - Math.abs(b - focus.x);
  const centres = (list, target) => {
    list.sort(nearest);
    target.set(list[0] ?? 1e4, list[1] ?? 1e4, list[2] ?? 1e4, list[3] ?? 1e4);
  };
  if (FINE) shared.uHuntLights = {value: new T.Vector4().setScalar(1e4)};
  function lightPools() {
    posts.length = openings.length = 0;
    for (const x of TOWN.lamps) if (inTown(x) && !o.lampOff(x)) posts.push(X(x) + .53);
    for (const w of town.walls) if (w.hp > 0) openings.push(X(w.x) + .53);
    for (const [x] of TOWN.homes) if (inTown(x)) openings.push(X(x) + .86);
    for (const c of town.cottages) openings.push(X(c.x) + .8);
    openings.push(X(20));
    centres(posts, shared.uPools.value);
    centres(openings, shared.uHuntLights.value);
  }
  W.mirror = (renderer, c) => W.canal.mesh.visible && W.canal.mirror(renderer, scene, c);
  // Whatever is on the ride stays visible in front of her: for "who covers whom" her depth is pressed into the space behind the ride, as behindRoad in view.js does it. The stag and the bow are deeper.
  const behind = (out, BACK = -5.5, FRONT = 2.5) => { const n = camera.near, f = camera.far, at = z => (f + n) / (f - n) - 2 * n * f / (f - n) / Math.max(1, camera.position.z - z), back = at(BACK), k = (at(-0.3) - back) / (at(FRONT) - back); out.set(k, back * (1 - k)); };
  const forms = makeForms({scene, halo, trail, redArrow}), morph = makeChange(forms), ctx = {behind, morph, change: false, fall: false}; let golem = null, vane = null;
  const palace = royalGate(M['way-out'], figure, halo, scene);
  prepareHunt = () => {
    if (golem) return;
    golem = archer(); golem.glow = halo('#ffc24a', 3.4); golem.J.mask.add(golem.glow); golem.glow.position.z = 0.5; golem.root.visible = false; scene.add(golem.root);
    forms.prepare(golem); morph.prepare(golem,palace);
  };
  function showHer(dt) {
    const b = boss, near = seen(b.x, 60);
    if (!golem && have('boss') && have('stag') && have('bowlimb') && have('cypress')) prepareHunt();
    ctx.change = near && !!golem && changingHunt();
    ctx.fall = b.mode === 'fallen' && !!gate;
    palace.show(ctx.fall ? gate : null, b, ctx.fall && seen(gate.x, 60));
    if (!ctx.change && !ctx.fall) morph.clear(b);
    forms.show(b, now, dt, ctx);
    if (golem) golem.brow.value = 0;
    if (golem) golem.root.visible = near && !forms.hides(b);
    if (ctx.fall && golem) {
      behind(golem.behind.value); morph.finish(b, palace, near);
    } else if (ctx.change) {
      golem.root.position.set(X(b.x), Y(b.y), 0);
      behind(golem.behind.value); morph.pose(b);
    } else if (near && golem) {
      golem.lod(Math.min(1, quality3.coarse)); golem.root.position.set(X(b.x) + (b.onTop > TUNE.boss.topTime - 0.9 ? Math.sin(now * 60) * 0.1 : 0), Y(b.y), 0); poseArcher(golem, b, now, dt, forms); behind(golem.behind.value); golem.flash.w = b.flash > 0 ? (b.mode === 'open' && !b.taken ? .36 : .5) : 0;
      const bare = b.mode === 'open' && b.shut <= 0, ease = r => o.fresh ? 1 : 1 - Math.exp(-dt * r); golem.shine = (golem.shine || 0) + ((bare ? 1 : 0) - (golem.shine || 0)) * ease(12); golem.glow.visible = golem.shine > 0.02; golem.shines.value = golem.shine; golem.glow.scale.setScalar((5 + Math.sin(now * 11) * 0.6) * golem.shine); // the mask shines only while it can be hurt. What she does next is told by her body alone (Arnaud, 2026-12-24)
      struckGlow(golem, b);
      if (golem.s.sleep && (b.mode === 'roam' || firstHunt(b))) {
        golem.shine = golem.shines.value = 0;
        const {sleep, up} = golem.s;
        const open = huntEase(up, .18, .24);
        const flare = .61 * sleep.light + open * (1 - huntEase(up, .41, 1.04));
        golem.brow.value = open - 1 + 2.4 * flare + .54 * open * (1 - huntEase(up, 1.73, 2.27));
        golem.glow.visible = flare > .01;
        golem.glow.scale.setScalar(3.5 * flare);
      }
      golem.hurt.value += ((b.mode === 'fallen' ? 0.25 : bossHurt() * 0.55) - golem.hurt.value) * ease(5);
    }
    forms.bow(golem, b, now, dt, ctx);
  }
  const steps = new WeakMap(); // how far in front each player last stood
  const bigShots = crowd(() => { const g = new T.Group(), q = redArrow(), h = halo('#ff3048', 3); q.scale.setScalar(2.5); g.add(q, trail(5.5, 0.8), trail(3, 0.34), h); g.userData = {h}; return g; }, 6), lying = crowd(redArrow, 24);
  const thorns = crowd(() => { const g = new T.Group(), q = redArrow(); q.scale.setScalar(1.5); g.add(q, trail(3.2, 0.34), halo('#ff2a40', 1.6)); return g; }, 10); // the thorns her bow shakes off
  const stars = crowd(() => { const g = new T.Group(), s = new T.Mesh(new T.PlaneGeometry(1, 1), starMat), r = new T.Mesh(new T.RingGeometry(0.9, 1, 40), ringMat.clone()), h = halo('#ffd98a', 5); g.add(s, r, h); g.userData = {s, r, h}; return g; }, 6);
  const sweep = leafWave(scene); // hidden meshes in the scene are included in the title warm-up
  const dust = crowd(() => { const g = new T.Group(), air = new T.Mesh(new T.CylinderGeometry(0.62, 0.62, 3.2, 24, 1, true, 0, Math.PI * 1.35), dustMat); air.rotation.x = Math.PI / 2; air.position.y = 0.6; g.add(air); g.userData.f = [0, 1, 2, 3, 4].map(() => { const m = model('litter'); m.scale.setScalar(1.6); g.add(m); return m; }); return g; }, 10); // the stag’s landing runs along the ride: a low roll of golden dust with leaves in it
  // Keep the original hour, probe and sun lighting. Only the visible
  // sky uses the gold disc, behind the depth-tested scene.
  const skyMat = sky3.mesh.material, lastSun = new T.Vector3();
  const day = {value: 0}, visibleSun = new T.Vector3();
  const sunset = {value: 0}, lowSun = {value: 0}, skySide = {value: 1};
  skyMat.uniforms.uSkySide = skySide;
  skyMat.uniforms.uSetting = sunset;
  skyMat.uniforms.uLowSun = lowSun;
  skyMat.uniforms.uAutumnSun = day;
  const huntTone = shared.uHuntTone;
  skyMat.uniforms.uHuntTone = huntTone;
  // Keep the gradient in the environment probe untouched. Use the same
  // radial distance as the disc, with a smooth tail in every direction.
  skyMat.fragmentShader = 'uniform float uAutumnSun,uSetting,uLowSun,uSkySide;uniform vec3 uHuntTone;\n' + skyMat.fragmentShader
    // At twilight the key swaps sides below the horizon. Let its cloud
    // relief and the moon's halo disappear with it, leaving the gradient.
    .replace('p+sunD.xz*.16', 'p+sunD.xz*.16*uSkySide')
    .replace('c+=uFine*(weights.z', 'c+=uSkySide*uFine*(weights.z')
    .replace('(.2+.8*s)', '(.2+.8*s*uSkySide)')
    .replace('float sunFace;', `
      float sunFace;
      float blueSky=smoothstep(.025,.31,c.b-c.r)*uAutumnSun;
      c=mix(c,vec3(c.r+.017,c.g*.95,c.b*.91),blueSky);
      vec3 lastLight=mix(vec3(1.58,.22,.051),vec3(.22,.047,.19),smoothstep(.012,.205,q.y));
      c=mix(c,lastLight+.28*c,uSetting*.85);
      vec3 dusk=vec3(.43,.98,1.10);
      c*=mix(vec3(1.),dusk,uHuntTone.x*(1.-uHuntTone.y)*(1.-uHuntTone.z)*smoothstep(.05,.21,q.y));
      c*=mix(vec3(1.),vec3(.024,.49,.73),uHuntTone.y*(1.-smoothstep(.42,1.15,c.b)));`)
    .replace('smoothstep(.00109,.00123,r2)', 'smoothstep(.00076,.00085,r2)')
    .replace('halo*=halo*halo;', `
      halo*=halo*halo;
      float gold=uAutumnSun/(1.+310.*r2);
      c=mix(c,mix(vec3(1.82,1.17,.54),vec3(1.86,.236,.037),uSetting),gold);
      halo*=1.-uAutumnSun;`)
    .replace('daySunColor,face);','mix(daySunColor,mix(vec3(5.,4.7,4.),vec3(2.6,.80,.05),uLowSun),uAutumnSun),face);');
  // Preserve the gold in the face through the display curve, using
  // only its visible HDR samples. Nothing is drawn over a silhouette.
  const finish = screen.last, prepareFinish = finish.onBeforeCompile;
  const laneDepth = {value: 0};
  finish.uniforms.uLaneDepth = laneDepth;
  finish.uniforms.uAutumnSun = day;
  finish.uniforms.uHuntTone = huntTone;
  finish.onBeforeCompile = function(shader, renderer) {
    prepareFinish.call(this, shader, renderer);
    shader.fragmentShader = 'uniform float uAutumnSun,uLaneDepth;uniform vec3 uHuntTone;\n' + shader.fragmentShader
      // Behind the flags and towers let the warm distance fall into plum shade.
      .replace('float g=dot(c,vec3(.25,.65,.1));', `
        float recess=smoothstep(2.9,8.,d-uLaneDepth)*(1.-smoothstep(.60,.82,v.y))*step(d,120.);
        c*=1.-vec3(.20,.19,.05)*uAutumnSun*recess;$&`)
      // Keep glass golden and its surroundings below the lamp cores.
      .replace('vec3 warm=neutral(', `
        ordinaryLight+=vec3(.35,.15,.033)*min(small.a,.86)*(1.-pane);
        vec3 warm=neutral(`)
      .replace('c=mix(c,warm*', `
        // Keep the travel gate on its own curve during the red moon.
        warm*=mix(mix(vec3(.88,.82,.77),vec3(.99,.965,.56),pane),vec3(1.),gate*uHuntTone.z*(1.-pool));
        // The small glass lamps in the rose court have no night emission.
        warm.gb+=vec2(.26,.16)*pane*(1.-uHuntTone.x)*(1.-gate)*warm.r;
        // Let a bright doorway give a dark silhouette a clear edge.
        warm*=mix(vec3(1.-.11*gate*(1.-uHuntTone.z)),vec3(1.14)-vec3(.23,.38,.31)*uHuntTone.z,pool);
        warm+=pool*vec3(.017,.009,.005);
        c=mix(c,warm*`)
      .replaceAll('if(shade>0.){', 'float discGold=uAutumnSun*step(.66,v.y)*smoothstep(2.,3.45,min(c.r,min(c.g,c.b)));if(shade>0.){')
      .replaceAll('c=mix(c,vec3(1.,.97,.88),white);', 'c=mix(c,vec3(1.,.905,.61),discGold);$&');
  };
  // Short broken glints along the sightline to the sun, on both the
  // live mirror and the phone's painted water. Reuse its wave field.
  const wine = W.canal.mesh.material;
  wine.uniforms.uAutumnSun = day;
  wine.uniforms.uHuntTone = huntTone;
  wine.uniforms.uSunLine = {value: 0};
  wine.fragmentShader = 'uniform float uAutumnSun,uSunLine;uniform vec3 uHuntTone;\n' + wine.fragmentShader.replace(
    'colour*=.69', `
      if(uAutumnSun>0.){
        float crossSun=(p.x-cameraPosition.x)/(cameraPosition.z-p.y+.29)-uSunLine+.027*wave;
        float glint=1.-smoothstep(.0,.039,abs(crossSun));
        colour+=vec3(.46,.22,.051)*uAutumnSun*glint*nearBank*(.18+.82*smoothstep(-.04,.42,wave));
      }
      // A dark wine bed with longer, undyed lamp reflections.
      float shadow=1.-smoothstep(.035,.36,max(colour.r,colour.b));
      colour*=mix(vec3(1.),vec3(.43+.28*uHuntTone.z,1.,.70),shadow*(.48+.52*uHuntTone.x)*(1.-uHuntTone.y)*${FINE ? 'uFine' : 'uHuntTone.x'});
      colour+=vec3(.18,.084,.013)*uHuntTone.x*smoothstep(.08,.56,wave)*smoothstep(.065,.30,colour.r);
      colour*=.69`);
  const blueBed = new T.Color('#0b132c'), blueSky = new T.Color('#0d3066'), blueTint = new T.Color('#694fa2');
  const claret = new T.Color('#693754'), amber = new T.Color('#ff7a47');
  let lastDay = 0, lastSet = 0;
  // part of the day, place on the sky (-.61 to .72 are the edges of a wide screen)
  const sunStops = [[0,.268],[.22,.246],[.29,.160],[.37,.142],[.43,.075],[.55,.045],[.64,-.170],[.75,-.235],[.80,-.300],[.85,-.555],[.89,-.604],[1,-.607]];
  return {
    late: W.tracks && (dt => W.tracks(dt, actors)),
    // Compile the environment refill during warm-up, before the first
    // change of hour. This uses the existing sky and its current colours.
    ahead() {
      if (!PHONE) return [() => sky3.mirror(scene, 'hunt', true)];
    },
    boss(dt) {
      showHer(dt);
      for (const [m, a] of actors) if (a.motion && m.dead && m.hp <= 0 && !a.used) a.used = fallen(a, m, dt, q => { a.root.position.set(X(q.x), Y(q.y), m.lane || 0); });
    },
    glow(add) { if (boss.mode === 'open') { const m = maskAt(); add(m.x, Y(m.y), 1.2, '#ffbb34', 1.2); } for (const c of sparks) add(c.x, Y(c.y), 0.8, '#ffcb63', 1.6 * (1 - c.age / CLASH.shines), 9); },
    lit(one) { one(golem, 5, 9); for (const [f, up, high] of forms.lit) one(f, up, high); },
    dressed(slot, level) { if (slot.kind !== 'hall' || !M[`vane-${level}`]) return; vane = model(`vane-${level}`); vane.position.set(...M[`vane-${level}`].pivot); slot.model.add(vane); },
    rifts(open) { const now = shared.uTime.value; dens(open, (m, r) => { const {f, h} = m.userData; m.position.set(X(r.x) + (r.hit > 0 ? Math.sin(now * 80) * 0.08 : 0), 0, 0); f.J.swirl?.setRotationFromAxisAngle(DEN, still ? 0 : now * 1.6); f.flash.w = r.hit > 0.15 ? 0.5 : 0; h.scale.setScalar(5 + Math.sin(now * 3) * 0.5); }); return true; },
    // an arrow in a hound's jaws lies across them
    arrow(m, a) { const f = a.mode === 'held' && actors.get(a.by); if (!f?.motion) return false; const dir = a.by.face; m.userData.t.visible = m.userData.rim.visible = false; m.scale.setScalar(1); teeth(f, m.position); m.position.x += dir * 0.42; m.position.z += 0.1; m.rotation.set(0, dir > 0 ? 0.35 : Math.PI - 0.35, 0.1 * dir); return true; },
    // on the stag's antlers she stands where the step is, and in a jump between two steps where the last one was
    depth(o, z) { if (o !== p) return z; const k = o.on?.stair ? o.on.z - 1.1 : boss.form === 'stag' && boss.mode === 'open' && o.y < GROUND_Y - 24 ? steps.get(o) ?? z : z; steps.set(o, k); return k; },
    things(dt, now) {
      if (vane) vane.rotation.y = still ? 0.3 : 0.32 * Math.sin(now * 0.9) + 0.17 * Math.sin(now * 2.3 + 1) + 0.07 * Math.sin(now * 6.1);
      bigShots(shots.filter(s => s.big && !s.tine && !s.cypress && seen(s.x)), (m, s) => { m.position.set(X(s.x), Y(s.y), 0); m.rotation.z = -s.a; m.userData.h.scale.setScalar(3 + Math.sin(now * 25) * 0.4); });
      lying(spent.filter(a => seen(a.x)), (m, a) => { m.position.set(X(a.x), Y(a.y), a.mode === 'stuck' ? 0.1 : 0); m.rotation.set(0, 0, -a.a); m.scale.setScalar(a.big ? 2 : 1); });
      thorns(rocks.filter(r => r.thorn && seen(r.x)), (m, r) => { m.position.set(X(r.x), Y(r.y), 0); m.rotation.z = -Math.atan2(r.vy, r.vx); });
      stars(sparks.filter(c => seen(c.x)), (m, c) => { const k = c.age / CLASH.shines, z = c.big ? (back ? 1.53 : 2.1) : 1.15, u = m.userData; m.position.set(X(c.x), Y(c.y), 0.35); u.s.rotation.z = c.a + 0.4; u.s.scale.setScalar(z * 3.6 * (0.55 + 0.6 * Math.sqrt(k)) * (1 - k * k)); u.r.scale.setScalar(z * (0.25 + 1.5 * Math.sqrt(k))); u.r.material.opacity = 1 - k; u.h.scale.setScalar(z * 4.5 * (1 - k)); });
      // The next attack starts after the one train of leaves has gone.
      let leaves = null;
      for (let i = 0; i < rolls.length; i++) if (rolls[i].leaves && seen(rolls[i].x)) leaves = rolls[i];
      sweep(leaves);
      dust(rolls.filter(w => !w.wine && !w.leaves && seen(w.x)), (m, w) => { m.position.set(X(w.x), 0, 0); m.scale.set(w.d, 0.9 + Math.sin(now * 30) * 0.12, 1); m.userData.f.forEach((q, i) => { const a = -now * 13 + i * 1.26; q.position.set(Math.cos(a) * 0.6, 0.62 + Math.sin(a) * 0.5, -1.2 + i * 0.6); q.rotation.set(0.3 * i, a, a * 1.3); }); });
    },
    eye: () => ({tall: !awake() || Math.abs(boss.x - p.x) > 460 || boss.form === 'archer' ? 0 : ['leapWarn', 'leap', 'shakeWarn', 'shake'].includes(boss.mode) ? 1.9 : boss.form === 'stag' ? 0.9 : 1.13}), // the eye steps back for the stag and the bow, more when they rear up
    near: () => { const y = {stag: 330, archer: 185}[boss.form] ?? 350; return {x0: boss.x - (boss.form === 'archer' ? 110 : 170), x1: boss.x + 170, y0: boss.y - y, y1: GROUND_Y}; }, // on a phone: the stag with its antlers, the garden bow to its top
    view(at, eye) { if (state === 'ending') screen.last.uniforms.white.value = Math.min(1, ending / 1.2); const low = camera.aspect < 1.6 ? 0 : 0.5 * (1 - eye.far) * (1 - eye.close); return {...at, cy: at.cy - low - 2.4 * eye.port, dist: at.dist * (1 - 0.2 * eye.port)}; }, // a little lower than in the garden: more of the wine. port: the royal gate is not as high as level 1's port, so the eye needn't step back so far
    // Through the gate and up its stairs: a last look over the hedges from above.
    leave(camera, t) { const k = smooth(1.2, 6.5, t), x = X(gate?.x ?? p.x) + 3.6; camera.fov = 46; camera.position.set(x - 14 + t * 0.35, lerp(4, 13, k), lerp(23, 20, k)); camera.lookAt(x - 7 + t * 0.2, lerp(5, 12, k), -30); camera.updateProjectionMatrix(); focus.set(x, 6, 0); screen.last.uniforms.white.value = 1 - smooth(1.2, 2.4, t); },
    hour(n) {
      laneDepth.value = camera.position.z;
      skySide.value = clock.turn == null ? smooth(0, .22, Math.abs(n.night - .5)) : 1;
      sky3.u.sunC.value.multiplyScalar(skySide.value);
      const disc = sky3.u.daySun.value;
      if (clock.turn == null) {
        // Use the eased solar direction, including the last seconds before
        // dusk. Both grazing light and disc colour follow the same crossing.
        const west = -.5*n.light.x / (.88*n.light.z);
        sunset.value = lastSet = disc.z*smooth(.71,.95,west)*(1.-smooth(.28,1,clock.light));
        // The hedges and cypresses stay where they are. The sun lingers in the open
        // sky between them and passes quicker behind the leaves, from right to left.
        const hourOfSun = Math.acos(Math.max(-1, Math.min(1, -west))) / Math.PI, held = disc.z*(1.-smooth(.6,1,clock.light));
        let i = 1; while (i < sunStops.length - 1 && hourOfSun > sunStops[i][0]) i++;
        const [t0, x0] = sunStops[i-1], [t1, x1] = sunStops[i];
        disc.x = lerp(disc.x, lerp(x0, x1, clamp01((hourOfSun - t0) / (t1 - t0))), held);
        // Low in the morning gap; it sinks behind the western hedge only at the very end.
        disc.y = lerp(disc.y - held*.052*(1 - smooth(.10, .26, hourOfSun)), .2055, held*smooth(.66, .76, hourOfSun)) - .12*held*smooth(.92, 1, hourOfSun);
        // Narrow screens keep it inside the picture as well.
        disc.x = Math.max(disc.x, -.280 * Math.min(2.4, camera.aspect));
        // In the gap beside the western hedge it can sink; over the hedge it stays high.
        disc.y -= .022 * held * smooth(.545, .582, -disc.x);
        lowSun.value = smooth(.70, .82, hourOfSun);
        lastSun.copy(disc);
        day.value = lastDay = disc.z * (1 - smooth(.28, 1, clock.light));
      } else {
        // A red turn can start in daylight.
        const k = smooth(0, .32, clock.turn / RED.turn);
        sunset.value = lastSet * (1 - k);
        day.value = lastDay * (1 - k);
        if (day.value) {
          const d = sky3.u.sunD.value;
          disc.set(lerp(lastSun.x, d.x / -d.z, k), lerp(lastSun.y, d.y / -d.z, k), lastSun.z * (1 - k));
        }
      }
      if (sunset.value) {
        const k = sunset.value;
        n.light.y *= 1 - .54*k;
        n.light.normalize();
        n.sun.lerp(amber,.69*k);
        n.fog.lerp(claret,.91*k);
        n.hemi[0].lerp(claret,.26*k);
        n.power *= 1 + .10*k;
        n.exposure *= 1 + .05*k;
      }
      // The court's screen-space rays need the same centre as the shafts.
      n.dir = sky3.u.sunD.value;
      if (day.value) n.dir = visibleSun.set(disc.x, disc.y, -1).normalize().lerp(n.dir, 1 - day.value);
      wine.uniforms.uSunLine.value = disc.x / (1 - disc.y*.063);
    },
    sky(n, L) {
      const hour = smooth(.15, .95, clock.turn == null ? clock.light : L);
      const evening = FINE ? shared.uFine.value : hour * (1 - moods.glade);
      const red = n.red || 0;
      huntTone.value.set(hour * evening, evening * smooth(1.46, 1.99, L) * (1 - red), evening * red);
      [scene.fog.near, scene.fog.far] = [0, 1].map(i => KEYS.reduce((v, k) => lerp(v, MIST[k][i], moods[k] || 0), OPEN[i]));
      // In the rose court the high arches still catch the late shafts.
      W.air(focus.x, n.light, clamp01(n.strength / 4.5) * (1 - clamp01(L - 1) * 0.6), n.fog, day.value * (1 - moods.court), camera.position);
      const w = W.canal.uniforms;
      for (const k in WINE) mixed(w[k].value, WINE[k], L);
      // Night on the canal follows the sky. Leave the lamps in the mirror warm.
      const k = huntTone.value;
      w.deep.value.lerp(blueBed, k.y);
      w.sky.value.lerp(blueSky, k.y);
      w.tint.value.lerp(blueTint, k.y);
    },
    lamps(all) { if (shared.uFine.value) lightPools(); W.canal.glow(all.slice(0, 8).map(l => ({x: l[0], y: l[1], z: l[2], colour: l[3], strength: l[4] * 0.9}))); },
    water(dt) { W.wet(dt, focus.x); },
    sharp(level) { W.canal.setQuality(PHONE ? 'low' : ['high', 'medium', 'medium', 'low'][level]); },
    get golem() { return golem; }, get forms() { return forms; },
  };
}
