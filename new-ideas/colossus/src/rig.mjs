import {registerHooks} from 'node:module';
import {readFileSync} from 'node:fs';
registerHooks({resolve(id,ctx,next){return next(id==='three'?new URL('../repo/core/vendor/three.module.min.js',import.meta.url).href:id,ctx)}});
const {GLTFLoader}=await import('../repo/core/vendor/GLTFLoader.js');
const {scene}=await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync('repo/levels/09/aurora/lodestone.glb')).buffer,'');
// Match the named transform test in view/glb.js.
let triangles = 0, joints = 1;
scene.traverse(o => {
  if (o.isMesh) triangles += o.geometry.attributes.position.count / 3;
  const primitive = o.isMesh && o.parent?.isGroup && o.parent!==scene && o.parent.children.every(c=>c.isMesh);
  if (o!==scene && o.name && !primitive) joints++;
});
console.log({triangles,joints});
if (joints>90 || triangles>26000) process.exitCode = 1;
