// Use the existing level 6 meshopt kit. Keep all node origins in bind space.
const fs = require('node:fs/promises');
const path = require('node:path');
const kit = process.env.KIT || path.resolve('../../../../level-6/node_modules');
const {NodeIO} = require(kit + '/@gltf-transform/core');
const {EXTMeshoptCompression} = require(kit + '/@gltf-transform/extensions');
const {MeshoptEncoder} = require(kit + '/meshoptimizer');
async function pack() {
  await MeshoptEncoder.ready;
  const io = new NodeIO().registerExtensions([EXTMeshoptCompression]).registerDependencies({'meshopt.encoder': MeshoptEncoder});
  for (let i = 0; i < 3; i++) {
    const name = 'king' + i + '.glb', source = path.join(__dirname, name);
    const doc = await io.read(source);
    doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:'QUANTIZE'});
    const output = path.join('levels/sky/zeus', name);
    await io.write(output + '.build.glb', doc);
    await fs.rename(output + '.build.glb', output);
    await fs.unlink(source); // intermediate Blender export
    const nodes = doc.getRoot().listNodes();
    console.log(i,nodes.length,nodes.reduce((n,j)=>n+j.getMesh().listPrimitives().reduce((s,p)=>s+p.getIndices().getCount()/3,0),0));
    if(!i) console.log(nodes.map(n=>n.getName()+' '+n.getTranslation().map(v=>v.toFixed(2)).join(' ')).join('\n'));
  }
}
pack();
