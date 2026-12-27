import * as T from 'three'
import {bank} from './air.js'
import {field} from './cloud.js'
import {footsteps,seeds,verge} from './garden.js'
import {ease as E,flight,impact,lift} from './bolt.js'
const {sin,cos,PI}=Math
// Only the leg vertices below the wool move. Each pair takes turns
// bearing weight, and the knees fold towards the body on landing.
function stride(ram){
 const limbs=[]
 ram.traverse(o=>{
  if(!o.isMesh)return
  let src=o.geometry.attributes.position
  const indices=[]
  for(let i=0;i<src.count;i++){
   let x=src.getX(i),y=src.getY(i),z=src.getZ(i)
   if(y<.71&&x>-.99&&Math.abs(z)>.12&&Math.abs(z)<.49)
    indices.push([i,x,y,Math.sign(x*z),1-E(y,0,.71)])
  }
  if(!indices.length)return
  o.geometry=o.geometry.clone()
  limbs.push([o.geometry.attributes.position,indices])
 })
 return (a,k,fold)=>{
  for(let [buf,indices] of limbs){
   for(let [i,x,y,s,w] of indices){
    buf.setX(i,x+w*(s*cos(a)*.194*k-Math.sign(x)*fold*.18))
    buf.setY(i,y+w*(Math.max(0,s*sin(a))*.147*k+fold*.092))
   }
   buf.needsUpdate=true
  }
 }
}
export function charge(ctx,wheel){
 const {stage,scene}=ctx,R=ctx.rnd(442)
 const prints=Array.from({length:6},(_,i)=>[-6.06+i*.569,.59+(i%2?.15:-.15)])
 const lane=field(ctx,{left:-7,swell:[.23,1.98,2.1],prints,marks:[[-8.1,0,2,1,.29],[6,0,1.17,.61,.09]]})
 const steps=footsteps(ctx,lane,prints,true)
 verge(ctx,lane,2.85)
 seeds(ctx,lane)
 const rams=scene.children.filter(g=>g.getObjectByName('fleece'))
 const ram=rams[0],other=rams[1],pivot=ctx.add(new T.Group())
 pivot.add(ram);ram.position.set(0,-1.13,0);ram.rotation.set(0,.27,0)
 const trot=stride(ram),walk=stride(other)
 const cover=bank(ctx,.31,.52,1.58,4.22,2.1,5,0,.98)
 cover.renderOrder=-608
 const cap=bank(ctx,.26,.7,1.32,2.79,1.53,3,0,.96)
 cap.renderOrder=-609
 const clouds=[]
 for(let i=0;i<14;i++){
  const x=.23+(R()-.5)*3.94,z=.36+R()*.69
  const p=lane.tuft(x,z,.58+R()*1.97,.41+R()*.35,.05,1)
  clouds.push([p,p.position.y])
 }
 const landing=[]
 for(let i=0;i<19;i++){
  const a=R()*6.28
  landing.push([bank(ctx,0,0,0,.62+R()*.92,.66+R()*.45,1+i%6,0,1),cos(a),sin(a),R()])
 }
 const shade=bank(ctx,-4.13,.97,-2.16,6.35,2.97,4,0,.14)
 shade.material.fragmentShader=shade.material.fragmentShader.replace('col=mix(col,tint,air);','col=col*.37+vec3(.012,.017,.041);')
 shade.renderOrder=-598
 const shoot=flight(ctx,[-2.81,.899,.47],[-.65,.12,.5],1.61,1.98,1.54)
 const hit=impact(ctx,[-.65,.12,.78],.65),rise=lift(ctx)
 const shaft=stage.shafts[0],hero=stage.actors[0]
 const planted=shaft.quaternion.clone()
 const dropped=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(1,-.03,.026).normalize())
 const lamp=scene.children.find(o=>o.isPointLight&&o.position.x===-.12)
 const pickup=scene.children.find(o=>o.isPointLight&&o.position.x===1.5)
 const height=lane.point(-.65,.5)[1]
 stage.tick=(t,dt)=>{
  const q=E(t,.11,1.18),draw=E(t,1.03,1.55)*(1-E(t,1.56,1.66))
  const swell=E(t,1.98,2.86)*(1-E(t,3.54,5.17)),hop=T.MathUtils.clamp((t-2.46)/1.44,0,1)
  const liftY=height*swell,fall=E(t,3.83,4.02),rebound=E(t,4.01,4.35)
  wheel.rotation.z=.38*t
  lane.swellTo(swell)
  for(let i=0;i<steps.length;i++){
   let k=E(q,(i-2)*.333-.07,(i-2)*.333+.03)
   if(i<2)k=.62+.17*i
   const age=E(t,3.67+i*.27,5.31+i*.27)
   steps[i](k*(1-age),i<5?k*(1-age):0)
  }
  hero.a.root.position.set(-4.922+1.707*q,-.068+.061*Math.abs(sin(q*3*PI)),.38)
  Object.assign(hero.st,{mode:q>.002&&q<.99?'run':'stand',run:q*3*PI/.082,speed:91,aim:t>1.01&&t<3.92?[1,.38-E(t,1.95,2.94)*1.12+E(t,3.03,3.97)*.83]:null,drawn:draw})
  if(!dt){hero.a.rest();for(let i=0;i<16;i++)hero.a.update(.04,hero.st)}
  for(const [p,h] of clouds){p.position.y=h*swell;p.fade.value=.59*swell}
  cover.fade.value=cap.fade.value=.27*swell
  cover.position.y=.69*swell
  cap.position.y=1.21*swell
  cover.hot.set(.52,.61,.33*swell)
  trot(PI*3.5*E(t,0,2.45)+PI*2*hop,(.85-.52*hop)*(1-fall),.79*fall-.6*rebound)
  walk(PI*2.5*E(t,.14,3.18),.79*E(t,.14,.53)*(1-E(t,2.82,3.17)),.28*(fall-rebound))
  lane.pulse.set(-.65,.14+liftY,.74,.98*E(t,1.91,2.06)*(1-E(t,3.1,4.98)))
  shaft.quaternion.copy(planted)
  shoot(t)
  if(t>=1.98){
    shaft.visible=true;shaft.position.y+=liftY
    // After the hill subsides the tip slips free, the fletching
    // turns down about it and the shaft beds into the cloud.
    const tip=new T.Vector3(0,0,1.54).applyQuaternion(planted).add(shaft.position)
    const drop=E(t,5.11,5.57),bounce=.14*Math.sin(Math.PI*E(t,5.5,5.7))
    shaft.quaternion.slerp(dropped,drop-bounce)
    shaft.position.copy(tip).sub(new T.Vector3(0,0,1.54).applyQuaternion(shaft.quaternion))
    shaft.position.y+=-.013*drop+.039*bounce
    shaft.position.x+=.22*drop
  }
  hit.position.y=.12+liftY;hit.set(E(t,1.945,2)*(1-E(t,2.79,3.16)))
  rise.set(.61*E(t,2.36,2.81)*(1-E(t,2.93,3.44)),E(t,3,3.45))
  lamp.intensity=9*swell;lamp.position.y=liftY+.54
  const x=1.68-1.42*E(t,.1,2.46)+2.19*hop
  const h=1.05+1.45*E(t,1.99,2.46)*(1-hop)+3.55*4*hop*(1-hop)-.54*fall+.31*rebound
  pivot.position.set(x,h,-.1)
  pivot.rotation.z=.035*sin(t*12)*(1-hop)-PI*hop-.27*fall+.22*rebound
  pickup.position.set(x,h+.5,1.59)
  other.position.x=6.9-.94*E(t,.14,3.18)+.21*fall
  other.rotation.z=.026*sin(t*5)
  for(const [p,u,v,k] of landing){
   const b=E(t,3.75,4.35)
   p.position.set(2.3+u*(.74+b*1.17),-.07+k*b*.64,.7+.46*v)
   p.fade.value=E(t,3.75,3.98)*(1-E(t,4.19,5.24))
  }
 }
}
