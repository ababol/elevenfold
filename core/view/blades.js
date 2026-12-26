// Phones and tablets: what stands still about a blade of grass or a stalk of wheat is worked out once for the blade, not for each of its corners in every picture.
// A level's grass made 178,000 corners a picture, as many as everything else together, and each asked twenty layers of noise for its colour and height: 15 of the 35 ms of a warm iPhone (its speed test of 26 December 2026).
// Now a small picture holds four numbers for each blade; the corners only look them up. It is painted anew every EVERY pictures, after half a metre of way, and when the town or a season changes.
//   const sheet = bladeSheet({spots, uniforms, head, body})
//     spots   [x, z, height, chance] for each blade, one after the other
//     head    GLSL functions; body fills vec4 blade from vec4 spot. It may use uCam and slow things, nothing that must be smooth
//   sheet.nr(from, n)        attribute `nr` for n blades from number `from` on
//   sheet.vertex, sheet.uniforms   for the grass's own material: vec4 bladeOf() gives the four numbers back
//   paintBlades(renderer)    before each picture of the world (screen.js and the travel portal's little picture)
import * as T from 'three';
const WIDE = 512, EVERY = 6, all = [];
export function bladeSheet({spots, uniforms, head, body}) {
  const n = spots.length / 4, high = Math.ceil(n / WIDE), data = new Float32Array(WIDE * high * 4); data.set(spots); const list = new T.DataTexture(data, WIDE, high, T.RGBAFormat, T.FloatType); list.needsUpdate = true;
  const target = new T.WebGLRenderTarget(WIDE, high, {type: T.HalfFloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false}), names = [...new Set([...(head + body).matchAll(/\bu[A-Z]\w*/g)].map(m => m[0]))].filter(k => uniforms[k]);
  const own = Object.fromEntries(names.map(k => [k, uniforms[k]])), brush = new T.ShaderMaterial({uniforms: {...own, spots: {value: list}}, depthTest: false, depthWrite: false, blending: T.NoBlending, toneMapped: false, fog: false,
    vertexShader: 'void main(){gl_Position=vec4(position,1.);}', fragmentShader: `uniform highp sampler2D spots;${head}void main(){vec4 spot=texelFetch(spots,ivec2(gl_FragCoord.xy),0),blade=vec4(0.);${body}gl_FragColor=blade;}`});
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const quad = new T.Mesh(g, brush), scene = new T.Scene(), eye = new T.Camera(); quad.frustumCulled = false; scene.add(quad); scene.matrixWorldAutoUpdate = false;
  const watched = names.filter(k => !/^(uCam|uTime|uWind)$/.test(k)), was = []; let age = 1e9, cam = 1e9;
  function moved() { let i = 0, other = false; const see = v => { if (was[i] !== v) { was[i] = v; other = true; } i++; }; for (const k of watched) { const v = uniforms[k].value; if (typeof v === 'number') see(v); else if (v?.isVector4) { see(v.x); see(v.y); see(v.z); see(v.w); } } return other; }
  const sheet = {target, painted: 0, uniforms: {uBlades: {value: target.texture}}, vertex: `attribute float nr;uniform highp sampler2D uBlades;vec4 bladeOf(){int i=int(nr+.5);return texelFetch(uBlades,ivec2(i%${WIDE},i/${WIDE}),0);}`,
    nr: (from, count) => new T.InstancedBufferAttribute(Float32Array.from({length: count}, (_, i) => from + i), 1),
    rests: () => false /* a level: while nobody sees it */,
    paint(r) { if (sheet.rests()) { age = 1e9; return; } const other = moved(), x = uniforms.uCam.value; if (!other && ++age < EVERY && Math.abs(x - cam) < .5) return; age = 0; cam = x; const to = r.getRenderTarget(), clear = r.autoClear; r.autoClear = false; r.setRenderTarget(target); r.render(scene, eye); r.setRenderTarget(to); r.autoClear = clear; sheet.painted++; }};
  all.push(sheet); return sheet;
}
export const paintBlades = r => { for (const s of all) s.paint(r); };
