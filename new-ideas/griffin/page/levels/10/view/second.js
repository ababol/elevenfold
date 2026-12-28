import * as T from 'three';
import {X, Y} from './kit.js';
import {poseGriffin} from './boss.js';
import {palace, trimmings, debris} from './palace.js';
import {makeRace} from './second-motion.js';

export function makeSecond({scene, shown}) {
  const standing = {mode:'idle', phase:2, beak:60, t:.4, guard:false};
  let root, race, current;
  return {
    async load() {
      root = new T.Group();
      root.visible = false;
      scene.add(root);
      race = makeRace({...palace(root), ...trimmings(root), ...debris(root)});
    },
    update(dt, now) {
      const b = boss, playing = inSecond(b);
      root.visible = playing && SECOND.kind === 'page' && b.mode !== 'idle' && !!b.page;
      if (!root.visible && current) {
        race.restore();
        current.root.scale.setScalar(1);
        current.J.head.scale.setScalar(1);
        current.J.tail1.scale.setScalar(1);
        current.J.tail1.matrixAutoUpdate = true;
        current.flash.w = 0;
        current = null;
      }
      if (!playing) return false;
      const g = shown();
      if (!g) return true;
      g.root.visible = true;
      g.glow.visible = false;
      if (root.visible) {
        race(g, b, dt, now, current !== g);
        current = g;
      } else {
        standing.x = b.x; standing.y = b.y; standing.face = b.face;
        g.root.position.set(X(b.x), Y(b.y), g.deep);
        g.root.scale.setScalar(1);
        poseGriffin(g, standing, now, dt);
      }
      return true;
    },
  };
}
