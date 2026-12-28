// Anselm, the accordion of this level (picked by Arnaud, 27 December 2026; model and motion by Astra). How a musician plays: b counts beats, core/view/band.js calls it for every picture.
// Rest pose is the widest point. Beats -4 to 0 draw out, beats 0 to 4 push in.
export function play(J, b, H) {
  const folds = 12, travel = .324, rise = -.026, angle = .414, lean = .135, pitch = .354/14, keyboard = 14*Math.PI/180, arch = 0
  const close=(1+H.bow(b,8))/2
  J.chest.rotation.z=-lean*close
  const dx=-travel*close, dy=rise*close
  // Rotate each crease about its own centre. Both ends are rigid.
  for(let i=1;i<=folds;i++) {
    const t=i/folds, joint=i===folds ? J.bass : J['fold'+i]
    joint.position.x+=dx*t
    joint.position.y+=dy*t + arch*close*Math.sin(2*Math.PI*t)
    joint.rotation.z=angle*close*t
  }

  // Solve the left elbow in chest space, keeping both bones at their built lengths.
  const S=J.armL.position, upper=J.foreL.position, lower=J.handL.position
  const grip=S.clone().add(upper).add(lower).sub(J.bass.position)
  grip.x+=dx
  grip.y+=dy
  const target=grip.applyQuaternion(J.bass.quaternion).add(J.bass.position)
  S.x-=close*.048
  S.z+=close*.053
  S.y-=close*.018
  const ray=target.sub(S), d=ray.length(), axis=ray.clone().normalize()
  const along=(upper.lengthSq()-lower.lengthSq()+d*d)/(2*d)
  const pole=upper.clone().addScaledVector(axis,-upper.dot(axis)).normalize()
  const elbow=pole.multiplyScalar(Math.sqrt(Math.max(0,upper.lengthSq()-along*along))).addScaledVector(axis,along)
  J.armL.quaternion.setFromUnitVectors(upper.clone().normalize(),elbow.clone().normalize())
  const fore=J.foreL.quaternion.setFromUnitVectors(lower.clone().normalize(),ray.sub(elbow).normalize())
  J.handL.quaternion.copy(fore).invert().multiply(J.bass.quaternion)
  fore.premultiply(J.armL.quaternion.clone().invert())

  // Land on the downbeat, hold the middle notes while index and little finger change.
  const phase=((b%8)+8)%8, at=phase%4
  const u=Math.min(1,Math.max(0,(at-3.28)/.72))
  const blend=u*u*(3-2*u)
  const spread=phase<4 ? blend : 1-blend
  const lift=.034*Math.sin(Math.PI*blend)
  for(const [finger,sign] of [[J.index,1],[J.little,-1]]) {
    finger.position.x-=sign*Math.sin(keyboard)*pitch*spread
    finger.position.y+=sign*Math.cos(keyboard)*pitch*spread
    finger.position.z+=lift
  }
}

export function locked(J, b, H) {
  const v = (x,y,z) => J.chest.position.clone().set(x,y,z)
  const turn = (axis,angle) => J.chest.quaternion.clone().setFromAxisAngle(axis,angle)
  const X = v(1,0,0), Y = v(0,1,0), Z = v(0,0,1)

  // Both trouser legs share the hip bone. Sink into them above the boot cuffs.
  J.hips.position.add(v(-.017,-.071,0))
  J.hips.scale.y = .91
  for (const leg of [J.legR,J.legL]) {
    leg.position.x += .017
    leg.position.y += .071/.91
    leg.scale.y = 1/.91
  }
  J.chest.scale.y = 1/.91
  J.chest.position.y += .012 + .005*H.wave(b,8)
  J.chest.rotation.set(.49,0,-.21)
  J.head.rotation.set(.50,.36,.065)

  // Lay all twelve pleats parallel, allowing a little room for their metal tips.
  const unbend = J.chest.quaternion.clone().invert()
  const box = unbend.clone().multiply(turn(X,-.14))
  const centre = v(.01,-.092,.32).applyQuaternion(unbend)
  const at = (x,y,z) => v(x,y,z).applyQuaternion(box).add(centre)
  const half = .066, rad = Math.PI/180
  const keyTilt = 14*rad, bassTilt = -16*rad
  for (let i=0; i<=12; i++) {
    const t = i/12, j = i===0 ? J.keys : i===12 ? J.bass : J['fold'+i]
    j.position.copy(at(half*(2*t-1),0,0))
    const tilt = Math.atan2((1-t)*Math.sin(keyTilt)+t*Math.sin(bassTilt),
                            (1-t)*Math.cos(keyTilt)+t*Math.cos(bassTilt))
    j.quaternion.copy(box).multiply(turn(Z,-tilt))
  }

  // Wrap the forearms around the closed case. Let the pads lie on the two
  // inside rails, clear of the playing rows. Solve the elbows below the wrists.
  for (const side of ['R','L']) {
    const left = side==='L'
    const arm = J['arm'+side], fore = J['fore'+side], hand = J['hand'+side]
    arm.position.add(left ? v(-.048,-.026,.04) : v(.024,-.036,.006))
    const wrist = left ? at(half+.168,-.002,.129) : at(-half-.17,-.145,.173)
    const reach = wrist.sub(arm.position), d = reach.length()
    const axis = reach.clone().normalize(), upper = fore.position, lower = hand.position
    const along = (upper.lengthSq()-lower.lengthSq()+d*d)/(2*d)
    const pole = v(left ? .52 : -.74,-1,.12).applyQuaternion(unbend)
    const elbow = pole.addScaledVector(axis,-pole.dot(axis)).normalize()
      .multiplyScalar(Math.sqrt(Math.max(0,upper.lengthSq()-along*along))).addScaledVector(axis,along)
    arm.quaternion.setFromUnitVectors(upper.clone().normalize(),elbow.clone().normalize())
    if (!left) arm.quaternion.multiply(turn(upper.clone().normalize(),.5))
    fore.quaternion.setFromUnitVectors(lower.clone().normalize(),reach.sub(elbow).normalize())
    // Roll the forearm so the palm stays under the strap during the blend.
    if (left) fore.quaternion.multiply(turn(lower.clone().normalize(),1.16))
    hand.quaternion.copy(fore.quaternion).invert().multiply(box).multiply(turn(Z,left ? .28 : -.16))
    if (left) hand.scale.set(1,.93,.71)
    hand.quaternion.multiply(turn(Y,left ? .09 : -.008))
    fore.quaternion.premultiply(arm.quaternion.clone().invert())
  }
  J.sash.position.z -= .064
  J.sash.rotation.x = .205
}

export const STEP = 1.8

export function walk(J, b, H) {
  const {sin,cos,PI} = Math, phase = b-Math.floor(b), a = 2*PI*phase
  const bob = -cos(2*a-1.96), swing = cos(a-.17), trail = sin(a-.72)
  const rise = .951+.043*bob, shift = .016*sin(a+.45)
  const v = (x,y,z) => J.hips.position.clone().set(x,y,z)
  const turn = (axis,t) => J.hips.quaternion.clone().setFromAxisAngle(axis,t)
  const X=v(1,0,0), Y=v(0,1,0), Z=v(0,0,1)
  J.hips.position.set(shift,rise,0)

  function arc(t,d,x,y,u=0,w=0) {
    const s=t/d
    return x+(y-x)*s*s*(3-2*s)+d*s*(1-s)*((1-s)*u-s*w)
  }
  for (const k of ['L','R']) {
    const left=k==='L', sign=left?1:-1, t=left?phase:(phase+.5)%1
    const leg=J['leg'+k], shin=J['shin'+k], foot=J['foot'+k]
    const thigh=J['thigh'+k], knee=J['knee'+k], calf=J['calf'+k]
    const top=knee.position.clone().sub(thigh.position)
    const bottom=knee.position.clone().sub(calf.position)
    // Keep the planted path straight a little beyond toe-off and before contact.
    const z=t<.36 ? .27-STEP*t
      : t<.46 ? arc(t-.36,.1,-.378,-.47,-STEP)
      : t<.88 ? arc(t-.46,.42,-.47,.391)
      : t<.96 ? arc(t-.88,.08,.391,.342,0,-STEP)
      : .27+(1-t)*STEP
    const pitch=t<.36 ? 0 : t<.54 ? arc(t-.36,.18,0,.91)
      : t<.905 ? arc(t-.54,.365,.91,0) : 0
    const up=PI*Math.max(0,t-.31)/.69
    const clearance=.197*sin(up)**2*(1+.29*cos(up)+.83*cos(up)**2)
    const y=.136*cos(pitch)+.185*sin(pitch)+clearance
    const x=sign*.105-shift, hz=sign*.018*swing
    const ankle=v(x,y-rise,z)
    shin.position.copy(ankle).sub(leg.position)
    foot.rotation.set(pitch,(left?-24:30)*PI/180,0)

    // Two rigid links meet at a forward knee, with the fabric easing across it.
    const l1=.542, l2=.407, dist=Math.hypot(rise-y,z-hz)
    const angle=Math.atan2(z-hz,rise-y)+Math.acos(Math.min(1,(dist*dist+l1*l1-l2*l2)/(2*dist*l1)))
    thigh.position.set(sign*.103,0,hz)
    knee.position.set((x+sign*.103)/2,-l1*cos(angle),hz+l1*sin(angle))
    calf.position.copy(ankle)
    const upper=knee.position.clone().sub(thigh.position), lower=knee.position.clone().sub(ankle)
    thigh.scale.setScalar(upper.length()/top.length())
    calf.scale.setScalar(lower.length()/bottom.length())
    thigh.quaternion.setFromUnitVectors(top.normalize(),upper.normalize())
    calf.quaternion.setFromUnitVectors(bottom.normalize(),lower.normalize())
    knee.quaternion.copy(thigh.quaternion).slerp(calf.quaternion,.5)
    shin.quaternion.copy(calf.quaternion).slerp(foot.quaternion,.28)
    foot.quaternion.premultiply(shin.quaternion.clone().invert())
  }

  // Twist the shoulders toward the keyboard, keeping his gaze down the road.
  const chest=J.chest.quaternion
  chest.copy(turn(X,.18-.022*bob)).multiply(turn(Y,-.66+.066*swing))
    .multiply(turn(Z,-12*PI/180)).multiply(turn(X,13*PI/180))
  const local=chest.clone().invert()
  J.head.quaternion.copy(local).multiply(turn(Y,-.14)).multiply(turn(X,.031+.019*cos(2*a-2.6)))
    .multiply(turn(Z,-.157+.035*trail))
  J.brim.rotation.x=.066*sin(2*a-1.94)
  J.sash.position.set(-.131,.076,-.018)
  J.sash.rotation.set(1.45+.086*trail,-1.34,.16)

  // Each spring off the ground draws the folds out. Carry both end frames
  // rigidly, using the original wrist offsets and the original fan angles.
  const close=(1+cos(2*a-1.56))*.5
  const caseTurn=local.clone().multiply(turn(Y,-.9+.069*swing)).multiply(turn(Z,-.095))
  const anchor=v(-.201+.085*close,.055,.346).applyAxisAngle(Y,-.9+.069*swing).applyQuaternion(local)
  const origin=J.keys.position.clone()
  const grips={}
  for (const k of ['L','R']) {
    const wrist=J['arm'+k].position.clone().add(J['fore'+k].position).add(J['hand'+k].position)
    wrist.sub(k==='R'?J.keys.position:J.bass.position)
    grips[k]=wrist
  }
  for (let i=0; i<=12; ++i) {
    const t=i/12, joint=i===0?J.keys:i===12?J.bass:J['fold'+i]
    joint.position.sub(origin).add(v(-.354*close*t,-.026*close*t,0))
      .applyQuaternion(caseTurn).add(anchor)
    joint.quaternion.copy(caseTurn).multiply(turn(Z,.414*close*t))
  }
  J.lamp.quaternion.copy(J.keys.quaternion).invert().multiply(local)
    .multiply(turn(X,.18+.21*sin(2*a-2.56))).multiply(turn(Y,-.97))

  for (const k of ['R','L']) {
    const left=k==='L', end=left?J.bass:J.keys
    const arm=J['arm'+k], fore=J['fore'+k], hand=J['hand'+k]
    const wrist=grips[k].applyQuaternion(end.quaternion).add(end.position)
    arm.position.add(v(left?-.03:.013,.024,left?-0.0067:-.046))
    const reach=wrist.sub(arm.position), d=reach.length(), axis=reach.clone().normalize()
    const upper=fore.position, lower=hand.position
    const h=(upper.lengthSq()-lower.lengthSq()+d*d)/(2*d)
    const pole=v(left?0.553:-1,-1,left?-0.62:-.3).applyQuaternion(caseTurn)
    const elbow=pole.addScaledVector(axis,-pole.dot(axis)).normalize()
      .multiplyScalar(Math.sqrt(Math.max(0,upper.lengthSq()-h*h))).addScaledVector(axis,h)
    arm.quaternion.setFromUnitVectors(upper.clone().normalize(),elbow.clone().normalize())
    fore.quaternion.setFromUnitVectors(lower.clone().normalize(),reach.sub(elbow).normalize())
    // Roll about the bones without displacing either point of contact.
    arm.quaternion.multiply(turn(upper.clone().normalize(),left?0.0492+0.0652*close:-1.1125))
    fore.quaternion.multiply(turn(lower.clone().normalize(),left?0.4998+0.7696*close:-0.6616))
    hand.quaternion.copy(fore.quaternion).invert().multiply(end.quaternion)
    fore.quaternion.premultiply(arm.quaternion.clone().invert())
  }

  // Offset each pivot, then take the inverse on its children. The offsets
  // cancel at full stride but steer the release around the sleeves and knees.
  function arcOut(parent, children, rot, offset) {
    parent.quaternion.copy(rot)
    parent.position.copy(offset)
    const inv=rot.clone().invert()
    for (const j of children) {
      j.position.sub(offset).applyQuaternion(inv)
      j.quaternion.premultiply(inv)
    }
  }
  const ends = [J.keys,J.bass]
  for(let i=1;i<12;i++) ends.push(J['fold'+i])
  arcOut(J.carry,ends,turn(X,.58),v(0,.52,.14))
  arcOut(J.round,[J.armR,J.armL],turn(X,-0.3774).multiply(turn(Y,0.1757)).multiply(turn(Z,-0.096)),v(-0.5574,0.2499,0.0124))
  // The sash turns around the belt before its long ends stream behind him.
  arcOut(J.wrap,[J.sash],turn(Y,2.15).multiply(turn(X,1.009)).multiply(turn(Z,-3.124)),v(-.225,-.322,-.449))
  arcOut(J.tuck,[J.sash],turn(Y,-1.568).multiply(turn(X,.397)).multiply(turn(Z,-2.901)),v(-.047,.139,-.434))
}
