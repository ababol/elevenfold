import * as T from 'three'
import {bridge,lenses,sparkle,thread} from './light.js'
export const V=(...a)=>new T.Vector3(...a),sat=x=>Math.min(1,Math.max(0,x)),S=(a,b,t)=>T.MathUtils.smoothstep(t,a,b)
export function fly(arrow,p,q){
 arrow.position.copy(p)
 arrow.quaternion.setFromUnitVectors(V(0,0,1),q.clone().sub(p).normalize())
}
export function flash(m,k){
 m.visible=k>.001
 m.material.uniforms.color.value.copy(m.userData.c??=m.material.uniforms.color.value.clone()).multiplyScalar(k)
}
export function playMotion(ctx){
 const {stage,scene,rnd}=ctx,hero=stage.actors[0],arrow=stage.shafts[0],R=rnd(102)
 const start=[-3.63,3.1,.12],end=[6.4,2.4,.12]
 const road=bridge(ctx,start,end,1.71,.89)
 const balcony=bridge(ctx,[-8.26,3.45,-.08],[-5.19,2.64,-.08],.62,.65,1,.85)
 stage.actors[1].a.root.position.copy(balcony(.471,.16))
 const bow=V(-5.39,1.43,.15),string=thread(ctx,bow.toArray(),start,'#ff9944',.023)
 const moths=scene.children.filter(g=>g.getObjectByName('Silkmoth'))
 const point=ctx.add(new T.PointLight('#ffcb82',0,4))
 const drop=lenses(ctx),lens=drop(start,.632)
 const star=sparkle(ctx,[-3.13,3.38,.67],1.2,'#ffefb9',1.45)
 const hit=road(.756),impact=sparkle(ctx,[hit.x,hit.y,.62],1.54,'#fff2c2',1.33)
 const rain=Array.from({length:42},(_,i)=>{
   const a=R()*6.28,r=.45+R()*2.13
   return {d:drop([0,0,0],.1),v:V(Math.cos(a)*r,Math.sin(a)*r+1.6,R()),s:.027+.108*R()**2,lag:R()*.14}
 })
 const ram=scene.children.find(o=>o.getObjectByName('ram'))
 const runLight=ctx.add(new T.PointLight('#b7fbff',0,2.1))
 stage.tick=t=>{
  ctx.groundCloud.lift(S(2.94,3.98,t))
  const draw=S(.23,1.13,t),release=1.22,u=sat((t-release)/.37),q=sat((t-1.59)/1.28)
  const hitTime=2.56,b=S(hitTime,hitTime+.42,t)
  const jump=sat((t-2.95)/.83),step=S(3.69,5.48,t)
  Object.assign(hero.st,{aim:t<2.87?[1,-.94]:null,drawn:t<release?draw:0,run:step*145,mode:jump>0&&jump<1?'jump':step>0&&step<1?'run':'stand',vy:4-8*jump})
  hero.a.root.position.lerpVectors(V(-5.78,-.052,.09),road(.096+.42*step,.097),jump)
  hero.a.root.position.y+=1.2*4*jump*(1-jump)
  runLight.position.copy(hero.a.root.position).y+=.19;runLight.intensity=jump*.44
  if(ram){
   const duck=S(2.35,2.77,t)*(1-S(3.21,4.11,t))
   ram.rotation.z=.074*duck
   ram.position.y=-.09-.058*duck+.018*Math.sin(3*t)
  }
  road.fx.amount.value=q
  arrow.visible=t>=release&&q<.92
  arrow.scale.z=1.55*(.11+.89*S(0,.64,u))
  if(q===0)fly(arrow,bow.clone().lerp(V(...start),u).addScaledVector(V(-.722,-.69,0),arrow.scale.z),V(...start))
  else fly(arrow,road(q-.14).setZ(.63),road(q).setZ(.63))
  for(const p of string){p.visible=t>release&&t<3.36;p.scale.y=Math.max(.001,u);p.position.lerpVectors(bow,V(...start),u*.5);p.material.opacity=p.userData.max??=p.material.opacity;p.material.opacity*=1-S(2.6,3.36,t)}
  lens.scale.setScalar(.632*(1-.83*S(2.5,3.27,t)+.31*S(4.05,5.95,t)))
  flash(star,S(1.41,1.65,t)*(1-S(2.47,3,t)))
  flash(impact,S(2.39,2.63,t)*(1-S(2.59,3.03,t)))
  point.position.copy(road(q)).z=.96;point.intensity=8*S(1.45,1.64,t)*(1-S(2.59,3.03,t))
  moths.forEach((g,i)=>{
    const a=hitTime-t
    g.position.set(i?7.51+.65*Math.max(a,0)+.59*S(2.56,4.78,t):4.54+.81*a,i?1.91+.22*Math.sin(t*2.7)-.27*S(2.64,3.8,t):hit.y+.17*Math.sin(a*3),-.14)
    g.scale.setScalar(i?.77:1.04*(1-b))
    g.visible=i||b<1
    for(const s of [-1,1])g.getObjectByName('veil'+s).rotation.x=s*(-.11+.42*Math.sin(9*t+i))
  })
  for(const {d,v,s,lag} of rain){
   const h=t-hitTime-lag+.186
   d.visible=h>0&&h<1.6
   if(!d.visible)continue
   d.position.copy(hit).addScaledVector(v,1.52*Math.sqrt(h));d.position.y-=4.6*h*h;d.position.z+=.29
   d.scale.setScalar(s*S(0,.19,h)*(1-S(.84,1.52,h)))
  }
 }
}
