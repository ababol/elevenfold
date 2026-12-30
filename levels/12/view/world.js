// The land of Night Meridian: a narrow bridge that rises and dips from star bowl to star bowl with nothing below, wide terraces where the town and the camp stand, floating observatories, and a canal of liquid starlight.
// Same shape as core/view/world.js: makeWorld() returns W with trees(), fell(), falls(), update() ... for view.js. The shape of the bridge (PIECES, deckAt, floorAt) is in rules/bridge.js.
import {createLiquid} from '../water/canal-water.js';
import * as T from 'three';
import {X, S, rnd, lerp, clamp01, smooth} from './kit.js';
import {FINE, shared, solid} from './mat.js';
import {split} from './parts.js';
import {M, still, many, relod, mats, MAT} from './models.js';
import {loadGlb} from './glb.js';
import {LOOK} from './areas.js';
import {FILES} from './art.js';

export const LAND = {from: -92, to: 330, water: -0.62};
export const NATURE = ['rock-a', 'rock-b'];
export const SPOUTS = []; // no water falls into this canal
export const CANAL = {from: 2.72, to: 9.72, water: -0.5, bed: -1.7};
export const groundAt = () => 0;
const HIGH = RISE * S, BACK = -11.6, STEP = 270, FIRST = BOWLS[0]; // how high the bridge rises between two bowls; how far back the terraces reach; the planet of the last fight repeats every STEP pixels
const TREES = ['tree-a', 'tree-b'];
const BALCONY = {model: 'ledge-0', from: -1.66, deep: [1.72, 3.0], wide: 1.8, up: -0.01, near: 36}; // what a tub beside the bridge stands on: from just under the edge of the bridge so deep and so wide, in metres, and with the slope of the road; nearer to each other than `near` pixels, every second one is a deep one
export async function loadLand(onPart) {
  await loadGlb(FILES.land, '', onPart); for (const n of Object.keys(FILES.land)) if (/\.1$/.test(n)) M[n.slice(0, -2)].solid[1] = M[n].solid[0];
  if (FINE) {
    // Only the flat span has a brass strip set into the paving (z = ±.047).
    // Tag it in model space so the tag follows the deck as it rises.
    const {position, normal, _kj} = M['bridge-flat'].solid[0].attributes;
    for (let i = 0; i < position.count; i++) {
      if (_kj.getX(i) === 1 && normal.getY(i) > .99 && Math.abs(position.getZ(i)) < .05) _kj.setX(i, 1.125);
    }
  }
  for (const k of TREES) split(k, FILES.crown, k + '-top', k + '-stump');
}
export function makeWorld(scene, sky) {
  const W = {}; scene.add(sky.mesh); mats();
  W.lay = W.thick = W.graze = W.follow = () => {}; W.grass = {geometry: {}}; W.water = {material: {uniforms: Object.fromEntries(['fogColor', 'deep', 'shallow', 'glint'].map(k => [k, {value: new T.Color()}]))}, getRenderTarget: () => ({setSize() {}})}; W.farMats = []; W.far = new T.Group(); shared.uMoss.value.set(LOOK.overgrow);
  W.ground = new T.Group();
  const D = new T.Object3D(), row = (name, list, o = {}) => { // many of one model, each with its own place, turn and size [x, y, z] for size
    const g = new T.Group(); for (const p of ['solid', 'glass']) { const q = M[name][p][Math.min(o.lod || 0, M[name][p].length - 1)]; if (!q) continue; const m = new T.InstancedMesh(q, o[p] || MAT[p], Math.max(1, list.length)); list.forEach((e, i) => { D.position.set(e.x, e.y || 0, e.z || 0); D.rotation.set(0, e.turn || 0, 0); D.scale.set(...(e.size || [e.s || 1, e.s || 1, e.s || 1])); D.updateMatrix(); m.setMatrixAt(i, D.matrix); }); m.count = list.length; m.castShadow = p === 'solid' && o.shadow !== false; m.receiveShadow = true; m.computeBoundingSphere(); if (o.layer) m.layers.set(o.layer); g.add(m); } scene.add(g); return g; };
  const chunks = [];

  /* ---------- the bridge, piece by piece. In town and at the camp a terrace lies there instead ---------- */
  const plate = new T.MeshStandardMaterial({roughness: 0.5, metalness: 0.1, envMapIntensity: 0.9}); plate.onBeforeCompile = s => { Object.assign(s.uniforms, shared);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW,vN1;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;vN1=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler2DArray;uniform sampler2DArray uDetail;uniform float uStage,uFrom,uSpread,uTownR;varying vec3 vW,vN1;float gR,gM;float ph(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
      vec3 dt(float l,vec2 p){return texture(uDetail,vec3(p,l)).rgb;}
      // One tile pattern for each level of the town: long planks of blue wood, slabs, then stars of brass
      vec3 tiles(vec2 p,float s,out float r,out float m){float g=dt(2.,p*.5).b*2.;r=.5;m=0.;vec2 z=s<.5?vec2(.52,2.9):s<1.5?vec2(1.45,.72):vec2(1.1,1.1);vec2 q=p/z;float rw=s<.5?floor(q.x):floor(q.y);if(s<.5)q.y+=mod(rw,2.)*.5;else if(s<1.5)q.x+=mod(rw,2.)*.5;vec2 f=abs(fract(q)-.5),id=floor(q);float e=min((.5-f.x)*z.x,(.5-f.y)*z.y),k=ph(id);
        vec3 c=s<.5?mix(vec3(.075,.105,.24),vec3(.125,.17,.34),k)*dt(4.,s<.5?p.yx*.55+k*7.:p).b*2.:mix(vec3(.085,.12,.27),vec3(.15,.20,.40),k)*mix(1.,g,.8);
        if(s>1.5){vec2 a=(fract(p/1.1)-.5)*1.1;float st=min(max(abs(a.x)*2.2,abs(a.y)),max(abs(a.y)*2.2,abs(a.x)));float b=smoothstep(.36,.345,st)*(s>2.5?1.:.0),ln=smoothstep(.02,.008,abs(st-.36));c=mix(c,s>2.5?vec3(.16,.30,.50)*g:c,b);m=ln;c=mix(c,vec3(.80,.56,.27),ln);}
        float gap=smoothstep(.030,.012,e);m=max(m,gap*(s>.5?1.:0.));c=mix(c,s<.5?vec3(.02,.028,.07):vec3(.62,.42,.20),gap);r=mix(.46,.34,m);return c;}`)
      .replace('#include <color_fragment>', `if(vN1.y>.5){vec2 q=vW.xz;float s=abs(q.x)<uSpread?uStage:uFrom;if(q.x>uTownR+.1)s=0.;diffuseColor.rgb=tiles(q,s,gR,gM);float rim=min(q.y+11.6,2.4-q.y),road=min(abs(q.y+1.9),abs(q.y-2.05));float edge=max(smoothstep(.17,.14,rim),smoothstep(.055,.04,road));gM=max(gM,edge);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.56,.27),edge);if(q.y>-1.9&&q.y<2.05)diffuseColor.rgb*=1.22;}
        else{float b=smoothstep(.03,.02,abs(abs(vW.y+.45)-.36));gM=b;gR=.45;diffuseColor.rgb=mix(vec3(.05,.075,.18),vec3(.78,.53,.26),b)*(vN1.y<-.5?.5:1.);}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gR;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gM*.8;'); };
  for (const q of PIECES) q.flat = deckAt(q);
  for (const q of PIECES.filter(q => q.camp || q.line >= 0)) { const w = (q.b - q.a) * S, deep = -2.45 - BACK, m = new T.Mesh(new T.BoxGeometry(w, 0.9, deep), plate); m.position.set((q.a + q.b) / 2 * S, -0.45, (-2.45 + BACK) / 2); m.receiveShadow = true; m.castShadow = false; m.frustumCulled = true; const road = (name, turn) => row(name, [{x: m.position.x, z: 0, turn, size: [w / 12, 1, 1]}], {}), under = road('bridge-flat', 0); q.right = road('bridge-turn', Math.PI); if (q.a === CAMP_END[0]) q.left = road('bridge-turn', 0); // the road itself; the square behind it carries the houses
    scene.add(m); q.slab = m; q.under = under; }
  for (const q of PIECES) if (!q.camp && !(q.line === 0)) { const long = (q.b - q.a) * S; q.wave = row('bridge', [{x: (q.a + q.b) / 2 * S, size: [long / 12, HIGH / FILES.rise, 1]}], {}); }
  // The square behind a wall comes up when the wall stands (decks in rules/bridge.js), and the bridge sinks into it.
  let seenAs = '', asked = null; W.deck = () => { let how = '', moves = false; for (const q of PIECES) { const was = q.flat; q.flat = deckAt(q); if (was !== q.flat) moves = true; const k = smooth(0, 1, q.flat); if (q.slab) { q.shown = k > 0.001; q.slab.position.y = -0.45 - (1 - k) * 3.2; q.slab.scale.y = Math.max(0.01, k); for (const g of [q.under, q.right, q.left]) if (g) g.position.y = -(1 - k) * 3.2; } if (q.wave) { q.wave.position.y = -k * 1.4; q.waves = k < 0.999; } how += (q.shown ? 1 : 0) + (q.waves ? 2 : 0) + (q.flat > 0.98 ? 4 : 0); } if (moves) W.plant(); if (how !== seenAs) { seenAs = how; if (asked) W.update(...asked); } }; // a piece that comes or goes is there at once

  /* ---------- the canal of liquid starlight ---------- */
  const canal = W.canal = createLiquid(T, {preset: 'stars', x: (LAND.from + LAND.to) / 2, length: LAND.to - LAND.from, farZ: CANAL.from, nearZ: CANAL.to, y: CANAL.water, own: false, most: [960, 640]}); canal.mesh.renderOrder = 5; canal.mesh.layers.set(1); scene.add(canal.mesh); W.mirror = (renderer, c) => (canal.mesh.visible || W.round) && sky.blueMirror(() => canal.mirror(renderer, scene, c));
  // Keep the stars, soften the luminous web underneath the mirror.
  // dressLand provides the same uFine as the shared reflection offset.
  if (FINE) {
    const water = canal.mesh.material;
    water.fragmentShader = water.fragmentShader.replace('tint*web*.95', 'tint*web*mix(.95,.49,uFine)');
  }
  // Reuse the canal's ripples for a broken path directly below the disc.
  const surface = canal.mesh.material;
  surface.uniforms.uSolar = sky.u.uSolar;
  surface.uniforms.uDisc = sky.u.sunD;
  surface.uniforms.daySunColor = sky.u.daySunColor;
  surface.uniforms.uHours = sky.u.uHours;
  surface.fragmentShader = 'uniform float uSolar; uniform vec3 uDisc,daySunColor; uniform vec4 uHours;\n' + surface.fragmentShader
    .replace('glint*.8;', `glint*.8;
    // Keep lit reflections warm, with a cooler, richer bed between them.
    if(uHours.y>0.){
      vec3 depth=mix(vec3(.59,.91,1.06),vec3(.22,1.17,1.32),uHours.z);
      depth=mix(depth,vec3(.71,1.,1.27),uHours.w);
      colour*=mix(vec3(1.),depth,uHours.y*(1.-smoothstep(.025,.19,colour.r)));
    }
    if(uSolar>0.){
      vec3 sun=mat3(viewMatrix)*uDisc, view=mat3(viewMatrix)*eye;
      float dx=view.x/view.z-sun.x/min(-.1,sun.z);
      float acrossSun=abs(dx+.013*wave+.021*slope.x);
      float beam=1.-smoothstep(.0,.037,acrossSun);
      float ripple=smoothstep(.04,.44,wave+.1*grain);
      colour+=daySunColor*vec3(.3125,.17114,.045455)*uSolar*beam*(.05+.46*ripple+.71*ripple*ripple);
    }`);
  for (let cx = LAND.from; cx < LAND.to; cx += 48) chunks.push({g: row('channel', [0, 1, 2, 3].map(i => ({x: cx + 6 + i * 12, y: CANAL.water + 0.07, z: (CANAL.from + CANAL.to) / 2, size: [1, 1, 1]})), {layer: 1, shadow: false}), x: cx + 24, r: 52});
  let drop = 1; W.wet = (dt, x) => { canal.update(dt); W.deck(); if ((drop -= dt) < 0) { drop = 1 + Math.random() * 2; canal.ripple(x + (Math.random() - 0.5) * 24, 3.6 + Math.random() * 5, 0.2 + Math.random() * 0.25); } };

  /* ---------- floating observatories, near ones on both sides of the depth, small ones far away ---------- */
  const marks = W.marks = [], mark = (name, x, y, z, o = {}) => { const g = still(name, 1); g.position.set(x, y, z); g.rotation.y = o.turn || 0; g.scale.setScalar(o.s || 1); scene.add(g); for (const m of g.children) m.castShadow = false; marks.push({g, x, y, far: o.r || 110, bob: o.bob || 0, seed: rnd(x, z)}); return g; };
  const TWO = ['tower-a', 'tower-b'], FAR = ['tower-far-a', 'tower-far-b']; // they float: y = 0 is the floor of their gallery
  for (let i = 0, x = -34; x < LAND.to; i++, x += 25 + rnd(i, 3) * 13) { const z = -27 - rnd(i, 1) * 17; mark(TWO[i % 2], x, -5.4 + rnd(i, 2) * 4.2, z, {s: 0.95 + rnd(i, 4) * 0.45, turn: (rnd(i, 5) - 0.5) * 1.8, bob: 0.35}); }
  for (let i = 0, x = -60; x < LAND.to + 40; i++, x += 30 + rnd(i, 13) * 22) mark(FAR[(i + 1) % 2], x, -9 + rnd(i, 12) * 13, -72 - rnd(i, 11) * 44, {s: 1.15 + rnd(i, 14) * 0.5, turn: rnd(i, 15) * 6.28, bob: 0.7, r: 170});
  if (M['way-in']) mark('way-in', FILES.inAt, 0, 0, {turn: FILES.inTurn || 0});

  /* ---------- small things along the bridge: star lamps on its rail, moss and moonflowers at the edge of the terraces ---------- */
  const small = (name, list, r = 40, o = {}) => { const by = new Map(); for (const e of list) { const k = Math.floor(e.x / 24); if (!by.has(k)) by.set(k, []); by.get(k).push(e); } for (const [k, l] of by) chunks.push({g: row(name, l, o), x: k * 24 + 12, r, want: l.want}); return by; };
  for (const q of PIECES) { const a = q.a * S, b = q.b * S, mid = (a + b) / 2; if (q.slab) { const g = [], f = []; for (let i = 0; i < 4; i++) { const x = lerp(a + 0.6, b - 0.6, rnd(i, q.a)); g.push({x, y: -0.02, z: BACK + 0.4 + rnd(i, q.a + 1) * 0.5, s: 0.8 + rnd(i, 7) * 0.5, turn: rnd(i, q.a + 2) * 6.28}); f.push({x: lerp(a + 0.8, b - 0.8, rnd(i, q.a + 5)), z: -7.6 - rnd(i, q.a + 6) * 2, s: 0.8 + rnd(i, 8) * 0.5, turn: rnd(i, 9) * 6.28}); } q.green = [row('moss', g, {shadow: false}), row('flowers', f.slice(0, 2), {shadow: false}), row('flowers-tall', f.slice(2), {shadow: false})]; }
    if (q.wave) q.lamps = row('lamp-rail', [{x: mid, y: HIGH, z: -1.72}], {shadow: false}); }

  /* ---------- trees in brass tubs. Along the bridge each stands on a balcony fixed to its far edge, on a terrace on the paving, and in the old town along its far edge ---------- */
  const kindOf = o => TREES[/teal|pink/.test(o.kind) ? 1 : 0], road = {}; for (const k of [...TREES.flatMap(k => [k, k + '-stump']), BALCONY.model]) { road[k] = many(k, [], 0, {max: 90, shadow: k !== BALCONY.model, wide: true}); scene.add(road[k]); }
  const sizeOf = i => 0.92 + rnd(i, 61) * 0.24, turnOf = (o, i) => kindOf(o) === 'tree-a' ? (rnd(i, 60) - 0.5) * 2.2 : rnd(i, 60) * 6.28; // the long branch of tree-a never reaches over the road
  const spotOf = (o, i, list) => { // where a tree stands now. lean: the slope of its balcony. k: how far the terrace below it has come up (0 bridge, 1 terrace); while it rises the tub glides over from its balcony
    const q = pieceAt(o.x), flat = deckAt(q), k = smooth(0, 1, flat), r = rnd(i, 60), far = i > 0 && !list[i - 1].far && o.x - list[i - 1].x < BALCONY.near || r > 0.62; o = list[i]; o.far = far;
    const at = (o.x - q.a) / (q.b - q.a), high = v => (1 - flat) * hump(v) * S, edge = high(at) - k * 1.4 + BALCONY.up - i % 2 * 0.012, deep = far ? BALCONY.deep[1] : BALCONY.deep[0]; // not floorAt(): that is the planet's road during the last fight
    return {k, edge, deep, lean: Math.atan((high(at + 0.02) - high(at - 0.02)) / (0.04 * (q.b - q.a) * S)), x: X(o.x), y: lerp(edge - 0.03, (k - 1) * 3.2, k), z: lerp(BALCONY.from - deep + 0.78, o.inn ? BACK + 0.8 + r * 0.5 : -3.5 - r * 2.8, k)}; };
  let grown = {}, stood = [0, 1e4], wood = []; const put = (k, x, y, z, turn, lean, sx, sy, sz) => { D.position.set(x, y, z); D.rotation.set(0, turn, lean); D.scale.set(sx, sy, sz); D.updateMatrix(); (grown[k] ||= []).push([x, D.matrix.clone()]); };
  const plant = W.plant = () => { grown = {}; wood.forEach((o, i) => { const a = spotOf(o, i, wood), s = sizeOf(i); if (a.k < 0.98) put(BALCONY.model, a.x, a.edge, BALCONY.from - a.deep / 2 * (1 - a.k), 0, a.lean, BALCONY.wide / 3.5, 0.62, a.deep / 2 * (1 - a.k)); if (o.cut && a.k > 0.5) return; put(kindOf(o) + (o.cut ? '-stump' : ''), a.x, a.y, a.z, turnOf(o, i), 0, s, s, s); }); W.stand(); };
  W.trees = (list, hidden) => { wood = list.map(o => ({x: o.x, kind: o.kind, cut: o.cut, inn: hidden(o.x)})); plant(); };
  W.stand = (x = stood[0], r = stood[1]) => { stood = [x, r]; if (W.round) r = 0; for (const k in road) { let n = 0; for (const [at, matrix] of grown[k] || []) if (Math.abs(at - x) < r) { for (const m of road[k].children) m.setMatrixAt(n, matrix); n++; } for (const m of road[k].children) { m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; } } }; // only the trees in the picture
  // A cut tree tips out of its tub and sinks away into the clouds.
  const falling = []; W.fell = (o, i, side) => { const k = kindOf(o) + '-top', g = new T.Group(), m = still(k), at = spotOf(wood[i], i, wood), s = sizeOf(i); m.rotation.y = turnOf(o, i); g.add(m); g.position.set(at.x, at.y + M[k].pivot[1] * s, at.z); g.scale.setScalar(s); scene.add(g); falling.push({g, t: 0, side, y: g.position.y}); };
  W.falls = dt => { for (const f of [...falling]) { f.t += dt; const k = clamp01(f.t / 1.2); f.g.rotation.z = -f.side * (1.5 * k ** 3 + Math.max(0, f.t - 1.2) * 0.3); f.g.position.y = f.y + 0.4 * k ** 4 - Math.max(0, f.t - 1.0) ** 2 * 2.4; f.g.position.z -= Math.max(0, f.t - 0.6) * dt * 0.8; if (f.t > 3.6) { scene.remove(f.g); falling.splice(falling.indexOf(f), 1); } } };

  /* ---------- the air: slow specks of starlight ---------- */
  { const N = 110, p = new Float32Array(N * 3); for (let i = 0; i < N; i++) p.set([rnd(i, 1) * 50, -1.5 + rnd(i, 2) * 11, -13 + rnd(i, 3) * 14], i * 3); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3));
    W.motes = new T.Points(g, new T.ShaderMaterial({transparent: true, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.SrcAlphaFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, uniforms: {uSolar: sky.u.uSolar, uTime: shared.uTime, uCam: shared.uCam, high: {value: 720}}, vertexShader: 'uniform float uSolar,uTime,uCam,high;varying float a,h;void main(){vec3 p=position;float k=p.x*7.3;h=fract(k*.37);p.x=mod(p.x-uTime*.10+sin(uTime*.23+k)*.6-uCam+25.,50.)-25.+uCam;p.y=mod(p.y+1.5+uTime*.10,11.)-1.5;vec4 m=modelViewMatrix*vec4(p,1.);a=(1.-uSolar)*(.2+.8*pow(sin(uTime*.7+k*3.)*.5+.5,3.))*(1.-smoothstep(20.,25.,abs(p.x-uCam)));gl_Position=projectionMatrix*m;gl_PointSize=.055*(.5+fract(k))*high/-m.z*1.9;}', fragmentShader: 'varying float a,h;void main(){vec2 p=abs(gl_PointCoord-.5)*2.;float d=length(p),s=max(0.,1.-d);float star=s*s+.6*max(0.,1.-p.x*7.)*(1.-p.y)+.6*max(0.,1.-p.y*7.)*(1.-p.x);gl_FragColor=vec4(mix(vec3(.55,.9,1.3),vec3(1.3,.85,.6),step(.8,h))*star,a*.75);}'})); W.motes.frustumCulled = false; W.motes.layers.set(1); W.motes.renderOrder = 20; scene.add(W.motes); }

  // The planet's own road, trees and towers, the same every STEP pixels, so nobody sees where the ring begins. Made when it is first asked for.
  let globe = null; W.globe = on => {
    if (on && !globe) { const before = new Set(scene.children), M0 = STEP * S, at = n => (FIRST + n * STEP) * S, all = [-4, -3, -2, -1, 0, 1, 2, 3, 4, 5], half = all.map(n => at(n + 0.5)); globe = new T.Group();
      row('bridge', half.map(x => ({x, size: [M0 / 12, HIGH / FILES.rise, 1]}))); row('lamp-rail', half.map(x => ({x, y: HIGH, z: -1.72})), {shadow: false});
      W.spokes=row('tower-a', all.map(n => ({x: at(n) + 6.9, y: -3.4, z: -9.5, s: 0.62, turn: 0.5})), {lod: 1}); row('rock-a', half.map((x, i) => ({x: x + 2.2, y: -0.5, z: -2.4, s: 0.7, turn: i % 2})), {});
      const wet = new T.Mesh(new T.PlaneGeometry(64, CANAL.to - CANAL.from, 256, 10).rotateX(-Math.PI / 2), canal.mesh.material); wet.position.set(0, CANAL.water, (CANAL.from + CANAL.to) / 2); wet.renderOrder = 5; wet.layers.set(1); wet.frustumCulled = false; globe.wet = wet; scene.add(wet);
      for (const o of [...scene.children]) if (!before.has(o)) { globe.add(o); o.traverse(m => { m.frustumCulled = false; }); } scene.add(globe); }
    if(on==='prepare'){globe.visible=false;return;}
    if (globe) { globe.visible = on; globe.position.x = other.far * S; } canal.mesh.visible = !on; W.round = on; if (on) { for (const c of chunks) c.g.visible = false; for (const m of marks) m.g.visible = false; for (const q of PIECES) for (const o of [q.slab, q.wave, q.lamps, q.under, q.right, q.left, ...(q.green || [])]) if (o) o.visible = false; W.stand(); } else if (globe) W.stand();
  };
  W.wetAt = x => { if (globe) { globe.wet.position.x = x - globe.position.x; } };
  W.castle = new T.Group(); W.castle.userData = {haze: {value: new T.Color()}, hazeAmount: {value: 0}, first: {value: 0}, relod() {}}; // no floating castle: we stand on its roof
  W.sway = t => { for (const m of marks) if (m.bob && m.g.visible) m.g.position.y = m.y + Math.sin(t * 0.21 + m.seed * 40) * m.bob; };
  W.update = (x, hidden, near = 1, coarse = 0, behind = 0) => { if (W.round) return; asked = [x, hidden, near, coarse, behind];
    for (const c of chunks) { const d = Math.abs(c.x - x); c.g.visible = d < c.r; }
    for (const [i, q] of PIECES.entries()) { const d = Math.max(0, Math.abs((q.a + q.b) / 2 * S - x) - 6), see = d < 34 + behind * 60; if (q.slab) { const on = q.slab.visible = see && q.shown !== false, r = !(PIECES[i + 1]?.flat > 0.5), l = !r && !!q.left && !(PIECES[i - 1].flat > 0.5); q.right.visible = on && r; if (q.left) q.left.visible = on && l; q.under.visible = on && !r && !l; // where the terrace ends the road gets narrow
      for (const g of q.green) g.visible = q.slab.visible && q.flat > 0.98; } if (q.wave) { q.wave.visible = q.lamps.visible = see && q.waves !== false; const g = M.bridge.solid[Math.min(M.bridge.solid.length - 1, d > 22 || coarse ? 1 : 0)]; for (const m of q.wave.children) if (m.geometry !== g) m.geometry = g; } }
    for (const m of marks) { const d = Math.abs(m.x - x); m.g.visible = d < m.far; relod(m.g, (d < 30 && m.far < 120 ? 0 : 1) + coarse); }
  };
  return W;
}
