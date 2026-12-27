import * as T from 'three'
import {bank} from './cloud.js'
import {bolt} from './bolt.js'
const {sin,cos}=Math
// All anatomy stays opaque. Cloud crests decorate the poll, dock and fetlocks.
export function courser(ctx,g,index,far=false){
 const find=name=>g.getObjectByName(name),mist=[]
 const poll=find('poll')
 const limbs=['lead','reach','kick','drive'].map((name,i)=>{
   let joint=find(name+'Joint')
   let cloud=bank({ ...ctx, add:o=>(joint.add(o),o) },0,0,0,.81,.39,i+1,.05,1)
   cloud.position.set([-.61,.41,.89,.23][i],[-.65,-.55,-.66,-.52][i],.091)
   cloud.renderOrder=1190
   return [find(name),joint,i]
 })
 g.traverse(o=>{
   if(!o.isMesh||o.material.name!=='cloud pearl')return
   let m=o.material=o.material.clone()
   m.color.set([0xffefcf,0xecc28b,0xfff4dd,0xf2daae][index])
   m.roughness=.54;m.metalness=.13
 })
 const sub={...ctx,add:o=>(g.add(o),o)}
 // One crest grows from the poll and another from the dock. Bend
 // the relief in the wind instead of layering narrow parallel ribbons.
 for(let j=0;j<2;j++){
   const mane=j===0,x=mane?.14:3.47,y=mane?4.19:2.26
   const p=bank(sub,x,y,.12,mane?4.72:4.61,mane?2.03:2.21,1+(index+3*j)%6,.021,1.08)
   p.material.fragmentShader=p.material.fragmentShader
    .replace('vec4 m=texture2D',`
      uv.y+=.091*sin(uv.x*6.28+.32*sin(t*2.7))+.01*(uv.x-.5);
      uv.x+=.018*sin(3.*t+uv.y*8.);
      vec4 m=texture2D`)
    .replace('gl_FragColor=vec4(col,','col+=vec3(.21,.156,.14)*smoothstep(.41,.72,p.y);gl_FragColor=vec4(col,')
   p.renderOrder=1195+index;p.fade.value=.93
   mist.push([p,x,y,index,mane])
 }
 const thread=far?null:bolt(sub,[-1.28,4.41,.4],[1.49,4.31,.41],.018,3+index,1,true)
 return (t,surge=0,crest=0,run=1)=>{
   const a=t*7.46+index*1.23
   poll.rotation.z=[-.14,.008,.21,-.062][index]+.09*sin(a+.45)*run
   for(let [root,knee,i] of limbs){
     const phase=a+[0,1.31,3.38,4.52][i]
     root.rotation.z=.51*sin(phase)*run
     knee.rotation.z=(i<2?.53:-.37)*(.84+.92*sin(phase+.19))*run
     root.visible=crest<.5
   }
   for(let [p,x,y,k,mane] of mist){
     p.position.set(x+.13*sin(3*t-k),y+.113*cos(3*t+k),.13)
     p.rotation.z=.091*sin(t*3+k*.8+index)+(mane?-.12:.014)
     p.hot.set(.51,.46,.14+surge*.39)
     p.visible=mane||crest<.5
   }
   thread?.set(.21+.11*sin(t*3)+.3*surge)
   g.updateMatrixWorld(true)
 }
}
// One continuous curling lip.
export function breaker(ctx,x,y,z,w,h,entry=false){
 let o=bank(ctx,x,y,z,w,h,entry?50:4,.061,.975)
 o.rotation.y=entry?-1.57:0
 o.renderOrder=entry?666:889
 if(!entry)o.material.fragmentShader=o.material.fragmentShader.replace('gl_FragColor=vec4(col,','col*=mix(vec3(.61,.67,.91),vec3(1.),smoothstep(.61,.864,p.y));gl_FragColor=vec4(col,')
 return (t,k=1,fire=0)=>{
   o.scale.y=k;o.position.y=y+h*(k-1)*.43;o.hot.set(.24+.27*sin(t*2),.576,fire)
 }
}
