// Run from lamps/ with node src/check.mjs. Probe the actual glb's joint
// hierarchy without a browser. No files are created.
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import * as T from '../repo/core/vendor/three.module.min.js';
import {createGriffinMotion} from '../repo/levels/10/view/griffin-motion.js';
registerHooks({resolve(id,c,next){
  if(id==='./kit.js')return {url:'data:text/javascript,'+encodeURIComponent(readFileSync('repo/core/view/kit.js','utf8').split('/* ---------- shapes')[0].split("from 'three';")[1]),shortCircuit:true};
  if(id.startsWith('../vendor/'))return next(new URL('../repo/core/vendor/'+id.split('/').pop(),import.meta.url).href,c);
  if(id==='./models.js')return {url:'data:text/javascript,export const M={},lighten=m=>m',shortCircuit:true};
  if(id==='./mat.js')return {url:'data:text/javascript,export const KINDS=[]',shortCircuit:true};
  if(id==='three')return next(new URL('../repo/core/vendor/three.module.min.js',import.meta.url).href,c);
  return next(id,c);
}});
const {RIM_EDGES}=await import('../repo/levels/10/view/rim.js');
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
const eyes=8, flakes=52*2, pinions=6*20*6, carpet=20*3;
const upperBound=total+lamp*4+eyes+flakes+carpet+Math.max(0,RIM_EDGES*2+pinions-primary);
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

// Exercise the real skin as well as the solver.
const {makeThird}=await import('../repo/levels/10/view/third.js');
const {GLTFLoader}=await import('../repo/core/vendor/GLTFLoader.js');
const {MeshoptDecoder}=await import('../repo/core/vendor/meshopt_decoder.module.js');
const {convert}=await import('../repo/levels/10/view/glb.js');
const glb=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.length),'');
const {solid:[geometry],joints}=convert('paper',glb.scene,{});
geometry.setAttribute('_sn',geometry.attributes.normal.clone());
const scene=new T.Scene(),camera=new T.PerspectiveCamera();
camera.position.set(0,6,29);
const g={root,rig,J,joints,mesh:{geometry},motion:createGriffinMotion(T,J),glow:{},
  flash:{},hurt:{},look:{level:{colour:'#123456'},hulls:[[{material:{color:new T.Color()}}]]}};
const part=makeThird({scene,camera,shown:()=>g});
Object.assign(globalThis,{boss:b,p:{x:-210},inThird:()=>b.mode!=='fallen',THIRD:{kind:'lamps'},
  TUNE:{boss:{binding:4}},target3:()=>b.mode==='t-land'?b.lamps[0]:null});
await part.load();
b.lamps=Array.from({length:4},(_,i)=>({x:i*170,y:170,out:false,lit:0}));
b.hits=0;
const rim=scene.children[0].children.at(-1);
let maxEdges=0;
for(const offset of [0,-11,11]){
  camera.position.x=offset;
  b.face=offset>0?1:-1;
  globalThis.p.x=b.face*210;
  b.hits=0;
  b.lamps[0].lit=0;
  b.lamps[0].out=false;
  for(const mode of ['idle','t-begin','t-lurk','t-warn','t-leap','t-land','t-hurt','t-last','fallen']){
    b.mode=mode;
    b.long=2;
    if(mode==='t-hurt'){b.hits=1;b.lamps[0].lit=1.4;b.lamps[0].out=true;}
    for(let n=0;n<60;n++){
      b.t=2-n/30;
      b.crumble=4-n/30;
      part.update(1/30,now+=1/30);
      check();
      if(rim.visible&&rim.parent.visible){
        const edges=rim.geometry.drawRange.count/6;
        if(!edges||edges>=rim.geometry.index.count/6)throw Error('rim clipped in '+mode);
        maxEdges=Math.max(maxEdges,edges);
      }
      if(!g.mesh.geometry.attributes.color.array.every(Number.isFinite))throw Error(mode);
    }
  }
  if(g.mesh.geometry!==geometry)throw Error('paper was not restored');
}
console.log({maxEdges});
console.log('Pose, cut, colour and handoff probes passed');

// Both directions must leave the toe pivots above the carpet at the
// strongest wrench, even when frames are dropped.
for(const face of [-1,1])for(const dt of [1/60,1/30,1/15]){
  b.face=face;
  b.mode='t-land';
  b.long=2.6;
  let low=Infinity,high=-Infinity;
  for(let n=0;n*dt<2.6;n++){
    b.t=2.6-n*dt;
    run(b,n?dt:.5,now+=dt);
    for(const paw of [J.foreL4,J.foreR4,J.hindL4,J.hindR4]){
      paw.getWorldPosition(v);
      low=Math.min(low,v.y);
      high=Math.max(high,v.y);
    }
  }
  if(low<.27||high>.31)throw Error('lost foot contact at '+1/dt+' fps, facing '+face);
}
console.log('Toe contact passed at 15, 30 and 60 fps in both directions');
