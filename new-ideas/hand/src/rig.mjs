// Run the level's actual pose code on the GLB hierarchy, without a renderer.
import * as T from '../repo/core/vendor/three.module.min.js';
import fs from 'node:fs';
const read=p=>fs.readFileSync('repo/levels/09/'+p,'utf8');
const bin=fs.readFileSync('repo/levels/09/aurora/ivory.glb');
const glb=JSON.parse(bin.toString('utf8',20,bin.readUInt32LE(12)+20));
const J={}, root=new T.Group();
for(const n of glb.nodes) if(n.name) {const j=J[n.name]=new T.Group();j.position.fromArray(n.translation);}
for(const n of glb.nodes) for(const i of n.children||[]) J[n.name].add(J[glb.nodes[i].name]);
root.add(J.palm);
const f={J,root,behind:{value:new T.Vector2()},digits:Array.from({length:5},(_,i)=>[0,1,2].map(n=>J['d'+i+n])),canal:{ripple(){}},glow:{material:{}},coat(){},veil(){}};

const attacks=Function(read('rules/tide.js')+';return ivoryAttacks')();
const kit=fs.readFileSync('repo/core/view/kit.js','utf8').split('/* ---------- shapes')[0];
const source=kit+read('view/ivory.js');
const {pose,reach}=Function('T','ivoryAttacks',
  source.replace(/^import .*$/gm,'').replaceAll('export ','')+';return {pose:poseHand,reach}')(T,attacks);
export {T,bin,glb,J,root,f,pose,attacks,reach};
