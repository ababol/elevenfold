// The Last Hunt • actor space, +Z down the ride. Channels are absolute goals,
// including the four road contacts. Only after blending do we solve the legs.
const {min,max,sin,cos,acos,atan2,hypot,PI,floor,abs}=Math, tau=2*PI
const clip=x=>max(0,min(1,x)), frac=x=>x-floor(x), mix=(a,b,u)=>a+(b-a)*u
function ramp(x,a=0,b=1){x=clip((x-a)/(b-a));return x*x*(3-2*x)}
const tiny=.0001
export function hedges(u,i,out){
 const t=u*3.9,side=i%2?1:-1,far=i>1
 const a=t-.087*i,q=ramp(a,.34,far?1.82:1.54),fold=ramp(a,far?1.18:.93,far?2.46:1.98)
 const lift=sin(PI*q),shake=.09*sin(37*a)*ramp(a,0,.42)*(1-q)
 out.position.set(side*mix(far?20.15:13,far?1.84:3.64,q)+shake,
   mix(-.4,far?7.25:3.22,fold)+lift*(far?4.85:3.98)+shake,
   mix(-8.2,far?-1.15:.43,q)+lift*(far?-1.2:1.97))
 out.rotation.set(.16*lift,side*(.91*lift+.54*q),side*(.12+(.64*lift-.12*q))+shake*.26)
 out.scale.setScalar(max(tiny,1.1*(1-fold)))
}
const Y=0,Z=1,P=2,C=3,N=4,H=5,A=6,M=7,JAW=8,T=9,U=10,V=11,W=12,F=13,
 L=14,R=21,LOW=28,SWEEP=29,BREATH=30,RIPPLE=31,GROW=32,STEPS=33,
 LEG=34,COUNTER=46,DRAG=47,ROLL=48,DROP=49,ELAPSED=50,LEAN=51,HAUNCH=52,COUNT=53
function contactZ(i,run){
 const phase=frac(run/5.4-beats[i]+.4175)
 return stance[i]+5.4*(.3075-phase+ramp((phase-.615)/.385))
}
function padDepth(i,sn,cs){
 const d=i<2?max(.9955*cs+.1869*sn,1.0431*cs+.2796*sn,1.0487*cs+.4356*sn,.9693*cs+.4604*sn,.8432*cs+.1161*sn)
   :max(.9904*cs-.8356*sn,1.0431*cs-.7394*sn,1.0487*cs-.5834*sn,.8432*cs-.9029*sn,.5546*cs-.9652*sn,.1227*cs+.0595*sn)
 return d-(i%2?.117*sn:0)
}
const stance=[3.55,3.55,-4.13,-4.13],beats=[.5,0,.25,.75], dogBeat=[0,.085,.49,.575]
const arms=['L','R'],legs=['fore','hind']
function beam(p,k,x,y,z,b,c,t,g){
 p[k]=x;p[k+1]=y;p[k+2]=z;p[k+3]=b;p[k+4]=c;p[k+5]=t;p[k+6]=g
}
function stairs(p){
 p[Y]=-.29;p[P]=.028;p[N]=1.026;p[H]=-.674;p[A]=p[M]=0
 p[V]=-.234;p[W]=-.48;p[F]=-.14;p[LOW]=1
 beam(p,L,3.1,0,0,.62,-.56,-.25,0)
 beam(p,R,3.1,0,0,.62,-.56,-.95,0)
}
export function createMotion(THREE,J,kind){
 const dog=kind==='leafhound',nodes=[],bones=[],branches=[],ribs=[]
 const bladeAxis=new THREE.Vector3(.289,.504,-.814).normalize()
 const counter=new THREE.Quaternion(),turn=new THREE.Quaternion(),e=new THREE.Euler()
 function part(name){
   const o=J[name]||new THREE.Object3D()
   const b={o,rest:o.position.clone(),base:o.quaternion.clone(),prev:o.quaternion.clone()}
   nodes.push(b);return o
 }
 const body=part('body'),base=body.position.clone(),chest=part('chest')
 const neck=part('neck'),head=part('head'),jaw=part('jaw'),tail=part(dog?'tail':'tail1')
 const mask=dog?null:part('mask'),maskZ=mask?.position.z
 const brush=dog?null:part('tail2'),hair=dog?null:[part('mane1'),part('mane2'),part('mane3')]
 if(!dog)for(const s of arms){
   const a='antler'+s,b='steps'+s
   branches.push([part(a+1),part(a+2),part(a+3),part('tine'+s),
     part(b+1),part(b+2),part(b+3)])
   for(let j=1;j<=3;j++)ribs.push(part('rib'+s+j))
 }
 for(let i=0;i<4;i++){
   const k=legs[i>>1],s=arms[i%2],a=part(k+'Thigh'+s),b=part(k+'Shin'+s),c=dog?null:part(k+'Foot'+s)
   const d=b.position,h=c?.position,f=i<2
   const dy=dog?-.90:h.y,dz=dog?(f?.326:-.71)-(i%2?.117:0):h.z
   bones.push({a,b,c,rest:a.position.clone(),l:max(.001,hypot(d.y,d.z)),m:max(.001,hypot(dy,dz)),
     alpha:atan2(d.z,-d.y),beta:atan2(dz,-dy),dy,dz})
 }
 // Detach rigid groups in actor space. The three beam sections keep
 // their steps and the leg chains fold around the last planted toe.
 const debris=[],axisX=new THREE.Vector3(1,0,0),offset=new THREE.Vector3()
 function piece(o,parent,release,impact,fade,end,x,y,z,rx,ry,rz,side=0){
   const b={o,parent,release,impact,fade,end,x,y,z,side,full:1,leg:null,
     goal:new THREE.Quaternion().setFromEuler(e.set(rx,ry,rz,'YXZ')),
     pos:new THREE.Vector3(),q:new THREE.Quaternion(),scale:1}
   debris.push(b)
   return b
 }
 if(!dog){
   // Pivot heights are the negative support of the posed mesh on Y.
   // Split the back and breast into opposite lanes before she appears.
   const back=piece(body,null,.48,.965,1.055,1.7,-2.62,1.8,-6.25,-.05,-.88,1.49)
   const front=piece(chest,back,.45,.925,.99,1.51,-1.7,2.025,6.51,.12,.47,-1.47)
   const throat=piece(neck,front,.412,.863,.96,1.39,-1.26,1.724,6.04,1.23,.27,-.24)
   const skull=piece(head,throat,.395,.89,.98,1.41,-.54,2.29,10.22,.94,.37,-1.38)
   piece(jaw,skull,.32,.753,.85,1.16,1.1,.704,8.52,-.53,.42,.18)
   piece(mask,skull,.23,.728,.91,1.32,1.27,1.396,12.07,1.77,-.32,-.22)
   const lock=piece(hair[0],throat,.27,.754,.85,1.22,-1.4,2.28,7.56,-.23,.16,.18)
   const mid=piece(hair[1],lock,.32,.827,.93,1.3,-1.61,.816,5.28,.51,-.47,.29)
   piece(hair[2],mid,.35,.889,.97,1.39,-2.5,1.83,-2.19,-.3,.35,-.29)
   const rump=piece(tail,back,.59,1.034,1.15,1.61,-1.64,1.087,-8.51,-.79,-.08,.23)
   piece(brush,rump,.63,1.09,1.21,1.59,-1.1,.753,-10.07,-.46,.36,-1.22)
   piece(ribs[0],back,.56,.99,1.1,1.43,1.04,1.25,-5.7,.67,-.29,1.34)
   piece(ribs[1],back,.47,.928,1.01,1.39,.92,1.056,-3.3,.37,.38,1.41)
   piece(ribs[2],back,.38,.82,.92,1.26,1.3,1.415,5.38,-.31,-.36,1.29)
   piece(ribs[3],back,.605,1.05,1.17,1.48,-1.04,1.162,-6.4,-.6,.18,-1.38)
   piece(ribs[4],back,.515,.96,1.08,1.37,-1.31,1.018,-3.64,.42,-.22,-1.42)
   piece(ribs[5],back,.425,.87,.94,1.31,-1.44,1.364,4.27,.53,.39,-1.34)
   piece(branches[0][0],skull,0,.447,.69,1.08,.58,.315,5.06,0,0,0,1)
   piece(branches[1][0],skull,.079,.546,.788,1.19,-.7,.315,6.63,0,0,0,-1)
   for(let i=0;i<4;i++){
     const {a}=bones[i],f=i<2,d=[.44,.505,.596,.54][i],hit=d+.42
     const root=piece(a,f?front:back,d,hit,hit+.08,hit+.55,0,0,0,0,0,0)
     root.leg=i
   }
 }
 function buckle(b,u){
   const i=b.leg,{b:shin,c:foot}=bones[i],fore=i<2
   const first=2*atan2(b.q.x,b.q.w),last=first+shin.rotation.x
   const contact=offset.copy(foot.position).applyAxisAngle(axisX,last)
   const z=b.pos.z+b.full*(contact.z+offset.copy(shin.position).applyAxisAngle(axisX,first).z)
   const angle=mix(first,fore?1.245:-1.1,u),lower=mix(last,fore?-1.32:1.04,u)
   b.q.setFromAxisAngle(axisX,angle)
   shin.rotation.x=lower-angle;foot.rotation.x=-lower
   b.pos.set(b.pos.x+(i%2?-1:1)*1.04*u,.63*b.scale,z+(fore?3.29:-3.05)*ramp(u,.32,1))
   b.pos.addScaledVector(offset.copy(foot.position).applyAxisAngle(axisX,lower),-b.scale)
   b.pos.addScaledVector(offset.copy(shin.position).applyAxisAngle(axisX,angle),-b.scale)
 }
 function collapse(t,weight){
   // First record the intact skeleton, independent of the scene hierarchy.
   for(let i=0;i<debris.length;i++){
     const b=debris[i],parent=b.parent
     b.pos.copy(b.o.position);b.q.copy(b.o.quaternion)
     b.full=b.o.scale.x*(parent?parent.full:1)
     if(parent){
       b.pos.multiplyScalar(parent.full).applyQuaternion(parent.q).add(parent.pos)
       b.q.premultiply(parent.q)
     }
   }
   for(let i=0;i<debris.length;i++){
     const b=debris[i],u=clip((t-b.release)/(b.impact-b.release)),fall=u*u
     b.scale=b.full*max(tiny,1-weight*ramp(t,b.fade,b.end))
     if(!u)continue
     if(b.leg!==null){buckle(b,weight*ramp(u));continue}
     const rock=sin(PI*clip((t-b.impact)/(b.side?.19:.076)))
     if(b.side){
       // Roll the palm off its points. Let the brow hit, then pivot
       // once around the end lying on the road.
       const r=u*(.26+.74*u)
       b.q.slerp(counter.setFromEuler(e.set(3.48-.78*r,0,b.side*1.18*r,'ZXY')),weight)
       b.q.premultiply(turn.setFromAxisAngle(axisX,-.104*rock*weight))
     }else b.q.slerp(b.goal,ramp(u)*weight)
     const swing=ramp(u)*weight
     b.pos.x=mix(b.pos.x,b.x,swing)
     b.pos.y=mix(b.pos.y,b.scale*b.y,fall*weight)+(b.side?0:.095*rock*weight)
     b.pos.z=mix(b.pos.z,b.z,swing)
   }
   // Convert back, cancelling the inherited rotation and uniform scale.
   for(let i=0;i<debris.length;i++){
     const b=debris[i],o=b.o,parent=b.parent
     o.position.copy(b.pos);o.quaternion.copy(b.q)
     if(parent){
       turn.copy(parent.q).invert()
       o.position.sub(parent.pos).applyQuaternion(turn).multiplyScalar(1/parent.scale)
       o.quaternion.premultiply(turn)
     }
     o.scale.setScalar(b.scale/(parent?parent.scale:1))
   }
 }
 const buf=()=>new Float64Array(COUNT),p=buf(),x=buf(),start=buf(),v=buf(),speed=buf()
 let burstTime=0,restart=false,mode,lastLength,last,clock,seed,age,span,second,ready,walkWeight,oldRun,entryRun
 // Fold the spine backwards from the planted poll. Each hinge moves
 // the root by the opposite of the arc its child would have travelled.
 const hip=chest.position.clone(),breast=neck.position.clone(),throat=head.position.clone()
 function pin(link,rest,angle){
   const c=cos(rest)-cos(angle),s=sin(rest)-sin(angle)
   p[Y]+=link.y*c-link.z*s
   p[Z]+=link.z*c+link.y*s
 }
 function pulse(t,a,b,c){return ramp(t,a,b)*ramp(t,c,b)}
 function labour(t,left){
   const k=ramp(t,.45,.69)*ramp(left,.35,.72)
   if(!k)return
   const fold=pulse(t,.63,1.14,1.72),catchUp=pulse(t,1.03,1.3,1.54)
   const tug=ramp(t,2.12,2.84)*ramp(t,3.27,3.01)
   const sag=pulse(t,2.99,3.39,4.31),last=pulse(t,4.13,4.51,5.08)
   const wind=sin(4.49*t-.9),rock=sin(3.42*t-.63)
   const flank=k*(.48+.45*wind+.51*fold-.56*tug+.87*sag+.22*last)
   const fall=k*(.29*fold+.17*sag+.18*last-.045*wind-.056*tug)
   const angle=1.054-.26*flank,shoulder=.028+.16*flank-.11*k*tug
   p[P]-=fall;p[C]=shoulder-p[P];p[N]=angle-shoulder;p[H]=.38-angle
   pin(hip,.028,p[P]);pin(breast,.028,shoulder);pin(throat,1.054,angle)
   p[HAUNCH]=k*(.22*rock+.15*fold-.13*sag)
   p[LEG+6]+=k*(.59+1.93*fold-1.42*catchUp-1.4*tug+.76*sag)
   p[LEG+7]+=k*(1.24*catchUp+.56*pulse(t,.69,.94,1.12))
   p[LEG+8]+=.66*p[LEG+7]
   p[LEG+9]+=k*(-.63+.59*fold-1.88*tug+.88*sag)
   p[LEG+10]+=k*.81*pulse(t,3.03,3.28,3.54)
   p[LEG]-=k*(.49+1.19*tug);p[LEG+3]+=k*(.43+.91*sag)
   p[BREATH]+=k*(.126*wind+.19*tug)
   // Give the three locks absolute inclinations. Adding a travelling
   // wave at every hinge would drive the tips through the lowered back.
   const root=.89+.23*sin(4.49*t-1.67)+.13*tug
   const middle=.41+.28*sin(4.49*t-2.37)-.21*fold
   const end=.17+.42*sin(4.49*t-2.84)-.14*sag
   p[V]=mix(p[V],root-angle,k)
   p[W]=mix(p[W],middle-root,k)
   p[F]=mix(p[F],end-middle,k)
   const flick=pulse(t,1.37,1.56,1.92)+pulse(t,3.7,3.84,4.26)
   p[T]+=k*(-1.04+1.58*flick+.43*tug)
   p[U]+=k*(-.49+1.16*pulse(t,1.51,1.73,2.04)+1.4*pulse(t,3.81,4,4.4))
 }
 function stag(s,t,u,run){
   const w=clock*1.92+seed,b=sin(w),sw=sin(.63*w),step=tau*run/5.4
   const stride=mode==='dread'||mode==='open'?0:walkWeight,beat=cos(2*step-.48)*stride
   p[Y]=-.39+.054*b-.13*stride+.084*beat;p[P]=.034+.016*sw+.022*stride*sin(2*step)
   if(mode==='idle')p[Z]=.195*sin(.63*w-.8)
   p[N]=.196+.046*sin(w-.46)-.048*beat;p[H]=-.04+.028*sin(w-1.6)
   p[A]=.645+.059*sw;p[M]=.16;p[JAW]=.08+.035*b
   p[T]=.15+.16*sin(w-1)+.09*sin(4*w)*ramp(b,.5,.96);p[U]=.13*sin(w-1.9)
   p[V]=-.23+.045*sin(w-1);p[W]=.06*sin(w-1.65);p[F]=.08*sin(w-2.37)
   p[BREATH]=.046*b;p[RIPPLE]=.028*sin(w-1);p[GROW]=2.8
   beam(p,L,0,-.35,0,.034*sin(w-1),.044*sin(w-2),-.25,1)
   beam(p,R,.4,1.77,-.394,.028*sin(w-1.2),.043*sin(w-2.3),-.95,1)
   for(let i=0;i<4;i++){
     const k=LEG+3*i,ph=frac(run/5.4-beats[i]+.4175),swing=clip((ph-.615)/.385)
     const arc=sin(PI*swing)**2
     p[k]=contactZ(i,run)
     p[k+1]=stride*arc*(i<2?1.04:.79);p[k+2]=stride*arc*(.65-.52*swing)
   }
   if(mode==='idle'&&stride<1){
     // A long survey across the ride, a held wrist, then a soft placement.
     const rest=1-stride,cycle=frac((clock+.027*seed)/6.7)*6.7
     const turn=rest*ramp(cycle,.14,1.83)*(1-ramp(cycle,2.5,4.87))
     const watch=rest*ramp(cycle,.48,2.26)*(1-ramp(cycle,3.14,5.08))
     const paw=rest*ramp(cycle,.33,1.06)*(1-ramp(cycle,1.22,1.82))
     const flick=rest*sin(tau*clip((cycle-1.42)/.92))*sin(PI*clip((cycle-1.42)/.92))
     p[N]-=.215*turn;p[H]+=.154*watch;p[A]-=.48*turn
     p[L]+=.18*watch;p[R+1]-=.43*watch;p[R]+=.12*turn
     p[V]+=.15*watch;p[W]+=.087*turn
     p[Z]-=.29*paw;p[Y]+=.092*rest*b-.14*paw
     p[BREATH]+=.105*rest*b;p[RIPPLE]+=.036*rest*sin(w-.62)
     p[T]+=.39*flick;p[U]-=.28*flick
     p[LEG]+=.58*paw*paw;p[LEG+1]+=1.31*paw;p[LEG+2]+=.68*paw
   }
   if(mode==='dread'){
     const start=ramp(t,.025,.165),brace=ramp(u,.39,.98),jerk=start-brace
     p[Z]=-.54*jerk+.15*brace;p[Y]=-.38+.32*jerk+.24*brace;p[P]=.026-.071*jerk
     p[N]=.13-.41*jerk;p[H]=-.09-.095*jerk+.105*brace
     p[A]=.29-.18*jerk;p[M]=.12+.22*jerk
     p[JAW]=.22+.33*jerk;p[V]-=.2*jerk;p[W]+=.5*jerk
     p[L]+=.38*jerk;p[R]-=.22*jerk;p[R+1]-=.43*jerk
     p[L+6]=0
     for(let i=0;i<2;i++){
       const k=LEG+3*i,step=ramp(t,.04+.083*i,.285+.083*i)
       p[k]+=.64*(1-2*step);p[k+1]=1.06*sin(PI*step)
       p[k+2]=.56*sin(PI*step)
     }
   }else if(mode==='rise'){
     const a=ramp(t,1.24,2.26),shake=sin((t-2.18)*19)*sin(PI*clip((t-2.12)/.68))
     p[GROW]=t;p[N]+=.7*(1-a);p[H]-=.38*(1-a)
     p[A]=p[A]*a+.22*shake;p[Y]-=.24*shake
     for(let k=L;k<=R;k+=7){
       const f=1-ramp(t,k===L?1.49:1.61,k===L?2.13:2.22)
       p[k]+=.69*f;p[k+1]*=1-f;p[k+3]+=.95*f;p[k+4]-=1.42*(1-ramp(t,1.83,2.39))
       p[k+6]=ramp(t,2,2.4)
     }
     p[F]+=.22*shake;p[U]-=.27*shake
   }else if(mode==='tineWarn'||mode==='tine'){
     const warn=mode==='tineWarn',again=!warn&&s.left>0
     const d=warn?t-s.length:t,shot=ramp(d-(warn||!second?.003:0),-.104,.12),back=again?ramp(t,.12,.43):0
     const next=again?ramp(t-.55,-.104,.12):0
     const pull=warn?ramp(u,.04,.68):1,drive=shot-back+next,load=pull-drive
     const settle=warn||again?1:1-ramp(t,.16,.59)
     p[P]+=settle*(-.066*pull+.109*drive)
     p[N]+=settle*(-.47*pull+.87*drive);p[H]+=settle*(-.18*pull+.29*drive)
     p[A]+=settle*(-.42*pull+.39*drive);p[M]-=.11*load*settle
     p[L]+=.61*load*settle;p[R]+=.12*load*settle
     p[L+1]+=.31*load*settle;p[R+1]-=.43*load*settle
     p[JAW]+=.21*drive*settle;p[V]-=.12*drive*settle
     p[L]+=.16*load*load*settle*(1-ramp(d,-.215,-.105))
     p[W]+=.22*sin(PI*clip((d+.03)/.32));p[F]+=.27*sin(PI*clip((d-.04)/.39))
     if(!warn){p[L+6]=again?0:ramp(t,.29,.67);if(second)p[R+6]=ramp(t,.34,.72)}
   }else if(mode==='open'||mode==='burst'){
     stairs(p)
     const hit=sin(23*(t-.39))*sin(PI*clip((t-.39)/.73))
     p[STEPS]=mode==='burst'?1:clip((t-.424)/.026)
     p[JAW]=.17+.052*b+.12*hit;p[RIPPLE]+=.092*hit;p[U]-=.31*hit
     p[V]+=.031*b-.13*hit;p[W]+=.044*sw+.22*hit;p[F]+=.085*b+.16*sin(16*t)*ramp(t,1.3,.52)
     // The poll takes the blow first. The crown trails the neck and
     // continues falling after the mask has reached the shootable height.
     if(mode==='open'&&t<.45&&s.struck){
       const d=s.impact??-1,up=s.rise||0,shock=1-ramp(t,.048,.3)
       const rack=1-ramp(t,.088,.431),lash=sin(PI*rack)
       p[Z]=.7*d*shock;p[P]-=.11*shock;p[Y]+=(.34+.23*up)*shock
       p[N]=mix(p[N],.42*d,shock);p[H]=mix(p[H],-.13-.25*up,shock)
       p[A]=.31*d*shock;p[JAW]+=.47*shock
       p[V]+=.64*shock;p[W]+=.53*shock;p[F]+=.78*shock
       p[L]=mix(p[L],.52,rack);p[R]=mix(p[R],.08,rack)
       p[L+1]=-.5*rack;p[R+1]=1.39*rack;p[R+2]=-.34*rack
       for(let i=0;i<2;i++){
         const k=i?R:L
         p[k+3]-=.53*rack+.44*lash;p[k+4]+=.53*rack-.28*lash
         p[LEG+3*i+1]=shock*(i?.46:1.04)
         p[LEG+3*i+2]=.58*shock
       }
     }
     if(mode==='open'){
       const wake=ramp(s.length-t,.35,.09),heave=sin(4.35*t)*ramp(t,.31,.78)
       p[BREATH]+=.124*heave+.11*wake;p[RIPPLE]+=.077*sin(4.35*t-.7)
       p[JAW]+=(.14+.14*heave)*(1-wake)-.12*wake
       p[V]+=.076*heave+.16*wake;p[W]+=.09*heave;p[F]+=.28*wake
       p[T]+=.31*heave+.48*wake;p[U]-=.29*wake
       labour(t,s.length-t)
     }
     if(mode==='burst'){
       p[DROP]=1;p[ELAPSED]=t
       const quiet=1-ramp(t,0,.22)
       p[JAW]=mix(.17,p[JAW],quiet)
       p[V]=mix(-.234,p[V],quiet);p[W]=mix(-.48,p[W],quiet);p[F]=mix(-.14,p[F],quiet)
     }
   }else if(mode==='hurt'){
     const r=sin(23*t)*sin(PI*u)
     p[N]-=.48*sin(PI*u);p[H]-=.41*sin(PI*u);p[A]+=.29*r;p[Y]-=.36*sin(PI*u)
     p[JAW]+=.27*sin(PI*u);p[T]-=.29*r;p[F]+=.26*r
     p[L]+=.63*sin(PI*u);p[R]+=.58*sin(PI*u);p[R+1]-=.43*sin(PI*u)
     p[L+6]=p[R+6]=ramp(t,.38,.72)
   }else if(mode==='rakeWarn'||mode==='rake'){
     const warn=mode==='rakeWarn',d=warn?0:clip(t/.63)
     // The near blade drags a beat beyond the damaging arc. The back
     // beam stays clear of the poll until the head has come up.
     const q=warn?ramp(u,0,.714):1-ramp(t,.715,1.05)
     const blade=warn?ramp(u,.11,.73):1-ramp(t,.633,1.035)
     p[COUNTER]=warn?ramp(u,0,.44):1-ramp(t,.84,1.12)
     // Roll around the brow-to-contact line to show the palm broadside
     // without steering the cutting point away from the rules path.
     p[ROLL]=warn?-1.98*ramp(u,.24,.68):-(1.98+1.53*ramp(d,.28,.96))*(1-ramp(t,.634,1.05))
     p[DRAG]=warn?ramp(u,.31,.89):1-ramp(t,.72,1.05)
     const lean=-.66*(1-ramp(d,.15,.86))
     p[LEAN]=q*lean
     // The transverse reach projects over the near lip of the ride.
     // Lift the poll while the palm is outboard, skimming down into the cut.
     const lift=.289*(1-ramp(d,.57,.97))
     const reach=3.895*cos(lift)-.109*sin(lift)
     // Ease through the near-tangent end of the arc, where directly
     // inverting the contact distance would snap the head sideways.
     const finish=clip((d-.84)/.16)
     const yaw=d<=.84?acos((5.5+11.25*d-4.285-reach*cos(lean))/8.28)-.51
       :mix(.103,-.464,ramp(finish))-.378*finish*(1-finish)**2
     p[Y]=mix(p[Y],-.366,q);p[Z]=.4*q;p[P]=mix(p[P],.028,q)
     p[N]=mix(p[N],1.026-lift,q);p[H]=mix(p[H],-.674+lift,q);p[A]=mix(p[A],0,q)
     p[SWEEP]=q*(yaw+(warn?.09*(1-u):0));p[LOW]=q
     p[L]=mix(p[L],3.078,blade);p[L+1]*=1-blade
     p[L+3]=mix(p[L+3],.62,blade);p[L+4]=mix(p[L+4],-.56,blade)
     p[L+6]=p[R+6]=1-ramp(q,0,.42)
     p[R+3]+=.095*p[DRAG];p[R+4]-=.075*p[DRAG]
     if(!warn){
       const lag=sin(PI*ramp(t,.715,1.05))
       p[Y]-=.26*lag;p[V]-=.11*lag;p[F]+=.16*lag
     }
     p[W]-=.46*q;p[F]-=.15*q;p[T]+=.21*q;p[JAW]+=.16*q
   }else if(mode==='bellWarn'||mode==='bell'){
     const warn=mode==='bellWarn',a=warn?ramp(u,0,.72):1-ramp(u,.66,1)
     const sound=warn?0:ramp(t,0,.096)*a
     p[Y]-=.22*a;p[P]-=.093*a;p[C]=-.105*a;p[N]-=.43*a;p[H]-=.78*a
     p[L]+=1.09*a;p[R]+=.68*a;p[R+1]-=.88*a;p[A]-=.53*a;p[JAW]=mix(p[JAW],.026,a)+sound*(.38+.035*sin(47*t))
     p[Z]+=.32*a;p[BREATH]+=.105*a;p[RIPPLE]+=.071*sound*sin(30*t)
     p[V]+=.41*a;p[W]+=.14*sound*sin(27*t-1);p[F]+=.24*sound*sin(27*t-2)
     p[T]+=.26*a
   }else if(mode==='leapWarn'||mode==='leap'||mode==='land'){
     const warn=mode==='leapWarn',air=mode==='leap'
     const sink=warn?ramp(u,0,.74):air?1-ramp(u,0,.21):.86*sin(PI*ramp(u,0,.87))
     p[Y]-=1.28*sink;p[Z]=-.52*sink;p[P]+=(warn||air?-.167:.098)*sink
     p[N]+=.47*sink;p[H]-=.26*sink;p[A]-=.42*sink;p[T]-=.45*sink;p[C]-=.13*sink;p[Z]-=.29*sink
     p[V]+=.21*sink;p[W]-=.24*sink;p[F]+=.23*sin(t*12)*sink
     if(air){p[P]-=.14*sin(tau*u);p[N]-=.26*sin(PI*u);p[V]+=.19*sin(PI*u);p[T]+=.25*sin(PI*u)}
     if(!warn)for(let i=0;i<4;i++){
       const k=LEG+i*3,f=i<2,r=air?u:1+t
       const tuck=ramp(r,f?0:.19,f?.33:.64)*(1-ramp(r,f?.57:.76,f?.963:1.1))
       const kick=sin(PI*clip((r-.02)/.52))
       p[k]+=f?1.32*tuck:-1.9*kick+1.24*tuck
       p[k+1]+=(f?2.27:1.68)*tuck+.45*kick;p[k+2]+=.64*tuck
     }
   }
 }
 function hound(s,t,u,run){
   const phase=run/7.6,w=tau*phase,air=mode==='leap',out=mode==='out',sprint=mode==='run'
   const vy=(s.vy||0)/(s.scale||.72),reach=out?sin(u*PI):air?ramp(vy,-14,4):0
   const gather=mode==='crouch'?ramp(u,0,.7):mode==='turn'?sin(PI*u):0
   const roll=sprint?sin(w+.28):0
   p[Y]=sprint?-.313-.045*cos(2*w-.53):-.14-.46*gather
   p[P]=.05*roll-.13*gather-(air?.017*vy:0)
   p[C]=-.045*roll-.19*reach+.18*gather;p[N]=.29+.27*reach+.34*gather-.09*roll
   p[H]=-.34-.23*reach-.27*gather;p[JAW]=.2+.08*cos(clock*15)+.15*reach
   p[T]=.58+.29*sin(w-1.6)+.34*reach+.18*gather
   if(mode==='turn')p[A]=.53*sin(PI*u)
   if(out){p[A]=.44*sin(13*t)*(1-u);p[H]-=.38*(1-u);p[P]+=.23*sin(t*12);p[T]-=.18*sin(t*14)}
   for(let i=0;i<4;i++){
     const k=LEG+i*3,f=i<2,sign=f?1:-1
     const ph=frac(phase-dogBeat[i]+.069),swing=clip((ph-.138)/.862),arc=sin(PI*swing)**2
     const z=(f?.87:-1.12)-(i%2?.22:0)
     p[k]=z+sign*.16*gather
     if(sprint){
       const a=.147,b=min(swing,1-swing),sweep=(b<a?b*b/(2*a):b-a/2)/(1-a)
       p[k]+=7.6*(.069-ph+(swing<.5?sweep:1-sweep))+.125*sign*arc
       p[k+1]=(.426-.033*sign*cos(tau*swing))*arc
     }else if(out||air){
       p[k]+=sign*reach*(i%2?.79:1.13)+(f?.36:-.18)*(1-reach)
       p[k+1]=reach*(i%2?.79:.63)+(1-reach)*(f?.06:.51)
     }
   }
 }
 // The hound's toes are part of the shin. Roll the pad along the road,
 // compensating its support height and arc length in the IK target.
 function solve(i,scale,parent){
   const {a,b,c,rest,l,m,alpha,beta,dy,dz}=bones[i],k=LEG+3*i,f=i<2,s=f?1:-1
   const pitch=x[P],r=pitch+(f?x[C]:0)
   const cy=f?chest.position.y:0,cz=f?chest.position.z:0
   const hipY=base.y+x[Y]+cy*cos(pitch)-cz*sin(pitch)+rest.y*cos(r)-rest.z*sin(r)
   const hipZ=base.z+x[Z]+cy*sin(pitch)+cz*cos(pitch)+rest.y*sin(r)+rest.z*cos(r)
   const toe=x[k+2],h=max(0,x[k+1]),pad=dog?.159:.63*cos(toe)+.75*max(0,sin(toe))
   let y=hipY-h-pad,z=x[k]-hipZ,first=0,last=0,stretch=1,tilt=0
   if(!f&&x[HAUNCH]){
     // The hind legs lean sideways to keep the feet under the pitching hips.
     const reach=hip.z*cos(pitch)+hip.y*sin(pitch)+x[Z]-x[k]
     const c=cos(x[HAUNCH]),s=sin(x[HAUNCH])
     const dx=reach*s+rest.x*(c-1)
     z+=reach*(1-c)+rest.x*s
     tilt=atan2(dx,y);y=hypot(y,dx)
   }
   for(let j=0;j<(dog?3:1);j++){
     const d=max(.001,hypot(y,z)),angle=atan2(z,y),soft=dog?.205:.065,ex=max(0,d-l-m+soft)
     const reach=d-ex+soft*ex/(soft+ex)
     stretch=d/reach
     first=alpha-angle+s*acos(max(-1,min(1,(l*l+reach*reach-m*m)/(2*l*reach))))
     last=beta-angle-s*acos(max(-1,min(1,(m*m+reach*reach-l*l)/(2*m*reach))))
     if(dog){
       const sn=sin(last),cs=cos(last)
       y=hipY-h-stretch*(padDepth(i,sn,cs)+dy*cs-dz*sn)
       z=x[k]-hipZ-.16*last
     }
   }
   a.rotation.x=first-r;b.rotation.x=last-first
   if(c){c.rotation.x=toe-last;c.scale.setScalar(1/stretch)}
   if(tilt){
     a.rotation.set(-pitch,0,tilt)
     a.rotateX(first)
     c.rotation.set(-last,0,-tilt)
     c.rotateX(toe)
   }
   a.scale.setScalar(scale*stretch/parent)
   if(scale!==1||parent!==1){
     // Grow each chain upward from its own planted toe, independent of
     // the shrinking parent. Convert the desired socket back to parent space.
     const y=(hipY-h-pad)*(scale-1),z=(hipZ-x[k])*(scale-1)
     a.position.set(rest.x/parent,(rest.y+y*cos(r)+z*sin(r))/parent,(rest.z-y*sin(r)+z*cos(r))/parent)
     if(f){
       a.position.y+=(1-parent)*(cy*cos(x[C])+cz*sin(x[C]))/parent
       a.position.z+=(1-parent)*(cz*cos(x[C])-cy*sin(x[C]))/parent
     }
   }
 }
 // On a hard interruption the rate cap may prevent a knee bending
 // fast enough. Limit that chain's reach against the actual toe hull.
 function guardPaw(i){
   const {a,b,rest}=bones[i],p=body.rotation.x,r=p+(i<2?chest.rotation.x:0)
   const hip=body.position.y+(i<2?chest.position.y*cos(p)-chest.position.z*sin(p):0)+rest.y*cos(r)-rest.z*sin(r)
   const knee=r+a.rotation.x,foot=knee+b.rotation.x
   const depth=padDepth(i,sin(foot),cos(foot))-b.position.y*cos(knee)+b.position.z*sin(knee)
   if(depth*a.scale.x>hip)a.scale.setScalar(max(tiny,hip/depth))
 }
 function render(dt,init){
   let limited=false
   for(let j=0;j<nodes.length;j++){
     const n=nodes[j],o=n.o
     n.prev.copy(o.quaternion);o.quaternion.identity();o.position.copy(n.rest);o.scale.setScalar(1);o.visible=true
   }
   body.position.y+=x[Y];body.position.z+=x[Z];body.rotation.x=x[P]
   chest.rotation.x=x[C];neck.rotation.x=x[N];head.rotation.set(x[H],x[A],0)
   if(x[HAUNCH]){
     // Yaw around the chest socket. Everything forward of it stays square.
     const reach=hip.z*cos(x[P])+hip.y*sin(x[P])
     body.position.x-=reach*sin(x[HAUNCH]);body.position.z+=reach*(1-cos(x[HAUNCH]))
     body.rotation.set(x[P],x[HAUNCH],0,'YXZ')
     chest.quaternion.copy(body.quaternion).invert().multiply(turn.setFromAxisAngle(axisX,x[P]+x[C]))
   }
   if(x[SWEEP]){
     const a=x[P]+x[C]+x[N]
     if(x[LEAN]){
       neck.rotation.set(a,x[LEAN],0,'YXZ')
       neck.quaternion.premultiply(turn.setFromEuler(e.set(-x[P]-x[C],0,0,'XYZ')))
       neck.rotation.setFromQuaternion(neck.quaternion,'XYZ')
     }
     head.rotation.set(a+x[H],x[SWEEP]+x[A],0,'YXZ')
     head.quaternion.premultiply(turn.setFromEuler(e.set(a,x[LEAN],0,'YXZ')).invert())
     head.rotation.setFromQuaternion(head.quaternion,'XYZ')
   }
   jaw.rotation.x=x[JAW];tail.rotation.x=x[T]
   const growth=x[GROW],size=dog?1:max(.022,ramp(growth,.57,1.43))
   if(!dog){
     body.scale.setScalar(size)
     neck.scale.setScalar(max(tiny,ramp(growth,1,1.68)))
     head.scale.setScalar(max(tiny,ramp(growth,1.26,1.84)))
     mask.rotation.x=x[M];mask.position.z=maskZ-.17*(1-x[LOW])
     brush.rotation.x=x[U];hair[0].rotation.x=x[V];hair[1].rotation.x=x[W];hair[2].rotation.x=x[F]
     if(x[LEAN])hair[0].rotation.y=-.83*x[LEAN]
     for(let j=0;j<6;j++){
       const q=j%3,r=ribs[j]
       r.rotation.z=(j<3?1:-1)*((q===1?.08:.018)+x[BREATH]+(q-1)*x[RIPPLE])
       r.scale.setScalar(max(tiny,ramp(growth,.36+.14*q,.96+.14*q))/size)
       r.position.multiplyScalar(1/size)
     }
     for(let i=0;i<2;i++){
       const a=branches[i],k=i?R:L
       a[0].rotation.set(x[k],x[k+1],x[k+2],'YXZ')
       if(!i&&x[ROLL])a[0].quaternion.multiply(turn.setFromAxisAngle(bladeAxis,x[ROLL]))
       if(i&&x[COUNTER]>0){
         counter.setFromEuler(e.set(x[P]+x[C]+x[N],x[LEAN],0,'YXZ')).invert()
         counter.premultiply(turn.copy(head.quaternion).invert())
         counter.multiply(turn.setFromEuler(e.set(.34+.18*x[DRAG],.11,-.16,'YXZ')))
         a[0].quaternion.slerp(counter,x[COUNTER])
       }
       a[1].rotation.x=x[k+3];a[2].rotation.x=x[k+4];a[3].rotation.x=x[k+5]
       a[3].visible=x[k+6]>tiny;a[3].scale.setScalar(x[k+6]>tiny?x[k+6]:1)
       for(let j=0;j<3;j++){
         const d=1.41+.11*i+.22*j
         a[j].scale.setScalar(max(tiny,ramp(growth,d,d+.48)))
         const q=ramp(x[STEPS],.13*(2-j),.74+.13*(2-j))
         a[j+4].visible=q>tiny;a[j+4].scale.setScalar(max(tiny,q))
       }
     }
   }
   for(let i=0;i<4;i++)solve(i,dog?1:max(.018,ramp(growth,.08*i,.7+.08*i)),size)
   if(!dog&&x[DROP]>0)collapse(burstTime,clip(x[DROP]))
   for(let j=0;j<nodes.length;j++){
     const n=nodes[j],o=n.o
     if(x[DROP]>=1&&burstTime>=1.7-1e-8)o.visible=false
     if(n.base.w!==1)o.quaternion.premultiply(n.base)
     if(!init&&dt<.16){
       const dot=abs(n.prev.dot(o.quaternion))
       if(dot<cos(dt*10.45)){o.quaternion.slerp(n.prev,1-dt*10.45/acos(dot));limited=true}
     }
   }
   if(dog&&limited)for(let i=0;i<4;i++)guardPaw(i)
 }
 // Sample the tangent over a fixed short interval, independent of render
 // cadence. Keep the derivative of an interrupted blend, too.
 function plan(s,t,run,elapsed,out){
   p.fill(0)
   if(dog)hound(s,t,clip(t/(s.length||1)),run)
   else stag(s,t,clip(t/(s.length||1)),run)
   const f=span?clip(elapsed/span):1,q=ramp(f),coast=elapsed*(1-f)**3
   for(let j=0;j<COUNT;j++){
     const planted=!dog&&j>=LEG&&j<DROP&&(j-LEG)%3===0&&abs(start[j]-p[j])<.0001
     out[j]=f===1||planted?p[j]:mix(start[j],p[j],q)+max(-7,min(7,speed[j]))*coast
   }
   if(!dog&&mode==='idle'&&f<1&&s.speed)for(let i=0;i<4;i++){
     const k=LEG+3*i
     out[k]=p[k]+(1-q)*(start[k]-contactZ(i,entryRun))
   }
   if(mode==='tine'){out[L+6]=p[L+6];if(second)out[R+6]=p[R+6]}
   if(mode==='open'&&t>=.45-1e-8)out.set(p)
 }
 function sample(dt,s,init){
   const t=s.t||0,run=(s.run||0)/(dog?s.scale||.72:1)
   if(init){
     ready=true;restart=false;mode=s.mode;age=2;span=0;clock=t;seed=(s.seed||0)*2.399
     walkWeight=mode==='idle'&&s.speed?1:0
     second=mode==='tine'&&!s.left&&s.hits>1;v.fill(0)
   }else if(mode!==s.mode||(t<last-1e-6&&mode!=='run'&&mode!=='idle')){
     const paired=last+dt>=lastLength-.000001&&age>=span&&t<=dt+.000001&&((mode==='tineWarn'||mode==='tine')&&s.mode==='tine'||
       mode==='rakeWarn'&&s.mode==='rake'||mode==='bellWarn'&&s.mode==='bell'||
       mode==='leapWarn'&&s.mode==='leap'||mode==='leap'&&s.mode==='land')
     second=s.mode==='tine'&&!s.left&&(mode==='tine'||s.hits>1)
     start.set(x);speed.set(v);entryRun=oldRun;age=0
     restart=mode==='burst'&&s.mode==='burst'
     mode=s.mode
     span=dog?.145:paired?0:mode==='dread'?.14:mode==='open'?(s.struck?0:.3):mode==='hurt'?.34:mode==='burst'&&!restart?.12:.39
   }
   if(!init){age+=dt;clock+=dt}
   const counter=!dog&&(mode==='dread'||mode==='open')
   if(counter){age=clock=t;walkWeight=0}
   const go=mode==='idle'&&s.speed?1:0
   walkWeight+=max(-dt*3.8,min(dt*3.8,go-walkWeight))
   plan(s,t,run,age,x)
   const h=1/1200
   clock+=h
   plan(s,t+h,run+h*(s.speed||0)/(dog?s.scale||.72:1),age+h,v)
   clock-=h
   for(let j=0;j<COUNT;j++)v[j]=(v[j]-x[j])/h
   if(mode==='burst'){
     // A restarted collapse must not rewind the entire rig in one frame.
     if(restart)x[ELAPSED]=max(t,start[ELAPSED]-age)
     burstTime=x[ELAPSED]
   }
   oldRun=run;last=t;lastLength=s.length
   render(dt,init||counter)
 }
 function reset(s){sample(0,s,true)}
 function update(dt,s){if(!ready||dt>.1||dt<0)reset(s);else sample(dt,s,false)}
 return {reset,update}
}
