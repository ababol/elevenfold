// node kit/pack.mjs NAME : kit/out/NAME.glb -> repo/core/title/props/NAME.glb, compressed as banjo.glb is (meshopt; positions stay metres). Borrows the library of level-6, installs nothing.
import {createRequire} from 'module'; import {fileURLToPath,pathToFileURL} from 'url'; import {statSync} from 'fs'; import path from 'path';
const H=path.dirname(fileURLToPath(import.meta.url)), need=createRequire(path.resolve(H,'../../level-6/x.js')), load=async n=>{const m=await import(pathToFileURL(need.resolve(n)));return {...m.default,...m};};
const {NodeIO}=await load('@gltf-transform/core'), {EXTMeshoptCompression,KHRMeshQuantization,EXTTextureWebP}=await load('@gltf-transform/extensions'), {MeshoptEncoder}=await load('meshoptimizer');
await MeshoptEncoder.ready;
const name=process.argv[2], to=process.argv[3]||path.resolve(H,`../repo/core/title/props/${name}.glb`), from=path.resolve(H,`out/${name}.glb`);
const io=new NodeIO().registerExtensions([EXTMeshoptCompression,KHRMeshQuantization,EXTTextureWebP]).registerDependencies({'meshopt.encoder':MeshoptEncoder}), doc=await io.read(from);
const KIND={NORMAL:Int8Array,COLOR_0:Uint8Array,WEIGHTS_0:Uint8Array}, TOP={Int8Array:127,Uint8Array:255};
let verts=0;
for(const m of doc.getRoot().listMeshes())for(const p of m.listPrimitives()){
  verts+=p.getAttribute('POSITION').getCount();
  const glow=p.getAttribute('_GLOW'); if(glow&&!glow.getArray().some(v=>v))p.setAttribute('_GLOW',null);
  for(const [key,T] of Object.entries(KIND)){
    const a=p.getAttribute(key); if(!a||!(a.getArray() instanceof Float32Array))continue;
    const n=a.getElementSize(), v=a.getArray(), out=new T(v.length);
    for(let i=0;i<v.length;i+=n){let sum=0,big=i;for(let k=i;k<i+n;k++){out[k]=Math.round(Math.max(-1,Math.min(1,v[k]))*TOP[T.name]);sum+=out[k];if(v[k]>v[big])big=k;}
      if(key==='WEIGHTS_0')out[big]+=255-sum;} // weights still add up to one
    a.setArray(out).setNormalized(true);
  }
}
for(const a of doc.getRoot().listAccessors())if(!a.listParents().some(p=>p.propertyType!=='Root'))a.dispose();
doc.createExtension(KHRMeshQuantization).setRequired(true);
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.QUANTIZE});
await io.write(to,doc); console.log(name,verts,'points',statSync(from).size,'->',statSync(to).size,'bytes');
