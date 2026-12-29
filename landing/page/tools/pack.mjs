// node pack.mjs in.glb out.glb [ratio of triangles kept in heavy meshes] : same model, rounder numbers, packed with meshopt
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS,EXTMeshoptCompression} from '@gltf-transform/extensions';import {MeshoptEncoder,MeshoptDecoder,MeshoptSimplifier} from 'meshoptimizer';import fs from 'fs';import zlib from 'zlib';
await Promise.all([MeshoptEncoder.ready,MeshoptDecoder.ready,MeshoptSimplifier.ready]);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder});
export async function pack(src,out,o={}){const doc=await io.read(src),root=doc.getRoot();let t0=0,t1=0;const seen=new Set();
 for(const m of root.listMeshes()){ if(o.drop&&o.drop.test(m.getName())){continue}
  for(const p of m.listPrimitives()){const P=p.getAttribute('POSITION'),I=p.getIndices();if(!P)continue;
  if(I)t0+=I.getCount()/3;
  const keep=o.skipFace&&p.getMaterial()?.getName()==='face'?1:o.keep?.(m.getName(),I?I.getCount()/3:0);
  if(I&&keep&&keep<1){const pos=new Float32Array(P.getCount()*3),e=[];for(let i=0;i<P.getCount();i++){P.getElement(i,e);pos.set(e.slice(0,3),i*3)}
   const N=p.getAttribute('NORMAL'),C=p.getAttribute('COLOR_0'),K=p.getAttribute('_KJ'),U=p.getAttribute('TEXCOORD_0'),J=p.getAttribute('JOINTS_0');const w=[];const L=[[N,3,o.wN??.35],[C,3,o.wC??.6],[K,4,3],[U,2,o.wU??1],[J,1,8]].filter(q=>q[0]);let st=0;for(const q of L)st+=q[1];const at=new Float32Array(P.getCount()*st);let off=0;for(const [A,n,ww] of L){for(let i=0;i<P.getCount();i++){A.getElement(i,e);for(let k=0;k<n;k++)at[i*st+off+k]=e[k]}for(let k=0;k<n;k++)w.push(ww);off+=n}
   const idx=new Uint32Array(I.getArray()),[ni,err]=MeshoptSimplifier.simplifyWithAttributes(idx,pos,3,at,st,w,null,Math.floor(idx.length*keep/3)*3,o.err||.004,o.flags||[]);
   if(ni.length<idx.length*.97){const map=new Int32Array(P.getCount()).fill(-1);let n=0;const re=new Uint32Array(ni.length);for(let i=0;i<ni.length;i++){if(map[ni[i]]<0)map[ni[i]]=n++;re[i]=map[ni[i]]}
    for(const s of p.listSemantics()){const A=p.getAttribute(s),a=A.getArray(),z=A.getElementSize(),b=new a.constructor(n*z);for(let i=0;i<map.length;i++)if(map[i]>=0)for(let k=0;k<z;k++)b[map[i]*z+k]=a[i*z+k];const Q=A.clone().setArray(b);p.setAttribute(s,Q)}
    p.setIndices(I.clone().setArray(n<65535?new Uint16Array(re):re))}}
  if(p.getIndices())t1+=p.getIndices().getCount()/3;
  // order for the packer
  {const I=p.getIndices();if(I&&p.listTargets().length===0){const idx=new Uint32Array(I.getArray()),[re,n]=MeshoptEncoder.reorderMesh(idx,true,true);for(const s of p.listSemantics()){const A=p.getAttribute(s),a=A.getArray(),z=A.getElementSize(),b=new a.constructor(n*z);for(let i=0;i<re.length;i++)if(re[i]!==0xffffffff)for(let k=0;k<z;k++)b[re[i]*z+k]=a[i*z+k];p.setAttribute(s,A.clone().setArray(b))}p.setIndices(I.clone().setArray(n<65535?new Uint16Array(idx):idx))}}
  for(const [s,step] of [['POSITION',0],['NORMAL',1/128],['TEXCOORD_0',1/4096]]){const A=p.getAttribute(s);if(!A)continue;const a=A.getArray();if(!(a instanceof Float32Array)||seen.has(a))continue;seen.add(a);let q=step;if(!q){let r=0;for(const v of a)r=Math.max(r,Math.abs(v));q=2**Math.ceil(Math.log2(r/(o.grid||8192)))}for(let i=0;i<a.length;i++)a[i]=Math.round(a[i]/q)*q;A.setArray(a)}
  {const A=p.getAttribute('COLOR_0'),a=A?.getArray();if(a&&!seen.has(a)&&!o.exactColour){seen.add(a);if(a instanceof Uint16Array)for(let i=0;i<a.length;i++)a[i]=Math.round(a[i]/257/2)*2*257>65535?65535:Math.round(a[i]/257/2)*2*257;else if(a instanceof Uint8Array)for(let i=0;i<a.length;i++)a[i]=Math.min(255,Math.round(a[i]/3)*3);A.setArray(a)}}
  {const A=p.getAttribute('NORMAL'),a=A?.getArray();if(a instanceof Int16Array&&!seen.has(a)){seen.add(a);for(let i=0;i<a.length;i++)a[i]=Math.max(-32767,Math.min(32767,Math.round(a[i]/256)*256));A.setArray(a)}}
 }}
 if(o.drop)for(const n of root.listNodes()){const m=n.getMesh();if(m&&o.drop.test(m.getName()))n.dispose()}
 if(o.names)for(const n of root.listNodes()){const q=o.names(n.getName());if(q){n.setName(q);n.getMesh()?.setName(q)}}
 for(const a of root.listAccessors())if(!a.listParents().some(q=>q!==root))a.dispose();for(const m of root.listMeshes())if(!m.listParents().some(q=>q!==root)){for(const p of m.listPrimitives())p.dispose();m.dispose()}
 for(const a of root.listAccessors())if(!a.listParents().some(q=>q!==root))a.dispose();
 doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod[o.how||'QUANTIZE']});
 await io.write(out,doc);{const b=fs.readFileSync(out),n=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+n).toString()),im=j.images?.length||0;if(im>(j.textures?.length||0)){for(let i=j.textures?.length||0;i<im;i++)(j.textures||=[]).push({sampler:0,extensions:{EXT_texture_webp:{source:i}}});j.samplers||=[{}];let t=Buffer.from(JSON.stringify(j));while(t.length%4)t=Buffer.concat([t,Buffer.from(' ')]);const rest=b.subarray(20+n),h=Buffer.from(b.subarray(0,20));h.writeUInt32LE(20+t.length+rest.length,8);h.writeUInt32LE(t.length,12);fs.writeFileSync(out,Buffer.concat([h,t,rest]))}}
 const gz=f=>zlib.gzipSync(fs.readFileSync(f),{level:9}).length;return [gz(src),gz(out),t0|0,t1|0]}
if(process.argv[2]&&process.argv[1].endsWith('pack.mjs')){const k=+process.argv[4]||1;console.log(await pack(process.argv[2],process.argv[3],{how:process.argv[5],keep:(n,t)=>t>1500?k:1}))}
