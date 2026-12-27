// Evaluate shot bones and cable ends with the renderer's own Three build.
import {registerHooks} from 'node:module'
import {readFileSync} from 'node:fs'
registerHooks({resolve(id,c,next){
 if(id==='three')return {url:new URL('../../lib/three.module.js',import.meta.url).href,shortCircuit:true}
 return next(id,c)
}})
global.window={}; global.self=global
const T=await import('three')
const {GLTFLoader}=await import('../../lib/loaders/GLTFLoader.js')
const {shots}=await import('./shots.js')
for(let id of process.argv.slice(2)){
 let shot=shots[id],scene=new T.Scene(),add=o=>(scene.add(o),o)
 const stage={scene,sky:{material:{fragmentShader:''}},uT:{value:0},actors:[{a:{J:{sway_scarfA:new T.Object3D(),sway_scarfB:new T.Object3D()},update(){},root:new T.Group()},st:{}}],shafts:[new T.Group()]}
 for(let item of shot.items){
   let src=readFileSync(item.m+'.glb')
   let g=(await new GLTFLoader().parseAsync(src.buffer.slice(src.byteOffset,src.byteOffset+src.byteLength),'')).scene
   g.position.set(...item.at);g.rotation.set(0,item.ry,item.rz);g.scale.setScalar(item.s)
   add(g)
 }
 const c=shot.camera,cam=new T.PerspectiveCamera(c.fov,16/9,.1,3000)
 cam.position.set(...c.pos);cam.lookAt(...c.look);cam.updateMatrixWorld()
 shot.extra({stage,add,scene,T,rnd:s=>()=>((s=Math.imul(s,1664525)+1013904223)>>>0)/4294967296})
 console.log(id,scene.children.length)
 for(let t of id==='wrath'?[0,1.3,2.1,2.8,3.8,4.4,5.1,5.42,5.48,5.56,5.93,6.6,7.44,8.9]:[shot.still??0]){
   stage.tick?.(t,.033); scene.updateMatrixWorld()
   const point=g=>g.getWorldPosition(new T.Vector3()).project(cam).toArray().map((a,i)=>Math.round(i===0?(a+1)*800:i===1?(1-a)*450:a*100))
   let p=['head','fingersL','fingersR','wheel','ram','kite'].map(n=>scene.getObjectByName(n)).filter(Boolean)
   console.log(t,...p.map(g=>g.name+' '+point(g).slice(0,2).join(',')), 'heads', scene.children.filter(g=>g.getObjectByName('poll')).map(g=>point(g.getObjectByName('poll')).slice(0,2).join(',')).join(' '))
 }
}
