// Run from the repository after build.py, passing the installed meshopt_encoder.js as argv[2].
import fs from 'node:fs';
const {MeshoptEncoder: encoder} = await import(process.argv[2]);
await encoder.ready;
const ext = 'EXT_meshopt_compression';
function chunk(data, type) {
  const b = Buffer.alloc(8 + ((data.length + 3) & ~3), type === 'JSON' ? 32 : 0);
  b.writeUInt32LE(b.length - 8); b.write(type,4); b.set(data,8); return b;
}
for (const name of ['far-mill','far-sail','far-bough','basket','bough','lamp','ledge','mill','parapet','sail','stump']) {
  if(process.argv.length>3&&!process.argv.slice(3).includes(name))continue;
  const file = fs.readFileSync('/private/tmp/sky-'+name+'.glb'), end = 20 + file.readUInt32LE(12);
  const g = JSON.parse(file.subarray(20,end)), data = file.subarray(end+8), out = [];
  let length = 0, tris = 0;
  g.extensionsUsed = [...g.extensionsUsed || [],ext]; g.extensionsRequired = [ext];
  g.buffers.unshift({byteLength:0});
  for (const [i,v] of g.bufferViews.entries()) {
    const a = g.accessors.find(a=>a.bufferView===i), mode = a.type==='SCALAR'?'TRIANGLES':'ATTRIBUTES';
    const stride = v.byteLength/a.count, at = v.byteOffset||0;
    const c = encoder.encodeGltfBuffer(data.subarray(at,at+v.byteLength),a.count,stride,mode);
    if (mode==='TRIANGLES') tris+=a.count/3;
    v.buffer=1; v.extensions={[ext]:{buffer:0,byteOffset:length,byteLength:c.length,byteStride:stride,count:a.count,mode}};
    const pad=(-c.length)&3; out.push(c,Buffer.alloc(pad)); length+=c.length+pad;
  }
  g.buffers[0].byteLength=length;
  const b = Buffer.concat([file.subarray(0,12),chunk(Buffer.from(JSON.stringify(g)),'JSON'),chunk(Buffer.concat(out),'BIN')]);
  b.writeUInt32LE(b.length,8); fs.writeFileSync('levels/sky/hills/'+name+'.glb',b); console.log(name,tris,b.length);
}
