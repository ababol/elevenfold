// How a figure plays the banjo: the instrument on the lap, the left hand on the neck, the right hand over the strings. banjo.glb has its middle in the drum's face, the neck along +y, the strings facing +z, and joints strum, fretA (near the head), fretB (near the drum), string1 to string4.
//   const b = newBanjo(T, model);  scene.add(b.root);  b.lay(position, quaternion)       where it lies when nobody plays
//   b.play(J, yaw, hold 0..1, hands)      after the pose of this picture; hands = {strum -1..1, hit 0..1, neck 0..1}, see song.js
export function newBanjo(T, model) {
  const V = () => new T.Vector3(), Q = () => new T.Quaternion(), root = new T.Group(), A = V(), B = V(), C = V(), D = V(), E = V(), H = V(), P = V(), S = V(), qp = Q(), qr = Q(), lieAt = V(), lieQ = Q(), lap = new T.Object3D(), J2 = {}; root.add(model); model.traverse(o => { if (o.isBone) J2[o.name] = o; }); lap.position.set(-.03, .075, .225); lap.rotation.set(-.1, 0, -1.1); let time = 0;
  const swing = (o, from, to) => { o.parent.getWorldQuaternion(qp); qr.setFromUnitVectors(from.normalize(), to.normalize()); o.quaternion.premultiply(qr.premultiply(qp.clone().invert()).multiply(qp)); o.updateWorldMatrix(false, true); };
  // puts a hand at a point in the world, with the elbow pointing the given way (from sella-20/proppage/prop.js)
  function reach(J, side, point, elbow, k) {
    const arm = J['arm' + side], fore = J['fore' + side], hand = v => side === 'R' ? J.tool.getWorldPosition(v) : fore.localToWorld(v.set(0, -.206, 0)); arm.updateWorldMatrix(true, true); hand(C); P.copy(C).lerp(point, k); arm.getWorldPosition(A); fore.getWorldPosition(B); const a = A.distanceTo(B), b = B.distanceTo(C); if (k < .995) { E.copy(B).sub(A).normalize(); elbow.normalize().lerp(E, 1 - k); }
    D.copy(P).sub(A); const far = Math.min(D.length(), (a + b) * .998); D.normalize(); const along = (a * a - b * b + far * far) / (2 * far), off = Math.sqrt(Math.max(0, a * a - along * along)); E.copy(elbow).addScaledVector(D, -elbow.dot(D)).normalize().multiplyScalar(off).addScaledVector(D, along); H.copy(D).multiplyScalar(far).sub(E); swing(arm, B.sub(A), E); fore.getWorldPosition(B); hand(C); swing(fore, C.sub(B), H);
  }
  return {root, lay(p, q) { lieAt.copy(p); lieQ.copy(q); },
    play(J, yaw, hold, h, dt = .016) {
      if (hold < .004) { root.position.copy(lieAt); root.quaternion.copy(lieQ); return; } time += dt; const k = hold * hold * (3 - 2 * hold), c = Math.cos(yaw), s = Math.sin(yaw), side = (x, y, z) => S.set(x * c + z * s, y, z * c - x * s);
      J.chest.updateWorldMatrix(true, false); lap.parent || J.chest.add(lap); lap.updateWorldMatrix(false, false); lap.getWorldPosition(root.position); lap.getWorldQuaternion(root.quaternion); root.position.lerp(lieAt, 1 - k); root.quaternion.slerp(lieQ, 1 - k); [1, 2, 3, 4].forEach(n => { const o = J2['string' + n]; if (o) { o.userData.x ??= o.position.x; o.position.x = o.userData.x + .003 * h.hit * Math.sin(time * 70 + n * 2); } }); root.updateMatrixWorld(true);
      const near = Math.min(1, Math.max(0, hold * 1.6 - .6)), a = J2.fretA.getWorldPosition(V()).lerp(J2.fretB.getWorldPosition(V()), h.neck); reach(J, 'L', a, side(.4, -.9, -.25), near); const b = J2.strum.localToWorld(V().set(h.strum * .05, 0, .03)); reach(J, 'R', b, side(-.9, -.2, -.3), near);
    },
    end() { lap.removeFromParent(); }};
}
