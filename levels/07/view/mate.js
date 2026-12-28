// Ezra, the trumpet of this level (picked by Arnaud, 27 December 2026; model and motion by Astra). How a musician plays: b counts beats, core/view/band.js calls it for every picture.
// The instrument and fingertips share a frame at the neck. Solve each
// elbow in chest space so the wrist arrives at the grip through the rest.
function follow(J, side, swell=0) {
  const upper = J['arm' + side], lower = J['fore' + side], wrist = J['hand' + side]
  const u = lower.position.clone(), v = wrist.position.clone()
  const target = u.clone().add(v).add(upper.position).sub(J.head.position)
    .applyQuaternion(J.horn.quaternion).add(J.horn.position).sub(upper.position)
  const d = target.length(), axis = target.normalize()
  const along = (u.lengthSq() - v.lengthSq() + d*d) / (2*d)
  // Bias the supporting elbow back toward the knee as his chest lifts.
  const pole = u.clone()
  pole.y -= .148*swell
  pole.addScaledVector(axis, -axis.dot(pole)).normalize()
  const elbow = pole.multiplyScalar(Math.sqrt(Math.max(0, u.lengthSq() - along*along)))
    .addScaledVector(axis, along)
  const fore = axis.multiplyScalar(d).sub(elbow)
  upper.quaternion.setFromUnitVectors(u.normalize(), elbow.normalize())
  lower.quaternion.setFromUnitVectors(v.normalize(), fore.normalize()).premultiply(upper.quaternion.clone().invert())
  wrist.quaternion.copy(upper.quaternion).multiply(lower.quaternion).invert().multiply(J.horn.quaternion)
}

function ease(x) {
  x = Math.min(1, Math.max(0, x))
  return x*x*(3-2*x)
}

function phrase(b) {
  // Three, five and four beats of sound. Take a longer breath on the last.
  const beat = (b % 16 + 16) % 16
  const i = beat < 4 ? 0 : beat < 10 ? 1 : 2
  const t = beat - [0,4,10][i], end = [3,5,4][i], gap = i === 2 ? 2 : 1
  const rest = ease((t-end)/(.49*gap)) * ease((end+gap-t)/(.51*gap))
  // Keep rising to the release. Let the breath out on the way down.
  const swell = ease(t/end)*(1-ease((t-end)/(.49*gap)))
  return {i,t,end,gap,rest,swell}
}

export function play(J, b, H) {
  const {i,t,end,gap,rest,swell} = phrase(b)
  const lag = phrase(b-.32).swell
  const wave = H.wave(b,8)
  const yaw = 46 * Math.PI/180
  const right = J.head.position.clone().set(Math.cos(yaw),0,-Math.sin(yaw))
  const breath = -(6.2*Math.PI/180 - .057)*swell + .079*rest
  J.chest.position.y += 0.019*swell
  J.chest.quaternion.setFromAxisAngle(right, -.057*swell + .023*rest)
  const pitch = -0.069813
  const forward = right.clone().set(Math.sin(yaw),0,Math.cos(yaw)).applyAxisAngle(right, breath-pitch)
  J.chest.rotateOnAxis(forward, 0.018*wave)
  J.head.quaternion.setFromAxisAngle(right, breath)
  J.horn.quaternion.setFromAxisAngle(right, breath + 0.2*rest)
  J.horn.position.x += .048*Math.sin(yaw)*rest
  J.horn.position.z += .048*Math.cos(yaw)*rest
  J.horn.position.y -= 0.009*rest
  follow(J,'L',swell)
  follow(J,'R')
  // Reset the fingers while the pistons are released at the bottom.
  const pressed = [1,6,2,1][i + Number(t >= end + gap*.49)]
  const amount = .013*(1-rest)
  const down = right.clone().set(Math.sin(yaw)*Math.sin(pitch), -Math.cos(pitch), Math.cos(yaw)*Math.sin(pitch))
  for (let k=0; k<3; k++) {
    if (pressed & (1<<k)) J['key'+k].position.addScaledVector(down, amount)
  }
  J.bib.rotation.x = -.062*lag
  J.queue.rotation.x = .09*(swell-lag) + .043*lag
}

export function locked(J, b, H) {
  const breath = H.wave(b, 8)
  const point = (x,y,z) => J.chest.position.clone().set(x,y,z)
  J.chest.position.z -= .028
  J.chest.position.y -= .071 - .006*breath
  const lean = 35 * Math.PI/180
  J.chest.quaternion.setFromAxisAngle(point(Math.cos(lean),0,-Math.sin(lean)), .31 - .01*breath)
  J.chest.rotateY(-.155)
  J.head.rotation.set(-.073,-.083,.11)

  // Lay the horn across the front of the knee. Anchor the mouthpiece
  // in seat space so the breath never lifts it towards his lips.
  const local = J.chest.quaternion.clone().invert()
  const inChest = p => p.sub(J.hips.position).sub(J.chest.position).applyQuaternion(local)
  const angle = (pitch,yaw,roll) => J.horn.quaternion.clone().setFromEuler(
    J.horn.rotation.clone().set(pitch*Math.PI/180,yaw*Math.PI/180,roll*Math.PI/180,'YXZ'))
  const playing = angle(4,46,0)
  const mouth = J.key1.position.clone().sub(point(0,.028,.226).applyQuaternion(playing))
  J.horn.quaternion.copy(local).multiply(angle(7,37,62)).multiply(playing.invert())
  J.horn.position.copy(inChest(point(0.005,0.543,0.209))).sub(mouth.applyQuaternion(J.horn.quaternion))

  // The palms are skinned to the horn. Pose each sleeve in chest space
  // and fit its cuff to that grip, leaving all three pistons released.
  for (const side of ['L','R']) {
    const upper = J['arm'+side], lower = J['fore'+side], wrist = J['hand'+side]
    const grip = upper.position.clone().add(lower.position).add(wrist.position)
      .sub(J.head.position).applyQuaternion(J.horn.quaternion).add(J.horn.position)
    if (side === 'L') {
      upper.position.add(point(-0.006,0.009,0.034))
      upper.quaternion.setFromEuler(upper.rotation.clone().set(0.906,1.279,1.858, 'XYZ'))
      lower.quaternion.setFromEuler(lower.rotation.clone().set(1.218,0.806,0.965, 'XYZ'))
    } else {
      upper.position.add(point(0.024,-0.042,0.074))
      upper.quaternion.setFromEuler(upper.rotation.clone().set(0.21,0.291,-2.492, 'XYZ'))
      lower.quaternion.setFromEuler(lower.rotation.clone().set(-0.024,0.305,-0.771, 'XYZ'))
    }
    const inverse = upper.quaternion.clone().invert()
    lower.position.copy(grip).sub(upper.position)
      .sub(wrist.position.clone().applyQuaternion(lower.quaternion)).applyQuaternion(inverse)
    wrist.quaternion.copy(lower.quaternion).invert().multiply(J.horn.quaternion)
    lower.quaternion.premultiply(inverse)
  }
}

export const STEP = 1.35

export function walk(J, b, H) {
  const phase = b - Math.floor(b), a = phase * 2*Math.PI
  const {sin,cos,PI} = Math, rad = PI/180
  const V = (x,y,z) => J.hips.position.clone().set(x,y,z)
  const Q = (x=0,y=0,z=0) => J.hips.quaternion.clone().setFromEuler(
    J.head.rotation.clone().set(x,y,z,'YXZ'))
  const yaw = Q(0,35*rad), forward = yaw.clone().invert()
  const swing = cos(a-.14), lag = sin(a-.72)
  const rise = .7 - .029*cos(2*a-2.15), shift = .017*sin(a+.45)
  J.pot.scale.setScalar(.001)
  J.pot.position.z = -.55
  J.hips.position.set(shift,rise,0)
  J.hips.quaternion.copy(forward)

  function arc(t, dt, start, end, v, w) {
    const u=t/dt
    return start+(end-start)*u*u*(3-2*u)+dt*u*(1-u)*((1-u)*v-u*w)
  }
  for (const k of ['L','R']) {
    const left=k==='L', s=left?1:-1, t=left?phase:(phase+.5)%1
    const leg=J['leg'+k], shin=J['shin'+k], knee=J['knee'+k], boot=J['foot'+k]
    const lift = Math.max(0,(t-.36)/.64)
    const z = t<.41 ? .233-STEP*t
      : t<.525 ? arc(t-.41,.115,.233-STEP*.41,-.412,-STEP,0)
      : t<.865 ? arc(t-.525,.34,-.412,.306,0,0)
      : t<.95 ? arc(t-.865,.085,.306,.233+STEP*.05,0,-STEP)
      : .233+STEP*(1-t)
    const pitch = .68*ease((lift-.08)/.24)*(1-ease((lift-.32)/.44))
      -.14*ease((lift-.66)/.13)*(1-ease((lift-.79)/.13))
    const y = -.001+.147*sin(PI*lift)**2+.176*Math.max(0,sin(pitch))+.09*Math.max(0,-sin(pitch))
    // The boots travel on straight rails through contact and toe-off.
    const airborne = Math.max(0,Math.min(1,(lift-.08)/.84))
    const x = s*(.135+.021*sin(PI*airborne)**2)-shift
    const foot = V(x,y-rise,z), toe=Q(pitch,s*.106)
    const ankle = V(0,.202,0).applyQuaternion(toe).add(foot)
    const hip = V(s*.104,0,s*.01*swing)
    const off = ankle.clone().sub(hip), d=off.length(), axis=off.normalize()
    const out=V(s*.31,0,1)
    out.addScaledVector(axis,-out.dot(axis)).normalize()
    const f=Math.min(.351,(d*d+.355**2-.232**2)/(2*d))
    const kn=hip.clone().addScaledVector(axis,f).addScaledVector(out,Math.sqrt(.355**2-f*f))
    const upper=kn.clone().sub(hip), lower=ankle.clone().sub(kn)

    // Undo the seated bend and aim the trouser rings down either side of the knee.
    const u=knee.position.clone().sub(leg.position).applyQuaternion(forward)
    const v=boot.position.clone().sub(knee.position).add(V(0,.202,0)).applyQuaternion(forward)
    const turn=(from,to) => yaw.clone().multiply(Q().setFromUnitVectors(
      from.clone().normalize(),to.clone().normalize())).multiply(forward)
    leg.position.copy(hip).applyQuaternion(yaw)
    leg.quaternion.copy(turn(u,upper))
    shin.quaternion.copy(turn(v,lower))
    shin.position.copy(kn).addScaledVector(lower,.78*(1-v.length()/lower.length())).applyQuaternion(yaw)
    knee.position.copy(kn).applyQuaternion(yaw)
    knee.quaternion.copy(turn(u.normalize().add(v.normalize()),upper.normalize().add(lower.normalize())))
    boot.position.copy(foot).applyQuaternion(yaw)
    boot.quaternion.copy(yaw).multiply(toe).multiply(Q(0,-(left?54:27)*rad))
    const tail=J['coat'+k]
    tail.position.copy(V(0,-.013,-.092)).applyQuaternion(yaw)
    tail.quaternion.copy(yaw).multiply(Q(.81+s*.095*lag,-s*.135,-s*.042)).multiply(forward)
  }
  // The ridge at the back drapes lower than the two flying corners.
  J.fold.position.copy(V(0,-.116,-.113)).applyQuaternion(yaw)
  J.fold.quaternion.copy(yaw).multiply(Q(.35+.04*lag)).multiply(forward)
  // Let the short loop fall from its rivet as the coat lifts.
  J.lamp.position.y += .045
  J.lamp.position.add(V(-.029,-.035,.001).applyQuaternion(yaw)
    .applyQuaternion(J.coatR.quaternion.clone().invert()))
  J.lamp.quaternion.copy(J.coatR.quaternion).invert().multiply(Q(.19+.08*lag,-.12,-.145))
  const torso=Q(.082,.045*swing,-.033*sin(a))
  const chestRest=yaw.clone().multiply(Q(8*rad,-5*rad,2*rad))
  const headRest=chestRest.clone().multiply(Q(-6*rad,6*rad,-3*rad))
  J.chest.quaternion.copy(yaw).multiply(torso).multiply(chestRest.clone().invert())
  J.head.quaternion.copy(chestRest).multiply(Q(.048+.016*lag,-.13-.032*swing,.018)).multiply(headRest.clone().invert())
  J.queue.rotation.x=.52+.09*lag
  J.bib.rotation.x=-.14+.065*lag

  const hornRest=Q(4*rad,46*rad)
  // The left palm curls over the outside edge of the brim.
  const brim=V(.164,.344,.328).applyQuaternion(headRest).applyQuaternion(J.head.quaternion).add(J.head.position)
  const hatGrip=J.head.quaternion.clone().multiply(headRest).multiply(Q(.1,0,0)).multiply(Q(0,-1.19,0)).multiply(hornRest.clone().invert())
  const valve=V(-.495,-.22+.012*swing,.24+.078*swing).applyQuaternion(chestRest)
  const carry=chestRest.clone().multiply(Q(.29-.106*swing,-.13,-.83)).multiply(hornRest.clone().invert())

  function reach(k, target, pole, hand) {
    const arm=J['arm'+k], lower=J['fore'+k], wrist=J['hand'+k]
    const u=lower.position.clone(), v=wrist.position.clone()
    const span=target.sub(arm.position), d=span.length(), axis=span.clone().normalize()
    const along=(u.lengthSq()-v.lengthSq()+d*d)/(2*d)
    const elbow=pole.applyQuaternion(chestRest).addScaledVector(axis,-pole.dot(axis)).normalize()
      .multiplyScalar(Math.sqrt(Math.max(0,u.lengthSq()-along*along))).addScaledVector(axis,along)
    const fore=span.sub(elbow)
    arm.quaternion.setFromUnitVectors(u.normalize(),elbow.normalize())
    lower.quaternion.setFromUnitVectors(v.normalize(),fore.normalize())
    wrist.quaternion.copy(lower.quaternion).invert().multiply(hand)
    lower.quaternion.premultiply(arm.quaternion.clone().invert())
  }
  J.armL.position.add(V(.014,.06,.073).applyQuaternion(chestRest))
  reach('L',brim,V(.5,-.35,1),hatGrip)
  reach('R',valve,V(-.4,-.14,-1),carry)

  // Split the elbow turns. The off-axis pivots make the mouthpiece
  // pull forward before dropping and let the free palm clear the valves.
  function release(name, x,y,z, dx,dy,dz) {
    const lift=J['lift'+name], joint=J[name]
    lift.quaternion.copy(Q(x,y,z))
    lift.position.copy(joint.position)
    joint.position.set(dx,dy,dz)
    lift.position.sub(joint.position.clone().applyQuaternion(lift.quaternion))
    joint.quaternion.premultiply(lift.quaternion.clone().invert())
  }
  release('foreR', 0.49,0.51,2.31,0.043,0.104,0.255)
  release('foreL', -.61,-1.49,.43,.394,-.631,-.039)

  // Keep the entire valve train on the right wrist, including during
  // interpolation. The last link restores the original neck pivot.
  const right=['armR','liftforeR','foreR','handR']
  const copy=(dst,src) => {
    dst.position.copy(src.position)
    dst.quaternion.copy(src.quaternion)
  }
  for(const name of right) copy(J['carry'+name],J[name])
  for(let i=right.length-1;i>=0;i--) {
    const back=J['undo'+right[i]]
    back.quaternion.copy(J[right[i]].quaternion).invert()
    if(i<right.length-1) back.position.copy(J[right[i+1]].position).negate()
  }
  for(const name of ['armL','liftforeL','foreL','handL']) copy(J['hat'+name],J[name])
  J.hatarmL.position.sub(J.armR.position)
  // Bias the sleeve arcs for releases both on a note and during a rest.
  // These offsets cancel at full stride.
  function easeCuff(k, x,y,z) {
    const lift=J['liftfore'+k], d=V(x,y,z)
    lift.position.add(d)
    J['fore'+k].position.sub(d.applyQuaternion(lift.quaternion.clone().invert()))
  }
  easeCuff('R', .015,.076,-.073)
  easeCuff('L', .05,-.10,-.015)
}
