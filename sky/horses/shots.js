import {reeds,seeds,line,glow} from './garden.js'
import {field} from "./field.js"
import {tide,prints,bank,shafts} from './cloud.js'
window.KEEP=true
export const look={shade:'real',tone:'neutral',sky:['#879ee0','#ebb3b0','#ffda99'],clouds:0,
 sun:{dir:[-.78,.84,.42],color:'#ffe2be',power:3.37},fill:{sky:'#d5deff',ground:'#ffc6c6',power:1.04},
 fog:{color:'#e4a6ad',near:28,far:101},bloom:{threshold:1,strength:.26,radius:.4},
 aaa:{image:'sky',environment:.43,air:{strength:.33,colour:'#efa4af'},curve:{vignette:.59,saturation:.92},contact:.64}}
const water={kind:'honey',deep:'#ffd682',tint:'#ffe9ca',rough:.18,wave:1.03,y:-.74,mirror:.52,area:[-28,-5,96,25]}
const bend=x=>3.47+1.18*Math.sin(.28*x)+x*.078
const steps=(x,z)=>Array.from({length:6},(_,i)=>[x-i*.68,z+(i%2?.13:-.13),i?.257:.47,i?1.26-i*.193:1.07])
const arrive={
 camera:{pos:[-12.4,2.48,.44],look:[4,1.47,3.91],fov:39},shadow:19,shadowAt:[3,0,0],
 people:[{name:'sella',at:[-3,-.147,0],do:{yaw:1.46,wind:1.1}}],canals:[{...water,tint:"#ffd2aa",deep:"#ffd989",mirror:.31}],
 extra(ctx){
   tide(ctx,true);harbour(ctx)
   let path=steps(-3,0)
   let floor=field(ctx,{entry:true,start:-10,end:39,right:2.86,left:-8,bend:x=>bend(x)-2.86,marks:[[-3,0,.64,.78,.29],[4.2,-3.79,1.94,.76,.19]],prints:path})
   path.forEach((p,i)=>floor.stamp(i,1-i*.135))
   prints(ctx,true,path)
   floor.pulse.set(3.57,.14,-2.36,.53)
   field(ctx,{entry:true,start:-12,end:44,left:0,right:10,bend:x=>bend(x)+5+.64*Math.cos(x*.46),far:true,seed:42})
 }}
export const shots={arrive}
import {chain} from './run.js'
import {king,team} from './king.js'
import {courser,breaker} from './surf.js'
const item=(id,x,y,z,s=1,ry=0,rz=0)=>({m:'own/horses-'+id,at:[x,y,z],s,ry,rz})
function lane(ctx,marks,x,trail=steps(x,0),movie=false){
 tide(ctx,false,x<-9)
 let f=field(ctx,{marks:marks.map(([u,z,r])=>[u,z,r,r<.4?.12:.62,0]),right:1.55,prints:trail})
 if(!movie)steps(x,0).forEach((_,i)=>f.stamp(i,1-i*.155))
 let light=f.pulse
 if(!movie)prints(ctx,false,steps(x,0))
 shafts(ctx,x< -9?-11.6:-8,10,-10,.54,x< -9?.42:.245)
 return movie?f:light
}
const play={still:3.39,
 camera:{pos:[0,3.81,18.44],look:[0,2.51,0],fov:36},shadow:16,
 canals:[{...water,area:[-28,.65,28,12]}],
 items:[item('skiff',-10.61,-.076,-.26,1.08,-.148),item('ram',1.72,-.16,.12,1.08,-.22,-.13),
 item('kite',4.62,3.92,-.33,1.12,-.894,.146),item('ram',7.05,.22,-.05,1.13,-.26,-.32)],
 people:[{name:'sella',at:[-4.1,-.112,0],do:{mode:'runaim',run:94,aim:[1,0],wind:3}},
 {name:'archer-mei',at:[-8.174,2.54,.78],do:{aim:[1,.05],drawn:.91}}],
 arrows:[{at:[-1,1,0],dir:[1,0,0],trail:0}],
 lamps:[{at:[-8.76,1.17,.92],power:6,color:'#ff9944'}],
 extra(ctx){
 let trail=steps(-4.1,0),l=lane(ctx,[[-10.6,0,2.45,0],[1.77,0,1.26,0],[7,0,1.22,0]],-4.1,trail,true)
 for(let [x,z,r] of [[-7.27,-1.21,.71],[9.77,-.93,1.09],[9.08,-.28,.6],[-9.17,1.52,.62]])reeds(ctx,x,-.08,z,r,31+Math.floor(x))
 seeds(ctx,-4.2,1.71,-2.61,1.74,13,72)
 for(let [x,y,z] of [[1,-.12,.52],[2.5,-.206,.33],[7.81,-.12,.66]]){let o=bank(ctx,x,y,z,1.91,.891,3,0,.62);o.hot.set(.51,.42,.55);o.renderOrder=1261}
 let halo=bank(ctx,4.35,.61,-3.3,9.95,6.51,2,0,.19);halo.hot.set(.47,.67,.49)

 let shade=bank(ctx,-5.24,.53,-1.35,9.64,4.62,3,.078,.26,'#c7add9')
 shade.renderOrder=1141; shade.fade.value=.92
 chain(ctx,l,trail,halo)
 }}
shots.play=play
function race(wrath){
 const trail=Array.from({length:8},(_,i)=>[-5.46-.744*i,i%2?.115:-.115,.19,1])
 return {
  still:wrath?5.11:0,
  camera:{pos:[0,3.54,wrath?24.46:22.61],look:[0,wrath?4.18:3.53,0],fov:36.4},shadow:18,shadowAt:[0,3,0],
  canals:[{...water,area:[-28,.65,28,12]}],
  items:[item('driver',5.38,.05,-1.52),...team.map(a=>item('crest',...a))],
  people:[{name:'sella',at:[-9.83,-.124,0],do:{aim:wrath?null:[1,-.38],drawn:wrath?0:.76,wind:2}}],
  arrows:wrath?[{at:[0,1,0],dir:[1,1,0],trail:0}]:[],
  extra(ctx){
    const floor=lane(ctx,[[4.67,.4,1.55,0],[-4.32,.19,1.24,0]],-9.83,wrath?trail:steps(-9.83,0),true)
    if(!wrath){
      steps(-9.83,0).forEach((_,i)=>floor.stamp(i,1-i*.146))
      prints(ctx,false,steps(-9.83,0))
    }
    king(ctx,floor,trail,wrath)
  }}
}
shots.boss=race(false)
shots.wrath=race(true)
arrive.items=[
 item('skiff',5.41,-.016,-3.9,.997,-1.43),
 item('skiff',14.97,-.12,19.98,.952,-1.35),
 item('palace',47,3.24,14.61,.62,-1.596),
 ...team.map(([x,y,z,s,a,b],i)=>({...item('crest',28-z*.34,6.91+.194*y-.127*i,23.97+1.369*x,.396*s,a-1.57,b),shadow:false}))
]
arrive.lamps=[{at:[3.6,1.18,-1.21],power:10,color:'#ffc77f'},{at:[14.38,1.25,11.21],power:8,color:'#ffb466'}]
function harbour(ctx){
 let {T}=ctx
 for(let [x,z,r] of [[-5,-1.42,1.06],[-2.31,-1.41,.84],[1.3,-1.43,.97],[-4.12,1.173,.57],[-2,1.97,.41],[2.65,4.21,.56],[1.04,9.73,1.12],[3.62,10.06,1.21],[11.62,3.86,.94],[11.22,11.18,.54]])reeds(ctx,x,.17,z,r,Math.floor(37+x*4))
 seeds(ctx,-2.61,.12,.19,.68,26,54);seeds(ctx,-.61,.44,-.92,1.26,16,19)
 seeds(ctx,3,.44,3.41,1.17,25,43)
 function bankEnd(x,y,z,w,h,i,air=.142,sun=.83){
   let o=bank(ctx,x,y,z,w,h,i,air,sun)
   o.rotation.y=-1.52;o.renderOrder=795-Math.round(x*5);return o
 }
 bankEnd(44,2.4,15.4,19,6.03,4)
 bankEnd(41,1.33,12.6,11,4,6)
 bankEnd(37,.86,18.05,9,5,3)
 bankEnd(15,.36,16.04,8,2.6,5)
 bankEnd(17,.09,21.39,12,4.12,2)
 bankEnd(31,1.12,-4.05,16,5.19,3)
 bankEnd(3,-.21,10.54,3.66,1.87,3)
 bankEnd(-4.39,-.21,-1.51,2.34,1.02,6,.02)
 bankEnd(-1.28,-.35,-1,2.46,1.15,1,.02)
 bankEnd(10,.18,4,4.32,1.69,5)
 bankEnd(6,.03,3.08,3.04,1.24,6)
 bankEnd(1,.018,2.13,3.92,1.58,4)
 // Short scallops following the bend at the two nearest water edges.
 const lastCurl=bankEnd(-5.71,-.54,6.11,1.52,1.06,5,.06,.65)
 lastCurl.renderOrder=1262
 lastCurl.material.fragmentShader=lastCurl.material.fragmentShader.replace('texture2D(tex,uv)','texture2D(tex,uv,2.1)')
 for(let [x,y,z,w,h,i] of [[-6.57,-.32,1.86,1.69,1.26,4],[-5.66,-.274,2.139,1.79,1.15,3],[-4.67,-.287,2.316,1.75,1.21,6],[-3.72,-.34,2.56,1.27,1.33,1],[-3.26,-.46,2.22,1.47,.76,4],[-5.46,-.08,6.51,1.54,1.27,1],[-4.51,-.115,6.63,2.23,1.54,3],[-3.65,-.04,6.989,1.93,1.63,5],[-2.65,-.21,7.352,2.44,1.51,2]]){
    const puff=bankEnd(x,y,z,w,h,i,.04,.79)
    puff.material.fragmentShader=puff.material.fragmentShader.replace('texture2D(tex,uv)','texture2D(tex,uv,1.62)')
    puff.fade.value=.84;puff.renderOrder=1190-Math.round(10*x)
 }
 bankEnd(-3.74,-.114,1.87,1.64,.77,2)
 bankEnd(-2.51,.018,2.14,2.43,.973,4)
 bankEnd(-2.18,-.087,7.37,3.57,1.471,1)
 bankEnd(-1.6,.089,8.45,3.37,1.26,3)
 bankEnd(1.34,.04,9.12,3.08,1.38,1)
 bankEnd(4.01,.22,10.48,4.38,1.53,6)
 bankEnd(24.61,1.8,24.5,6.63,3.7,2)
 
 bankEnd(19,.12,0,9.9,3.06,5)
 bankEnd(27,.12,12,10,3.75,4)
 bankEnd(39,1.5,24,17,5.92,4)
 bankEnd(25,.09,1.1,8.4,2.41,1,.28)
 
 bankEnd(11,-.26,12.02,6.4,2.3,1)
 bankEnd(1.13,.19,-2.87,5.6,2.5,6,.04)
 bankEnd(3.21,.278,-.08,6.2,2.91,3,.016,.32)
 bankEnd(-.1,-.13,1.56,2,1.08,6,.07,.61)
 breaker(ctx,30,3.32,22.52,28.5,9.97,true)(2)
 bankEnd(26.56,6.81,19.01,10.78,2.12,5,.11)
 ctx.scene.children.filter(g=>g.getObjectByName('barrel')).forEach((g,i)=>courser(ctx,g,i,true)(.32))
 for(let i=0;i<11;i++)bankEnd(29+i*.91,1.67+i*.284,1.91+i*.682,1.595,.515,2+i%4,.11,1.14)
 let o=shafts(ctx,0,0,0,.37,.21)
 o.rotation.order='YXZ';o.rotation.y=-1.571;o.position.set(17,4,5.84);o.scale.set(.74,.67,1)
}
