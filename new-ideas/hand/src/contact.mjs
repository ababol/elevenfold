// Check floor contact at each fingertip and the trajectory of the socket.
import {T,bin,glb,J,root,f,pose} from './rig.mjs';

const offset=28+bin.readUInt32LE(12);
function attr(index, type, n) {
  const a=glb.accessors[index];
  return new type(bin.buffer,bin.byteOffset+offset+glb.bufferViews[a.bufferView].byteOffset,n*a.count);
}
const vertices=[];
for(const {attributes:a} of glb.meshes[0].primitives){
  const pos=attr(a.POSITION,Float32Array,3),ids=attr(a.JOINTS_0,Uint8Array,4);
  for(let i=0;i<pos.length/3;i++) {
    const name=glb.nodes[ids[i*4]].name;
    const p=new T.Vector3().fromArray(pos,3*i);
    vertices.push({name,v:J[name].worldToLocal(p)});
  }
}
const point=new T.Vector3();
const phases=[[1,[0,.36,1.1,3.65,3.72,4.14,5,5.9]],[2,[5.55,5.73,6,8.2]],[3,[2.8,5.6,6.1,8.5]], [4,[1.6,2.1,2.5,3.4]]];
const sample=process.argv.slice(2).map(Number);
for(const [phase,times] of (sample.length?[[sample[0],sample.slice(1)]]:phases)){
 for(const t of times) {
  const start=[0,5.82,7.85,8.45][phase],stop=[0,9.06,10.81,12.15][phase];
  pose(f,{t,phase:Math.min(3,phase),x:0,flash:0,bloom:+(t>=start&&t<stop),mode:phase===4?'farewell':'idle'});root.updateMatrixWorld(true);
  const lows={};
  let min=99,part,max=-99;
  for(const {name,v} of vertices){
    const y=point.copy(v).applyMatrix4(J[name].matrixWorld).y;
    lows[name]=Math.min(lows[name]??99,y);
    if(y<min){min=y;part=name;}
    max=Math.max(max,y);
  }
  if (process.env.CONTACT) {
    console.log(Object.entries(lows).filter(([k])=>!k.startsWith('petal')||k==='petal0').map(([k,y])=>k+'='+y.toFixed(2)).join(' '));
  }
  const fmt=p=>p.toArray().map(x=>x.toFixed(2)).join(',');
  console.log(phase,t,part,min.toFixed(2),max.toFixed(2),fmt(J.heart.getWorldPosition(point)),fmt(J.cuff.localToWorld(point.set(0,-1.32,0))));
 }
}
