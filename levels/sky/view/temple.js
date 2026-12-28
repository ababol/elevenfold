// The town hall: a temple whose hearth burns for Zeus (picked by Arnaud, 28 December 2026, among four designs by Astra). Four stages, one flame.
import {loadGlb} from './glb.js';
import * as T from 'three';

// Three curved tongues share one mesh and sway together from the lip of the bowl.
function hearth() {
  const pos = [], colors = [], indices = [], sides = 10;
  function tongue(z, rings) {
    for (const [j, [x, y, radius, tint]] of rings.entries()) {
      const first = pos.length / 3, color = new T.Color(tint).multiplyScalar(1.62);
      for (let i = 0; i < sides; i++) {
        const a = i * 2 * Math.PI / sides;
        pos.push(x + radius * Math.cos(a), y, z + radius * Math.sin(a));
        colors.push(color.r, color.g, color.b);
        const k = first + i, l = first + (i + 1) % sides;
        if (j) indices.push(k - sides, k, l, l, l - sides, k - sides);
      }
    }
  }
  tongue(0, [[0, -.09, .27, 0xffc442], [-.02, .24, .33, 0xffb232], [.09, .55, .23, 0xff8a26],
    [.07, .85, .14, 0xff9436], [-.07, 1.08, .08, 0xffb438], [-.04, 1.4, 0, 0xffe07a]]);
  tongue(.2, [[0, -.1, .19, 0xfffcd3], [-.02, .18, .245, 0xfffaca], [.085, .48, .13, 0xffec88],
    [.02, .82, 0, 0xffe26b]]);
  tongue(.08, [[-.21, -.09, .13, 0xffdd42], [-.24, .21, .16, 0xffcf39], [-.34, .43, .09, 0xffb132],
    [-.28, .71, 0, 0xffa639]]);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  g.setIndex(indices);
  return new T.Mesh(g, new T.MeshBasicMaterial({vertexColors: true}));
}
export function load() {
  const files = {};
  for (let i = 0; i < 4; i++) files['hall-' + i] = {
    url: 'hills/temple-' + i + '.glb', joints: false,
    kinds: {sunlight: 'lamp', starshine: 'lamp', hearth: 'window', lightning: 'lamp', 'amber niche': 'plaster'}
  };
  return loadGlb(files);
}

export function create({light}) {
  const flame = hearth();
  return {
    dressed(slot, stage) {
      flame.position.set(0, (stage ? 1.02 : .76) + .64, .07);
      slot.model.add(flame);
    },
    turn(slot, time) {
      const p = slot.m.position, s = slot.m.scale.y;
      flame.rotation.z = .082 * Math.sin(time * 1.57) + .046 * Math.sin(time * 2.63);
      flame.scale.y = .96 + .055 * Math.sin(time * 2.12);
      // A low glow across the stone. Leave the tip against the dark recess.
      light(p.x, (flame.position.y + .32) * s, p.z + .69, 4.05, 4.3 * s);
    }
  };
}
