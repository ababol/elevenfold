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
