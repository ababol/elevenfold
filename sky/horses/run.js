import {bolt,impact,flight,strikeLight,ease as E} from './bolt.js'
import {glow} from './garden.js'
import {bank} from './cloud.js'
const {sin,cos,PI,max,min}=Math
export const pulse=(t,a,b,c,d)=>E(t,a,b)*(1-E(t,c,d))
// The same charge in the town and at the chariot. Feet are keyed to distance.
export function runner(ctx,floor,marks,start,stop,loose,aim){
 const {stage,T,add}=ctx,{st,a}=stage.actors[0],R=ctx.rnd(945)
 const scarf=a.update.bind(a)
 let lift=0
 a.update=(dt,state)=>{scarf(dt,state);for(const n of ['sway_scarfA','sway_scarfB'])a.J[n].rotation.x+=lift*.37}
 const particles=Array.from({length:44},(_,i)=>{
   const w=.009+R()*.025
   return [glow(ctx,[0,0,0],[w,w*1.58,w],i%4?0xffbe53:0xfff6b6,4.7),R(),R(),R()]
 })
 const heels=bolt(ctx,[-1.28,.071,0],[-.18,.21,0],.042,8,2,true)
 const silk=bolt(ctx,[-.718,.42,.18],[-.172,1.08,.16],.029,51,2,true)
 const lamp=add(new T.PointLight(0xffbf4b,0,2.1,1.67))
 const x1=marks[0][0],x0=marks.at(-1)[0],puffs=marks.map(([x,z],i)=>{
    let o=bank(ctx,x,.035,z+.21,.69,.36,2+i%4,.02,.9)
    o.renderOrder=1281;return o
 })
 return (t,dt)=>{
  const u=E(t,start,stop),x=x0+(x1-x0)*u
  let stored=1-E(t,loose,loose+.23)
  lift=stored*E(u,.52,.79)
  let heel=stored*E(u,.19,.41)
  const running=t>start+.076&&t<stop-.037
  a.root.position.set(x,-.107+.027*sin(u*PI*10),0)
  Object.assign(st,{mode:running?'runaim':'stand',run:94+(x-x1)*46,speed:138,wind:1+lift,aim:t>stop-.55&&t<loose+.72?aim:null,drawn:pulse(t,stop-.49,loose-.15,loose-.048,loose)})
  if(!dt){for(let i=0;i<5;i++)a.update(.053,st)}
  lamp.position.set(x-.26,.35,.37);lamp.intensity=heel*1.63
  for(let i=0;i<marks.length;i++){
    let age=x-marks[i][0]+.136
    let w=E(age,0,.24)*(1-E(age,2.29,6.41))*(1-E(t,loose+.15,loose+1.69))
    floor.stamp(i,w*1.14)
    let o=puffs[i];o.fade.value=w*.85;o.position.y=.083+.107*sin(w*PI)
    o.scale.setScalar(.79+.73*w);o.hot.z=w*.45
  }
  for(let [o,r,s,v] of particles){
    let h=(r+t*.91)%1,k=sin(h*PI)
    o.position.set(x-.17-h*(1.17-.52*lift)+v*.19,.093+s*.38*k+lift*(1-h)*v*1.25,.25+.21*s)
    o.visible=r<heel*.62+lift*.39
    o.scale.setScalar(.001+k*(.013+.023*v)*heel)
  }
  heels.position.set(x,0,.32);heels.set(heel*.89+.58*pulse(t,loose,loose+.22,loose+.68,loose+1.18))
  silk.position.set(x,0,0);silk.set(lift*.84)
 }
}
export function chain(ctx,floor,marks,halo){
 const {stage,scene,T}=ctx
 const run=runner(ctx,floor,marks,.25,2.37,2.71,[1,0])
 const [a,b,c]=[[.48,1.06,.52],[4.37,3.75,.32],[6.82,1.96,.64]]
 const fly=flight(ctx,[-3.61,1.06,.22],a,2.71,3.06,1.63)
 const arcs=[bolt(ctx,a,b,.052,3,3),bolt(ctx,b,c,.049,35,3)]
 const hits=[a,b,c].map((p,i)=>impact(ctx,p,[.65,.34,.47][i]))
 const lamps=[strikeLight(ctx,1.04,2,1.31),strikeLight(ctx,5.4,3.63,1.3)]
 const monsters=scene.children.filter(g=>g.getObjectByName('ram')||g.getObjectByName('kite'))
 const tumbles=monsters.map((g,i)=>{
    const x=g.position.x,y=i===1?0:1.04,z=g.position.z
    let puff=bank(ctx,x+1.09,.06,.93,3.04,1.44,2+i,0,.91);puff.renderOrder=1262
    return (t)=>{
      let age=t-3.06-i*.149
      let q=E(age,.29,1.54),bump=sin(q*PI)
      let adv=1-E(t,.26,2.97)
      let fall=i===1?E(age,.27,1.22):0
      let rot=([-.13,.146,-.205][i])*(1-adv)-q*(i===1?3.37:4.49)
      let rise=i===1?3.92*(1-fall)+.21*adv*sin(5*t)+.39*bump:1.003+.86*bump+.09*adv*sin(t*9+i)-.41*q
      // Roll over the shoulders, then settle sideways on the fleece.
      let settle=E(age,.76,1.57)
      if(i!==1){
        rot=rot*(1-settle)-2*PI*settle
        g.rotation.set(-1.47*settle,[-.22,0,-.26][i],rot,'YZX')
        let pivot=new T.Vector3(0,1.06,0).multiplyScalar(g.scale.x).applyQuaternion(g.quaternion)
        g.position.set(x+adv*1.35+q*.96,(1+.94*bump+.09*adv*sin(t*9+i))*(1-settle)+.552*settle+.27*sin(PI*settle),z).sub(pivot)
      }else{
        g.rotation.z=rot
        g.position.set(x+adv*1.35+q*.71,rise+.54*q,z)
      }
      puff.fade.value=pulse(age,.94,1.29,1.48,2.29);puff.scale.setScalar(.21+q*.96)
      puff.position.y=-.073+.37*pulse(age,.96,1.23,1.31,1.87)
    }
 })
 stage.tick=(t,dt)=>{
   run(t,dt);fly(t)
   for(let f of tumbles)f(t)
   hits.forEach((g,i)=>{let r=t-3.06-.149*i;g.set(pulse(r,-.03,.026,.29,.61),E(r,.34,.67))})
   arcs.forEach((g,i)=>{
     let r=t-3.092-i*.149
     g.set(pulse(r,0,.11,.44,.76),E(r,.52,.81))
     lamps[i].intensity=(i?18:11)*pulse(r,-.08,.07,.29,.67)
   })
   halo.hot.set(.17+.62*E(t,3.07,3.7),.67,.76*pulse(t,3,3.24,3.57,4.16))
   floor.pulse.set(.53+6.46*E(t,3,3.7),.04,0,pulse(t,3,3.2,3.6,4.3))
 }
}
