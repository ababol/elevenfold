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
