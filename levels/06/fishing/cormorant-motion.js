// Cormorant Night. All axes local to the +Z bird. The caller owns the hip.
const {sin,abs,min,max,atan2}=Math, H=1/240
const clamp=x=>max(0,min(1,x))
function ramp(x,a,b){const u=clamp((x-a)/(b-a));return u*u*(3-2*u)}
const pulse=(x,a,b,c)=>ramp(x,a,b)*ramp(x,c,b)
const mix=(a,b,u)=>a+(b-a)*u
const perchFan=[1.505,1.326,1.184,1.075,-1.051,-.907,-.752,-.52,-.367,-.056]
const dartFan=[-1.35,-1.35,-1.35,-1.35,-.993,-.791,-.617,-.397,-.276,-.005]
const folded=[1.25,-1.465,1.695],dart=[1.01,1.58,1.65]
const edge=[.115,.075,.285],knife=[.15,.91,.44]
// Two urgent pulls then longer cycles, same clock across impacts.
function phase(t){return t<.625?t*3.2:2+(t-.625)*2.5}
function power(t){
  const u=phase(t)+20
  return pulse(u%1,0,.39,1)
}
function drive(t){
  const u=(phase(t)+20)%1
  return u<.53?u/.53:ramp(u,1,.53)
}
function coast(t){
  const u=(t+1.6)%1.6
  return ramp(u,.99,1.18)*ramp(u,1.59,1.42)
}
export function createCormorantMotion(T,J){
  const body={y:0,pitch:0,roll:0}
  const rest=Object.create(null),wings=[],vanes=[],legs=[]
  const q=new T.Quaternion(),parent=q.clone(),target=q.clone(),delta=q.clone(),e=new T.Euler()
  let seed=341
  function noise(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296-.5}
  function joint(name){
    if(!J[name])return null
    return rest[name]={target:J[name].quaternion,base:J[name].quaternion.clone()}
  }
  const neck=joint('neck1'),upper=joint('neck2'),head=joint('head'),jaw=joint('jaw'),tail=joint('tail')
  for(const side of ['L','R']){
    const s=side==='L'?1:-1
    legs.push({leg:joint('leg'+side),foot:joint('foot'+side),s})
    for(let i=0;i<3;i++)wings.push({last:q.clone(),now:q.clone(),joint:joint('wing'+side+(i+1)),s,i,b:14+wings.length*5,bias:.045*noise(),delay:.004*noise()})
    for(let i=0;i<10;i++){
      const primary=i>=4,n=primary?i-4:i
      const j=joint((primary?'prim':'sec')+side+n)
      const w=wings[wings.length-(primary?1:2)],bias=noise()
      if(j)vanes.push({j,i,s,w,u:n/(primary?5:3),bias,b:44+2*vanes.length})
    }
  }
  // 0–13 torso, gaze, legs and contact. 14–43 spars. Two channels per quill.
  const size=44+2*vanes.length
  const x=new Float64Array(size),v=new Float64Array(size),prev=new Float64Array(size),out=new Float64Array(size)
  let mode='',age=0,clock=0,flight=0,settle=9,shock=9,rem=0,init=false
  let vx=0,vy=0,face=1,carry=false,left=Infinity,length=0
  function spring(i,target,w=38,d=.85,limit=19){
    if(init){x[i]=prev[i]=target;v[i]=0;return}
    const speed=v[i]+H*w*(w*(target-x[i])-2*d*v[i])
    v[i]=max(-limit,min(limit,speed))
    x[i]+=v[i]*H
  }
  function enter(next,elapsed){
    const air=mode==='fly'||mode==='hit'
    if(next==='fly'||next==='hit'){
      if(!air)flight=elapsed
      if(next==='hit')shock=elapsed
    }else shock=9
    settle=next==='perch'&&mode==='land'?elapsed:9
    age=elapsed;mode=next
  }
  function tick(remaining,duration,X,Y,sign,grip){
    prev.set(x)
    const perch=mode==='perch',watch=mode==='watch',launch=mode==='takeoff',dive=mode==='dive'
    const under=mode==='under',air=mode==='fly'||mode==='hit',land=mode==='land'
    const timed=duration>0&&Number.isFinite(remaining)
    if(!timed)remaining=Infinity
    const k=timed?clamp(1-remaining/duration):0
    const a=launch?(timed?.35*k:age):0
    const brake=land?(timed?.4*k:min(age,.26)):0
    const impact=pulse(shock,0,.034,.14),recoil=pulse(shock,.055,.133,.26)
    const breath=sin(clock*2.83)+.18*sin(clock*5.66-.7)
    const dry=perch?age%7.7:0
    const spread=ramp(dry,1.73,2.62)*ramp(dry,4.28,3.38)
    const crouch=pulse(a,0,.066,.14),push=ramp(a,.075,.198)
    const throwOut=pulse(a,.09,.18,.31)
    const flare=pulse(brake,0,.155,.39)
    const plant=ramp(brake,.196,.28)
    const sink=pulse(settle,0,.059,.245)
    const tilt=atan2(-Y,max(.01,abs(X)))
    const turn=dive?tilt:under?-.22*ramp(remaining,.18,0):0
    const glide=air?coast(flight):0
    const load=air?(power(flight-.146)-.49)*(1-glide):0
    const bank=sign*(.155*impact-.064*recoil+.04*glide)
    const reach=air?min(.24,max(-.28,tilt*.48)):0
    const pitch=air?.52+reach-.055*load+.28*impact-.105*recoil:
      dive||under?.54+turn:launch?.265+.21*crouch+.275*push:land?.49*(1-ramp(brake,0,.16))-.08*pulse(brake,0,.142,.25):
      watch?.16+.115*ramp(remaining,.3,0):.025*breath+.21*sink
    const y=air?.116*load+.025*glide-.086*impact+.029*recoil:launch?.2*throwOut+.0045*crouch:land?.146*pulse(brake,0,.085,.352):0
    spring(0,y,57);spring(1,pitch,51,.85,16);spring(2,bank,45)
    const look=perch?pulse(clock%4.5,.41,.69,1.32)-.75*pulse(clock%4.5,2.64,3.05,3.93):0
    const shake=perch?sin(clock*39)*pulse(dry,4.25,4.48,4.77):0
    const aim=watch?.17+.22*sin(age*6.13)+.14*ramp(remaining,.42,.04):0
    const lower=air?1.05+(.36+.032*grip)*load+.08*grip-.14*impact:
      dive||under?1.12:launch?.68+.075*crouch+.6*push:land?1.08-.78*ramp(brake,0,.21):
      watch?.49+.46*aim:.09+.05*breath+.08*look+.19*sink
    const upperAngle=air?-.16+.23*load-.07*impact:dive||under?-.12:
      launch?-.24+.12*push:land?-.12+.27*flare:watch?-.34+aim*.48:-.06+.06*look
    const gaze=air?reach*.55+.07*grip+.05*impact:dive||under?turn+.045:
      land?.08+.1*flare:watch?aim:launch?.18+.13*crouch-.17*push:.025+.15*look+.08*grip+.05*shake
    spring(3,lower,53,.85,14);spring(4,upperAngle,41);spring(5,gaze,46)
    spring(6,(watch?.19*sin(age*3.3):.45*look+.075*shake)*(grip?.35:1)*-sign,31)
    spring(7,grip?.155:under?.155*ramp(remaining,.2,.11):dive?.25*ramp(remaining,.16,.03):.024*max(0,breath),55)
    spring(8,air?-.21+.085*load+.12*impact:dive||under?-.25-.17*pulse(age,0,.113,.34):land?-.19*flare:
      launch?-.15*push-.13*crouch:watch?-.06:.045*breath,24)
    // Leg and toe angles are absolute to keep the feet planted through breathing.
    const trail=air||dive||under?1:launch?ramp(a,.12,.27):land?ramp(brake,.165,.078):0
    const forward=.58*flare*(1-plant)
    const leg=1.43*trail+turn-forward-.14*crouch
    spring(9,leg,54,.85,15);spring(10,3.1*(land?0:trail)+turn-.16*flare*(1-plant)+.42*throwOut,48,.85,17)
    if(!init){
      v[10]=max(v[9]-19,min(v[9]+19,v[10]))
      x[10]=prev[10]+H*v[10]
    }
    spring(11,.03*trail*sin(clock*6),37)
    // Ease the last few millimetres onto the post on the contact sample.
    if(land&&timed){
      x[13]=.019*pulse(k,.52,.86,.98)
      v[13]=0
      if(init)prev[13]=x[13]
    }else spring(13,0,45)
    if(land&&brake>.32){
      const lock=ramp(brake,.32,.389)
      x[0]*=1-lock;x[9]*=1-lock;x[10]*=1-lock;x[11]*=1-lock
    }
    for(let n=0;n<6;n++){
      const w=wings[n],{i,b,s}=w,near=s===-sign
      const delay=i*.069+w.delay+(near?0:.024)
      let lift=0,sweep=0,twist=0,fold=0,tuck=0
      if(perch||watch){
        const z=settle-delay*.55-(near?0:.038)
        const rest=ramp(z,i===0?.025:.095,i===0?.225:.34)
        const ruffle=.075*pulse(z,.34,.41,.53)+.048*abs(shake)
        fold=rest*(1-spread)-ruffle
        lift=(i===0?.55:i===1?1.07:1.34)*(1-rest)+spread*((i===0?.55:i===1?.37:-.46)+.08*sin(clock*7-delay*16))
        sweep=spread*.43
        twist=-.12*spread
      }else if(launch){
        fold=ramp(a,.145+.22*delay,0)
        const drive=ramp(a-.54*delay,.136,.284)
        lift=mix(i===0?.82:i===1?1.36:1.58,i===0?-.44:i===1?-.93:-1.22,drive)*(1-fold)
        sweep=.28-.43*drive;twist=-pitch*push
      }else if(dive||under){
        tuck=under?1:ramp(age-.43*delay,-.02,.29)
        lift=-(1-tuck)*(i===0?.28:i===1?.6:.85)
        sweep=.46*(1-tuck);twist=-.49
      }else if(land){
        const z=brake-delay*.59
        const check=pulse(z,.075,.19,.319)
        lift=(i===0?.57:i===1?1.12:1.4)-(i===0?.62:.87)*check
        sweep=(near?.23:-.055)-.19*check;twist=-.16+.12*check
      }else if(air){
        const t=flight-delay-.064,down=power(t),u=(phase(flight-.104)+20)%1
        const recover=pulse(u,.41,.69,.99)
        const effort=1-.065*ramp(flight,.83,.3)+.012*(min(11,max(7,abs(X)))-9)
        const high=i===0?.66:i===1?1.14:1.45
        const low=i===0?-.65:i===1?-1.06:-1.38
        lift=mix(mix(high,low,down)*effort,i===0?.19:i===1?.49:.52,glide)
        lift+=(near?-.065:.065)+s*bank+.45*pulse(shock-delay*.4,0,.073,.23)
        sweep=mix(.24-.34*power(flight-.148)+(i===1?-.31:.39)*recover,.28,glide)
        twist=-.78+.12*down-.14*recover
      }
      spring(b,lift+w.bias*(1-fold-tuck),53,.84,25)
      spring(b+1,sweep,49);spring(b+2,twist,43)
      spring(b+3,fold,48,.94,7);spring(b+4,tuck,43,.93,6)
    }
    // A shoulder drive carries the whole articulated span through bottom
    // dead centre. It does not increase the elbow or wrist's relative speed.
    spring(12,air?(.37-.91*drive(flight-.11))*(1-glide)+.07*glide*sin(16*flight):0,47)
    solveWings(x)
    for(let n=0;n<vanes.length;n++){
      const {b,w,i,u,bias}=vanes[n],p=w.b
      const open=1-x[p+3]-x[p+4]
      const drag=-Math.tanh(v[p]*.085)
      const fan=perchFan[i]*max(0,x[p+3]+(i<4?-.036:0)*min(0,v[p+3]))+dartFan[i]*x[p+4]
      spring(b,fan+open*(u-.5)*(.15-.12*glide)+.06*shake,65,.84)
      spring(b+1,open*drag*(.075+.115*u)+shake*(.08+.035*bias),32-7*u+3*bias,.79)
    }
  }
  function rotate(j,a,y=0,z=0){
    if(j)j.target.copy(j.base).multiply(delta.setFromEuler(e.set(a,y,z,'XYZ')))
  }
  function write(){
    for(let i=0;i<size;i++)out[i]=mix(prev[i],x[i],rem/H)
    body.y=out[0]+out[13];body.pitch=out[1];body.roll=out[2]
    rotate(neck,out[3]);rotate(upper,out[4]-out[3],out[6]*.3)
    rotate(head,out[5]-out[4]-out[1],out[6]*.7,-out[2]*.7)
    rotate(jaw,out[7]);rotate(tail,out[8],-out[2]*.56)
    for(let n=0;n<2;n++){
      const {leg,foot,s}=legs[n],a=out[9]+s*out[11]
      rotate(leg,a-out[1]);rotate(foot,out[10]-a)
    }
    for(let n=0;n<6;n++){
      const {joint:j,last,now}=wings[n]
      if(j)j.target.copy(j.base).multiply(delta.slerpQuaternions(last,now,rem/H))
    }
    for(let n=0;n<vanes.length;n++){
      const {j,s,b}=vanes[n]
      rotate(j,out[b+1],s*out[b],s*out[b+1])
    }
    return body
  }
  function solveWings(out){
    // Sweep each spar around the chest, then turn the chord edge down.
    // Back fold reverses the forearm. The water fold keeps it pointing aft.
    for(let n=0;n<6;n++){
      const {last,now,b,i,s}=wings[n],f=out[b+3],d=out[b+4],open=1-f-d
      if(!i)parent.identity()
      q.setFromEuler(e.set(out[b+2]*open-1.57*f-1.56*d,s*(folded[i]*f+dart[i]*d),0,'YXZ'))
      q.multiply(delta.setFromEuler(e.set(0,s*(out[b+1]*open+edge[i]*f+knife[i]*d),s*(out[b]+out[12]*open),'ZYX')))
      target.copy(parent).invert().multiply(q)
      if(init)now.copy(target)
      last.copy(now)
      // Limit local rotation even when an interruption reverses two spars.
      now.rotateTowards(target,20*H)
      parent.copy(q)
    }
  }
  function remember(b){
    length=b.length||0;left=b.t??Infinity
    vx=b.vx||0;vy=b.vy||0;face=b.face===-1?-1:1;carry=b.carrying?1:0
  }
  function reset(b){
    remember(b)
    clock=flight=rem=0;mode='';settle=shock=9
    enter(b.mode,max(0,length-left))
    clock=age
    init=true;tick(left,length,vx,vy,face,carry);init=false
    return write()
  }
  function update(dt,b){
    if(!mode||dt>.1||dt<0)return reset(b)
    const end=b.t??Infinity,len=b.length||0
    const restart=mode===b.mode&&len&&Number.isFinite(left)&&Number.isFinite(end)&&end>left+.001
    let change=mode!==b.mode||restart
    const changed=change
    // Sample the old state up to the exact boundary inside this frame.
    const since=len&&Number.isFinite(end)?max(0,len-end):dt
    const start=max(0,dt-since),offset=max(0,since-dt)
    rem+=dt
    while(rem>=H-1e-10){
      rem-=H
      const elapsed=dt-rem
      if(change&&elapsed>start+1e-9){
        enter(b.mode,elapsed-start-H+offset)
        change=false
      }
      age+=H;clock+=H;settle+=H;shock+=H
      if(mode==='fly'||mode==='hit')flight+=H
      const u=dt&&!changed?elapsed/dt:1
      if(change)tick(left-elapsed,length,vx,vy,face,carry)
      else tick(end+rem,len,mix(vx,b.vx||0,u),mix(vy,b.vy||0,u),b.face===-1?-1:1,b.carrying?1:0)
    }
    if(change)enter(b.mode,dt-start-rem+offset)
    remember(b)
    return write()
  }
  function dispose(){
    for(const n in rest)rest[n].target.copy(rest[n].base)
    mode=''
  }
  return {update,reset,dispose}
}
