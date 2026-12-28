// Run via build.sh. Validate the entire set before replacing live assets.
import fs from 'node:fs';
const {MeshoptEncoder: encoder} = await import(process.argv[2]);
await encoder.ready;
const ext = 'EXT_meshopt_compression';
function chunk(data, type) {
  const b = Buffer.alloc(8 + ((data.length + 3) & ~3), type === 'JSON' ? 32 : 0);
  b.writeUInt32LE(b.length - 8); b.write(type,4); b.set(data,8); return b;
}
let total=0, bell=0;
for (const [iStage,name] of ["hall-c-0","hall-c-1","hall-c-2","hall-c-3"].entries()) {

  const file = fs.readFileSync('townhall/make/c/raw/'+name+'.glb'), end = 20 + file.readUInt32LE(12);
  const g = JSON.parse(file.subarray(20,end)), data = file.subarray(end+8), out = [];
  const parts = n => g.meshes[g.nodes.find(o=>o.name===n).mesh].primitives;
  // Blender can share one index buffer across several primitives.
  const triangles = n => parts(n).reduce((sum,p)=>sum+g.accessors[p.indices].count/3,0);
  if (!iStage) bell=triangles('Cantor');
  const tris=triangles('Tower')+bell;
  const a=parts('Tower').map(p=>g.accessors[p.attributes.POSITION]);
  const min=i=>Math.min(...a.map(v=>v.min[i])), max=i=>Math.max(...a.map(v=>v.max[i]));
  const height=max(1), width=max(0)-min(0), target=5.8+iStage*1.2;
  console.log(name, 'height',height.toFixed(2),'width',width.toFixed(2),'depth',min(2).toFixed(2),max(2).toFixed(2));
  if(height<target-.0001||height>target+.5001||width>6.0001+iStage||min(2)<-4.2001||max(2)>1.6001) throw Error('bounds');
  let length = 0;
  g.extensionsUsed = [...g.extensionsUsed || [],ext]; g.extensionsRequired = [ext];
  g.buffers.unshift({byteLength:0});
  for (const [i,v] of g.bufferViews.entries()) {
    const a = g.accessors.find(a=>a.bufferView===i), mode = a.type==='SCALAR'?'TRIANGLES':'ATTRIBUTES';
    const stride = v.byteLength/a.count, at = v.byteOffset||0;
    const c = encoder.encodeGltfBuffer(data.subarray(at,at+v.byteLength),a.count,stride,mode);
    v.buffer=1; v.extensions={[ext]:{buffer:0,byteOffset:length,byteLength:c.length,byteStride:stride,count:a.count,mode}};
    const pad=(-c.length)&3; out.push(c,Buffer.alloc(pad)); length+=c.length+pad;
  }
  g.buffers[0].byteLength=length;
  const b = Buffer.concat([file.subarray(0,12),chunk(Buffer.from(JSON.stringify(g)),'JSON'),chunk(Buffer.concat(out),'BIN')]);
  total+=b.length;
  if(tris>9000+iStage*3000 || total>1300000) throw Error('budget: '+tris+' tris, '+total+' bytes');
  b.writeUInt32LE(b.length,8); fs.writeFileSync('townhall/make/c/raw/'+name+'.packed',b); console.log(name,tris,b.length);
}
console.log('total',total,'bytes, bell',bell,'triangles');
