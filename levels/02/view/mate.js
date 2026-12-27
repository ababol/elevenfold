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
