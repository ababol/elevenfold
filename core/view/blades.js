// Phones and tablets: grass and wheat are lit once for each blade, not for each of its corners and points in every picture.
// A level's grass was 178,000 corners a picture, half of all, and each carried along what full lighting needs. An Apple chip keeps all corners of a picture in one store, and when that is full it puts the whole picture aside and fetches it back. "No people", which left out the grass too, saved 15 of the 35 ms of a warm iPhone (speed test of 26 December 2026).
// Now each blade is one point of a small picture that holds its finished colour and its height. The blades in the picture only look it up, and carry nothing but a colour. A quarter of them is painted anew in each picture, as often as the shadows are.
//   const sheet = bladeSheet({scene, uniforms, lit, head, body})
//     lit     a MeshStandardMaterial as the blades would wear it
//     head    GLSL functions; body works out from vec4 spot: vec3 at (its place), vec3 hue (its colour), float held (a number to keep, its height), vec3 glow (light of its own, times its colour)
//     faces   which way the light sees them, as in the blades' own normals
//   sheet.part(mesh, spots)       one mesh of blades, [x, z, height, chance] each; gives its geometry the attribute `nr`
//   sheet.vertex, sheet.uniforms  for the material in the picture: vec4 bladeOf() = finished colour, held
//   bunch(blade, spots)           the geometry for one mesh of blades: all of them in one shape
//   paintBlades(renderer, camera) before each picture of the world (screen.js and the travel portal's little picture)
import * as T from 'three';
import {shared} from './mat.js';
const WIDE = 512, HIGH = 256, EVERY = 4, all = [];
const each = (a, size, corners) => { const to = new a.constructor(a.length * corners), n = a.length / size; for (let i = 0; i < n; i++) for (let c = 0; c < corners; c++) for (let k = 0; k < size; k++) to[(i * corners + c) * size + k] = a[i * size + k]; return to; }; // every number of a blade once for each of its corners
// A blade as an instance is one or two triangles, and a chip starts anew for each instance: levels 1 and 2 drew 14,000 to 25,000 of them a picture and were the only ones whose last boss was slow without many triangles (27 December 2026). So a mesh of blades is one plain shape.
// spots as for part(). instanceCount still says how many of the blades are drawn.
export function instances(blade, spots) { // computers: each blade an instance, with more corners
  const g = new T.InstancedBufferGeometry(); g.index = blade.index; for (const k of ['position', 'normal']) g.setAttribute(k, blade.attributes[k]); g.setAttribute('spot', new T.InstancedBufferAttribute(new Float32Array(spots), 4)); g.instanceCount = spots.length / 4; return g;
}
export function bunch(blade, spots) {
  const g = new T.BufferGeometry(), {position: P, normal: N} = blade.attributes, corners = P.count, one = blade.index.count, n = spots.length / 4, I = new (n * corners > 65535 ? Uint32Array : Uint16Array)(n * one), at = new Uint16Array(n * corners * 2), up = new Int8Array(n * corners * 4);
  for (let i = 0; i < n; i++) { for (let k = 0; k < one; k++) I[i * one + k] = i * corners + blade.index.getX(k); for (let c = 0; c < corners; c++) { const v = i * corners + c; at[v * 2] = T.DataUtils.toHalfFloat(P.getX(c)); at[v * 2 + 1] = T.DataUtils.toHalfFloat(P.getY(c)); up[v * 4] = N.getX(c) * 127; up[v * 4 + 1] = N.getY(c) * 127; up[v * 4 + 2] = N.getZ(c) * 127; } }
  g.setIndex(new T.BufferAttribute(I, 1)); g.setAttribute('position', new T.Float16BufferAttribute(at, 2)); g.setAttribute('normal', new T.BufferAttribute(up, 4, true)); g.setAttribute('spot', new T.BufferAttribute(each(new Float32Array(spots), 4, corners), 4)); g.userData.corners = corners;
  Object.defineProperty(g, 'instanceCount', {get: () => g.drawRange.count / one, set: k => g.setDrawRange(0, k * one)}); g.instanceCount = n; return g;
}
export function bladeSheet({scene, uniforms, lit, head, body, faces = [0, 1, 0]}) {
  const target = new T.WebGLRenderTarget(WIDE, HIGH, {type: T.HalfFloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false}), parts = [], stage = new T.Scene(), lamps = []; stage.matrixWorldAutoUpdate = false; let total = 0, now = 0, cam = 1e9, known = false;
  const names = [...new Set([...(head + body).matchAll(/\bu[A-Z]\w*/g)].map(m => m[0]))].filter(k => uniforms[k] && !/^(uCam|uTime|uWind)$/.test(k)), was = [];
  lit.fog = false; lit.depthTest = lit.depthWrite = false; lit.blending = T.NoBlending; lit.customProgramCacheKey = () => 'blades' + body.length + body; lit.onBeforeCompile = s => {
    Object.assign(s.uniforms, uniforms); const put = (v, a, b) => { if (!v.includes(a)) throw Error('blades: ' + a); return v.replace(a, () => b); };
    s.vertexShader = put(put(put(put(s.vertexShader, '#include <common>', `#include <common>\nattribute vec4 spot;attribute float nr;varying vec3 vHue,vGlow;varying float vKeep;${head}`), '#include <beginnormal_vertex>', `vec3 objectNormal=vec3(${faces.map(v => v.toFixed(3))});`), '#include <begin_vertex>', `vec3 at,hue,glow=vec3(0.);float held=0.;${body}vHue=hue;vGlow=glow;vKeep=held;vec3 transformed=at;`),
      '#include <project_vertex>', `#include <project_vertex>\nfloat nr_=floor(nr+.5),row_=floor(nr_/${WIDE}.);gl_Position=vec4((vec2(nr_-row_*${WIDE}.,row_)+.5)/vec2(${WIDE}.,${HIGH}.)*2.-1.,0.,1.);gl_PointSize=1.;`);
    s.fragmentShader = put(put(put(put(s.fragmentShader, '#include <common>', '#include <common>\nvarying vec3 vHue,vGlow;varying float vKeep;'), '#include <color_fragment>', 'diffuseColor.rgb=vHue;'), '#include <normal_fragment_begin>', T.ShaderChunk.normal_fragment_begin.replace(/float faceDirection = [^;]+;/, 'float faceDirection = 1.0;')), '#include <opaque_fragment>', 'gl_FragColor=vec4(outgoingLight+vHue*vGlow,vKeep);');
  };
  function changed() { let i = 0, other = false; const see = v => { if (was[i] !== v) { was[i] = v; other = true; } i++; }; for (const k of names) { const v = uniforms[k].value; if (typeof v === 'number') see(v); else if (v?.isVector4) { see(v.x); see(v.y); see(v.z); see(v.w); } } return other; }
  const seen = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  const sheet = {target, painted: 0, uniforms: {uBlades: {value: target.texture}}, vertex: `attribute float nr;uniform highp sampler2D uBlades;vec4 bladeOf(){int i=int(nr+.5);return texelFetch(uBlades,ivec2(i%${WIDE},i/${WIDE}),0);}`,
    part(mesh, spots) {
      const n = spots.length / 4, nr = Float32Array.from({length: n}, (_, i) => total + i), g = new T.BufferGeometry(), b = new T.InterleavedBuffer(new Float32Array(spots), 4); total += n; if (total > WIDE * HIGH) throw Error('blades: too many');
      g.setAttribute('position', new T.InterleavedBufferAttribute(b, 3, 0)); g.setAttribute('spot', new T.InterleavedBufferAttribute(b, 4, 0)); g.setAttribute('nr', new T.BufferAttribute(nr, 1)); const corners = mesh.geometry.userData.corners; mesh.geometry.setAttribute('nr', corners ? new T.BufferAttribute(each(nr, 1, corners), 1) : new T.InstancedBufferAttribute(nr, 1)); /* blades that are instances have one number each */
      const points = new T.Points(g, lit); points.frustumCulled = false; points.matrixAutoUpdate = false; points.receiveShadow = true; parts.push({mesh, points, last: -1e9});
    },
    paint(r, camera) {
      let live = parts.filter(q => q.mesh.material.userData.blades && seen(q.mesh)); /* the title screen puts another material on them */ if (!live.length && !sheet.painted) live = parts.slice(0, 1); /* wheat that only a boss fight shows: painted once at the start, so that its program is ready */ if (!live.length) return; now++; const x = uniforms.uCam.value, whole = changed() || Math.abs(x - cam) > .6; cam = x; // the town grows, a season changes, a jump: all at once
      for (const q of live) { const n = q.mesh.geometry.instanceCount; if (n !== q.n) { q.n = n; q.last = -1e9; q.points.geometry.setDrawRange(0, n); } } /* only the blades that are drawn: a phone's simplest picture has a fifth of them */ const due = live.filter(q => whole || now - q.last >= EVERY * 2).concat(whole ? [] : live.filter(q => now - q.last < EVERY * 2).sort((a, b) => a.last - b.last).slice(0, Math.ceil(live.length / EVERY))); if (!known) { known = true; scene.traverse(o => { if (o.isLight) lamps.push(o); }); }
      stage.children = [...due.map(q => q.points), ...lamps.filter(seen)]; for (const q of due) { q.last = now; q.points.matrixWorld.copy(q.mesh.matrixWorld); } for (const k of ['environment', 'environmentIntensity']) stage[k] = scene[k]; stage.environmentRotation.copy(scene.environmentRotation);
      const S = r.shadowMap, to = r.getRenderTarget(), had = [r.autoClear, S.autoUpdate, S.needsUpdate]; r.autoClear = S.autoUpdate = S.needsUpdate = false; r.setRenderTarget(target); r.render(stage, camera); r.setRenderTarget(to); [r.autoClear, S.autoUpdate, S.needsUpdate] = had; sheet.painted += due.length;
    }};
  all.push(sheet); return sheet;
}
export const paintBlades = (r, camera) => { for (const s of all) s.paint(r, camera); };
// Arrows part high plants on their way, so that they can be followed (Arnaud, 30 December 2026). Theirs open a wide furrow, your own a narrower one. Those of the soldiers fly by without, or a volley would hide the ones that hurt.
// margin(x): how far inside the plants x is, in metres; ground(x): the height of the road there, in rules pixels
// soft: less than 1 for plants so tall that they are what a bright arrow stands out against
//   furrows(stamp, margin, ground, soft)     computers and level 2: once a picture, with the stamp() of a floor's tracks()
//   airflow(dt, margin, ground, soft)        phones, which have no map of the tracks: up to four arrows at a time, in two vectors. AIR = their uniforms, airGLSL = vec2 flown(x): how far the plants at x are open, and how far they lean
const THEIRS = {ahead: .35, wide: 1.35, deep: 2.5, open: .96, sway: .42}, MINE = {ahead: .1, wide: 1, deep: 2.1, open: .8, sway: .5}, TIPS = [1.35, 2.3]; // open: how far they give way, sway: how hard they swing after it; TIPS: metres over the road where an arrow begins to miss the tips, and where it does
function inPlants(margin, ground, see) {
  const part = (a, F) => { const x = a.x / 20; if (margin(x) < -2) return; const near = 1 - T.MathUtils.smoothstep((ground(a.x) - a.y) / 20, ...TIPS); if (near > .02) see(a, F, x, near, Math.cos(a.a ?? Math.atan2(a.vy, a.vx))); };
  for (const s of shots) if (!s.ally && !s.gone && !s.still) part(s, THEIRS); for (const a of arrows) if (a.mode === 'fly') part(a, MINE);
}
export const furrows = (stamp, margin, ground = () => GROUND_Y, soft = 1) => inPlants(margin, ground, (a, F, x, near, dir) => stamp(x + F.ahead * dir, .3, F.wide, F.deep, F.open * near * soft, F.sway * dir, 'air'));
const slots = Array.from({length: 4}, () => ({of: null, foe: false, x: -999, k: 0, dir: 1, seen: false})); export const AIR = {airAt: {value: new T.Vector4(-999, -999, -999, -999)}, airGo: {value: new T.Vector4()}};
export function airflow(dt, margin, ground = () => GROUND_Y, soft = 1) {
  for (const s of slots) s.seen = false; inPlants(margin, ground, (a, F, x, near, dir) => { if (Math.abs(x - shared.uCam.value) > 24) return; const foe = F === THEIRS, s = slots.find(s => s.of === a) || slots.find(s => !s.of) || foe && slots.find(s => !s.foe); if (!s) return; s.of = a; s.foe = foe; s.x = x; s.k = F.open * near * soft; s.dir = dir < 0 ? -1 : 1; s.seen = true; });
  slots.forEach((s, i) => { if (!s.seen) { s.of = null; s.k = Math.max(0, s.k - dt * 4.5); } AIR.airAt.value.setComponent(i, s.x); AIR.airGo.value.setComponent(i, s.k * s.dir); }); // one that has hit something: the plants close again
}
export const airGLSL = 'uniform vec4 airAt,airGo;vec2 flown(float x){vec4 d=(x-airAt)*sign(airGo),k=abs(airGo)*(1.-smoothstep(.2,1.5,d))*smoothstep(-2.7,-.2,d);vec2 m=max(k.xy,k.zw);return vec2(max(m.x,m.y),clamp(.42*dot(k,sign(airGo)),-.6,.6));}';
