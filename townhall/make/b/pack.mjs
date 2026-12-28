// Run from the repository after build.py, passing the installed meshopt_encoder.js as argv[2].
import fs from 'node:fs';
const {MeshoptEncoder: encoder} = await import(process.argv[2]);
await encoder.ready;
const ext = 'EXT_meshopt_compression';
function chunk(data, type) {
  const b = Buffer.alloc(8 + ((data.length + 3) & ~3), type === 'JSON' ? 32 : 0);
  b.writeUInt32LE(b.length - 8); b.write(type,4); b.set(data,8); return b;
}
const ready = new Map();
for (const name of ['hall-b-0','hall-b-1','hall-b-2','hall-b-3']) {
  const file = fs.readFileSync('townhall/make/b/build/'+name+'.glb'), end = 20 + file.readUInt32LE(12);
  const g = JSON.parse(file.subarray(20,end)), data = file.subarray(end+8), out = [];
  // Blender can reuse one index buffer for two differently painted pieces.
  const tris = g.meshes.flatMap(m => m.primitives).reduce((sum,p) => sum + g.accessors[p.indices].count/3, 0);
  let length = 0;
  g.extensionsUsed = [...g.extensionsUsed || [],ext]; g.extensionsRequired = [ext];
  g.buffers.unshift({byteLength:0});
  for (const [i,v] of g.bufferViews.entries()) {
    const a = g.accessors.find(a=>a.bufferView===i), mode = a.type==='SCALAR'?'TRIANGLES':'ATTRIBUTES';
    const stride = v.byteLength/a.count, at = v.byteOffset||0;
    // Discard invisible noise in Blender's positions and normals before compression.
    if (a.componentType===5126 && a.type==='VEC3') {
      const grid = a.max ? 4096 : 2048;
      const snap = x => Math.round(x*grid)/grid;
      for(let j=at; j<at+v.byteLength; j+=4) data.writeFloatLE(snap(data.readFloatLE(j)),j);
      if (a.max) {
        a.max = a.max.map(snap);
        a.min = a.min.map(snap);
      }
    }
    const c = encoder.encodeGltfBuffer(data.subarray(at,at+v.byteLength),a.count,stride,mode);
    v.buffer=1; v.extensions={[ext]:{buffer:0,byteOffset:length,byteLength:c.length,byteStride:stride,count:a.count,mode}};
    const pad=(-c.length)&3; out.push(c,Buffer.alloc(pad)); length+=c.length+pad;
  }
  g.buffers[0].byteLength=length;
  const b = Buffer.concat([file.subarray(0,12),chunk(Buffer.from(JSON.stringify(g)),'JSON'),chunk(Buffer.concat(out),'BIN')]);
  b.writeUInt32LE(b.length,8);
  console.log(name,tris,b.length);
  if (tris > (name.endsWith('0') ? 9000 : 18000)) throw Error('Too many faces');
  ready.set(name,b);
}
if ([...ready.values()].reduce((s,b)=>s+b.length,0)>1300000) throw Error('Too large');
for (const [name,b] of ready) {
  const temp = 'townhall/make/b/build/'+name+'.packed';
  fs.writeFileSync(temp,b);
  fs.renameSync(temp,'levels/sky/hills/'+name+'.glb');
}
