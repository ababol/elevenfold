// Sweep the rigid pole mesh through its poses and inspect contact heights.
// node src/contact.mjs 3 10 12
import {registerHooks} from 'node:module';
import {readFileSync} from 'node:fs';
registerHooks({resolve(id,ctx,next){return next(id==='three'?new URL('../repo/core/vendor/three.module.min.js',import.meta.url).href:id,ctx)}});
const T=await import('three'), {GLTFLoader}=await import('../repo/core/vendor/GLTFLoader.js');
const {scene}=await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync('repo/levels/09/aurora/lodestone.glb')).buffer,'');
const phase=Number(process.argv[2]), start=Number(process.argv[3]), stop=Number(process.argv[4]);
const kit=Function(readFileSync('repo/core/view/kit.js','utf8').split('/* ----------')[0].replace(/^import .*$/gm,'').replaceAll('export const','const')+';return {X,S,smooth,lerp,clamp01};')();
const field=readFileSync('repo/levels/09/view/lode-field.js','utf8').replace(/^import .*$/gm,'').replace('export function','function');
const makeField=Function('T','smooth',field+';return makeField;')(T,kit.smooth);
const rig=readFileSync('repo/levels/09/view/lodestone.js','utf8').replace(/^import .*$/gm,'').replaceAll('export function','function');
const J={};scene.traverse(o=>J[o.name]=o);
const root=new T.Group();root.add(scene);
const initial={root,J,rig:scene,flash:{}};
const {makeLodestone,poseLodestone}=Function('kit','makeDust','makeField','p','figure','flat','M','storm',
  'const {X,S,smooth,lerp,clamp01}=kit;'+rig+';return {makeLodestone,poseLodestone};')
  (kit,()=>()=>{},makeField,{x:-180,y:312},()=>initial,a=>a,{lodestone:{}},{});
const f=makeLodestone(()=>new T.Sprite());
const veil=scene.children.at(-1);
const bounds=new T.Box3();
for(let i=0;i<=(stop-start)*30;i++){
  const u=start+i/30, fallAt=9.65;
  const b={x:0,target:-280,phase,u,tide:0,storm:0,open:kit.clamp01((u-[0,5.08,8.12,7.94][phase])/.44),
    flash:0,mode:u>fallAt&&phase===3?'spent':'idle',fallAt};
  poseLodestone(f,b);root.updateMatrixWorld(true);
  if(veil.visible && !veil.geometry.attributes.position.array.every(Number.isFinite)) throw Error('Invalid field at '+u);
  if(i%3===0) console.log(u.toFixed(2),...['poleL','poleR','archL','archR'].map(name=>bounds.setFromObject(J[name],true).min.y.toFixed(2)));
}
