// The White Archer. All solves in actor space (+Z forward), independent of scene yaw.
const {sin,cos,sqrt,acos,atan2,min,max,abs,floor,PI}=Math
const H=1/240, tau=2*PI, landing=1/6
const clip=x=>max(0,min(1,x)), mix=(a,b,t)=>a+(b-a)*t
function ease(x){return x<=0?0:x>=1?1:x*x*(3-2*x)}
const ramp=(t,a,b)=>ease((t-a)/(b-a))
const beat=(t,a,b,c)=>ramp(t,a,b)*(1-ramp(t,b,c))
const lengths={draw:1.2,gallopWarn:.9,rainWarn:1,loose:.45,open:1.65,roar:1.2,stompWarn:1.1,stomp:.7,sweepWarn:1.1,sweep:.62,volley:2.7,rain:1.6,hurt:.4,kneel:2,fallen:3}
const shapes=['','bud','bend','throat','pin','palm']
// Absolute inclinations of each section, on top of the sculpted wave.
const drape=[-.34,-.59,-.18,-.29, -.217,-.45,-.105,-.175, -.048,-.34,-.03,.024]
const foldedDrape=[.0,-.28,-.18,-.10, .40,.0,-.36,-.62, .20,-.06,-.02,.06]
const proneDrape=[-.02,-.30,-.20,-.22, .40,-.04,-.44,-.72, .18,-.06,-.04,-.05]
const feet=[3.04,1.83,-2.14,-3.36]
const floorY=.294
// Control channels followed by four sets of (longitudinal, lift, toe, hock, spread).
const Y=0,Z=1,P=2,B=3,LEAN=4,NOD=5,LOOK=6,LIFT=7,AIM=8,GROW=9,PULL=10,
 SNAP=11,OPEN=12,KICK=13,RUN=14,LOW=15,DOWN=16,WIDE=17,SWING=18,WRIST=19,
 STRING=20,ALIVE=21,FLINCH=22,FLUTTER=23,LEG=24,NOCK=44,SWAY=45,WALK=46,CAST=47,SIGH=48,COIL=49,REAR=50,CALL=51,ARCH=52,BRACE=53,HUNT=54,POSE=55,TWIST=56,GX=57,GY=58,GZ=59,RX=60,RY=61,RZ=62,THRUST=63,ELBOW=64,DIP=65,HANG=66,WASH=67,ROLL=68,DAZE=69,
 RAKE=70,WIND=71,DRIVE=72,FOLLOW=73,SET=74,FLANK=75,N=76

function hermite(t,a,b,x,y,v=0,w=0){
 const f=(t-a)/(b-a)
 return mix(x,y,ease(f))+(b-a)*f*(1-f)*(v*(1-f)-w*f)
}
function gait(a,run,fast,power){
 const stride=fast?9:4,phase=run/stride-floor(run/stride),u=phase*tau
 if(fast){
   // Collected suspension just before the hind landing. Full extension
   // just after the second hind toe has left the road.
   const gather=beat(phase,.105,.383,.685),reach=beat(phase,.60,.844,1)
   a[Y]=3.24-(.23+.065*(power-1))*cos(2*u-1.82)-.103*gather+.115*reach
   a[P]=.043+.13*sin(u+.45)-.514*gather+.082*reach
   a[B]=-.045+.839*gather-.152*reach-.145*sin(u+.45)
   a[Z]=1.68-.14*gather+.092*reach
   a[RUN]=1
   a[LEAN]=.451+.043*cos(u+.9)
   a[NOD]=.21+.057*sin(u-.91)
   a[LOOK]=.185
   a[SWING]=.062*sin(u-.5)
   a[WRIST]=.102*sin(u-1)
 }else{
   a[WALK]=1
   a[Y]=3.385-.087*cos(2*u-2.1)
   a[P]=.052*cos(2*u-1.5)
   a[B]=-.06*cos(2*u-1.8)
   a[Z]=1.68+.043*sin(2*u-.5)
   a[LEAN]=.112+.032*sin(2*u)
   a[NOD]=.225+.077*sin(2*u-.8)
   a[LOOK]=.26+.098*sin(u)
   a[SWING]=.38*sin(u+.6)
   a[WRIST]=-.126+.118*sin(u)
 }
 for(let i=0;i<4;i++){
   const k=LEG+i*5,fore=i<2,left=i%2===0
   let f=phase-(fast?(fore?0:.483)+(left?0:.078):(fore?0:.75)+(left?0:.5))
   f-=floor(f)
   const stance=fast?.215:.58, swing=clip((f-stance)/(1-stance))
   const touch=fast?(fore?3.29:-1.54):(fore?3.46:-1.49)
   a[k]=touch-stride*f+stride*ease(swing)
   a[k+1]=a[k+2]=a[k+3]=a[k+4]=0
   if(!fast){
     const air=sin(PI*swing)**2
     a[k+1]=(fore?.684:.564)*air
     a[k+2]=(fore?.92:.69)*beat(swing,.125,.47,.86)
     if(!fore)a[k+3]=.27-.47*cos(tau*f-1.24)
     continue
   }
   if(fore){
     if(f>stance)a[k]=f<.414?hermite(f,stance,.414,touch-stride*stance,-.83,-stride):
       f<.832?hermite(f,.414,.832,-.83,5.36):hermite(f,.832,1,5.36,touch,0,-stride)
     a[k+1]=1.41*beat(f,stance,.424,.71)+1.57*beat(f,.514,.807,1)
     a[k+2]=1.54*beat(f,.242,.442,.73)+.173*beat(f,.66,.82,.958)
     a[k+4]=-.074*beat(f,.24,.392,.61)
   }else{
     if(f>stance)a[k]=f<.34?hermite(f,stance,.34,touch-stride*stance,-5.58,-stride):
        f<.837?hermite(f,.34,.837,-5.58,.81):hermite(f,.837,1,.81,touch,0,-stride)
     a[k+1]=1.47*beat(f,stance,.372,.741)+1.24*beat(f,.482,.788,1)
     a[k+2]=1.57*beat(f,.225,.369,.69)+.33*beat(f,.66,.82,.93)
     a[k+3]=f<stance?mix(-.22,.58,ease(f/stance)):f<.353?mix(.58,1.395,ramp(f,stance,.353)):
       f<.84?mix(1.395,-1.03,ramp(f,.353,.84)):mix(-1.03,-.22,ramp(f,.84,1))
     a[k+4]=.221*beat(f,.65,.871,.997)
   }
   a[k+4]*=left?1:-1
 }
}

export function createMotion(T,J,kind){
 const V=(...a)=>new T.Vector3(...a), Q=()=>new T.Quaternion(), array=()=>new Float64Array(N)
 const joint=n=>J[n]||new T.Object3D()
 const body=joint('body'),rump=joint('rump'),torso=joint('torso'),neck=joint('neck'),head=joint('head')
 const fork=joint('fork'),guards=[],morphs=[],legs=[],arms=[],strings=[],trains=[]
 const home=body.position.clone(),base=torso.position.clone()
 if(!J.body)home.set(0,3.54,1.68)
 if(!J.torso)base.set(0,.93,.32)
 for(const side of ['L','R']){
   const j=joint('guard'+side)
   guards.push(j)
   j.traverse(m=>{
     if(m.morphTargetInfluences&&m.morphTargetDictionary)
       morphs.push({side:side==='L'?0:1,w:m.morphTargetInfluences,idx:shapes.map(k=>m.morphTargetDictionary[k])})
   })
   const l=side==='L',u=joint('arm'+side),v=joint('fore'+side),w=joint('hand'+side)
   const d=J['fore'+side]?v.position.clone():V(.7,-.66,1.19)
   const e=J['hand'+side]?w.position.clone():V(.12,-1.38,1.08)
   arms.push({u,v,w,shoulder:joint('shoulder'+side).position.clone(),l:d.length(),m:e.length(),d:d.normalize(),e:e.normalize()})
   strings.push(joint(l?'stringUp':'stringLow'))
 }
 for(const prefix of ['fore','hind'])for(const side of ['L','R']){
   const f=prefix==='fore',a=joint(prefix+'Thigh'+side),b=joint(prefix+'Shin'+side),
     c=joint(prefix+'Hock'+side),d=joint(prefix+'Foot'+side)
   const u=b.position,v=(f?d:c).position
   legs.push({a,b,c,d,f,l:u.length()||1.2,m:v.length()||2,alpha:atan2(u.z,-u.y),beta:atan2(v.z,-v.y)})
 }
 for(const prefix of ['hairA','hairB','hairC','tail','skirtL','skirtR','skirtBack']){
   const count=prefix.startsWith('skirt')?2:4
   trains.push(Array.from({length:count},(_,i)=>joint(prefix+(i+1))))
 }
 function grow(t,a){
   const f=clip(t)
   fork.scale.setScalar(.02+.98*ramp(f,0,.24))
   for(let i=0;i<2;i++){
     const u=clip((f-i*.127)/.873)
     // Travel to the hinge early. The last shape contains the whole fan.
     const path=4*clip(u/.266), k=min(3,floor(path)),e=ease(path-k)
     const fan=ramp(u,.199,1)
     guards[i].rotation.x=a*ramp(u,.055,.52)
     guards[i].scale.set(1+.36*beat(u,.21,.46,.91),1+.46*beat(u,.12,.34,.72),1+.19*beat(u,.23,.43,.84))
     for(let j=0;j<morphs.length;j++){
       const {side,w,idx}=morphs[j]
       if(side!==i)continue
       w.fill(0)
       if(k)w[idx[k]]=(1-e)*(1-fan)
       w[idx[k+1]]+=e*(1-fan)
       w[idx[5]]=fan
     }
   }
 }
 const target=array(),x=array(),prev=array(),start=array(),speed=array(),out=array()
 let primed=false,slam=false,launch=false,run0Launch=0,runOffset=0,kneelTime=0,lastT=0,resetLoose=true,changingAim=false,folded=false,replant=false,mode='',age=0,time=0,carry=0,run0=0,aim0=0,seed=0,blend=0,ready=false
 // Garden targets use forward distance, height and camera depth in the left-facing pose.
 // The spanning arm drives the stave. Its full extension limits how high she can lift it.
 const gardenBow=joint('bow'),arrow=joint('arrow')
 const restBow=gardenBow.position.z,oldScale=gardenBow.scale.clone(),arrowScale=arrow.scale.clone()
 let garden=false,countering=false,guarding=false,side=-1
 function hunt(s,t,p,aim,breath,shift){
   const a=target, m=mode
   const call=m==='ram'||m==='rise',birth=m==='grow',down=m==='burst'
   const draw=m==='bigDraw',fire=m==='bigLoose',low=m==='pluckWarn'||m==='pluck'
   const high=m==='shake'||m==='shakeWarn', open=m==='open'
   if(!call&&!garden&&!birth&&!down&&!draw&&!fire&&!high&&!low)return
   a[HUNT]=1
   if(m==='fallen'||m==='gallop')return
   if(m==='roam'||m==='idle'){
     a[SWAY]=0
     a[LEG]=feet[0];a[LEG+1]=a[LEG+2]=0
   }
   a[POSE]=1
   a[TWIST]=-.90+.062*shift
   a[GX]=4.6;a[GY]=5.24;a[GZ]=.55
   a[RX]=2.18+.25*shift;a[RY]=4.22+.14*breath;a[RZ]=-.84
   a[LEAN]+=.065
   if(call){
     const u=m==='rise'?1:p, close=m==='rise'?ramp(t,.07,.87):0
     const power=ramp(u,.11,.84),load=beat(u,0,.19,.52),up=power-.89*close
     a[TWIST]=-.28-.35*power+.43*close
     a[Y]+=.04*power-.32*load-.57*close
     a[P]+=.056*load-.047*power+.113*close
     a[B]-=.07*close
     a[LEAN]=.32*load-.32*power+.89*close
     a[NOD]=.34*load-.67*power+1.48*close
     a[CAST]=.6*power*(1-close)
     a[GX]=3.39+.74*power-.54*close
     a[GY]=4.29+3.68*up-.27*load
     a[GZ]=1.64+.44*up
     a[RX]=2.47-2.59*power+3.26*close
     a[RY]=4.3+3.56*(ramp(u,.22,.93)-.75*close)
     a[RZ]=-1.45-1.14*up
   }
   if(down||birth){
     const u=down?0:p, long=down||s.length>1.5
     const k=long?1-ramp(u,.13,.66):0
     const drop=down?beat(t,.01,.25,.73):beat(u,0,.135,.38)
     const pant=k*sin(time*5.7)
     a[LOW]=k;a[Y]-=1.39*k+.18*drop-.103*pant
     a[P]+=.39*k+.05*drop-.033*pant;a[B]-=.097*k
     a[LEAN]+=.32*k+.15*drop-.128*beat(u,.38,.63,.94)
     a[NOD]+=.52*k+.38*drop-.14*pant-.35*beat(u,.26,.56,.92)
     a[TWIST]+=.62*k
     for(let i=0;i<2;i++){
       const f=long?clip((u-.11-.17*i)/.27):1,l=LEG+5*i
       a[l]=mix(i?3.22:3.67,feet[i],ease(f))
       a[l+1]=.49*sin(PI*f)**2
       a[l+2]=.7*a[l+1]
     }
     const reach=ramp(u,.04,.48)
     a[GX]=mix(3.55,4.6,reach);a[GY]=mix(2.07+.15*pant,5.24,reach)-.31*drop
     a[GZ]+=.86*(1-reach)
     a[RY]-=2.16*k+.32*drop;a[RX]+=.91*k
     a[CAST]=.37*beat(u,.25,.61,.92)
   }
   if(m==='roam'||m==='idle'){
     const glance=beat(t%4.6,.18,.92,2.13)
     a[Y]=3.34+.096*breath
     a[Z]=1.64+.274*shift
     a[P]=.064*shift;a[B]=-.072*shift
     a[LOOK]=.24+.69*glance-.19*shift
     a[NOD]=.22-.39*glance+.12*breath
     a[LEAN]=.07+.122*shift
     a[TWIST]-=.21*glance
     a[RY]+=.26*breath;a[RX]+=.36*shift
   }
   if(draw||fire){
     const u=fire?1:p, hook=ramp(u,.018,.196)
     const load=beat(u,0,.146,.355)
     // Three bites of the hedge. The last part of the pull keeps moving.
     const pull=.34*ramp(u,.17,.354)+.33*ramp(u,.342,.523)+.23*ramp(u,.50,.686)+.10*ramp(u,.663,1)
     const catchBack=beat(u,.306,.362,.436)+beat(u,.475,.536,.604)+beat(u,.622,.683,.767)
     const jump=fire?beat(t,0,.218,.549):0, recoil=fire?beat(t,0,.158,.52):0
     const land=fire?beat(t,.34,.526,.79):0, recover=fire?ramp(t,.19,.735):0
     const strain=pull*(1-ramp(u,.93,1))*sin(34*time)
     const sit=pull*(1-recover),brace=ramp(u,.09,.496)
     // Leave room under the red tip even at the steepest downward shot.
     const steep=ramp(-aim,.31,.50), highLine=steep*sit
     a[BRACE]=brace
     a[Y]=3.39-.833*sit-.34*load+.097*catchBack+1.24*jump-.58*land+.425*highLine
     a[P]=-.184*sit+.116*load-.122*jump+.169*land+.041*catchBack-.066*highLine
     a[B]=.088*sit-.087*load+.108*jump-.195*land-.033*catchBack
     a[Z]=1.65+.37*load-.995*sit+.112*catchBack+1.34*recoil+.34*land
     a[TWIST]=-.93-.23*hook-.21*sit+.47*recoil
     a[LEAN]=.105+.32*load-1.11*sit+.089*catchBack+1.12*recoil+.45*land+.114*highLine
     a[LOOK]=.16+.58*sit
     a[NOD]=.15-.47*aim*hook+.13*load-.24*jump+.37*land+.063*catchBack+.015*strain-.24*highLine
     a[CAST]=.89*jump+.27*land
     a[THRUST]=jump
     a[WASH]=fire?beat(t,.099,.411,.791):0
     a[GX]=4.6-1.30*sit+.68*recoil+.31*land
     a[GY]=5.24-.48*sit+.41*aim*hook+1.13*jump-.82*land
     a[RX]=2.22+1.36*hook-3.94*pull+.132*catchBack-.63*recoil+2.32*recover
     a[RY]=4.28+.58*hook-1.09*pull-.64*aim*pull+.066*catchBack+.014*strain+2.54*recoil+.31*recover+.79*highLine
     a[RZ]=-.84+2.01*hook+.13*recoil-1.8*recover
     a[ELBOW]=sit
     for(let i=0;i<2;i++){
       const f=clip((u-.089-i*.156)/.304),l=LEG+i*5
       a[l]+=(i?1.12:.64)*ease(f)
       a[l+1]=.42*sin(PI*f)**2+1.51*jump
       a[l+2]=.34*sin(PI*f)**2+.58*jump
     }
     // When tracking a falling target, raise the line without dragging a paw.
     // At full reach the shoulder must move over the fixed toe.
     const reachY=a[Y]+.12*cos(a[P])-.58*sin(a[P])-floorY-a[LEG+1]
     const limit=a[LEG]-.12*sin(a[P])-.58*cos(a[P])-sqrt(max(0,(3.55-.24*ramp(a[LEG+1],0,.56))**2-reachY**2))
     a[Z]=max(a[Z],limit)

   }
   if(low){
     const warn=m==='pluckWarn',f=t<.694?t-.06:t-.81
     const rip=warn?0:beat(f,0,.228,.592), lash=warn?0:beat(f,0,.185,.562)
     const hook=warn?ramp(p,.053,.641):1, dig=warn?ramp(p,.53,1):1-rip
     const crouch=hook-.957*rip
     a[Y]=3.34-1.523*crouch-.112*dig+.026*breath
     a[Z]=1.65-.89*crouch+.1*lash
     a[P]=.087*crouch-.079*rip;a[B]=.082*crouch+.07*rip
     a[SWAY]=-.48*crouch
     a[LEAN]=.11+1.43*crouch+.058*dig-.56*lash
     a[TWIST]=-.91+1.55*hook-.96*lash
     a[NOD]=.19+.504*crouch-.54*lash+.038*breath
     a[LOOK]=.32+.12*hook-.35*lash
     a[RX]=2.18+2.99*hook-.67*dig-3.46*lash
     a[RY]=4.22-3.13*hook-.48*dig+6.04*lash
     a[RZ]=-.84+1.92*hook-.21*lash
     a[GX]+=.95*crouch
     a[GY]-=2.56*crouch-.28*rip
     a[LEG+13]-=.65*crouch;a[LEG+18]-=.84*crouch
     a[CAST]=.36*rip
     a[DIP]=crouch
   }
   if(high){
     const warn=m==='shakeWarn',u=warn?p:1, up=ramp(u,.074,.607),dip=beat(u,0,.12,.32)
     const swing=warn?0:sin(t*20.943951)*ramp(t,0,.053)*(1-ramp(t,.755,.9))
     const reach=up+.047*ramp(u,.615,1)
     a[REAR]=up
     a[Y]=3.34+1.68*reach-.32*dip-.381*swing
     a[Z]=1.63-.48*up+.15*swing
     a[P]=-.495*reach+.088*swing;a[B]=.257*up-.042*swing
     a[TWIST]=-.9+.97*up
     a[LEAN]=.11-.243*reach+.14*swing
     a[NOD]=.21-.66*reach+.21*swing
     a[GX]=4.6-2.38*up+.36*swing
     a[GY]=5.24+4.98*reach-.38*dip-.48*swing
     a[RX]=mix(2.18,a[GX]-.02,up)
     a[RY]=mix(4.22,a[GY]-.78,up)
     a[RZ]=mix(-.84,.38,up)
     a[CAST]=.35*up+.185*swing
     for(let i=0;i<2;i++){
       const k=LEG+i*5
       a[k+1]=(2.59+.42*i)*up-.33*swing
       a[k+2]=(1.02+.31*i)*up-.18*swing
     }
   }
   if(m==='dread'){
     const flinch=beat(t,.02,.15,.354),haul=ramp(p,.24,.89)
     a[Y]=3.21+.16*flinch-.41*haul
     a[Z]=1.64-.46*flinch+.25*haul
     a[P]=-.16*flinch+.12*haul;a[B]=-a[P]
     a[LEAN]=-.59*flinch+.34*haul
     a[NOD]=.34-.52*flinch+.33*haul
     a[TWIST]=-.54-.76*haul;a[LOOK]=.11+.18*haul
     a[GX]=4.6-.58*flinch-.2*haul
     a[GY]=4.78+1.01*flinch+.62*haul+1.19*sin(PI*haul)
     a[RX]=1.68+2.35*haul;a[RY]=4.57+1.26*haul
     a[CAST]=.44*flinch
     a[LEG+1]=.78*flinch;a[LEG]+=.68*haul
   }
   if(open){
     const hit=s.struck?1-ramp(t,.04,.235):0,d=s.impact??-1
     const fold=beat(t,.08,.23,.46),sag=ramp(t,0,.60)
     a[OPEN]=sag
     a[HANG]=ramp(t,.28,.84)
     a[Y]=3.31-.91*sag+.23*hit*(s.rise||0)
     a[Z]=1.58+.52*d*hit+.42*fold+.16*sag
     a[P]=-.17*hit+.22*sag;a[B]=.08*hit-.15*sag
     a[LEAN]=.05+.68*d*hit+.19*fold+.56*sag
     a[NOD]=.2-.84*hit+.24*fold+.25*sag
     a[LOOK]=.44-.88*hit
     a[TWIST]=-.91-.22*sag-.92*d*hit
     a[GX]=4.4+1.89*sag+1.48*d*hit
     a[GY]=5.4-1.83*sag+1.62*hit
     a[RX]=2.33+.46*sag+1.36*d*hit
     a[RY]=3.94-2.85*sag+2.49*hit;a[RZ]=-.72
     a[WRIST]=hit
     a[CAST]=1.08*hit;a[THRUST]=hit
     a[LEG]+=.68*(1-sag);a[LEG+1]=.53*hit
   }
   if(m==='hurt'||m==='roar'){
     const f=m==='hurt'?a[FLINCH]:a[CALL]
     a[LEAN]*=.68
     a[RX]-=1.53*f;a[RY]+=2.14*f;a[RZ]-=.85*f
     a[TWIST]-=.27*f
   }
   if(m==='gallopWarn'){
     a[GY]-=2.25*a[COIL];a[GX]-=.59*a[COIL]
     a[RY]-=1.34*a[COIL]
   }
 }
 // A short check, then a late guard. Hands are in road axes, so the
 // centre of the stave passes through bowAt on either side of the ride.
 function counter(s,t,a){
   const dread=mode==='dread', d=s.impact??-1, up=s.rise||0
   const high=ramp(t,.12,s.length-.045), check=dread?beat(t,.025,.146,.34):0
   const hit=dread||!s.struck?0:1-ramp(t,.038,.285)
   const skid=hit*(.53+.47*ramp(t,0,.104))
   const guard=dread?high:0
   const brace=dread?.62*check+.65*guard:hit
   a[POSE]=1
   a[TWIST]=-.48-.57*guard-.97*d*hit
   a[Y]=3.42-.26*brace+.24*hit*up
   a[Z]=1.7+d*(.29*brace+.7*skid)
   a[P]=-.104*brace+.11*hit
   a[B]=.068*brace
   a[LEAN]=dread?-.36*check-.07*guard:.48+hit*(.82*d-.48)
   a[NOD]=dread?.22-.44*check+.23*up+.15*guard:.49-hit*(1.17+.38*up)
   a[LOOK]=dread?.08+.21*guard:.28+.69*hit*d
   a[CAST]=.36*check+1.04*hit
   a[THRUST]=hit
   a[OPEN]=dread?0:1-hit
   a[GX]=dread?3.83+.67*guard:4.08+hit*(.42+.48*d)
   a[GY]=dread?4.12+2.58*guard:3.87+hit*(2.85+.47*up)
   a[GZ]=.61
   a[RX]=dread?2.45+.84*guard:2.19+1.9*d*hit
   a[RY]=dread?4.5+1.85*guard:3.33+3.41*hit
   a[RZ]=-.84
   a[WRIST]=dread?-.83+1.08*guard-.15*check:-.73+hit*(.73-1.28*d)
   for(let i=0;i<4;i++){
     const k=LEG+5*i
     a[k]+=d*(i<2?-.32*brace+.51*skid:.71*skid+.32*brace)
     a[k+1]=dread&&i===1?.71*check:0
     a[k+2]=.23*a[k+1]
   }
 }
 // First the knees fail, then the wrist. A single attempt to take up
 // the weight, followed by a much quicker second wind at the bell.
 function stunned(s,t,a){
   const left=s.length-t, wake=ramp(left,.35,.065),startle=beat(left,.35,.22,.07)
   const loose=ramp(t,.29,.56)*(1-wake)
   const heave=beat(t,.92,1.43,1.69)*loose
   const buckle=beat(t,.44,.69,1.04)+beat(t,1.49,1.73,2.24)
   const shake=beat(t,1.75,1.96,2.22)*sin(t*34)
   const roll=loose*sin(4.85*t),sway=loose*cos(4.85*t)
   a[ROLL]=.29*roll+.13*shake-.17*startle
   a[LOOK]+=.31*sway+.38*shake-.29*wake
   a[NOD]+=.17*roll-.23*buckle-.12*heave-.34*wake-.21*startle
   a[LEAN]+=.077*sway-.1*buckle-.08*heave-.14*wake
   a[TWIST]+=.24*roll-.14*heave+.25*wake
   a[SWAY]=.17*sway
   a[P]+=.083*buckle-.06*heave-.11*wake
   a[B]-=.10*buckle-.09*wake
   a[CAST]+=.48*startle
   a[LEG+5]+=.49*buckle
   a[LEG+6]=.31*beat(t,.64,.76,1.0)+.34*startle
   a[LEG+13]-=.21*buckle
   a[LEG+18]-=.3*buckle
   a[RY]+=.43*roll+1.12*heave+(garden?3.14:1.04)*wake
   a[RX]+=.4*sway+.71*heave
   a[HANG]*=1-wake
   if(garden){
     a[LEAN]+=.26*wake;a[NOD]+=.3*wake
     a[GX]-=.35*heave+1.38*wake
     a[GY]+=.21*sway+1.54*heave+1.69*wake
   }else{
     a[LEAN]+=.16*wake
     a[GX]+=.37*roll+.96*heave+.69*wake
     a[GY]+=.18*sway+1.82*heave+2.13*wake
     a[WRIST]+=.096*roll+.68*heave+.76*wake
   }

   // The face is caught on the point. As she straightens her spine
   // the locked chain pushes the dog down and forward under her.
   const weight=a[DAZE]=ramp(t,.32,.6)*ramp(left,.35,.64)
   if(!weight)return
   const first=beat(t,.34,.72,1.27),second=beat(t,1.53,1.79,2.38)
   const slip=first+second, claw=beat(t,.61,.8,.99)+beat(t,1.72,1.89,2.05)
   const drag=beat(t,2.22,2.88,3.54)
   const swing=sin(4.68*t-1.6),circle=cos(4.68*t-1.6)
   const snap=sin(27*(t-2.03))*beat(t,2.03,2.26,2.54)
   const front=garden?1:-side
   const rock=first-second+.79*drag
   a[LOOK]=mix(a[LOOK],front*(.32+.78*rock+.72*snap),weight)
   a[ROLL]=mix(a[ROLL],front*(.68*swing+.45*snap),weight)
   a[SWAY]=mix(a[SWAY],front*.56*circle,weight)
   a[TWIST]+=weight*(.5*swing-.26*claw)
   a[THRUST]+=.54*weight*claw
   a[RX]+=weight*(1.03*swing+.27*claw)
   a[RY]+=weight*(.82*circle+.67*claw+.22)
   if(garden){
     const haul=beat(t,.81,1.37,1.73)+.64*beat(t,1.94,2.23,2.55)
     a[LEAN]=mix(a[LEAN],.34+.56*haul-.15*first-.04*second,weight)
     a[NOD]=mix(a[NOD],.23+.72*haul-.54*first+.13*second+.21*snap,weight)
     a[P]=mix(a[P],.26-.29*haul+.08*claw-.11*second,weight)
     a[B]=mix(a[B],-.21+.13*haul,weight)
     a[GX]=mix(a[GX],6.35-.46*haul+.52*swing,weight)
     a[GY]=mix(a[GY],2.88+3.51*haul+.52*circle,weight)
     a[HANG]*=1-.85*haul*weight
     a[LEG]+=weight*(1.38*slip+.82*claw)
     a[LEG+5]+=weight*(.89*slip-.7*claw)
   }else{
     const sink=slip+.56*drag
     a[LEAN]=mix(a[LEAN],.64-.62*sink+.1*circle,weight)
     a[NOD]=mix(a[NOD],.5-.94*sink+.16*circle+.32*snap,weight)
     a[P]=mix(a[P],-.108+.34*sink-.1*claw,weight)
     a[B]=mix(a[B],.076-.27*sink-.2*claw,weight)
     a[LEG]+=weight*(1.29*sink+1.12*claw)
     a[LEG+5]+=weight*(.94*sink-.48*claw)
     a[LEG+1]+=weight*(.92*claw+.19*heave)
     a[LEG+2]+=weight*(.59*claw+.13*heave)
     a[GX]+=weight*(1.09*swing+.54*sink+.8*heave)
     a[GY]+=weight*(.34*circle+.54*heave)
     a[WRIST]+=weight*(.73*swing-.39*sink+.43*heave)
     // Let the lowest tine brush the road at the bottom of the swing.
     const support=3.74*abs(cos(a[WRIST]))-.983*sin(a[WRIST])
     a[GY]+=min(.52*weight,max(0,support+.08-a[GY]))
   }
   for(let i=2;i<4;i++){
     a[LEG+5*i]+=weight*(1.05*slip+.49*drag)
     a[LEG+5*i+3]-=weight*.32*claw
   }
 }
 // One clock across the cut. The mask stays on the quarry while the
 // shoulders turn back and the near paw steps out against the pull.
 function rake(a,t,flank){
   const wind=ramp(t,.04,.48),load=ramp(t,.34,.80),drive=ramp(t,.95,1.10)
   const through=beat(t,1.1,1.26,1.59),rise=ramp(t,1.28,1.64)
   const brace=ramp(t,0,.42)*(1-rise)
   a[RAKE]=ramp(t,0,.41)*(1-ramp(t,1.31,1.65))
   a[FLANK]=flank;a[SET]=load;a[WIND]=wind;a[DRIVE]=drive;a[FOLLOW]=through
   a[Y]=mix(a[Y],3.24-.19*load-.22*drive+.25*through,brace)
   a[Z]=mix(a[Z],1.53-.26*load+.83*drive+.22*through,brace)
   a[P]=mix(a[P],-.065+.13*drive,brace)
   a[B]=mix(a[B],.09-.12*drive,brace)
   a[LEAN]=mix(a[LEAN],-.71-.15*load+1.57*ramp(t,.95,1.095)+.24*through,brace)
   a[NOD]=mix(a[NOD],-.25+.08*load+.55*drive-.27*through,brace)
   a[LOOK]=mix(a[LOOK],.31+.17*load-.46*drive,brace)
   a[ROLL]=-.22*brace*(1-drive)
   a[ALIVE]=1-brace
   a[CAST]=.78*wind*(1-drive)+.82*beat(t,.96,1.17,1.62)
   a[THRUST]=.87*beat(t,.97,1.2,1.58)
   for(let i=0;i<2;i++){
     const k=LEG+i*5,u=ramp(t,.06+.14*i,.31+.14*i)-ramp(t,1.39-.12*i,1.64-.12*i)
     a[k]+=(i?-.59:.64)*u
     a[k+1]=.42*sin(PI*u)**2
     a[k+2]=.57*a[k+1]
     a[k+4]=(i?-1:1)*.11*u
   }
   for(let i=2;i<4;i++)a[LEG+5*i+3]=mix(a[LEG+5*i+3],i===2?-.22:.34,brace)
 }
 function plan(s,t,run,aim){
   const a=target, len=s.length||lengths[mode]||4, p=clip(t/len)
   const power=1+.1*((s.phase||1)-1),w=time+seed
   const breath=sin(w*2.18), shift=sin(w*1.52+.8)
   a.fill(0)
   a[Y]=home.y-.055+.047*breath
   a[Z]=home.z+.094*shift
   a[P]=.022*shift+.014*sin(w*2.18+.8)
   a[B]=-.026*shift-.017*breath
   a[LEAN]=.018+.046*sin(w*1.52+1)
   a[NOD]=.19+.075*shift
   a[LOOK]=.27+.088*sin(w*1.44)
   a[SWING]=.093*sin(1.86*w)
   a[WRIST]=.065*sin(1.86*w-.4)
   a[ALIVE]=1
   for(let i=0;i<4;i++){
     const k=LEG+5*i
     a[k]=feet[i]
     if(i>1)a[k+3]=(i===2?-.18:.32)+.036*shift
   }
   if(mode==='roam'){
     const f=t%5.8,scent=beat(f,.07,1.08,2.77),step=beat(f,.96,1.54,2.32)
     const load=beat(f,.16,1.24,2.57),returning=beat(f,1.85,2.82,4.73)
     a[SWAY]=-.195*load+.145*returning
     a[Z]+=-.22*load+.195*returning
     a[Y]-=.087*load+.094*beat(f,2.16,2.43,2.94)
     a[NOD]-=.41*scent+.034*sin(8*w)*scent-.18*beat(f,1.4,2.66,4.03)
     a[LOOK]+=.36*beat(f,.08,1.38,2.86)-.28*beat(f,1.84,3.18,5.75)
     a[LEAN]+=-.104*scent+.079*returning
     a[LEG+1]=.885*step
     a[LEG]-=.393*beat(f,.96,1.4,2.32)-.34*beat(f,1.45,1.92,2.32)
     a[LEG+2]=.87*step*step
   }
   const reverse=beat(p,0,.108,.223),mark=ramp(p,.102,.557),creep=ramp(p,.54,1)
   const strain=.032*creep+.012*sin(9*w)+.005*sin(21*w)
   if(mode==='draw'||mode==='loose'||mode==='volley'||mode==='rain'){
     const volley=mode==='volley',rain=mode==='rain',loose=mode==='loose'
     const cycle=volley?len/3:len, f=loose?1:t/cycle
     const u=loose?1:rain?min(1,p/.77):min(1,f/(volley?.84:1))
     const shot=loose?(resetLoose?t:max(t,age)):rain?t-.77*len:volley?t-(min(2,max(0,floor(f-.84+1e-8)))+.84)*cycle:-1
     const fire=shot>=-1e-8&&(!volley||shot<.383*cycle||f>=2.84)
     const recoil=fire?beat(shot,0,.063,volley?min(.32,.38*cycle):.32):0
     const single=mode==='draw'||loose
     const lift=single?ramp(u,.086,.416):ramp(u,.055,.55)
     const taut=single?.82*ramp(u,.32,.61)+.18*ramp(u,.56,.895):ramp(u,.53,1)
     const draw=volley?ramp(f%1,f<1?.46:.223,.84):taut
     const pull=fire?1-ramp(shot,0,volley?.372*cycle:.41):draw
     const remaining=volley?(.84-f%1)*cycle:rain?.77*len-t:len-t
     const tension=(fire?0:ramp(remaining,0,.046))*(.021*sin(31*w)+.010*sin(47.7*w+.8))*draw*power
     a[LIFT]=lift
     a[GROW]=clip((u-.42)/.415)
     a[AIM]=(rain?max(1.18,aim):aim)*ramp(u,.665,.958)+tension+.112*recoil
     a[PULL]=pull
     a[STRING]=fire?(1-clip(shot/.031))**2-.09*beat(shot,.029,.048,.094):draw
     a[NOCK]=fire?a[STRING]:ramp(lift,.78,1)*ramp(draw,0,.065)
     a[SNAP]=power*recoil
     a[Y]+=.065*lift-.112*taut-.125*beat(u,0,.18,.51)-.092*recoil
     a[Z]+=.20*taut+.073*recoil
     a[P]+=.034*taut-.014*recoil
     a[B]-=.044*taut
     a[LEAN]=mix(a[LEAN],0,lift)
     a[NOD]=mix(a[NOD],.026-.09*a[AIM],lift)
     a[LOOK]*=1-lift
     a[WRIST]-=.21*beat(u,0,.12,.38)
     a[FLUTTER]=tension
     if(single){
       const load=loose?1:mark,check=loose?0:reverse
       const kick=loose?beat(shot,0,.105,.38):0
       a[BRACE]=load
       a[AIM]=aim*ramp(u,.33,.60)+tension+.18*recoil+.23*beat(u,.18,.38,.59)
       a[NOD]=mix(a[NOD],.026-.09*a[AIM],lift)
       a[Y]+=.108*check-.63*load+.215*kick
       a[Z]-=.14*check+.49*kick
       a[P]+=.105*load-.117*kick
       a[B]-=.07*load
       a[WRIST]-=.27*check
       a[Z]+=.086*(loose?1:creep)*load
       for(let i=0;i<2;i++){
         const k=LEG+i*5,f=loose||start[BRACE]>.99?1:clip((p-.126-i*.156)/.274)
         a[k]+=(i?-.68:.82)*ease(f)
         a[k+1]=.347*sin(PI*f)**2
         a[k+2]=a[k+1]*.83
       }
     }
     if(rain&&primed){
       const hold=1-ramp(u,.08,.54)
       a[LIFT]=1;a[LOOK]=a[LEAN]=0
       a[AIM]=mix(max(1.18,aim)+tension+.112*recoil,1.554,hold)
       a[NOD]=mix(.026-.09*a[AIM],-.66,hold)
       a[ARCH]=hold
       a[P]=mix(a[P],-.267,hold);a[B]=mix(a[B],-.038,hold)
       a[Y]=mix(a[Y],3.452,hold)
       a[Z]=mix(a[Z],1.64,hold)
     }else if(rain){
       const arch=ramp(u,.28,.84)
       a[Z]-=.362*arch
       a[P]-=.108*arch;a[B]+=.086*arch
       a[Y]-=.087*arch
       a[LEAN]-=.225*beat(u,.06,.32,.54)
     }
   }
   if(!garden&&(mode==='dread'||mode==='open'))counter(s,t,a)
   if(mode==='gallop'||mode==='walk')gait(a,run+(mode==='gallop'?runOffset:0),mode==='gallop',power)
   if(mode==='sweepWarn'||mode==='sweep')rake(a,mode==='sweepWarn'?1.1*p:1.1+.62*p,s.flank??side)
   if(mode==='gallopWarn'){
     const coil=mark, scrape=beat(p,.24,.397,.578)
     a[COIL]=ramp(p,.096,.477)
     a[Y]=mix(a[Y],2.34+.055*breath-.09*creep,coil)+.144*reverse
     a[Z]=mix(a[Z],.987-.092*creep,coil)+.172*reverse
     a[P]=mix(a[P],.055+strain,coil)
     a[B]=mix(a[B],-.158,coil)
     a[LEAN]=mix(a[LEAN],1.04+strain,coil)-.15*reverse
     a[NOD]=mix(a[NOD],.65+strain,coil)-.24*reverse
     a[LOOK]=mix(a[LOOK],.112,coil)
     a[LEG+1]=.425*scrape
     a[LEG+2]=.34*scrape
     a[LEG]+=.51*scrape
     a[LEG+13]-=.47*coil;a[LEG+18]-=.34*coil
   }
   if(mode==='rainWarn'){
     const up=ramp(p,.10,.553)
     a[ARCH]=a[LIFT]=up
     a[AIM]=(1.529+strain)*ramp(p,.22,.587)
     a[Y]=mix(a[Y],3.438+.024*breath,up)-.259*reverse
     a[P]=mix(a[P],-.248-.58*strain,up)+.06*reverse
     a[B]=mix(a[B],-.038,up)
     a[Z]=mix(a[Z],1.64,up)+.126*reverse
     a[LEAN]=a[LEAN]*(1-up)+.152*reverse
     a[NOD]=mix(a[NOD],-.63-strain,up)+.234*reverse
     a[LOOK]*=1-up
     a[WRIST]-=.32*reverse
   }
   if(mode==='roar'||mode==='stompWarn'){
     const call=mode==='roar',high=mark
     a[CAST]=(call?1.06:.72)*beat(p,.18,.558,1)
     a[Y]-=.264*reverse
     a[LEAN]+=.19*reverse;a[NOD]+=.25*reverse
     if(call){
       a[CALL]=a[WIDE]=high
       a[SWING]-=.315*reverse
       a[Z]-=.18*high+.06*creep
       a[P]-=.062*high;a[B]+=.046*high
       a[LEAN]=mix(a[LEAN],-.47-strain,high)
       a[NOD]=mix(a[NOD],-.93-strain,high)
       a[LOOK]+=.197*high
     }else{
       const rear=.773+strain
       a[REAR]=high
       a[P]=mix(a[P],-rear,high)+.042*reverse
       a[B]=.153*high-.025*reverse
       a[Y]+=3.68*sin(rear*high)-.16*high
       a[Z]-=.68*high-.15*reverse
       a[LEAN]=mix(a[LEAN],-.578-strain,high)
       a[NOD]=mix(a[NOD],-.264-strain,high)
       a[WIDE]=.258*high
       for(let i=0;i<2;i++){
         const k=LEG+i*5,f=ramp(p,.117+.026*i,.549+.03*i)
         a[k+1]=(3.78+.48*i+.1*breath)*f
         a[k+2]=(1.79-.19*i+strain)*f
         a[k]+=(i?1.67:-.98)*f
       }
     }
   }
   if(mode==='stomp'){
     const hit=slam?max(0,t-landing):t
     const impact=beat(hit,0,.099,.432)*power,echo=beat(hit,.082,.189,.55)*power
     a[CAST]=.58*beat(hit,0,.14,.53)
     a[Y]-=.61*impact+.09*echo
     a[P]+=.155*impact-.071*echo
     a[B]-=.091*impact+.044*echo
     a[LEAN]+=.305*echo
     a[NOD]+=.387*beat(hit,.073,.237,.62)
     a[WRIST]-=.493*echo
     a[SWING]+=.42*impact
   }
   if(mode==='hurt'){
     const whip=beat(p,0,.31,1)*power,give=beat(p,.092,.457,1)
     a[FLINCH]=whip
     a[P]-=.106*give;a[B]+=.046*give
     a[Y]+=.011*give-.118*beat(p,.62,.814,1)
     a[Z]-=.15*give
     a[LEAN]-=.456*give
     a[NOD]-=.721*whip
     a[LOOK]-=.318*whip
     a[WIDE]=.36*give
   }
   if(mode==='kneel'||mode==='fallen'){
     const fall=mode==='fallen',f=fall?t:min(1,t/min(1.48,len))
     const kneel=folded?1:ramp(f,fall?.27:.115,fall?1.37:.87)
     const settle=fall?ramp(f,1.22,2.24):0,bow=fall?ramp(f,2.03,3.04):0
     const sigh=fall?beat(f,2.78,3.38,4.27):0
     const rhythm=5.1*(t+(folded?kneelTime:0)-1.19)
     const weight=fall?(folded?.78*(1-ramp(t,.18,1.34)):0):kneel
     const pant=weight*sin(rhythm), strain=weight*sin(rhythm-.77)
     const tremor=weight*(.013*sin(time*33)+.008*sin(time*46.7))
     a[SIGH]=sigh
     const dip=folded?0:beat(f,fall?1:.63,fall?1.32:.81,fall?1.66:1.04)
     const circle=folded?0:beat(f,0,fall?.42:.204,fall?1.3:.76)
     a[LOW]=kneel
     a[DOWN]=settle
     a[ALIVE]=fall?1-ramp(f,2.04,4.11):1
     a[Z]=mix(a[Z],1.68,kneel)-.282*circle
     a[Y]=mix(a[Y],2.08-.405*settle,kneel)-.084*dip+.136*pant+.073*sigh
     a[P]=mix(a[P],.396-.356*settle,kneel)+.022*dip-.044*pant
     a[B]=mix(a[B],-.09+.119*settle,kneel)-.02*dip+.021*strain
     a[LEAN]=mix(a[LEAN],.441+.536*bow-.101*strain-.04*sigh,kneel)+.114*circle
     a[NOD]=mix(a[NOD],.714+.425*bow-.184*weight*sin(rhythm-1.29)-.062*sigh,kneel)+.136*dip
     a[LOOK]=mix(a[LOOK],.257,kneel)+.34*circle
     a[SWING]=a[SWING]*(1-kneel)+tremor-.103*strain;a[WRIST]=a[WRIST]*(1-kneel)+tremor+.045*pant
     for(let i=0;i<4;i++){
       const k=LEG+5*i,front=i<2,right=i%2
       if(!front&&!fall)continue
       const begin=front?(fall?.16:.04)+right*(fall?.427:.243):1.23+right*.32
       const step=front&&folded?1:clip((f-begin)/(front?(fall?.61:.384):.581))
       a[k]=mix(feet[i],front?(right?3.22:3.67):(right?-1.81:-1.32),ease(step))
       a[k+1]=(front?.402:.346)*sin(PI*step)**2
       a[k+2]=a[k+1]*.83
       if(!front)a[k+3]=mix(folded?(right?.27:-.36):a[k+3],right?-1.03:-1.19,settle)
     }
     if(!fall){
       a[LEG+13]=mix(a[LEG+13],-.36,kneel)
       a[LEG+18]=mix(a[LEG+18],.27,kneel)
     }
   }
   hunt(s,t,p,aim,breath,shift)
   if(mode==='open')stunned(s,t,a)
 }
 // Acceleration at each attachment, measured before rendering. Absolute angles
 // travel down the chains, so a change of parent pitch doesn't whip every tip.
 const q=new Float64Array(28),v=new Float64Array(28),last=q.slice(),r=q.slice()
 const fromFlow=q.slice(),breezeNow=new Float64Array(3),fromBreeze=breezeNow.slice()
 let sweepCut=false
 const rootY=new Float64Array(6),rootV=rootY.slice(),acc=rootY.slice()
 function accel(i,y,reset){
   const vel=reset?0:(y-rootY[i])/H
   acc[i]=reset?0:mix(acc[i],max(-100,min(100,(vel-rootV[i])/H)),.18)
   rootV[i]=vel;rootY[i]=y
 }
 function spring(i,goal,k,reset){
   last[i]=q[i]
   if(reset){last[i]=q[i]=goal;v[i]=0;return}
   v[i]+=(k*k*(goal-q[i])-1.64*k*v[i])*H
   q[i]+=H*v[i]
 }
 function flow(reset){
   const w=time+seed,p=x[P],b=p+x[B],run=x[RUN],low=x[LOW],life=x[ALIVE]
   const y=x[Y]+base.y*cos(p)-base.z*sin(p)
   const throat=mix(.55*x[LEAN]+.45*x[NOD]+.455*x[OPEN],(x[NOD]-x[LEAN])*.45,clip(x[LIFT]))
   const skullY=y+1.91*cos(x[LEAN])+.575*cos(throat)
   const skullZ=x[Z]+base.y*sin(p)+base.z*cos(p)+1.91*sin(x[LEAN])*cos(mix(.176-.036*x[OPEN],-1.86+.422*x[BRACE],clip(x[LIFT])))+.575*sin(throat)
   const offset=.25*sin(x[NOD]),nc=cos(x[NOD])
   accel(0,skullY+.981*nc+offset,reset)
   accel(3,skullY+.713*nc+offset,reset)
   accel(4,skullY+.319*nc+offset,reset)
   accel(5,skullZ+(.713*sin(x[NOD])-.25*nc)*cos(x[LOOK]),reset)
   accel(1,x[Y]+.46*cos(p)+2.21*sin(p)-.1*cos(b)+2.52*sin(b),reset)
   accel(2,x[Y]+1.1*cos(p)-.16*sin(p),reset)
   for(let i=0;i<7;i++){
     const hair=i<3,tail=i===3,count=i<4?4:2,k=i*4
     const wind=life*(.088*sin(3.43*w-.53*i)+.042*sin(5.5*w-i*.84))
     const inert=hair?acc[i===0?0:i+2]-.23*acc[5]:acc[tail?1:2]
     const down=x[DOWN],walk=x[WALK]
     const breeze=life*(.031*sin(2.12*w-.93*i)+.157*ramp(sin(1.63*w-.81*i),.47,1))
     const flight=clip(run+.46*walk),rest=1-flight
     let prior=0
     for(let j=0;j<count;j++){
       const h=k+j
       let shape,force,rate
       if(hair){
         const hang=mix(drape[h],mix(foldedDrape[h],proneDrape[h],down),low)
         const lift=x[CAST]+.25*x[FLINCH]
         shape=mix(hang,.191+.041*i,flight)+lift*(.54+.082*j)+(j===0?.12+.132*i:j===1?.06:-.19)*x[LIFT]
         force=j?life*.061*sin(w*(4.05-1.6*rest)-i*.77-j*1.2):
          mix(breeze,wind,run)-(.0022+.0021*run)*inert
         // Tip momentum after braking pulls the fold briefly toward the neck.
         force+=(i===1?.069:.037)*j*x[SIGH]
         if(!reset&&start[RUN]>.5&&age<1.23)
           force+=start[RUN]*(1-run)*beat(age,.24,.63+.064*i,1.23)*(j<2?-.149:.068)
         rate=mix(10.4-1.12*i,19-i,run)-j*.9
       }else if(tail){
         shape=mix(.052+.085*x[ELBOW]+.36*run+.12*low+.18*down,j===0?.84:j===1?.73:j===2?.16:-1.17,x[COIL])
         force=j?life*.061*sin(w*4.05-i*.77-j*1.2):wind-.006*inert
         force*=1-.88*x[COIL]
         rate=12+run*3-j*.9+26*x[COIL]
       }else{
         shape=mix(i===6?.026:-.329-.094*j,.196,flight)+low*(i===6?.29-.317*down:.39-.153*down)
         if(i===6)shape=mix(shape,p-.02,clip(low+x[REAR]+.7*x[ARCH])*(1-run))
         force=j?life*.061*sin(w*3.1-i*.77-j*1.2):wind*(.42+.58*run)-.004*inert
         shape+=.265*x[DIP]+x[THRUST]*(i===6?.47:.87)
         rate=14+run*7-j*.9
       }
       spring(h,shape+force+(j?(q[h-1]-prior)*(hair?.77:.96):0),rate,reset)
       prior=shape
     }
   }
   spring(26,.29*life*sin(w*2.1)+.08*sin(w*3)*life,7,reset)
   spring(27,q[26],6,reset)
 }
 function tick(s,t,run,aim,reset){
   plan(s,t,run,aim)
   for(let i=0;i<N;i++){
     prev[i]=x[i]
     // The pin must be gone before the bow clears the cheek.
     let duration=blend
     if(i===WASH&&start[WASH]>.1)duration=max(blend,.345)
     if(i===GROW)duration=min(.145,blend)
     if(mode==='dread'&&(i===NOD||i===LOOK))duration=.077
     if((i===STRING||i===NOCK)&&mode==='loose')duration=.012
     if(i===AIM){
       if(mode!=='loose'&&start[GROW]>.55)duration=.081
       if(mode==='loose'&&changingAim)duration=.22
     }
     if(i>RAKE){
       if(!start[RAKE])start[i]=target[i]
       if(!target[RAKE])target[i]=start[i]
     }
     const u=reset?1:clip(age/duration)
     if(i>=TWIST&&i<=RZ&&start[POSE]===0&&target[POSE])start[i]=target[i]
     if(i>=TWIST&&i<=RZ&&!target[POSE])target[i]=start[i]
     x[i]=u>=1?target[i]:mix(start[i]+speed[i]*age*(1-u)**2,target[i],ease(u))
     if(reset)prev[i]=x[i]
   }
   if(replant&&age<blend){
     const u=age/blend
     for(let k=LEG;k<NOCK;k+=5){
       const lift=sin(PI*u)**2
       x[k+1]=max(0,x[k+1])+.378*lift
       if(launch)x[k]-=(run-run0Launch)*(1-ease(u))
     }
   }
   if(!reset&&age<blend){
     const u=age/blend
     if(start[CALL]>.5){
       const lunge=start[CALL]*beat(u,0,.64,1)
       x[LEAN]+=.61*lunge;x[NOD]+=.64*lunge;x[Z]+=.4*lunge;x[Y]-=.28*lunge
     }
     if(!replant&&mode!=='loose'&&mode!=='draw'&&mode!=='bigLoose'&&start[BRACE]>.08){
       for(let k=LEG;k<LEG+10;k+=5)x[k+1]+=.31*sin(PI*u)**2
     }
   }
   flow(reset||countering||mode==='sweepWarn')
   if(!reset&&(mode==='sweepWarn'||countering&&sweepCut)&&age<blend){
     const u=ease(age/blend)
     for(let i=0;i<q.length;i++)q[i]=mix(fromFlow[i],q[i],u)
   }
 }
 const mask=joint('mask'),maskPoint=V()
 const euler=new T.Euler(),localQ=Q(),tmp=Q(),chest=Q(),skull=Q()
 const turn=(q,x,y=0,z=0)=>q.setFromEuler(euler.set(x,y,z,'YXZ'))
 const local=(j,parent,world)=>j.quaternion.copy(localQ.copy(parent).invert().multiply(world))
 function leg(i){
   const {a,b,c,d,l,m,alpha,beta,f}=legs[i],k=LEG+5*i
   const pitch=out[P],bend=pitch+out[B],hock=out[k+3]
   const y=out[Y]+(f?.12*cos(pitch)-.58*sin(pitch):.46*cos(pitch)+2.21*sin(pitch)-.15*cos(bend)+2.04*sin(bend))
   const z=out[Z]+(f?.12*sin(pitch)+.58*cos(pitch):.46*sin(pitch)-2.21*cos(pitch)-.15*sin(bend)-2.04*cos(bend))
   const height=y-floorY-max(0,out[k+1])-(f?0:1.126*cos(hock)+.361*sin(hock))
   const side=out[SWAY],u=side?sqrt(height*height+side*side):height
   const w=out[k]-z+(f?0:1.126*sin(hock)-.361*cos(hock))
   const raw=max(.001,sqrt(u*u+w*w)),dir=atan2(w,u),sign=f?1:-1
   const soft=.26*ramp(out[k+1],0,.56),excess=raw-l-m+soft
   const dist=soft>0&&excess>0?l+m-soft*soft/(soft+excess):raw
   const first=alpha-dir+sign*acos(max(-1,min(1,(l*l+dist*dist-m*m)/(2*l*dist))))
   const second=beta-dir-sign*acos(max(-1,min(1,(m*m+dist*dist-l*l)/(2*m*dist))))
   a.rotation.set(first-(f?pitch:bend),0,0)
   if(!f)c.rotation.set(hock-second,0,0)
   d.rotation.set(out[k+2]-(f?second:hock),0,0)
   if(side){
     // Tilt the solved two-link plane, then undo it before the planted end.
     const tilt=-atan2(side,height),parent=f?pitch:bend
     a.quaternion.premultiply(turn(tmp,0,0,tilt).premultiply(turn(localQ,-parent)).multiply(turn(localQ,parent)))
     const end=f?d:c
     end.quaternion.premultiply(turn(tmp,0,0,-tilt).premultiply(turn(localQ,-second)).multiply(turn(localQ,second)))
   }
   if(out[k+4])a.quaternion.premultiply(turn(tmp,0,0,out[k+4]).premultiply(turn(localQ,f?-pitch:-bend)).multiply(turn(localQ,f?pitch:bend)))
   b.rotation.set(second-first,0,0)
 }
 // Elbow plane solve, then blend the two directions along a forward arc.
 const dir=V(),pole=V(),A=V(),Bv=V(),C=V(),D=V(),anchor=V(),origin=V(),goal=V()
 const piles=[J.rake0,J.rake1,J.rake2]
 for(const pile of piles)if(pile)pile.visible=false
 const rakeGrip=V(),stave=Q(),restY=gardenBow.position.y
 const upper=Q(),lower=Q(),palm=Q(),grip=V(),nock=V(),straight=V()
 function solve(arm,delta,px,py,pz,a,b){
   const d=max(.001,delta.length()),l=arm.l,m=arm.m
   dir.copy(delta).multiplyScalar(1/d)
   const along=(l*l+d*d-m*m)/(2*d)
   pole.set(px,py,pz).addScaledVector(dir,-(px*dir.x+py*dir.y+pz*dir.z)).normalize()
   a.copy(dir).multiplyScalar(along).addScaledVector(pole,sqrt(max(0,l*l-along*along)))
   b.subVectors(delta,a).normalize()
   a.normalize()
 }
 function upperBody(){
   const a=out,up=clip(a[LIFT]),open=a[OPEN],run=a[RUN],low=a[LOW],wide=a[WIDE],kick=a[KICK],aim=a[AIM]
   const coil=a[COIL],rear=a[REAR],call=a[CALL]
   const yaw=mix(.176-.036*open,-1.86+.422*a[BRACE],up)
   const pose=clip(a[POSE])
   turn(chest,a[LEAN],yaw)
   if(pose)chest.slerp(tmp.setFromEuler(euler.set(a[LEAN],a[TWIST],0,'XYZ')),pose)
   const weight=clip(a[RAKE]),swing=a[DRIVE],past=a[FOLLOW],wind=a[WIND]
   if(weight){
     chest.slerp(tmp.setFromEuler(euler.set(a[LEAN],1.65*wind-2.16*swing-.54*past,0,'XYZ')),weight)
     const flank=a[FLANK],tilt=.93*wind-.36*(1-wind)-1.72*swing-.52*past
     turn(stave,tilt,flank*.67*swing*(1-past))
     const back=wind*(1-swing),set=a[SET]*back
     rakeGrip.set(mix(1.13,-flank*1.35,wind)*(1-past)-flank*.46*sin(PI*swing),
       4.11-.13*wind-.05*swing+.91*past+.42*beat(swing,0,.19,.59)+.22*beat(swing,.37,.7,.95)+.11*swing+.37*beat(wind,0,.66,.97),
       2.4-3.98*wind-.48*set+4.81*swing+1.87*past)
   }
   local(torso,body.quaternion,chest)
   turn(tmp,mix(.55*a[LEAN]+.45*a[NOD]+.455*open,(a[NOD]-a[LEAN])*.45,up),mix(yaw,-.78,up))
   if(pose)tmp.slerp(turn(localQ,.48*a[LEAN]+.52*a[NOD]-.72*a[ELBOW]-.642*rear,-.18),pose)
   local(neck,chest,tmp)
   turn(skull,a[NOD],a[LOOK],a[ROLL])
   local(head,tmp,skull)
   anchor.copy(base).applyQuaternion(body.quaternion).add(body.position)
   // Keep the entire chain together. Correct the chest anchor before
   // solving either hand or the four road contacts, never the mask bone.
   if(countering&&mode==='open'&&age>.18){
     const u=garden?ramp(age,0,.6):0,lock=ramp(age,.18,.3)
     const yaw=garden?1.42:PI/2-.34, facing=garden?-1:side
     maskPoint.copy(mask.position).applyQuaternion(skull)
       .add(A.copy(head.position).applyQuaternion(tmp))
       .add(A.copy(neck.position).applyQuaternion(chest)).add(anchor)
     const at=maskPoint.z*sin(yaw)+facing*maskPoint.x*cos(yaw)
     const dz=((garden?1.7+2.65*u:3.5)-at)*lock/sin(yaw)
     const dy=((garden?7.25-2*u:6.5)-maskPoint.y)*lock
     body.position.y=a[Y]+=dy;body.position.z=a[Z]+=dz
     anchor.y+=dy;anchor.z+=dz
   }
   const sn=sin(aim),cs=cos(aim),draw=clip(a[PULL]),snap=a[SNAP]
   grip.set(-1.31,2.875+.92*sn+.636*a[ARCH],1.32+.92*cs+.18*a[ARCH]).add(anchor)
   const depth=.94+1.268*draw+.365*snap
   nock.copy(grip);nock.x-=.315*(draw>.065?1:.86+.14*ramp(draw,0,.065));nock.y-=depth*sn+.82*a[ARCH];nock.z-=depth*cs
   for(let i=0;i<2;i++){
     const arm=arms[i],left=i===0
     origin.copy(arm.shoulder).applyQuaternion(chest).add(anchor)
     if(left){
       goal.set(1.23+.46*wide+.15*open-.73*run-.02*low-.512*a[DOWN],-2.166+2.39*wide-.458*open+.48*open*(1-open)*4-2.85*open*wide+1.656*run-.04*low,1.078+1.431*wide-2.142*open+1.892*run+.66*low-.91*a[DOWN]+a[SWING]*(1-.72*open))
       goal.x+=.38*coil-.66*call
       goal.y+=.63*coil+.24*call+1.58*rear
       goal.z-=1.29*coil-1.24*rear-.42*call
       // Support the load on the lowest antler, following the lower
       // envelope of the bow's tips in the plane of the stave.
       const tilt=mix(-.651-.929*coil-.74*rear+.39*call+1.262*wide-.32*open-.71*kick+.838*run+1.48*low+.742*a[DOWN]+a[WRIST]*(1-.87*open),-aim,up)
       const c=abs(cos(tilt)),s=sin(tilt)
       const support=max(3.74*c-.983*s,3.32*c-1.05*s,3.663*c+.189*s,3.147*c+.641*s,2.593*c+.924*s)
       const y=support+.014+.173*up+.22*open*up+.097*open-origin.y
       goal.y=mix(max(y,goal.y),y,ramp(low,.61,1))
       solve(arm,goal,1,-.25,.04,A,Bv)
       solve(arm,goal.subVectors(grip,origin),.66+1.4*a[FLUTTER],-1,.89,C,D)
       turn(palm,tilt,(-.157+.417*wide-.507*open+.236*run+.537*low)*(1-up),(.056-.25*open-.714*wide)*(1-up)*(1-low))
     }else{
       goal.set(-.503-1.42*wide,-1.38+1.093*wide-.056*low,.503+.64*wide-.313*open-.749*low-a[SWING])
       goal.z-=3.81*call;goal.y-=.318*call;goal.x+=.42*call
       solve(arm,goal,-.279-2.7*call,.044-.6*call,-1+.55*call,A,Bv)
       solve(arm,goal.subVectors(nock,origin),-.62,.39-.76*a[BRACE]-.96*a[ARCH],-1-2.37*a[BRACE],C,D)
       turn(palm,mix(.024,-aim,up))
     }
     A.lerp(C,up).normalize()
     Bv.lerp(D,up)
     if(left)Bv.z+=2.4*up*(1-up)
     Bv.normalize()
     if(pose){
       const k=left?GX:RX, f=a[k],z=a[k+2]
       goal.set(.15022547*f*-1+.98865176*z,a[k+1],.98865176*f+.15022547*z).sub(origin)
       if(guarding){
         const yaw=PI/2-.34
         goal.set(side*cos(yaw)*f-side*sin(yaw)*z,a[k+1],sin(yaw)*f+cos(yaw)*z).sub(origin)
       }
       // A dangling arm eases into full extension. Hitting a hard
       // reach limit here would snap the elbow straight in one frame.
       if(a[DAZE]){
         const d=goal.length(),soft=.24*a[DAZE],ex=d-arm.l-arm.m+soft
         if(ex>0)goal.multiplyScalar(1-ex*ex/((soft+ex)*d))
       }
       if(left){
         const tuck=guarding&&side>0?a[DAZE]:0
         solve(arm,goal,1,-.77+.47*tuck,-.27-.13*tuck,C,D)
       }
       else solve(arm,goal,.36,-.21+1.43*a[ELBOW],-1,C,D)
       A.lerp(C,pose).normalize();Bv.lerp(D,pose).normalize()
       if(guarding&&left)palm.slerp(turn(tmp,a[WRIST],-.19,side*.12),pose)
       else if(garden&&mode==='open'&&left)palm.slerp(turn(tmp,-.08-1.3*a[WRIST],.03+.81*a[WRIST]),pose)
       else palm.slerp(turn(tmp,left?-.08:.19,left?.03:.91),pose)
     }
     if(weight){
       goal.copy(rakeGrip)
       if(!left)goal.add(dir.set(0,.84,0).applyQuaternion(stave))
       solve(arm,goal.sub(origin),left?1:-1,-.38,left?-.76:.51,C,D)
       A.lerp(C,weight).normalize();Bv.lerp(D,weight).normalize()
       palm.slerp(stave,weight)
     }
     if(tucked){
       if(left){
         goal.set(1.63,1.07+.37*(1-dream.grip)+.71*dream.catch+.32*dream.grip+3.09*haul,3.54+.62*haul-.4*dream.catch-.22*dream.grip).sub(origin)
         solve(arm,goal,1,-.38,-.83,C,D)
         palm.slerp(turn(tmp,1.57-.32*dream.catch-.14*dream.grip-.84*haul,-.14),tucked)
       }else{
         goal.set(-.82,.78+3.5*haul,3.65-1.42*haul).sub(origin)
         solve(arm,goal,-1,-.62,-.54,C,D)
       }
       A.lerp(C,tucked).normalize();Bv.lerp(D,tucked).normalize()
     }
     upper.setFromUnitVectors(arm.d,A)
     lower.setFromUnitVectors(arm.e,Bv)
     // Use the outside of the elbow as the reference for the raised arm.
     // The old shortest arc has a pole directly on the way to the string.
     if(!left&&pose){
       dir.set(0,0,-1)
       upper.slerp(tmp.setFromUnitVectors(dir,A).multiply(localQ.setFromUnitVectors(arm.d,dir)),pose)
       dir.set(0,0,1)
       lower.slerp(tmp.setFromUnitVectors(dir,Bv).multiply(localQ.setFromUnitVectors(arm.e,dir)),pose)
     }
     local(arm.u,chest,upper)
     local(arm.v,upper,lower)
     local(arm.w,lower,palm)
   }
   const stow=garden?1:clip(a[HUNT])
   // The stave is parented to her palm. Rest it below the loose glove
   // until the second strike closes the space between them.
   // Slip the stave back through her hands as the lower limb passes
   // vertical, then check its return before the tines touch down again.
   gardenBow.position.y=restY-weight*(2.62*wind**3*(1-swing)**3+.59*swing**4-.1*past)
      +.45*swing*weight*(1-weight)*4
   if(piles[0]){
     // Project the working end onto the road. The last leaves arrive
     // after her hands stop moving, then all three rows go out together.
     for(let i=0;i<3;i++){
       const pile=piles[i],size=mode==='sweepWarn'?ramp(time,.24+.11*i,.49+.15*i):0
       pile.visible=size>0
       if(!pile.visible)continue
       const drag=(1-size)*(2.6+i*.49),trail=swing*(.29+i*.42)
       pile.position.set(0,-3.45+gardenBow.position.y,-.33).applyQuaternion(stave).add(rakeGrip)
       pile.position.z+=drag-trail+.42*(i-1)
       pile.position.y=.21+.23*i*size+.46*sin(PI*size)+.16*swing
       pile.scale.set(1,1.32*size,1.13*size)
     }
   }
   gardenBow.position.z=restBow+(tucked?.37*(1-dream.grip):0)
   gardenBow.scale.copy(oldScale).multiplyScalar(max(.0001,1-stow))
   arrow.scale.copy(arrowScale).multiplyScalar(max(.0001,1-stow))
   if(!garden)grow(a[GROW],aim)
   for(let i=0;i<2;i++){
     const j=strings[i],sign=i?1:-1
     dir.set(-.315*a[NOCK],sign*3.32,-1.268*a[STRING])
     j.scale.y=dir.length()/3.32
     j.quaternion.setFromUnitVectors(straight.set(0,sign,0),dir.normalize())
   }
 }
 // Lower contour samples of the sculpted locks, in each pivot's YZ plane.
 // Project along the hound's two back slopes. A correction at the crown
 // preserves the curvature without a hinge at the point of contact.
 const contour=[-.58,1.59,-1.33,1.58,-.63,1.59,-.13,1.30,
   -.92,1.51,-1.31,1.56,-.58,1.48,-.30,2.16,
   -.98,1.53,-1.05,1.6,-.60,1.5,-.55,2.09]
 function drapeLock(i,yaw){
   const group=trains[i],k=4*i,p=out[P],bend=p+out[B],c=cos(yaw),s=sin(yaw)
   A.copy(neck.position).applyQuaternion(chest).add(anchor)
   Bv.copy(head.position).applyQuaternion(neck.quaternion).applyQuaternion(chest)
   A.add(Bv).add(Bv.copy(group[0].position).applyQuaternion(skull))
   const low=clip(out[LOW]),up=clip(out[LIFT]),side=i===1?ramp(low,.64,.88):0
   // Leave a channel for the drawing elbow and raised shoulder caps.
   const cross=ramp(up,.01,.267)*(1-ramp(up,.8,1))
   r[k]=max(r[k],mix(-.58,.121+.174*i,cross),mix(-.58,-.16+.305*i,ramp(up,.62,.97)))
   if(i===0)r[k]=max(r[k],mix(-.58,.115,out[OPEN]))
   if(i===1){
     const rise=out[DOWN]*(1-out[DOWN])*ramp(out[NOD],.63,.88)
     r[k]=max(r[k],mix(-.35,.445,ramp(low,.2,.9))+.01*out[DOWN]+.31*rise+.25*ramp(rise,0,.058)+.46*out[OPEN]*out[DOWN])
     r[k+1]=max(r[k+1],-.66+rise*1.6+.12*ramp(rise,0,.03))
     r[k+2]=max(r[k+2],mix(-.45,-1.15,side))
     r[k+3]=max(r[k+3],mix(-.31,-1.09,side))
   }
   if(i===2)r[k]=max(r[k],mix(-.58,.59,cross))
   if(i===1)r[k]=max(r[k],mix(-.58,.368,cross),mix(-.58,.236,ramp(up,.52,.9)))
   if(i===2)r[k+1]=max(r[k+1],min(.345,mix(-.48,.094,cross)+(1.25*low+.48*out[OPEN])*up))
   r[k+1]=max(r[k+1],r[k]-.53-.63*side)
   const hinge=out[Z]+.46*sin(p)-2.21*cos(p)
   const top=out[Y]+.46*cos(p)+2.21*sin(p)+.81
   const slope=sin(bend)/max(.7,cos(bend))
   for(let pass=0;pass<2;pass++){
     let y=A.y,z=A.z,raise=0
     for(let j=0;j<4;j++){
       const h=k+j,a=cos(r[h]),b=sin(r[h]),dy=contour[2*h],d=contour[2*h+1]
       const sampleZ=z+c*(dy*b-d*a)
       const dz=hinge-sampleZ
       const back=top+(dz>0?min(2.55,dz)*slope:dz*sin(p))
       const limit=mix(back,.034,side)
       const margin=y+dy*a+d*b-limit
       const lever=max(.92,(A.z-sampleZ)/c)
       raise=max(raise,-margin/lever)
       if(j<3){
         const v=group[j+1].position
         y+=v.y*a-v.z*b
         z+=(v.y*b+v.z*a)*c-v.x*s
       }
     }
     if(raise<=0)break
     for(let j=0;j<4;j++)r[k+j]+=raise
   }
 }
 // A fractional frame straddles the last tick and a provisional next
 // tick. Never commit that prediction to the chain's integration state.
 const buffers=[x,prev,q,v,last,rootY,rootV,acc],backup=buffers.map(a=>a.slice())
 // At a cut the two IK planes can be on opposite sides of the limb.
 // Limit the angular travel on a fixed clock, including when a frame is skipped.
 const tracked=[...arms.flatMap(o=>[o.u,o.v,o.w]),...legs.flatMap(o=>[o.a,o.b,o.c,o.d]),torso,neck,head]
 const reference=tracked.map(j=>j.quaternion.clone())
 let limiting=false
 function bound(elapsed,commit){
   for(let i=0;i<tracked.length;i++){
     const a=reference[i],b=tracked[i].quaternion
     if(elapsed===0)b.copy(a)
     else if(elapsed>0&&abs(a.dot(b))<cos(8.33*elapsed))b.rotateTowards(a,max(0,a.angleTo(b)-16.66*elapsed))
     if(commit)a.copy(b)
   }
 }
 // Start each sample at frame zero of idle. Lay the sleeping channels
 // over it, releasing each chain in its own time. No spring history.
 let tucked=0, dream, haul
 function sleep(d,t){
   dream=d;haul=ramp(t,.29,1.02)
   const brace=ramp(t,0,.07)*(1-ramp(t,.18,.31)), eyes=ramp(t,.18,.37)
   const chestUp=ramp(t,.35,.92), hips=ramp(t,.66,1.14)
   const arch=beat(t,.66,.97,1.32), shake=beat(t,.89,1.1,1.39)*sin(26*(t-.97))
   const rise=ramp(t,.27,.87), mantle=1-ramp(t,.43,1.25)
   const span=ramp(t,.91,1.49)*(1-ramp(t,2.01,2.56))
   const draw=ramp(t,1.27,1.81)*(1-ramp(t,1.95,2.29))
   const sight=beat(t,.39,.62,1.29)
   tucked=1-ramp(t,.69,1.19)
   out[Y]=mix(d.y,out[Y],chestUp)-.105*brace+.145*arch+.09*shake-.127*draw
   out[Z]=mix(d.z,out[Z],chestUp)-.17*arch+.147*draw
   out[P]=mix(d.pitch,out[P],chestUp)-.437*(chestUp-hips)-.043*shake
   out[B]=mix(.024,out[B],hips)+.088*(chestUp-hips)
   out[LEAN]=mix(d.lean,out[LEAN],rise)+.075*brace-.174*arch+.076*shake
   out[NOD]=mix(d.nod,out[NOD],eyes)+.14*brace-.37*sight+.09*shake
   out[LOOK]=mix(d.look,out[LOOK],rise)+.24*sight-.14*shake
   out[ROLL]=.16*shake
   out[LIFT]=span
   out[PULL]=out[STRING]=draw
   out[NOCK]=ramp(draw,0,.065)
   out[AIM]=.044*draw
   out[LEAN]*=1-span
   out[NOD]=mix(out[NOD],.036,span)
   out[LOOK]=mix(out[LOOK],.16,span)
   out[ALIVE]=1-mantle
   for(let i=0;i<4;i++){
     const k=LEG+5*i,start=i===0?.37:i===1?.49:i===2?.76:.87
     const plant=ramp(t,start,start+.39), paw=sin(PI*plant)**2
     const z=i===0?3.83+.18*d.toe:i===1?3.34:i===2?-1.37-4.12*d.paw:-1.82
     out[k]=mix(z,feet[i],plant)
     out[k+1]=(i?.31:.46)*paw+(i===2?.62*d.paw:0)
     out[k+2]=.29*paw+(i===2?.52*d.paw:0)
     if(i>1)out[k+3]=mix(i===2?-1.24+2.36*d.paw*d.paw:-1.12,out[k+3],ramp(t,start-.08,start+.41))
   }
   for(let j=0;j<4;j++){
     const tail=j===0?.22:j===1?.27:j===2?.15:-.51
     r[12+j]=mix(tail+.13*d.paw,r[12+j],ramp(t,.76+.05*j,1.45+.05*j))+.24*shake
   }
   r[26]=mix(.57,r[26],hips);r[27]=mix(.63,r[27],hips)
   for(let j=16;j<22;j++)r[j]=mix(j<20?.02:.04,r[j],chestUp)
 }
 function skeleton(){
   body.position.set(home.x+out[SWAY],out[Y],out[Z]);body.rotation.set(out[P],0,0);rump.rotation.x=out[B]
   upperBody()
   for(let i=0;i<4;i++)leg(i)
 }
 function render(s,t,run,aim,rate,angular){
   const f=carry/H
   if(f>1e-8){
     for(let i=0;i<buffers.length;i++)backup[i].set(buffers[i])
     time+=H;age+=H
     tick(s,t+H-carry,run+rate*(H-carry),aim+angular*(H-carry),false)
     for(let i=0;i<N;i++)out[i]=mix(prev[i],x[i],f)
     for(let i=0;i<28;i++)r[i]=mix(last[i],q[i],f)
     for(let i=0;i<buffers.length;i++)buffers[i].set(backup[i])
     time-=H;age-=H
   }else{out.set(x);r.set(q)}
   tucked=0
   if(s.sleep)sleep(s.sleep,s.up)
   skeleton()
   if(limiting)bound(carry,false)
   for(let i=0;i<7;i++){
     const group=trains[i],k=i*4
     if(i<3){
       let breeze=sin(2.6*(time+carry)-i*.7)
       if((sweepCut||mode==='sweepWarn')&&age<blend)breeze=mix(fromBreeze[i],breeze,ease(age/blend))
       breezeNow[i]=breeze
       let yaw=.045-(i===2?.21:.27)*out[LIFT]+.042*out[ALIVE]*breeze-(i===1?.6*out[LOW]:0)
       if(out[DAZE])for(let j=0;j<4;j++){
         const lag=time+carry-.053*j-.038*i
         const whip=beat(lag,2.02,2.27,2.59)
         r[k+j]+=out[DAZE]*(.13+.39*sin(4.68*lag-2.14)+whip*(.51+.43*sin(27*lag)))
       }
       drapeLock(i,yaw)
       if(s.sleep){
         const d=s.sleep,t=s.up
         yaw=mix(.03-.19*i-(i===2?.13:0),yaw,ramp(t,.42,1.08))
         for(let j=0;j<4;j++){
           const lag=t-.084*j-.046*i
           const toss=beat(lag,.29,.69,1.29), fall=beat(lag,.89,1.21,1.75)
           let rest=(j===0?-.2+.24*i:j===1?.16:j===2?.13:-.39)+.062*d.air+.16*d.stir
           if(i===2)rest+=j===0?.16-.33*d.slip:j===1?-.43-.19*d.slip:j===2?-.28:-.24
           r[k+j]=mix(rest,r[k+j],ramp(lag,.25,.93))+.45*toss-.17*fall
         }
       }
       // With the cheek low the hair streams just above the spine.
       const flatten=ramp(out[DIP],.34,.953)
       if(flatten)for(let j=0;j<4;j++){
         const line=j===0?-.09+.149*i:j===1?.257+.077*i:j===2?.191+.066*i:.02
         r[k+j]=mix(r[k+j],line+.032*sin(time*5.1-j*.84),flatten)
       }
       // The two outer locks slip over opposite shoulders as her head drops.
       const sweep=clip(out[WASH])
       const spill=clip(out[HANG]+sweep*(i===1?.54:1))*(i===0?0:1)
       if(spill){
         const side=i===1?1:-1
         for(let j=0;j<4;j++){
           const fall=j===0?-.22:j===1?-.71:j===2?-.87:-.19
           const swing=.063*sin(5.61*time-j*.61)*out[HANG]
           const pitch=mix(r[k+j],fall+swing+(j>1?.33:.11)*sweep,spill)
           const wind=mix(yaw,side*((j===0?1.13:j===1?1.98:j===2?2.46:2.56)+swing+.28*sweep),spill)
           turn(tmp,pitch,wind)
           local(group[j],j===0?skull:upper,tmp)
           upper.copy(tmp)
         }
         continue
       }
       local(group[0],skull,turn(tmp,r[k],yaw))
       if(i===1){
         // After clearing the shoulder the outer lock drops down the flank.
         const fold=ramp(out[LOW],.6,1)
         for(let j=1;j<4;j++){
           turn(upper,r[k+j-1],yaw+fold*(j===1?0:j===2?.2:.34))
           local(group[j],upper,turn(tmp,r[k+j],yaw+fold*(j===1?.2:j===2?.34:.42)))
         }
         continue
       }
     }
     else if((i===4||i===5)&&out[WASH]>0){
       // The side hems continue forward when the chest brakes.
       const sweep=(i===4?-1:1)*clip(out[WASH])
       turn(upper,r[k],1.93*sweep)
       local(group[0],turn(tmp,out[P]),upper)
       local(group[1],upper,turn(tmp,r[k+1],2.42*sweep))
       continue
     }
     else group[0].rotation.set(r[k]-out[P]-(i===3?out[B]:0),i===3?r[26]:0,0)
     for(let j=1;j<group.length;j++)group[j].rotation.set(r[k+j]-r[k+j-1],i===3?(r[27]-r[26])*.54:0,0)
   }
   // The road runs exactly along world X. Square the stride to the road
   // while the four feet leave the warning pose.
   if(garden&&out[RUN]){
     turn(tmp,0,(1.42-PI/2)*out[RUN])
     body.quaternion.premultiply(tmp)
     body.position.applyQuaternion(tmp)
   }
 }
 function reset(s){
   garden=!!s.garden
   side=s.side||s.face||-1
   countering=s.mode==='dread'||s.mode==='open'
   guarding=!garden&&countering
   primed=slam=launch=false;runOffset=0;start.fill(0)
   ready=true;resetLoose=true;folded=false;replant=false;mode=s.mode;age=1;carry=0;time=s.t||0;seed=((s.seed||0)*.618034%1)*tau
   run0=s.run||0;aim0=s.aim||0
   start.fill(0)
   lastT=time
   if(countering){age=time;start.fill(0);speed.fill(0)}
   sweepCut=false
   if(mode==='sweepWarn')blend=0
   if(mode==='sweep')time+=1.1
   tick(s,lastT,run0,aim0,true)
   if(mode==='sweepWarn'){start.set(x);speed.fill(0);fromFlow.set(q)}
   limiting=false
   render(s,lastT,run0,aim0,0,0)
   if(mode==='sweepWarn')fromBreeze.set(breezeNow)
   if(countering){
     x[Y]=out[Y];x[Z]=out[Z]
     prev.set(x);start.set(x)
   }
   bound(-1,true)
 }
 function update(dt,s){
   if(!ready||dt>.1||dt<0)return reset(s)
   garden=!!s.garden
   side=s.side||s.face||-1
   countering=s.mode==='dread'||s.mode==='open'
   const run=s.run||0,aim=s.aim??aim0,t=s.t||0
   const sweeping=s.mode==='sweepWarn'||s.mode==='sweep'
   if(mode!==s.mode||t<lastT-1e-6){
     sweepCut=countering&&(mode==='sweepWarn'||mode==='sweep')
     if(sweeping||sweepCut){
       fromFlow.set(q)
       fromBreeze.set(breezeNow)
     }
     for(let i=0;i<N;i++){
       start[i]=x[i]
       speed[i]=max(-30,min(30,(x[i]-prev[i])/H))
     }
     guarding=!garden&&(countering||mode==='open'||mode==='dread')
     primed=mode==='rainWarn'&&s.mode==='rain'&&x[ARCH]>.93
     slam=mode==='stompWarn'&&s.mode==='stomp'&&x[REAR]>.85
     launch=mode==='gallopWarn'&&s.mode==='gallop'&&x[COIL]>.8
     run0Launch=run0
     runOffset=launch?2.54-run0:0
     const release=(mode==='draw'&&s.mode==='loose'&&x[LIFT]>.999&&x[PULL]>.93||mode==='stompWarn'&&s.mode==='stomp'&&x[LEG+6]<.04)&&x[LOW]<.01&&x[RUN]<.01
     resetLoose=false
     changingAim=abs(start[AIM]-aim)>.24
     kneelTime=lastT
     folded=mode==='kneel'&&s.mode==='fallen'&&x[LOW]>.72
     replant=mode==='walk'||mode==='gallop'||s.mode==='walk'||s.mode==='gallop'||x[LOW]>.05&&!folded
     const quiet=mode==='roam'&&x[LEG+1]<.002&&abs(x[SWAY])<.08
     const warning=s.mode==='gallopWarn'||s.mode==='rainWarn'||s.mode==='stompWarn'||s.mode==='draw'||s.mode==='roar'
     const lowerArms=mode==='shake'&&s.mode==='roam'
     mode=s.mode;age=0
     blend=lowerArms?.5:mode==='bigLoose'&&start[ELBOW]>.99&&abs(start[RY]-3.77+.64*aim-.79*ramp(-aim,.31,.50))<.07?.046:warning&&quiet?.093:slam?landing:launch?.18:release?.069:mode==='open'?.236:mode==='hurt'?.195:.29
   }
   if(sweeping){
     // Read both modes directly, even on a zero-dt hit stop. Use the
     // incoming pose only on entry. The release key belongs to both clips.
     age=t;time=s.mode==='sweepWarn'?t:1.1+t;carry=0
     limiting=false
     blend=.18
     tick(s,t,run,aim,s.mode==='sweep')
     render(s,t,run,aim,0,0)
     prev.set(x);run0=run;aim0=aim;lastT=t
     return
   }
   if(countering){
     // No integration across a cut. Replay the interruption from its saved pose.
     blend=mode==='dread'?.178:sweepCut?.16:0
     limiting=replant=false
     age=time=t;carry=0
     tick(s,t,run,aim,!blend)
     render(s,t,run,aim,0,0)
     x[Y]=out[Y];x[Z]=out[Z]
     prev.set(x)
     run0=run;aim0=aim;lastT=t
     return
   }
   if(!limiting&&(garden||mode==='rise'||mode==='ram'||mode==='burst'||mode==='grow'||x[HUNT]>.001)){
     limiting=true;bound(-1,true)
   }
   carry+=dt
   while(carry>=H-1e-10){
     carry=max(0,carry-H);time+=H;age+=H
     const u=dt?1-carry/dt:1
     tick(s,max(0,t-carry),mix(run0,run,u),mix(aim0,aim,u),false)
     if(limiting){
       out.set(x);skeleton();bound(H,true)
     }
   }
   if(dt>0)render(s,t,run,aim,(run-run0)/dt,(aim-aim0)/dt)
   run0=run;aim0=aim;lastT=t
 }
 return {update,reset}
}
