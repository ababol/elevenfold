// Packs the glass dragon of level 12 (levels/12/orbit/dragon-*.glb) into one small file for the opening shot of level 1: four models one after the other (nth in levels/12/view/glb.js). Places stay as they are. The shapes get coarser: it is only a dark shape there, and a phone took four seconds to make the whole ones lighter by itself (iPhone, 29 December 2026).
//   npm i --prefix /tmp/pack @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer
//   NODE_PATH=/tmp/pack/node_modules node tools/pack-dragon.js
'use strict';
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
const {NodeIO} = require('@gltf-transform/core'), {ALL_EXTENSIONS, EXTMeshoptCompression} = require('@gltf-transform/extensions'), {weld, reorder, quantize, compactPrimitive} = require('@gltf-transform/functions'), {MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier} = require('meshoptimizer');
const FAR = 0.025, FINE = 0.008, far = name => /eye[LR]|stars/.test(name) ? 0 : /sapphire$/.test(name) ? FAR : FINE; // metres an edge may move. The eyes fill a quarter of the picture once, and the stars on its skin are small: they stay whole
// Edges fall away also where two flat faces meet. Each corner then takes that point of its place whose light suits the new triangle best, or facets would shine in the wrong direction.
function coarser(p, part) {
  const at = p.getAttribute('POSITION').getArray(), light = p.getAttribute('NORMAL').getArray(), places = new Map(), key = i => `${at[i * 3]},${at[i * 3 + 1]},${at[i * 3 + 2]}`, index = p.getIndices(), off = far(part + p.getMaterial().getName()); if (!off) return index.getCount() / 3;
  for (let i = 0; i < at.length / 3; i++) { const k = key(i); places.has(k) ? places.get(k).push(i) : places.set(k, [i]); }
  const [less] = MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(index.getArray()), new Float32Array(at), 3, new Float32Array(light), 3, [0.02, 0.02, 0.02], null, 0, off, ['ErrorAbsolute', 'Prune', 'Permissive']);
  for (let i = 0; i < less.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map(k => at.slice(less[i + k] * 3, less[i + k] * 3 + 3)), u = b.map((v, k) => v - a[k]), w = c.map((v, k) => v - a[k]), up = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], suits = j => light[j * 3] * up[0] + light[j * 3 + 1] * up[1] + light[j * 3 + 2] * up[2];
    for (let k = 0; k < 3; k++) less[i + k] = places.get(key(less[i + k])).reduce((x, y) => suits(y) > suits(x) ? y : x);
  }
  index.setArray(less); compactPrimitive(p); return less.length / 3;
}
(async () => {
  await MeshoptEncoder.ready; await MeshoptSimplifier.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder}), all = [];
  for (const n of ['head', 'body', 'legs', 'tail']) {
    const d = await io.read(path.join(root, `levels/12/orbit/dragon-${n}.glb`)); await d.transform(weld()); let left = 0; for (const o of d.getRoot().listNodes()) for (const p of o.getMesh()?.listPrimitives() || []) left += coarser(p, o.getName()); console.log(n, left, 'triangles'); await d.transform(reorder({encoder: MeshoptEncoder}), quantize({pattern: /^(NORMAL|COLOR)/}));
    d.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method: EXTMeshoptCompression.EncoderMethod.QUANTIZE}); all.push(Buffer.from(await io.writeBinary(d)));
  }
  const to = path.join(root, 'levels/01/opening/dragon.glb'); fs.writeFileSync(to, Buffer.concat(all)); console.log(all.map(b => b.length), fs.statSync(to).size);
})();
