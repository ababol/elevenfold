// Lorn, the double bass of this level (picked by Arnaud, 27 December 2026; model and motion by Astra). How a musician plays: b counts beats, core/view/band.js calls it for every picture.
// The hip and the spike share a pivot. Only the legs blend back to the floor.
export function play(J, b, H) {
  const phase = H.wave(b, 8)
  const angle = 5 * Math.PI / 180 * phase
  const p = J.hips.position, pivot = J.spike.position
  const dx = p.x - pivot.x, dy = p.y - pivot.y
  const c = Math.cos(angle), s = Math.sin(angle)
  p.x = pivot.x + c * dx - s * dy
  p.y = pivot.y + s * dx + c * dy
  J.hips.rotation.z = J.spike.rotation.z = angle
  
  const ease = x => {
    const u = Math.max(0, Math.min(1, x))
    return u * u * (3 - 2 * u)
  }
  // Alternate two stopping positions, gliding along the string every eight beats.
  const bar = Math.floor((b + .75) / 8)
  const change = ease((b + .75 - 8 * bar) / .64)
  const shift = .052 * (bar % 2 ? change : 1 - change)
  J.handL.position.x += shift * 0.007048
  J.handL.position.y += shift * 0.984803
  J.handL.position.z += shift * -0.191055

  function stroke(t, finger, string, strength) {
    // Catch and draw the string, let go on the beat, then bring the hand back.
    const draw = ease((t + .34) / .34)
    const release = ease(t / .245) * (1 - ease((t - .40) / .57))
    const pull = draw * (1 - ease(t / .26))
    const ring = t > 0 ? Math.sin(55 * t) * Math.exp(-10 * t) : 0
    const displacement = strength * (-.022 * draw * (1 - ease(t / .055)) + .005 * ring)
    string.position.x += displacement
    string.position.z -= .04 * displacement
    finger.position.x -= strength * (.012 * pull + .006 * release)
    finger.position.z += strength * (.00048 * pull + .003 * release)
    // The elbow follows the release. The wrist displacement is relative to it.
    const sweep = strength * release
    J.foreR.position.x -= .048 * sweep
    J.foreR.position.y -= .028 * sweep
    J.foreR.position.z += .007 * sweep
    J.handR.position.x -= .010 * strength * pull + .033 * sweep
    J.handR.position.y -= .009 * sweep
    J.handR.position.z += .0004 * strength * pull + .005 * sweep
    J.handR.rotation.z -= .145 * sweep
  }
  stroke(b - 2 * Math.floor((b + .5) / 2), J.pluck, J.course, 1)
  stroke(b + 1 - 8 * Math.floor((b + 1.5) / 8), J.restFinger, J.stepCourse, .86)
}

// Lorn folds over the silent strings. Only his shoulders and bowed head rise.
export function locked(J, b, H) {
  const breath = .009 * H.wave(b, 8, 1)
  J.hips.position.y -= .105
  J.chest.position.x -= .094
  J.chest.position.y -= .059 - breath
  J.chest.position.z -= .078
  J.head.rotation.x = .405
  J.head.rotation.y = .176
  J.head.rotation.z = .41
  J.head.position.x -= .064
  J.head.position.y -= .021
  J.head.position.z -= .022

  // Cancel the breath at the elbows so neither wrist moves.
  J.foreL.position.x -= .06
  J.foreL.position.y -= .018 + breath
  J.foreL.position.z -= .026
  J.foreR.position.x += .061
  J.foreR.position.y += .008 - breath
  J.foreR.position.z += .135

  // The bass tips into his shoulder. Both wrists follow the tilt about the spike.
  // The left hand rests 2.8 cm lower on the neck, the right 11.3 cm lower on the strings.
  J.spike.rotation.x = J.handL.rotation.x = J.handR.rotation.x = .044
  J.spike.rotation.z = J.handL.rotation.z = J.handR.rotation.z = .052
  J.handL.position.x += .0671
  J.handL.position.y += .1503
  J.handL.position.z += .18262
  J.handR.position.x -= .01993
  J.handR.position.y += .02607
  J.handR.position.z += .00829
}

export const STEP = 1.3

export function walk(J, b, H) {
  const {sin,cos,PI,atan2,hypot}=Math
  const phase=b-Math.floor(b), a=2*PI*phase
  const drift=sin(a-.38), lag=sin(a-1.13)
  const rise=.876-.021*cos(2*a-2.16), shift=.012*drift
  const v=(x,y,z)=>J.base.position.clone().set(x,y,z)
  const q=(x,y,z,order='XYZ')=>J.base.quaternion.clone().setFromEuler(J.base.rotation.clone().set(x,y,z,order))
  const rot=(p,r)=>p.clone().applyQuaternion(r)
  const inv=r=>r.clone().invert()
  const hips=J.hips.position.set(shift,rise,0)
  const chest=J.chest.quaternion.copy(q(.815,.028*drift,-.025)).multiply(inv(q(21*PI/180,17*PI/180,-33*PI/180,'YXZ')))
  J.chest.position.set(.007,.105,.061)
  const shoulder=hips.clone().add(J.chest.position)
  const face=q(-.045+.023*lag,-.623,.018*drift)
  const oldFace=q(21*PI/180,17*PI/180,-33*PI/180,'YXZ').multiply(q(-9*PI/180,-23*PI/180,-6*PI/180,'YXZ'))
  J.head.quaternion.copy(inv(chest)).multiply(face).multiply(inv(oldFace))
  J.head.position.add(rot(v(-.019,.043,.095),inv(chest)))
  J.ends.rotation.x=.27+.087*lag
  J.lamp.rotation.set(-.58+.18*sin(a-.8),-1.42,-.48+.08*lag)

  // Swing out from the belt, then let the ring trail the running hip.
  J.lamp.position.set(-.244,.045,.152).add(rot(v(0,0,-.31),J.lamp.quaternion))

  // Short supporting stride, longer arc through the air. Blend the
  // returning boot onto the ground line before its sole touches.
  const ease=t=>t*t*(3-2*t)
  for(const [k,s] of [['L',1],['R',-1]]){
    const t=(phase+(s < 0 ? .5 : 0))%1
    const u=Math.max(0,(t-.36)/.64)
    const pitch=.88*sin(PI*Math.min(1,Math.max(0,(u-.087)/.77)))**2*(1+.35*cos(PI*u))
    const z=.233-STEP*t+STEP*ease(Math.max(0,Math.min(1,(t-.437)/.49)))
    const y=.15*cos(pitch)+.151*sin(pitch)+.165*sin(PI*u)**2
    const x=s*.112
    const foot=J['foot'+k]
    foot.position.set(x,y,z)
    foot.rotation.set(pitch,-s*(s>0?25:13)*PI/180,0)

    // Intersect two circles at the forward knee.
    const d=hypot(rise-y,z), len=.49, calf=s > 0 ? .378 : .367
    const thigh=atan2(z,rise-y)+Math.acos(Math.min(1,(d*d+len*len-calf*calf)/(2*d*len)))
    const ky=rise-len*cos(thigh), kz=len*sin(thigh)
    const bend=atan2(kz-z,ky-y)
    const top=J['leg'+k], knee=J['knee'+k], low=J['calf'+k], shin=J['shin'+k]
    const upper=atan2(s>0?-.013:.146,.493)-thigh
    const lower=bend-(s > 0 ? .248 : .012)
    top.position.set(s>0 ? .107 : -.091,0,0)
    top.rotation.set(upper,0,s*.092)
    knee.position.set(x,ky,kz)
    knee.rotation.set((upper+lower)*.5,0,s*.065)
    low.position.copy(foot.position).add(rot(v(0,.026,0),foot.quaternion))
    low.rotation.set(.78*lower+.22*pitch,0,-s*.055)
    shin.position.copy(knee.position).sub(hips)
    shin.rotation.copy(low.rotation)

    const fold=J['coat'+k], end=J['rag'+k]
    fold.rotation.set(.51+.04*s*lag,-.26*s,.27*s)
    end.position.copy(rot(v(0,-.30,-.133),fold.quaternion)).add(fold.position).add(v(.064*s,0,0))
    end.rotation.set(.65+.095*s*lag,-.22*s,.32*s)
  }

  // Local coordinates run up the instrument from the tip of its pin.
  const old=q(-6*PI/180,-18*PI/180,3*PI/180,'YXZ')
  const board=q(.91,PI,-.41,'XZY')
  const turn=board.clone().multiply(inv(old))
  const center=v(.024+shift,1.210+.93*(rise-.876),-.225)
  const point=(x,y,z)=>center.clone().add(rot(v(x,y-.94,z),board))
  const pin=point(0,0,0)
  const orbit=J.orbit, sling=J.sling
  orbit.rotation.y=3.04
  sling.quaternion.copy(inv(orbit.quaternion)).multiply(turn)
  sling.position.set(.60,0,1.642)
  orbit.position.copy(pin).sub(rot(sling.position,orbit.quaternion)).sub(rot(J.spike.position,turn)).sub(J.spike.position)

  // Divide an action into short rotations. The offsets cancel at the
  // destination but carry the joint round an arc during the crossfade.
  function sweep(joint, links, curve) {
    const total=q(0,0,0), root=links[0]
    root.position.copy(joint.position)
    for (let i=0;i<links.length;i++) {
      const axis=v(...curve.slice(6*i,6*i+3))
      const angle=axis.length()
      const pivot=links[i]
      pivot.quaternion.setFromAxisAngle(axis.normalize(),angle)
      total.multiply(pivot.quaternion)
      const delta=v(...curve.slice(6*i+3,6*i+6))
      root.position.sub(rot(delta,total))
      const next=links[i+1] || joint
      next.position.copy(delta)
    }
    joint.quaternion.premultiply(total.invert())
  }

  // Match the arm plane first, then bend the elbow within that plane.
  function plane(d,e){
    const x=d.clone().normalize(), n=x.clone().cross(e).normalize()
    const r=J.base.quaternion.clone().setFromUnitVectors(v(1,0,0),x)
    const m=rot(n,inv(r))
    return r.multiply(q(atan2(-m.y,m.z),0,0))
  }
  // The right hand leaves the strings and cups the lower rib.
  {
    const upper=J.armR, lower=J.foreR, hand=J.handR
    const s=shoulder.clone().add(rot(upper.position,chest))
    const e=v(-.452+shift,rise+.071,-.014)
    const wrist=point(.404,.614,-.109)
    const d=e.clone().sub(s), h=wrist.clone().sub(e)
    const r=plane(d,h).multiply(inv(plane(lower.position,hand.position)))
    const f=J.base.quaternion.clone().setFromUnitVectors(
      rot(hand.position,r).normalize(),h.clone().normalize()).multiply(r)
    upper.quaternion.copy(inv(chest)).multiply(r)
    lower.position.copy(rot(d,inv(r)))
    lower.quaternion.copy(inv(r)).multiply(f)
    hand.position.copy(rot(h,inv(f)))
    hand.quaternion.copy(inv(f)).multiply(board).multiply(q(0,-PI/2-.35,0)).multiply(inv(old))
    // Curl the two plucking fingers in to meet the wood.
    J.pluck.position.z+=.009
    J.restFinger.position.z+=.007
  }

  // Each group of six numbers is a rotation vector (radians) and
  // a local offset (metres), fitted to clear the hair and shoulders.
  sweep(J.head,[J.nod], [
    -.58182, 2.76364, 1.04818,    -.0939, .16146, .14414
  ])
  sweep(J.foreR,[J.liftR], [
    -1.14419, -1.10371, 2.5511, -0.66171, -0.17255, 0.64461
  ])
  sweep(J.handR,[J.reachR,J.scoopR], [
    0.22038, -1.44202, -0.8168, 0.05933, 0.39627, 0.6186,
    0.15945, -0.97865, -0.0519, -0.00985, -0.79231, -0.69434
  ])

  function axis(x,y,z) {
    const n=v(x,y,z), angle=n.length()
    return q(0,0,0).setFromAxisAngle(n.normalize(),angle)
  }
  // The left palm rolls round the neck as the elbow comes up and over.
  J.raiseL.quaternion.copy(axis(1.14093,2.35803,-1.53336))
  J.armL.quaternion.copy(axis(0.95591,2.30452,1.72999))
  const top=chest.clone().multiply(J.raiseL.quaternion).multiply(J.armL.quaternion)
  const low=axis(-0.50711,-0.04361,0.2798)
  const elbow=v(0.78174,1.29436,0.20046).add(v(shift,rise-.876,0))
  const sleeve=shoulder.clone().add(rot(J.raiseL.position,chest))
  J.foreL.position.copy(rot(elbow.clone().sub(sleeve),inv(top)))
  J.foreL.quaternion.copy(inv(top)).multiply(low)
  const grip=q(0,2.14,0)
  const atNeck=rot(v(.126,0,.115),grip).add(v(0,1.68,.085))
  J.handL.position.copy(rot(point(atNeck.x,atNeck.y,atNeck.z).sub(elbow),inv(low)))
  J.handL.quaternion.copy(inv(low)).multiply(board).multiply(grip).multiply(inv(old))
  sweep(J.foreL,[J.liftL,J.bendL,J.roundL], [
    -1.90495, -2.23145, -0.77731,    -0.34403, -0.10806, 0.83113,
    -2.41545, 1.68572, -0.73317,    0.01493, 0.09101, -0.57293,
    1.47561, 0.93913, 0.23518,    -0.55521, 1.00294, -0.2561
  ])
  sweep(J.handL,[J.reachL,J.rollL,J.graspL], [
    1.90208, 0.35533, 0.39158,    0.21343, -0.24891, -0.84101,
    -1.73754, -2.4681, 0.32101,    -0.46411, 0.19597, 0.31891,
    -0.24643, 1.03211, -2.37591,    0.14229, 0.40931, 0.08335
  ])
}
