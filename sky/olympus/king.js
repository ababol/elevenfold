import {bank} from './cloud.js'
import {bolt,impact,strikeLight,flight,ease as E} from './bolt.js'
import * as T from 'three'
const V=(...a)=>new T.Vector3(...a)
const {sin,cos,PI}=Math
// Attach in bind pose. Blender's pivots are in model space.
export function rig(ctx,wrath){
 const {scene,add,stage}=ctx
 const joint=n=>scene.getObjectByName(n)
 const neck=joint('neck'),jaw=joint('jaw'),torso=joint('torso'),heart=joint('heart')
 const arm=joint('shoulderL'),elbow=joint('elbowL'),hand=joint('wristL'),fingers=joint('fingersL')
 torso.attach(neck);neck.attach(jaw);neck.position.z=1.73;neck.scale.setScalar(1.12);torso.attach(heart)
 for(const i of ['L','R']){
  torso.attach(joint('aegis'+i))
  let prev=torso
  for(const name of ['shoulder','elbow','wrist','fingers']){
   let next=joint(name+i);prev.attach(next);prev=next
  }
 }
 const gust=wrath?wind(neck):null
 const mantle=wrath?[-1,1].map((s,i)=>bank(ctx,4.7+s*8.01,6.21,i?-4.12:-6.39,12.42,8.24,1+i,0,.24)):[]
 const halo=bank(ctx,4.7,10,-11,19,12,3,0,.39)
 const curls=[-1,1].map((s,i)=>bank(ctx,4.7+s*7,6,-8.7,13,11,2+i,.01,.29))
 const robe=bank(ctx,5,-.4,-5.7,33,7,6,.01,.46)
 const inner=add(new T.PointLight(0xff920c,28,6))
 const blue=add(new T.PointLight(0x5daaff,0,11));blue.position.set(1,10,-4)
 const edge=add(new T.PointLight(0x54beff,22,10))
 const crown=[]
 const mane=[-1,1].map((s,i)=>bank(ctx,4.7+s*4.78,8.62,-7.76,6.6,5.22,4+i,.01,.46))
 if(wrath)for(let i=-3;i<=3;i++){
  const a=i*.39
  crown.push(bolt(ctx,[4.7+sin(a)*2.8,10+cos(a)*2.2,-10],[4.7+sin(a)*(10.43+Math.abs(i)),10+cos(a)*(i%2?6.14:6.4),-10],.065,81+i,2))
 }
 const palm=bank(ctx,-3,3,-2,5.6,3.8,4,0,.36)
 const aim=V(-6.34,.04,.86)
 const strike=bolt(ctx,[0,0,0],[0,-10,0],.088,54,6)
 const splash=impact(ctx,aim.toArray(),2.45)
 const spot=strikeLight(ctx,-6,5,2)
 const gold=impact(ctx,[4.7,3.4,-5.2],2.42)
 const fire=wrath?flight(ctx,[-9.47,1.43,.68],[4.7,3.39,-5.14],5.03,5.68,2.1):null
 return t=>{
  const lift=wrath?E(t,.69,3.47)-.74*E(t,3.52,4.07)-.26*E(t,5.82,7.92):0
  const charge=wrath?E(t,1.4,3.7)*(1-E(t,3.79,4.69)):0
  const f=wrath?E(t,3.68,3.8)*(1-E(t,3.88,4.33)):0
  const open=wrath?E(t,2.73,3.89)*(1-E(t,6.33,7.91)):1
  for(const side of ['L','R']){
   const plate=joint('aegis'+side),s=side==='L'?-1:1
   plate.position.x=s*(2.35+.97*open)
   plate.position.z=4.71-1.42*open
   plate.rotation.set(-.18*open,s*.33*open,s*.94*open)
  }
  const win=wrath?E(t,5.63,5.82)*(1-E(t,5.9,6.93)):0
  torso.position.y=-.019+.016*sin(t*1.57)+lift*.39
  neck.rotation.set(.117-.067*lift-.44*win,-.51+lift*.137,.067-.13*lift,'YXZ')
  jaw.rotation.x=.014*sin(t*2)+.018*charge+.04*win
  arm.rotation.z=-lift*1.24
  elbow.rotation.x=-lift*1.44
  hand.rotation.set(lift*.27,-lift*.34,lift*.38)
  fingers.rotation.x=.65*lift-.29*f
  joint('shoulderR').rotation.z=-lift*.154
  torso.updateWorldMatrix(true,true)
  const contact=fingers.localToWorld(V(0,-.52,1.75))
  const target=heart.localToWorld(V(0,0,1.33))
  inner.position.copy(target);inner.intensity=7+24*open+164*win
  blue.intensity=wrath?7+charge*18+f*36:0
  edge.position.copy(contact).add(V(0,1,1));edge.intensity=3+charge*112
  halo.position.y=10+lift
  halo.scale.set(1+.94*charge,1+.78*charge,1)
  halo.hot.set(.24+.54*E(t,1,4),.56,.1+charge*.71)
  curls.forEach((g,i)=>{
    g.scale.set(1+charge*(i?.94:.43),1+charge*.45,1)
    g.hot.set(.27+.5*E(t,1,4),.47,.15+charge*(i?.46:1.6))
  })
  mane.forEach((g,i)=>{
    g.scale.set(1+.81*charge,1+.59*charge,1)
    g.position.x=4.7+(i?1:-1)*(5.24+1.53*charge)
    g.hot.set(i?.28:.67,.49,.24+charge*.54)
   })
   robe.hot.set(.18,.48,f*.65)
  crown.forEach((o,j)=>o.set(charge*(1.17+.15*sin(t+j))))
  if(wrath){
   gust.value=charge
   mantle.forEach((g,i)=>{
    g.fade.value=charge*.93
    g.scale.set(.55+(i?.55:.31)*charge,.32+.75*charge,1)
    g.position.y=6.21+charge*(i?1.31:1.54)
    g.hot.set(i?.27:.65,.44,.03+charge*.87)
   })
   palm.position.copy(contact);palm.position.z+=.14
   palm.hot.set(.39+.13*lift,.45,charge*2.35)
   palm.fade.value=charge*.77
   strike.position.copy(contact)
   const d=aim.clone().sub(contact)
   strike.quaternion.setFromUnitVectors(V(0,-1,0),d.clone().normalize())
   strike.scale.y=d.length()/10
   strike.set(f,E(t,3.93,4.34))
   splash.set(f);splash.scale.setScalar(.11+E(t,3.69,3.98))
   spot.intensity=338*f
   fire(t);gold.set(win);gold.scale.setScalar(.21+E(t,5.66,6.16))
  }else{
   palm.position.set(-4.11,4.43,-.77)
   palm.hot.set(.5,.4,.77)
   strike.visible=splash.visible=gold.visible=false
  }
  return f
 }
}

// Pull the outer curls into the anvil. The roots stay on the face.
// Clone just these materials so the calm pose can share a model cache.
function wind(neck){
 const power={value:0}
 neck.traverse(o=>{
  if(!o.isMesh||! /^(rain silver|foam|cloud blue|gold edge|aged bronze)/.test(o.material.name))return
  const m=o.material=o.material.clone()
  m.customProgramCacheKey=()=>'thunderhair'
  m.onBeforeCompile=s=>{
   s.uniforms.squall=power
   s.vertexShader='uniform float squall; varying float rimStorm;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    float tip=smoothstep(1.69,3.55,abs(position.x));
    float beard=smoothstep(1.37,3.6,-position.y);
    transformed.x+=squall*(sign(position.x)*tip*1.56+beard*1.11);
    transformed.y+=squall*(tip*(.74+.19*position.y)+beard*.22);
    rimStorm=squall*(.21+tip+.38*beard);
   `)
   s.fragmentShader='varying float rimStorm;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    float fres=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
    outgoingLight+=rimStorm*vec3(.06,.68,1.52)*(.09+1.14*fres*fres);
    #include <opaque_fragment>`)
  }
 })
 return power
}
