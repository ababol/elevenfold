// The last fight made easy to read (Arnaud, 2026-12-26: "last phase is a bit hard to understand, not super readable especially on mobile, could we keep it but make it more readable").
// While the serpent stares, sparks run from Sella round the planet to the open place at its neck: the way her arrow takes. The place that can be hit shines, and her arrows are larger, with a long tail.
//   const guide = makeGuide({scene, halo});   guide(dt, now)   guide.arrow(model, arrow, put): true if it drew that arrow
import * as T from 'three';
import {X, Y} from './kit.js';
const N = 22, FROM = 46, GOLD = new T.Color(5, 3.1, 0.7);
export function makeGuide({scene, halo}) {
  const shape = new T.Shape([[-0.34, 0.42], [0.1, 0.42], [0.46, 0], [0.1, -0.42], [-0.34, -0.42], [0.02, 0]].map(q => new T.Vector2(...q))), add = {transparent: true, depthWrite: false, fog: false, side: T.DoubleSide, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.SrcAlphaFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor};
  const way = new T.InstancedMesh(new T.ShapeGeometry(shape), new T.MeshBasicMaterial({color: '#fff', ...add}), N), core = halo('#ffd45a', 1), wide = halo('#ff9a2e', 1), D = new T.Object3D(), c = new T.Color(); let k = 0, open = 0, side = 1, at = 0;
  for (let i = 0; i < N; i++) way.setColorAt(i, c.set(0)); way.frustumCulled = false; way.renderOrder = 23; core.renderOrder = wide.renderOrder = 24; way.visible = core.visible = wide.visible = false; way.layers.set(1); scene.add(way, core, wide);
  const guide = (dt, now) => {
    const b = boss, on = other.round && b.phase === 3 && b.shut <= 0, stare = on && b.mode === 'stare', mouth = on && b.mode === 'inhale', soft = 1 - Math.exp(-dt * 9);
    k += ((stare ? b.hits < 2 ? 1 : 0.5 : 0) - k) * soft; open += ((stare || mouth ? 1 : 0) - open) * soft; if (stare) side = b.side || 1;
    way.visible = k > 0.02; core.visible = wide.visible = open > 0.02;
    if (way.visible) { const G = OTHER.girth, long = G - Math.abs(b.x - p.x) - FROM - 26, dir = -side; at = stare ? at + dt * 1.05 : at;
      for (let i = 0; i < N; i++) { const f = (i + 0.5) / N, run = Math.max(0, 1 - 5 * ((at - f + 1) % 1)), x = p.x + dir * (FROM + long * f), s = 0.85 + 0.7 * run; D.position.set(X(x), Y(292), 0.5); D.rotation.set(0, 0, dir > 0 ? 0 : Math.PI); D.scale.setScalar(s); D.updateMatrix(); way.setMatrixAt(i, D.matrix); way.setColorAt(i, c.copy(GOLD).multiplyScalar(k * (0.3 + run))); }
      way.instanceMatrix.needsUpdate = way.instanceColor.needsUpdate = true; }
    // The wide light lies behind the head, so that the head stays dark and clear.
    if (core.visible) { const beat = 1 + 0.16 * Math.sin(now * 9); const x = X(b.x + (mouth ? -8 : 34) * side), y = Y(b.y - (mouth ? -4 : 10)); core.position.set(x, y, 1.2); wide.position.set(x, y, -3); core.scale.setScalar(2.2 * beat * open + 0.01); wide.scale.setScalar(9 * beat * open + 0.01); }
  };
  guide.arrow = (m, a, put) => { if (!other.round || a.mode !== 'fly' || a.of) return false; put(m, a, 0.6, Math.min(7, a.age * 30)); m.userData.rim.visible = true; m.scale.setScalar(1.9); return true; };
  return guide;
}
