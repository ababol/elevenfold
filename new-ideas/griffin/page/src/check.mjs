// Run from page/ with node src/check.mjs to audit the poses without the renderer.
import assert from 'node:assert/strict';
import * as T from '../repo/core/vendor/three.module.min.js';
import {readFileSync as read} from 'node:fs';
import {createGriffinMotion} from '../repo/levels/10/view/griffin-motion.js';
const source = path => read('repo/'+path+'.js','utf8');
const uri = text => 'data:text/javascript;base64,'+Buffer.from(text).toString('base64');
const three = new URL('../repo/core/vendor/three.module.min.js',import.meta.url).href;
const kit = uri(source('core/view/kit').split('/* ---------- shapes')[0].replace("'three'", "'"+three+"'"));
const view = name => import(uri(source('levels/10/view/'+name).replace('./kit.js',kit).replace("'three'","'"+three+"'")));
const {palace,trimmings,debris}=await view('palace'), {makeRace}=await view('second-motion');
const file=read('repo/levels/10/silk/griffin-paper.glb'), data=JSON.parse(file.subarray(20,20+file.readUInt32LE(12)));
const J={}, root=new T.Group(), rig=new T.Group();
root.add(rig);
function bone(i,parent) {
  const n=data.nodes[i]; if(!n.name)return;
  const j=J[n.name]=new T.Bone(); parent.add(j);
  if(n.translation) j.position.fromArray(n.translation);
  n.children?.forEach(k=>bone(k,j));
}
data.scenes[0].nodes.forEach(i=>bone(i,rig));
const g={root,rig,J,motion:createGriffinMotion(T,J)};
const props=new T.Group(), f={...palace(props),...trimmings(props),...debris(props)}, race=makeRace(f);
let faces=0, meshes=0;
props.traverse(o=>{if(o.isMesh){faces+=o.geometry.attributes.position.count/3*(o.count||1); meshes++}});
const animal = data.meshes.reduce((sum,m) => sum + m.primitives.reduce((n,p) => n + data.accessors[p.indices].count/3,0),0);
console.log({animal, props:faces, total:animal+faces, propMeshes:meshes});
assert(faces+animal<=34000 && meshes+3<=20);
let now=0;
for(const face of [-1,1]) for(const offset of [38,130]) for(const hz of [30,60]) {
  const b={face,side:-face,page:{x:130*face,hole:(130-offset)*face,half:230,gap:34},x:-offset*face,round:1,flash:0};
  const dt=1/hz;
  let turn=0;
  for(const [mode,len] of [['tear',1.5],['race',3.6],['fall',.42],['hurt',1.2],['rise',.8],['tear',1.5],['race',3.6],['fall',.42],['smug',1.3],['tear',1.5],['race',3.6],['fall',.42],['last',1.4]]) {
    if(mode==='tear'){turn++;b.inside=false;b.x=-offset*face;}
    if(mode==='smug'){b.inside=true;b.x=b.page.hole;}
    for(let i=0;i<Math.ceil(len*hz);i++) {
      const k=i/(len*hz);
      if(mode==='race') {
        b.x=b.page.hole-face*(turn===2?Math.max(0,190-295*k):130);
        b.inside=Math.abs(b.x-b.page.hole)<30;
      }
      Object.assign(b,{mode:'s-'+mode,t:len*(1-k),long:len,shoved:mode==='race'&&turn!==2?Math.max(0,.42-k*len%1):0,push:-face,
        up:mode==='tear'?0:mode==='race'?.16*k:mode==='fall'?.16+.84*k*k:1});
      race(g,b,dt,now+=dt,now===dt);
      props.updateMatrixWorld(true);
      if(process.env.PROBE && now<7.6 && i%4===0) console.log(mode,now.toFixed(2),...["foreL4","foreR4","head","tail4","chest"].map(n=>J[n].getWorldPosition(new T.Vector3()).sub(new T.Vector3(b.x/20,0,0)).toArray().map(x=>x.toFixed(1)).join(",")));
      for(const obj of [props,root]) obj.traverse(n=>assert(n.matrixWorld.elements.every(Number.isFinite)));
      assert(Math.abs(J.jaw.rotation.x)<.001);
      if(mode==='race') {
        assert(f.bib.visible);
        assert(Math.abs(f.bib.position.x-b.x/20)<1);
        assert(Math.abs(f.bib.position.y-1.7)<1.1);
        assert(Math.abs(f.mark.position.x-b.page.hole/20)<1e-5);
      }
      if(mode==='rise') {
        const folded=new T.Box3().setFromObject(f.hinge,true);
        assert(folded.max.y<.13);
      }
      if(mode==='hurt'||mode==='last') {
        for(const s of [-1,1]) {
          const edge=f.main.localToWorld(new T.Vector3(s*1.7,4,0));
          assert(Math.abs(edge.x-(b.page.hole+s*34)/20)<1e-5 && Math.abs(edge.z)<1e-5);
        }
        const box=new T.Box3().setFromObject(f.hinge,true);
        assert(Math.abs(box.min.x-b.page.x/20+11.5)<.1 && Math.abs(box.max.x-b.page.x/20-11.5)<.1);
      }
    }
  }
}
console.log('Both sides at 30 and 60 Hz passed.');
