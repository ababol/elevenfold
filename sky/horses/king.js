import {smile} from './laugh.js'
import {courser,breaker} from './surf.js'
import {bank} from './cloud.js'
import {runner,pulse} from './run.js'
import {line,seeds} from './garden.js'
import {bolt,strikeLight,impact,flight,ease as E} from './bolt.js'
import * as T from 'three'
const {sin,cos,PI}=Math,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),mix=(a,b,u)=>a+(b-a)*u
export const team=[[-5.21,.85,-.37,1.076,.148,-.197],[-3.28,2.94,-3.91,1.16,.06,-.197],[-1.42,.58,.77,.982,.12,.034],[.031,1.839,-2,1.04,.211,-.214]]
const mantle=[[-6.93,-.62,-3.59,1.35,.17,.018],[-5.24,2.04,-6.11,1.405,.43,-.107],[12.64,-.42,-4.29,1.34,.36,-.012],[10.23,1.85,-6.75,1.43,.57,-.091]]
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
 const grin=smile(ctx,head)
 const ride=herd.map((g,i)=>courser(ctx,g,i))
 const reins=herd.map(()=>line(ctx,[[0,0,0],[1,0,0],[2,0,0]],.022,0xd99039,.62))
 const wave=breaker(ctx,-2.16,2.38,-8.56,22.3,11.4)
 let lee=bank(ctx,-6.69,.67,-1.028,10.93,5.51,3,.053,.18)
 lee.renderOrder=1041;lee.fade.value=.72
 let spume=bank(ctx,3.98,.6,.79,16.91,6.12,2,0,.81)
 spume.renderOrder=1118
 // Fade the tall breaker into the near bank before the canal clips it.
 function softenBase(o){
   o.material.fragmentShader='varying vec3 world;\n'+o.material.fragmentShader.replace(
     'alpha*fade','alpha*fade*smoothstep(-.61,.12,world.y+.29*(v-.5))')
 }
 softenBase(spume)
 // The rolling bank is opaque across the team before the necks break through.
 const curtain=[[-2.8,24,17,5],[6.02,25,18.3,3],[2.5,26,17,4]].map(([x,w,h,n],i)=>{
    let o=bank(ctx,x,-12,3.53+i*.13,w,h,n,0,.81)
    // Extend the interior down to the feet and write depth through its core.
    o.material.depthWrite=true
    o.material.fragmentShader=o.material.fragmentShader
      .replace('vec4 m=texture2D(tex,uv);',`
        // A second roll under the lip keeps the cloud deep as it lifts.
        vec4 under=texture2D(tex,vec2(.13+.74*uv.x, .37+.65*uv.y));
        vec4 m=mix(under,texture2D(tex,uv),smoothstep(.26,.46,uv.y));`)
      .replace('vec4(col,alpha*fade)', 'vec4(max(vec3(.015),mix(vec3(dot(col,vec3(.28,.6,.12))),col,1.235))*vec3(.793,.778,.854),alpha*fade)')
      .replace('if(alpha<.006)discard;', 'alpha=max(alpha,smoothstep(.04,.21,min(p.x,1.-p.x))*smoothstep(.0,.06,p.y)*(1.-smoothstep(.39,.58,p.y))); if(alpha<.08)discard;')
    o.renderOrder=1300+i
    return [o,x,i]
 })
 const banks=[[-5.17,1.31,-1.92,12,6.37,2],[-4.11,2.39,-3.26,11.31,6.24,4],[11.51,.94,-2.14,12.9,6.12,3],[9.2,2.26,-3.49,14,7.33,5]].map(([x,y,z,w,h,n])=>{
   const o=bank(ctx,x,y,z,w,h,n,.014,.96);o.renderOrder=1090+z
   softenBase(o)
   return [o,y]
 })
 const spray=[-6,-3.66,-1.1,1.53,4.46,7.23,9.88].map((x,i)=>{
    const g=bank(ctx,x,.136,i<2?-1.27:.93,4.87,2.445,i%5+1,0,.87)
    g.renderOrder=i<2?1056:1140
    return g
 })
 const edge=add(new T.DirectionalLight(0xffde96,1.72));edge.position.set(-4,3,-7)
 const flare=add(new T.PointLight(0xffac37,8,6,1.69))
 const spark=add(new T.PointLight(0xffcf88,11,7,1.7))
 const grip=bank(ctx,8.83,6.34,-3.23,7.7,5.63,3,.058,.47);grip.renderOrder=970
 const palm=[channel(ctx,3.56,32),channel(ctx,3.24,57)],gather=channel(ctx,4.7,51)
 const strike=channel(ctx,5.43,819),shock=channel(ctx,2.63,247,true)
 const flash=strikeLight(ctx,9,7,1),pool=bank(ctx,-8,.29,-.73,4.47,2.41,6,.01,.77)
 pool.renderOrder=1281
 const blow=impact(ctx,[-8.26,.06,.42],1.14),hub=V(.91,10.38,-4.55)
 // Project the amber centre onto the same plane as the bow. This keeps
 // the charged arrow in front of the robe during its final climb.
 const bull=V(0,3.54,24.46).lerp(hub,(24.46-2.37)/(24.46-hub.z))
 const win=impact(ctx,bull.toArray(),1.48)
 const stamp=[[-3.68,.097,1.21],[-.44,.122,1.186],[4.63,.068,1.5]].map((p,i)=>{
   let [x,y,z]=p
   seeds(ctx,x,y,z,1.31,13,39+i)
   return [impact(ctx,p,.71),bolt(ctx,[x-.75,y,z],[x+1.57,y+.28,z],.031,8+i,2,true)]
 })
 seeds(ctx,-6,5.38,-1.3,1.84,16,70)
 const run=wrath?runner(ctx,field,trail,3.55,6.23,6.73,[1,-.99]):null
 const launch=V(trail[0][0]+.37,1.4,.21)
 const shoot=wrath?flight(ctx,launch.toArray(),bull.toArray(),6.73,7.38,1.81):null
 const returnBolt=channel(ctx,3.69,308,true)
 function tick(t,dt){
   const u=wrath?E(t,2.26,3.04):0,letGo=wrath?E(t,.71,1.75):0
   const tide=wrath?pulse(t,1.08,2.37,2.99,4.09):0
   const back=wrath?pulse(t,3.93,5.08,5.22,5.59):0
   const drop=wrath?pulse(t,5.18,5.62,5.77,6.97):0
   const hit=wrath?pulse(t,5.321,5.47,5.639,6.042):0
   const answer=wrath?pulse(t,7.343,7.57,7.64,8.39):0
   const rest=wrath?E(t,6.11,7.19):0
   const laugh=wrath?.49+.46*pulse(t,3.54,4.53,5.25,5.93):.964,shake=laugh*sin((t-4.25)*12.2)
   const phase=wrath?t:.03
   // Cull the hidden team inside the wave. Contact shading must not
   // trace its outline on the near side of the water.
   const covered=wrath&&t>=2.36&&t<3.061
   driver.visible=!covered
   hull.position.set(0,1.33-2.85*u,0)
   hull.scale.set(1+.14*tide,.859-.81*u,1-.55*u)
   wheel.position.set(mix(-1.14,hub.x-driver.position.x,u),mix(1.86,hub.y-driver.position.y,u)-.88*tide,mix(2.391,hub.z-driver.position.z,u))
   wheel.rotation.z=phase*.64+3.44*u
   wheel.scale.setScalar(.826+.498*u+.033*answer)
   wheel.updateMatrixWorld(true)
   const center=wheel.getWorldPosition(V());flare.position.copy(center);flare.position.z+=.98;flare.intensity=8+39*answer
   torso.position.set(-.33-4.18*u+.15*back-.21*drop,4.52-3.79*u-.79*tide+.077*sin(phase*3.1)+answer*.19,.12-.26*u)
   torso.rotation.set(.052-.035*u+.132*drop-.152*answer,-.26+.26*u+.22*back-.22*drop,-.203+.222*u-.021*back+.059*drop-.106*answer)
   torso.scale.set(.814+.362*u,.879+.368*u,.99+.4*u)
   head.position.set(-.09,4.52+.151*u+.047*shake,.54)
   head.rotation.set(.19-.34*laugh+.055*shake+.113*drop,-.11-.08*u+.041*sin(phase*2),.163-.216*u+.054*shake,'YXZ')
   head.scale.setScalar(.561-.101*u)
   grin(laugh,shake,back,!covered)
   for(let j=0;j<3;j++){
     let cloak=find('cloak'+j)
     cloak.rotation.z=.236+.119*cos(3*t-.93*j)
     cloak.scale.x=1.03-.39*u
   }
   find('shoulderR').rotation.z=.39-1.036*u-.142*drop+.076*sin(t*3.7)
   find('elbowR').rotation.z=.19-1.11*u
   find('shoulderL').rotation.z=.164-.35*u-1.262*back-.55*drop-.25*rest-.091*sin(t*3.07)
   find('elbowL').rotation.z=-.121+u*.36+.13*drop+.134*back+.21*rest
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
   gather(source,source.clone().add(V(-2.76,-2.62,.81)),charge)
   if(charge>.001)palm[0](source,source.clone().add(V(1.09,2.61,.3)),charge)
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
   wave(t,1.02-.42*u+.12*tide+.037*sin(t),.1+.88*charge)
   for(let [o,x,i] of curtain){
     let surge=pulse(t,.87+i*.16,2.34+i*.09,2.99+i*.05,4.23+i*.11)
     o.position.y=-11.76+17.51*surge
     o.position.x=x+3.1*cos(t*1.16+i)
     o.visible=surge>.04
     o.hot.set(.56,.59,.56*surge)
   }
   for(let [o,y] of banks)o.position.y=y-10*(1-u)+.16*sin(t*2.52+y)
   spume.position.y=-4.1+4.21*u+.14*cos(3*t)
   spark.position.set(-5.3,1.24,1.81);spark.intensity=13*(1-u)+23*tide
   for(let [i,g] of herd.entries()){
     g.visible=!covered
     let [x,y,z,s,a,b]=team[i],end=mantle[i],stride=sin(phase*7.46+i*1.23)
     let k=wrath?E(t,2.31+.02*i,3.04+.013*i):0
     g.position.set(mix(x,end[0],k)-(1.2-i*.23)*tide,
       mix(y,end[1],k)+.127*stride*(1-u)+.91*tide+u*(.21*cos(t*2.37+i)-.41*drop),mix(z,end[2],k)+.18*tide)
     g.rotation.set(0,mix(a,end[4],k),mix(b,end[5],k)+.055*stride*(1-u)-.14*tide+.049*drop)
     g.scale.setScalar(mix(s,end[3],k)+.091*tide)
     ride[i](phase, .17+.62*tide+hit*.51+answer*.77,k,1-.82*k)
     const rein=reins[i],bit=g.getObjectByName('poll').localToWorld(V(-.72,-.9,.343))
     rein.visible=letGo<.98
     if(rein.visible){
       let tip=bit.lerp(L,letGo),middle=L.clone().lerp(tip,.51)
       middle.y-=(.49+i*.106)*(1-letGo)
       rein.geometry.dispose()
       rein.geometry=new T.TubeGeometry(new T.CatmullRomCurve3([L,middle,tip]),14,.021,5)
     }
   }
   spray.forEach((g,i)=>{
    g.position.y=-.124+.071*cos(i+3.64*t)+(.31+.23*sin(i*1.9+t))*u+.84*tide
    g.scale.y=.74+(.62+.23*cos(i*2.7))*u+.83*tide
    g.hot.set(.43,.64,.26+hit*(1-i/7)+.63*tide)
   })
   stamp.forEach(([a,b],i)=>{let l=(1-u)*(1-tide)*(.57+.36*cos(7.46*phase+2*i));a.set(l);b.set(l)})
   if(wrath){
     run(t,dt);shoot(t);win.set(answer,E(t,7.65,8.24))
     returnBolt(launch,bull,pulse(t,7.289,7.415,7.55,7.98),E(t,7.66,7.99))
     field.pulse.set(-8.26+E(t,5.55,6.54)*5.13,.09,.16,hit+.81*pulse(t,5.52,5.83,5.96,6.83))
     field.glow.set(.27,.76,2.24)
   }else{win.set(0);returnBolt(launch,bull,0);field.pulse.set(4.69,.06,.99,1.55)}
 }
 if(wrath)stage.tick=tick
 else tick(0,0)
}
