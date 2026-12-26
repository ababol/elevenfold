import {glove} from './pose.js';
export function newBanjo(T, model) {
  const V = () => new T.Vector3(), Q = () => new T.Quaternion(), root = new T.Group(), A = V(), B = V(), C = V(), D = V(), E = V(), H = V(), P = V(), S = V(), fret = V(), qi = Q(), qp = Q(), qr = Q(), lieAt = V(), lieQ = Q(), lap = new T.Object3D(), J2 = {}; root.add(model); model.traverse(o => { if (o.isBone) J2[o.name] = o; }); lap.position.set(-.03, .075, .225); lap.rotation.set(-.1, 0, -1.1); let time = 0;
  const swing = (o, from, to) => { o.parent.getWorldQuaternion(qp); qr.setFromUnitVectors(from.normalize(), to.normalize()); o.quaternion.premultiply(qr.premultiply(qi.copy(qp).invert()).multiply(qp)); o.updateWorldMatrix(false, true); };
  // puts a hand at a point in the world, with the elbow pointing the given way (from sella-20/proppage/prop.js)
  function reach(J, side, point, elbow, k) {
    const arm = J['arm' + side], fore = J['fore' + side], hand = v => glove(J, side, v); arm.updateWorldMatrix(true, true); hand(C); P.copy(C).lerp(point, k); arm.getWorldPosition(A); fore.getWorldPosition(B); const a = A.distanceTo(B), b = B.distanceTo(C); if (k < .995) { E.copy(B).sub(A).normalize(); elbow.normalize().lerp(E, 1 - k); }
    D.copy(P).sub(A); const far = Math.max(Math.abs(a-b) + .001, Math.min(D.length(), (a + b) * .998)); D.normalize(); const along = (a * a - b * b + far * far) / (2 * far), off = Math.sqrt(Math.max(0, a * a - along * along)); E.copy(elbow).addScaledVector(D, -elbow.dot(D)).normalize().multiplyScalar(off).addScaledVector(D, along); H.copy(D).multiplyScalar(far).sub(E); swing(arm, B.sub(A), E); fore.getWorldPosition(B); hand(C); swing(fore, C.sub(B), H);
  }
  return {root, reach, lay(p, q) { lieAt.copy(p); lieQ.copy(q); },
    // First close one glove at the base of the neck. The other hand
    // supports the drum once it has cleared the raised knee.
    play(J, d, progress, h, dt, touch) {
      const smooth = T.MathUtils.smoothstep, k = smooth(progress, .46, 1);
      root.position.copy(lieAt); root.quaternion.copy(lieQ);
      if (!progress) return;
      time += dt;
      lap.position.set(-d * .04, .181, .22); lap.rotation.z = -d * 1.12;
      if (!lap.parent) J.chest.add(lap);
      root.position.lerp(lap.getWorldPosition(S), k);
      root.position.y += .10 * Math.sin(Math.PI * k);
      root.quaternion.slerp(lap.getWorldQuaternion(qi), k);
      for (let n = 1; n <= 4; n++) {
        const o = J2['string' + n]; if (!o) continue;
        o.userData.x ??= o.position.x; o.position.x = o.userData.x + k * .003 * h.hit * Math.sin(time * 70 + n * 2);
      }
      root.updateMatrixWorld(true);
      const ready = smooth(progress, .72, 1);
      J2.fretA.getWorldPosition(S).lerp(J2.fretB.getWorldPosition(P), h.neck);
      root.localToWorld(fret.set(0, .145, .012)).lerp(S, ready);
      touch('banjo', d, fret, smooth(progress, 0, .4));
      J2.strum.localToWorld(S.set(d * h.strum * .05 * ready, 0, .016));
      touch('banjo', -d, S, smooth(progress, .52, .87));
    },
    end() { lap.removeFromParent(); }};
}
