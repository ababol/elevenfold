// node lite.mjs OUTDIR [one] : models that carry more than the page ever shows. From the packed ones (/tmp/y1/packed) and the full ones (/tmp/y1/raw).
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {MeshoptDecoder} from 'meshoptimizer';import {pack} from './pack.mjs';import fs from 'fs';import zlib from 'zlib';import path from 'path';
await MeshoptDecoder.ready;const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder});
const O=process.argv[2],only=process.argv[3];const put=(rel,b)=>{fs.mkdirSync(path.dirname(O+'/'+rel),{recursive:true});fs.writeFileSync(O+'/'+rel+'.glb.js','export const packed=1;export default "'+zlib.gzipSync(b,{level:9}).toString('base64')+'"\n')};
const report=(rel,r)=>console.log(rel,r.map((v,i)=>i<2?(v>>10)+'k':v).join(' '));
async function go(rel,src,o,edit){let f=src;if(edit){const d=await io.read(src);edit(d);f='./in.glb';for(const e of d.getRoot().listExtensionsUsed())if(/meshopt/i.test(e.extensionName))e.dispose();await io.write(f,d)}let best=[0,Infinity];for(const how of ['QUANTIZE','FILTER']){const r=await pack(f,'./t.glb',{...o,how});if(r[1]<best[1]){best=r;fs.copyFileSync('./t.glb','./best.glb')}}const was=zlib.gzipSync(fs.readFileSync('/tmp/y1/packed/'+rel+'.glb'),{level:9}).length;report(rel,[was,...best.slice(1)]);put(rel,fs.readFileSync('./best.glb'))}
const P='/tmp/y1/packed/',R='/tmp/y1/raw/',J={
 // seen once, in the clouds, never larger than the window is high: one version is enough
 castle:()=>go('models/castle',R+'models/castle.glb',{keep:(n,t)=>n==='solid0'?.4:1,wN:.12,wC:.4,err:.0025,flags:['Permissive'],grid:4096,drop:/^(solid|leaf|glass)[12]$/}),
 // the ship's landing place there, a quarter of the window at most: its second version
 quay:()=>go('models/quay',R+'models/quay.glb',{keep:(n,t)=>1,err:.003,grid:4096,drop:/^(solid|leaf|glass)0$/,names:n=>/^(solid|leaf|glass)[12]$/.test(n)?n.slice(0,-1)+(n.at(-1)-1):0}),
 // the great hall behind everything, half haze: its picture (view/inside.js) uses no bumps and no colours of the corners
 vault:()=>go('plain/vault',P+'plain/vault.glb',{keep:()=>1,exactColour:1},d=>{for(const m of d.getRoot().listMaterials())m.setNormalTexture(null);for(const m of d.getRoot().listMeshes())for(const p of m.listPrimitives()){p.setAttribute('COLOR_0',null);const A=p.getAttribute('TEXCOORD_0'),a=A.getArray();for(let i=0;i<a.length;i++)a[i]=Math.round(a[i]*1024)/1024;A.setArray(a)}for(const t of d.getRoot().listTextures())if(!t.listParents().some(q=>q!==d.getRoot()))t.dispose();for(const a of d.getRoot().listAccessors())if(!a.listParents().some(q=>q!==d.getRoot()))a.dispose()})};
// the guitar player at the port: a tenth of the window high
J.linnea=()=>go('people/linnea',P+'people/linnea.glb',{keep:(m,t)=>t>300?.3:1,err:.008,flags:['Permissive'],grid:1024,wN:.03,wC:.2,wU:.4});
for(const k in J)if(!only||only===k)await J[k]();
