// Run from lamps/ with node src/check.mjs. Probe the actual glb's joint
// hierarchy without a browser. No files are created.
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import * as T from '../repo/core/vendor/three.module.min.js';
import {createGriffinMotion} from '../repo/levels/10/view/griffin-motion.js';
registerHooks({resolve(id,c,next){
  if(id==='./kit.js')return {url:'data:text/javascript,'+encodeURIComponent(readFileSync('repo/core/view/kit.js','utf8').split('/* ---------- shapes')[0].split("from 'three';")[1]),shortCircuit:true};
  if(id==='three')return next(new URL('../repo/core/vendor/three.module.min.js',import.meta.url).href,c);
  return next(id,c);
}});
const {flight}=await import('../repo/levels/10/view/third-motion.js');
const {makeLamp}=await import('../repo/levels/10/view/lamp.js');
const file=readFileSync('repo/levels/10/silk/griffin-paper.glb');
const data=JSON.parse(file.subarray(20,20+file.readUInt32LE(12)));
let total=0,primary=0;
const J={},root=new T.Group(),rig=new T.Group();
root.add(rig);
function joint(i,holder,name){
  const n=data.nodes[i],b=new T.Bone();
  holder.add(b);
  if(n.name)J[n.name]=b;
  if(n.translation)b.position.fromArray(n.translation);
  if(n.mesh!=null)for(const p of data.meshes[n.mesh].primitives){
    const t=data.accessors[p.indices].count/3;
    total+=t;
    if(name.startsWith('prim'))primary+=t;
  }
  for(const c of n.children||[])joint(c,b,n.name||name);
}
joint(0,rig);
const group=new T.Group();
makeLamp(group,0);
const lamp=group.children.reduce((sum,m)=>sum+m.geometry.attributes.position.count/3,0);
const eyes=8, flakes=52*2, pinions=6*20*6;
const upperBound=total+lamp*4+eyes+flakes+Math.max(0,pinions-primary);
console.log({total,primary,lamp,upperBound});
if(upperBound>34000)throw Error('triangle budget');
const run=flight({root,rig,J,motion:createGriffinMotion(T,J)});
const b={face:-1,x:0,step:0};
let now=0;
const v=new T.Vector3(),probe=n=>{J[n].getWorldPosition(v);return [v.x,v.y].map(x=>x.toFixed(2)).join(',')};
function check(){
  for(const [name,j] of Object.entries(J))
    if(!j.matrixWorld.elements.every(Number.isFinite))throw Error(b.mode+' '+name);
}
for(const [mode,len] of Object.entries({begin:2.6,lurk:1.3,warn:1.3,leap:.42,land:2.6,hurt:1.5,last:1.8})){
  b.mode='t-'+mode;
  b.long=len;
  for(let n=0;n<len*30;n++){
    b.t=len-n/30;
    b.y=312-(mode==='leap'?95*Math.sin(Math.PI*n/30/len):0);
    run(b,1/30,now+=1/30);
    check();
    if(n%(mode==='leap'?3:12)===0)console.log(mode,n,'head',probe('head'),'beak',probe('beakTip'),'fore',probe('foreL4'),probe('foreR4'),'hind',probe('hindL4'));
  }
}
// Alternate directions and cut the poses short, including a lamp lit
// before landing. Repeat at low and high frame rates and after a seek.
for(const dt of [1/60,1/30,1/15,.5]){
  for(const [mode,len] of [['begin',2.6],['warn',1.3],['leap',.42],['hurt',1.5],['lurk',1.1],['land',2.6],['last',1.8]]){
    b.face*=-1;
    b.mode='t-'+mode;
    b.long=len;
    for(let n=0;n<6;n++){
      b.t=Math.max(0,len-n*dt);
      run(b,dt,now+=dt);
      check();
    }
  }
}

// Exercise the view with the real rig and one vertex per joint.
const {makeThird}=await import('../repo/levels/10/view/third.js');
const scene=new T.Scene(),camera=new T.PerspectiveCamera();
camera.position.set(0,6,29);
const geometry=new T.BufferGeometry(),joints=Object.keys(J).map(name=>({name}));
for(const attr of ['position','normal','_sn','color','_kj']){
  const width=attr==='_kj'?2:3;
  const a=new T.BufferAttribute(new Float32Array(joints.length*width),width);
  if(width===2)joints.forEach((j,i)=>a.setY(i,i));
  geometry.setAttribute(attr,a);
}
geometry.setIndex(joints.map((_,i)=>i));
const g={root,rig,J,joints,mesh:{geometry},motion:createGriffinMotion(T,J),glow:{},
  flash:{},hurt:{},look:{level:{colour:'#123456'},hulls:[[{material:{color:new T.Color()}}]]}};
const part=makeThird({scene,camera,shown:()=>g});
Object.assign(globalThis,{boss:b,inThird:()=>b.mode!=='fallen',THIRD:{kind:'lamps'},
  TUNE:{boss:{binding:4}},target3:()=>b.mode==='t-land'?b.lamps[0]:null});
await part.load();
b.lamps=Array.from({length:4},(_,i)=>({x:i*170,y:170,out:false,lit:0}));
b.hits=0;
for(const mode of ['idle','t-begin','t-warn','t-land','t-hurt','t-last','fallen']){
  b.mode=mode;
  b.long=2;
  if(mode==='t-hurt'){b.hits=1;b.lamps[0].lit=1.4;b.lamps[0].out=true;}
  for(let n=0;n<60;n++){
    b.t=2-n/30;
    b.crumble=4-n/30;
    part.update(1/30,now+=1/30);
    check();
    if(!g.mesh.geometry.attributes.color.array.every(Number.isFinite))throw Error(mode);
  }
}
if(g.mesh.geometry!==geometry)throw Error('paper was not restored');
console.log('Pose, cut, colour and handoff probes passed');
