import {glove} from './pose.js';
export function newBanjo(T, model) {
  const V = () => new T.Vector3(), Q = () => new T.Quaternion(), root = new T.Group(), A = V(), B = V(), C = V(), D = V(), E = V(), H = V(), P = V(), S = V(), fret = V(), qi = Q(), qp = Q(), qr = Q(), lieAt = V(), lieQ = Q(), lap = new T.Object3D(), J2 = {}; root.add(model); model.traverse(o => { if (o.isBone) J2[o.name] = o; }); lap.position.set(-.03, .075, .225); lap.rotation.set(-.1, 0, -1.1); let time = 0;
  // The brass buttons are part of the neck mesh. Turn only the two
  // buttons under her fingers, about their shafts (kit/banjo_a.py).
  const buttons=[], strings=[J2.string1,J2.string2,J2.string3,J2.string4];
  model.traverse(o=>{
    if(o.material?.name!=='metal')return;
    const p=o.geometry.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i), y=p.getY(i), z=p.getZ(i);
      if(Math.abs(x)<.03 || y<.407)continue;
      const second=y>.425, cy=second?.434:.415, cz=second?-.016:-.011;
      buttons.push({p,i,x,second,cy,cz,y:y-cy,z:z-cz});
    }
  });
  let twist=0;
  function tune(d,h){
    if(twist===h.twist)return;
    twist=h.twist;
    const angle=twist*d*1.14, cos=Math.cos(angle), sin=Math.sin(angle);
    for(const v of buttons){
      if(v.x*d>=0 || v.second!==!!h.second)continue;
      v.p.setXYZ(v.i,v.x,v.cy+v.y*cos-v.z*sin,v.cz+v.z*cos+v.y*sin);
      v.p.needsUpdate=true;
    }
  }
  const swing = (o, from, to) => { o.parent.getWorldQuaternion(qp); qr.setFromUnitVectors(from.normalize(), to.normalize()); o.quaternion.premultiply(qr.premultiply(qi.copy(qp).invert()).multiply(qp)); o.updateWorldMatrix(false, true); };
  // puts a hand at a point in the world, with the elbow pointing the given way (from sella-20/proppage/prop.js)
  function reach(J, side, point, elbow, k) {
    const arm = J['arm' + side], fore = J['fore' + side]; arm.updateWorldMatrix(true, true); glove(J,side,C); P.copy(C).lerp(point, k); arm.getWorldPosition(A); fore.getWorldPosition(B); const a = A.distanceTo(B), b = B.distanceTo(C); if (k < .995) { E.copy(B).sub(A).normalize(); elbow.normalize().lerp(E, 1 - k); }
    D.copy(P).sub(A); const far = Math.max(Math.abs(a-b) + .001, Math.min(D.length(), (a + b) * .998)); D.normalize(); const along = (a * a - b * b + far * far) / (2 * far), off = Math.sqrt(Math.max(0, a * a - along * along)); E.copy(elbow).addScaledVector(D, -elbow.dot(D)).normalize().multiplyScalar(off).addScaledVector(D, along); H.copy(D).multiplyScalar(far).sub(E); swing(arm, B.sub(A), E); fore.getWorldPosition(B); glove(J,side,C); swing(fore, C.sub(B), H);
  }
  return {root, joints:J2, reach, lay(p, q) { lieAt.copy(p); lieQ.copy(q); },
    // First close one glove at the base of the neck. The other hand
    // supports the drum once it has cleared the raised knee.
    play(J, d, progress, h, dt, touch) {
      const smooth = T.MathUtils.smoothstep, k = smooth(progress, .42, 1);
      root.position.copy(lieAt); root.quaternion.copy(lieQ);
      if (!progress) return;
      time += dt;
      tune(d,h);
      lap.position.set(-d*.04, .181-.052*h.sink-.024*h.peg, .22-.048*h.peg);
      lap.rotation.z = -d*(1.12+.19*h.peg+.26*h.sink);
      if (!lap.parent) J.chest.add(lap);
      root.position.lerp(lap.getWorldPosition(S), k);
      root.position.y += .075 * Math.sin(Math.PI * k);
      root.quaternion.slerp(lap.getWorldQuaternion(qi), k);
      for (let n = 1; n <= 4; n++) {
        const o = strings[n-1]; if (!o) continue;
        o.userData.x ??= o.position.x; o.position.x = o.userData.x + k * .003 * h.hit * Math.sin(time * 70 + n * 2);
      }
      root.updateMatrixWorld(true);
      const ready = smooth(progress, .72, 1);
      J2.fretA.getWorldPosition(S).lerp(J2.fretB.getWorldPosition(P), h.neck);
      root.localToWorld(fret.set(0, .192, .012)).lerp(S, ready);
      if (h.peg) fret.lerp(root.localToWorld(P.set(-d*.037,.415+.019*h.second-.009*h.twist,-.013+.016*h.twist)),h.peg);
      touch('banjo', d, fret, smooth(progress, 0, .31));
      J2.strum.localToWorld(S.set(d * h.strum * .065 * ready, 0, .016));
      touch('banjo', -d, S, smooth(progress, .52, .87));
    },
    end() { lap.removeFromParent(); }};
}
