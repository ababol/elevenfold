import * as T from 'three'
import {ease as E} from './bolt.js'
const V=(...a)=>new T.Vector3(...a),Q=()=>new T.Quaternion()
const point=(from,to)=>Q().setFromUnitVectors(from.clone().normalize(),to.normalize())
// Directions in torso space. Keep the elbow out in silhouette and the palm
// free to roll independently of the sweep of the upper arm.
export function gesture(joint){
 const chains=['L','R'].map(s=>['shoulder','elbow','wrist','fingers'].map(n=>joint(n+s)))
 const neck=joint('neck')
 const eyes=['L','R'].map(s=>joint('iris'+s))
 eyes.forEach(o=>{if(o)neck.attach(o)})
 let whites
 neck.traverse(o=>{if(o.material?.name.startsWith('glow lightning'))whites=o.material})
 return (t,g,draw,throwing,hit)=>{
  const rage=E(t,.08,.91)*(1-E(t,7.3,8.7))
  const torso=joint('torso')
  torso.position.set(-.42*g,3.09*g,1.44*g)
  neck.position.set(-.31*g,-.22*rage+.24*g-.38*throwing,2.24+g*1.59)
  neck.rotation.set(.272+.06*rage+.027*throwing-.275*hit,-.68+.10*g,.049-.13*rage,'YXZ')
  joint('jaw').rotation.x=.015*Math.sin(t*2)+.087*draw+.014*hit
  chains.forEach(([upper,lower,hand,digits],index)=>{
   const a=lower.position,b=hand.position
   let elbow,wrist,palm
   if(!index){
    elbow=a.clone().lerp(V(-4.01,-1.84,1.87),draw).lerp(V(-3.64,-2.61,1.79),throwing)
    wrist=b.clone().lerp(V(-1.85,3.51,3.09),draw).lerp(V(-2.01,1.69,4.35),throwing)
    palm=Q().setFromEuler(new T.Euler(-.47*draw+.67*throwing,-.81*draw+.34*throwing,.39*draw-.51*throwing,'YXZ'))
    digits.rotation.x=.88*draw-1.08*throwing
   }else{
    elbow=a.clone().lerp(V(2.56,-4,.59),g)
    wrist=b.clone().lerp(V(-.47,-4.05,3.58),g)
    palm=Q()
   }
   const l=point(a,elbow),r=point(b,wrist)
   upper.quaternion.copy(l)
   lower.quaternion.copy(l).invert().multiply(r)
   hand.quaternion.copy(r).invert().multiply(palm)
   // Keep the load on his right fingertips as the shoulder blade slides.
   if(index){
    const fromSocket=a.clone().applyQuaternion(l).add(b.clone().applyQuaternion(r))
    upper.position.y=-8.51-torso.position.y-fromSocket.y
    upper.position.z=6.49-torso.position.z-fromSocket.z
    upper.position.x=7.99-torso.position.x-fromSocket.x
   }
  })
  torso.updateWorldMatrix(true,true)
  const target=neck.worldToLocal(V(-9,1.38,.58))
  eyes.forEach((o,j)=>{
   if(!o)return
   const x=j?.82:-.82,d=target.clone().sub(V(x,.11,1.63)).normalize()
   o.position.set(x+.43*d.x,.11+.169*d.y,1.82-.041*d.x*d.x)
   o.scale.setScalar(1-.99*g)
  })
  if(whites)whites.emissiveIntensity=2.2+1.25*g
  return chains[0][3].localToWorld(V(.43,-1.77,1.98))
 }
}
