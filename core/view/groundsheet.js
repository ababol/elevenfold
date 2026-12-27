// Phones and tablets: the ground is painted once and then only looked up. Its colours, roughness and grain come from dozens of layers of noise and pictures for every point, in every picture, though nothing in them moves.
// The sheet holds LONG metres of road and goes round: while the camera walks on, new stretches take the place of those left behind, one in a picture. It is only used where the game is seen from the side; the far land (view/backdrop.js) and everything else has the ground worked out as before.
//   const sheet = createGroundSheet({geometry, uniforms, head, body, across, near, far})
//     head, body  the ground's own GLSL. body fills vec3 gc (colour), float gR (roughness) and vec3 gN (grain) from vW (the place in the world)
//     across      [x, ...] the geometry's columns, column: how many numbers of its index one of them has
//     near, far   the metres of z it covers
//   sheet.uniforms, sheet.vertex, sheet.fragment(body)   for the ground's own material
//   sheet.use(ground)          the thing that wears it
//   sheet.look(renderer, camera, x, half, on)   before each picture: the middle, how many metres to each side are seen, and whether to use it at all. Paints what is missing
import * as T from 'three';
const LONG = 64, PIECE = 4, WIDE = 4096, HIGH = 512, EYE = 27; // EYE: how far the camera stands from the road, about; rows lie closer where it sees more of them
export function createGroundSheet({geometry, uniforms, head, body, across, column, near, far, bank}) {
  const f = v => v.toFixed(5), a = 1 / (EYE - far), b = 1 / (EYE - near), U = {uSheet: {value: 0}, sheetA: {value: null}, sheetB: {value: null}};
  // Half of the rows for the flat ground as the eye sees it, half for the steep bank, z from bank[0] to bank[1].
  const row = `float sheetRow(float z){return .5*clamp((1./(${f(EYE)}-min(z,${f(near)}))-${f(a)})/${f(b - a)},0.,1.)+.5*clamp((z-${f(bank[0])})/${f(bank[1] - bank[0])},0.,1.);}`;
  const target = new T.WebGLRenderTarget(WIDE, HIGH, {count: 2, depthBuffer: false, wrapS: T.RepeatWrapping}); target.textures.forEach(t => { t.generateMipmaps = false; t.minFilter = t.magFilter = T.LinearFilter; }); U.sheetA.value = target.textures[0]; U.sheetB.value = target.textures[1];
  const from = {value: 0}, brush = new T.ShaderMaterial({glslVersion: T.GLSL3, side: T.DoubleSide, depthTest: false, depthWrite: false, blending: T.NoBlending, toneMapped: false, fog: false, uniforms: {...uniforms, sheetFrom: from},
    vertexShader: `uniform float sheetFrom;varying vec3 vW;${row}void main(){vW=position;gl_Position=vec4((position.x-sheetFrom)/${f(PIECE)}*2.-1.,sheetRow(position.z)*2.-1.,0.,1.);}`,
    fragmentShader: `layout(location=0) out vec4 outA;layout(location=1) out vec4 outB;${head}void main(){vec4 diffuseColor=vec4(1.);${body}outA=vec4(sqrt(clamp(gc,0.,1.)),gR);outB=vec4(gN*.25+.5,1.);}`});
  const g = new T.BufferGeometry(); g.index = geometry.index; Object.assign(g.attributes, geometry.attributes); const mesh = new T.Mesh(g, brush), scene = new T.Scene(), eye = new T.Camera(); mesh.frustumCulled = false; scene.add(mesh);
  let key = '', calm = 0, seen = null; const have = new Array(LONG / PIECE).fill(null), at = v => { let n = 0; while (n < across.length - 1 && across[n] < v) n++; return n; };
  function paint(r, i) { // piece i of the road: i * PIECE metres
    const n = have.length, slot = ((i % n) + n) % n, to = r.getRenderTarget(), clear = r.autoClear, x = i * PIECE, p = Math.max(0, at(x) - 1), q = Math.min(across.length - 1, at(x + PIECE) + 1); from.value = x; g.setDrawRange(p * column, (q - p) * column);
    target.viewport.set(slot * WIDE / n, 0, WIDE / n, HIGH); target.scissor.copy(target.viewport); target.scissorTest = true; r.autoClear = false; r.setRenderTarget(target); r.render(scene, eye); r.setRenderTarget(to); r.autoClear = clear; have[slot] = i;
  }
  const api = {uniforms: U, target, painted: 0, vertex: `varying vec2 vSheet;${row}`, place: `vSheet=vec2(position.x/${f(LONG)},sheetRow(position.z));`, fragment: 'uniform float uSheet;uniform sampler2D sheetA,sheetB;varying vec2 vSheet;',
    wrap: o => `vec3 gc=vec3(0.);if(uSheet>.5){vec4 a_=texture(sheetA,vSheet);gc=a_.rgb*a_.rgb;gR=a_.a;gN=texture(sheetB,vSheet).xyz*4.-2.;}else{${o}}`,
    use(ground) { ground.onBeforeRender = (_, s, camera) => { U.uSheet.value = camera === seen ? 1 : 0; }; }, // not for the far land and the mirror
    look(r, camera, x, half, on) {
      seen = null; if (!on || half * 2 + PIECE > LONG) return; const now = Object.values(uniforms).map(u => typeof u.value === 'number' ? u.value.toFixed(3) : u.value?.isVector4 ? u.value.toArray().join() : '').join(); if (now !== key) { key = now; calm = 0; have.fill(null); } // the paving spreads, a season changes: worked out in every picture until it is over
      if (++calm < 8) return; const lo = Math.floor((x - half) / PIECE), hi = Math.floor((x + half) / PIECE), n = have.length, has = i => have[((i % n) + n) % n] === i; let missing = 0, first = null, next = null; for (let i = lo; i <= hi; i++) if (!has(i)) { missing++; first ??= i; } for (const i of [hi + 1, lo - 1]) if (hi - lo + 2 < n && !has(i)) next ??= i;
      if ((first ?? next) !== null) { paint(r, first ?? next); api.painted++; if (first !== null) missing--; } if (!missing) seen = camera; // what is just coming into the picture is painted a little before
    }};
  return api;
}
