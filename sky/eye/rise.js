import * as T from 'three'
import {bolt} from './bolt.js'
const S=T.MathUtils.smoothstep
const V=(x,y,z)=>new T.Vector3(x,y,z)
// Move the pelvis around planted knees, then transfer weight, one foot at a time.
export function rise(ctx,z){
 const {node}=z,base=node('torso').position.clone(),body=node('torso')
 // Scale the released storm about the two feet. The throne stays behind.
 const giant=new T.Group()
 body.parent.add(giant)
 giant.add(body,node('hipCast'),node('hipRest'),node('train'))
 const legs=['Cast','Rest'].map((side,i)=>{
  const hip=node('hip'+side),knee=node('knee'+side),pivot=hip.position.clone(),K=knee.position.clone()
  return (t,a,move)=>{
   const step=S(t,2.88+i*.56,3.54+i*.56),lift=Math.sin(step*Math.PI)
   const foot=K.clone().add(pivot).add(V(-(i?1.84:2.77)*step,.42*lift,i?-.45*step:step*.31))
   hip.position.copy(pivot).add(move)
   hip.rotation.set(a,0,0)
   const axis=K.clone().applyQuaternion(hip.quaternion)
   hip.quaternion.premultiply(new T.Quaternion().setFromUnitVectors(axis.normalize(),foot.clone().sub(hip.position).normalize()))
   hip.scale.z=Math.max(.78,hip.position.distanceTo(foot)/K.length())
   knee.position.copy(foot);hip.updateMatrix()
   knee.position.applyMatrix4(hip.matrix.clone().invert())
   knee.quaternion.copy(hip.quaternion).invert()
   knee.scale.y=1/(1+(hip.scale.z-1)*Math.sin(a)**2)
  }
 })
 const plates=[]
 for(const s of [-1,1]){
  const side=s<0?'Cast':'Rest'
  for(const [part,x,y,d] of [['rib',.28,0,.39],['collar',.12,.28,.21],['armPlate',.28,.074,.2],['shin',.17,.085,.522],['edge',.25,-.04,.42],['thigh',.165,.478,.09]]){
   const o=node(part+side),rest=o.position.clone(),i=plates.length
   plates.push(t=>{
    const f=S(t,2.14+.069*i,3.54+.074*i)
    const breath=f*Math.sin(t*2.08+i*3.47)
    o.position.copy(rest).add(V(s*(x*f+.063*breath),y*f+.074*breath,d*f))
    o.scale.setScalar(1+f*(part==='shin'||part==='armPlate'?.55:.16))
    o.rotation.set(.113*breath,-.176*f*s,.094*breath)
   })
  }
 }
 const dust=grit(ctx,node('throne'))
 const splits=[]
 // Small discharges travel in the exposed gaps between the plates.
 const arcs=[
  ['torso',[-1.42,1.93,1.86],[-.47,.15,2.38]],
  ['torso',[-.47,.15,2.38],[1.56,-.39,2.17]],
  ['kneeRest',[.43,-1.966,1.114],[-.39,-2.712,1.163]],
  ['kneeCast',[-.59,.66,1.328],[.128,-.43,1.346]]
 ].map(([name,a,b],i)=>{
  const f=bolt(ctx,639+i*52,.25,2,1.26),o=node(name)
  return (t,k)=>f(o.localToWorld(V(...a)).toArray(),o.localToWorld(V(...b)).toArray(),S(t,3.54+i*.12,3.97+i*.12),k)
 })
 for(let s of [-1,1]){
  const side=s<0?'Cast':'Rest'
  for(const [name,from,to,w] of [
   ['torso',[.59,2.62,1.93],[s*1.78,3.48,1.56],.19],
   ['shoulder'+side,[s*.32,.23,.95],[s*.96,-1.69,.84],.24],
   ['elbow'+side,[0,0,.7],s<0?[-.82,.33,1.72]:[.21,.04,1.68],.16],
   ['hip'+side,[s*.47,1.13,.53],[s*.4,.978,2.48],.21],
   ['knee'+side,[s*.36,-.31,1.03],[s*.05,-2.61,.71],.29],
  ]){
   const f=bolt(ctx,41+splits.length*6,w,2,1.12)
   const p=node(name),at=.46+splits.length%5*.197
   splits.push((t,k)=>f(p.localToWorld(V(...from)).toArray(),p.localToWorld(V(...to)).toArray(),S(t,at,at+.39),k))
  }
 }
 return (t,wind,punch,recoil,charge)=>{
  const brace=S(t,.53,1.39),push=S(t,1.29,2.08),stand=S(t,1.93,3.53),step=S(t,2.79,4.07)
  const release=S(t,2.34,3.24),press=brace-release
  const lean=push-S(t,2.03,3.41),a=stand*1.526
  const move=V(-step*2.31,2.803*Math.sin(a)-.051*(1-Math.cos(a))-.17*lean-.127*Math.sin(step*Math.PI),2.803*(1-Math.cos(a))+.051*Math.sin(a)+.21*lean)
  const swell=.175*S(t,2.52,4.24)+.028*punch**5
  giant.scale.setScalar(1+swell)
  giant.position.set(1.69*swell,0,-2.83*swell)
  body.position.copy(base).add(move)
  body.rotation.set( .39*lean+.071*step+.175*punch,-.026*stand+.264*wind-.097*punch,-.105*wind+.057*step+.258*punch-.117*recoil+.058*Math.sin(step*Math.PI))
  legs.forEach(f=>f(t,a,move))
  const train=node('train')
  train.position.set(move.x,move.y,move.z*.83);train.scale.z=1-.56*stand;train.scale.y=1+.286*stand;train.position.y-=stand*1.34
  for(const side of ['Cast','Rest']){
   const cloak=node('cloak'+side)
   cloak.rotation.x=-lean*.38+.12*step
   cloak.rotation.z=(side==='Cast'?-1:1)*(.175*step+.09*wind)
  }
  node('neck').rotation.x=.456-.18*S(t,.19,.94)-.29*lean+.081*stand-.276*wind-.078*punch-.258*recoil+.114*S(t,8.52,9.93)
  node('jaw').rotation.x=.161*wind+.26*punch
  node('beard').rotation.x=-.35*lean+.19*Math.sin(t*2)*charge-.24*recoil
  node('shoulderCast').rotation.set(-.42*lean,0,-.623*release-.56*wind+.159*punch)
  node('elbowCast').rotation.set(-.643*wind+.465*punch-.19*lean,0,0)
  node('wristCast').rotation.set(.14*press,1.03*press+.47*release+.626*punch,-.56*wind+.63*punch)
  node('fingersCast').rotation.z=-.79*wind+.7*punch-.46*press
  node('shoulderRest').rotation.set(-.42*lean,0,.28*release-.081*punch)
  node('elbowRest').rotation.set(-.22*lean,.47*release+.46*wind+.125*punch,0)
  node('wristRest').rotation.set(0,-.61*release,0)
  node('fingersRest').rotation.x=.62*release+wind*.43
  if(press>0){
   plant(node,'Rest',body,press)
   plant(node,'Cast',body,press)
  }
  const breakage=S(t,2.05,3.57)
  for(const side of ['Cast','Rest']){
   const back=node('back'+side)
   back.rotation.x=-breakage*(side==='Cast'?1.27:.66)
   back.rotation.z=breakage*(side==='Cast'?.43:-.4)
  }
  plates.forEach(f=>f(t))
  dust(t)
  arcs.forEach(f=>f(t,.064+.48*charge+.27*recoil))
  splits.forEach(f=>f(t,.37*(1-S(t,1.58,2.18))+.16*S(t,2.32,3.79)+.39*charge))
 }
}
// Solve the elbow from the shoulder and a fixed contact on each stone armrest.
function plant(node,side,body,weight){
 const sign=side==='Cast'?-1:1,shoulder=node('shoulder'+side),elbow=node('elbow'+side),wrist=node('wrist'+side)
 const goal=V(sign*3.539,5.274,1.96).sub(body.position).applyQuaternion(body.quaternion.clone().invert()).sub(shoulder.position)
 const a=elbow.position.length(),b=wrist.position.length(),d=goal.length(),axis=goal.clone().normalize()
 const advance=(a*a+d*d-b*b)/(2*d)
 const pole=V(sign*.64,-.42,-1).applyQuaternion(body.quaternion.clone().invert())
 pole.addScaledVector(axis,-pole.dot(axis)).normalize()
 const joint=pole.multiplyScalar(Math.sqrt(Math.max(0,a*a-advance*advance))).addScaledVector(axis,advance)
 const upper=new T.Quaternion().setFromUnitVectors(elbow.position.clone().normalize(),joint.clone().normalize())
 const lower=new T.Quaternion().setFromUnitVectors(wrist.position.clone().normalize(),goal.sub(joint).normalize())
 const palm=new T.Quaternion().setFromEuler(sign<0?new T.Euler(.31,1.13,0):new T.Euler(-.21,0,0))
 if(sign<0)palm.multiply(new T.Quaternion().setFromAxisAngle(V(-.927,.209,.426).normalize(),2.52))
 shoulder.quaternion.slerp(upper,weight)
 elbow.quaternion.slerp(upper.invert().multiply(lower),weight)
 wrist.quaternion.slerp(lower.invert().multiply(body.quaternion.clone().invert()).multiply(palm),weight)
}
function grit(ctx,parent){
 const r=ctx.rnd(991),n=220,geom=new T.BufferGeometry(),p=new T.Float32BufferAttribute(new Float32Array(3*n),3)
 geom.setAttribute('position',p)
 const a=Array.from({length:n},(_,i)=>[r()<.5?-1:1,1.26+r()*2.2,5+r()*4,1.94*r(),(i%3?.53:1.9)+r()*1.04,r()])
 const dust=new T.Points(geom,new T.PointsMaterial({color:'#e4c28d',size:.074,transparent:true,opacity:.74,depthWrite:false}))
 dust.frustumCulled=false;parent.add(dust)
 return t=>{
  a.forEach(([s,x,y,z,start,d],i)=>{
   const dt=t-start
   p.setXYZ(i,s*(x+dt*(d+.19)),dt<0?-50:y-6*dt*dt,z+dt*d)
  })
  p.needsUpdate=true
 }
}
