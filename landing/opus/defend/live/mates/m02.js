// Old Ivo, the hand drums of this level (picked by Arnaud, 27 December 2026; model and motion by Astra). How a musician plays: b counts beats, core/view/band.js calls it for every picture.
// The elbow follows its original bend plane. The target is relative to
// the built wrist, in the drum's coordinates, even as the chest sways.
function reach(J, side, dx, dy, dz, pitch, yaw, carried = false) {
  const arm = J['arm'+side], fore = J['fore'+side], hand = J['hand'+side]
  const u = fore.position, v = hand.position, a = u.length(), b = v.length()
  const back = J.chest.quaternion.clone().identity()
  if (!carried) back.copy(J.chest.quaternion).invert()
  const to = arm.position.clone().add(u).add(v)
  to.x += dx
  to.y += dy
  to.z += dz
  to.applyQuaternion(back).sub(arm.position)
  const d = Math.min(a + b - 1e-6, to.length())
  const axis = to.normalize(), along = (a*a - b*b + d*d)/(2*d)
  const elbow = u.clone().addScaledVector(axis, -u.dot(axis)).normalize()
    .multiplyScalar(Math.sqrt(Math.max(0, a*a - along*along))).addScaledVector(axis, along)
  const lower = axis.multiplyScalar(d).sub(elbow).normalize()
  arm.quaternion.setFromUnitVectors(u.clone().normalize(), elbow.normalize())
  const bend = fore.quaternion.setFromUnitVectors(v.clone().normalize(), lower)
  hand.rotation.set(pitch, yaw, 0)
  hand.quaternion.premultiply(back).premultiply(bend.clone().invert())
  bend.premultiply(arm.quaternion.clone().invert())
}

export function play(J,b,H) {
  J.chest.rotation.z = .075*H.wave(b,4,-.23)
  J.head.rotation.y = -.061*H.wave(b,4,-.1)
  // Cross the step between the short and middle shells in a high arc.
  const across = .5+.5*H.wave(b,2,-.5)
  const arc = Math.sin(Math.PI*b)**2
  const tip = Math.sin(Math.PI*(b-.5))**2
  reach(J,'R',.228*across,.099*across+.125*arc,.122*across,-.20*arc,.21*across)
  reach(J,'L',.015*tip,.031*tip,-.01*tip,-.16*tip,0)
  for (let i=0; i<4; i++) J['tapL'+i].rotation.x = -.28*tip*(1-.12*i)
}

export function locked(J,b,H) {
  const breath = H.wave(b,8)
  J.chest.position.y -= .104 - .006*breath
  J.chest.rotation.set(.24 - .016*breath, .09, -.06)
  J.head.position.x += .018
  J.head.rotation.set(.062, .45, -.245)

  // Brace against the middle and tall skins. Let the coat rise with the
  // breath while the load-bearing arms stay in the drums' frame.
  const back = J.chest.quaternion.clone().invert()
  J.armR.position.set(-.219719, .135671 - .006*breath, .167483).applyQuaternion(back)
  J.armL.position.set(.133937, .204578 - .006*breath, .016378).applyQuaternion(back)

  // Roll the right elbow in so the fingers clear the step to the low drum
  // even when release starts on a tap.
  J.armR.rotation.set(.465434, .737878, -1.112593, 'YXZ')
  J.armR.quaternion.premultiply(back)
  J.foreR.rotation.set(-.709961, -.466122, .772774, 'YXZ')
  J.handR.rotation.set(.686629, -.897694, .590132)
  J.armL.rotation.set(-.301647, .020122, .213616, 'YXZ')
  J.armL.quaternion.premultiply(back)
  J.foreL.rotation.set(.145136, -.129711, .570886, 'YXZ')
  J.handL.rotation.set(.000208, .089922, -.801856)
  // Uncurl the index fingers and settle the outer fingers on the hide.
  const right = [-.044, -.025, .009, .052], left = [-.046, -.01, .039, .094]
  for (let i=0; i<4; i++) {
    J['tapR'+i].rotation.x = right[i]
    J['tapL'+i].rotation.x = left[i]
  }
}

export const STEP = 1.4

// Return the swinging foot to the ground at the speed of the planted one.
function arc(t, dt, start, end, v=0, w=0) {
  const u=t/dt
  return start+(end-start)*u*u*(3-2*u)+dt*u*(1-u)*((1-u)*v-u*w)
}

export function walk(J,b,H) {
  const phase=b-Math.floor(b), a=2*Math.PI*phase
  const {sin,cos,PI}=Math
  const roll=sin(a+.42), swing=cos(a-.12), trail=cos(a-.79)
  const rise=.784-.024*cos(2*a-2.16), shift=.027*roll
  const vec=(x,y,z)=>J.base.position.clone().set(x,y,z)
  J.pot.scale.setScalar(.001)
  J.pot.position.z-=.46
  J.hips.position.set(shift,rise,0)
  J.chest.rotation.set(.27+.019*sin(2*a),.038*swing,-.051*roll)
  J.head.rotation.set(-.373+.018*cos(2*a-.4),-.045-.03*swing,.058+.035*roll)

  for(const k of ['L','R']) {
    const s=k==='L'?1:-1, t=s>0?phase:(phase+.5)%1
    const lift=Math.max(0,(t-.36)/.64)
    const z=t<.407 ? .238-STEP*t
      : t<.51?arc(t-.407,.103,-.3318,-.4,-STEP)
      : t<.875?arc(t-.51,.365,-.4,.344)
      : t<.96?arc(t-.875,.085,.344,.294,0,-STEP):.238+STEP*(1-t)
    const pitch=lift<.07?0:lift<.34?arc(lift-.07,.27,0,.81)
      : lift<.82?arc(lift-.34,.48,.81,0):0
    const y=.08+.163*sin(pitch)+.132*sin(PI*lift)**2*(1+.84*cos(PI*lift)**2)
    const x=s*(.129+.03*sin(PI*Math.max(0,Math.min(1,(lift-.08)/.84)))**2)-shift
    const foot=J['foot'+k]
    foot.position.set(x,y-rise,z)
    foot.rotation.set(0,-s*.235,0)
    foot.rotateY(s*.454).rotateX(pitch).rotateY(-s*.454)

    const hz=s*.014*swing, dy=rise-y, dz=z-hz
    const length=Math.hypot(dy,dz)
    const along=(length*length+.414**2-.412**2)/(2*length)
    const thigh=Math.atan2(dz,dy)+Math.acos(Math.min(1,along/.414))
    const ky=-.414*cos(thigh), kz=.414*sin(thigh)+hz
    const calf=Math.atan2(kz-z,dy+ky)
    const leg=J['leg'+k], knee=J['knee'+k], shin=J['shin'+k]
    leg.position.set(s*.087,0,hz)
    leg.rotation.set(1.49-thigh,-s*.821,0,'XYZ')
    leg.scale.set(.862,1,.862)
    knee.position.set(s*(.161+.04*sin(thigh)),ky,kz)
    knee.rotation.set(.69+(calf-thigh)/2,-s*.39,0)
    shin.position.copy(knee.position)
    shin.rotation.set(calf+.134,0,-s*.117,'XYZ')
    shin.scale.set(.98,.998,1)

    const coat=J['coat'+k]
    coat.scale.set(.47,.933,.415)
    coat.rotation.set(.245+.077*s*trail,.065*s,.035*s*trail)
    const hair=J['wind'+k]
    hair.rotation.set(1.304+.032*trail,0,.165+.027*trail,'ZXY')
    hair.scale.z=.56
    hair.position.x-=.055
    hair.position.y+=s>0 ? .125 : .099
    hair.position.z-=.04
  }
  J.hanger.position.set(-.219,.026,.008)
  J.hanger.rotation.set(.09*trail,-.49,-.13)
  J.lamp.rotation.set(.21*trail,.49,.13+.08*sin(a))

  // Two eccentric turns send the binding forward clear of his knees,
  // then round the far shoulder and back in against the coat.
  J.sweep.rotation.y=1.72
  J.sling.rotation.y=1.63
  J.sling.position.set(-1.3159,0,.328)
  J.drums.position.set(.8695,0,.5582)
  const pack=vec(shift,rise+.232+.006*trail,-.38)
  const turn=J.sweep.quaternion.clone().multiply(J.sling.quaternion)
  J.sweep.position.copy(pack)
    .sub(J.sling.position.clone().applyQuaternion(J.sweep.quaternion))
    .sub(J.drums.position.clone().applyQuaternion(turn))
  J.drums.rotation.set(.27+.02*trail,3.35,-.75+.031*roll)
  const inv=J.drums.quaternion.clone().invert()
  J.drums.quaternion.premultiply(turn.invert())
  // Pay out the strap from the binding into the right hand.
  const chest=J.hips.position.clone().add(J.chest.position)
  const axis=vec(.65128,-.90255,.56922)
  J.unfold.quaternion.setFromAxisAngle(axis.clone().normalize(),axis.length())
  J.strap.position.set(-.19578,.08923,.45154)
  J.unfold.position.copy(chest).sub(J.strap.position.clone().applyQuaternion(J.unfold.quaternion))
  J.strap.quaternion.copy(J.unfold.quaternion).invert().multiply(J.chest.quaternion)
  J.knot.quaternion.copy(inv).multiply(J.chest.quaternion)
  J.knot.position.set(-.173564,-.018976,-.149923).sub(vec(.175,.143,-.283).applyQuaternion(J.knot.quaternion))
  J.strap.scale.setScalar(1450)
  J.knot.scale.setScalar(1450)
  J.yoke.position.set(0,0,0)
  J.yoke.scale.setScalar(1450)

  // Set a sleeve from its built directions. Keep the wrist in the
  // shoulder frame so it stays wrapped around the linen.
  function sleeve(k,elbow,wrist) {
    const upper=J['arm'+k], lower=J['fore'+k], hand=J['hand'+k]
    upper.quaternion.setFromUnitVectors(lower.position.clone().normalize(),elbow.clone().sub(upper.position).normalize())
    lower.quaternion.setFromUnitVectors(hand.position.clone().normalize(),wrist.clone().sub(elbow).normalize())
    hand.quaternion.premultiply(lower.quaternion.clone().invert())
    lower.quaternion.premultiply(upper.quaternion.clone().invert())
    lower.position.copy(elbow).sub(upper.position).applyQuaternion(upper.quaternion.clone().invert())
    hand.position.copy(wrist).sub(elbow).applyQuaternion(lower.quaternion.clone().invert()).applyQuaternion(upper.quaternion.clone().invert())
  }
  J.handR.quaternion.set(.453307,.520787,.557021,.461543)
  sleeve('R',vec(-.367,-.031,.247),vec(-.176,.115,.231))
  J.handL.rotation.set(.35+.47*swing,.47,-.44)
  sleeve('L',vec(.368,-.012,.052-.109*swing),vec(.421,-.025-.066*swing,.227-.147*swing))
  for(let i=0;i<4;i++){
    J['tapR'+i].quaternion.setFromAxisAngle(vec(.887,0,-.462).normalize(),1.37+i*.06)
    J['tapL'+i].rotation.x=.19+i*.045
  }
  // Sweep both wrists above the rims during the straight blend. At
  // full stride these extra turns cancel at the shoulder.
  function lift(k,axis,x,y,z) {
    const helper=J['raise'+k], arm=J['arm'+k]
    helper.quaternion.setFromAxisAngle(axis.clone().normalize(),axis.length())
    helper.position.copy(arm.position)
    arm.position.set(x,y,z)
    helper.position.sub(arm.position.clone().applyQuaternion(helper.quaternion))
    arm.quaternion.premultiply(helper.quaternion.clone().invert())
  }
  lift('R',vec(1.52,0,0),-.213,.346,.27)
  lift('L',vec(-1.67659,.65278,-1.21371),.15718,.35253,.34794)
}
