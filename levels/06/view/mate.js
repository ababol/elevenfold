// Hanae, the koto of this level (picked by Arnaud, 27 December 2026; model and motion by Astra). How a musician plays: b counts beats, core/view/band.js calls it for every picture.
// 90 BPM. Only the picked finger breaks contact on the short notes.
export function play(J, b, H) {
  const phase = ((b % 8) + 8) % 8
  const age = note => (phase + 8 - note) % 8
  const smooth = x => (x = Math.min(1, Math.max(0, x)), x*x*(3-2*x))
  const hang = (at, gap, delay=0) => {
    const t = age(at + delay)
    return smooth(t / .94) * smooth((gap - t) / .46)
  }
  const phrase = delay => hang(0, 3, delay) + hang(3+2/3, 7/3, delay) + hang(6, 2, delay)
  const lift = phrase(0)
  const answer = phrase(1)
  const drift = H.wave(b, 8, .15)
  const vib = (.011 + .0021*H.wave(b, .25)) * (hang(.07,2.52) + hang(3.72,1.98) + hang(6.07,1.75))
  J.bend.position.y -= vib
  J.chest.rotation.set(-.062 * answer, .025 * drift, .065 * answer)
  J.head.rotation.set(-.105 * answer, .055 * drift, -.046 * answer)
  J.sway_waveR.rotation.z = -.04 * drift
  J.sway_waveL.rotation.z = -.032 * drift
  for (const [pick, notes, dir] of [[J.pick4,[0,3],1],[J.pick0,[3+1/3,6],-1],[J.pick1,[3+2/3],-1]]) {
    let stroke = 0
    for (const note of notes) {
      const t = age(note)
      stroke += smooth(t/.108) * smooth((.325-t)/.217)
    }
    pick.position.y += .017 * stroke
    pick.position.z += dir * .012 * stroke
    pick.rotation.x = dir * .31 * stroke
  }
  // Recover elbow position from shoulder, wrist and both original bone lengths.
  // Counter-rotate each joint so the sway does not drag the hands off the strings.
  for (const k of ['L','R']) {
    const arm = J['arm'+k], fore = J['fore'+k], hand = J['hand'+k]
    const shoulder = J.hips.position.clone().add(J.chest.position)
    const wrist = shoulder.clone().add(arm.position).add(fore.position).add(hand.position)
    shoulder.add(arm.position.clone().applyQuaternion(J.chest.quaternion))
    const roll = hand.quaternion.clone().identity()
    if (k === 'R') {
      roll.setFromAxisAngle(wrist.clone().set(1,0,0), -.12 * lift)
      wrist.y += .107 * lift
      wrist.x -= .017 * lift
      wrist.z -= .028 * lift
    } else wrist.y -= vib
    const line = wrist.sub(shoulder)
    const d = line.length(), a = fore.position.length(), c = hand.position.length()
    const axis = line.clone().normalize()
    const mid = (a*a + d*d - c*c) / (2*d)
    const pole = fore.position.clone()
    if (k === 'R') pole.y += .024 * lift
    pole.addScaledVector(axis, -pole.dot(axis)).normalize()
    const upper = pole.multiplyScalar(Math.sqrt(Math.max(0, a*a-mid*mid))).addScaledVector(axis, mid)
    const lower = line.sub(upper)
    const q1 = roll.clone().setFromUnitVectors(fore.position.clone().normalize(), upper.normalize())
    const q2 = roll.clone().setFromUnitVectors(hand.position.clone().normalize(), lower.normalize())
    arm.quaternion.copy(J.chest.quaternion).invert().multiply(q1)
    fore.quaternion.copy(q1).invert().multiply(q2)
    hand.quaternion.copy(q2).invert().multiply(roll)
  }
}

export function locked(J, b, H) {
  const breath = H.wave(b, 8)
  J.chest.position.y -= .032 - .0015 * breath
  J.chest.rotation.set(.595 - .005 * breath, -.035, .018)
  J.head.rotation.set(-.413, .052, .281)
  J.bend.position.y = 0

  // Keep the palms down on the short stretch of strings behind the bridges.
  // The thumb pick sits higher on the crown of the soundboard.
  J.pick4.position.y += .014
  J.pick0.position.y -= .004
  J.pick1.position.y -= .010
  const root = J.hips.position.clone().add(J.chest.position)
  for (const k of ['L', 'R']) {
    const arm = J['arm'+k], fore = J['fore'+k], hand = J['hand'+k]
    const left = k === 'L', side = left ? 1 : -1
    arm.position.x -= side * .016
    arm.position.y -= .012
    arm.position.z += .012
    const shoulder = arm.position.clone().applyQuaternion(J.chest.quaternion).add(root)
    const wrist = left ? root.clone().set(.125, .2765, .071) : root.clone().set(-.195, .282, .119)
    const palm = hand.quaternion.clone().setFromEuler(hand.rotation.clone().set(
      left ? -.335 : -.31, left ? -.57 : .27, left ? -.12 : .078, 'YXZ'
    ))

    // Solve back from the still hands so only the shoulders rise with the breath.
    const line = wrist.sub(shoulder)
    const d = line.length(), a = fore.position.length(), c = hand.position.length()
    const axis = line.clone().normalize()
    const mid = (a*a + d*d - c*c) / (2*d)
    const spin = left ? .705 : -.685
    const pole = axis.clone().set(left ? .738 : -.566, -.12, left ? -.573 : -.777)
    pole.addScaledVector(axis, -pole.dot(axis)).normalize()
    const upper = pole.multiplyScalar(Math.sqrt(Math.max(0, a*a-mid*mid))).addScaledVector(axis, mid)
    const lower = line.sub(upper)
    const q1 = palm.clone().setFromUnitVectors(fore.position.clone().normalize(), upper.normalize())
    const q2 = palm.clone().setFromUnitVectors(hand.position.clone().normalize(), lower.normalize())
    // A little forearm twist keeps the fingers clear on the way back to play.
    q2.premultiply(palm.clone().setFromAxisAngle(lower, spin))
    arm.quaternion.copy(J.chest.quaternion).invert().multiply(q1)
    fore.quaternion.copy(q1).invert().multiply(q2)
    hand.quaternion.copy(q2).invert().multiply(palm)
  }
}

export const STEP = .94

export function walk(J, b, H) {
  const phase = b - Math.floor(b), a = phase * Math.PI*2
  const {sin,cos} = Math
  const v = (x,y,z) => J.hips.position.clone().set(x,y,z)
  const rot = (x,y,z) => J.hips.quaternion.clone().setFromEuler(J.hips.rotation.clone().set(x,y,z))
  const turn = (from,to) => J.hips.quaternion.clone().setFromUnitVectors(from.clone().normalize(),to.clone().normalize())
  // A short flat landing and a soft roll onto the split toes. Leave a
  // little of the straight line at both ends of flight for the last contact.
  const rise = .742 + .009*cos(2*a+.72)
  const trail = sin(a-.85)
  J.hips.position.set(0,rise,0)
  J.chest.rotation.x = .01
  J.chest.rotation.y = .17
  J.head.rotation.set(-.24,-.047,.072)
  J.sway_waveL.rotation.x = .24+.054*trail

  function arcZ(t,h,z0,z1,v0,v1) {
    const u=t/h
    return z0+(z1-z0)*u*u*(3-2*u)+h*u*(1-u)*((1-u)*v0-u*v1)
  }
  let kneeHeight = 0, kneeForward = 0
  for (const k of ['L','R']) {
    const left=k==='L', s=left?1:-1, t=left?phase:(phase+.5)%1
    const u=Math.max(0,(t-.36)/.64)
    const z=t<.414 ? .164-STEP*t
      : t<.51 ? arcZ(t-.414,.096,.164-.414*STEP,-.239,-STEP,0)
      : t<.869 ? arcZ(t-.51,.359,-.239,.218,0,0)
      : t<.946 ? arcZ(t-.869,.077,.218,.164+.054*STEP,0,-STEP)
      : .164+STEP*(1-t)
    const pitch=.36*sin(Math.PI*Math.min(1,Math.max(0,(u-.087)/.72)))**2
    const clearance=.07*sin(Math.PI*u)**2*(1+.94*cos(Math.PI*u)**2)
    const y=.059*cos(pitch)+.143*sin(pitch)+clearance
    const foot=J['foot'+k]
    foot.position.set(.068*s,y,z)
    foot.rotation.x=pitch

    // Resolve the forward knee under the wrap and draw the inner folds
    // towards it. The two sides of the outer hem overlap across the shin.
    const d=Math.hypot(rise-y,z)
    const angle=Math.atan2(z,rise-y)+Math.acos(Math.min(1,d/.758))
    const ky=rise-.379*cos(angle), kz=.379*sin(angle)
    const shin=J['shin'+k]
    shin.position.set(.068*s,Math.min(ky,y+.215),kz*.29+z*.17)
    shin.rotation.x=Math.atan2(kz-z,ky-y)
    const knee=J['knee'+k]
    knee.position.set(.038*s,ky-.093,kz*.12-.004)
    knee.rotation.x=-angle*.18
    knee.scale.set(.29,1.03,.27)

    const ground=J['hem0'+k], calf=J['hem2'+k]
    ground.position.set(0,.143+.82*clearance+.158*pitch,.355*z+.003+.009*trail)
    ground.rotation.x=-.022-.35*z
    ground.scale.set(.586,1,.69+.46*Math.abs(z))
    calf.position.set(0,.253+.53*clearance+.09*pitch,.2*z+.19*kz)
    calf.scale.set(.55,1,.66)
    kneeForward += kz*.5
    kneeHeight += clearance*.5
  }
  J.hem3.position.set(0,.386+.12*kneeHeight,.37*kneeForward)
  J.hem3.scale.set(.583,1,.61)
  J.hem4.position.set(0,rise-.198,.23*kneeForward+.007)
  J.hem4.scale.set(.665,1,.554)
  J.hem5.position.set(0,rise+.037,.007)

  // Carry the entire soundboard about the trestle at the lamp end.
  // The sideways turn lifts the opposite end clear of the face.
  const board = rot(-.265,0,-.235).multiply(rot(0,-.82,-Math.PI/2))
  const bottom = v(.122,rise-.204,.425)
  const at = (x,y,z) => v(x,y,z).applyQuaternion(board).add(bottom)
  const lift = J.raiseKoto
  lift.rotation.y = 1.79
  J.koto.position.set(.034,0,.274)
  lift.position.copy(bottom).sub(J.koto.position.clone().applyQuaternion(lift.quaternion))
  J.koto.quaternion.copy(lift.quaternion).invert().multiply(board)
  J.lamp.position.set(.015,-.038,.095)
  J.lamp.quaternion.copy(board).invert()
  J.lamp.rotateX(.12+.105*trail)

  for (const k of ['R','L']) {
    const left=k==='L', s=left?1:-1
    const arm=J['arm'+k], fore=J['fore'+k], hand=J['hand'+k]
    if (!left) arm.position.z += .02
    const shoulder=arm.position.clone().applyQuaternion(J.chest.quaternion).add(J.chest.position).add(J.hips.position)
    const wrist=left ? at(-.66,-.059,-.181) : at(-.336,-.103,.196)
    const axis=wrist.clone().sub(shoulder)
    const d=axis.length(), u=fore.position.length(), l=hand.position.length()
    const mid=(u*u+d*d-l*l)/(2*d)
    axis.normalize()
    const pole=v(.86*s,-1,-.38)
    pole.addScaledVector(axis,-pole.dot(axis)).normalize()
    const elbow=shoulder.clone().addScaledVector(axis,mid).addScaledVector(pole,Math.sqrt(Math.max(0,u*u-mid*mid)))
    const upper=turn(fore.position,elbow.clone().sub(shoulder))
    const lower=turn(hand.position,wrist.clone().sub(elbow))
    arm.quaternion.copy(J.chest.quaternion).invert().multiply(upper)
    fore.quaternion.copy(upper).invert().multiply(lower)

    const fingers=v(left?.55:.36,-.26,1).normalize()
    const palm=v(left?-.15:.1,-1,0)
    palm.addScaledVector(fingers,-palm.dot(fingers)).normalize()
    const grip=turn(fingers,v(0,1,0))
    grip.premultiply(turn(palm.applyQuaternion(grip),v(0,0,s)))
    hand.quaternion.copy(lower).invert().multiply(board).multiply(grip)

    const train=J['train'+k]
    train.position.copy(elbow)
    train.rotation.set((left?.58:.7)+.057*trail,left?.59:-.21,(left?-.18:-.265)+.032*sin(a-.45))
    train.scale.set(.48,left?1.27:1.55,.74)
    for(const [name,q] of [['arm',upper],['fore',lower]]) {
      const fold=J['fold'+name+k]
      fold.quaternion.copy(q).invert().multiply(train.quaternion)
      fold.scale.copy(train.scale)
    }
  }
  // Offset each pair of pivots equally and oppositely in the final pose.
  // Their interpolated positions take the hands around the two edges.
  function arc(name,x,y,z,dx,dy,dz) {
    const lift=J['lift'+name], joint=J[name]
    lift.rotation.set(x,y,z)
    lift.position.copy(joint.position)
    joint.position.set(dx,dy,dz)
    lift.position.sub(joint.position.clone().applyQuaternion(lift.quaternion))
    joint.quaternion.premultiply(lift.quaternion.clone().invert())
  }
  arc('foreR',2.45,-3.273,-.18,-.188,.099,-.022)
  arc('handR',.305,.042,1.889,-.096,-.022,.086)
  arc('foreL',.89550,-1.08616,-.11526,.11594,-.10786,.15834)
  arc('handL',-.2486,-2.60850,-1.81917,.08214,.04308,.15132)

  J.drapeR.quaternion.copy(J.foreR.quaternion).invert()
  J.returnR.quaternion.copy(J.liftforeR.quaternion).invert()
  J.foldforeR.quaternion.copy(J.foldarmR.quaternion)
}
