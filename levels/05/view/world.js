// Pearl Lowlands: the high quay, the sea floor with its sand, the water that rises over it, black stacks with glowing weed, and the castle's round wall far behind.
// makeWorld() returns W with trees(), fell(), falls(), update() ... for core/view/view.js; tide(dt) moves the water, the quay, the wave and the net.
// The quay's deck is y = 0, the sea floor y = LOW (rules/tide.js: BED).
import {createLiquid} from '../water/canal-water.js';
import * as T from 'three';
import {X, Y, S, rnd, lerp, clamp01, smooth} from './kit.js';
import {shared, solid, PHONE} from './mat.js';
import {split} from './parts.js';
import {M, still, many, figure} from './models.js';
import {loadGlb} from './glb.js';
import {inside} from './inside.js';
import {LOOK, weigh} from './areas.js';

// ?grass=today keeps the old floor and skips the picture.
let grass = new URLSearchParams(location.search).get('grass') === 'today' ? null : await import('./grass.js');
if (PHONE && !grass?.PHONE_GRASS) grass = null;
if (grass && !await grass.loadGrass()) grass = null; // the painting is lost: the floor without its plants

const rgb = h => { const c = new T.Color(h); return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`; };
export const LOW = -BED * S, LAND = {from: -120, to: 328, water: () => Y(sea.y), rest: LOW - 0.6}, NATURE = []; // water: where a float lies on it, rest: where it stands at the lowest
export const QUAY_ROWS = [0, -4.8, -9.6], UNDER_WALL = {model: 'quay', rows: QUAY_ROWS, deep: -LOW, front: 3.8}; // the quay is three tiles deep. UNDER_WALL: the place of the next wall shows a piece of it too (view/plot.js), because the quay only grows once the wall stands
const own = {still: false}, HARD = {joints: false}, WEED = {'*': 'enamel'};
const TREES = ['coral-tree-a', 'coral-tree-b'], STACKS = ['stack-a', 'stack-b', 'stack-c'];
const FILES = {quay: HARD, 'quay-end': HARD, bed: HARD, 'oyster-a': HARD, 'oyster-b': HARD, spat: HARD, wrack: HARD, kelp: HARD, marker: HARD, net: HARD, 'way-in': {}, 'ledge-a': HARD, 'ledge-b': HARD, 'ledge-c': HARD, 'coral-tree-a': {}, 'coral-tree-b': {}, ...Object.fromEntries(STACKS.map(k => [k, {joints: false, kinds: {'basalt*': 'stone', 'kelp crust': 'enamel'}}]))};
export async function loadLand(onPart) {
  await Promise.all([...Object.entries(FILES).map(([k, o]) => loadGlb({[k]: {url: `tide/${k}.glb`, ...o}}, '', onPart).catch(() => console.info('no model yet', k))), inside('tide/vault.glb', {near: 0.86, far: 0.98, tall: 0.62, down: -58}).then(h => { own.hall = h; h.group.traverse(o => { if (o.isMesh) { const m = o.material; m.transparent = true; m.depthWrite = false; m.side = T.FrontSide; m.uniforms.uSolar = solar; m.fragmentShader = 'uniform vec4 uSolar;'+m.fragmentShader.replace(/,1\.\);\s*\}?\s*$/, ',mix(.34,.10,uSolar.w));}'); o.renderOrder = -5; } }); onPart?.(); })]);
  if (M.bed) for (const g of M.bed.solid) { const c = g.attributes.color; if (!c.toned) { c.toned = true; for (let i = 0; i < c.count; i++) c.setXYZ(i, Math.min(1, c.getX(i) * 1.08), Math.min(1, c.getY(i) * 1.55), Math.min(1, c.getZ(i) * 1.95)); } } // the paler, cooler sand of the ground around it
  for (const k of TREES) if (M[k]) { M[k + '-top'] || split(k, 'crown', k + '-top', k + '-stump'); }
}

// A ledge of the sea floor for a landing (RUINS): the giant clam and the wreck stand low, the black rock high. Its feet are drawn out to the sand; the landing keeps its shape.
export function ledge(l) {
  const deep = Y(l.y) - LOW + 0.35, name = deep > 8 ? 'ledge-a' : deep > 5 || l.art === 1 ? 'ledge-b' : 'ledge-c', g = still(name), k = (deep - 0.9) / 4.1;
  g.traverse(o => { if (!o.isMesh) return; o.geometry = o.geometry.clone(); const a = o.geometry.attributes.position; for (let i = 0; i < a.count; i++) { const y = a.getY(i); if (y < -0.9) { a.setY(i, -0.9 + (y + 0.9) * k); a.setZ(i, a.getZ(i) - 1.7 * smooth(-0.9, -2, y)); } } }); // whoever walks below passes in front of its feet
  g.position.set(X(l.x + l.w / 2), Y(l.y), -0.95); g.scale.x = l.w * S / 6; return g;
}

/* ---------- the shape of the sea floor. The same lines in JS (where things stand) and GLSL (where the water meets the sand) ---------- */
const {sin, cos} = Math, frontAt = x => 3.3 + 0.38 * sin(x * 0.31) + 0.22 * sin(x * 0.83 + 1), backAt = x => -15.5 - 1.7 * sin(x * 0.13 + 2) - 0.8 * sin(x * 0.37);
export function groundAt(x, z) { const f = frontAt(x), b = backAt(x); return LOW - 0.03 - 2.8 * smooth(f - 0.4, f + 2.6, z) - 2.8 * smooth(b, b - 5, z) + smooth(-3.6, -8, z) * (0.28 + 0.26 * sin(x * 0.23 + z * 0.4) + 0.12 * sin(x * 0.7 - z)); }
const LAND_GLSL = `float landAt(vec2 p){float f=3.3+.38*sin(p.x*.31)+.22*sin(p.x*.83+1.),b=-15.5-1.7*sin(p.x*.13+2.)-.8*sin(p.x*.37);return ${(LOW - 0.03).toFixed(3)}-2.8*smoothstep(f-.4,f+2.6,p.y)-2.8*(1.-smoothstep(b-5.,b,p.y))+(1.-smoothstep(-8.,-3.6,p.y))*(.28+.26*sin(p.x*.23+p.y*.4)+.12*sin(p.x*.7-p.y));}`;
export const solar = {value: new T.Vector4(0, 0, 1, 0)};
shared.uSea = {value: LAND.rest};

export function makeWorld(scene, sky) {
  const W = {}; scene.add(sky.mesh); shared.uMoss.value.set(LOOK.overgrow);
  const inject = (m, tag, f) => { m.onBeforeCompile = s => { Object.assign(s.uniforms, shared); f(s); }; m.customProgramCacheKey = () => tag; return m; };
  /* ---------- sand ---------- */
  const xs = [], zs = []; for (let x = LAND.from; x <= LAND.to; x += 1.3) xs.push(x); for (let z = -24; z < -8; z += 1.3) zs.push(z); for (let z = -8; z <= 7.5; z += 0.5) zs.push(z);
  const gp = [], gi = []; for (const z of zs) for (const x of xs) gp.push(x, groundAt(x, z), z);
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) { const a = j * xs.length + i, b = a + xs.length; gi.push(a, b, a + 1, b, b + 1, a + 1); }
  const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(gp, 3)); gg.setIndex(gi); gg.computeVertexNormals();
  const ground = W.ground = new T.Mesh(gg, inject(new T.MeshStandardMaterial({roughness: 1, envMapIntensity: 0.5}), 'sand', s => {
    s.uniforms.uSolar = solar;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;uniform vec4 uSolar;uniform float uTime,uSea,uTownR;vec2 gN;float gW;
      float h21(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
      float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
      float rip(vec2 p){float w=vn(p*.55)*2.6+vn(p*1.7)*.5;return .5+.5*sin(p.x*5.2+p.y*2.1+w*3.);}`).replace('#include <color_fragment>', `
      vec2 q=vW.xz;float r=rip(q),e=.03;gN=vec2(rip(q+vec2(e,0.))-r,rip(q+vec2(0.,e))-r)/e*.05;float n=vn(q*.35),g=h21(floor(q*42.));
      vec3 c=mix(${rgb(LOOK.sand[0])},${rgb(LOOK.sand[1])},smoothstep(.25,.8,n+.25*r));c*=.86+.16*r+.10*(g-.5);c=mix(c,${rgb(LOOK.sand[2])},smoothstep(.62,.85,vn(q*.21+9.))*.5);
      c=mix(c,vec3(.55,.45,.62),step(.985,h21(floor(q*9.)))*.45);
      // wet where the last wave ran, and pools of moonlight on it
      gW=max(smoothstep(.65,.05,vW.y-uSea),smoothstep(.55,.75,vn(q*vec2(.22,.5)+3.))*.8);c*=mix(1.,.62,gW);c=mix(c,vec3(.05,.20,.24),smoothstep(-2.6,-3.6,vW.y)*.8);
      diffuseColor.rgb=c*mix(vec3(1.),vec3(.82,.72,.68),uSolar.w);`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.92,.22,gW);').replace('#include <normal_fragment_maps>', 'normal=normalize(normal+(viewMatrix*vec4(-gN.x,0.,-gN.y,0.)).xyz*(1.-.7*gW));');
  })); ground.receiveShadow = true; ground.frustumCulled = false; ground.renderOrder = 2; scene.add(ground);
  W.lay = (x, r = 1e4) => { const n = xs.length - 1, one = (zs.length - 1) * 6; let a = 0, b = n; while (a < n - 1 && xs[a + 1] < x - r) a++; while (b > a + 1 && xs[b - 1] > x + r) b--; gg.setDrawRange(a * one, (b - a) * one); }; W.thick = W.graze = () => {}; // no meadow here
  W.grass = {geometry: {}}; W.water = {material: {uniforms: Object.fromEntries(['fogColor', 'deep', 'shallow', 'glint'].map(k => [k, {value: new T.Color()}]))}, getRenderTarget: () => ({setSize() {}})}; W.farMats = []; W.far = new T.Group(); // what view.js asks for and this land doesn't have
  const vault = own.hall; scene.add(vault.group); vault.group.userData.rear3 = true; /* it stands wholly behind the road: core/view/backdrop.js */
  W.around = (camera, n, u, along) => { vault.haze.value.copy(n.fog); vault.top.value.copy(u.mid.value).lerp(u.top.value, 0.45); vault.sun.value.copy(n.light); vault.sunCol.value.copy(n.sun).multiplyScalar(0.4 + 0.12 * n.strength); vault.follow(camera, along); };

  /* ---------- the sea: one sheet of water in front of the sand and behind it. It rises at dusk ---------- */
  const canal = W.canal = createLiquid(T, {preset: 'tide', x: (LAND.from + LAND.to) / 2, length: 1500, farZ: -420, nearZ: 26, y: LAND.rest, own: false, most: [960, 640], land: LAND_GLSL}); canal.mesh.renderOrder = 1; canal.mesh.layers.set(1); scene.add(canal.mesh); ground.layers.set(1);
  // Keep the broken column of light directly under the moving sun. The
  // surface already has a wave slope and grain, also on the phone.
  const surface = canal.mesh.material;
  surface.uniforms.uSolar = solar;
  surface.uniforms.uTideTone = shared.uTideTone;
  surface.vertexShader = 'varying vec2 viewX;\n'+surface.vertexShader.replace('#include <fog_vertex>', 'viewX=gl_Position.xw;\n#include <fog_vertex>');
  surface.fragmentShader = 'uniform vec4 uSolar,uTideTone,uSetting;varying vec2 viewX;\n'+surface.fragmentShader
    // Once the tide covers the shelf, its steep drop is no longer a
    // shoreline. Spread the shallows over the slope, keeping the same mirror.
    .replace('.34*smoothstep(1.3,.0,shore)', `mix(.34*(1.-smoothstep(0.,1.3,shore)),
      .16*(1.-smoothstep(.12,1.58,world.y+2.4))*(1.-smoothstep(-2.,8.,p.y+.3*wave)),
      smoothstep(-2.49,-2.39,world.y)*smoothstep(-13.,-5.,p.y))`)
    .replace('if(shore<1.6)', 'if(shore<1.6 || (world.y>-2.49 && world.y<-.82))')
    .replace('colour+=vec3(.55,.85,.88)', 'colour+=(1.-smoothstep(-2.49,-2.43,world.y))*vec3(.55,.85,.88)')
    .replace('#include <tonemapping_fragment>', `
    // Keep the bright reflected lamps above the colour of the deep water.
    vec3 tide=gl_FragColor.rgb;
    float shade=1.-smoothstep(.05,.42,max(tide.r,max(tide.g,tide.b)));
    vec3 tintDeep=uTideTone.x*vec3(-.81,.94,.33)
                 +uTideTone.y*vec3(-.54,-.22,-.1)
                 +uTideTone.z*vec3(-.17,.23,.74)
                 +uTideTone.w*vec3(-.68,-.31,-.07);
    gl_FragColor.rgb*=1.+shade*tintDeep;
    if(uSolar.w>0. && world.z>0.){
      float dx=(.5+.5*viewX.x/viewX.y-uSolar.x)*uSolar.z+.045*wave;
      float band=1.-smoothstep(.0,.062,abs(dx));
      float flash=smoothstep(.035,.38,wave+.26*(grain-.5));
      gl_FragColor.rgb+=uSolar.w*smoothstep(0.,2.55,world.z)*band*band*(.06+2.1*flash)*vec3(1.,.75,.34)*mix(vec3(1.),uSetting.rgb,uSetting.a);
    }
    #include <tonemapping_fragment>`);
  let drop = 1; W.wet = (dt, x) => { canal.update(dt); if ((drop -= dt) < 0) { drop = 0.7 + Math.random() * 1.4; canal.ripple(x + (Math.random() - 0.5) * 26, 5 + Math.random() * 5, 0.25 + Math.random() * 0.3); } };

  /* ---------- what grows and lies on the sea floor ---------- */
  const chunks = [], plant = (names, cx, o = {}) => { for (const [name, list] of Object.entries(names)) { if (!list.length || !M[name]) continue; const g = many(name, list, 0, {shadow: o.shadow, solid: o.solid}); if (o.layer) g.traverse(m => m.layers.set(o.layer)); scene.add(g); chunks.push({g, x: cx, r: o.r || 60, fine: !!o.fine}); } }, put = (o, name, e) => (o[name] ||= []).push(e), on = (x, z, e = {}) => ({x, z, y: groundAt(x, z) - (e.sink || 0.03), ...e});
  const shells = [];
  const swayMat = solid({tag: 'weed', sways: true}), bedOn = !!M.bed;
  for (let cx = LAND.from; cx < LAND.to; cx += 24) {
    const near = {}, floor = {}, back = {}, far = {}, nest = weigh('nest', cx + 12), deep = weigh('deep', cx + 12), R = (i, k) => rnd(i, cx * 1.7 + k);
    if (bedOn) for (let i = 0; i < 3; i++) put(floor, 'bed', {x: cx + 4 + i * 8, z: 0.4, y: LOW, turn: 0});
    // pearls in open shells, in small groups: in front of the road and behind it
    for (let i = 0; i < 3; i++) { if (R(i, 2) < 0.25) continue; const x0 = cx + (i + R(i, 3)) * 8, back_ = R(i, 4) < 0.6, z0 = back_ ? -3.4 - R(i, 5) * 3.5 : 2.5; for (let j = 0; j < 1 + Math.floor(R(i, 6) * 3); j++) { const x = x0 + (j - 0.5) * 1.3 + R(i * 7 + j, 7) * 0.5, z = z0 + (R(i * 7 + j, 8) - 0.5) * (back_ ? 1.4 : 0.4); put(near, R(i * 5 + j, 9) < 0.5 ? 'oyster-a' : 'oyster-b', on(x, z, {s: (back_ ? 0.8 : 0.5) * (0.6 + R(i * 9 + j, 10) * 0.6), turn: (R(i * 3 + j, 11) - 0.5) * 1.3})); } }
    for (let i = 0; i < 2 + deep * 5; i++) { const x = cx + R(i, 12) * 24, z = -5 - R(i, 13) * 8;
      if (PHONE && grass?.replacesKelp(x)) continue;
      put(near, 'kelp', on(x, z, {s: 0.8 + R(i, 14) * 0.8, turn: R(i, 15) * 6.28})); }
    if (deep > 0.4) for (let i = 0; i < 4; i++) { const x = cx + (i + R(i, 16)) * 6, z = -8.6 - R(i, 17) * 5; put(back, TREES[R(i, 18) < 0.65 ? 0 : 1], on(x, z, {s: 1.15 + R(i, 19) * 0.6, turn: R(i, 20) * 6.28, sink: 0.1})); }
    if (R(1, 21) < 0.5 && nest < 0.5) { const x = cx + R(1, 22) * 24; put(near, 'marker', on(x, -3.2, {turn: R(1, 23) - 0.5, s: 1.1, sink: 0.2})); }
    // black stacks in the water behind, in two rows with gaps for the moon
    for (let i = 0; i < 2; i++) if (R(i, 30) < (nest > 0.5 ? 0.9 : 0.66)) { const s = 0.8 + R(i, 31) * 0.55; put(back, STACKS[Math.floor(R(i, 32) * 3)], {x: cx + (i + R(i, 33) * 0.7) * 12, z: -23 - R(i, 34) * 9, y: LOW - 1.2, s: s * 1.15, tall: 0.6 + R(i, 35) * 0.55, turn: (R(i, 36) - 0.5) * 2.4}); }
    if (cx % 48 === 0 || nest > 0.5) put(far, STACKS[Math.floor(R(5, 40) * 3)], {x: cx + R(5, 41) * 24, z: -58 - R(5, 42) * 30, y: LOW - 2, s: 2.2 + R(5, 43) * 1.4, tall: 0.75, turn: R(5, 44) * 6.28});
    if (grass) shells.push(...(near['oyster-a'] || []), ...(near['oyster-b'] || []));
    plant(floor, cx + 12, {r: 44, layer: 1}); plant(near, cx + 12, {r: 42, shadow: true, solid: null}); plant(back, cx + 12, {r: 62, shadow: true}); plant(far, cx + 12, {r: 130});
  }

  /* ---------- the quay: tiles of 8 m, three deep. New ones come up from the water when the wall moves out ---------- */
  const TILE = 8, ROWS = M.quay ? QUAY_ROWS : [0], stairs = new T.Group();
  if (!M['quay-end']) { const m = new T.MeshStandardMaterial({color: '#5b3a35', roughness: 0.8}); for (let i = 0; i < 8; i++) { const b = new T.Mesh(new T.BoxGeometry(SLIP * S / 8 + 0.02, 0.14, 3.4), m); b.position.set((i + 0.5) * SLIP * S / 8, -(i + 0.5) * BED * S / 8 - 0.07 + 0.08, 0); b.castShadow = b.receiveShadow = true; stairs.add(b); } } else stairs.add(still('quay-end'));
  const deck = new T.Mesh(new T.BoxGeometry(1, 0.3, 14.6), solid({tag: ''})), tiles = [], hold = name => { const g = many(name, [], 0, {max: 90, shadow: true, wide: true}); scene.add(g); return g; }, quays = M.quay ? hold('quay') : null, behind = M.quay ? many('quay', [], 0, {max: 60, shadow: false, wide: true}) : null, spats = M.spat ? hold('spat') : null, D = new T.Object3D();
  if (behind) { behind.traverse(m => m.layers.set(1)); scene.add(behind); } // the rows further back: no shadows under the deck, not in the mirror
  if (!quays) { const g = new T.BoxGeometry(8, 0.28, 14.4).toNonIndexed(), n = g.attributes.position.count; g.translate(0, -0.14, -4.8); g.setAttribute('color', new T.BufferAttribute(new Float32Array(n * 3).map((_, i) => [0.34, 0.2, 0.17][i % 3]), 3)); g.setAttribute('_kj', new T.BufferAttribute(new Float32Array(n * 2).map((_, i) => i % 2 ? 0 : 5), 2)); const m = W.plain = new T.InstancedMesh(g, solid({tag: ''}), 90); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); }
  const endA = stairs, endB = stairs.clone(), endC = stairs.clone(); scene.add(endA, endB, endC); endC.scale.x = -1; let laid = '', gone = 0;
  function layQuay(x) { // draws only the tiles near x
    const end = X(quay.end), goal = X(quayEnd()), from = LAND.from, n = Math.max(1, Math.round((goal - from) / TILE)), w = (goal - from) / n, wreck = quay.end < DECK[1], list = []; const key = [end.toFixed(1), goal, Math.round(x / 4)].join(); if (key === laid) return; laid = key;
    for (let i = 0; i < n; i++) { const c = from + (i + 0.5) * w, up = clamp01((end - c + w * 0.5) / w); if (Math.abs(c - x) < 44 && up > 0.01) list.push([c, w / TILE, -5 * (1 - smooth(0, 1, up))]); }
    if (wreck) { const a = X(DECK[0]), b = X(DECK[1]), k = Math.round((b - a) / TILE); for (let i = 0; i < k; i++) if (Math.abs(a - x) < 60) list.push([a + (i + 0.5) * (b - a) / k, (b - a) / k / TILE, 0]); }
    const lay = (g, rows, dy = 0, dz = 0) => { let i = 0; for (const [c, s, y] of list) for (const z of rows) { if (i >= 90) break; D.position.set(c, y + dy, z + dz); D.rotation.set(0, 0, 0); D.scale.set(s, 1, 1); D.updateMatrix(); for (const m of g.isInstancedMesh ? [g] : g.children) m.setMatrixAt(i, D.matrix); i++; } for (const m of g.isInstancedMesh ? [g] : g.children) { m.count = i; m.visible = i > 0; m.instanceMatrix.needsUpdate = true; } };
    if (quays) { lay(quays, ROWS.slice(0, 1)); lay(behind, ROWS.slice(1)); } else lay(W.plain, [0]); if (spats) lay(spats, [2.32], -0.32);
    endA.position.set(end, 0, 0); endB.visible = endC.visible = wreck; endB.position.set(X(DECK[1]), 0, 0); endC.position.set(X(DECK[0]), 0, 0);
  }

  /* ---------- the net of the quay ---------- */
  const net = new T.Group(); if (M.net) net.add(still('net')); scene.add(net); const fluff = new T.MeshBasicMaterial({color: new T.Color('#dffcff').multiplyScalar(1.05)});

  /* ---------- a wave that runs home along the sand ---------- */
  const PROFILE = [[6.4, -0.05], [4.6, 0.22], [3.1, 0.62], [2, 1.1], [1.1, 1.52], [0.35, 1.76], [-0.35, 1.78], [-0.95, 1.55], [-1.3, 1.18], [-1.22, 1.02], [-0.85, 1.2], [-0.5, 1.12], [-0.32, 0.8], [-0.4, 0.42], [-0.8, 0.14], [-1.5, 0]];
  const curve = new T.CatmullRomCurve3(PROFILE.map(([x, y]) => new T.Vector3(x, y, 0))), wg = (() => { const p = [], uv = [], ix = [], N = 46, K = 22; for (let i = 0; i <= N; i++) { const q = curve.getPoint(i / N); for (let j = 0; j <= K; j++) { p.push(q.x, q.y, j / K); uv.push(i / N, j / K); if (i && j) { const a = i * (K + 1) + j; ix.push(a, a - 1, a - K - 1, a - 1, a - K - 2, a - K - 1); } } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g; })();
  const waveMat = () => new T.ShaderMaterial({side: T.DoubleSide, transparent: true, uniforms: {uTime: shared.uTime, uSunCol: shared.uSunCol, tall: {value: 1}, depth: {value: 1}, seed: {value: 0}},
    vertexShader: `uniform float uTime,tall,seed;varying vec2 u;varying vec3 w;void main(){u=uv;float z=uv.y,ends=smoothstep(0.,.16,z)*smoothstep(1.,.9,z);vec3 p=position;float h=ends*tall*(.9+.14*sin(z*9.+uTime*3.+seed)+.06*sin(z*23.-uTime*5.));p.y*=h;p.x*=.5+.5*tall;p.x+=(sin(z*5.+seed+uTime*1.3)*.28+sin(z*2.2+seed)*.5);p.z=mix(-9.5,4.2,z);vec4 a=modelMatrix*vec4(p,1.);w=a.xyz;gl_Position=projectionMatrix*viewMatrix*a;}`,
    fragmentShader: `uniform float uTime,seed;uniform vec3 uSunCol;varying vec2 u;varying vec3 w;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    void main(){float z=w.z,s=u.x;float lines=n(vec2(z*7.+n(vec2(s*5.,z))*1.4,s*2.2-uTime*1.5+seed));float thin=pow(lines,3.);vec3 c=mix(vec3(.02,.30,.38),vec3(.05,.62,.66),smoothstep(.05,.52,s));c=mix(c,vec3(.02,.36,.46),smoothstep(.60,.95,s)*.7);c+=vec3(.45,.9,.86)*thin*.75;
      float lip=smoothstep(.09,.0,abs(s-.53+.03*n(vec2(z*3.,uTime*2.)))),froth=n(vec2(z*9.,s*30.-uTime*2.));c=mix(c,vec3(.92,1.08,1.1),lip*step(.3,froth+lip*.35));float foot=smoothstep(.93,1.,s)+smoothstep(.10,.0,s);c=mix(c,vec3(.8,1.,1.),clamp(foot*step(.38,froth),0.,1.)*.85);
      float a=smoothstep(0.,.05,u.y)*smoothstep(1.,.96,u.y)*smoothstep(.0,.05,s);gl_FragColor=vec4(c,a*.96);}`});
  const spray = new T.IcosahedronGeometry(0.075, 0), makeWave = () => { const g = new T.Group(), m = new T.Mesh(wg, waveMat()), f = new T.InstancedMesh(spray, fluff, 90); m.frustumCulled = f.frustumCulled = false; m.renderOrder = 3; g.add(m, f); g.visible = false; scene.add(g); return {g, m, f}; }, surge = makeWave(), blows = [makeWave(), makeWave(), makeWave()];
  function roll(q, x, y, tall, t, dir = 1) { q.g.visible = true; q.g.position.set(x, y, 0); q.g.scale.x = dir; q.m.material.uniforms.tall.value = tall; for (let i = 0; i < 90; i++) { const a = (t * (0.9 + rnd(i, 1) * 0.9) + rnd(i, 2)) % 1, z = rnd(i, 3); D.position.set(-0.9 * tall + (rnd(i, 4) - 0.5) * 1.2 + a * 1.3 * (rnd(i, 5) - 0.25), tall * (1.62 + a * (1.2 + rnd(i, 6)) - a * a * 2.6) * Math.min(1, Math.min(z, 1 - z) * 7), -9.5 + z * 13.7); D.rotation.set(a * 9, i, 0); D.scale.setScalar((1 - a) * (0.5 + rnd(i, 7) * 1.3)); D.updateMatrix(); q.f.setMatrixAt(i, D.matrix); } q.f.instanceMatrix.needsUpdate = true; }

  let sea3 = LAND.rest, netUp = 0;
  W.tide = (dt, x, t, {surge: w = sea.surge, y = sea.y} = {}) => {
    if (planted && Math.round(quay.end / 40) !== planted) W.trees(...woods); // the quay grew over some trees
    sea3 = Y(y) + 0.035 * sin(t * 0.8) * (own.still ? 0 : 1); canal.rise(sea3); shared.uSea.value = Math.max(sea3, shared.uSea.value - dt * 0.05); layQuay(x);
    if (w && Math.abs(X(w.x) - x) < 40) { roll(surge, X(w.x), Y(LEVEL.floor(w.x)), Math.min(1, w.age * 1.4) * Math.min(1, (w.x - w.to) / 40 + 0.15), t); if (Math.random() < dt * 9) canal.ripple(X(w.x), 4.6 + Math.random() * 2, 0.8); } else surge.g.visible = false;
    const list = sweeps.filter(w => Math.abs(X(w.x) - x) < 45); blows.forEach((q, i) => { const w = list[i]; if (!w) { q.g.visible = false; return; } roll(q, X(w.x), LOW, 0.62, t + i, -w.d); });
    // the net hangs at the end of the quay; hauled in, it swings up to the deck
    netUp += ((sea.net > 0 ? Math.sin(Math.min(1, sea.net) * Math.PI) : 0) - netUp) * (1 - Math.exp(-dt * 9)); net.position.set(X(quay.end) + 0.5, 0.35 + netUp * 1.7, 2.75); net.rotation.set(0.05 * sin(t * 1.1) - netUp * 0.35, 0.25, 0.03 * sin(t * 0.7)); net.visible = Math.abs(net.position.x - x) < 40;
  };

  /* ---------- landmarks: the diving bell Sella came in with, rocks at both ends ---------- */
  const marks = W.marks = [], mark = (name, x, z, o = {}) => { if (!M[name]) return; const g = still(name, 0); g.position.set(x, o.y ?? groundAt(x, z), z); g.rotation.y = o.turn || 0; g.scale.setScalar(o.s || 1); scene.add(g); marks.push({g, x}); return g; };
  if (M['way-in']) { const f = figure('way-in'); f.J.door.rotation.y = 1.25; f.root.position.set(-53.6, 0, -2.6); f.root.rotation.y = 0.35; f.root.scale.setScalar(0.95); scene.add(f.root); marks.push({g: f.root, x: -53.6}); } for (const [x, z, t, k] of [[-67.2, -4, 1.2, 1.3], [-75.2, 3, 0.4, 1.4]]) mark('stack-a', x, z, {turn: t, s: k, y: LOW - 1});
  for (const [x, z, t, k] of [[306, -9, -1.3, 1.5], [313, 2, -1.6, 1.5], [297, -24, -0.6, 1.9], [271, -27, 0.6, 1.7]]) mark('stack-b', x, z, {turn: t, s: k, y: LOW - 1});

  /* ---------- coral trees that can be cut. Where the quay grows over them they are gone ---------- */
  const has = k => !!M[k], kindOf = o => TREES[/teal|oak/.test(o.kind) ? 0 : 1], road = {}; for (const k of TREES.flatMap(k => [k + '-stump', k + '-whole'])) { if (k.endsWith('whole') ? !has(k.slice(0, -6)) : !has(k)) continue; road[k] = many(k.replace('-whole', ''), [], 0, {max: 90, shadow: true, wide: true}); scene.add(road[k]); }
  const sizeOf = i => 0.92 + rnd(i, 61) * 0.25, treeZ = r => -3.2 - r * 2.4;
  let grown = {}, stood = [0, 1e4], woods = null, planted = 0; W.treeZ = (x, r) => treeZ(r); W.trees = (list, hidden) => { woods = [list, hidden]; planted = Math.round(quay.end / 40); grown = {}; list.forEach((o, i) => { const k = kindOf(o) + (o.cut ? '-stump' : '-whole'), r = rnd(i, 60), x = X(o.x); if (o.x < quay.end + 30 || hidden(o.x) || o.x > DECK[0] - 30 && o.x < DECK[1] + 30) return; D.position.set(x, groundAt(x, treeZ(r)) - 0.06, treeZ(r)); D.rotation.set(0, r * 6.28, 0); D.scale.setScalar(sizeOf(i)); D.updateMatrix(); (grown[k] ||= []).push([x, D.matrix.clone()]); }); W.stand(...stood); };
  W.stand = (x = stood[0], r = stood[1]) => { stood = [x, r]; layQuay(x); for (const k in road) { let n = 0; for (const [at, matrix] of grown[k] || []) if (Math.abs(at - x) < r && n < 90) { for (const m of road[k].children) m.setMatrixAt(n, matrix); n++; } for (const m of road[k].children) { m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; } } };
  const falling = []; W.fell = (o, i, side) => { const k = kindOf(o) + '-top'; if (!has(k)) return; const g = new T.Group(), m = still(k), r = rnd(i, 60), z = treeZ(r), s = sizeOf(i); m.rotation.y = r * 6.28; g.add(m); g.position.set(X(o.x), groundAt(X(o.x), z) - 0.06 + M[k].pivot[1] * s, z); g.scale.setScalar(s); scene.add(g); falling.push({g, t: 0, side, y: g.position.y}); };
  W.falls = dt => { for (const f of [...falling]) { f.t += dt; const k = clamp01(f.t / 1.5), hop = f.t > 1.5 ? 0.05 * Math.exp(-(f.t - 1.5) * 5) * Math.abs(sin((f.t - 1.5) * 13)) : 0; f.g.rotation.z = -f.side * (1.42 * k ** 2.6 - hop); f.g.position.y = f.y + 0.5 * k ** 4 - Math.max(0, f.t - 2.2) * 1.5; if (f.t > 4) { scene.remove(f.g); falling.splice(falling.indexOf(f), 1); } } };

  /* ---------- sparks of the sea in the air ---------- */
  { const N = 120, p = new Float32Array(N * 3); for (let i = 0; i < N; i++) p.set([rnd(i, 1) * 50, -2.6 + rnd(i, 2) * 10, -13 + rnd(i, 3) * 16], i * 3); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3));
    W.motes = new T.Points(g, new T.ShaderMaterial({transparent: true, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, uniforms: {uTime: shared.uTime, uCam: shared.uCam, uSea: shared.uSea, high: {value: 720}, c: {value: new T.Color(LOOK.motes)}}, vertexShader: 'uniform float uTime,uCam,high;varying float a;void main(){vec3 p=position;float k=p.x*7.3;p.x=mod(p.x+uTime*.12+sin(uTime*.3+k)*.5-uCam+25.,50.)-25.+uCam;p.y+=sin(uTime*.35+k)*.5;vec4 m=modelViewMatrix*vec4(p,1.);a=(.2+.8*smoothstep(.2,.95,sin(uTime*.8+k*3.)*.5+.5))*(1.-smoothstep(20.,25.,abs(p.x-uCam)));gl_Position=projectionMatrix*m;gl_PointSize=.055*(.5+.9*fract(k))*high/-m.z*1.6;}', fragmentShader: 'uniform vec3 c;varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c*smoothstep(1.,.0,d)*a*.7,1.);}'})); W.motes.frustumCulled = false; W.motes.layers.set(1); scene.add(W.motes); }

  W.castle = new T.Group(); W.castle.userData = {haze: {value: new T.Color()}, hazeAmount: {value: 0}, first: {value: 0}, relod() {}}; // no floating castle: we are inside it
  W.update = (x, hidden, near = 1, coarse = 0, behind = 0) => { for (const c of chunks) c.g.visible = Math.abs(c.x - x) < (c.fine ? c.r * near * (1 + behind * 0.5) : c.r); for (const m of marks) m.g.visible = Math.abs(m.x - x) < 90; };
  grass?.plant(W, scene, groundAt, treeZ, shells);
  return W;
}
