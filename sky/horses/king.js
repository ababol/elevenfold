import {courser,breaker} from './surf.js'
import {bank} from './cloud.js'
import {runner,pulse} from './run.js'
import {line,seeds} from './garden.js'
import {bolt,strikeLight,impact,flight,ease as E} from './bolt.js'
import * as T from 'three'
const {sin,cos,PI}=Math,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),mix=(a,b,u)=>a+(b-a)*u
export const team=[[-5.36,.988,-.47,1.076,.22,-.245],[-3.03,2.69,-3.81,1.203,.05,-.225],[-1.46,.162,.52,.987,.154,.07],[.13,1.86,-1.77,1.046,.316,-.329]]
const mantle=[[-4.29,1.47,-1.32,1.19,.25,-.011],[-2.391,4.27,-3.06,1.09,.17,-.17],[8.29,1.09,-1.29,1.11,2.84,.08],[7.12,3.88,-3.89,1.138,2.89,-.21]]
// A unit ribbon whose endpoints follow bones in world space.
function channel(ctx,w,seed,warm=false){
 const g=bolt(ctx,[0,0,0],[1,0,0],.014,seed,3,warm)
 return (a,b,light,grain=0)=>{
   let d=b.clone().sub(a)
   g.position.copy(a);g.quaternion.setFromUnitVectors(V(1,0,0),d.clone().normalize())
   g.scale.set(d.length(),w,w);g.set(light,grain)
 }
}
export function king(ctx,field,trail,wrath){
 const {scene,add,stage}=ctx
 const find=n=>scene.getObjectByName(n)
 const torso=find('torso'),head=find('head'),wheel=find('wheel'),hull=find('chariot')
 const driver=scene.children.find(o=>o.getObjectByName('torso'))
 const herd=scene.children.filter(g=>g.getObjectByName('barrel'))
 const ride=herd.map((g,i)=>courser(ctx,g,i))
 const reins=herd.map(()=>line(ctx,[[0,0,0],[1,0,0],[2,0,0]],.022,0xd99039,.62))
 const wave=breaker(ctx,-5.91,3.78,-8.56,27.3,17.4)
 let lee=bank(ctx,-6.69,.67,-1.028,10.93,5.51,3,.053,.18)
 lee.renderOrder=1263;lee.fade.value=.72
 let spume=bank(ctx,3.98,.6,.79,16.91,6.12,2,0,.81);spume.renderOrder=1241
 let curl=breaker(ctx,-.64,1.61,-1.09,17.1,8.51);let lip=scene.children.slice(-30)
 lip.forEach((g,i)=>g.renderOrder=1230+i*.01)
 const spray=[-6,-3.66,-1.1,1.53,4.46,7.23,9.88].map((x,i)=>{
    const g=bank(ctx,x,.136,i<2?-1.27:.93,4.87,2.445,i%5+1,0,.87)
    g.renderOrder=1245
    return g
 })
 const edge=add(new T.DirectionalLight(0xffde96,2.15));edge.position.set(-4,3,-7)
 const flare=add(new T.PointLight(0xffac37,8,6,1.69))
 const spark=add(new T.PointLight(0xffcf88,11,7,1.7))
 const grip=bank(ctx,8.83,6.34,-3.23,7.7,5.63,3,.058,.47);grip.renderOrder=970
 const swirls=[0,1,2].map(j=>{
    let g=bank(ctx,0,0,0,3.1+.61*j,1.71,1+j,0,.78);g.renderOrder=1191;return g
 })
 const palm=[channel(ctx,3.56,32),channel(ctx,3.24,57)],gather=channel(ctx,4.7,51)
 const strike=channel(ctx,5.43,819),shock=channel(ctx,2.63,247,true)
 const flash=strikeLight(ctx,9,7,1),pool=bank(ctx,-8,.29,-.73,4.47,2.41,6,.01,.77)
 pool.renderOrder=1281
 const blow=impact(ctx,[-8.26,.06,.42],1.14),hub=V(-.064,9.81,-3.52)
 const win=impact(ctx,hub.toArray(),1.86)
 const stamp=[[-3.68,.097,1.21],[-.44,.122,1.186],[4.63,.068,1.5]].map((p,i)=>{
   let [x,y,z]=p
   seeds(ctx,x,y,z,1.31,13,39+i)
   return [impact(ctx,p,.71),bolt(ctx,[x-.75,y,z],[x+1.57,y+.28,z],.031,8+i,2,true)]
 })
 seeds(ctx,-6,5.38,-1.3,1.84,16,70)
 const run=wrath?runner(ctx,field,trail,3.55,6.23,6.73,[1,-.99]):null
 const launch=V(trail[0][0]+.37,1.4,.21)
 const shoot=wrath?flight(ctx,launch.toArray(),hub.toArray(),6.73,7.38,1.81):null
 const returnBolt=channel(ctx,3.69,308,true)
 function tick(t,dt){
   const u=wrath?E(t,1.47,4.21):0,letGo=wrath?E(t,.71,1.75):0
   const tide=wrath?pulse(t,.74,2.66,2.79,4.33):0
   const back=wrath?pulse(t,3.93,5.08,5.22,5.59):0
   const drop=wrath?pulse(t,5.18,5.62,5.77,6.97):0
   const hit=wrath?pulse(t,5.321,5.47,5.639,6.042):0
   const answer=wrath?pulse(t,7.343,7.57,7.64,8.39):0
   const rest=wrath?E(t,6.11,7.19):0
   const laugh=.23+.44*pulse(t,3.54,4.53,4.87,5.6)
   const phase=wrath?t:.03
   hull.position.set(0,1.52-2.85*u,0)
   hull.scale.set(1+.14*tide,1-.94*u,1-.55*u)
   wheel.position.set(mix(-.83,hub.x-driver.position.x,u),mix(1.86,hub.y-driver.position.y,u)-.88*tide,mix(2.391,hub.z-driver.position.z,u))
   wheel.rotation.z=phase*.64+3.44*u
   wheel.scale.setScalar(.896+.543*u+.054*answer)
   wheel.updateMatrixWorld(true)
   const center=wheel.getWorldPosition(V());flare.position.copy(center);flare.position.z+=.98;flare.intensity=8+39*answer
   torso.position.set(-.04-2.36*u+.41*back-.38*drop,3.89-2.35*u-2.87*tide+.077*sin(phase*3.1)+answer*.19,.12-.26*u)
   torso.rotation.set(.052+.19*drop-.152*answer,-.26+.26*u+.22*back-.22*drop,-.164+.186*u-.135*back+.115*drop-.151*answer)
   torso.scale.set(.828+.551*u,1.01+.361*u,.99+.33*u)
   head.rotation.set(.007-.16*laugh+.11*drop-.092*answer,-.28-.14*u+.064*sin(phase*2),.052-.052*cos(t*3))
   head.scale.setScalar(.572-.041*u)
   find('jaw').rotation.x=.023+(.12+.099*sin(phase*12))*laugh+.088*answer
   find('beardL').rotation.z=.21+.08*cos(4*t)
   find('beardR').rotation.z=.192+.11*sin(4*t)
   for(let j=0;j<3;j++){
     let cloak=find('cloak'+j)
     cloak.rotation.z=.236+.119*cos(3*t-.93*j)
     cloak.scale.x=1.03-.39*u
     let m=swirls[j];m.position.set(10.49+j*.27-u*2.7,5.77-j*.61+.21*sin(3*t+j)-2.36*tide,0)
     m.fade.value=.74-.4*u
   }
   find('shoulderR').rotation.z=.39-.966*u-.374*drop+.076*sin(t*3.7)
   find('elbowR').rotation.z=.19-1.11*u
   find('shoulderL').rotation.z=.164-.33*u-1.52*back-.38*drop+.79*rest-.091*sin(t*3.07)
   find('elbowL').rotation.z=-.121+u*.36+.13*drop+.25*back+.63*rest
   find('wristL').rotation.z=-.31*back+.35*drop
   find('fingersL').rotation.z=-.49*letGo+.41*back
   driver.updateMatrixWorld(true)
   const hand=n=>find('fingers'+n).getWorldPosition(V())
   const L=hand('L'),R=hand('R')
   const crown=wrath?1-E(t,.22,1.06):1
   palm[0](R,R.clone().add(V(-1.16,2.88,-.27)),crown)
   palm[1](R,R.clone().add(V(2.1,-2.61,.62)),crown)
   const charge=wrath?pulse(t,4.32,5.13,5.23,5.46):0
   const source=L.clone().add(V(0,0,.29))
   gather(source,source.clone().add(V(-2.01,-1.58,.81)),charge)
   const target=V(-8.26,.035,.42)
   strike(source,target,hit,E(t,5.71,6.08))
   blow.set(hit);shock(target,V(-4.3,.123,.87),.86*pulse(t,5.53,5.74,5.85,6.34),E(t,5.99,6.33))
   flash.position.copy(R).lerp(source,u).add(V(-.74,.47,1.53));flash.position.lerp(V(-7,2.77,2.14),hit)
   flash.target.position.set(flash.position.x,.12,0)
   flash.intensity=31*crown+charge*46+hit*45
   lee.fade.value=.7+.24*u
   grip.position.copy(R).lerp(source,u).add(V(-.37,-.31,-2.52));grip.hot.set(.51,.58,1.78*crown+2*charge)
   grip.fade.value=.8*crown+.78*charge
   pool.fade.value=pulse(t,5.32,5.61,5.96,6.75)
   pool.hot.set(.47,.46,hit*2.64)
   wave(t,1.02+.15*tide+.037*sin(t),.1+.88*charge)
   curl(t,.07+.99*tide+.29*u,tide*.63+hit*.51)
   lip[0].fade.value=.92*tide+.72*u*(1-tide)
   lip.slice(1).forEach(g=>g.fade.value*=tide+u*.7*(1-tide))
   spume.fade.value=.99*u;spume.position.y=.12+1.27*tide+.27*cos(3*t)
   spark.position.set(-5.3,1.24,1.81);spark.intensity=13*(1-u)+23*tide
   for(let [i,g] of herd.entries()){
     let [x,y,z,s,a,b]=team[i],end=mantle[i],stride=sin(phase*7.46+i*1.23)
     let k=wrath?E(t,1.15+.173*i,3.86+.103*i):0
     g.position.set(mix(x,end[0],k)-(1.2-i*.23)*tide,
       mix(y,end[1],k)+.159*stride+(1.26+.39*i)*tide+u*(.21*cos(t*2.37+i)-.41*drop),mix(z,end[2],k)+.48*tide-(i>1?5.71:0)*sin(PI*k)**2)
     g.rotation.set(0,mix(a,end[4],k),mix(b,end[5],k)+.058*stride-.32*tide+.072*drop)
     g.scale.setScalar(mix(s,end[3],k)+.091*tide)
     ride[i](phase, .17+.62*tide+hit*.51+answer*.77,k,1-.72*k)
     const rein=reins[i],bit=g.localToWorld(V(-1.37,3.19,.54))
     rein.visible=letGo<.98
     if(rein.visible){
       let tip=bit.lerp(L,letGo),middle=L.clone().lerp(tip,.51)
       middle.y-=(.49+i*.106)*(1-letGo)
       rein.geometry.dispose()
       rein.geometry=new T.TubeGeometry(new T.CatmullRomCurve3([L,middle,tip]),14,.021,5)
     }
   }
   spray.forEach((g,i)=>{
    g.position.y=.032+.071*cos(i+3.64*t)+(.42+.23*sin(i*1.9+t))*u+.84*tide
    g.scale.y=.74+(.62+.23*cos(i*2.7))*u+.83*tide
    g.hot.set(.43,.64,.26+hit*(1-i/7)+.63*tide)
   })
   stamp.forEach(([a,b],i)=>{let l=(1-u)*(.57+.36*cos(7.46*phase+2*i));a.set(l);b.set(l)})
   if(wrath){
     run(t,dt);shoot(t);win.set(answer,E(t,7.65,8.24))
     returnBolt(launch,hub,pulse(t,7.289,7.415,7.55,7.98),E(t,7.66,7.99))
     field.pulse.set(-8.26+E(t,5.55,6.54)*5.13,.09,.16,hit+.81*pulse(t,5.52,5.83,5.96,6.83))
     field.glow.set(.27,.76,2.24)
   }else{win.set(0);returnBolt(launch,hub,0);field.pulse.set(4.69,.06,.99,1.55)}
 }
 if(wrath)stage.tick=tick
 else tick(0,0)
}
