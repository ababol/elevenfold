// The Binding Griffin. The animal faces local +Z. Positive X rotation bows.
// Timings in seconds, distances in metres. Only the caller owns the root.
const {sin,cos,min,max,abs,atan2,acos,asin,hypot,PI}=Math
const H=1/720,TAU=PI*2
const clamp=(x,a=0,b=1)=>max(a,min(b,x))
function ramp(x,a,b){const u=clamp((x-a)/(b-a));return u*u*(3-2*u)}
const mix=(a,b,u)=>a+(b-a)*u
const pulse=(t,a,b,c)=>ramp(t,a,b)*ramp(t,c,b)
const bookTimes={stampWarn:1.05,stamp:.5,flockWarn:1,flock:.9,foldWarn:1,unfold:.5,
  turnHall:3.2,lampsOut:3.2,clawWarn:1,claw:.4,stabWarn:1.1,stab:.4}
const duration={...bookTimes,roar:1.4,turnWarn:1.15,turn:.55,sweepWarn:.75,sweep:.4,quillWarn:1,quill:1.2,pounceWarn:1,pounce:1,land:.5,hurt:.6,fallen:2}
const volleys=[.16,.52,.88]
const foldX=[.292,.285,.232,.169,.104,.057,0],foldY=[.054,-.032,-.131,-.228,-.328,-.42,-.516],foldZ=[.378,.325,.234,.155,.089,.046,0]
// Local quill rotations at rest on the road. Roll each curved vane
// onto its broad face, grading the bend from the wrist to the little finger.
const laid=[[.984,-.914,-1.197],[.719,-.816,-1.104],[.473,-.857,-1.176],
  [.171,-.887,-1.31],[-.077,-.935,-1.413],[-.49,-.924,-1.708],[-.812,-.916,-1.89]]
const cloakYaw=[-.055,-.126,-.237,-.44,-.72,-.99,-1.32,4.13,4.76,3.98,3.37,2.93]
const skew=[.016,.014,.011,.007,.004,.002,0]
// Body, chest, cervical chain, face, tail, targeting. Each wing owns
// its arm, forearm, hand, fan and twelve quills. Foot channels are in
// task space so spring lag on the torso never pulls a toe off its mark.
export function createGriffinMotion(T,J,options={}){
  const beak={x:0,y:0},events={flock:false,page:false,bite:0,volley:0,volleys:[],dust:false,strike:false}
  const withers=J.chest.position.clone()
  const rest=J.body.position.clone(),collar=J.neck1.position.clone(),nape=J.neck2.position.clone()
  const V=()=>new T.Vector3(), Q=()=>new T.Quaternion()
  const q=Q(),u=Q(),chestQ=Q(),chestP=V(),tmp=V(),p=V(),axis=V().set(1,0,0),upAxis=V().set(0,1,0),e=new T.Euler()
  const wings=[],legs=[]
  // Contact samples on the brass ferrule and both tines of the silk fork.
  const fork=[[.09,.17,-.135],[.21,.32,-.156],[.33,.46,-.156],[.45,.6,-.12],
    [.54,.76,-.065],[.61,1.4,.01],[.64,1.35,.27]].map(a=>V().fromArray(a))
  const tailBase=V()
  function braceTail(){
    tailBase.copy(J.tail1.position).applyQuaternion(J.body.quaternion).add(J.body.position)
    for(let i=0;i<3;i++){
      q.multiplyQuaternions(J.body.quaternion,J.tail1.quaternion)
      p.copy(J.tail2.position).applyQuaternion(q).add(tailBase)
      p.add(tmp.copy(J.tail3.position).applyQuaternion(q.multiply(J.tail2.quaternion)))
      let lift=clearance(p,.157)
      p.add(tmp.copy(J.tail4.position).applyQuaternion(q.multiply(J.tail3.quaternion)))
      lift=max(lift,clearance(p,.169))
      q.multiply(J.tail4.quaternion)
      for(const point of fork)lift=max(lift,clearance(tmp.copy(point).applyQuaternion(q).add(p),.015))
      if(lift<.0001)break
      J.tail1.rotation.x+=min(.32,lift)
    }
  }
  function clearance(point,radius){
    return (radius-point.y)/max(.37,tailBase.z-point.z)
  }
  // Target history gives follow-through even at a hard mode boundary.
  // Joint acceleration still acts immediately on the next link.
  const history=new Float64Array(128*124),lag=new Uint8Array(124)
  lag.set([0,5,0,2,6,24,17,45,65,84,38,81])
  lag.set([34,59,86,117,27,54,84,112],15)
  let frame=0
  const x=new Float64Array(169),v=x.slice(),acc=x.slice()
  for(let k=0;k<2;k++){
    const s=1-2*k,side=k?'R':'L',j=n=>J['wing'+side+n]
    const wing={s,b:32+46*k,pivot:j(1).position.clone(),crest:J['crest'+side],a:j(1),b2:j(2),c:j(3),d:j(4),quills:[]}
    for(let i=0;i<12;i++)wing.quills.push(J[(i<7?'prim':'sec')+side+(i%7)])
    wings.push(wing)
    lag.set([19,16,24,32,49,61,23,47,105,98],wing.b)
    for(let i=0;i<12;i++)lag.fill(i<7?74+2*i:64+2*(i-7),wing.b+10+i*3,wing.b+13+i*3)
    for(const front of [true,false]){
      const limb=n=>J[(front?'fore':'hind')+side+n]
      const a=limb(1),b=limb(2),c=limb(3),d=limb(4)
      const dir=j=>atan2(-j.position.z,-j.position.y)
      legs.push({a,b,c,d,socket:a.position.clone(),s,front,i:124+legs.length*7,offset:(front?.25:0)+k*.5,
        home:front?1.7094+.145*s:-1.828-.148*s,height:front?.27387:.306,
        l:b.position.length(),r:c.position.length(),beta:dir(b),gamma:dir(c),
        origin:V(),wrist:V(),plane:Q(),step:0,start:0,end:0,anchor:0})
    }
  }
  let init,mode,prepared,launch,fromLow,age,left,rem,hit,phase,beat,walk,track,speed,vy,previous={},settled
  function spring(i,target,w=27,parent=-1,coupling=.055,d=.855,limit=15){
    if(lag[i]){
      const index=i*128
      if(init)history.fill(target,index,index+128)
      history[index+frame]=target
      target=history[index+((frame-lag[i])&127)]
    }
    if(init){x[i]=target;v[i]=acc[i]=0;return target}
    const inertia=parent<0?0:clamp(acc[parent]*coupling,-62,62)
    const a=w*w*(target-x[i])-2*d*w*v[i]-inertia
    const old=v[i]
    v[i]=clamp(old+H*a,-limit,limit)
    acc[i]=(v[i]-old)/H
    return x[i]+=v[i]*H
  }
  // Paper and shadow cues use the same channels and history as the reader.
  // Resting values are explicit here so the last links can actually come to rest.
  // 156 packet width, 157 overhead reach, 158 folded wing, 159 wrap,
  // 160 crouch compression, 161/162 neck coil and extension, 163 page arc,
  // 164 horizontal line of the shadow thrust, 165 rear, 166 high hook,
  // 167 support under the shadow hand, 168 release of the cloak.
  const key=x.slice(),startFold=x.slice()
  function book(b,t){
    const m=mode,near=b.face===1?-1:1,side=b.side===-1?-1:1
    const length=b.length||duration[m],time=t/length
    const goal=clamp(b.headY??2,1.15,2.8),low=(2.8-goal)/1.65
    const stamp=m==='stamp'||m==='stampWarn',flock=m==='flock'||m==='flockWarn'
    const fold=m==='foldWarn'||m==='unfold',claw=m==='clawWarn'||m==='claw'
    const stab=m==='stabWarn'||m==='stab',warn=m.endsWith('Warn')
    if(init)for(const l of legs){l.anchor=l.step=0}
    const hitTime=stamp&&!warn?time:0
    const rear=stamp?(warn?ramp(time,.04,.39):ramp(time,.35,0)):0
    const slam=pulse(hitTime,.13,.399,.835)
    const close=flock?(warn?ramp(time,.01,.238):ramp(time,.181,0)):0
    const burst=m==='flock'?ramp(time,0,.18)*ramp(time,.88,.48):0
    const shiver=close*.024*sin(52*t)*ramp(time,.1,.4)
    const freeze=claw||stab
    const hold=freeze?(warn?ramp(time,0,.26):ramp(time,.34,0)):0
    const thrust=m==='stab'?pulse(time,-.03,.22,.85):0
    const rake=m==='claw'?pulse(time,0,.29,.88):0
    key.fill(0)
    key[23]=near
    key[13]=goal
    key[12]=1
    key[0]=-.55*low
    key[1]=.067*low
    key[5]=.04*low
    key[7]=.665*low
    key[8]=.105-.125*low
    key[11]=.046
    key.set([.08,0,-.57,-.76],15)
    for(const l of legs)key[l.i+2]=-(l.front?.52:.27)*low
    if(stamp){
      key[157]=1;key[165]=rear
      key[0]=mix(key[0],.79,rear)-(.29-.22*low)*slam-.19*pulse(warn?time:1,0,.09,.19)
      key[1]=mix(key[1],-1.09,rear)+.04*slam
      key[3]=-.73*rear+.108*slam
      key[5]=mix(key[5],.15,rear)+.052*slam
      key[7]=mix(key[7],.66,rear)+.19*slam
      key[8]=.72*rear
      key[9]=-.53*rear
      key[12]=1-rear
      key.set([.08+.43*rear,.08*rear,-.57-.29*rear,-.76+.36*rear],15)
      for(const l of legs)if(l.front){
        const i=l.i,lead=l.s===near
        const rise=warn?ramp(time,lead?.036:.095,lead?.36:.427):ramp(time,.36,0)
        const arc=sin(PI*rise)
        key[i]=rise*(lead?.44:.97)+arc*.78
        key[i+1]=rise*(lead?3.11:2.79)
        key[i+2]=mix(-.52*low,lead?.44:.39,rise)-.39*slam
        key[i+3]=rise*(lead?1.12:1.03)
        key[i+4]=.29*rise
        key[i+5]=.17*rise
      }
    }
    if(flock){
      key[159]=close;key[168]=warn?0:1
      key[0]-=(.33-.19*low)*close-shiver
      key[3]=-.235*close+.13*burst
      key[7]-=.16*close
      key[15]+=.38*close
      key[16]+=.82*close
      key[17]+=.28*close
      key[18]+=.11*close
      key[19]=.79*close
      key[20]=.87*close
    }
    if(freeze){
      key[157]=claw?.4:0
      key[167]=claw?side*hold:0
      const rock=claw?hold:0,coil=stab?hold:0
      key[161]=coil;key[162]=thrust
      if(stab)key[164]=warn?ramp(time,.25,.44):ramp(time,.72,.44)
      key[0]=mix(mix(key[0],.04,rock),-.32,coil)-.14*rake+.3*thrust
      key[1]=mix(mix(key[1],-.22,rock),.075,coil)
      key[3]=-.56*rock-.22*coil+.42*thrust+.34*rake
      key[5]=-.18*rock+.14*coil
      key[7]=mix(key[7],.47,rock)-.88*coil+(.76-.61*low)*thrust
      if(claw)key[7]=mix(key[7],.04,warn?pulse(time,0,.065,.235):pulse(time,.05,.33,.74))
      key[8]=-.27*rock+1.37*coil-.21*thrust
      key[9]=-.16*rock-1.08*coil-1.12*thrust
      key[12]=claw?(warn?ramp(time,.09,0):ramp(time,.66,.94)):1-hold-thrust
      key[15]=-.16*rock+.36*coil
      key[16]=-.62*rock+.11*coil
      if(claw)for(const l of legs)if(l.front){
        const hand=l.s===side,i=l.i
        const raising=warn?ramp(time,.105,.27):1
        key[i]=(hand?1.13:0)*rock*raising+(hand?1.77:0)*rake*ramp(time,.65,.38)
        key[i+1]=(hand?2.89:0)*rock*raising+(hand?.75:0)*rake
        key[i+2]=hand?-1.27*rock-.94*rake:.32*rock-.27*low*(1-rock)
        // The shadow fingers read the same palm contraction on impact.
        key[i+4]=hand?(warn?.35*pulse(time,0,.31,.49):-.24*ramp(time,.015,.19)*ramp(time,.76,.54)):0
      }
    }
    if(m==='turnHall'){
      const sec=time*3.2,hook=ramp(sec,.015,.39),release=ramp(sec,2.88,3.15)
      const reach=hook*(1-release),drag=ramp(sec+.05,.45,2.9)
      const follow=ramp(sec,.57,2.97),strain=sin(drag*PI)
      // The leading shoulder carries the wrist around the outside of
      // the breast. The sternum follows after the edge has started moving.
      const high=reach*ramp(drag,.84,0)
      key[166]=side*high
      key[0]=mix(key[0],-.04-.16*strain,reach)+.21*high
      key[1]=mix(key[1],-.115+.132*follow,reach)-.245*high
      key[2]=side*.13*strain
      key[3]=(.08-.35*follow)*reach
      key[4]=side*.095*strain
      key[5]=-.073*reach+.18*high
      key[6]=side*(.14+.59*follow)*reach
      key[7]=mix(key[7],.52,reach)+.37*high
      key[9]=-.11*reach-.52*high
      key[10]=side*(.04+.61*drag)*reach
      key[12]=1-reach
      key[19]=-.37*side*strain
      key[20]=-.42*side*strain
      key[157]=reach
      key[163]=side*(.34+2.35*drag-.31*high)*reach
      for(const l of legs)if(l.front&&l.s===side){
        const i=l.i
        key[i]=1.23*reach+2.18*high
        key[i+1]=(4.91+.18*strain)*reach+1.68*high
        key[i+2]=mix(key[i+2],-1.92,reach)
        key[i+3]=(-1.04+.72*drag)*reach+1.65*high
        key[i+4]=.28*reach
        key[i+5]=.39*reach
      }
    }
    if(m==='lampsOut'){
      const sec=time*3.2
      let stretch=0,aim=0,nip=0,gape=0,high=0
      for(let j=0;j<3;j++){
        const d=sec-(.22+.29*j)
        const lunge=pulse(d,-.218,-.044,.092)
        stretch+=lunge
        aim+=(j===0?-.63:j===1?.79:0)*lunge
        nip+=pulse(d,-.287,-.166,-.023)
        gape+=pulse(d,-.292,-.199,-.153)
        if(j===2)high=lunge
      }
      const dim=ramp(sec,.837,1.015)
      key[0]=-.16+.26*stretch-.26*dim+.21*high
      key[1]=-.094*stretch+.079*dim
      key[3]=.16*stretch-.15*dim-.57*aim
      key[5]=-.14*stretch
      key[6]=aim*.44
      key[7]=-.31*stretch+.84*dim-.41*aim
      key[8]=-.19*stretch
      key[9]=-.84*nip-.55*pulse(sec,.174,.342,.467)-.55*pulse(sec,.454,.634,.759)-.36*dim
      key[10]=aim
      key[11]=.83*gape
      key[12]=0
      key[15]+=.14*stretch
      key[16]+=.18*stretch
      key[161]=.28*high
    }
    for(const {b:i,s} of wings){
      const front=near===s
      const spread=burst+rear*.31
      const wrap=close+shiver
      const arm=mix(1.23,front?.39:-.29,spread)-2.29*wrap
      const elbow=mix(.093,front?.34:-.41,spread)-1.03*wrap
      const wrist=mix(.821,front?.01:-1.32,spread)-1.65*wrap
      const shut=1-close-spread
      key.set([1.49-.24*spread-.29*wrap,arm,.083*low+.25*spread-.32*wrap+.26*rear,
        elbow-arm,wrist-elbow,.011-.065*burst,shut,0,0,.053],i)
      for(let f=0;f<12;f++){
        const a=i+10+f*3,l=f%7,primary=f<7
        const wave=burst*.235*sin(t*24-f*.73)
        key[a]=(primary?foldX[l]*shut:0)+wave
        key[a+1]=(primary?(foldY[l]-s*skew[l])*shut-.039*l*close:
          (.11-.054*l)*shut+min(0,wrist-elbow)*.83*(1-l/4)*spread)+wave*.36
        key[a+2]=(primary?foldZ[l]*shut:0)+wave*.55
      }
    }
    if(fold){
      // Hold the previous crease absolutely stationary between snaps.
      const back=m==='unfold',snap=min(.115/length,.19)
      const openTime=t/min(length,.55)
      const crease=(a,c)=>back?ramp(openTime,c+.19,c):ramp(time,a,a+snap)
      const wing=crease(.061,.425),legsIn=crease(.337,.425),line=crease(.591,.08),flat=crease(.836,.08)
      // Fold the second tail link through the upper half circle.
      // Return the neck along the spine, then counterturn the skull.
      key.set([-.72,0,0,0,0,0,0,-1.89,3.35,0,0,0,0,2,0,1.98,1.53,-1.31,-.63],0)
      for(const {b:i} of wings){
        key.fill(0,i,i+46)
        key[i]=.15
        key[i+1]=-.18
        key[i+3]=.17
        key[i+4]=-.23
      }
      for(const l of legs)key[l.i+2]=l.front?-.92:.48
      key[160]=1;key[156]=1;key[158]=1
      for(let i=0;i<key.length;i++){
        const k=i===23?0:i===156||i>=7&&i<=14?flat:
          i>=15&&i<=22?line:i===158||i===1||i===4||i>=32&&i<124?wing:legsIn
        x[i]=mix(startFold[i],key[i],k)
        if(i<124)history[128*i+frame]=x[i]
        v[i]=acc[i]=0
      }
    }else{
      const rate=warn?38:stamp?63:freeze?52:m==='lampsOut'?62:39
      const stop=m==='lampsOut'?1.2/3.2*length:m==='clawWarn'?max(.5*length,length-.32):m==='stabWarn'?max(.5*length,length-.36):Infinity
      const rest=stop===Infinity?0:ramp(t,stop-min(.075,length*.08),stop)
      for(let i=0;i<key.length;i++){
        const foot=i>=124
        spring(i,key[i],foot&&!warn&&stamp?79:rate,foot||i===0?-1:i-1,.012,foot?1:.91,foot?52:19)

        if(rest>0){
          x[i]=mix(x[i],key[i],rest)
          v[i]*=1-rest;acc[i]*=1-rest
        }
      }
      if(m==='stamp'){
        // Keep the last centimetres airborne until both palms land together.
        const fall=ramp(time,.36,.46)
        for(const {front,i} of legs)if(front){
          x[i]*=1-fall
          x[i+1]=max(.004+.08*(1-fall),x[i+1])*(1-fall**4)
          if(time>=.46)x[i]=x[i+1]=v[i]=v[i+1]=0
        }
      }
    }
  }
  function enter(b,t){
    fromLow=!init&&mode==='low'&&b.mode==='pounceWarn'?clamp((2.8-x[13])/1.65):0
    launch=!init&&mode==='pounceWarn'&&b.mode==='pounce'
    prepared=init||mode==='sweepWarn'&&b.mode==='sweep'&&previous.side===b.side
    if(init)for(const leg of legs)leg.returning=false
    else if(mode==='sweepWarn'&&!prepared){
      for(const leg of legs)leg.returning=leg.front&&leg.lift>1.5
    }
    if(b.mode==='foldWarn'||b.mode==='unfold'){
      if(init||b.mode==='unfold'){
        startFold.fill(0)
        startFold[23]=b.face===1?-1:1
        startFold[12]=1
        startFold[13]=b.headY??2
        const low=(2.8-startFold[13])/1.65
        startFold[0]=-.55*low;startFold[7]=.665*low
        startFold.set([.08,0,-.57,-.76],15)
        for(const {b:i,s} of wings){
          startFold.set([1.49,1.23,.083*low,-1.137,.728,.011,1],i)
          for(let l=0;l<7;l++)startFold.set([foldX[l],foldY[l]-s*skew[l],foldZ[l]],i+10+l*3)
        }
      }else startFold.set(x)
    }
    if(b.mode==='gustWarn')startFold.set(x)
    mode=b.mode||'idle';age=t;settled=false
    if(mode==='hurt'||b.flash>0)hit=t
  }
  function tick(b,t){
    frame=(frame+1)&127
    // The downbeat is keyed to the wave. Give the rebound back to the
    // normal reading springs with the stroke still in their history.
    const returning=mode==='gust'&&left<=.278
    if(options.windPose&&(mode==='gustWarn'||mode==='gust'&&!returning)){
      options.windPose(mode==='gustWarn'?-left:.45-left,b,key,wings,legs)
      const k=init||mode==='gust'?1:ramp(b.length-left,0,.37)
      for(let i=0;i<key.length;i++){
        x[i]=mix(startFold[i],key[i],k)
        if(i<124)history[128*i+frame]=x[i]
        v[i]=acc[i]=0
      }
      for(const leg of legs)place(leg,0,0)
      return
    }
    if(bookTimes[mode])return book(b,t)
    for(let i=156;i<x.length;i++)spring(i,0,i===157?14:28)
    const m=returning?'low':mode,down=m==='fallen',idle=m==='idle',roam=m==='roam',air=m==='pounce'
    const fanCast=m==='quillWarn'||m==='quill',drawing=m==='turnWarn'
    const offer=m==='low'||m==='high'||fanCast||drawing||idle&&b.headY!=null
    const side=b.side===-1?-1:1,near=b.face===1?-1:1
    const rage=clamp(((b.phase||1)-1)*.5),power=1+.18*rage
    const goal=clamp(b.headY??(m==='low'?1.15:fanCast?1.55:drawing?2:2.8),1.15,2.8)
    // During the lowering, sample the 130 px/s descent at substep time.
    // The final sample still uses the rules' own beak height.
    const low=offer?(2.8-(returning?max(goal,2.8-6.5*(.45-left)):goal))/1.65:0
    // Keep the offer postures distinct even with identical aiming heights.
    const bow=m==='low'?1:0,stretch=m==='high'?1:0
    // A weight shift leads the extremities. Seconds at either end stay
    // fixed on long cues, leaving the middle free to stretch with length.
    const warning=m.endsWith('Warn')
    const length=b.length||duration[m]||1
    const windupTime=min(.12,length*.3),plant=min(.153,length*.39)
    const gather=warning?pulse(t,0,.053,plant):0
    const arrive=warning?ramp(t,.018,plant):1
    const tension=warning?ramp(t,min(.25,length*.5),length-windupTime):0
    const tremor=warning?(.12+.88*tension)*sin(34*t+8*t*t/length)*arrive:0
    const pull=warning?ramp(left,windupTime,.034):0
    // Joined cue clocks. Anticipate contact across warning/action seams.
    const turn=m==='turnWarn'?-left:m==='turn'?t:8
    const claw=m==='sweepWarn'?-left:m==='sweep'?t:8
    const quill=m==='quillWarn'?-left:m==='quill'?t:8
    const jump=m==='pounceWarn'?-left:air?t:m==='land'?1+t:8
    const guard=m==='guard',hurt=m==='hurt'?pulse(t,-.04,.132,.57):0
    const sting=down?0:pulse(hit,0,.053,.31)
    const roar=m==='roar'?ramp(t,.08,.36)*ramp(t,1.34,.83):0
    const inhale=m==='roar'?pulse(t,0,.139,.322):0
    const cry=roar*(1+.085*sin(t*24))
    const crouch=m==='pounceWarn'
    const coil=crouch?arrive+.032*pull:ramp(jump,.093,-.035)
    // Three and a half hip shifts across the hold. Lead the springs so
    // the haunches are already coming down as the last 120 ms begin.
    const hold=max(.36,length-windupTime-.25)
    const cycle=TAU*clamp(hold/.18,3,3.5)/hold
    const wriggle=cycle*(t+.029-(.25+length-windupTime)/2)
    const rock=crouch?ramp(t,.124,.218)*(.52+.48*tension)*ramp(left,windupTime,.162):0
    const squat=crouch?arrive:0
    const keepLow=fromLow*(1-arrive)
    const drive=pulse(jump,-.036,.057,.27)
    const flight=ramp(jump,-.04,.19)*ramp(jump,1.01,.76)
    const descend=flight*clamp(-vy/8)
    const flare=pulse(jump,.56,.882,1.15)
    const thud=pulse(jump,.974,1.062,1.391)
    const recover=pulse(jump,1.237,1.39,1.59)
    const brace=m==='sweepWarn'?arrive*(1+.07*pull):prepared?ramp(claw,.054,-.032):0
    const slash=pulse(claw,-.042,.045,.348)*(prepared||warning?1:ramp(t,0,.112))
    const wind=drawing?arrive+.16*pull:ramp(turn,.136,-.025)
    const page=pulse(turn,-.025,.165,.545)
    let spray=0
    for(const beat of volleys)spray+=pulse(quill,beat-.162,beat-.057,beat+.109)
    const load=m==='quillWarn'?arrive:ramp(quill,1.18,.97)
    const twitch=warning?arrive*(.28+.18*tremor):0
    const flick=(drawing||m==='sweepWarn')?twitch*side:0
    const cringe=down?pulse(t,-.09,.18,.43):0
    const last=down?pulse(t,.186,.445,.74):0
    const sink=down?ramp(t,.51,.985):0,foldNeck=down?ramp(t,.889,1.456):0
    const quiet=down?ramp(t,1.64,.63):1
    const breath=quiet*sin(beat),sway=quiet*sin(beat*.682)
    const stride=TAU*walk,walking=roam?clamp(abs(speed)/.55):0
    const bob=walking*cos(stride*2-.5)
    // Ease down to the line, scan, return in a saccade, check the reader.
    const line=roam?t%(2.66-.37*rage):0
    const read=ramp(line,.08,.54)*ramp(line,1.97,1.71)
    const scan=read*(-.42+.88*ramp(line,.42,1.35)-.92*ramp(line,1.35,1.49)+.44*ramp(line,1.5,1.84))
    const glance=idle?pulse(phase%3.61,1.51,1.63,2.35):0
    const watch=roam?pulse(line,1.79,1.98,2.28):0
    const peek=guard?pulse(t%2.25,.51,.925,1.49):0
    const pride=idle||guard||roam?1:0
    const tall=spring(29,pride&&!offer?1:0,14,-1,0,1)
    const ruffle=(idle||roam||m==='low'||m==='high')?pulse(phase%4.66,.951,1.283,1.88):0
    const shake=ruffle*sin(phase*33)
    const tremble=coil*tremor
    const weight=mix(.069*sway,.091*sin(stride+.31),walking)
    const heft=.048*breath+.049*bob+.011*walking
    let y=heft-.558*low-.16*inhale+.13*brace-.252*slash-.382*coil+.021*tremble
      +.091*drive+.12*flight-.687*thud+.044*recover-.055*wind-.142*page+.131*load-.14*spray-.172*hurt-.068*sting
      +.414*tall-.112*gather+.095*bow+.089*stretch+.024*tremor
    let pitch=-.018*breath-.024*bob+.069*low+.064*bow-.045*stretch+.15*coil-.151*drive-.084*flight+.177*descend
      +.092*thud-.061*recover-.085*roar+.085*inhale-.18*brace-.167*slash-.123*hurt+.058*spray-.046*wind+.093*page-.002*tall
    let chest=-.024*breath+.04*low+.078*coil+.083*thud-.158*cry-.31*brace-.126*slash+.069*page-.101*hurt-.031*tall
    let fore=.031*sway+(offer?.086*sin(beat-.18):0)+.07*low-.142*coil+.135*drive+.164*thud-.167*wind+.49*slash-.213*hurt+.125*spray
      +.184*tall-.636*brace-.307*pull*coil+.056*gather
    if(bow){
      y=-.213+.029*breath
      pitch=-.035-.012*breath
      chest=-.009*breath
      fore=-.058+.022*sway
    }
    if(crouch){
      y=mix(.414*tall+heft,-.204-.274*pull,arrive)-.26*gather
      pitch=mix(-.018*breath,.164-.06*pull,arrive)
      chest=mix(-.024*breath,.072,arrive)
      fore=mix(.184*tall,-.218-.062*pull,arrive)
    }
    const sigh=down?pulse(t,1.48,1.623,1.82):0
    if(down){
      y=-.323*cringe+.036*last-.808*sink+.061*pulse(t,.982,1.046,1.21)
      pitch=.106*cringe-.117*last+.016*sink+.041*pulse(t,.664,.855,1.143)
      chest=-.039*sigh-.094*last+.041*pulse(t,.789,.928,1.18)
      fore=.095*cringe-.151*last+.124*pulse(t,.55,.92,1.41)
    }
    const fast=crouch?32:bow?28:warning?29:jump<1.46||claw<.43?42-18*tall:30
    spring(23,near,17)
    spring(24,tall,24)
    spring(25,down?ramp(t,.87,1.423):0,23)
    spring(26,down?ramp(t,.802,1.53):0,23)
    spring(27,down?ramp(t,.645,1.03):0,28)
    spring(30,down?ramp(t,1.08,1.64):0,23)
    // The ruff compresses over the base of the neck as the chin goes down.
    spring(31,bow?.904*low:coil+.904*keepLow,29,5)
    spring(28,walking*.062*sin(stride+1.88),27)
    // The keel stays down while the pelvis moves above the planted paws.
    spring(152,squat*(1-.82*pull),fast)
    spring(153,.102*rock*cos(wriggle),60)
    spring(154,squat,fast)
    spring(155,crouch?ramp(t,.034,.162):launch?ramp(t,.18,0):0,44,-1,0,1)
    spring(0,y,fast)
    spring(1,pitch,fast,0)
    spring(2,(crouch?.34*rock*sin(wriggle):weight+.209*coil*sin(28*t)+.06*tremble)-side*(.115*slash+.127*page-.102*wind)-.04*hurt,crouch?53:27,0)
    spring(3,fore,fast,1)
    spring(4,crouch?0:mix(.033*sway,.066*sin(stride+.31),walking)-side*(.064*slash+.072*page-.06*wind),26,2)
    spring(5,chest,29,1,.141)
    spring(6,side*(.217*wind-.187*page-.123*slash)+.026*walking*sin(stride),26,3)
    const tryUp=last*.43
    const neck=down?.24*cringe-tryUp+.786*foldNeck:
      .665*low+.047*breath-.063*bob-.093*pride+.235*read-.174*watch-.329*peek+.092*(guard?1:0)+.108*inhale-.389*cry-.572*hurt
      +.209*bow*low+.806*coil+.874*keepLow+.37*flight+.36*thud+.34*slash+.36*brace+.19*page+.091*wind+.11*stretch+.087*load+.141*spray-.087*sting
    spring(7,neck,m==='pounceWarn'?34:25,5,.18)
    spring(8,down?.22*ramp(t,1.018,1.49)-tryUp*.36:.107*pride-.125*low-.199*roar-.277*hurt+.096*brace+.025*coil-.055*breath-.043*bob+.082*spray,23,7,.139)
    spring(9,down?-.63653*ramp(t,1.007,1.521)-.124*last-.076*pulse(t,1.21,1.43,1.61):
      -.455*cry-.496*hurt-.236*sting-.81*(crouch?1:coil)+.152*brace-.166*flight-.226*thud+.155*slash+.084*pride+.059*read-.104*peek+.054*bob+.039*breath+.061*sin(phase*4.25),23,8,.127)
    spring(10,down?0:scan+.37*glance+.107*near*peek+.06*sway+side*(-.082*wind-.244*page+.142*brace)+.136*hurt,38,7)
    spring(11,down?.37*foldNeck+.35*last+.17*pulse(t,.86,1.142,1.55):.045+.029*breath+.698*cry+.451*hurt+.42*slash+.19*flight+.226*spray+.059*low,32,9)
    spring(12,offer?1:0,19)
    spring(13,goal-1.65*keepLow,offer?18:32)
    if(returning){
      x[12]=1;x[13]=goal;v[12]=v[13]=0
    }
    spring(14,down?ramp(t,1.05,1.46):0,27)
    for(const w of wings){
      const {s,b:i}=w,leading=s===side,close=s===near
      const delay=close?0:.067
      const arch=guard||m==='roar'||m==='hurt'||turn<1&&leading||fanCast||jump<2
      let open=arch?1:0
      if(m==='roar')open=ramp(t,.016,.28)*ramp(t,1.44,.934)
      if(fanCast)open=load
      if(turn<1&&leading)open=drawing?arrive:ramp(turn,.542,.35)
      if(jump<2)open=ramp(jump,-.049,.058)*ramp(jump,1.521,1.27)
      if(down)open=1
      const ripple=quiet*sin(beat-.63+s*.21)
      let bank=close?1.263:.754,arm=close?.366:-.26,elbow=close?.377:-.53,wrist=close?.113:-1.114
      let fan=.018,stack=0,twist=.043*ripple+.263*hurt
      bank+=.095*ripple+.088*ruffle-.142*hurt
      arm+=.082*ripple
      wrist+=.139*ripple+.12*shake+.07*cry*sin(t*21)
      if(m==='roar'){arm+=.225*roar;elbow+=.174*roar;wrist+=(close?-.189:.487)*roar;bank+=.089*roar;twist+=.29*roar}
      if(!close&&m==='hurt'){wrist+=.571*hurt;arm+=.474*hurt;elbow+=.33*hurt}
      if(guard&&(leading||close)){
        bank=1.49;arm=-1.17;elbow=-1.48;wrist=-2.28
        fan=-.08;stack=.93;twist+=.015*ripple+.302*peek-.112
      }
      if(turn<1&&leading){
        const cut=ramp(turn,-.02,.216-.016*rage),release=ramp(turn,.278,.52)
        bank=mix(1.147+.1*tremor,1.19,cut)-.39*release
        arm=mix(.65+.105*pull,-1.17,cut)+.52*release
        elbow=mix(.56+.1*pull,-1.48,cut)+.72*release
        wrist=mix(.34+.24*pull+.103*tremor,-2.397,cut)+.704*release
        fan=-.08*cut;stack=.21*cut
        twist+=.158*wind-.127*cut+.31*release
      }
      if(fanCast){
        // Open the two leaves in opposite directions in profile.
        bank=(close?1.33:1.32)+.081*tremor+.109*pull-1.23*spray
        arm=close?.358:-.505
        elbow=close?.326:-.724
        wrist=(close?-.066+.122*(1-low):-1.602)+.058*tremor+(close?.21:.78)*spray
        twist=(close?.232:.09)-.202*spray
        fan=-.077*load
      }
      if(jump<2){
        const j=jump-delay
        const beatDown=pulse(j,.011,.327,.704)
        bank=mix(1.09,.73,ramp(j,.624,.982))-1.821*beatDown+.26*thud+.076*s-.348*flare
        arm=.213-.522*beatDown-.49*flare
        elbow=.163-.35*beatDown-.42*flare
        wrist=.053+.265*s-.557*beatDown-.253*flare
        twist=.084-.156*beatDown+.194*flare
      }
      if(down){
        const drop=ramp(t-delay,.66,1.62)
        bank=.61+.339*last-1.051*drop
        const unfurl=ramp(t-delay,.911,1.432)
        arm=.19+.18*(1-unfurl);elbow=-.12+.11*(1-unfurl)
        wrist=.12+.193*(1-unfurl);twist=.02;fan=.02
        bank=mix(bank,close?-.475:.275,unfurl)
        arm=mix(arm,.311,unfurl)
        elbow=mix(elbow,-.108,unfurl)
        wrist=mix(wrist,.679,unfurl)
        twist=mix(twist,close?.049:.253,unfurl)
        fan=mix(fan,-.002,unfurl)
        stack=(close?2.384:1.55)*unfurl
        // Ease the fan down only after the wrist has cleared the elbow.
        bank+=.169*pulse(t,.951,1.296,1.59)
        twist+=.104*pulse(t,1.157,1.42,1.687)
      }
      const shut=1-open
      const roof=.061*ripple+.119*ruffle+.038*walking*sin(stride+s)
      const windup=crouch?-.489*arrive-roof:bow?-.172:-.347*coil-.117*brace+.083*low
      const w1=warning||fanCast?38:turn<1?27:arch?21:17,w2=warning||fanCast?35:turn<1?24:arch?18:15
      spring(i,mix(1.49+roof+.036*pride-.442*squat,bank,open),w1,5,.11)
      spring(i+1,mix(1.23,arm,open),w1,6,.145)
      spring(i+2,mix(roof+.126*pride+.025*shake+windup,twist,open),w1,1,.17)
      spring(i+3,mix(-1.137,elbow-arm,open),w2,i+1,.184)
      spring(i+4,mix(.728,wrist-elbow,open),w2,i+3,.175)
      spring(i+5,mix(.011,fan,open),18,i+4,.165)
      spring(i+6,shut,warning?34:20,i+1)
      spring(i+7,stack,23,i+4)
      spring(i+8,down?-.52*foldNeck:.124*ripple-.523*hurt-.396*sting+.242*cry+.221*shake-.152*coil,21,9,.25)
      spring(i+9,down?0:.053-.427*hurt+.184*cry+.11*ruffle,19,10)
      const drag=clamp(-.026*v[i]-.013*v[i+4],-.23,.23)
      for(let f=0;f<12;f++){
        const a=i+10+f*3,primary=f<7,l=f%7
        const flutter=quiet*(shake*.068+load*(.054+.165*tension)*sin(35*quill+.57*f+s)+.015*sin(beat*2-.69*f+s))*power
        const hz=fanCast?42:(primary?20:25)+.85*l
        const par=i+(primary?4:3)
        spring(a,(primary?foldX[l]*shut:0)+drag*.46+flutter,hz,par,.048)
        const aim=primary?mix(foldY[l]-s*skew[l],-.086*l*stack,open):mix(.11-.054*l,min(0,wrist-elbow)*.837*(1-l/4)*(1-stack),open)
        spring(a+1,aim+flutter*.34,hz,par,.067)
        spring(a+2,(primary?foldZ[l]*shut:0)+drag*.63+flutter*.49,hz,i,.065)
      }
    }
    // Phase offsets compensate for part of the lag down the chain.
    // Keep the fork moving even on the short cue.
    const whip=1.53+min(35,cycle)*(t-(.25+length-windupTime)/2)
    const lash=.171*coil*sin(23*t+1.4*t*t)
    const tailRate=crouch?52:warning||m==='sweep'?31:18
    const prop=clamp(brace),trail=clamp(coil)
    // The hand-off between poses happens in each link's spring. Supply
    // the same pitch pattern all the way down the tail with increasing lag.
    const carry=1-load-prop-trail
    const base=.077+.144*sin(beat*.77)+.177*low+.471*flight-.098*slash+.166*twitch
    const middle=.148*sin(beat*.77-1.11)+.128*walking*sin(stride)+.23*twitch-.32*flight-.188*wind
    const clasp=-.573+.22*sin(beat*.77-2)+.28*twitch+.31*low-.181*flight
    const ribbon=-.759+.24*sin(beat*1.54-2.7)+.407*twitch+.24*low-.37*wind
    spring(15,bow?-.07:crouch?.235+.17*sin(whip+2.18):down?.172*sink:base*carry+.55*load-.136*prop+(.25+lash)*trail,tailRate,1,.191)
    spring(16,bow?-.19:crouch?-.18+.185*sin(whip+2.72):down?-.12*sink:middle*carry+.16*load-.903*prop+(-.189+lash)*trail,tailRate-2,15,.29)
    spring(17,bow?-.57:crouch?-.59+.201*sin(whip+3.36):down?-.71*sink:clasp*carry+.03*load-.081*prop+(-.697+lash)*trail,tailRate-3,16,.21)
    spring(18,bow?-.71:crouch?-.92+.144*sin(whip+4.12):down?-1.234*sink:ribbon*carry-.78*load-.37*prop+(-1.04+lash)*trail,tailRate-4,17,.29)
    spring(19,bow?.16:crouch?.44*sin(whip+1.36):quiet*(.279*sin(beat*.643)+.14*sin(stride)*walking+.16*page*side+lash-(.184+.081*near)*trail),tailRate-2,2)
    spring(20,bow?.16:crouch?.4*sin(whip+1.92):quiet*(.361*sin(beat*.643-1.28)+.32*flick+lash-(.17+.083*near)*trail),tailRate-4,19,.24)
    spring(21,bow?.01:crouch?.325*sin(whip+2.56):quiet*(.31*sin(beat*.643-2.09)+.433*flick+lash+.208*trail),tailRate-4,20,.25)
    spring(22,bow?0:crouch?.21*sin(whip+3.14):quiet*(.29*sin(beat*.87-3)+.19*shake),tailRate-5,21,.24)
    // Lateral sequence, hind then fore on the same side. Each swing
    // interpolates between two marks in road space, never two body offsets.
    const moving=roam&&abs(speed)>.015
    const strideLength=1.77+.358*min(1.5,abs(speed))
    if(moving){track+=speed*H;walk+=abs(speed)*H/strideLength}
    for(const leg of legs){
      const {front,s,i,offset}=leg
      if(init){
        leg.anchor=track;leg.step=0;leg.next=((offset+.25)%1)*.93
        if(moving&&leg.next>.33)leg.anchor+=Math.sign(speed)*.34
      }
      if(!moving){
        // Start on the trailing forepaw. Shorten only the first double support.
        leg.next=walk+((offset+.25)%1)*.93
      }
      if(moving&&!leg.step&&walk>=leg.next){
        leg.next+=1
        leg.start=leg.anchor
        const distance=(front?.624:.746)*strideLength
        leg.end=track+Math.sign(speed)*min(distance,max(.33*strideLength,abs(speed)*left))
        leg.step=.00001
      }
      let lift=0,swing=0
      if(leg.step){
        leg.step+=H*(moving?abs(speed)/(.416*strideLength):3.7)
        if(!moving&&leg.step<.74)leg.end=mix(leg.end,track,.0305*ramp(leg.step,.74,.39))
        leg.anchor=mix(leg.start,leg.end,ramp(leg.step,0,1))
        swing=sin(PI*clamp(leg.step))**2
        lift=(front?.424:.258)*swing**.73
        if(leg.step>=1){leg.anchor=leg.end;leg.step=0}
      }
      // A recoil step has a definite plant, followed by a short recovery step.
      const recoil=!front&&s===side&&m==='hurt'?ramp(t,.006,.178)*ramp(t,.569,.357):0
      const recoilLift=recoil?pulse(t,0,.088,.201)+pulse(t,.321,.454,.6):0
      const hand=front&&s===side
      // Keep the high talon open through the hold. It withdraws at the
      // wrist before the shoulder drives it out to the 80 ms contact.
      const raised=hand&&(m==='sweepWarn'||prepared&&m==='sweep')
      const prep=raised?ramp(claw,.018,-.044)*(warning?arrive*(1+.091*tremor-.39*pull):.61):0
      const reach=hand?pulse(claw,-.048,.008,.316)*(prepared||warning?1:ramp(t,0,.104)):0
      const up=raised?ramp(claw,.073,-.04)*(warning?arrive*(1+.045*tremor+.065*pull):1):0
      const tuck=front&&!hand?brace:0
      const leapLeg=front?ramp(jump,-.107,.197)*ramp(jump,.816,.639):ramp(jump,.012,.246)*ramp(jump,1.013,.842)
      const reachAir=front?.928+.246*s:-.864-.148*s
      const collapse=t-(s===1?0:.146)
      const retreat=down&&front?(-.165-(leg.anchor-track))*ramp(collapse,.453,.788):0
      const slide=down&&front?.092*pulse(collapse,.38,.56,.831):0
      const height=(front?1.115-.079*s:.91+.08*s)*leapLeg+.311*recoilLift+slide+2.84*up+1.39*tuck+(hand?.114*ramp(claw,-.168,.087)*ramp(claw,.388,.246):0)+(down&&!front?.132*pulse(t,.55,.849,1.18):0)
      const bend=bow?-.25:crouch?(front?-.94*arrive:-.128-.29*pull):(front?-.52:-.27)*low-(front?.714:.483)*(coil+thud)
        -.56*sink+(front?-.765:.56)*leapLeg-1.11*reach-1.334*prep-.32*tuck-.259*swing+tall*(front?.25:-.085+.49*ramp(track-leg.anchor,.29,1.31))
      const curl=(front?.445:.675)*leapLeg-.255*up+.46*tuck+(front?.51:.205)*swing*ramp(leg.step,.75,.39)
      const rate=hand&&m==='sweep'&&prepared?55:front&&claw<1?42-18*tall:36
      spring(i,reachAir*leapLeg-.492*recoil+.74*prep-.29*tuck+(2.052+.046*rage+track-leg.anchor)*reach+retreat,rate,3,bow||crouch?0:.009,.97)
      spring(i+1,height,leg.returning?20:rate,0,0,.985,leg.returning?6.75:15)
      if(x[i+1]<.05||claw<1)leg.returning=false
      spring(i+2,bend,32,1,.05)
      spring(i+3,curl,rate,i+2,.071)
      // The talons share one rigid foot. Fan it across the palm and
      // turn the wrist out, then lay the fingers flat before contact.
      const fan=front?.21*reach+.24*prep+.115*swing*ramp(leg.step,.48,.68)-.098*swing*ramp(leg.step,.57,.34):0
      spring(i+4,fan,39,i+3,.006)
      spring(i+5,front?.212*prep+.15*swing+.247*reach:0,39,i+3,.003)
      
      // Reach out in a low arc, landing only once the palm is ahead.
      place(leg,lift,swing)
    }
  }
  function place(leg,lift,swing){
      const {front,s,i}=leg
      const plantFore=front?clamp(x[155]):0
      leg.z=leg.home+leg.anchor-track+x[i]*(1-plantFore)+(.742-.105*s+track-leg.anchor)*ramp(plantFore,.025,.97)
      leg.lift=lift+.105*sin(PI*plantFore)+max(0,x[i+1]-.003)
      if(leg.lift<.001)leg.lift=0
      // Hand the weight from the haunches to the forefeet halfway
      // through the crease. Compensate for the closing packet in road space.
      if(x[156]>0){
        const flat=clamp(x[156]),step=front?ramp(flat,0,.5):ramp(flat,.5,1)
        leg.z+=(.105*leg.z+.014)*(flat-step)/(1-.105*flat)
        leg.lift+=.16*sin(PI*step)
      }
      leg.toe=x[i+3]*ramp(leg.lift,0,.27)
      // Roll over the leading talon without reducing the clearance of the sole.
      leg.lift+=(front?.92:.65)*sin(leg.toe)*swing
  }

  function put(j,a,y=0,z=0){j.rotation.set(a,y,z,'XYZ')}
  function write(waking){
    if(bookTimes[mode])for(const leg of legs)place(leg,0,0)
    const body=J.body,chest=J.chest
    const rear=clamp(x[165]),hook=clamp(abs(x[166])),flat=clamp(x[156]),tuck=clamp(x[160])
    const wrap=clamp(x[159]),cloak=ramp(wrap,.18*clamp(x[168]),.96)
    const upright=1-ramp(max(x[160],x[156]),0,.0001)
    put(body,x[1]*upright,0,x[4]*upright);put(chest,x[5],x[6],x[28]-x[4]*.65*x[24])
    body.position.set(rest.x+x[2],rest.y+x[0]-.245*cloak*ramp(x[13],.7,1.95),rest.z+x[3])
    // Round the back over the fixed hips. Counter the sway at the
    // shoulder girdle to keep the extended arms and chin quiet.
    const arch=.186*x[152]+.82*x[153]
    body.position.y+=x[153]+arch
    chest.position.x=withers.x-.83*x[154]*x[2]
    chest.position.y=withers.y-.282*x[152]-x[153]-arch
    if(waking)waking.settle(body,chest,legs)
    chestP.copy(chest.position).applyQuaternion(body.quaternion).add(body.position)
    chestQ.multiplyQuaternions(body.quaternion,chest.quaternion)
    let lower=0
    // Project the stance onto the reachable region before solving either
    // elbow. Share the correction across all four limbs and the spine.
    for(const l of legs){
      const {front,a,d,origin,wrist,i}=l
      if(front){
        a.position.z=l.socket.z+.68*rear+.313*x[154]
        a.position.y=l.socket.y-1.11*rear+.04*x[154]+(l.returning?.4*clamp(l.lift)*x[154]:0)
        if(l.s*x[167]<0)a.position.y-=.53*abs(x[167])
        if(l.s*x[166]<0)a.position.y-=.47*hook
        if(l.s*x[166]>0){
          a.position.z+=1.02*hook
          a.position.y+=.55*hook
        }
      }else a.position.y=l.socket.y-arch
      origin.copy(a.position).applyQuaternion(front?chestQ:body.quaternion).add(front?chestP:body.position)
      wrist.copy(d.position).applyAxisAngle(axis,x[i+2]).negate()
      wrist.x+=a.position.x+(front?0:.398*x[27]*x[23])
      if(flat>0){
        const step=front?ramp(flat,0,.5):ramp(flat,.5,1)
        wrist.x*=(1-.989*step)/(1-.989*flat)
      }
      wrist.y+=l.height+l.lift
      wrist.z+=l.z
      // If an interrupt drops the chest faster than a high talon can
      // descend, keep the wrist ahead of the elbow until it clears.
      if(l.returning&&l.lift>0){
        const room=ramp(l.lift,0,.98)*ramp(origin.y-wrist.y,1.56,.14)
        wrist.z+=room*max(0,origin.z+.83-wrist.z)
      }
      const reach=l.l+l.r-.048+.014*x[24]
      const dy=Math.sqrt(max(.01,reach*reach-(origin.x-wrist.x)**2-(origin.z-wrist.z)**2))
      const excess=origin.y-wrist.y-dy-lower
      lower+=excess>.042?excess:excess<-.042?0:(excess+.042)**2/.168
    }
    body.position.y-=lower;chestP.y-=lower
    for(const l of legs){
      const {front,a,b,c,d,origin,wrist,i,plane}=l
      origin.y-=lower
      const dx=wrist.x-origin.x,dy=origin.y-wrist.y
      let dz=origin.z-wrist.z
      const roll=atan2(dx,max(.165,dy))*(front?1-hook*ramp(x[i+1],.2,1.9):1)
      let h=hypot(dx,max(.165,dy))
      // Above the shoulder the elbow must continue its arc. Keep away
      // from both singularities, particularly on an interrupted page turn.
      if(front&&x[157]>0&&x[i+1]>.6){
        const lift=ramp(x[i+1],.6,1.9)*ramp(x[157],0,.38)
        h=mix(h,dy,lift)
        dz=mix(dz,min(dz,-.95),lift)
        const r=hypot(h,dz),limit=l.l+l.r-.03
        if(r>limit-.18){
          const d=r-limit+.18
          const k=mix(1,(limit-.18+.18*d/(d+.18))/r,lift)
          h*=k;dz*=k
        }
      }
      const len=hypot(h,dz)
      const angle=atan2(dz,h)+(front?1:-1)*acos(clamp((l.l*l.l+len*len-l.r*l.r)/(2*l.l*len),-1,1))
      const shin=atan2(dz-l.l*sin(angle),h-l.l*cos(angle))
      plane.setFromEuler(e.set(angle-l.beta,0,roll,'ZXY'))
      a.quaternion.copy(front?chestQ:body.quaternion).invert().multiply(plane)
      if(front&&l.s*x[163]>0){
        q.copy(chestQ).invert().multiply(u.setFromAxisAngle(upAxis,x[163])).multiply(chestQ)
        a.quaternion.premultiply(q)
      }
      put(b,shin-l.gamma-angle+l.beta)
      // The wrist stays in the vertical plane even under lateral sway.
      plane.multiply(b.quaternion)
      c.quaternion.copy(plane).invert().multiply(q.setFromAxisAngle(axis,x[i+2]))
      const spread=ramp(l.lift,0,.135)
      put(d,l.toe-x[i+2],l.s*x[i+5]*spread)
      d.scale.x=1+x[i+4]*spread
    }
    const lie=x[25],side=x[23]
    J.neck1.position.copy(collar)
    J.neck1.position.y-=.495*x[31]+.659*lie-2.65*clamp(x[14])*x[5]
    J.neck2.position.set(nape.x-.03874*side*lie,nape.y-.097*lie,nape.z+.22*lie)
    J.neck2.position.y+=1.36*x[161]+.52*x[162]
    J.neck2.position.z+=.46*x[161]+1.07*x[162]
    J.neck1.position.y+=.16*flat-.25*rear+.13*cloak
    J.neck1.position.z-=.035*flat-.08*rear+.52*hook+.37*cloak
    J.neck1.position.z+=.138*x[31]+.498*lie
    J.neck1.rotation.set(x[7],x[10]*.27+.42*side*lie,0,'YXZ')
    put(J.neck2,x[8],x[10]*.14)
    put(J.jaw,x[11],-.259*side*lie)
    // Exact height from the projection of the beak circle onto local up.
    p.copy(J.neck1.position).applyQuaternion(chestQ).add(chestP)
    u.copy(chestQ).multiply(J.neck1.quaternion)
    p.add(tmp.copy(J.neck2.position).applyQuaternion(u))
    u.multiply(J.neck2.quaternion)
    p.add(tmp.copy(J.head.position).applyQuaternion(u))
    q.setFromEuler(e.set(0,x[10]*.59,0))
    tmp.copy(J.beakTip.position).applyQuaternion(q)
    const normal=chestP.set(0,1,0).applyQuaternion(chestQ.copy(u).invert())
    const A=normal.y*tmp.y+normal.z*tmp.z,B=normal.z*tmp.y-normal.y*tmp.z
    const center=p.y+normal.x*tmp.x,R=hypot(A,B)
    let pitch=x[9]
    const lock=clamp(x[12]),fall=clamp(x[14])
    const target=x[13]
    const aim=asin(clamp((center-target)/R,-.89,.89))+atan2(A,-B)
    pitch=mix(pitch,clamp(aim,-1.34,.83),lock)
    const floor=asin(clamp((center-.0024-.013*(1-fall))/R,-1,1))+atan2(A,-B)
    pitch=min(pitch,floor)
    put(J.head,pitch,x[10]*.59)
    if(flat>0){
      q.copy(u).invert().multiply(chestQ.setFromAxisAngle(axis,-.34))
      J.head.quaternion.slerp(q,flat)
    }
    if(fall>0){
      q.copy(u).invert().multiply(chestQ.setFromEuler(e.set(.367,.306*side,.91*side,'YXZ')))
      J.head.quaternion.slerp(q,fall)
    }
    p.add(tmp.copy(J.beakTip.position).applyQuaternion(J.head.quaternion).applyQuaternion(u))
    if(x[164]>0){
      // Strike along the warning line even as the folded neck straightens.
      const dy=(3.25-p.y)*clamp(x[164])
      q.copy(u).multiply(chestQ.copy(J.neck2.quaternion).invert()).invert()
      J.neck2.position.add(tmp.set(0,dy,0).applyQuaternion(q))
      p.y+=dy
    }
    beak.x=p.z;beak.y=p.y
    const lateral=p.x
    for(const w of wings){
      const {s,b:i}=w
      w.a.position.copy(w.pivot)
      w.a.position.y-=.12*clamp(x[158])+.53*wrap*(1-cloak)
      w.a.position.z+=.17*clamp(x[158])+.95*wrap*(1-cloak)
      w.a.scale.setScalar(1-.05*clamp(x[158])-(.14-.02*cloak)*wrap)
      put(w.crest,x[i+8],s*x[i+9],s*.127)
      // Bank outward through the top of the page arc.
      const over=(1-clamp(x[159]))*(.5+.5*s*x[23])*ramp(x[i+1],.75+.532*x[24],-.25+.532*x[24])*ramp(x[i+1],-1.32,-.69)*ramp(x[i],.58,1.12)
      // Let the breast expand over the grounded wing without driving the tips down.
      w.a.rotation.set(x[i+2]-fall*x[5]*.91,s*x[i+1],s*(x[i]+fall*.004),'XZY')
      put(w.b2,0,x[i+3]*s,-(.27*x[i+6]+.82*over+.774*x[26])*s)
      put(w.c,0,x[i+4]*s,-(.015*x[i+6]+.688*over+.091*x[26])*s)
      put(w.d,0,x[i+5]*s)
      for(let f=0;f<12;f++){
        const a=i+10+f*3
        put(w.quills[f],x[a],s*x[a+1],s*x[a+2])
        if(f<7&&s*side>0&&x[30]>0){
          const angles=laid[f]
          q.setFromEuler(e.set(angles[0],s*angles[1],s*angles[2],'XYZ'))
          w.quills[f].quaternion.slerp(q,clamp(x[30]))
        }
      }
    }
    // Drape each hand down the outside of its shoulder. The two
    // metacarpals return to the breast, primaries first, in a low arc.
    if(cloak>0){
      const lock=cloak
      const tremble=(x[32+1]-1.23+2.29*wrap)*.28
      for(const {a,b:i,b2,c,d,s,quills} of wings){
        const arm=.67,elbow=-3.43,wrist=-2.948
        const rise=(.36+1.26*(1.72-body.position.y)+.3*pulse(lock,.55,.88,1))*lock
        a.position.y+=rise
        a.position.x+=.39*s*lock
        a.position.z+=.77*lock
        a.rotation.set(mix(x[i+2],-x[1]-x[5]+tremble,lock),
          s*mix(x[i+1],arm,lock),s*(mix(x[i],1.43,lock)-(1.44-.8*clamp(x[168]))*pulse(lock,0,.32,.93)),'XZY')
        const end=mix(x[i+1]+x[i+3],elbow,lock)
        b2.rotation.y=s*end-a.rotation.y
        b2.rotation.z*=1-lock
        c.rotation.y=s*(mix(x[i+1]+x[i+3]+x[i+4],wrist,lock)-end)
        c.rotation.z*=1-lock
        d.rotation.y*=1-lock
        for(let f=0;f<12;f++){
          const j=quills[f],l=f%7
          const yaw=cloakYaw[f]
          const roll=f<7?.48*(1-l/6):0
          // Bring the two tips in to the midline, leaving the thicker
          // secondaries wrapped around the flanks.
          if(f<7)j.quaternion.slerp(q.setFromEuler(e.set(roll,s*yaw,0,'YXZ')),lock)
          else j.rotation.y=mix(j.rotation.y,s*yaw,lock)
        }
      }
    }
    put(J.tail1,x[15],x[19]);put(J.tail2,x[16],x[20])
    put(J.tail3,x[17],x[21]);put(J.tail4,x[18],x[22],x[22]*.43)
    if(cloak>0){
      const curl=ramp(wrap,.18,.98)
      J.tail1.rotation.y+=.91*curl
      J.tail2.rotation.y+=.32*curl
      J.tail4.rotation.x+=.66*curl
    }
    braceTail()
    J.tail1.rotation.x+=.18*clamp(x[157])-.11*rear
    // Press the final crease about the road, including the body offset.
    // Both endpoints use the caller's current value, even on a zero-dt swap.
    const press=flat*previous.press
    body.scale.set(1-.989*flat,(1-.23*tuck-.506*flat)*(1-.85*press),1-.105*flat)
    if(flat||x[160]>0){
      p.set(lateral,beak.y,beak.x).sub(body.position).applyQuaternion(q.copy(body.quaternion).invert()).multiply(body.scale).applyQuaternion(body.quaternion)
      beak.x=p.z+body.position.z*body.scale.z-.014*flat
      beak.y=p.y+body.position.y*body.scale.y
    }
    body.position.y*=body.scale.y
    body.position.z=body.position.z*body.scale.z-.014*flat
  }
  function clear(){
    events.flock=events.page=false;events.bite=0
    events.volley=0;events.dust=events.strike=false;events.volleys.length=0
  }
  function remember(b){
    previous.mode=mode;previous.face=b.face;previous.side=b.side;previous.vx=b.vx||0;previous.vy=b.vy||0
    if(mode==='foldWarn'||mode==='unfold')previous.press=clamp(b.press??0)
    else if(init||x[156]<=0)previous.press=0
    previous.length=b.length;previous.phase=b.phase;previous.headY=b.headY;previous.flash=b.flash||0
  }
  function reset(b={},waking){
    clear()
    rem=walk=track=0;hit=10
    phase=options.offset||0;beat=phase*2.39
    left=b.t??b.length??duration[b.mode]??0
    init=true
    enter(b,max(0,(b.length||duration[b.mode]||left)-left))
    speed=(b.vx||0)*(b.face===1?1:-1);vy=b.vy||0
    tick(b,age);init=false;remember(b);write(waking)
    if(waking)waking.fold(wings)
  }
  function update(dt,b){
    if(!mode||dt<0||dt>.25)return reset(b)
    clear()
    const n=b.t??0,elapsed=max(0,(b.length||duration[b.mode]||n)-n)
    let change=mode!==b.mode||n>left+.119&&elapsed<dt+.002&&mode!=='fallen'
    const split=change?clamp(dt-elapsed,0,dt):0
    if(!change&&(b.flash||0)>previous.flash+.0001)hit=0
    rem+=dt
    while(rem>=H-1e-10){
      rem-=H
      const passed=dt-rem
      if(change&&passed>split+1e-9){
        enter(b,passed-split-H);change=false
      }
      const st=change?previous:b
      const rage=clamp(((st.phase||1)-1)/2)
      if(!settled){
        const prior=age
        age+=H;hit+=H
        left=change?left-H:n+rem
        phase+=H*(1+.235*rage);beat+=H*(2.39+.74*rage)
        speed=(st.vx||0)*(st.face===1?1:-1)
        vy=st===b&&previous.mode===mode&&dt>0?mix(previous.vy,b.vy||0,passed/dt):st.vy||0
        tick(st,age)
        if(mode==='quill')for(let k=0;k<3;k++){
          if(prior<volleys[k]-1e-8&&age>=volleys[k]-1e-8){
            events.volley=k+1;events.volleys.push(k+1)
          }
        }
        if(bookTimes[mode]){
          const cross=u=>prior<u*(st.length||duration[mode])-1e-8&&age>=u*(st.length||duration[mode])-1e-8
          if(mode==='turnHall'&&cross(2.9/3.2))events.page=true
          if(mode==='lampsOut')for(let j=0;j<3;j++)if(cross((.22+.29*j)/3.2))events.bite=j+1
          if(mode==='stamp'&&cross(.46))events.dust=true
          if(mode==='flock'&&cross(.2))events.flock=true
        }
        if(mode==='land'&&prior<.004&&age>=.004)events.dust=true
        if(mode==='sweep'&&prior<.08&&age>=.08)events.strike=true
        if(mode==='fallen'&&age>=2-1e-9)settled=true
      }
    }
    if(change)enter(b,dt-split-rem)
    left=n+rem;remember(b);write()
  }
  function dispose(){
    for(const n in J)if(n!=='root')J[n].quaternion.identity()
    for(const l of legs)l.d.scale.x=1
    for(const w of wings){w.a.position.copy(w.pivot);w.a.scale.setScalar(1)}
    J.body.scale.setScalar(1)
    J.chest.position.copy(withers)
    for(const l of legs)l.a.position.copy(l.socket)
    J.neck1.position.copy(collar);J.neck2.position.copy(nape);J.body.position.copy(rest);mode='';clear()
  }
  return {update,reset,beak,events,dispose}
}
