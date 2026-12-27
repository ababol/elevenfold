// Phones and tablets: grass and wheat are lit once for each blade, not for each of its corners and points in every picture.
// A level's grass was 178,000 corners a picture, half of all, and each carried along what full lighting needs. An Apple chip keeps all corners of a picture in one store, and when that is full it puts the whole picture aside and fetches it back. "No people", which left out the grass too, saved 15 of the 35 ms of a warm iPhone (speed test of 26 December 2026).
// Now each blade is one point of a small picture that holds its finished colour and its height. The blades in the picture only look it up, and carry nothing but a colour. A quarter of them is painted anew in each picture, as often as the shadows are.
//   const sheet = bladeSheet({scene, uniforms, lit, head, body})
//     lit     a MeshStandardMaterial as the blades would wear it
//     head    GLSL functions; body works out from vec4 spot: vec3 at (its place), vec3 hue (its colour), float held (a number to keep, its height), vec3 glow (light of its own, times its colour)
//     faces   which way the light sees them, as in the blades' own normals
//   sheet.part(mesh, spots)       one mesh of blades, [x, z, height, chance] each; gives its geometry the attribute `nr`
//   sheet.vertex, sheet.uniforms  for the material in the picture: vec4 bladeOf() = finished colour, held
//   paintBlades(renderer, camera) before each picture of the world (screen.js and the travel portal's little picture)
import * as T from 'three';
const WIDE = 512, HIGH = 256, EVERY = 4, all = [];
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
      g.setAttribute('position', new T.InterleavedBufferAttribute(b, 3, 0)); g.setAttribute('spot', new T.InterleavedBufferAttribute(b, 4, 0)); g.setAttribute('nr', new T.BufferAttribute(nr, 1)); mesh.geometry.setAttribute('nr', new T.InstancedBufferAttribute(nr, 1));
      const points = new T.Points(g, lit); points.frustumCulled = false; points.matrixAutoUpdate = false; points.receiveShadow = true; parts.push({mesh, points, last: -1e9});
    },
    paint(r, camera) {
      let live = parts.filter(q => q.mesh.material.userData.blades && seen(q.mesh)); /* the title screen puts another material on them */ if (!live.length && !sheet.painted) live = parts.slice(0, 1); /* wheat that only a boss fight shows: painted once at the start, so that its program is ready */ if (!live.length) return; now++; const x = uniforms.uCam.value, whole = changed() || Math.abs(x - cam) > .6; cam = x; // the town grows, a season changes, a jump: all at once
      const due = live.filter(q => whole || now - q.last >= EVERY * 2).concat(whole ? [] : live.filter(q => now - q.last < EVERY * 2).sort((a, b) => a.last - b.last).slice(0, Math.ceil(live.length / EVERY))); if (!known) { known = true; scene.traverse(o => { if (o.isLight) lamps.push(o); }); }
      stage.children = [...due.map(q => q.points), ...lamps.filter(seen)]; for (const q of due) { q.last = now; q.points.matrixWorld.copy(q.mesh.matrixWorld); } for (const k of ['environment', 'environmentIntensity']) stage[k] = scene[k]; stage.environmentRotation.copy(scene.environmentRotation);
      const S = r.shadowMap, to = r.getRenderTarget(), had = [r.autoClear, S.autoUpdate, S.needsUpdate]; r.autoClear = S.autoUpdate = S.needsUpdate = false; r.setRenderTarget(target); r.render(stage, camera); r.setRenderTarget(to); [r.autoClear, S.autoUpdate, S.needsUpdate] = had; sheet.painted += due.length;
    }};
  all.push(sheet); return sheet;
}
export const paintBlades = (r, camera) => { for (const s of all) s.paint(r, camera); };
