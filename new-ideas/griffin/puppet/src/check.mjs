// Run from the workshop with node src/check.mjs. Load the paper model's
// real leg and feather vertices, exercise all six orders without a GPU.
import * as T from '../repo/core/vendor/three.core.min.js';
import {MeshoptDecoder} from '../repo/core/vendor/meshopt_decoder.module.js';
import {readFileSync as read} from 'node:fs';
await MeshoptDecoder.ready;
const dir='repo/levels/10/';
const file=read(dir+'silk/griffin-paper.glb'), len=file.readUInt32LE(12);
const {nodes,meshes,accessors,bufferViews}=JSON.parse(file.subarray(20,20+len));
const bin=file.subarray(28+len);
const J={}, root=new T.Group(), rig=new T.Group(), points=[];
root.add(rig);
function walk(i,parent) {
  const n=nodes[i];
  if(n.mesh!=null){
    for(const p of meshes[n.mesh].primitives){
      const a=accessors[p.attributes.POSITION], v=bufferViews[a.bufferView].extensions.EXT_meshopt_compression;
      const data=new Uint8Array(v.count*v.byteStride);
      MeshoptDecoder.decodeGltfBuffer(data,v.count,v.byteStride,bin.subarray(v.byteOffset,v.byteOffset+v.byteLength),v.mode,v.filter);
      const shorts=new Int16Array(data.buffer);
      for(let j=0;j<a.count;j++){
        const point=new T.Vector3().fromArray(shorts,(a.byteOffset+j*v.byteStride)/2);
        point.multiplyScalar(n.scale[0]/32767).add(new T.Vector3().fromArray(n.translation));
        points.push({point,parent});
      }
    }
    return;
  }
  const bone=J[n.name]=new T.Bone();
  bone.name=n.name; parent.add(bone);
  if(n.translation)bone.position.fromArray(n.translation);
  for(const k of n.children||[])walk(k,bone);
}
walk(0,rig);
function evaluate(name,dependencies,exports) {
  const js=read(dir+'view/'+name+'.js','utf8').replace(/^import .*$/gm,'').replaceAll('export ','');
  return Function('T',...Object.keys(dependencies),js+'\nreturn {'+exports+'}')(T,...Object.values(dependencies));
}
const M={};
const {ROWS,makeSilk}=evaluate('puppet',{M,flat:x=>x,prepare:()=>{},figure:x=>M[x]},'ROWS,makeSilk');
const silk=makeSilk();
console.log('silk',silk.solid[0].index.count/3,'triangles',silk.joints.length,'joints');
const X=x=>x*.05,Y=y=>X(312-y),smooth=(a,b,x)=>T.MathUtils.smoothstep((x-a)/(b-a),0,1);
const {puppetMotion}=evaluate('second-motion',{ROWS,X,Y,smooth,lerp:T.MathUtils.lerp},'puppetMotion');
const pins=Object.fromEntries(silk.joints.map(j=>[j.name,new T.Bone()]));
const play=puppetMotion(pins), g={root,rig,J,flash:new T.Vector4()}, temp=new T.Vector3();
for(const order of ['012','021','102','120','201','210']){
  play.reset();
  const b={ribbons:[-46,0,46].map(off=>({off})),flash:0,face:-1,x:0};
  const lows={};
  function run(mode,long,side,cut=-1){
    Object.assign(b,{mode:'s-'+mode,long,side,face:-side});
    for(let i=0;i<Math.round(long*30);i++) {
      const t=i/30,k=t/long;
      b.t=long-t; b.flash=Math.max(0,b.flash-1/30);
      if((mode==='swing'?i===14:i===9)&&cut>=0){
        Object.assign(b.ribbons[order[cut]],{cut:true,y:90}); b.flash=.35;
      }
      const s=mode==='swing'?Math.cos(k*Math.PI):1;
      b.y=312-(mode==='last'?0:mode==='drop'?124*(1-k*k):6+118*s*s);
      root.position.set(X(b.x),Y(b.y),0);
      play.pose(g,b,1/30);
      let low=Infinity,which;
      for(const {point,parent} of points) {
        const y=temp.copy(point).applyMatrix4(parent.matrixWorld).y;
        if(!isFinite(y))throw Error(parent.name);
        if(y<low){low=y;which=parent.name;}
      }
      const tag=mode+(mode==='swing'?b.ribbons.filter(r=>r.cut).length:'');
      if(!lows[tag]||low<lows[tag][0])lows[tag]=[+low.toFixed(3),which,i];
    }
  }
  run('hang',1.1,1);run('swing',1.4,1);
  run('hang',1.3,-1,0);run('swing',1.25,-1);
  run('hang',1.3,1);run('swing',1.25,1,1);
  run('hang',.31,-1,2);run('drop',.42,-1);run('last',1.4,-1);
  console.log(order,lows);
}
