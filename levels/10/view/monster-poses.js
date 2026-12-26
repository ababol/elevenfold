// Apply the returned translation in metres and rotation in local facing space, after yaw.
// Read the three numbers immediately. Each species reuses its own return value.
const {sin,cos,PI,max,min,abs,sqrt,atan2,acos,hypot}=Math, tau=2*PI
const ease=t=>(t=min(1,max(0,t)),t*t*(3-2*t))
const pulse=t=>sin(PI*t)**2
const result=()=>({y:0,pitch:0,roll:0})
function put(out,y=0,pitch=0,roll=0){out.y=y;out.pitch=pitch;out.roll=roll;return out}
const bug=result(),hips=['hipL1','hipL2','hipL3','hipR1','hipR2','hipR3'],knees=hips.map(k=>'knee'+k.slice(3))
// Rotate the upper link from its rest direction to the sphere intersection.
// The lower rotation is relative to that solved upper link, including shell yaw.
function arc(q,x,y,z,X,Y,Z){
  q.set(y*Z-z*Y,z*X-x*Z,x*Y-y*X,hypot(x,y,z)*hypot(X,Y,Z)+x*X+y*Y+z*Z).normalize()
}
function tripod(hip,knee,phase,bob,yaw,s,row){
  const swing=max(0,phase-1)
  const lift=.105*pulse(swing)
  const stride=phase<=1 ? .14-.28*phase:-.14+.28*(2*ease(swing)-swing)
  const c=cos(yaw),r=sin(yaw)
  const fx=s*(.55+.04*pulse(swing)),fz=hip.position.z+.03-.166*row+stride
  const x=c*fx-r*fz-hip.position.x,y=lift-.444-bob,z=r*fx+c*fz-hip.position.z
  const a=knee.position,bx=.186*s,by=-.444,bz=(.041-row*.15)*.924
  const d=hypot(x,y,z),along=(a.lengthSq()+d*d-bx*bx-by*by-bz*bz)/(2*d)
  const radius=sqrt(max(0,a.lengthSq()-along*along))
  let px=s,py=1.36,pz=-.35*row
  const dot=(px*x+py*y+pz*z)/(d*d)
  px-=dot*x;py-=dot*y;pz-=dot*z
  const k=radius/hypot(px,py,pz)
  const ex=along*x/d+k*px,ey=along*y/d+k*py,ez=along*z/d+k*pz
  const q=hip.quaternion
  arc(q,a.x,a.y,a.z,ex,ey,ez)
  arc(knee.quaternion,bx,by,bz,x-ex,y-ey,z-ez)
  knee.quaternion.premultiply(q.invert())
  q.invert()
}
function louse(j,mode,t){
  const u=t*tau*(mode==='flat'?2:1),go=mode==='move',flat=mode==='flat'?ease(t*2):0
  const w=mode==='warn'?ease(t):0,a=mode==='strike'?pulse(t):0,h=mode==='hit'?pulse(t):0,f=mode==='fall'?ease(t):0
  const nod=-.13*w+.14*a-.17*h
  const bob=.017*sin(2*u-.53),yaw=.061*sin(u)
  j.shell.position.y=.49-.37*flat+.105*flat*(1-flat)
  j.shell.rotation.set(nod,go ? yaw:0,3.14*f)
  j.head.rotation.set(-.19*w+.16*a+.15*h,go ? .12*cos(u):-.36*h+.3*f,0)
  j.feelers.rotation.x=.16*sin(u*2)+flat*.68-.28*w+.5*a
  j.mandL.rotation.y= .15+.14*sin(2*u)+.48*w-.12*a+.17*h
  j.mandR.rotation.y=-j.mandL.rotation.y
  for(let i=0;i<6;i++){
    const s=i<3?1:-1,v=i%2?-1:1
    if(go){
      tripod(j[hips[i]],j[knees[i]],(2*t+i%2)%2,bob,yaw,s,i%3-1)
      continue
    }
    const step=-v*cos(u)*.66*flat,lift=max(0,v*sin(u))*.14*flat
    j[hips[i]].rotation.set(0,-s*(step*.34+.21*a-.2*h),s*(.46*flat+.225*lift-.36*f+.32*h),'YXZ')
    j[knees[i]].rotation.set(0,0,s*(.45*flat+.21*lift-.23*f+.23*w+.28*h))
  }
  return put(bug,go ? bob:.09*h+.078*a-.23*f+.42*sin(PI*f)+.14*sin(tau*f),0,.11*h)
}

// The caller adds flight altitude. Bring that altitude to zero by the end of fall.
const bird=result()
function owl(j,mode,t){
  const u=t*tau,go=mode==='move',w=mode==='warn'?ease(t):0,d=mode==='dive'?ease(t):0
  const spit=mode==='spit'?pulse(t):0,a=mode==='strike'?pulse(t):0,h=mode==='hit'?pulse(t):0,f=mode==='fall'?ease(t):0
  const beat=go?1.04*sin(u)+.14*sin(2*u):0
  const shoulder=beat-.72*d+.95*w+.44*spit+.97*a-.64*h+.18*f
  const tip=(go ? .68*sin(u-1.42):0)-.7*w-.32*a+1.07*h-.37*f
  const sweep=.21+1.13*d+.2*a+.25*f,twist=-.32*d
  j.body.rotation.x=.12+.08*cos(u)*go+.79*d-.31*w+.19*a-.37*h-.15*spit
  j.wingL1.rotation.set(twist,sweep,shoulder,'YZX')
  j.wingR1.rotation.set(twist,-sweep,-shoulder,'YZX')
  j.wingL2.rotation.set(0,.38*d,tip,'YZX')
  j.wingR2.rotation.set(0,-.38*d,-tip,'YZX')
  j.tail.rotation.x=.32*sin(u-.6)*go-.05*d-.37*w+.49*h+.54*a
  j.head.rotation.set(-.52*d-.15*w+.43*spit-.23*h,go ? .26*sin(u):1.05*h-.93*f,.14*w)
  j.jaw.rotation.x=.25*w+.74*spit+.52*h+.37*a
  j.legL.rotation.x=.66+.22*beat+.59*d-1.59*a+.41*h
  j.legR.rotation.x=.82+.17*beat+.43*d-1.61*a-.88*h
  return put(bird,.103*sin(u-2.6)*go+.09*w-.12*a+.11*h+1.109*f+.61*sin(PI*f),0,.27*h+PI*f)
}

const silk=result()
function moth(j,mode,t){
  const u=t*tau,go=mode==='move',w=mode==='warn'?ease(t):0,sew=mode==='sew'?1:0
  const a=mode==='strike'?pulse(t):0,h=mode==='hit'?pulse(t):0,f=mode==='fall'?ease(t):0
  const flutter=go||sew?1:0,beat=2*u+.57*sin(u)
  const front=-.26+(.89*sin(beat)+.19*cos(u))*flutter+.84*w-.42*a+.83*h-.25*f
  const rear=.14+.9*sin(beat-.73)*flutter+.72*w-.96*a-.77*h-.4*f
  const sweep=.25+.2*cos(beat)*flutter+.54*a
  j.body.rotation.x=.1*sin(u)*flutter-.3*w+.19*a-.6*h+.23*sew
  j.head.rotation.set(.24*sew*cos(beat)-.21*w-.18*a,.33*h-.27*f,0)
  j.needle.rotation.x=-.3*w-.31*a+.49*h+.54*sew*cos(beat)+.12*sin(beat)*go
  j.foreL.rotation.set(.12,sweep,front,'YZX')
  j.foreR.rotation.set(.12,-sweep,-front,'YZX')
  j.hindL.rotation.set(.04,.16,rear,'YZX')
  j.hindR.rotation.set(.04,-.16,-rear,'YZX')
  return put(silk,.067*sin(u)*go+.031*sin(beat-1.6)*flutter+.09*w-.12*a+.09*h+.467*f+.63*sin(PI*f),0,.13*sin(u)*go-.5*h+PI*f)
}

// One turn advances the platen 12 cm. The bed stays independent of that travel.
const machine=result()
function press(j,mode,t){
  const u=t*tau,go=mode==='move',w=mode==='warn'?ease(t):0
  const a=mode==='strike'?pulse(t):0,h=mode==='hit'?pulse(t):0,f=mode==='fall'?ease(t):0
  const close=mode==='open'?1-ease(t):mode==='shut'?ease(t*1.35):mode==='warn'?1-w:mode==='hit'?0:mode==='strike'?ease(2*t):1
  const shock=mode==='shut'?pulse(max(0,(t-.73)/.27)):a
  j.plate.position.y=.54-.36*close
  j.screw.position.y=.71-.36*close
  j.screw.rotation.y=-tau*3*close
  // Rock the bed on the two loaded hips. Counter-rotate each boot so
  // its entire sole is level and keeps its heading on the lacquer.
  if(go){
    const support=.12-.24*((2*t+.5)%1)
    const radius2=j.kneeL1.position.lengthSq()
    const y=sqrt(radius2-.347**2-support**2)
    j.body.rotation.x=0
    j.head.rotation.set(0,.09*sin(u),0)
    j.mandL.rotation.y=.07
    j.mandR.rotation.y=-.07
    for(let i=0;i<4;i++){
      const s=i<2?1:-1,d=i%2?-1:1,phase=(2*t+1+s*d*.5)%2
      const k=i+(i<2?0:1),hip=j[hips[k]],knee=j[knees[k]],a=knee.position
      const swing=max(0,phase-1)
      const z=phase<=1 ? .12-.24*phase:-.12+.24*(2*ease(swing)-swing)
      const lift=.119*pulse(swing**.75)
      const x=s*sqrt(radius2-(y+lift)**2-z*z)
      arc(hip.quaternion,a.x,a.y,a.z,x,y+lift,z)
      knee.quaternion.copy(hip.quaternion).invert()
    }
    return put(machine,.034-y)
  }
  const pitch=.057*a-.045*w-.09*h
  j.body.rotation.x=pitch
  j.head.rotation.set(-.23*w+.21*a+.16*f,-.32*h,0)
  j.mandL.rotation.y=.07+.61*w-.06*a+.36*h+.18*f
  j.mandR.rotation.y=-j.mandL.rotation.y
  for(let i=0;i<4;i++){
    const s=i<2?1:-1,d=i%2?-1:1
    const k=i+(i<2?0:1)
    j[hips[k]].rotation.set(-pitch,0,s*(.45*f+.23*h+.18*shock+1.52*pitch*d),'XYZ')
    j[knees[k]].rotation.set(-d*(.39*f+.09*shock),0,s*.31*f)
  }
  return put(machine,-.159*f+.075*h-.057*shock+.009*w+.004*a,0,.085*h+.034*f)
}

const guard=result(),scale=2/2.706
// Shortest arc from an unposed arm segment in the sagittal plane to the solved direction.
function aim(q,v,x,y,z){
  q.set(v.y*z-v.z*y,v.z*x,-v.y*x,hypot(v.y,v.z)*hypot(x,y,z)+v.y*y+v.z*z).normalize()
}
// Work in original sculpt coordinates. The elbow pole points out and down.
function reach(arm,fore,hand,s,x,y,z,raised){
  x-=s*.34;y-=1.79;z-=.06
  const a=fore.position.length()/scale,b=hand.position.length()/scale
  const d=hypot(x,y,z),along=(d*d+a*a-b*b)/(2*d),radius=sqrt(max(0,a*a-along*along))
  let px=s*(.25+.68*raised),py=-1+.92*raised,pz=-.18-.48*raised
  const dot=(px*x+py*y+pz*z)/(d*d)
  px-=dot*x;py-=dot*y;pz-=dot*z
  const r=radius/hypot(px,py,pz)
  const ex=along*x/d+r*px,ey=along*y/d+r*py,ez=along*z/d+r*pz
  aim(arm.quaternion,fore.position,ex,ey,ez)
  aim(fore.quaternion,hand.position,x-ex,y-ey,z-ez)
  hand.quaternion.copy(arm.quaternion).invert()
  fore.quaternion.premultiply(hand.quaternion)
  hand.quaternion.copy(arm.quaternion).multiply(fore.quaternion).invert()
}
function stepLeg(thigh,shin,foot,z,lift,rise,lean,kick,fall){
  const a=shin.position.length()/scale,b=foot.position.length()/scale
  const down=1.066+rise-lift
  const beta=acos(max(-1,min(1,(down*down+z*z-a*a-b*b)/(2*a*b))))
  const alpha=atan2(z,down)+atan2(b*sin(beta),a+b*cos(beta))
  const restA=atan2(.19,.533),restB=atan2(-.212,.533)
  thigh.rotation.x=(restA-alpha-lean)*(1-kick)-1.02*kick+.58*fall
  shin.rotation.x=(beta+restB-restA)*(1-kick)-.64*kick+.62*fall
  foot.rotation.x=-lean-thigh.rotation.x-shin.rotation.x+.69*lift-1.42*kick-1.2*fall
}
// The ankle travels linearly in stance. Reach peaks when the body passes the
// planted foot. At the top of the swing the knee waits before the leg unfolds.
function strut(thigh,shin,foot,phase,rise,lean){
  const swing=max(0,phase-1)
  const gather=ease(swing/.44)*(1-ease((swing-.58)/.42))
  const z=phase<=1 ? .32-.64*phase
    : swing<.44 ? -.32+.49*ease(swing/.44)
    : .17+.15*ease((swing-.58)/.42)
  const reach=shin.position.length()+foot.position.length()-.001
  // Lift the rear toes clear of the road before pointing them down.
  const down=sqrt(reach*reach-z*z)-.207*gather-.025*pulse(min(1,swing/.44))
  const lift=phase<=1 ? 0 : 1.066+rise-down/scale
  stepLeg(thigh,shin,foot,z/scale,lift,rise,lean,0,0)
  foot.rotation.x+=1.075*gather*gather-.69*lift
  foot.scale.x=1-.5*gather
}
function knight(j,mode,t){
  const u=t*tau,go=mode==='move',w=mode==='warn'?ease(t):0
  const shoot=mode==='shoot',drawing=mode==='draw'
  const h=mode==='hit'?pulse(t):0,f=mode==='fall'?ease(t):0
  const k=mode==='kick'?pulse(t):0
  const jab=mode==='strike'?pulse(t):0
  const ready=drawing||shoot?1:w,release=shoot?ease((t-.13)/.15):0
  const pull=drawing?ease(t/.83):shoot?1-release:0
  const recoil=shoot?pulse(max(0,(t-.15)/.85)):0
  const beat=2*t%1,walk=go?sin(u):0
  const reachLength=j.shinL.position.length()+j.footL.position.length()-.001
  const stance=.32-.64*beat
  const rise=go?sqrt(reachLength*reachLength-stance*stance)/scale-1.066:-.054*ready-.07*h-.072*k
  // Pin the gaze while the chest travels under it, then thrust forward.
  const push=go?1.5*ease((beat-.52)/.27)-ease((beat-.27)/.25)-.5*ease((beat-.79)/.21):0
  const lean=go?-.045+.174*push:-.26*k+.19*jab-.23*h+1.04*f
  j.body.rotation.set(lean,0,0)
  j.head.rotation.set(go?-lean+.015:-lean*.48+.11*h+.53*f+.048*ready,.42*h-.55*f-.195*ready+.16*jab,.13*h)
  j.jaw.rotation.x=.08+.27*h+.23*k+.19*recoil+.31*f
  j.tail.rotation.set(go ? .225+.12*sin(2*u-1.12):.16+.36*k+.48*h-.11*jab-.28*f,go ? .19*sin(u-.91):.19*f,0)
  if(go){
    strut(j.thighL,j.shinL,j.footL,2*t%2,rise,lean)
    strut(j.thighR,j.shinR,j.footR,(2*t+1)%2,rise,lean)
  }else{
    j.footL.scale.x=j.footR.scale.x=1
    stepLeg(j.thighL,j.shinL,j.footL,-.22*ready-.022,0,rise,lean,k,f)
    stepLeg(j.thighR,j.shinR,j.footR,.22*ready-.022,0,rise,lean,0,f)
  }
  const x=-.34+.07*ready+.42*pull-.78*k-.73*f
  const y=1.02+.466*ready+.054*pull+.145*walk+.59*k+.26*h+.18*f+.43*jab
  const z=1.262+.09*ready+.14*pull-.11*walk-1.37*k-.75*f+.289*jab
  reach(j.armR,j.foreR,j.handR,-1,x,y,z,0)
  // The hand and both string segments share this one draw distance.
  const extra=.475*pull
  reach(j.armL,j.foreL,j.handL,1,.34+ready*(x-.34)+.29*release+.22*k,
    1.33+ready*(y+.125-1.33)+.09*recoil-.13*walk+.28*h+.36*k-.06*jab,
    .73+ready*(z-.385-extra-.73)-.54*release-.15*recoil+.12*walk-.45*f,pull+.82*release)
  j.bow.rotation.set(.14*walk-.26*h+.15*recoil-.55*k+.32*jab,0,-.2*k+1.48*f)
  j.nock.position.z=-(.385+extra)*scale
  const top=.88*.798-.125,bottom=.88*.798+.125
  j.stringTop.rotation.x=atan2(extra,top)
  j.stringBottom.rotation.x=-atan2(extra,bottom)
  j.stringTop.scale.y=hypot(top,extra)/top
  j.stringBottom.scale.y=hypot(bottom,extra)/bottom
  return put(guard,rise*scale+.079*h-.369*f+.332*f*(1-f)+.024*k*(1-k)**5*10)
}
export const poses={louse,owl,moth,press,knight}
