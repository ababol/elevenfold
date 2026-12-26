// Sella's twin on the road overhead: Sella herself drawn once more, turned over. It shares her geometry, joints and materials, so it always wears what she wears and does what she does.
import * as T from 'three';
export function makeTwin(scene) {
  const group = new T.Group(), over = new T.Matrix4(); group.matrixAutoUpdate = false; group.visible = false; scene.add(group); let of = null;
  const copy = m => {
    const q = m.isSkinnedMesh ? new T.SkinnedMesh(m.geometry, m.material) : new T.Mesh(m.geometry, m.material); q.layers.mask = m.layers.mask; q.renderOrder = m.renderOrder; q.frustumCulled = false; q.matrixAutoUpdate = false; if (m.isSkinnedMesh) { q.skeleton = m.skeleton; q.bindMatrix.copy(m.bindMatrix); }
    q.updateMatrixWorld = () => { // her joints say where she is in the world; the turned over world is all that is added
      let on = true; for (let a = m; a && on; a = a.parent) on = a.visible || a === of; q.visible = on; q.geometry = m.geometry; q.material = m.material; if (m.isSkinnedMesh) q.matrixWorld.copy(over); else { m.updateWorldMatrix(true, false); q.matrixWorld.multiplyMatrices(over, m.matrixWorld); }
    }; return q;
  };
  return {group, show(hero, high) { // high: the height of the road overhead, or 0 when there is none
    group.visible = high > 0 && hero.visible; if (!group.visible) return; if (of !== hero) { of = hero; group.clear(); hero.traverse(m => { if (m.isMesh) group.add(copy(m)); }); } over.makeScale(1, -1, 1).setPosition(0, high, 0);
  }};
}
