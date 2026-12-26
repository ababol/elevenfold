// The Last Hunt. Angles about X are positive nose down. Forward is Z.
const {sin,cos,atan2,acos,sqrt,min,max,abs,PI,floor}=Math
const TAU=2*PI,H=1/240
const clip=(x,l=0,h=1)=>max(l,min(h,x))
const mix=(a,b,u)=>a+(b-a)*u
const fract=x=>x-floor(x)
function ease(x){x=clip(x);return x*x*(3-2*x)}
const bell=(x,c,w)=>ease(1-abs(x-c)/w)
// Alternating impulses with uneven spacing and seeded strengths. Interpolate
// between extrema to keep a quiver in the 7–9 Hz band without a fixed loop.
function strength(n){return .62+.38*fract(sin(n*36.743+7.13)*12563.33)}
function quiver(t){
 const z=16*t+.33*sin(4*t)+.18*sin(2.8*t),n=floor(z)
 return (n%2?-1:1)*mix(strength(n),-strength(n+1),ease(z-n))
}
const len=p=>Math.hypot(p.y,p.z), angle=p=>atan2(p.z,-p.y)
const sides=['L','R']
// Sample the convex support of each rigid piece once. Shared by GLB clones.
// During a roll the supporting surface can move from a paw to a shoulder,
// or the outside of a bow. Only the vertical projection is needed.
const supports=new WeakMap()
function support(geometry){
 let pts=supports.get(geometry)
 if(pts)return pts
 const a=geometry.attributes.position,used=new Set()
 pts=[]
 for(let i=0;i<194;i++){
   const h=i/96.5-1,r=sqrt(1-h*h),x=r*cos(2.4*i),z=r*sin(2.4*i)
   let best=-Infinity,k=0
   for(let j=0;j<a.count;j++){
     const d=x*a.getX(j)+h*a.getY(j)+z*a.getZ(j)
     if(d>best){best=d;k=j}
   }
   if(!used.has(k)){used.add(k);pts.push(a.getX(k),a.getY(k),a.getZ(k))}
 }
 supports.set(geometry,pts)
 return pts
}
export function createMotion(T,J,kind){
 const hare=kind==='page',dog=kind==='setter',bird=kind==='kite'
 const V=()=>new T.Vector3(), Q=()=>new T.Quaternion(), X=V().set(1,0,0)
 const base={},nodes={}
 // Cache bind transforms. A detached stand-in also permits reduced joint lists.
 function joint(n){
   if(nodes[n])return nodes[n]
   const o=J[n]||{position:V(),rotation:new T.Euler(),scale:V().setScalar(1),quaternion:Q()}
   base[n]=o.position.clone()
   return nodes[n]=o
 }
 const body=joint('body'),chest=joint('chest'),head=joint('head'),neck=joint('neck')
 const jaw=joint('jaw'),tail=joint(dog?'tail1':'tail'),tip=joint('tail2'),bow=joint('bow')
 const pair=sides.map((k,i)=>({
   sign:1-2*i,ear:joint('ear'+k),coat:joint('coat'+k),cloth:joint('cloth'+k),
   fork:joint('tail'+k),leg:joint('leg'+k),ribbon:joint('ribbon'+k),
   inner:joint('wing'+k+1),mid:joint('wing'+k+2),outer:joint('wing'+k+3),
   cord:joint(bird?'string'+k:i?'stringLow':'stringUp')
 }))
 const legs=[]
 if(!bird)for(let i=0;i<(hare?2:4);i++){
   const k=sides[i%2],hind=i>=2,p=hind?'hind':'fore'
   const a=joint(hare?'thigh'+k:p+'Up'+k), b=joint(hare?'shin'+k:p+'Low'+k)
   const f=joint(hare?'foot'+k:p+(dog?'Paw':'Foot')+k)
   const c=dog&&hind?joint('hindHock'+k):f
   legs.push({i,hind,sign:i%2?-1:1,a,b,c,f,hip:a.position.clone(),slot:32+i*5,
     upper:max(.001,len(b.position)),lower:max(.001,len(c.position)),extra:c===f?0:len(f.position),
     alpha:angle(b.position),beta:angle(c.position),gamma:angle(f.position),
     stance:0,travel:0,flight:0,moving:false,heel:0,pitch:0,dy:0,dz:0})
 }
 const arms=hare?sides.map(k=>{
   const a=joint('arm'+k),b=joint('fore'+k),c=joint('hand'+k)
   return {a,b,c,origin:a.position.clone(),u:b.position.length(),v:c.position.length(),
     first:b.position.clone().normalize(),last:c.position.clone().normalize()}
 }):null
 const dir=V(),elbow=V(),fore=V(),q=Q(),grip=V(),hand=V(),offset=V()
 const contacts=[]
 function collect(o,parent){
   if(!o.children||o.name==='arrow')return
   const c={o,parent,axis:V(),y:0,pts:o.geometry?.attributes?.position?support(o.geometry):null}
   contacts.push(c)
   for(const child of o.children)collect(child,c)
 }
 if(!bird)collect(body,null)
 function land(){
   if(out[29]<=.00001||!contacts.length)return
   let low=Infinity
   for(let i=0;i<contacts.length;i++){
     const {o,parent,axis,pts}=contacts[i]
     if(parent){
       axis.copy(parent.axis)
       contacts[i].y=parent.y+axis.dot(o.position)
     }else{
       axis.set(0,1,0);contacts[i].y=o.position.y
     }
     axis.applyQuaternion(q.copy(o.quaternion).conjugate()).multiply(o.scale)
     if(!pts)continue
     const {x,y,z}=axis
     for(let j=0;j<pts.length;j+=3)
       low=min(low,contacts[i].y+x*pts[j]+y*pts[j+1]+z*pts[j+2])
   }
   if(low<Infinity)body.position.y+=clip(out[29])*(.0025+out[30]-low)
 }
 function reach(arm,goal,px,py,pz,pitch){
   const {a,b,c,u,v}=arm
   dir.subVectors(goal,arm.origin)
   const d=max(.00001,dir.length())
   dir.multiplyScalar(1/d)
   const h=(u*u+d*d-v*v)/(2*d)
   elbow.set(px,py,pz)
   elbow.addScaledVector(dir,-elbow.dot(dir)).normalize().multiplyScalar(sqrt(max(0,u*u-h*h))).addScaledVector(dir,h)
   a.quaternion.setFromUnitVectors(arm.first,fore.copy(elbow).normalize())
   fore.subVectors(goal,arm.origin).sub(elbow).applyQuaternion(q.copy(a.quaternion).invert()).normalize()
   b.quaternion.setFromUnitVectors(arm.last,fore)
   c.quaternion.copy(a.quaternion).multiply(b.quaternion).invert().multiply(q.setFromAxisAngle(X,pitch))
 }
 // Semi-implicit springs. Slot values and velocities survive every mode edge.
 // Ground rigs share slots 0–5 (height, pitch, ribs, surge, roll weight,
 // roll), 6–8 (head pitch, yaw, tail), 9–14 (ears and cloth), 28 (pace).
 // Each leg uses five slots from 32. The bird uses 30–55 for its two wings.
 const x=new Float64Array(80),v=x.slice(),out=x.slice()
 const targetNow=x.slice(),previous=x.slice()
 let motorMode,motorTime=0,transition=1
 let init=true,left=0,time=0,phase=0,prevRun=0,prevSpeed=0,lastAim=0,lastVy=0,seed=0
 let lastMode,mode,t,duration,u,speed,vy,aim,run,holds,ground,walk,flee,rest,stun,dead,warn,act,target
 function spring(i,to,w=32,d=.83){
   if(transition<1&&(i<28||bird))to=mix(previous[i],to,ease(transition))
   // After the sigh, progressively damp the last free oscillation.
   if(dead&&!bird&&t>.93){
     const settle=ease((t-.93)/.22)
     w=mix(w,56,settle);d=mix(d,1,settle)
   }
   targetNow[i]=to
   if(init){x[i]=to;v[i]=0}
   else{
     v[i]+=H*w*((to-x[i])*w-2*d*v[i])
     x[i]+=H*v[i]
   }
   return x[i]
 }
 function tick(s,back,ratio,dr){
   mode=s.mode;t=max(0,(s.t||0)-back);duration=s.length||1
   u=clip(t/duration);holds=!!s.holds;ground=s.ground!==false
   const blend=mode===lastMode?ratio:1
   speed=abs(mix(prevSpeed,s.speed||0,blend))
   aim=mix(lastAim,s.aim||0,blend)
   vy=mix(lastVy,s.vy||0,blend)
   run=prevRun+dr*ratio
   flee=mode==='flee';walk=flee||mode==='walk';rest=mode==='rest'
   stun=mode==='stun';dead=mode==='fallen';warn=mode==='warn';act=mode==='act'||mode==='loose'
   target=mode==='aim'
   // Blend spring destinations on cuts, preserving the whole moving state.
   // Release impulses and the first contact of a fall have their own timing.
   if(init||mode!==motorMode||t<motorTime-H){
     previous.set(targetNow);motorMode=mode
     transition=init||act||dead?1:0
   }
   motorTime=t
   if(transition<1)transition=min(1,transition+H/.077)
   const pace=spring(28,speed,19,1)
   if(walk&&speed<.001&&pace<.025)walk=false
   const stride=hare?.84+.292*min(5,pace):dog?1.32+.315*min(pace,11):1.02+.199*min(7,pace)
   if(init)phase=fract(run/stride)
   else phase=fract(phase+(run-x[79])/stride)
   x[79]=run
   if(hare)page(stride)
   else if(dog)setter(stride)
   else if(bird)kite()
   else boar(stride)
   if(!bird){
     const roll=dog&&stun?u*1.73:dead?t:-2
     spring(29,ease((roll-.021)/.069)*(stun?1-ease((u-.85)/.112):1),76,1)
     spring(30,.006*bell(roll,.159,.05)+.008*bell(roll,.266,.073)+.037*bell(roll,.484,.086)+.009*bell(roll,.644,.079),59)
   }
 }
 // One cycle in metres. In stance preserve the world contact even when
 // changing stride. During flight the toe passes the hip in an S curve.
 function stepFoot(l,stride,centre,span,lift,roll,home,height,baseRoll,hock=0,style=0){
   const id=l.slot,duty=span/stride
   const goal=fract(phase-centre+duty*.5)
   const travel=run-x[id+4]
   if(init||!walk||!l.moving){
     l.stance=span
     l.travel=goal*stride
     l.flight=clip((goal-duty)/(1-duty))
   }else{
     // Never retime a planted foot. Synchronise to the new beat by
     // speeding up or stretching the airborne part alone.
     const before=l.travel
     l.travel+=travel
     if(l.travel>l.stance){
       const delta=l.travel-max(before,l.stance)
       const error=fract(goal-duty-l.flight*(1-duty)+.5)-.5
       l.flight+=delta/(stride-span)*clip(1+error*6*sin(PI*l.flight)**2,.53,1.66)
       if(l.flight>=1){
         l.travel=(l.flight-1)*(stride-span)
         l.stance=span
         l.flight=0
       }
     }
   }
   l.moving=walk
   const swing=l.flight,arc=sin(PI*swing)
   let z=home
   if(walk){
     if(!swing)z+=l.stance*.5-l.travel
     else z+=mix(-l.stance*.5,span*.5,ease(swing))+(stride-span)*(ease(swing)-swing)
   }
   if(style){
     // At full extension the dog is airborne twice. Fold the wrists
     // through the return, delay the wrists behind the elbows.
     const reach=cos(TAU*(phase-.38))
     z+=style*arc*arc*(l.hind?-.279:.39)*reach
   }
   const y=height+lift*arc*arc*(hare?.8+.72*swing:1)
   const pitch=baseRoll+roll*arc*arc*(1.15-1.42*swing)
   const rate=walk?mix(33,102,ease(t/.18)):38
   // Advance the foot in the moving frame before filtering the swing.
   if(!init&&walk)x[id]-=run-x[id+4]
   x[id+4]=run
   spring(id,z,rate,.85)
   spring(id+1,y,rate,.83)
   spring(id+2,pitch,rate,.83)
   spring(id+3,hock,rate,.83)
 }
 function solve(){
   const pitch=out[1], ribs=dog?out[2]:0,drop=out[4]
   const by=hare?.105768:dog?.098:.141
   let height=out[0]
   const rootZ=out[3],rock=out[23]*(!dog&&!hare)
   // First pass: project the socket through the spine, enforce reach by
   // yielding at the pelvis instead of dragging the heel behind the model.
   for(let i=0;i<legs.length;i++){
     const l=legs[i],p=l.hip,id=l.slot,fore=dog&&!l.hind
     const a=pitch+(fore?ribs:0),c=cos(a),s=sin(a)
     const vertical=p.y*cos(rock)+p.x*sin(rock)
     const dy=vertical*c-p.z*s+(fore?base.chest.y*cos(pitch)-base.chest.z*sin(pitch):0)
     const dz=vertical*s+p.z*c+(fore?base.chest.z*cos(pitch)+base.chest.y*sin(pitch):0)
     const z=out[id]-rootZ-dz,y=by+max(0,out[id+1])
     const h=out[id+3]
     l.heel=h;l.pitch=a
     l.dy=dy-y-l.extra*cos(h)
     l.dz=z-l.extra*sin(h)
     const m=l.upper+l.lower-(dog?.021:.004)
     const cap=sqrt(max(.01,m*m-l.dz*l.dz))-l.dy
     height=min(height,mix(cap,1.15,ease((y-by)/.064)))
   }
   height=mix(max(hare?.35:dog?out[0]-.046*(1-out[23]):.63,height),out[0],drop)
   body.position.y=height
   body.position.z=base.body.z+rootZ
   body.rotation.set(pitch,0,out[5]+rock)
   for(let i=0;i<legs.length;i++){
     const l=legs[i],{upper:a,lower:b,dz:z,alpha,beta}=l
     const clearance=max(0,out[l.slot+1])
     const limit=l.extra?min(.335,.17+clearance):min(.37,.23+clearance)
     const y=max(dog?min(limit,height+l.dy+clearance*.51+drop*.52):hare?.025+.176*drop:.025,height+l.dy)
     const bend=(y*y+z*z-a*a-b*b)/(2*a*b)
     const r=(l.hind||hare?1:-1)*acos(clip(bend,-.998,dog?.934:.998))
     const h=atan2(z,y)+atan2(b*sin(r),a+b*cos(r))
     const last=l.extra?l.gamma-l.heel:beta-h+r
     l.a.rotation.x=alpha-h-l.pitch
     if(!dog&&!hare)l.a.rotation.set(l.a.rotation.x,0,-rock,'ZXY')
     if(dog&&l.hind)l.a.rotation.z=l.sign*.19*ease(out[l.slot+1]/.18)*out[23]
     l.b.rotation.x=beta-alpha+r
     if(l.extra)l.c.rotation.x=last-beta+h-r
     l.f.rotation.x=out[l.slot+2]-last
   }
 }
 function page(stride){
   const a=time+seed-(dead?max(0,t-.41):0),breath=sin(a*4.8),rush=clip(speed/5)
   const draw=warn?1:target?ease(u*1.52):act?1-ease((t-.11)/.34):0
   const load=warn?.28*u+.72*ease(u*.85):0
   const pull=warn?.904+.106*load:target?.904*ease((u-.19)*1.26):0
   const poised=target?ease((u-.39)*1.72):warn?1:0
   const check=stun?bell(u,.3,.155)-.72*bell(u,.55,.18):0
   const alert=warn?bell(u,.39,.29):target?bell(u,.72,.18):0
   const kick=act?bell(t,.055,.12):0,fetch=act?bell(t,.43,.32):0
   const shake=stun?sin(t*31)*bell(u,.8,.2):0
   const down=dead?ease((t-.05)/.36):0
   const buckle=dead?bell(t,.116,.112):0
   const bounce=dead?bell(t,.49,.103):0
   const sigh=dead?bell(t,.78,.316):0
   const late=dead?ease((t-.202)/.39):0
   const b=walk?sin(TAU*(phase-.225)):0
   const fly=walk?(.5-.5*cos(TAU*phase)):0
   const sniff=rest?bell(fract(a*.49),.42,.144)*sin(a*22):0
   const panic=stun?1:0
   const tense=warn?.039*ease(u*1.27)*ease((1-u)*16)*quiver(a):0
   const brace=.018*poised+.056*load+.024*(target?bell(u,.62,.345):0)
   const high=walk?(.478+fly*(flee?.64:.32+.16*rush)):stun?.698:rest?.43:.486+max(0,-aim)*.186*draw
   spring(0,mix(high+.014*breath*(1-.82*poised)-brace+.038*check+.032*kick,.467,down)+.068*sin(PI*down)-.068*buckle+.042*bounce+.005*sigh,walk?45:31)
   spring(1,walk?-.073*sin(TAU*phase):-.038*buckle-.086*bounce)
   spring(2,mix(walk?.093+.146*cos(TAU*phase):.105-.56*panic+draw*(-.13-aim*.43)-.086*load-.09*check-kick*.22+.15*fetch+.031*breath-.062*buckle,.12+.113*bounce-.126*sigh,down),35)
   spring(3,draw*.034-.071*load-kick*.08-.05*panic+.034*check+.092*down+.113*bell(dead?t:-2,.423,.314))
   spring(4,down);spring(5,-1.42*down+.167*bounce-.079*sigh)
   spring(6,mix(walk?.047-.15*b:stun?.12+.122*sin(6*a)+.19*check:.065+.07*alert+.046*load+.09*sniff+.04*poised*quiver(.32*a)+draw*(-aim*.49-.13)+.18*fetch,.28+.216*bell(t,.545,.123)-.213*sigh,late),29)
   spring(7,(rest?.23*sin(a*2.7):.04*sin(3*a))+.47*shake+.24*check-.154*alert)
   spring(8,walk?.18*fly:.08*breath+.27*bounce-.17*sigh,24)
   for(let i=0;i<2;i++){
     const k=1-i*2
     const twitch=rest?bell(fract(a*.52-.19*i),.27,.12):0
     const ear=walk?(flee?-1.27:-.61-.24*rush+.64*sin(TAU*(phase-.075*i))):
       stun?.56+.17*k+.14*sin(a*5+i):-.12-.81*warn-.23*load+alert*(i?.46:-.12)+.46*twitch+.2*sniff-.55*kick+.64*fetch
     spring(9+i,mix(ear+.058*sin(a*5+i),-.86+.47*sigh-.18*bounce,late),17-1.6*i,.61)
     spring(11+i,.17*k*shake+.13*twitch+.06*sin(a*3+i)+k*.137*alert,22)
     // Each skirt has one pivot. Pass the acceleration through the
     // attachment before the hem, then open the panels sideways.
     const root=spring(24+i,walk?-.34+fly*.81:.37*x[2]-.16*poised-.11*load+.11*check+(.18-.19*k)*bounce-.115*sigh,36-3*i,.76)
     spring(13+i,root+.052*sin(a*5+i),25-i*3,.65)
     spring(26+i,k*(.22*fly-.12*poised+.045*alert+.13*down-.12*sigh),18-i*2,.68)
     const plant=target&&i?bell(u,.3,.22):0
     const home=walk?.058*k:i?-.205-.165*(target?ease((u-.22)/.16):draw):.146
     stepFoot(legs[i],stride,-.009*k,min(.45*stride,.48),walk?.195+.11*rush:0,walk?.57:0,
       home,plant*.096+.086*down+.117*sin(PI*down),.15*down)
   }
   spring(15,mix(walk?1.24-.15*b:stun?1.39+.21*check+.095*sin(5*a):.38+.08*breath,-aim+tense-.18*kick,draw),warn?102:45)
   spring(16,draw,40)
   spring(21,load,39)
   spring(22,tense,98,.71)
   spring(17,pull,act?126:41,act?.43:.91)
   spring(18,fetch+.63*panic+.68*down,30)
   spring(19,panic+.58*down)
   spring(23,act?1-ease((t-.085)/.21):pull,41,.91)
 }
 function archery(){
   const sight=out[15]-out[1]-out[2],lift=out[16],pull=out[17],reachBack=out[18]
   const anchor=arms[1].origin
   grip.set(-.05,.032+out[22]*.34,.709-.009*out[21]).applyAxisAngle(X,sight).add(anchor)
   grip.lerp(dir.set(.132+.23*out[19],-.049-.39*out[19],.62-.23*out[19]).add(anchor),1-lift)
   offset.set(-.046104,.09153,-.147126-.405*pull)
   hand.copy(offset);hand.z+=.405*(pull-out[23]);hand.applyAxisAngle(X,sight).add(grip)
   hand.z-=reachBack*.31; hand.y-=reachBack*.31
   hand.x-=reachBack*.14
   reach(arms[0],grip,.58-.21*out[21],-1,0,sight)
   reach(arms[1],hand,-1,-.72+1.24*lift+.25*out[21],-1.45,sight)
   for(let i=0;i<2;i++){
     const {cord,sign}=pair[i]
     dir.subVectors(offset,cord.position)
     cord.scale.y=dir.length()/.65088
     cord.quaternion.setFromUnitVectors(fore.set(0,-sign,0),dir.normalize())
   }
 }
 function setter(stride){
   const a=time+seed-(dead?max(0,t-.4):0)
   const trot=ease((x[28]-1.5)/1.05),fast=ease((x[28]-3.9)/2.1)
   const b=walk?fast:0, breath=sin(a*6.7),gather=.5+.5*cos(TAU*(phase-.79))
   const brake=clip((x[28]-speed)*.13,-1,1)
   const beat=walk?cos(TAU*(phase-.04)*2):0
   const catchIt=act?bell(t,.13,.153):0
   const lift=act?bell(t,.29,.12):0
   // The hip takes the first contact. The chest rolls on as the free
   // legs cycle, then the forepaws reach before the hind feet dig in.
   const fall=dead?t:stun?u*1.73:-2
   const down=ease((fall-.064)/.345)*(stun?1-ease((u-.496)/.323):1)
   const knees=bell(fall,.135,.131)
   const hip=bell(fall,.29,.145)
   const shoulder=bell(fall,.395,.127)
   const bounce=bell(fall,.479,.106)
   const chin=bell(fall,.627,.129)
   const late=ease((fall-.198)/.351)*(stun?1-ease((u-.521)/.334):1)
   const sigh=dead?bell(t,.791,.331):0
   const struggle=stun?ease((u-.164)/.129)*(1-ease((u-.563)/.216)):0
   const heave=stun?bell(u,.728,.105):0
   const shake=stun?bell(u,.867,.12)*sin(31*t):0
   const roll=stun?-1:1
   const stumble=stun?sin(24*t)*bell(u,.774,.17):0
   const point=target?1:0,crouch=warn?1:0
   const scent=point*(bell(fract(a*.71),.37,.102)+.66*bell(fract(a*.71),.565,.09))
   const fix=point*(.11*ease((u-.3)/.055)-.15*ease((u-.62)/.074)+.06*ease((u-.86)/.05))
   const shiver=point*quiver(a)
   const load=(.218+.014*sin(36*a))*crouch+.272*catchIt+.07*abs(brake)
   const airborne=walk?.036+.05*trot+.004*b:0
   const h=.823-load-airborne*beat+.012*breath-.082*b+.022*point*breath-.025*scent
   spring(0,mix(h,stun?.377:.366,down)+.028*sin(PI*down)-.127*knees+.045*bounce+.014*sigh-.041*struggle-.069*heave,walk?45:act?39:31)
   spring(1,mix(b*(.095-.53*gather)-.21*brake-.17*crouch+.086*stumble-.116*knees,.11-.185*hip-.082*bounce-.055*struggle,down),51)
   spring(2,mix(b*(-.15+.93*gather)+.27*crouch+.15*catchIt+.23*brake+.241*knees,.07+.21*shoulder-.19*bounce+.122*sigh+.31*struggle*sin(14*t),down),51)
   spring(3,(.046+.064*u)*point+.029*scent-.107*crouch+.147*catchIt-.1*brake+.17*down+.164*bell(fall,.431,.365)-.083*heave,39)
   spring(4,down,48)
   spring(5,roll*(1.57*down-.127*bounce+.075*sigh+.38*struggle*sin(13*t))+.14*stumble,43)
   spring(23,b)
   const carry=holds?1:0
   const search=walk?(1-trot)*(1-carry):0
   const nod=.48*search+.091*sin(4*a)*search+.11*crouch+.94*catchIt-.18*lift+.131*scent+fix
   const line=nod-aim*point-.14*carry+.17*stumble+.018*breath
   spring(15,mix(.07+nod+.22*b-.2*carry-.55*(x[1]+x[2])-.18*point-.16*hip,.29+.213*chin-.136*sigh+.23*struggle*sin(t*16-.87),late),52)
   spring(6,mix(line-x[1]-x[2]-x[15]+.32*catchIt+.101*shake,-.105-.25*chin+.097*sigh-.32*struggle*sin(t*17),late),56)
   spring(7,mix(-.57*carry+(.14*rest+.21*search)*sin(a*3)+.19*brake+1.58*fix+.45*shake,.21*roll,down),24)
   // Turn the nape into the roll. A carried shaft needs clearance
   // along its whole span as the cheek approaches the ground.
   spring(18,stun&&holds?-.32*down:0,49)
   spring(20,stun&&holds?.58*down:0,34)
   spring(16,holds?.166:act?.035+.365*bell(t,.108,.086):rest?.22+.104*sin(a*16):point?.052+.078*scent:walk?.145+.16*b:.044,act?76:36)
   const wag=(rest?.54:walk?.1:.042)*sin(a*(rest?11:6))
   spring(8,mix(.18+.131*point+.26*b+.41*brake+.13*beat+.16*rest*sin(11*a)+.5*hip,-.35+.53*chin+.27*sigh+.7*struggle,late),26,.69)
   spring(17,-.37*x[8]+.094*beat-.12*crouch+.15*sin(a*8)*rest+.167*shiver+.116*scent+.44*struggle*sin(17*t)+.39*sigh,point?83:19,.65)
   spring(21,wag+.26*shake+.31*struggle*sin(14*t),30);spring(22,.74*x[21],21)
   for(let i=0;i<2;i++){
     spring(9+i,mix(.083+.67*b+.2*trot*walk+.26*beat+.35*catchIt-.43*brake-.23*lift+.042*sin(5*a+i),-.31+.46*chin+.29*sigh+.39*struggle*sin(16*t+i),late),24-3*i,.65)
     spring(11+i,.06*sin(a*8+i)+down*(i?.33:-.26)+.29*shake)
   }
   for(let i=0;i<4;i++){
     const l=legs[i],hind=l.hind,side=l.sign
     const slow=(i%2?.5:0)+(hind?mix(-.22,-.5,trot):0)
     const centre=mix(slow,(hind?.11:.61)+side*.055+(!i||i===2?-1:0),fast)
     const span=min(stride*mix(.58,.42,trot),.74-.011*fast)
     const swing=fract(phase-centre)
     
     const hock=hind?mix(.32+.17*sin(TAU*swing)*walk, .02-1.18*cos(TAU*(phase-.32)),fast):0
     const searchPhase=19*t+2.72*i
     const dig=struggle*sin(searchPhase)
     const paw=point*(i===1?1:0)
     const home=(hind?-.055:.727)+(walk?0:side*(hind?.094:-.119))+
       .148*paw+.16*stumble*side+.416*dig+(hind?-.23:.38)*heave+.032*shiver*paw
     stepFoot(l,stride,centre,span,walk?(hind?.159:.145)+.05*trot+.116*b:0,
       walk?(hind?.44:.79)+b*(hind?.113:.7):0,home,.312*paw+paw*(.118*shiver+.063*scent)+.33*down+.065*sin(PI*down)+.158*struggle*cos(searchPhase)+.058*knees*(hind?1:.45)+.062*bell(fall,.19,.085)+.081*abs(stumble),
       (1.14+.27*shiver)*paw+.31*down+.65*dig,hock+.52*dig,b)
   }
 }
 let cycle=0,impact=0
 function kite(){
   const a=time+seed,climb=ease(vy*.23)
   const hover=rest||target,stall=warn?ease(.45+u*1.6):0
   const dive=act?ease((-vy-2.7)/1.45):0
   const catchAir=stun?bell(u,.74,.24):0
   const tumble=stun?1-ease((u-.38)/.36):0
   const loose=act?bell(t,.044,.154):0
   const rate=spring(25,rest?1.32:flee?2.54:hover?1.69:2.08+.31*climb,13)
   if(init)cycle=seed*.113+t*rate
   else cycle+=H*rate
   const cruise=fract(cycle/14)
   const glide=mode==='walk'?max(bell(cruise,.8,.091),ease((.132-abs(cruise-.37))/.048))*(1-climb):0
   const steer=rest?.16*sin(a*3.86)+.067*sin(a*6.4):0
   spring(13,steer,19)
   const w=TAU*cycle
   // Quicker power stroke and a folded, longer recovery.
   const swing=w+.18*(1-cos(w)),stroke=cos(swing),recovery=max(0,-sin(swing))
   const amplitude=(hover?.94:flee?.95:.711+.25*climb)*(1-glide)*(1-stall)*(1-dive)
   if(!dead||!ground)impact=0
   else impact+=init?t:H
   const land=dead&&ground?1:0
   const wreck=dead?1:0, flutter=(1-wreck)*(1-tumble)
   const bank=.12*sin(a*2.7)+.07*sin(a*4.3)
   const pitch=.047-.15*hover-.18*stall-.24*loose-.23*flee+.5*dive-.21*climb
   const rise=amplitude*(-.113*stroke-.027*sin(swing))
   const bounce=.126*bell(impact,.107,.115)
   spring(0,land?.251+bounce:dead?.371:.365+rise+.021*sin(a*3)+.162*loose+.09*stall-.16*tumble,39)
   spring(1,dead?land?.18:.44:mix(pitch+.069*amplitude*sin(swing)-.21*catchAir,-.42+.4*sin(8*t),tumble),32)
   spring(3,dead?0:-.094*loose-.04*hover+.03*amplitude*stroke,33)
   spring(5,dead?land?0:.32+.2*sin(t*11):bank+.067*sin(w)*amplitude+tumble*(.75+.39*sin(t*7))-.34*catchAir,24)
   const desired=target||warn||act?-aim:.24+.06*sin(a*3.1)
   spring(6,dead?.736:clip(desired-x[1]+.045*stroke*amplitude-.5*tumble,-.32,.75),27)
   spring(7,dead?-.67:bank+.23*tumble+.16*rest*sin(3*a),19)
   spring(8,dead?-.371:clip(.14*sin(w-1.6)*amplitude+.38*x[1]-.39*dive-.13*stall,-.4,.24),22)
   spring(9,dead?.19:.4*tumble+.26*loose+.029*(1+sin(a*5)),38)
   spring(10,dead?0:desired-.21*loose,43)
   spring(11,act||stun||dead?1:0,act?127:24,act?.51:.85)
   spring(12,wreck,31)
   for(let i=0;i<2;i++){
     const s=1-2*i,j=30+13*i
     const power=amplitude*(1+.035*s)
     const drive=.124+power*stroke+.71*stall-.32*dive+.35*catchAir+.07*s*bank
     const limp=i?-.58:.68
     const lift=dead?(land?-.705:i?.146+.14*sin(t*12):.58+.33*cos(t*13)):mix(clip(drive,-.72,1.05),limp+.18*sin(12*t),tumble)
     const shoulder=spring(j,lift,46-i*2,.78)
     // Absolute bends propagate down the spar. Only the difference is
     // applied at each child. Flex on the return reduces projected area.
     const elbow=spring(j+1,dead?lift+.028:shoulder*1.41-.42*recovery*power-.14*max(0,-stroke)*power,38-i*2,.76)
     spring(j+2,dead?lift+.538:elbow-.02-.67*recovery*power-.22*stall-.19*dive,30-i,.77)
     const sweep=.061+.41*recovery*power-.18*hover-.23*stall+.85*dive+.45*tumble
     spring(j+3,dead?.18:clip(sweep,-.24,.95),33)
     spring(j+4,dead?.04:.13-.39*power*recovery-.18*dive,28)
     spring(j+5,dead?.04:.087+.43*power*recovery+.49*dive+.18*tumble,26)
     spring(j+6,dead?0:.24*amplitude*recovery+.096*hover-.19*dive+.04*stall,39)
     spring(j+7,dead?0:x[j+6]*.54-.09*power*sin(swing),31)
     spring(j+8,dead?0:.19*power*sin(swing)-.14*dive-.09*glide,23)
     spring(j+9,dead?.15:clip(.096+.21*hover+.15*stall+rest*(.126*sin(w-.62)-.071)+s*.62*steer-.18*dive+s*x[5]*.39,-.06,.38),21-i)
     spring(j+10,dead?-1.24:-.1+.14*flutter*sin(swing-.36*i)-.24*dive-.2*tumble,21-i*2)
   }
 }
 function plumage(){
   body.position.y=out[0];body.position.z=base.body.z+out[3]
   body.rotation.set(out[1],0,out[5])
   head.rotation.set(out[6],out[7],-.54*out[5])
   jaw.rotation.x=out[9]
   tail.rotation.set(out[8],-out[5]*.21+out[13],-.24*out[12]-.3*out[5])
   bow.rotation.x=out[10]-out[1]
   for(let i=0;i<2;i++){
     const p=pair[i],s=p.sign,j=30+13*i
     p.inner.rotation.set(out[j+6],s*out[j+3],s*out[j],'YXZ')
     p.mid.rotation.set(out[j+7],s*out[j+4],s*clip(out[j+1]-out[j],-.8,.5),'YXZ')
     p.outer.rotation.set(out[j+8],s*out[j+5],s*clip(out[j+2]-out[j+1],-1.3,.52),'YXZ')
     p.fork.rotation.y=-s*out[j+9]
     p.ribbon.rotation.x=out[j+10]
     p.leg.rotation.set(out[12]*(1.12+.04*i),0,s*.66*out[12],'ZXY')
     p.cord.rotation.y=s*.413217*out[11]
     p.cord.scale.setScalar(1-.084166*out[11])
   }
 }
 function boar(stride){
   const a=time+seed-(dead?max(0,t-.42):0)
   const gait=walk&&!flee?ease((x[28]-2.38)/.94):0
   const gallop=walk&&!flee?ease((x[28]-2.38)/.76):0
   const beat=TAU*phase
   const thud=walk?cos(2*beat-.95):0
   const swing=walk?sin(beat-.58):0
   const snort=rest?bell(fract(a*.51),.47,.183):0
   const blow=target||warn||stun?bell(fract(a*1.25),.39,.31):0
   const sweep=target||warn?.224*sin(a*5.2):0
   const scratch=warn?fract(min(.999,u*1.04)*2):0
   const scrape=warn?bell(scratch,.62,.22):0
   const wind=warn?ease(.24+u):0
   const thrust=act?bell(u,.217,.151):0
   const coil=act?bell(u,.056,.104):warn?.84*ease((u-.73)/.27):0
   const rip=act?bell(u,.39,.254):0
   const rebound=act?bell(u,.678,.29):0
   const sit=stun?1-ease((u-.65)/.35):0
   const shake=stun?sin(23*t)*bell(u,.5,.42):0
   const fall=dead?t:-2
   const down=ease((fall-.063)/.347)
   const knees=bell(fall,.119,.122)
   const hip=bell(fall,.284,.138)
   const hit=bell(fall,.388,.106)
   const kick=bell(fall,.47,.105)
   const late=ease((fall-.219)/.29)
   const settle=bell(fall,.786,.32)
   const brace=.081*wind+.076*scrape+.124*coil+.113*thrust+.117*rip+.186*sit
   const breath=.013*sin(a*4.44)
   const h=.878+breath+.056*blow-brace-(walk?.026+.014*gallop:0)-(.028+.019*gallop)*thud+.028*gallop*sin(beat-.74)
   spring(0,mix(h,.667,down)+.025*sin(PI*down)-.121*knees+.057*kick+.009*settle,walk?46:32)
   spring(1,mix(.032*thud*(1-gallop)-.157*cos(beat+.06)*gallop-.072*wind-.126*coil+.081*thrust-.216*rip+.058*rebound-.277*sit+.058*sit*sin(9*t)+.043*scrape,.025-.15*hip+.042*hit-.053*kick,down),40)
   spring(3,.045*snort-.081*wind-.161*coil+.258*thrust-.071*scrape-.114*rip-.155*sit+.132*down+.163*bell(fall,.413,.321),37)
   spring(4,down,37)
   spring(23,.063*swing*(1-.5*gallop)+.045*scrape,35)
   spring(5,1.61*down-.129*kick+.074*settle,35)
   const nod=.048*sin(a*3)+.324*snort+.093*thud*(1-gallop)+.168*gallop*cos(beat-.58)-.098*blow
   const root=target?.252+.072*ease(u):warn?.34+.037*scrape:act?.278*thrust-.454*rip+.12*rebound:0
   spring(6,mix(nod+root-.109*sit-.083*flee+.142*sit*sin(12*t)+.112*shake+.03*scrape,.13+.225*bell(fall,.527,.116)-.169*settle,late),38,.73)
   spring(7,mix(.056*sin(a*3.2)+sweep+.325*shake+flee*(.215+.142*sin(a*4)),-.12+.19*bell(fall,.621,.13)-.148*settle,down),33)
   spring(20,.162*shake-.063*flee)
   spring(16,mix(.035+.126*snort+.099*blow+.21*rip+(.128+.06*sin(17*t))*sit+.013*sin(9*a),.16,down),32)
   spring(8,mix(.073+.23*swing+.71*gallop+.88*bell(act?u:-1,.488,.183)-.31*rebound+.96*sit+.27*wind,.24+.73*hit-.284*bell(fall,.642,.149)+.25*settle,late),21,.71)
   spring(21,(.128*sin(7*a)+.083*swing)*(1-down),18)
   for(let i=0;i<2;i++){
     const side=1-i*2
     const flap=sin(beat-.55*side)
     const drag=.048+.054*thud+.065*swing*side+.079*scrape+.067*blow+gallop*(.282+.43*flap)+.62*bell(act?u:-1,.36+.035*side,.17)
     spring(24+i,-.056*x[13+i]+.025*gallop*cos(beat-.61*side)+.019*rebound,22-i,.68)
     spring(13+i,(1-down)*clip(drag+.053*wind*sin(31*a+i),0,.566)+(i===0?.52*bell(fall,.488,.207)+.253*settle:0),gallop||act?34+i*3:21+i*2,.62)
   }
   for(let i=0;i<4;i++){
     const l=legs[i],hind=l.hind
     const slow=(i%2?.5:0)-(hind?(flee?.5:.248):0)
     const centre=mix(slow,(hind?.11:.586)+l.sign*.048-(!i||i===2?1:0),gait)
     const paw=warn&&i===1
     const lift=paw?bell(scratch,.267,.254):0
     const set=rest&&i===1?bell(fract(a*.51),.708,.097):0
     const track=paw?.319*ease(scratch/.32)-.59*ease((scratch-.3)/.29)+.271*ease((scratch-.65)/.35):0
     const home=(hind?-.676:.425)+track+.08*set+(walk?0:.044*l.sign)
     stepFoot(l,stride,centre,min(.565*stride,.536+.072*gait),
       walk?.151+.155*gait:0,walk?(hind?.246:.58):0,home,
       .238*lift+.066*set+.118*sit*(i===1?bell(u,.3,.178):0)+.266*down+.12*bell(down,.26,.26)+.036*sin(PI*down)+.159*rip*(!hind&&i===1)+.082*bell(fall,hind?.427:.61,.17),.43*lift+.155*down+.38*bell(fall,hind?.41:.582,.216))
   }
 }
 function render(){
   // Interpolate from the fixed state toward its tangent prediction.
   // The stance velocity is zero in world space, not in root space.
   for(let i=0;i<56;i++)out[i]=mix(x[i],x[i]+H*v[i],left/H)
   if(walk)for(let i=0;i<legs.length;i++)out[legs[i].slot]-=prevRun-x[79]
   if(bird){plumage();return}
   solve()
   chest.rotation.x=out[2]
   head.rotation.set(out[6],out[7],out[20])
   tail.rotation.set(out[8],out[21],0)
   if(dog)neck.rotation.set(out[15],out[18],0)
   jaw.rotation.x=out[16]
   tip.rotation.set(out[17],out[22],0)
   for(let i=0;i<2;i++){
     const p=pair[i]
     p.ear.rotation.set(out[9+i],0,out[11+i])
     p.coat.rotation.set(out[13+i],out[26+i],0)
     p.cloth.rotation.set(out[24+i],.146*out[13+i]*p.sign,out[13+i]*p.sign)
   }
   if(hare)archery()
   land()
 }
 function remember(s){
   lastMode=s.mode;prevRun=s.run||0;prevSpeed=s.speed||0;lastAim=s.aim||0;lastVy=s.vy||0
 }
 function reset(s){
   left=0;impact=0;init=true;time=s.t||0;seed=fract(sin((s.seed||0)*174.13)*481.91)*6.28
   remember(s)
   
   x.fill(0);v.fill(0);tick(s,0,1,0);init=false;render()
 }
 function update(dt,s){
   if(init||dt>.1||dt<0){reset(s);return}
   if(!dt)return
   left+=dt
   while(left>=H-1e-10){
     left=max(0,left-H);time+=H
     tick(s,left,1-left/dt,(s.run||0)-prevRun)
   }
   remember(s);render()
 }
 return {reset,update}
}
