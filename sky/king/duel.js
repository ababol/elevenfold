import {clouds} from './cloud.js'
import {V,ease,bolt,burst,flash} from './bolt.js'
import {at,path,sella,rain,lamp,contact} from './lane.js'
// Restore the arm hierarchy at the exported pivots. Handles are in grip space.
function pose({scene}){
 const get=name=>scene.getObjectByName(name)
 const body=get('torso'),root=body.parent
 root.updateMatrixWorld(true)
 for(const n of ['neck','cape0','cape1','cape2','clasp','shoulder1','shoulder-1'])body.attach(get(n))
 get('neck').attach(get('jaw'))
 for(let i of [1,-1]){
   get('shoulder'+i).attach(get('elbow'+i));get('elbow'+i).attach(get('wrist'+i))
 }
 return {get,root,body,point:(n,p=[0,0,0])=>get(n).localToWorld(V(p)).toArray(),grip:i=>get('wrist'+i).localToWorld(V([0,.034,.18])).toArray()}
}
export const boss={
 camera:{pos:[-.25,3.06,18.3],look:[-.25,2.44,0],fov:31.7},shadow:14,
 look:{sun:{dir:[-.65,.51,.51],power:3.74}},
 items:[...path(),at('zeus',2.08,.32,-.1,1.211,-.516),at('mast',-8.67,0,-1.66,1.23),
 at('garden',-7.82,0,-1.68),at('garden',7.77,0,-1.67)],
 people:[sella(-5.65,0,.24,[1,-.38])],canals:rain,
 lamps:[lamp(-5.28,1.65,1.18,2.62),lamp(1.49,4.14,1.84,8.69),lamp(-1.1,4.71,1.65,13,'#50ceff')],
 extra:async c=>{
   await clouds(c,'boss')
   const {get,body,grip,root}=pose(c);aureate(c,root)
   body.rotation.z=.09
   get('neck').rotation.set(.23,-.27,.022)
   get('jaw').rotation.x=-.19
   get('shoulder1').rotation.set(.05,.56,-.56)
   get('elbow1').rotation.set(.52,-.35,-.32)
   get('shoulder-1').rotation.z=.22
   get('cape0').rotation.z=.135;get('cape1').rotation.z=.09
   get('stride1').rotation.x=.38
   get('stride-1').rotation.x=-.16
   let a=grip(-1),hi=V(a).add(V([1.17,2.38,-.27])).toArray(),lo=V(a).add(V([-1.81,-4.09,.34])).toArray()
   lo[1]=.055
   bolt(c,84,.086,0)(lo,a,1);bolt(c,36,.084,0)(a,hi,1)
   bolt(c,89,.03,3)(a,lo,.92)
   for(let s of [-1,1])bolt(c,36+s,.041,0)(lo,V(lo).add(V([.4+s*.24,.81-s*.12,0])).toArray(),1)
   burst(c,lo,36)(.782,.97);const tip=flash(c,[lo[0],1.22,lo[2]+.32]);tip.intensity=13
   contact(c,-5.65,.24,.71);contact(c,.37,.31,1.92)
 }
}
import {flight} from './flight.js'
import {aureate,greatBow} from './rain.js'
const hero=[-9.61,.91,.46],high=[-5.73,4.76,.12]
export const wrath={
 camera:{pos:[-.25,4.12,21],look:[0,4.22,0],fov:42.6},shadow:18,shadowAt:[0,4,0],still:8.19,
 look:{sun:{dir:[-.42,.81,.21],power:2.91},bloom:{strength:.245,threshold:.99}},
 items:[...path(),at('eagle',0),at('zeus',4.15,-1.23,-.76,2.38,-.536),at('pin',-5.63,0,-.17,1.0,3.14159),
 at('garden',-13.07,0,-1.49,1.2),at('garden',-4.1,0,-1.87),at('garden',11.24,0,-1.87)],
 people:[sella(hero[0],0,hero[2],[1,-.437])],canals:rain,
 arrows:[{at:high,dir:[1,1,0],s:2.22,trail:0,color:'#ff4914'},{at:hero,dir:[1,.42,0],s:2.01,trail:0}],
 lamps:[lamp(-9,1.31,1.18,3),lamp(3,6.6,2.4,16),lamp(4,1.54,.12,48,'#ffe781',10)],
 async extra(c){
  const sky=await clouds(c,'wrath'),{stage,add,T}=c
  const king=pose(c),{get,root,body,point,grip}=king
  const leap=flight(c,king)
  for(let i=0;i<3;i++)get("cape"+i).scale.x=.922
  const melt=aureate(c,root),bow=greatBow(c)
  const string=bolt(c,36,.091,0),strike=bolt(c,176,.117,4),leg=bolt(c,74,.101,1),back=bolt(c,124,.101,2)
  const impact=burst(c,high,18),answer=burst(c,[0,0,0],44)
  const light=flash(c,[-5,5,2.51]),blue=add(new T.PointLight(0x64ceff,0,12)),heart=add(new T.PointLight(0xffbf22,0,6))
  const pool=stage.scene.children.find(o=>o.isPointLight&&o.intensity===48)
  const [arrow,returning]=stage.shafts,actor=stage.actors[0]
  arrow.position.copy(V(high)).addScaledVector(V([1,1,0]).normalize(),-2.14)
  contact(c,hero[0],hero[2],.76);contact(c,-5.63,0,1.34)
  stage.tick=seconds=>{
    const t=seconds-4+.59*ease(seconds,8.46,8.98)+1.27*ease(seconds,9.41,10)
    const form=ease(seconds,4.87,6.31)
    if(pool)pool.intensity=34*form
    melt.z=form
    if(seconds<4.03){
      actor.st.drawn=.16;leap(seconds)
      bow(null)
      string(hero,high,0);strike(hero,high,0);leg(hero,high,0);back(hero,high,0)
      answer(0,0);impact(.32,.44);returning.visible=false
      sky.set(3-4*ease(seconds,2,3.8),6.4,4,.13)
      heart.intensity=light.intensity=blue.intensity=0
      return
    }
    root.visible=form>0
    root.rotation.y=-.536;root.scale.setScalar(2.38);root.position.set(4.15,-1.23,-.76)
    body.scale.setScalar(1);get('neck').scale.setScalar(1)
    for(const i of [1,-1]){get('stride'+i).scale.setScalar(1);get('shoulder'+i).scale.setScalar(1)}
    for(let i=0;i<3;i++){get('cape'+i).scale.set(.922,1,1);get('cape'+i).rotation.y=0}
    const f=(a,b)=>ease(t,a,b),rise=f(.13,2.71)-f(6.08,7.98),draw=f(1.75,3.54)-f(4.01,4.3)
    const wind=f(2.35,3.92)-f(4.13,4.77),snap=f(4,4.13)-f(4.14,4.48)
    const fly=f(5.47,5.98),injury=f(5.96,6.21)-f(6.38,7.96)
    const burn=f(4.11,4.2)-f(4.27,4.83),wake=f(4.17,4.45)-f(5.9,6.57)
    melt.set(5.22-2.53*rise,wind*.5+injury*.26,form)
    root.position.y=-1.85+rise*.62+.07*Math.sin(t*1.6)
    body.rotation.z=.123-.14*draw+.132*snap-.126*injury
    body.rotation.y=.23*draw-.074*snap
    get('neck').rotation.set(.21+.181*injury,-.19-.187*draw,-.042)
    get('jaw').rotation.x=-.14-.266*snap-.11*injury
    for(let i=0;i<3;i++)get('cape'+i).rotation.z=.081*i+.062*Math.sin(t*2-i*.47)+.17*wind
    get('shoulder-1').rotation.z=.394-.36*draw-.19*snap
    get('shoulder1').rotation.set(.18-.55*draw,.142-.48*draw,-1.11+1.03*draw)
    get('elbow1').rotation.set(.52-.12*draw,-1.33+.67*draw,.53*draw)
    const p=grip(-1),q=grip(1),clasp=point('clasp',[0,0,.112])
    melt.pin.set(...clasp)
    leap(seconds);bow(p,q,wind,form)
    string(q,p,wind*.87*(1-f(4.01,4.21)))
    strike(p,high,snap,f(4.19,4.61))
    const low=[-1.79,3.51,1.24];leg(high,low,burn,f(4.25,4.63));back(low,clasp,burn,f(4.25,4.63))
    impact(.34+.054*Math.sin(5*t)+.94*snap,.43+.57*snap)
    sky.set(5.22-10.95*f(3.21,4.19),8.28,4.27,wind*.43+snap*.54)
    light.intensity=229*burn+16*wind
    blue.position.set(p[0],p[1],p[2]+1.54);blue.intensity=wind*26+burn*61
    heart.position.set(clasp[0],clasp[1],clasp[2]+.83);heart.intensity=3*wake+11*injury
    actor.st.drawn=.16+.84*(f(4.59,5.39)-f(5.44,5.49))
    returning.visible=t>5.47&&t<6.85
    const d=V(clasp).sub(V(hero)).normalize()
    returning.quaternion.setFromUnitVectors(V([0,0,1]),d)
    returning.position.copy(V(hero).lerp(V(clasp),fly)).addScaledVector(d,.17-2.10*fly)
    returning.userData.trail(fly*1.48*(1-f(5.98,6.27)))
    returning.scale.setScalar(2.01*(1-f(6.31,6.85)))
    answer.mesh.position.set(...clasp);answer(.83*burn+1.53*injury,.92*burn+1.34*injury)
  }
 }
}

export const eagle={...wrath,still:3.14}
