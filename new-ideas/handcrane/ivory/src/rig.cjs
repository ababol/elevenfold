// Feed the real poses the glTF bind joints, without a renderer.
const T=require('../repo/core/vendor/three.module.min.js'),fs=require('fs');
const bin=fs.readFileSync('repo/levels/09/aurora/ivory.glb');
const glb=JSON.parse(bin.toString('utf8',20,bin.readUInt32LE(12)+20));
const J={}, root=new T.Group();
for(const n of glb.nodes) if(n.name) {const j=J[n.name]=new T.Group();j.position.fromArray(n.translation);}
for(const n of glb.nodes) for(const i of n.children||[]) J[n.name].add(J[glb.nodes[i].name]);
root.add(J.palm);
const rig={J,root,look:{level:{line:.36}},rig:root,behind:{value:new T.Vector2()},canal:{ripple(){}},flash:{},fade:{}};
const read=p=>fs.readFileSync(p,'utf8');
const kit=read('repo/core/view/kit.js').split('/* ---------- shapes')[0];
const source=kit+read('repo/core/view/eye.js').split('export function wakeOf(b)')[1].replace(/^/,'function wakeOf(b)')+read('repo/levels/09/view/ivory.js').replace("flat(figure('ivory'))","rig").replace('f.coat=quicksilver(f)','f.coat=()=>{}');
exports.env={T,rig};
exports.source='const updatePose=(()=>{'+source.replace(/^import .*$/gm,'').replaceAll('export ','')+`
const r=hand(()=>Object.assign(new T.Group(),{material:{}}),rig.canal);
return b=>poseHand(r,b)})();
`;
