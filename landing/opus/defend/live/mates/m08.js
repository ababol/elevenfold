// Rowan, the French horn of this level (picked by Arnaud, 27 December 2026; model and motion by Astra). How a musician plays: b counts beats, core/view/band.js calls it for every picture.
// The breath lifts the entire playing frame, keeping the embouchure sealed.
export function play(J, b, H) {
  const length = 8
  const phase = b - Math.floor(b / length) * length
  const easeIn = (a, z) => {
    const x = Math.max(0, Math.min(1, (phase - a) / (z - a)))
    return x * x * (3 - 2 * x)
  }
  // Fill during the pickup, then let the breath out through the call.
  const air = 1 - easeIn(0, length - 1.05) + easeIn(length - 1.05, length)
  const lift = easeIn(0, 3.54) * (1 - easeIn(5.02, length - 1.05))
  J.chest.position.y += .051 * air
  J.chest.rotation.set(.019 - .076 * air - .102 * lift, -.045 + .13 * lift, .025 - .044 * air - .265 * lift)
  J.ribs.scale.set(1, 1.036 + .035 * H.wave(b, 4, .58), 1.01 + .018 * H.wave(b, 4, .58))
  const twitch = Math.max(0, 1 - Math.abs(phase - 2.64) / .32)
  J.ear.rotation.z = -.43 * twitch * twitch * (3 - 2 * twitch)

  // Change valves across the breath. The paddle and finger share a pivot.
  const calls = [5, 1, 6, 2]
  const n = Math.floor(b / length)
  const t = Math.min(1, (b - length * n) / .31)
  const ease = t * t * (3 - 2 * t)
  for (let i = 0; i < 3; i++) {
    const from = (calls[(n + 3) & 3] >> i) & 1
    const to = (calls[n & 3] >> i) & 1
    J['key' + i].rotation.y = .1 - .24 * (from + (to - from) * ease)
  }
}

export function locked(J, b, H) {
  const breath = H.wave(b, 8)
  J.chest.position.y -= .046 - .009 * breath
  J.chest.rotation.set(.216 - .015 * breath, -.047, -.075)
  J.head.position.z -= .028
  J.head.rotation.set(.308, -.76, .282, 'YXZ')

  // Tip the intact horn across his thighs, with the mouthpiece to one side.
  J.horn.position.set(.0846, .4624, .3087)
  J.horn.rotation.set(.1866, -.2286, -.2167)

  // Support the lower bow with the heel of the hand. The fingers uncurl
  // clear of the brass before the wrist turns into the bell.
  J.armR.position.y -= .014
  J.armR.position.z -= .023
  J.armR.rotation.set(-.266, -.077, -.122)
  J.foreR.rotation.set(.919, .04, .135)
  J.handR.rotation.set(-.65, -.446, -1.45)
  J.armL.position.z += .064
  J.armL.position.y += .021
  J.armL.rotation.set(-.07, .017, .05)
  J.foreL.rotation.set(-.038, .034, .065)
  J.handL.rotation.set(-.13, .49, .14)

  // Keep the sleeping dog's breath in phase with play through the blend.
  J.ribs.scale.set(1, 1.036 + .035 * H.wave(b, 4, .58), 1.01 + .018 * H.wave(b, 4, .58))
}

export const STEP = 1.4

export function walk(J, b, H) {
  const phase=b-Math.floor(b), a=phase*2*Math.PI
  const {sin,cos}=Math
  const trail=sin(a-.8), beat=cos(2*a-2.14)
  const rise=.731-.023*beat, shift=.012*sin(a+.45)
  J.pot.scale.setScalar(.001)
  J.hips.position.set(shift,rise,0)
  J.chest.position.y+=.012*beat
  J.chest.rotation.set(.138+.009*beat,.028*cos(a),-.02*sin(a))
  J.head.rotation.set(.03+.055*trail,-.166-.032*cos(a),-.035)

  // Match the ground speed through the heel and toe contacts, then
  // recover on a cubic curve. Solve the knee forward from the ankle.
  function arc(t,d,x,y,u,v) {
    t/=d
    return x+(y-x)*t*t*(3-2*t)+d*t*(1-t)*((1-t)*u-t*v)
  }
  for(const k of ['L','R']) {
    const s=k==='L'?1:-1,t=s===1?phase:(phase+.5)%1
    const z=t<.39?.232-STEP*t:t<.51?arc(t-.39,.12,-.314,-.388,-STEP,0):
      t<.86?arc(t-.51,.35,-.388,.336,0,0):t<.95?arc(t-.86,.09,.336,.302,0,-STEP):.232+STEP*(1-t)
    const f=Math.max(0,(t-.35)/.65)
    const pitch=f<.06?0:f<.32?arc(f-.06,.26,0,.68,0,0):f<.83?arc(f-.32,.51,.68,0,0,0):0
    const y=.102*cos(pitch)+.205*sin(pitch)+.11*sin(Math.PI*f)**2*(1+.8*cos(Math.PI*f)**2)
    const x=s*.112-shift
    const foot=J['foot'+k]
    foot.position.set(x,y-rise,z)
    foot.rotation.set(pitch,-s*.41888,0)
    const dy=rise-y, d=Math.hypot(dy,z)
    const thigh=Math.atan2(z,dy)+Math.acos(Math.min(1,(d*d+.348**2-.374**2)/(2*d*.348)))
    const ky=-.348*cos(thigh),kz=.348*sin(thigh)
    const calf=Math.atan2(kz-z,dy+ky)
    const upper=J['leg'+k], knee=J['knee'+k],shin=J['shin'+k]
    upper.position.set(.109*s,0,0)
    upper.rotation.set(1.478-thigh,-s*.502,0)
    upper.scale.set(1,1,1.19)
    knee.position.set((x+.109*s)/2,ky,kz)
    knee.rotation.set(.74+(calf-thigh)/2,-s*.24,0)
    shin.position.copy(knee.position)
    shin.rotation.set(calf+s*.151,0,-s*.091)
    shin.scale.y=1.067
  }
  for(const j of [J.cloakchest,J.cloakhips]) {
    j.rotation.set(.837+.036*trail,0,.055*sin(a))
    j.scale.x=.78
  }
  J.shawl.scale.set(.74,1.04,.87)
  J.head.position.y+=.023
  J.queue.rotation.x=.45+.075*trail

  // Keep the dog level. The arc of the lift clears both boots.
  const pup=J.dog
  pup.position.set(.012+shift,.986-.009*beat,.451)
  pup.rotation.set(.04,-.48,.065)
  J.ribs.scale.set(1,1.03+.026*sin(a),1.01+.013*sin(a))
  J.neck.rotation.set(-.06,.1,-.13+.037*trail)
  J.hind.rotation.set(.08,-.16,-1.36+.08*trail)
  J.front.rotation.set(.2,.1,-.95+.073*trail)
  J.tailTip.rotation.set(.49+.056*trail,-.07,-1.28)
  J.lamp.position.set(.204+shift,rise+.092,-.034)
  J.lamp.rotation.set(.105*trail,1.25,.59,'ZXY')

  // Aim the two bones through the elbow to the supporting wrist.
  const V=(...p)=>J.hips.position.clone().set(...p)
  const Q=()=>J.hips.quaternion.clone()
  function carry(k,e,w,turn) {
    const arm=J['arm'+k], fore=J['fore'+k], hand=J['hand'+k]
    const upper=V(...e).sub(arm.position), lower=V(...w).sub(V(...e))
    arm.quaternion.setFromUnitVectors(fore.position.clone().normalize(),upper.clone().normalize())
    fore.position.copy(upper.applyQuaternion(arm.quaternion.clone().invert()))
    const q=Q().setFromUnitVectors(hand.position.clone().normalize(),lower.clone().normalize())
    fore.quaternion.copy(arm.quaternion).invert().multiply(q)
    hand.position.copy(lower.applyQuaternion(q.clone().invert()))
    hand.rotation.set(...turn)
    hand.quaternion.premultiply(q.clone().invert())
  }
  J.armR.position.set(-0.16800,0.15,0.047)
  carry('R',[-.239,-.009,.21],[-.13,.042,.341],[-.43,-.44,-.94])
  J.armL.position.set(.204,.18,.087)
  carry('L',[.27,.047,.298],[.153,.073,.427],[.03,.31,.06])
  J.horn.position.set(-0.3,0.452,0.172)
  J.horn.rotation.set(0.215,-1.641,-0.465,'YXZ')
  // The brass levers used to follow the fingertips. Put them back on the horn.
  const h=J.horn
  const inv=J.armL.quaternion.clone().multiply(J.foreL.quaternion).multiply(J.handL.quaternion).invert()
  for(let i=0;i<3;i++){
    const p=J['paddle'+i],key=J['key'+i]
    p.quaternion.copy(inv).multiply(h.quaternion)
    p.position.copy(key.position).add(V(.348584,-.221734,.169426))
      .applyQuaternion(h.quaternion).add(h.position).sub(V(.153,.073,.427)).applyQuaternion(inv).sub(key.position)
  }
  // Factor the carrying pose into two local turns. During the game's
  // linear blend the second pivot travels in an arc around the first.
  function split(joint,helper,angle,yaw,roll,x,y,z) {
    helper.rotation.set(angle,yaw,roll,'YXZ')
    helper.position.copy(joint.position)
    joint.position.set(x,y,z)
    helper.position.sub(joint.position.clone().applyQuaternion(helper.quaternion))
    joint.quaternion.premultiply(helper.quaternion.clone().invert())
  }
  split(J.armR,J.liftarmR,1.01575,0.05779,1.11665,-0.17835,-0.42593,-0.19634)
  split(J.foreR,J.liftforeR,-1.09633,1.37723,1.49238,-0.406,0.066,-0.017)
  split(J.foreL,J.liftforeL,-1.01367,-2.65695,-0.21612,0.20946,0.00735,-0.08361)
  split(J.handL,J.lifthandL,2.85958,-0.52469,-0.33208,0.18387,0.16319,0.04107)
  split(h,J.lifthorn,-1.04,1.03,-.322,.237,.575,.286)
  split(pup,J.scoop,2.6,0.25,0.24,-0.472,0.58,0.322)
}
