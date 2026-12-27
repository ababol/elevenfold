import {bridge,falls,lenses,sparkle,thread} from "./light.js"; import {blue,valley} from "./cloud.js"
import {shore,bank,shafts} from './cloud.js'
import {playMotion} from './motion.js'
import {bolt} from './bolt.js'
window.KEEP=true
export const look={shade:'real',tone:'neutral',exposure:.92,sky:['#649dc7','#76c5dc','#ffdfb4'],clouds:.32,cloudColor:'#ffefd2',
 sun:{dir:[-.56,.78,.36],color:'#ffe1ad',power:3.64},fill:{sky:'#d9deff',ground:'#e2b9f1',power:1.04},envPower:.5,
 fog:{color:'#95c6d9',near:28,far:113},bloom:{threshold:.9,strength:.26,radius:.4},
 aaa:{figures:1.0,contact:.72,curve:{vignette:.64,saturation:.975},air:{strength:.28},water:{brightness:.96,ripple:.78}}}
const water={kind:'still',y:-.5,area:[-20,1.3,55,17],deep:'#61879e',tint:'#eff6ff',rough:.093,film:.162,mirror:.41}
const model=(m,x,y,z,s=1,ry=0)=>({m:'own/'+m,at:[x,y,z],s,ry})
const iris=(m,...p)=>model('iris-'+m,...p)
// Desaturate only broad surfaces. The active arrow and the flowers keep their colour.
function morning(ctx){
 blue(ctx)
 ctx.scene.traverse(o=>{
  // Keep the subpixel quills warm even where the tapered thread self-shadows.
  if(o.parent?.name.startsWith('cloak')&&/^silk thread/.test(o.material?.name)){
   o.material=new ctx.T.MeshStandardMaterial({name:'gilt quill',color:0xf2bc68,emissive:0x9c6e37,metalness:.15,roughness:.72})
   o.castShadow=false;o.receiveShadow=false
  }
  const m=o.material
  if(!o.isMesh||!m?.color||m.userData.morning)return
  if(/^linen pearl/.test(m.name))m.name="ivory pearl"
  if(/^fern/i.test(m.name))m.color.lerp(new ctx.T.Color('#94afa8'),.18)
  if(/^(cherry wood|oak grain)/i.test(m.name))m.color.lerp(new ctx.T.Color('#bc9689'),.24)
  m.userData.morning=true
 })
}
const arrive={camera:{pos:[-8,2.14,1.26],look:[7,1.49,2.61],fov:36},shadow:19,
 people:[{name:'sella',at:[0,-.055,0],do:{yaw:1.46,wind:.95,mode:"run",run:.57}}],
 items:[
  iris('bell',1.31,-.07,-4.08,1.22,-1.47),
  iris('orchids',-1.6,.093,-1.61,.78,-1.62),iris('orchids',-.61,.024,-1.54,.8,-1.2),
  iris('orchids',3.32,.05,-2.16,.47,-1.57),iris('orchids',-1.44,.42,2.01,.57,-1.51),
  iris('house',24,4.42,-3.08,.76,-1.2),iris('bell',24,4.52,-4.47,.78,-1.46),
  iris('bell',16,2.27,15.46,1.13,-1.4),iris('belfry',17,2.06,13.74,.62,-1.65),
  iris('house',11,-.18,11.67,.99,-1.27),iris('bell',8,-.25,12.41,1.09,-1.58),
  iris('orchids',7,.38,8.35,1.03,-1.37),iris('orchids',5,.41,8.63,.88,-1.82),
  {...iris('eagle',24,7.77,3.82,.356,-2.14),rz:.13},
 ],
 canals:[water],
 extra(ctx){morning(ctx)
  shore(ctx,-9,24,-.63,6.6,[[0,0,.49,.136,.33],[-.72,.05,.29,.15,1.81],[-1.39,-.17,.296,.14,1.37],[-2.01,.04,.274,.132,1.04]])
  shore(ctx,-9,28,10,5,[],32)
  const sentinel=ctx.scene.children.find(g=>g.getObjectByName('raptor'))
  sentinel.getObjectByName("raptor").rotation.y=-.64
  sentinel.traverse(o=>{
    if(o.isMesh&&/feather|plume|nape|amber bronze/.test(o.material.name)){
      o.material=o.material.clone();o.material.emissive.set('#ffdab0');o.material.emissiveIntensity=.6;o.receiveShadow=false
    }
  })
  valley(ctx,true);vista(ctx);bank(ctx,2.77,.93,-.7,5.64,4.11,5,.06,.12).rotation.y=-1.52
  const shade=bank(ctx,3.8,1.56,-.88,5.74,2.94,4,.09,.13)
  shade.rotation.y=-1.54;shade.renderOrder=1037
  for(const [x,y,z,w,h] of [[37,2,-16,28,21],[58,7,37,23,10],[45,-4.41,4.87,72,13],[27,-.82,7.63,9.78,2.4],[32,.19,4.31,7.6,2.64],[12,0,-6,10,7],[17,0,-10,12,8],[24,-3,19,17,9],[9,-1,-5,9,5]]){
    bank(ctx,x,y,z,w,h,4,.2).rotation.y=-Math.PI/2
  }
  for(const [x,y,z,w] of [[22.84,4.5,-3.87,6.32],[16.18,2.67,14.9,8],[7.38,.22,10,5],[4.1,.54,-.84,4.81]]){
    bank(ctx,x,y,z,w,w*.32,3,.06,x<5?.17:.84).rotation.y=-1.52
  }
  bank(ctx,21.5,4.32,-3.57,5.34,1.37,2,.19,.85).rotation.y=-1.52
  bank(ctx,46,3.8,15.52,8.65,2.7,3,.46,.91).rotation.y=-1.52
  falls(ctx,45.68,3.29,15.87,1.05,9,-1.52)
  for(const [x,z,r] of [[22,6.83,6.12],[19,8.51,4.97],[21,3.8,3.7]]){
   const c=bank(ctx,x,.084,z,r,1.49,Math.floor(r),.22,.64)
   c.rotation.y=-1.57;c.renderOrder=1011
  }
  const bend=bank(ctx,28,.013,6.46,15,2.38,4,.26,.81)
  bend.rotation.y=-1.24;bend.renderOrder=998
  const beam=shafts(ctx,0,9,0,.49,.112)
  beam.rotation.order='YXZ';beam.rotation.y=-1.57;beam.position.set(13,1.29,.34)
  const drop=lenses(ctx)
  drop([3.2,2.21,2.51],.43)
  drop([3.23,1.75,2.86],.11)
  drop([12,2.24,7.99],.23)
  sparkle(ctx,[3.,2.46,2.36],.54)
  sparkle(ctx,[-.76,.11,.08],.39,'#ffc45c',.84)
  sparkle(ctx,[23.5,7.53,3.71],1.5,'#ffb239',1.45)
 }}
function vista(ctx){
 const r=ctx.rnd(20),yaw=-Math.PI*.5
 for(let i=0;i<20;i++){
  const z=r()*94-41,x=r()*42+46,w=12+r()*33
  bank(ctx,x,-5-r()*7,z,w,6+r()*14,i%7,.32+r()*.33,.79).rotation.y=yaw
 }
 for(const [x,y,z,w,h] of [[17,2,16,12,6],[24,4.1,-5,9,3.8],[50,4,43,12,4],[8,1.2,-6.5,8,6],[12,7.44,15,4,2],[67,13,-17,13,5]]){
   bank(ctx,x,y,z,w,h,Math.floor(w)%7,.16,.89).rotation.y=yaw
   falls(ctx,x-.7,y-.18,z-w*.17,w*.19,12,yaw)
   falls(ctx,x-.76,y-.38,z-w*.24,w*.054,9,yaw)
 }
 bridge(ctx,[.06,.02,.06],[17,2.85,13.4],3.26,.94,1,.91)
 

}


const hill=(x,y,z,s,tree=true)=>({x,y,z,s,tree})
const group=[hill(-17,5,-18,1.1),hill(-13,10,-29,.63,false),hill(17.64,6.6,-18,1),hill(32,9,-38,1.28),hill(-.56,13.3,-42,.69,true)]
function orchards(hills){
 return hills.flatMap(({x,y,z,s,tree},j)=>tree?[iris('house',x+.6*s,y+.26*s,z-.3,s*.81),iris('bell',x-1.42*s,y,z-.9,s*.92,j*3),iris('bell',x+2.09*s,y,z-1,s*.63,j*.56)]:[])
}
function sky(ctx,hills){
 morning(ctx)
 const r=ctx.rnd(78)
 for(let i=0;i<14;i++){
   const x=r()*88-44
   bank(ctx,x,-9-r()*9,-41-i*1.6,22+r()*26,9+r()*12,i%6,.38+r()*.24,.94)
 }
 for(const [x,y,z,w,h] of [[-38,4,-40,32,28],[33,7,-46,35,28],[-8,-5.7,-24,24,9],[13,-4.85,-11,12,8],[-11,-.32,-12,16,11]]){
   bank(ctx,x,y,z,w,h,4,z===-12?.04:.28,z===-12?.2:.7)
 }
 for(const {x,y,z,s,tree} of hills){
   bank(ctx,x,y-.9*s,z+.22,10*s,4*s,Math.round(s*10)%7,.16,.9)
   if(tree)bank(ctx,x+.44*s,y+.01*s,z+1.23*s,5.1*s,1.31*s,1,.15,.78)
   falls(ctx,x-.23*s,y-.91*s,z+.25,s*2.35,12*s)
   falls(ctx,x+.74*s,y-.91*s,z+.25,s*.51,10*s)
 }
}
function lane(ctx,press){
 ctx.groundCloud=shore(ctx,-20,20,-.93,5.25,press)
}
const side={camera:{pos:[0,3.8,18.3],look:[0,2.77,0],fov:34},shadow:18,canals:[{...water,area:[-30,.75,30,11],y:-.41}]}
const hit=[3.78,4.26,.36],start=[-3.63,3.1,.12]
const play={...side,still:2.56,items:[
 iris('belfry',-9.71,-.38,-.97,1.055,.24),
 iris('house',-12.47,-.12,-5.11,1.01),
 iris('orchids',-8.1,-.01,1.13,.91),
 iris('orchids',-7.45,0,.81,.56),iris('orchids',9.93,0,-1.7,1.35),
 ...orchards(group),
 iris('ram',.79,-.08,.44,1.14,-.25),
 iris('moth',4.91,4.36,-.19,1.06,-.35),
 iris('moth',7.24,2.05,-.13,.71,-.36)],
 people:[{name:'sella',at:[-5.78,-.052,.09],do:{aim:[1,-.94],drawn:.18,wind:1}},{name:'archer-mei',at:[-6.99,3.39,-.06],do:{aim:[1,.38],drawn:.19}}],
 arrows:[{at:[2.21,4.79,.84],s:1.55,dir:[1,-.34,0],trail:0}],
 lamps:[{at:[-8.19,1.51,1.4],color:'#ffaf61',power:4.7,reach:5}],
 extra(ctx){
  sky(ctx,group);shafts(ctx,-8,12,-9,.42,.118);shafts(ctx,-9,12,-9,.45,.05)
  bank(ctx,-7.8,10.18,-8,10.7,3.45,5,.18,.83)
  lane(ctx,[[-5.78,.09,.43,.14,1.14],[-6.45,.05,.29,.11,1.11],[.79,.44,1.15,.16,.23],[-9.8,-.9,2.26,.4,.74]])
  playMotion(ctx)
 }}
const high=[hill(-24,4.34,-25,1.27),hill(31,11,-30,.94,false)]
const lens=[-4.28,2.55,.1]
const boss={...side,camera:{pos:[0,3.39,20.72],look:[0,3.31,0],fov:35.4},
 items:[iris('zeus',3.45,8.03,-1.03,.362,-.32),...orchards(high),iris('orchids',-10.59,0,-1.18,1.34),iris('orchids',-9.93,0,-1.7,.79),iris('orchids',10.61,0,-1.78,1.14)],
 people:[{name:'sella',at:[-7.55,-.076,.22],do:{aim:[1,-.44],drawn:.18,wind:1}}],
 arrows:[{at:[-1.19,3.95,.5],dir:[1,.45,.03],s:1.55,trail:0}],
 lamps:[{at:[-.57,6.67,1.34],color:"#8deaff",power:19,reach:7},{at:[3.12,5.89,1.31],color:'#ff9d33',power:6,reach:3}],
 extra(ctx){
  sky(ctx,high);valley(ctx,false)
  lane(ctx,[[-7.55,.22,.47,.14,.6],[-8.23,.17,.26,.1,1.4],[4.44,-.68,1.52,.23,.22]])
  shafts(ctx,-6,14,-10,.43,.144)
  for(const [x,y,z,w] of [[1.45,1.14,.11,3.87],[.43,1.22,.21,1.53],[1.31,1.36,.74,1.34],[4.12,.33,-.27,2.02]])bank(ctx,x,y,z,w,w*.36,4,.09,1)
  sparkle(ctx,[1.43,1.29,.86],1.22,"#ffaf48",.73)
  const cloud=bank(ctx,-8.4,8.9,-4.41,9.9,5.67,3,.01,.57)
  cloud.hot.set(.71,.34,2.55)
  bolt(ctx,[[-.48,6.39,.14],[-1.81,7.1,.31],[-3.63,6.56,.32],[-3.32,7.2,.32],[-5.3,7.25,.19],[-6.58,7.84,.19]],19)
  thread(ctx,[-7.03,1.14,.32],lens,'#ff9944',.024)
  bridge(ctx,lens,[-.06,4.46,.55],.085,.56,.81)
  const drop=lenses(ctx);drop(lens,.651)
  sparkle(ctx,[-3.83,2.56,.69],1.28,'#ffda89',1.21)
  sparkle(ctx,[-.48,6.39,.49],1.31,'#8edbff',1.92)
 }}
import {duel} from './sunrain.js'
const wrath={...boss,still:6.96,
 camera:{pos:[0,3.54,21.5],look:[0,3.44,0],fov:36.8},
 items:[...boss.items.filter(o=>o.at[0]<-11||o.at[0]>-9),iris('eagle',2,5,-2,.82),iris('zeus',5.52,8.02,-3.07,.72,-.2)],
 lamps:[],people:[{name:'sella',at:[-9.46,.01,.4],do:{aim:[1,-.027],wind:1,drawn:.49}}],
 extra(ctx){
  sky(ctx,high)
  lane(ctx,[[-9.46,.4,.42,.13,.61],[-10.15,.21,.23,.09,1.4],[2.25,0,1.15,.23,.09],[4,-1,1.3,.2,.11]])

  duel(ctx)
 }}
const eagle={...wrath,still:2.55,people:[{name:'sella',at:[-9.46,0,.4],do:{wind:1}}]}
export const shots={arrive,play,boss,eagle,wrath}
