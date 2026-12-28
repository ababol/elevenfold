// The garden. Coordinates are relative to the huntress's feet, in road axes.
const {sin,cos,min,max,exp,PI}=Math
const clip=x=>min(1,max(0,x))
function ramp(x,a,b){const t=clip((x-a)/(b-a));return t*t*(3-2*t)}
const mix=(x,y,k)=>x+(y-x)*k
export const YAW=1.42, GREAT={tip:8.68,up:3.77}
export const PLACEMENT={
 '-1':{position:[-8.91,0,.16],scale:[1,1,1],grip:[-4.6,5.24,.55]},
 '1':{position:[8.91,0,.16],scale:[-1,1,1],grip:[4.6,5.24,.55]}
}
export const LIMBS=[
 {"position": [5.6605, 12.434909, -2.909737], "rotationXYZ": [-0.43, 0, 1.5707963267948966], "scale": [0.634, 0.73, 0.68], "jointXYZ": [[0, 0, 0.185], [0, 0, 0.19], [0, 0, -0.164], [0, 0, -0.29], [0, 0, -0.29], [0, 0, -0.26], [0, 0, 0.19], [0, 0, 0.3]], "tieJoint": "limb8", "tieLocal": [1.64, 0.35, 0]},
 {"position": [5.6605, -2.481236, -1.35284], "rotationXYZ": [0.222, 0, 1.5707963267948966], "scale": [-0.634, 0.73, 0.68], "jointXYZ": [[0, 0, -0.023], [-0.08, 0.29, 0.26], [-0.14, 0.29, -0.15], [-0.27, 0.29, -0.087], [-0.28, 0.29, 0.08], [-0.28, 0.28, 0.079], [-0.26, 0.16, 0.014], [-0.1, 0.17, -0.02]], "tieJoint": "limb3", "tieLocal": [1.24, -0.83, 1.12]},
]

export function createBowMotion(T,limbs,J={}){
 const V=()=>new T.Vector3(),vec=a=>V().fromArray(a)
 const ties=[V(),V()],grown=[new Float32Array(8),new Float32Array(8)]
 const grip=V(),hand=V(),string=V(),scratch=V(),second=V()
 const out={ties,grown,grip,string,second,sag:0,wine:0,draw:0}
 const arms=['L','R'].map(s=>['hand'+s,'fore'+s,'arm'+s,'shoulder'+s,'torso','body'].map(n=>J[n]))
 // Accumulate local transforms explicitly, including on the game's flattened skeleton.
 function palm(i,dst){
   const links=arms[i]
   dst.set(0,0,0)
   for(let j=0;j<6;j++){
     const a=links[j]
     if(!a)return dst.set(i?.36:-4.6,i?3.77:5.24,i?1.46:.55)
     dst.multiply(a.scale).applyQuaternion(a.quaternion).add(a.position)
   }
   return dst.applyAxisAngle(up,-YAW)
 }
 const up=V().set(0,1,0)
 const rows=LIMBS.map((p,i)=>{
   const nodes=p.jointXYZ.map((_,k)=>limbs[i]?.['limb'+(k+1)]||new T.Object3D())
   const rest=nodes.map(o=>o.position.clone())
   const rot=new T.Quaternion().setFromEuler(new T.Euler(...p.rotationXYZ))
   return {nodes,rest,rot,inv:rot.clone().invert(),scale:vec(p.scale),tie:vec(p.tieLocal)}
 })
 // One value per channel, and the incoming velocity at a cut.
 const x=new Float64Array(76),start=x.slice(),v=x.slice(),speed=x.slice()
 let age=0,last=0,mode='',time=0,blend=0,ready=false
 function drive(i,value,dt){
   const r=blend?clip(age/blend):1
   const y=r===1?value:mix(start[i]+speed[i]*age*(1-r)**2,value,r*r*(3-2*r))
   v[i]=dt?min(5,max(-5,(y-x[i])/dt)):0
   return x[i]=y
 }
 function pose(dt,s){
   const t=s.t||0,m=s.mode,p=clip(t/(s.length||1)),face=s.face===1?1:-1
   const grow=m==='grow',sink=m==='gallopWarn',fall=m==='fallen'
   const draw=m==='bigDraw',loose=m==='bigLoose',low=m==='pluckWarn',pluck=m==='pluck'
   const shake=m==='shake',high=m==='shakeWarn',open=m==='open',hurt=m==='hurt'
   const dread=m==='dread',haul=dread?ramp(p,.24,.89):0
   // The stave follows her wrist. The outer bays and the wine lag
   // behind it, crossing the centre just after she loses her purchase.
   const load=open?ramp(t,.37,.73)*ramp(s.length-t,.35,.64):0
   const pull=load*ramp(t,.88,1.42)*ramp(t,1.8,1.46)
   const impact=open&&s.struck?1-ramp(t,.04,.32):0
   const push=s.impact??-1
   const gone=m==='burst'||m==='gallop'||m==='ram'||m==='rise'
   const w=time+6.283*((s.seed||0)*.618034%1)
   const hit=t<.436?t-.06:t-.81,whip=pluck&&hit>0?exp(-9*hit)*sin(32*hit):0
   const D=draw?.84*ramp(p,.176,.65)+.16*ramp(p,.59,1):
     loose?exp(-8*t)*cos(24*t):0
   const hook=draw?ramp(t,.012,.26):loose?1-ramp(t,0,.076):low?ramp(p,.08,.51):
     pluck?(1-ramp(hit,0,.064))*(t<.436?1:ramp(t,.436,.61)):0
   out.draw=clip(drive(64,D,dt))
   out.wine=clip(drive(65,gone?0:grow?ramp(p,.744,1):sink?1-ramp(p,0,.46):fall?1-ramp(t,0,1.24):1,dt))
   const held=clip(drive(66,hook,dt))
   palm(0,grip);palm(1,hand)
   // The wrist flies clear. The rooted wood recoils later than her arm.
   if(impact){
     grip.x=mix(grip.x,-4.4-push*.62*sin(12*t),impact)
     grip.y=mix(grip.y,5.4+.3*sin(16*t),impact)
   }
   // During emergence the leader is rooted below her reaching fingers.
   const gather=drive(67,grow?1-ramp(p,0,.426):0,dt)
   grip.y=mix(grip.y,-.35,gather)
   grip.x=mix(grip.x,-4.6,gather)
   const burial=drive(68,fall?ramp(t,1.66,3.04):0,dt)
   if(fall)grip.y=mix(grip.y,5.24,ramp(t,.06,.47))
   grip.y-=5.9*burial
   const overhead=drive(69,high?ramp(p,.12,.65):shake?1:0,dt)
   const aim=drive(70,(s.aim||0)*(draw?ramp(p,.13,.69):loose?1-ramp(t,0,.45):0),dt)
   const slack=drive(71,open?ramp(t,.04,.57)*ramp(s.length-t,.03,.35):0,dt)
   const idle=drive(74,m==='idle'||m==='roam'?1:0,dt)
   out.sag=1.35*slack+1.64*impact+load*.91*sin(5.15*t-2.2)
   const shorten=drive(75,draw||loose||low||pluck||open?1:0,dt)
   const twang=drive(72,whip,dt)
   const sway=drive(73,loose?exp(-7*t)*sin(30*t):0,dt)
   for(let i=0;i<2;i++){
     const {nodes,rest,scale,rot,inv,tie}=rows[i],bay=LIMBS[i].jointXYZ
     scratch.copy(grip);scratch.x+=4.6;scratch.y-=5.24;scratch.z-=.55
     nodes[0].position.copy(rest[0]).add(scratch.applyQuaternion(inv).divide(scale))
     let parent=1
     for(let j=0;j<8;j++){
       const k=(i*8+j)*4,b=bay[j],order=i?max(0,3-j):4+j
       const emerge=p-.061*order
       const shrivel=fall?t-.21-(11-order)*.18:p-(11-order)*.064
       const u=gone?0:grow?ramp(emerge,0,.187):sink?1-ramp(shrivel,0,.27):fall?1-ramp(shrivel,0,.85):1
       const size=clip(drive(k,u,dt))
       grown[i][j]=size
       const node=nodes[j],lock=grow?ramp(emerge,.11,.182)*(1-ramp(emerge,.182,.27)):0
       // Stretch the buried root down as the hands rise. The third bay stays
       // on the verge and the underground return never swings through the paws.
       const stretch=i?1+max(0,grip.y-5.24)*.212+shorten*min(0,max(-2.87,grip.y-5.24))*.206:1
       const total=max(.0001,size*(1+.055*lock)*stretch)
       node.scale.setScalar(max(.0001,total/parent))
       if(i&&!j)node.scale.y=node.scale.z=max(.0001,total/Math.sqrt(stretch))
       parent=total
       // The next bay takes strain just as this one checks, then gives.
       const z=p-.114-.047*j,creak=ramp(z,.08,.132)*(1-ramp(z,.132,.21))
       const lag=max(0,t-.010*j)
       const flex=draw?.84*ramp(z,0,.209)+.16*ramp(z,.207,.548)-.126*creak:
         loose?exp(-5.4*lag)*cos(28*lag):0
       const shock=shake?max(0,t-.018*j):0
       const wave=shake?sin(20.943951*shock)*ramp(shock,0,.063)*(1-ramp(shock,.759,.92)):hurt?sin(17*lag)*exp(-5*lag):0
       const ripple=.005*sin(2.64*w-.75*j+i)+.003*sin(5.36*w-j)+idle*.0034*sin(1.47*w-j*.29)
       const lowBend=i?(low?ramp(p,.21,.76)*.087:pluck?.087*(1-ramp(hit,0,.06))*(t<.436?1:ramp(t,.436,.74))-.19*whip:0):0
       const outer=i?0:j===3?-.104:j===4?-.187:j===5?-.203:j===6?.153:j===7?.19:0
       const delay=t-.026*j
       const lash=open&&s.struck&&delay>0?sin(24*delay)*exp(-6*delay):0
       const wrench=(j===0?(i?.16:-.31):.027)*haul
       const kick=(j===0?(i?.34:-.39):(i?-.085:.15))*push*lash
       const lean=i?-.065*load*sin(4.21*t):load*(.23*sin(4.21*t-.12*j-1.54)-.065)-.045*pull
       const bend=lean*(j===0?1:j<4?.11:-.09)+wrench+kick+b[2]*(.53+.47*flex-.21*slack)+outer*flex+(i?-.021:.066)*wave+
         (!i&&j===0?.428*slack+.12*flex:0)+
         (j===0?(i?.18:-.12)*aim+(i?0:.456)*overhead:i&&j===1?.193*overhead:0)+ripple+lowBend*(j===1?-1:.58)
       const droop=fall?.43*(1-size):grow?-.28*(1-size)+.082*lock:0
       node.rotation.set(drive(k+1,b[0]+ripple*.58,dt),drive(k+2,b[1]*(i?1-.44*overhead:1)+.026*wave,dt),drive(k+3,bend+droop,dt))
     }
     const tip=ties[i].copy(tie)
     for(let j=i?2:7;j>=0;j--){
       const o=nodes[j]
       tip.multiply(o.scale).applyQuaternion(o.quaternion)
       if(j)tip.add(o.position)
     }
     tip.multiply(scale).applyQuaternion(rot).add(grip)
   }
   second.copy(grip).add(scratch.set(.02,-.78,-.17))
   string.lerpVectors(ties[1],ties[0],.349)
   string.x+=.048*sin(13*w)+slack*(1.1+.36*sin(w*3))-1.12*twang-.79*sway
   string.x+=load*(1.65*sin(5.15*t-2.9)+.3)
   string.y+=load*.85*sin(5.15*t-2.24)-1.84*slack
   string.z+=3.85*slack
   string.lerp(hand,held)
   if(impact)string.x-=push*impact*(1.16+1.8*sin(24*t))
   grip.x*=-face;second.x*=-face;string.x*=-face;ties[0].x*=-face;ties[1].x*=-face
   last=t
   return out
 }
 function reset(s){
   mode=s.mode;time=s.t||0;blend=age=0;ready=true
   return pose(0,s)
 }
 function update(dt,s){
   if(!ready||dt>.1||dt<0)return reset(s)
   if(mode!==s.mode||s.t<last-1e-6){
     const paired=mode==='bigDraw'&&s.mode==='bigLoose'&&x[64]>.97||
       mode==='shakeWarn'&&s.mode==='shake'||mode==='pluckWarn'&&s.mode==='pluck'
     age=0;blend=mode==='shake'&&s.mode==='roam'?.5:paired?.038:.22;mode=s.mode;start.set(x);speed.set(v)
   }
   if(mode==='dread'||mode==='open'){
     blend=mode==='dread'?.21:0
     age=time=s.t
   }else{time+=dt;age+=dt}
   return pose(dt,s)
 }
 return {update,reset}
}

// Offsets along the shot and its upward perpendicular. Pitch is positive up.
export function nock(t,out){
 const root=ramp(t,0,.226),swing=ramp(t,.073,.35)
 out.forward=1.45*(1-root);out.up=-8.4*(1-root);out.depth=-4.7*(1-swing)
 out.pitch=-1.12*(1-swing);out.roll=-.75*(1-swing)
 out.scale=1;out.tremor=.075*sin(39*t)*(1-swing)
 return out
}
export function fly(t,out){
 out.forward=out.up=out.depth=0;out.scale=1
 out.tremor=.068*sin(43*t)*exp(-1.3*t)
 out.roll=.83*t+.059*sin(t*16);out.pitch=.013*sin(37*t)*exp(-1.6*t)
 return out
}
// Stretch the torn fibres along the axis. Keep the iron collar at the
// butt of the shaft and let the thin ends trail through the string.
export function trail(j,out){
 if(!j)return
 j.scale.set(.42,.28,1.52)
 j.rotation.set(-.441+out.tremor,.032,-out.roll*.7+.29,'YXZ')
}
function half(j,t,d){
 if(!j)return
 const a=max(0,t-(d>0?.05:.087)),peel=ramp(a,0,.225),fall=max(0,a-.12)
 j.position.set(.84*a*d,1.29+d*(.49*peel+1.62*a)+(d>0?3.7:3.44)*fall-10*fall*fall,-2.55+(d>0?4.1:6.4)*a)
 j.rotation.set(-d*(.265*peel+1.56*fall)+.44*fall*fall,0,d*(1.14*ramp(a,.005,.238)+1.85*fall),'XZY')
}
export function split(t,J){
 const a=max(0,t-.118)
 if(J.tip){
   J.tip.position.set(.63*t,1.29+.62*t-8.9*t*t,3.13+1.13*ramp(t,0,.139)+8.4*t)
   J.tip.rotation.set(3.2*t,.46*t,2.6*t)
 }
 if(J.roots){
   J.roots.position.set(-1.21*a,1.29+5.25*a-9.86*a*a,-2.98-3.66*a)
   const tear=ramp(t,0,.172)
   J.roots.scale.set(.42+.58*tear,.28+.72*tear,1.52-.52*tear)
   J.roots.rotation.set(5*a-.441*(1-tear),1.2*a,-2.9*a,'XYZ')
 }
 half(J['half-a'],t,1);half(J['half-b'],t,-1)
}
