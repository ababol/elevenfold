// Gate Rook. Angles of the three spars are specified in the chest frame.
// Solving for local rotations last lets a heavy hand keep moving when its
// parent reverses, without multiplying the three angular excursions together.
const H=1/240, {sin,abs,min,max,exp}=Math
const lengths={fly:4.4,hop:1.15,stoop:.9,breathe:3,beatWarn:1,stabWarn:.8,rainWarn:1,hopWarn:.6,flyWarn:.75,roar:1.2}
function ease(x){return x<=0?0:x>=1?1:x*x*(3-2*x)}
function ramp(t,a,b){return ease((t-a)/(b-a))}
function pulse(t,a,b,c){return ramp(t,a,b)*(1-ramp(t,b,c))}
function mix(a,b,u){return a+(b-a)*u}
function duration(b){return b.length || (b.mode==='beatWarn'&&b.full?.8:lengths[b.mode]) || 0}

// Broad resting faces of the hands, fitted against the ground plane.
// One forearm turns palm-up ahead of the beak, the other trails aft.
const aft=[-.356,-.35,-.075,-.379,.099,.165,-.886,-.226,-.175]
const fore=[-.171,-1.53,.318,-.153,-1.999,.808,-.296,-1.62,.673]
// Bottom of each power stroke, relative depth. The last stroke is
// shortened into the flare. Losing the starboard hand costs an extra pull.
const flight=[.38,1,1.04,1,1.70,.96,2.54,.68,3.195,.94,3.66,.68]
const injured=[.348,1,.93,1,1.50,.97,2.065,.97,2.63,.93,3.18,.98,3.65,.78]
function stroke(t,broken,hop,phase=0){
  const marks=broken?injured:flight
  let value=0
  for(let n=0;n<(hop?2:marks.length);n+=2){
    const period=n===marks.length-2?.43:broken?.565:n===8?.54:.66
    const u=(t-marks[n])/period
    if(u<-.44)break
    if(u>.65)continue
    const d=marks[n+1]
    if(phase===0)value+=d*pulse(u,-.39,0,.60)
    if(phase===1)value+=pulse(u,.014,.304,.602)
    if(phase===2)value+=d*pulse(u,-.04,.086,.25)
  }
  return value
}
function liftBase(i,bias,wave){return (i===0?.12:i===1?.29:.37)+.034*wave+bias}
function brakeBeat(s){
  return pulse(s,-.56,-.427,-.285)+pulse(s,-.278,-.126,.02)
}

// Pelvis height, chest, neck, bill, tail, fan, then each spar's lift,
// sweep and twist. Rotations are relative to the rest rig.
const gustPose=[3.4,.16,-.25,-.11,.12,.19, 1.15,1.56,1.86, .05,.16,.18, .16]
const stabPose=[2.50,-.40,-.22,.43,-.39,.02, .91,.36,-.5, -.11,-.23,.14, -.41]
const rainPose=[1.79,.04,.16,-1.97,1.45,.12, .48,.98,.90, .16,-.08,-.42, .11]
const hopPose=[1.48,.57,-.27,-.67,-.49,.12, 1.04,1.17,.49, .02,.09,.19, -.46]
const flyPose=[2.56,-.63,.215,-.207,.68,.26, .04,.46,.74, -.67,-.91,-.93, .49]
const divePose=[3.24,.19,.56,.27,-.23,.84, 1.15,1.71,2.04, -.69,-1.05,-1.22, .29]

export function createRookMotion(T,J,options={}){
  const body={y:0,pitch:0,roll:0},turbine={speed:0,glow:1}
  const head=J.head.position.clone(),tailRoot=J.tail.position.clone(),hip=J.body.position.y
  const rest={},wings=[],feathers=[],fins=[]
  for(const name in J){
    if(!/^(neck|head|jaw|tail|tailFin[0-6]|wing[LR][123]|(prim|sec)[LR]\d+)$/.test(name))continue
    rest[name]=J[name].quaternion.clone()
  }
  for(let i=0;i<7;i++)if(J['tailFin'+i])fins.push({name:'tailFin'+i,k:(i-3)/3})
  let seed=options.seed??731
  function noise(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296-.5}
  for(const side of ['L','R']){
    const k=side==='L'?1:-1
    for(let i=0;i<3;i++){
      const n='wing'+side+(i+1)
      wings.push({j:J[n],q:rest[n],k,i,b:14+3*wings.length,length:i===2?3.7:J['wing'+side+(i+2)].position.length(),
        bias:noise()*.036,delay:noise()*.007})
    }
  }
  // Draw all spar tolerances first, so both files drive the same joints identically.
  for(const side of ['L','R']){
    const k=side==='L'?1:-1
    for(const kind of ['prim','sec']){
      let count=0
      while(J[kind+side+count])count++
      for(let i=0;i<count;i++){
        const n=kind+side+i
        feathers.push({j:J[n],q:rest[n],k,b:32+2*feathers.length,parent:(k===1?14:23)+(kind==='prim'?6:3),
          primary:kind==='prim',u:i/max(1,count-1),bias:noise()})
      }
    }
  }
  const intake=new T.Quaternion(),axis=new T.Vector3(1,0,0)
  // 0..12 chest, gimbal, bearings and rotor. Six spars start at 14.
  // Each optional quill takes two additional channels, fan and flex.
  const testStroke=32+2*feathers.length, bristle=testStroke+1, vibration=bristle+1, retract=vibration+2, size=retract+1
  const spanAxis=new T.Vector3(0,0,1)
  const x=new Float64Array(size),v=new Float64Array(size),prev=new Float64Array(size),out=new Float64Array(size)
  const q=new T.Quaternion(),parent=new T.Quaternion(),eu=new T.Euler()
  let charging=false,warning=0,low=0,drop=0,shrug=9
  let mode='',age=0,clock=0,left=0,rem=0,land=9,gust=9,stab=9,hit=9,force=0,flash=0,flinch=0
  let recovering=false,init=false,airY=0,airX=0,lastArm=true
  // Interpolate the velocities across a picture, but hold discrete flags
  // until the instant of the rule change.
  const prior={}
  function remember(b){
    prior.phase=b.phase;prior.dive=b.dive||0;prior.low=b.low||0;prior.drop=b.drop||0
    prior.arm=b.arm;prior.face=b.face;prior.vx=b.vx||0;prior.vy=b.vy||0
    prior.length=b.length;prior.full=b.full;prior.breathing=b.breathing;prior.mode=b.mode
    lastArm=b.arm;flash=b.flash||0;flinch=b.flinch||0
  }
  // Semi-implicit second order servo. The last term is aerodynamic torque,
  // in rad/s². Resist motion through the air more with the vanes open.
  function spring(i,target,w=32,d=.83,air=0){
    if(init){prev[i]=x[i]=target;v[i]=0;return}
    // On revival take the load off the grounded hands before rotating them.
    const unload=recovering&&i>0&&age<.105?ramp(age,0,.105):1
    const torque=((target-x[i])*w*w+air)*unload
    const cap=i===6?1020:charging?(i<14?1500:1150):i>=14?(mode==='fly'||mode==='hop'?880:530):i===12?340:1500
    v[i]+=H*(max(-cap,min(cap,torque))-2*w*d*v[i])
    x[i]+=v[i]*H
  }
  function enter(b,t){
    const was=mode
    shrug=was==='rainWarn'&&b.mode==='idle'?t:9
    recovering=was==='fallen'
    mode=b.mode
    age=t
    if(mode==='fly'||mode==='hop'){land=9;gust=9;stab=9}
    else if((was==='fly'||was==='hop')&&left<.12)land=t
    if(mode==='beatWarn'){gust=-(duration(b)-t);stab=9}
    else if(was==='beatWarn'&&b.slammed>0)gust=t
    else if(land>1&&b.slammed>0&&mode==='idle')gust=.3-b.slammed
    else gust=9
    if(mode==='stabWarn')stab=-(duration(b)-t)
    else if(b.stabbed>0)stab=t
    else stab=9
    if(mode==='fallen')land=gust=stab=hit=9
    if(mode!=='idle'&&mode!=='stoop'&&mode!=='fly'&&mode!=='hop')land=9
  }
  function tick(b,t){
    prev.set(x)
    const fly=mode==='fly',hop=mode==='hop',flying=fly||hop
    const breath=mode==='breathe'||(b.breathing&&mode===b.mode&&mode!=='stoop')
    const stoop=mode==='stoop',fallen=mode==='fallen',roar=mode==='roar',rain=mode==='rainWarn'
    const pass=fly&&b.phase>1
    const dive=pass&&warning>0&&low<.21
    const skim=pass?max(ramp(low,0,.18),ramp(warning,.904,1)):0
    const flickTail=fly&&left>duration(b)*.2&&drop>0?pulse(drop,0,.12,.23):0
    const toss=pulse(shrug,0,.055,.29)
    const pose=mode==='beatWarn'?gustPose:mode==='stabWarn'?stabPose:rain?rainPose:
      mode==='hopWarn'?hopPose:mode==='flyWarn'?flyPose:dive?divePose:null
    const elapsed=dive?.7*warning:t, remaining=dive?.7-elapsed:left
    const jump=pose===hopPose, test=pose===flyPose
    const ready=pose?ramp(elapsed,0,rain||test?.085:jump?.114:.158):0
    const sinkIn=pose&&!rain?pulse(remaining,.012,.09,.19):0
    const drift=pose&&!rain&&!test?sin(4.5*elapsed):0
    const rattle=rain?ramp(t,.12,.64)*ramp(t,.858,.79):0
    const shake=rattle*sin(16*Math.PI*t)
    charging=!!pose||skim>0||gust<.19||stab<.19||shrug<.18
    const wave=sin(clock*1.72),g=gust,st=stab
    const air=flying?ramp(t,0,.24)*ramp(left,0,.34):0
    const bank=fly?(pulse(t,1.04,1.49,1.92)-pulse(t,2.52,2.96,3.37))*(.14+.045*ease(1-abs(airX)/18)):0
    const contact=flying?-left:land
    const flare=ramp(contact,hop?-.43:-.78,-.29)*ramp(contact,.16,-.09)
    const sink=pulse(contact,-.063,.068,.36)
    const brakes=brakeBeat(contact)*flare
    const draw=mode==='beatWarn'?ramp(t,0,.38):0
    const wind=(g<0?draw:1)*ramp(g,.21,-.12)
    const snap=pulse(g,-.14,.085,.67)
    const brace=(mode==='stabWarn'?ramp(t,0,.32):1)*ramp(st,.05,-.13)
    const strike=ramp(st,-.133,-.004)*ramp(st,.42,.085)
    const cloak=breath?1:stoop?ramp(t,.07,.69):0
    const cry=roar?ramp(t,.02,.28)*ramp(left,-.18,.32):0
    const hail=rain?ramp(t,0,.28):0
    const fall=fallen?ramp(t,.16,.76):0
    const impact=force*pulse(hit,0,.068,.37)*(breath?.19:1)
    const broken=b.arm===false
    const resting=(mode==='idle'||mode==='roam')&&land>.7&&g>.83&&st>.6
    const shift=resting?sin(clock*1.94):0
    const load=flying?stroke(t-.035,broken,hop):0
    const fold=flying?stroke(t-.04,broken,hop,1):0
    const coast=fly&&!broken?pulse(t,1.85,2.13,2.46):0
    const crouch=flying?pulse(t,-.01,.04,.17):0
    const push=flying?pulse(t,.055,.16,.29):0
    const bob=(broken?.52:.435)*load-(broken?.53:.31)*fold+.24*push+.11*coast*sin(13*t)
    // The intake stays square to the arrow. Pump vertically and work
    // the collar instead of tilting the drum away from its target.
    const progress=breath?min(1,max(0,1-left/max(2,duration(b)))):0
    const cycles=duration(b)>3.45?3:2
    const lung=breath?6.283185307*cycles*progress:0
    const effort=breath?.72+.38*ease(progress):0
    const swell=effort*sin(lung)
    let y=2.77+.039*wave-.49*crouch+bob-.69*sink+.1*wind-.23*snap+.09*cry-.16*impact+.092*brakes+.055*shift
    let pitch=.018*wave+air*.135-.135*load+.097*fold-.34*flare+.237*sink-.13*wind+.265*snap-.18*brace-.17*cry-.21*impact+.048*brakes
    y=mix(mix(y,2.59+.257*swell,cloak),2.19,strike)
    pitch=mix(mix(pitch,.717+.004*swell,cloak),.86-.115*pulse(st,-.09,.009,.108),strike)
    if(fallen){
      y=2.68+.19*pulse(t,0,.118,.3)-1.287*ramp(t,.18,.75)+.115*pulse(t,.75,.845,1.04)
      pitch=-.17*pulse(t,0,.14,.42)+.42*fall+.055*pulse(t,.72,.81,1)
    }
    // Begin opening the joints just ahead of contact. The spring delivers
    // the actual acceleration through zero, followed by one long recovery.
    const release=pose===gustPose?ramp(g,-.118,.015):pose===stabPose?strike:
      dive?ramp(remaining,.065,0):jump||test?ramp(left,.071,0):rain?ramp(left,.04,0):0
    const hold=ready*(1-release)
    // Unwind through the original stabbing stance as the leading foot
    // drops. This preserves the neck's travel and the contact frame.
    const coil=pose===stabPose?ramp(st,-.164,-.084):0
    if(pose){
      y=mix(y,mix(pose[0],1.75,coil)+.043*drift-(jump?.07:.14)*sinkIn,hold)
      pitch=mix(pitch,mix(pose[1],.65,coil)+.026*drift-.053*sinkIn,hold)
    }
    y+=.29*toss
    pitch=mix(pitch,.61,skim)-.19*toss
    const roll=fallen?-.054*pulse(t,.19,.48,.84):bank*(broken?.53:1)+(broken?.071+.143*air+.082*fold-.066*load:0)*(1-cloak)+.073*impact+.04*shift
    const fast=st>-.17&&st<.24?59:34
    spring(0,y-hip,fast);spring(1,pitch,fast);spring(2,mix(roll,broken?.042:0,hold),26)
    const look=mode==='roam'?.37:mode==='idle'&&g>.6&&st>.5?.15:0
    const tremor=cry*sin(t*34)
    let neck=-.62*cloak-.32*cry+.19*wind-.25*brace+.03*tremor-.19*impact
      +air*(-.13+bob*.48)-.045*wave+.15*flare+.16*fall
    let skull=-.212*cloak-.26*cry-.29*hail+.15*wind+.28*brace+.09*tremor+.24*impact
      +air*(.01-bob*.36)+.039*wave+.29*fall
    neck-=.13*swell
    skull+=.088*effort*sin(lung-.66)
    if(fallen){
      neck=-.19*pulse(t,0,.18,.66)+.30*ramp(t,.76,1.27)+.05*pulse(t,1.26,1.31,1.44)
      skull=.29*ramp(t,.91,1.35)
    }
    if(pose){
      neck=mix(neck,mix(pose[2],-1.82,pose===stabPose?ramp(st,-.183,-.108):0)-.033*drift,hold)
      skull=mix(skull,mix(pose[3],.69,coil)+.042*drift,hold)
    }
    neck=mix(neck,.19,skim)-.072*shake;skull=mix(skull,-.49,skim)
    spring(3,mix(neck,.272,strike),fast)
    spring(4,mix(skull,-.364,strike),fast)
    spring(5,.58*cry+.27*hail+.23*cloak+.1*swell+.35*snap+.28*strike+.42*impact+.12*fall,39)
    const tail=-.5*cloak-.64*strike+.18*air-.14*flare+.075*brakes+.12*coast*sin(12*t)+.085*load-.09*fold+.12*wind-.21*snap+.07*fall+.047*sin(clock*1.05)*(1-fall)
    spring(6,mix(mix(tail,pose?pose[4]+.08*drift+.31*shake:0,hold),-.56,skim)+.61*flickTail+.59*toss,fast)
    spring(7,look*sin(.79*clock)+.055*tremor,26)
    const stretch=.19*pulse(st,-.063,.014,.083)
    const rise=rain?.84:dive?.43:pose===stabPose?mix(-.53,-.16,coil):0
    const reach=rain?.70:dive?.38:pose===stabPose?mix(-.36,-.41,coil):0
    spring(8,mix(-.52*bob*air+.36*cloak,rise,hold)+.086*swell+.29*strike+stretch,fast)
    spring(9,reach*hold+.09*cloak+.27*strike+.35*pulse(st,-.065,.01,.087),fast)
    spring(10,fallen?10*exp(-3*t)*ramp(t,1.34,.86):.85+8*air+10*cloak+(14+5*progress+3*swell)*(breath?1:0)+wind*(b.full?16:6)+9*cry+10*hail,15)
    spring(11,fallen?1-ramp(t,.25,1.12):1+.46*cloak+.24*swell+.45*impact,18)
    spring(12,.717*cloak*ramp(land,.32,.72),30)
    spring(13,mix(.31*flare+.12*abs(bank)+.033*air,pose?pose[5]+.13*shake:0,hold)+.15*flickTail,24)
    // Rock the entire spread about the road axis. The local spar sweep
    // alone mostly changes depth when the breast is tipped back.
    spring(testStroke,test?ready*(-.382-.209*pulse(t,.204,.373,.55)):0,47)
    // A common X rotation moves the whole hood in profile. The 8 Hz
    // drive stops early so the bearings settle for the last tenth.
    // The nearer wrist is folded in, so it needs a larger bearing angle.
    spring(vibration,(b.face<0?.188:.128)*shake,44,.78)
    spring(vibration+1,(b.face>0?.188:.128)*shake,44,.78)
    // Slide the folded fan into the shell as the bird rocks onto one leg.
    spring(retract,pose===stabPose?ready*ramp(st,-.005,-.17):0,fast)
    spring(bristle,rain?ready*(1-release):0,44)
    const ruffle=resting?pulse(clock%3.8,.47,.86,1.53):0
    for(let a=0;a<6;a++){
      const w=wings[a],{i,k,b:j}=w,near=k===-b.face
      const delay=i*.052+w.delay+.007*k
      const z=t-delay
      let lift=liftBase(i,w.bias,wave)
      let sweep=i===0?-.086:-.155,twist=.025
      let open=.22
      if(flying||land<.68){
        const dt=contact-.72*delay
        const rise=flying?ramp(z,-.055,.128):1
        const down=flying?stroke(z,broken,hop)*(hop?.85:1):0
        const tuck=flying?stroke(z,broken,hop,1):0
        const flick=flying&&i===2?stroke(z,broken,hop,2):0
        const glide=fly&&!broken?ramp(z,1.77,2.04)*ramp(z,2.42,2.21):0
        const muscle=fly?ramp(t,1.58,1.27)*(broken?.73:1):0
        const high=(i===0?.87:i===1?1.49:1.53)+.09*muscle
        const low=i===0?-.43:i===1?-.22:-.32
        const rest=i===0?.29:i===1?.92:1.02
        const sweepLoad=flying?stroke(t-.032*min(i,1),broken,hop):0
        // As the arm comes back, catch the outer bronze coverts with the
        // hand. Leaving the hand down here exposes their reverse edges.
        const catchUp=i===2&&flying?stroke(z+.055,broken,hop,1):0
        let up=mix(high,low-(broken&&i?.155:0)-muscle*(i===2?.195:0),down)-(i===1?.17:0)*tuck+.175*catchUp+.19*flick
        up=mix(up,rest+.11*sin(12*z+i),glide)+bank*k*.54
        let arc=.04-(i===0?1.13:i===1?1.58:2.06)*sweepLoad+(i===2?.045:.09)*tuck+.38*catchUp
        let camber=.17-.61*down-.12*tuck+.21*flick+muscle*(i===2?.125-.44*down:0)
        if(broken&&k<0){
          up=.85-1.07*pulse((t*1.52+.03)%.565,0,.225,.565)+.23*i
          camber=.03
          arc=-.33+.36*up
        }
        // Short reverse strokes in front of the chest. Contact unloads
        // the shoulders first, then the wrists, with a delayed right fold.
        const brake=ramp(dt,hop?-.58:-.685,-.47)
        const cup=brakeBeat(contact-min(delay,.058)*.34+.055)
        const shock=pulse(dt,-.06,.091,.31)
        const foldTime=dt-(k<0?.067:0)
        const carry=ramp(foldTime,i===0?.34:.51,i===0?.096:.196)
        const check=(i===0?.55:i===1?1.12:1.26)-.88*cup+.335*shock
        up=mix(up,check,brake)
        arc=mix(arc,-.10-(i===0?1.13:i===1?1.65:1.98)*cup+.13*shock,brake)
        camber=mix(camber,.16-.28*cup+.10*(i===2?1:0)*cup,brake)
        const u=rise*carry
        lift=mix(lift,up,u)+.132*pulse(foldTime,.34,.424,.55)
        sweep=mix(sweep,arc,u)
        twist=mix(twist,camber,u)
        open=mix(.22,1-tuck*(1-brake),u)
      }else if(g<.84){
        const follow=ramp(g-delay,.745,.185)*ramp(g-.35*delay,-.160,.006)
        lift=mix(lift,i===0?.095:i===1?.69:.91,follow)
        sweep=mix(sweep,i===0?-1.08:i===1?-1.42:-1.8,follow)
        twist-=follow*.04
        open=mix(.22,1,follow)
      }else if(st<.61){
        const counter=ramp(st-delay*.42,-.128,.014)*ramp(st,.6,.17)
        lift=mix(lift,i===0?.46:.39,counter)
        sweep=mix(sweep,.27,counter)
      }else if(roar){
        const u=ramp(z,-.018,.24)*ramp(left+delay,-.18,.27)
        lift=mix(lift,i===0?.59:1.1,u)+u*.045*sin(z*34)
        sweep=mix(sweep,-.21+.11*sin(z*9),u)
        open=u
      }else if(fallen){
        const failure=ramp(z,k<0?.135:.54,k<0?.66:1.04)
        const tryAgain=pulse(z,0,.15,k<0?.47:.74)
        const end=k<0?fore:aft
        lift=mix(lift+(i===0?.57:.89)*tryAgain,end[i*3]-.22*w.bias,failure)
        sweep=mix(sweep-.19*tryAgain,end[i*3+1],failure)
        twist=mix(twist,end[i*3+2],failure)
        // Keep the outside edge clear while the fingers roll onto their faces.
        if(!i)lift+=k>0?.19*pulse(t,.73,.975,1.21):.14*pulse(t,.51,.787,1.07)
        open=.22
      }else if(resting){
        lift+=.07*shift*k+.33*pulse((clock-delay+3.8)%3.8,.47,.86,1.53)
        sweep+=.125*ruffle-.05*shift*k
      }
      // Counter-rotate the cloak at the chest bearing. Let the far
      // fingers breathe above the intake, with the near edge held back.
      if(breath||stoop){
        const close=breath?1:ramp(z,near?.21:.02,near?.74:.53)*ramp(land,.39,.7)
        lift=mix(lift,near?(i===0?.4:i===1?.86:.81):(i===0?.42:i===1?.88:1.04),close)
        sweep=mix(sweep,near?(i===0?-.49:i===1?-.62:-.61):(i===0?-.92:i===1?-1.26:-1.64),close)
        twist=mix(twist,near?-.09:-.07,close)
        const billow=effort*sin(lung-.39*i)
        lift+=close*(.16*billow+.058*i*effort*sin(t*16-i*1.24))
        sweep+=close*((near?.08:.18)*billow+.024*i*billow+.11*near*effort)
        twist+=close*(.078*billow+.033*i*effort*sin(t*16-i*1.32))
        if(!near)lift+=.032*i*close*sin(5.4*clock-.75*i)
      }
      // The wrist is still closing after the rule has changed to idle.
      const key=g>=0&&g<.07?gustPose:st>=0&&st<.07?stabPose:pose
      if(key){
        const lag=delay*(rain||test?.22:.41)
        const enter=!pose?1:ramp(elapsed-lag,0,rain||test?.081:jump?.112:.148)
        const cut=key===gustPose?ramp(g-.35*delay,-.160,.006):key===stabPose?
          ramp(st-delay*.42,-.128,.014):dive?ramp(remaining,.095,0):rain?ramp(left,.04,0):0
        const u=enter*(1-cut)
        const probe=test?.12:0
        const l=key[6+i]+.041*drift+.068*sinkIn+probe
        // Gust and stab release targets already contain the stroke blend.
        if(key===gustPose||key===stabPose){
          lift+=u*(l-liftBase(i,w.bias,wave))
          sweep+=u*(key[9+i]+(i?.155:.086))
          twist+=u*(key[12]-.025-(key===stabPose&&i===2?.17:0))
        }else{
          // Bring the far hood back across the silhouette, leaving the
          // bill clear above the collar on either side of the road.
          const bankOut=rain&&!near?(i===0?.12:i===1?.25:.35):dive&&broken&&k>0&&!near?.41:0
          lift=mix(lift,l-(rain&&near&&i===2?.48:0),u);sweep=mix(sweep,key[9+i]+bankOut,u);twist=mix(twist,key[12],u)
        }
        open=mix(open,key===stabPose?0:rain?4.7:1,u)
      }
      if(skim){
        lift=mix(lift,i===0?.21:.44,skim)
        sweep=mix(sweep,.14,skim)
        twist=mix(twist,-.56,skim)
        open=mix(open,.18,skim)
      }
      if(shrug<.38){
        const throwUp=ramp(shrug-.36*delay,.39,.09)
        lift=mix(lift,i===0?.01:i===1?.28:.34,throwUp)
        sweep=mix(sweep,-.40,throwUp)
        twist=mix(twist,.04,throwUp)
        open+=throwUp
      }
      lift+=force*.26*pulse(hit-delay,.01,.093,.37)*(breath?.2:1)
      if(broken&&k<0&&i===0&&!fallen)lift+=.12*air-.08+.09*load
      lift+=w.bias*open
      const rate=v[j]*w.length+(i?v[j-3]*.84:0)+airY*.32
      const drag=-rate*abs(rate)*(.018+.024*open)
      const freq=charging?46-i*4:i===0?43:i===1?34:29
      spring(j,lift,freq,.79,drag)
      spring(j+1,sweep,freq,.84,-v[j+1]*abs(v[j+1])*.12)
      spring(j+2,twist,freq,.76,drag*.48-airX*.19*air*b.face)
      w.open=open
      w.flow=rate
    }
    for(let a=0;a<feathers.length;a++){
      const f=feathers[a],{b:j,u,primary}=f,w=wings[(f.parent-14)/3]
      const gusting=cloak*(1+effort)*sin(21*clock-u*4+f.k+f.bias-(primary?1:0))
      const flutter=(rain?.028*shake:roar?sin(38*t-u*3-f.k)*.06:0)+.042*gusting+.11*ruffle*(1-fall)
      const fan=(primary?.21:.106)*(u-.5)*(w.open-.22)
      const flex=-.19*Math.tanh(w.flow*.061)*(primary?1:.64)
      const freq=(primary?29:36)-u*6+f.bias*3
      spring(j,fan+flutter*.34,freq,.73)
      spring(j+1,flex+flutter+.024*wave*(1-fall),freq,.71)
    }
  }
  function put(n,a,y=0,z=0){
    J[n].quaternion.copy(rest[n]).multiply(q.setFromEuler(eu.set(a,y,z,'XYZ')))
  }
  function write(){
    for(let i=0;i<size;i++)out[i]=mix(prev[i],x[i],rem/H)
    body.y=out[0];body.pitch=out[1];body.roll=out[2]
    turbine.speed=max(0,out[10]);turbine.glow=max(0,out[11])
    put('neck',out[3],out[7]*.5);put('head',out[4],out[7]*.5,-out[7]*.3);put('jaw',out[5]);put('tail',out[6],-out[2]*.74)
    for(let i=0;i<fins.length;i++)put(fins[i].name,out[bristle]*(.13-.95*fins[i].k),-fins[i].k*out[13])
    J.tail.position.set(tailRoot.x,tailRoot.y+1.40*out[retract]+1.02*out[bristle],tailRoot.z+1.32*out[retract]-.53*out[bristle])
    J.head.position.set(head.x,head.y+out[8],head.z+out[9])
    for(let a=0;a<6;a++){
      const {b,i,k,j,q:r}=wings[a]
      if(!i)parent.identity()
      q.setFromEuler(eu.set(out[b+2],k*out[b+1],k*out[b],'YZX'))
      q.premultiply(intake.setFromAxisAngle(axis,out[k===1?vibration:vibration+1]-out[12]))
      if(out[testStroke])q.premultiply(intake.setFromAxisAngle(spanAxis,k*out[testStroke]))
      j.quaternion.copy(r).multiply(parent.invert()).multiply(q)
      parent.copy(q)
    }
    for(let a=0;a<feathers.length;a++){
      const {j,k,b,q:r}=feathers[a]
      j.quaternion.copy(r).multiply(q.setFromEuler(eu.set(out[b+1],-k*out[b]*.6,k*out[b],'XYZ')))
    }
  }
  function reset(b){
    clock=rem=0;land=gust=stab=hit=9;force=flash=flinch=0;mode=''
    v.fill(0)
    left=b.t??0;airX=b.vx||0;airY=b.vy||0;remember(b)
    enter(b,max(0,(duration(b)||left)-left))
    if(b.flash||b.flinch||mode==='hurt'||mode==='flinch'){
      hit=age;force=b.flash||mode==='hurt'?1:.48
    }
    warning=prior.dive;low=prior.low;drop=prior.drop
    init=true;tick(b,age);init=false;write()
  }
  function update(dt,b){
    const n=b.t??0
    if(!mode||dt>.100001||dt<0)return reset(b)
    const restart=mode===b.mode&&abs(left-dt-n)>.18&&lengths[mode]&&mode!=='breathe'
    const change=mode!==b.mode||restart
    const elapsed=change?min(dt,max(0,(duration(b)||n)-n)):0
    const start=change?min(dt,max(0,left-rem),dt-elapsed):dt
    let pending=change
    const blow=(b.flash||0)>flash||(b.flinch||0)>flinch||b.arm!==lastArm||change&&(b.mode==='hurt'||b.mode==='flinch')
    if(blow){
      const offset=change?start:b.flash?max(0,dt- (.35-b.flash)):0
      hit=-offset-rem;force=b.flash||b.mode==='hurt'||b.arm!==lastArm?1:.48
    }
    rem+=dt
    while(rem>=H-1e-10){
      rem-=H
      const passed=dt-rem
      if(pending&&passed>start+1e-9){
        enter(b,passed-start-H+(restart?max(0,duration(b)-n-elapsed):0))
        pending=false
      }
      age+=H;clock+=H;land+=H;gust+=H;stab+=H;hit+=H;shrug+=H
      left=pending?left-H:n+rem
      if(mode==='beatWarn')gust=-left
      if(mode==='stabWarn')stab=-left
      const u=dt?passed/dt:1
      airX+=(mix(prior.vx,b.vx||0,u)-airX)*.12
      airY+=(mix(prior.vy,b.vy||0,u)-airY)*.12
      warning=mix(prior.dive,b.dive||0,u)
      low=mix(prior.low,b.low||0,u)
      // Interpolate up to the drop, never across its reset.
      drop=(b.drop||0)>prior.drop?prior.drop-passed:(b.drop||0)+rem
      tick(pending?prior:b,age)
    }
    if(pending)enter(b,dt-start-rem+(restart?max(0,duration(b)-n-elapsed):0))
    left=n+rem;remember(b)
    write()
  }
  function dispose(){
    for(const n in rest)J[n].quaternion.copy(rest[n])
    J.tail.position.copy(tailRoot);J.head.position.copy(head);mode=''
  }
  return {update,reset,body,turbine,dispose}
}
