// Madame Soie, the cello of this level (picked by Arnaud, 27 December 2026; model and motion by Astra). How a musician plays: b counts beats, core/view/band.js calls it for every picture.
// Four beats to the tip, four back. The two targets are measured on the instrument.
// Solve in chest-parent space so a lean never breaks contact with the strings.
export function play(J, b, H) {
  const phase = H.bow(b, 8)
  const open = .5 + .5 * phase
  const follow = .5 + .5 * H.wave(b, 8, 2.45)
  const axis = J.bow.position.clone().set(0.96384955,-0.23473578,0.12606805).normalize()
  // The throat lengthens as the chin lifts on the last part of the bow.
  const lift = follow*follow
  J.chest.rotation.set(-.018*open, -.046*open, .008*open)
  J.head.rotation.set(.029 - .132*lift, -.025*follow, .01*follow)
  J.head.position.y += .023*lift
  J.train.rotation.x = .103*lift
  const normal = axis.clone().set(-0.067684408,0.241921896,0.967932135)
  const neck = normal.clone().cross(axis).addScaledVector(normal, -.039/.657)
  const ease = t => t<0 ? 0 : t>1 ? 1 : t*t*(3-2*t)
  const beat = b - 8*Math.floor(b/8)
  const shift = ease((beat-1.6)/1.5) - ease((beat-5.7)/1.45)
  const travel = -.108*shift
  const wave = H.wave(b, 4/3) * (.74 + .26*open)
  // Rotate the hand around the fingerboard. The four pads follow the
  // slight taper and rise of the two middle strings as the hand descends.
  const roll = J.handL.quaternion.clone().setFromAxisAngle(normal, .107*wave)
  const pivot = axis.clone().multiplyScalar(-.097).addScaledVector(normal, .01)
  const wrist = pivot.clone().sub(pivot.applyQuaternion(roll)).addScaledVector(neck,travel + .003*wave)
  for (let i=0; i<4; i++) {
    const pad = J['pad'+i]
    const distance = travel + .003*wave
    pad.position.addScaledVector(neck,distance)
    pad.position.addScaledVector(axis,(i===0 || i===3 ? -1 : 1)*distance*.0085*.41/.657)
    pad.quaternion.setFromAxisAngle(axis, .118*wave)
  }
  // The thumb stays behind the neck as the fingers pass over the heel.
  const brace = travel
  J.brace.position.addScaledVector(neck,brace).addScaledVector(normal,.03*brace)
  function reach(upper, lower, hand, offset) {
    const chest = J.chest.quaternion
    const a = lower.position, c = hand.position, s = upper.position
    const dest = s.clone().add(a).add(c).add(offset)
    dest.sub(s.clone().applyQuaternion(chest))
    const dir = dest.clone()
    const d = dir.length()
    dir.normalize()
    const l = (a.lengthSq() - c.lengthSq() + d*d) / (2*d)
    const side = a.clone().addScaledVector(dir, -a.dot(dir)).normalize()
    const elbow = side.multiplyScalar(Math.sqrt(Math.max(0, a.lengthSq() - l*l))).addScaledVector(dir,l)
    const fore = dest.sub(elbow)
    const qa = upper.quaternion.clone().setFromUnitVectors(a.clone().normalize(), elbow.normalize())
    const qb = lower.quaternion.clone().setFromUnitVectors(c.clone().normalize(), fore.normalize())
    upper.quaternion.copy(chest).invert().multiply(qa)
    lower.quaternion.copy(qa).invert().multiply(qb)
    hand.quaternion.copy(qb).invert()
  }
  reach(J.armR, J.foreR, J.handR, axis.multiplyScalar(-.066 - .215 * phase))
  reach(J.armL, J.foreL, J.handL, wrist)
  J.handL.quaternion.multiply(roll)
}

export function locked(J, b, H) {
  const breath = H.wave(b, 8)
  const vec = (x,y,z) => J.chest.position.clone().set(x,y,z)
  const chest = J.chest, head = J.head
  chest.position.y -= .044 - .004*breath
  chest.rotation.set(.239 - .011*breath, -.085, -.05)
  head.position.y -= .022
  head.rotation.set(.235, .045, -.112)
  const lean = chest.quaternion.clone().multiply(head.quaternion)
  J.train.quaternion.copy(lean).invert()
  J.train.rotation.x += .30
  J.train.rotation.z -= .094
  J.train.rotation.y += .16
  J.train.scale.y = 1.055
  J.cello.rotation.set(.02, 0, -.055)
  const body = J.hips.position.clone().add(chest.position)

  // Fold each elbow around the lap while keeping both grips still.
  function rest(arm, fore, hand, wrist, pole, grip) {
    const a = fore.position, c = hand.position
    const to = wrist.clone().sub(body).sub(arm.position.clone().applyQuaternion(chest.quaternion))
    const dir = to.clone().normalize()
    const l = (a.lengthSq() - c.lengthSq() + to.lengthSq())/(2*to.length())
    const elbow = pole.addScaledVector(dir,-pole.dot(dir)).normalize()
      .multiplyScalar(Math.sqrt(Math.max(0,a.lengthSq()-l*l))).addScaledVector(dir,l)
    const lower = to.sub(elbow)
    const qa = arm.quaternion.clone().setFromUnitVectors(a.clone().normalize(),elbow.normalize())
    const qb = fore.quaternion.clone().setFromUnitVectors(c.clone().normalize(),lower.normalize())
    arm.quaternion.copy(chest.quaternion).invert().multiply(qa)
    fore.quaternion.copy(qa).invert().multiply(qb)
    hand.quaternion.copy(qb).invert().multiply(grip)
  }
  const along = vec(.96384955,-.23473578,.12606805)
  const normal = vec(-.067684408,.241921896,.967932135)
  const up = normal.clone().cross(along)
  const pivot = J.cello.position
  const onCello = (x,y,z) => vec(-.028,.325,.32).addScaledVector(along,x)
    .addScaledVector(up,y).addScaledVector(normal,z).sub(pivot).applyQuaternion(J.cello.quaternion).add(pivot)

  const palm = J.cello.quaternion.clone().multiply(J.handL.quaternion.clone().setFromAxisAngle(up,-.15)).multiply(J.handL.quaternion.clone().setFromAxisAngle(normal,.46))
  rest(J.armL,J.foreL,J.handL,onCello(.132,.689,.143),vec(1,.33,.1),palm)
  for(let i=0;i<4;i++) J['pad'+i].position.copy(onCello(.021,.669-.023*i,.144-.05936*(.669-.023*i-.343)+.003))
  J.brace.position.copy(onCello(.11,.67,.06))
  const outside = vec(-.365,-.798,.475).normalize()
  const down = J.handR.quaternion.clone().setFromUnitVectors(along,outside)
  down.premultiply(J.handR.quaternion.clone().setFromAxisAngle(outside,-.16))
  const wrist = vec(-.463,.638,.113).sub(J.bow.position.clone().applyQuaternion(down))
  rest(J.armR,J.foreR,J.handR,wrist,vec(-.59,-.57,-.9),down)
}

export const STEP = 1.2
export function walk(J, b, H) {
  const V = (x,y,z) => J.hips.position.clone().set(x,y,z)
  const turn = (axis,a) => J.hips.quaternion.clone().setFromAxisAngle(axis,a)
  const X=V(1,0,0), Y=V(0,1,0), Z=V(0,0,1)
  const phase=b-Math.floor(b), a=2*Math.PI*phase
  const {sin,cos}=Math
  const bounce=cos(2*a+1.29), shift=.012*sin(a+.45), trail=sin(a-.8)
  const rise=.842+.023*bounce
  J.pot.scale.setScalar(.001)
  J.hips.position.set(shift,rise,0)
  J.chest.rotation.set(.013,.083+.035*cos(a),-.031+.013*sin(a))
  J.head.rotation.set(.018+.017*cos(2*a+.52),-.18-.026*cos(a),-.034)
  J.train.rotation.set(1.05+.048*trail,.046,-.034)
  J.silk.rotation.set(.28+.11*sin(a-1.6),.065*sin(a-1.8),.04)

  const axes=[[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]]
  // Swing the whole weight of silk about the waist, late on the stride.
  axes.forEach((v,i)=>{
    const part=J['fold'+i]
    part.rotation.set(.041*trail,.065*sin(a-.53),.031*cos(a-.68))
    part.position.set(...v).multiplyScalar(1.1).sub(V(0,.842,0)).applyQuaternion(part.quaternion)
      .add(V(shift,rise,0))
  })
  // A short planted line, then a quick lift of the heel and knee.
  const ease=t=>t*t*(3-2*t)
  function arc(t,d,x,y,v,w) {
    const u=t/d
    return x+(y-x)*ease(u)+d*u*(1-u)*((1-u)*v-u*w)
  }
  for(const k of ['L','R']) {
    const sign=k==='L'?1:-1, t=sign>0?phase:(phase+.5)%1
    const leg=J['leg'+k], knee=J['knee'+k], shin=J['shin'+k], foot=J['foot'+k]
    const x=sign*.082-shift
    const z=t<.404 ? .201-STEP*t
      :t<.516?arc(t-.404,.112,.201-.404*STEP,-.328,-STEP,0)
      :t<.88?arc(t-.516,.364,-.328,.273,0,0)
      :t<.948?arc(t-.88,.068,.273,.201+.052*STEP,0,-STEP):.201+(1-t)*STEP
    const u=Math.max(0,(t-.36)/.64)
    const pitch=u<.07?0:u<.37 ? .63*ease((u-.07)/.30):u<.88 ? .63*ease((.88-u)/.51):0
    const clear=.123*sin(Math.PI*u)**2*(1+.28*cos(Math.PI*u)+.92*cos(Math.PI*u)**2)
    const y=.077+.156*sin(pitch)+clear
    foot.position.set(x,y-rise,z)
    foot.rotation.x=pitch

    // Keep at least sixteen degrees of bend through toe-off.
    const upper=.419, lower=.416
    const dy=rise-y, d=Math.hypot(dy,z)
    const thigh=Math.atan2(z,dy)+Math.acos(Math.min(1,(d*d+upper**2-lower**2)/(2*d*upper)))
    const ky=-upper*cos(thigh), kz=upper*sin(thigh)
    const calf=Math.atan2(kz-z,dy+ky)
    leg.position.set(x,0,0)
    leg.rotation.x=-thigh
    leg.scale.y=upper/.219
    knee.position.set(x,ky,kz)
    knee.rotation.x=(calf-thigh)/2
    knee.scale.y=1.6
    shin.position.copy(knee.position)
    shin.rotation.x=calf
    shin.scale.y=lower/.213
  }

  // The left glove keeps its grip on the fingerboard. Move the neck,
  // thumb and finger pads together in the same frame.
  const unpose = turn(Z,.2443461).multiply(turn(X,.2443461)).multiply(turn(Y,.0698132))
  const carry = turn(X,1.055+.027*trail).multiply(turn(Y,-Math.PI/2))
  const grip = carry.clone().multiply(unpose)
  const left=V(.37+shift,rise+.373-.011*bounce,.31-.024*cos(a))
  // Peel the spike up and forward, circle the knee, then settle back.
  function spin(x,y,z) {
    return turn(V(x,y,z).normalize(), Math.hypot(x,y,z))
  }
  const lift=spin(0.71298,-0.38791,-1.55916), swing=spin(-1.57998,2.26542,1.14926)
  const tip=spin(0.04449,-0.03585,0.10119)
  J.liftcarry.quaternion.copy(lift)
  J.swing.quaternion.copy(swing)
  J.swing.position.set(0.15143,-0.34054,0.10517)
  J.tip.quaternion.copy(tip)
  J.tip.position.set(-0.21817,-0.09956,-0.53383)
  const raised=lift.clone().multiply(swing)
  J.liftcarry.position.copy(left).sub(J.swing.position.clone().applyQuaternion(lift))
    .sub(J.tip.position.clone().applyQuaternion(raised))
  J.carry.quaternion.copy(raised).multiply(tip).invert().multiply(grip)

  // Aim the sleeves and keep the wrist turns independent of the elbows.
  const chest=J.chest.quaternion
  function reach(k,target,pole,q) {
    const arm=J['arm'+k], fore=J['fore'+k], hand=J['hand'+k]
    const a=fore.position, c=hand.position
    const to=target.clone().sub(J.hips.position).sub(J.chest.position)
      .sub(arm.position.clone().applyQuaternion(chest))
    const dir=to.clone().normalize()
    const l=(a.lengthSq()-c.lengthSq()+to.lengthSq())/(2*to.length())
    const elbow=pole.addScaledVector(dir,-pole.dot(dir)).normalize()
      .multiplyScalar(Math.sqrt(Math.max(0,a.lengthSq()-l*l))).addScaledVector(dir,l)
    const qa=turn(X,0).setFromUnitVectors(a.clone().normalize(),elbow.clone().normalize())
    const qb=turn(X,0).setFromUnitVectors(c.clone().normalize(),to.sub(elbow).normalize())
    arm.quaternion.copy(chest).invert().multiply(qa)
    fore.quaternion.copy(qa).invert().multiply(qb)
    hand.quaternion.copy(qb).invert().multiply(q)
  }
  reach('L',left,V(-1.4,-.79,.45),grip)
  const right=V(-.221+shift,rise+.071,.266)
  const pinch=turn(X,.84).multiply(turn(Y,.32))
  reach('R',right,V(-1,-.32,-.55),pinch)
  J.lamp.position.copy(right).add(J.bow.position.clone().applyQuaternion(pinch))
  J.lamp.position.x-=.056
  J.lamp.rotation.z=-.57
  J.lamp.rotation.x=-.42+.068*trail

  // The frog is tucked into the same palm, stick parallel to the neck.
  const frog=left.clone().add(V(-.070,.006,-.098).applyQuaternion(carry))
  J.bow.position.copy(frog.sub(right).applyQuaternion(pinch.clone().invert()))
  J.bow.quaternion.copy(pinch).invert().multiply(carry).multiply(turn(X,.266))
    .multiply(turn(Z,-Math.PI/2)).multiply(unpose)

  // Split each turn across the links of its chain. The offsets cancel
  // at full stride but give the elbow and bow clearance during the blend.
  function transfer(root,mid,end,first,second,elbow,tip) {
    const bend=first.clone().multiply(second)
    root.quaternion.copy(first)
    mid.quaternion.copy(second)
    mid.position.copy(elbow)
    root.position.copy(end.position).sub(elbow.applyQuaternion(first))
    end.position.copy(tip)
    root.position.sub(tip.applyQuaternion(bend))
    end.quaternion.premultiply(bend.invert())
  }
  J.liftlamp.quaternion.copy(turn(Y,-1.32))
  J.liftlamp.position.copy(J.lamp.position)
  J.lamp.position.set(-.35,.23,.245)
  J.liftlamp.position.sub(J.lamp.position.clone().applyQuaternion(J.liftlamp.quaternion))
  J.lamp.quaternion.premultiply(J.liftlamp.quaternion.clone().invert())

  transfer(J.arcL,J.liftforeL,J.foreL,
    spin(-.20634,.25358,.64621),spin(-1.41314,1.707,-1.94668),
    V(-.26033,.38245,-.27143),V(-.32825,-.05773,-.29884))
  // Divide the turn between cuff and palm so the fingers travel with the neck.
  const roll=spin(-.58336,1.69108,2.07206)
  J.palm.quaternion.copy(roll).invert().multiply(J.handL.quaternion)
  J.handL.quaternion.copy(roll)

  transfer(J.give,J.liftbow,J.bow,
    spin(-1.58751,-.52444,-.15106),spin(1.66737,-.56035,1.19471),
    V(-.3009,.90555,.01837),V(.2408,-.92068,-1.59418))
}
