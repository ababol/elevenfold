// Packs the glass dragon of level 12 (levels/12/orbit/dragon-*.glb) into one small file for the opening shot of level 1: four models one after the other (nth in levels/12/view/glb.js). Shapes and places stay as they are, only their numbers are packed.
//   npm i --prefix /tmp/pack @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer
//   NODE_PATH=/tmp/pack/node_modules node tools/pack-dragon.js
'use strict';
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
const {NodeIO} = require('@gltf-transform/core'), {ALL_EXTENSIONS, EXTMeshoptCompression} = require('@gltf-transform/extensions'), {weld, reorder, quantize} = require('@gltf-transform/functions'), {MeshoptEncoder, MeshoptDecoder} = require('meshoptimizer');
(async () => {
  await MeshoptEncoder.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder}), all = [];
  for (const n of ['head', 'body', 'legs', 'tail']) {
    const d = await io.read(path.join(root, `levels/12/orbit/dragon-${n}.glb`)); await d.transform(weld(), reorder({encoder: MeshoptEncoder}), quantize({pattern: /^(NORMAL|COLOR)/}));
    d.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method: EXTMeshoptCompression.EncoderMethod.QUANTIZE}); all.push(Buffer.from(await io.writeBinary(d)));
  }
  const to = path.join(root, 'levels/01/opening/dragon.glb'); fs.writeFileSync(to, Buffer.concat(all)); console.log(all.map(b => b.length), fs.statSync(to).size);
})();
