import {gesture} from './pose.js'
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
 const pose=gesture(joint)
 const gust=wrath?wind(neck):null
 const halo=bank(ctx,4.7,10,-13,19,12,3,0,.39)
 const curls=[-1,1].map((s,i)=>bank(ctx,4.7+s*5.7,6,-11.3,11,10,2+i,.01,.29))
 const robe=bank(ctx,5,-.4,-5.7,33,7,6,.01,.46)
 const inner=add(new T.PointLight(0xffaf12,28,6))
 const blue=add(new T.PointLight(0x9ecfff,0,14));blue.position.set(1,12,-2)
 const edge=add(new T.PointLight(0x86cfff,22,10))
 const crown=[]
 const key=scene.children.find(o=>o.isPointLight&&Math.abs(o.position.x-1.87)<.001)
 const wrap=wrath?bank(ctx,11.86,5.6,-.68,8.28,5.96,2,0,.18):null
 const ends=wrath?[-1,1].map((s,i)=>bank(ctx,4.7+s*4.85,12.37,i?1.12:-2.16,i?5.83:6.2,5.23,2+i,0,.31)):[]
 const mane=[-1,1].map((s,i)=>bank(ctx,4.7+s*4.78,8.62,-10.9,6.6,5.22,4+i,.01,.46))
 const mantle=[-1,1].map((s,i)=>bank(ctx,4.7+s*6.01,6.21,i?-3.93:-3.63,11,9,1+i,0,.18))
 mantle.forEach(o=>o.visible=wrath)
 // Give the near banks their own depth so screen-space contact shadows
 // don't project a duplicate of the hidden armour onto the vapour.
 for(const o of [robe,...mantle,...ends,...(wrap?[wrap]:[])]){
  o.material.depthWrite=true
  if(o!==robe)o.material.fragmentShader=o.material.fragmentShader.replace(
   'smoothstep(.0,.082,min(p.x,1.-p.x))',
   'smoothstep(.0,.18,min(p.x,1.-p.x)*(.75+.56*v))')
  o.material.fragmentShader=o.material.fragmentShader.replace('if(alpha<.006)','if(alpha*fade<.016)')
 }
 const sky=stage.sky.material.uniforms
 const light=stage.sun,sunset=light.color.clone(),cool=new T.Color('#accfff'),power=light.intensity
 const banks=[]
 scene.traverse(o=>{if(o.hot)banks.push([o,o.material.uniforms.sun.value])})
 if(wrath)for(let i=-3;i<=3;i++){
  const a=i*.39
  crown.push(bolt(ctx,[4.7+sin(a)*2.8,12+cos(a)*2.2,-8],[4.7+sin(a)*(10.43+Math.abs(i)),12+cos(a)*(i%2?6.14:6.4),-8],.065,81+i,2))
 }
 const palm=bank(ctx,-3,3,-2,4.64,3.42,4,0,.099)
 const aim=V(-6.1,.04,.86)
 const strike=bolt(ctx,[0,0,0],[0,-10,0],.079,54,0, false, 6)
 const splash=impact(ctx,aim.toArray(),1.01)
 const spot=strikeLight(ctx,-6,5,2)
 const gold=impact(ctx,[4.28,6.47,-3.49],1.84)
 const fire=wrath?flight(ctx,[-8.63,1.48,.68],[4.28,6.47,-3.49],5.78,6.46,2.1):null
 return t=>{
  const g=wrath?E(t,1.37,3.28)*(1-E(t,7.14,8.74)):0
  const lift=wrath?E(t,.94,3.29)*(1-E(t,7.01,8.69)):0
  const cast=wrath?E(t,4.27,4.74)*(1-E(t,6.45,8.35)):0
  const charge=wrath?E(t,.77,3.46)*(1-E(t,4.79,6.8)):0
  const f=wrath?E(t,4.59,4.73)*(1-E(t,4.83,5.39)):0
  const open=wrath?E(t,4.78,5.16)*(1-E(t,7.18,8.59)):1
  for(const side of ['L','R']){
   const plate=joint('aegis'+side),s=side==='L'?-1:1
   plate.position.x=s*(2.35+.97*open)
   plate.position.z=4.71-1.42*open
   plate.rotation.set(-.18*open,s*.33*open,s*.94*open)
  }
  const win=wrath?E(t,6.4,6.54)*(1-E(t,6.58,7.19)):0
  const contact=pose(wrath?t:0,g,lift,cast,win)
  light.color.copy(sunset).lerp(cool,g)
  light.intensity=power*(1-.58*g)
  if(sky.storm)sky.storm.value=g
  for(const [o,v] of banks)o.material.uniforms.sun.value=v*(1-.85*g)
  const target=heart.localToWorld(V(0,0,1.33))
  inner.position.copy(target);inner.intensity=3+15*open+89*win
  if(wrath){
   // Move the existing warm key out of the rising face and turn the
   // storm light behind his hairline to separate the silhouette.
   key.position.set(1.87-g*.72,10.8+g*2.54,-5.47+g*6.04)
   key.intensity=28+g*29
   blue.position.set(1+g*5.7,12+g*1.1,-2-g*4.68)
   blue.intensity=2+g*21+f*8
   wrap.fade.value=E(g,.02,.78)
   wrap.position.y=4.87+.116*sin(2*t)
   wrap.position.x=11.69+.34*sin(t*1.6)
   wrap.hot.set(.41,.6,.16+charge*.42)
   wrap.rotation.z=.085+.042*sin(t*1.67)
   ends.forEach((o,i)=>{
    o.position.x=i?7.66+.21*sin(t):-.73+.28*sin(t)
    o.position.y=(i?10.89:12.33)+.26*sin(1.66*t)
    o.fade.value=g*(i?.84:.54)
    o.hot.set(i?.31:.62,.58,.19+charge*.37)
   })
  }else blue.intensity=0
  edge.position.copy(contact).add(V(0,.35,1));edge.intensity=charge*17+f*10
  halo.position.y=10+2*g
  halo.scale.set(1+1.35*g,1+.74*g,1)
  halo.hot.set(.24+.54*E(t,1,5),.56,.1+charge*.71)
  curls.forEach((o,i)=>{
    o.position.y=6+g*1.7
    o.position.x=4.7+(i?1:-1)*(5.7+3.1*g)
    o.scale.set(1+g*1.39,1+g*.85,1)
    o.hot.set(.27+.5*E(t,1,5),.46,.1+charge*(i?1.1:.88))
  })
  mane.forEach((o,i)=>{
    o.scale.set(1+1.27*g,1+1.06*g,1)
    o.position.x=4.7+(i?1:-1)*(4.42+3.46*g)
    o.position.y=9.21+g*2.94
    o.position.z=-10.9+g*3.23
    o.hot.set(i?.28:.67,.49,.09+charge*1.27)
   })
  robe.scale.y=1+.95*g;robe.position.z=-5.7+2.7*g
  robe.hot.set(.24+.27*E(t,4.8,6.42),.59,f*.59+g*.23)
  crown.forEach((o,j)=>o.set(charge*(1.17+.15*sin(t+j))))
  if(wrath){
   gust.value=g
   mantle.forEach((o,i)=>{
    o.fade.value=lift
    o.scale.set(.55+(i?1.13:.104)*g,.52+(i?1.51:.41)*g,1)
    o.position.y=6.21+g*(i?2.84:3.84)
    o.position.x=4.7+(i?1:-1)*(12.6-(i?1.87:6.61)*lift)
    o.hot.set(i?.33:.51,.46,.03+charge*(i?.69:.96))
   })
   const inhale=E(t,.77,2.61)
   palm.position.set(-7.46+inhale*5.5,6.56+inhale*3.64,-.77-inhale*5)
   palm.hot.set(.39+.13*lift,.45,.72+charge)
   palm.fade.value=1-inhale+E(t,7.61,8.78);palm.position.lerp(V(-7.46,6.56,-.77),E(t,7.18,7.61))
   strike.position.copy(contact)
   const d=aim.clone().sub(contact)
   strike.quaternion.setFromUnitVectors(V(0,-1,0),d.clone().normalize())
   strike.scale.y=d.length()/10
   strike.set(f,E(t,4.97,5.41))
   splash.set(f*.87);splash.scale.setScalar(.11+E(t,4.62,4.91))
   spot.intensity=338*f
   fire(t);gold.set(win);gold.scale.setScalar(.21+E(t,6.44,6.97))
  }else{
   palm.position.set(-7.46,6.56,-.77)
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
  if(!o.isMesh||! /^(rain silver|foam|cloud blue)/.test(o.material.name))return
  const m=o.material=o.material.clone()
  m.customProgramCacheKey=()=>'thunderhair'
  m.onBeforeCompile=s=>{
   s.uniforms.squall=power
   s.vertexShader='uniform float squall; varying float rimStorm;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    float tip=smoothstep(2.29,4.2,abs(position.x));
    float beard=smoothstep(1.37,3.6,-position.y);
    transformed.x+=squall*(sign(position.x)*tip*(1.38+.23*sin(position.y*3.+position.x*1.61))+beard*.48);
    transformed.y+=squall*(tip*(.09+.043*position.y+.28*sin(position.y*2.+abs(position.x)*1.5))+beard*.22);
    rimStorm=squall*(.06+.36*tip+.045*beard);
   `)
   s.fragmentShader='varying float rimStorm;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    float fres=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
    outgoingLight+=rimStorm*vec3(.37,.54,.79)*(.045+.54*pow(fres,3.));
    #include <opaque_fragment>`)
  }
 })
 return power
}
