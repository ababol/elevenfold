// The beam of the Sun Lion in the picture: the light it gathers, the ray, and where it burns the road. Rules, times and places: rules/sunbeam.js. The body's part of it: wyrm.js.
//   const beam = makeSunbeam({scene, camera, halo});   beam(dt, now, D, sun)   in every picture: D = the body (wyrm.js) or null, sun(z, out) = where the sun stands in the picture, as a point z metres in front of the road
import * as T from 'three';
import {S, X, Y} from './kit.js';
export function makeSunbeam({scene}) {
  // A stand-in: only the ray, as thick as it hurts.
  const ray = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 12, 1, true), new T.MeshBasicMaterial({color: '#ffe08a', transparent: true, opacity: 0.85, depthWrite: false, fog: false})), a = new T.Vector3(), c = new T.Vector3(), up = new T.Vector3(0, 1, 0); ray.visible = false; ray.frustumCulled = false; scene.add(ray);
  return () => {
    const b = boss, q = b.beam; ray.visible = !!q && firing(b); if (!ray.visible) return; const B = BEAM[q.kind];
    if (q.kind === 'lens') { a.set(X(q.spot), 14, 0); c.set(X(q.spot), 0, 0); } else if (q.kind === 'heart') { a.set(X(b.x + q.dir * B.from), B.up * S, 0); c.set(X(b.x + q.dir * B.long), B.up * S, 0); } else { a.set(X(b.x + q.dir * 20), Y(b.y + 12), 0); c.set(X(sweepAt(b)), 0, 0); }
    ray.position.copy(a).add(c).multiplyScalar(0.5); ray.scale.set(B.half * S, a.distanceTo(c), B.half * S); ray.quaternion.setFromUnitVectors(up, a.sub(c).normalize());
  };
}
