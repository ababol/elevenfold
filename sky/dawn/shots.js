import {footsteps,orchard,verge,flowers,seeds,spring,meadow} from './garden.js'
import {flight,impact,bolt,lift,strikeLight} from './bolt.js'
const item=(id,x,y,z,s=1,ry=0,rz=0)=>({m:'own/dawn-'+id,at:[x,y,z],s,ry,rz})
const lamp=(x,y,z,power,color='#ffad57',reach=7)=>({at:[x,y,z],power,color,reach})
import {bank,dawn,shafts} from './air.js'
import {field} from './cloud.js'
window.KEEP=true
export const look={shade:'real',tone:'aces',sky:['#609cba','#91cadb','#ffc899'],clouds:0,
 sun:{dir:[-.68,.71,.27],color:'#ffdfb6',power:3.52},fill:{sky:'#c7dcff',ground:'#df9fae',power:1.04},
 fog:{color:'#ebb1bb',near:18,far:74},exposure:.83,bloom:{strength:.27,radius:.4,threshold:.92},
 aaa:{image:'sky',environment:.55,air:{strength:.16},curve:{saturation:.95,contrast:1.02}}}
const dew={kind:'still',deep:'#f5b592',tint:'#ffe9e8',rough:.103,mirror:.37,flow:[.22,0],wave:1.25,glint:.2,y:-.54,area:[-45,-58,45,17]}
const sleepTrees=[item('bough',14.16,.65,-8.6,1.32),item('bough',-7.37,.91,-3.65,1.27,-.88),item('bough',-6.1,1.43,-12,.88)]
const arrive={camera:{pos:[1.54,3.69,9.21],look:[3.25,.24,-14],fov:51},shadow:26,
 items:[{...item('sleep',-4.3,6.85,-33,2.07,.86,.54),rx:-.31},...sleepTrees,item('house',12.58,.64,-15.4,1.49,-.41),item('house',-4.37,1.11,-13,.69,.24)],
 lamps:[lamp(10,2,-13,15),lamp(-1,.51,1.5,.36)],
 people:[{name:'sella',at:[-.061,-.133,-1.03],do:{yaw:2.91,wind:1.3}}],
 canals:[dew],
 extra(ctx){
 dawn(ctx,.268,.095,.117,.244)
 bank(ctx,-15,.4,-21,29,14,4,.09,.86)
 bank(ctx,22,1,-29,26,17,5,.2,.9)
 const marks=[[1.03,-.62,.53,1,.09]]
 const prints=Array.from({length:9},(_,i)=>[1.03-.482*(i+1),-.57+.021*i+.18*(i%2?1:-1)])
 const near=field(ctx,{entry:true,start:-5,end:29,right:1.95,marks,prints})
 const far=field(ctx,{entry:true,start:-6,end:34,left:6.67,right:22,far:true})
 meadow(ctx,near,far)
 footsteps(ctx,near,prints).forEach((fn,i)=>fn(1-.018*i,.77+.032*i))
 mane(ctx,ctx.scene.getObjectByName('sleep'),true)
 for(let i=0;i<14;i++){
   let t=i/14
   bank(ctx,-3.3+t*2.7,2.56-2.67*t,-25+20*t,11.4-6*t,4.26-t*2,1+i%6,.09,.75).fade.value=.84
 }
 seeds(ctx,near,true)
 spring(ctx,far.point(5.79,7.09),-2.27,1.17)
 const shade=bank(ctx,-.54,1.21,-3.5,3.44,2.1,4,.02,.22)
 shade.material.fragmentShader=shade.material.fragmentShader.replace('col=mix(col,tint,air);','col=col*.48+vec3(.014,.02,.059);')
 shade.renderOrder=-598
 for(let i=0;i<16;i++){
   let x=-2.6+i*.25,[u,y,v]=near.point(x,1.94)
   bank(ctx,u+.11,-.26,v,.89+.51*Math.cos(i),.84+.24*Math.cos(i),1+i%5,0,.79).renderOrder=-478+i
 }
 for(let i=0;i<34;i++){
  let x=-2.6+i*.43
  near.tuft(x,1.28+.58*Math.sin(i),1.1+.63*Math.cos(i),.48,-.093)
  far.tuft(x,6.85+.22*Math.sin(i),2.18,.54,-.076)
 }
 bank(ctx,-10.65,3.65,-22,9.34,6.64,4,.09,.92)
 bank(ctx,1.54,2.24,-22,8.35,5.6,3,.14,.95)
 
 orchard(ctx,sleepTrees)
 for(let i=0;i<4;i++){
   const crown=bank(ctx,-4.03+i*.38,5.22-.14*i,-.37,2.4,1.71,2+i,.05,.79)
   crown.material.fragmentShader=crown.material.fragmentShader.replace('col=mix(col,tint,air);','col=col*vec3(1.11,.45,.51)+vec3(.11,.006,.02);')
   crown.renderOrder=-722+i
 }
 for(let i=0;i<9;i++){
  const a=i*2.4
  near.tuft(.34*Math.cos(a)+.99,-.62+.28*Math.sin(a),.43+.139*Math.cos(3*a),.59,.05)
 }
 
 bank(ctx,-4,1.56,-20,22,6.32,4,.09,.91)
 bank(ctx,3,.41,-18,11,4.21,6,.22,.91)
 shafts(ctx,5,7,-9,.46,.24)
 }}
const trees=[item('bough',10.9,.26,-6.5,1.36)]
import {charge} from './play.js'
const play={still:2.86,camera:{pos:[0,3.54,17.4],look:[0,2.32,0],fov:36.4},shadow:25,look:{exposure:.926,fill:{power:1.55},aaa:{curve:{saturation:.89}}},
 people:[{name:'sella',at:[-3.215,-.1,.38],do:{wind:1.2}},
 {name:'archer-noor',at:[-7.11,3.14,-.12],do:{aim:[1,-.14],drawn:.87}}],
 items:[item('wall',-8.18,-.086,-.32),...trees,item('house',-13.35,.16,-7.77,1.52),item('house',10.2,.22,-13,1.02),
 {m:'own/dawn-ram',at:[1.34,3.64,-.03],rz:-.63,ry:.27,s:1.15},
 {m:'own/dawn-ram',at:[6.12,-.11,.16],ry:.32,s:.96}],
 canals:[dew],lamps:[lamp(-6.14,1.19,1.48,6),lamp(-.12,2.44,1.65,7,'#ffc079'),lamp(1.5,4.2,1.39,3),lamp(-4.3,4,1.39,2.41)],
 arrows:[{at:[0,0,0],dir:[1,0,0],trail:0,color:'#fc4119'}],
 extra(ctx){
 dawn(ctx,.24,.123,-.094,.168)
 const back=bank(ctx,-9,2.4,-22,26,17,4,.02,.28)
 back.material.fragmentShader=back.material.fragmentShader.replace('col=mix(col,tint,air);','col=col*.56+vec3(.012,.017,.041);')
 bank(ctx,5,-1,-31,39,11,3,.37,.79)
 bank(ctx,18,-1,-20,32,12,4,.09,1)
 orchard(ctx,trees)
 bank(ctx,-8,-.4,-12,16,5.5,4,.07,.5)
 const wheel=ctx.scene.getObjectByName('wheel')
 wheel.position.x+=1.02
 wheel.scale.setScalar(.81)
 shafts(ctx,5.17,8,-4,-.54,.088)
 charge(ctx,wheel)
 }}
import {wake,mane} from './zeus.js'
const boss={camera:{pos:[-.25,3.54,21],look:[0,3.36,0],fov:38.2},shadow:30,shadowAt:[0,3,-4],
 look:{exposure:.829,sun:{dir:[-.81,.46,.39],power:3.26},fill:{power:.87}},
 people:[{name:'sella',at:[-8.47,.87,.34],do:{aim:[1,-.18],drawn:.93,wind:1.35}}],
 arrows:[{at:[-7.25,1.63,.65],dir:[-.55,-1,0],s:1.04,color:'#ff5d21',trail:0}],
 items:[item('zeus',0,0,0)],canals:[dew],
 lamps:[lamp(-7.9,1.45,1.19,1.74),lamp(-7.8,1.1,.76,1.12),lamp(-4.89,1.01,.26,11.8,"#81deff"),lamp(-1.5,6.42,1.62,25,'#ffe5c9',13)],
 extra(ctx){
 dawn(ctx,-.336,.131,-.526,.245)
 const back=bank(ctx,-13,1.8,-18,27,12,4,.02,.39)
 back.material.fragmentShader=back.material.fragmentShader.replace('col=mix(col,tint,air);','col=col*.59+vec3(.009,.011,.041);')
 bank(ctx,18,3,-27,34,17,5,.06,.87)
 const rig=wake(ctx)
 mane(ctx,rig.neck)
 bank(ctx,11.92,.17,-6.7,7.41,3.7,6,.01,.77)
 bank(ctx,10.06,.87,-1.85,3.04,1.59,3,.04,.91)
 bank(ctx,4.4,.96,-3.14,8.9,4.1,2,.03,.82)
 bank(ctx,-3.87,.36,-5.77,5.48,3.15,4,.04,.68)
 shafts(ctx,-8,10,-6,.58,.21)
 const pad=rig.node('fingersL').localToWorld(new ctx.T.Vector3(.43,-1.69,1.97))
 bolt(ctx,pad.toArray(),[-5.22,.13,.21],.038,43,3)
 impact(ctx,[-5.22,.13,.21],.57)
 const lane=field(ctx,{left:-7,swell:[-8.47,1.75,1.06],marks:[[-8.47,.34,.47,1,.41],[-9.17,.33,.31,.52,.73]]})
 lane.glow.set(.27,1.09,2.25)
 lane.pulse.set(-5.22,.06,.22,1.43)
 const spark=strikeLight(ctx,-4.97,1.34,.32)
 spark.target.position.set(-7.61,1.17,.23)
 spark.intensity=5.81
 verge(ctx,lane,3)
 seeds(ctx,lane)
 const f=flowers(ctx,171)
 for(let i=0;i<19;i++){
  let x=3.52+i*.151
  f.bunch([x,1.59+.109*Math.cos(x*3),-2.37],.65,2)
 }
 f.flush()
 }}
import {tempest} from "./wrath.js"
export const shots={arrive,play,boss,wrath:tempest(dew)}
