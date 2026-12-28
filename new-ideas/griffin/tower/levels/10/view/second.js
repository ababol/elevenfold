// The Book Tower. One paper griffin, one jointed mesh for the whole library.
import {X, Y} from './kit.js';
import {poseGriffin} from './boss.js';
import {M, figure} from './models.js';
import {flat, prepare} from './flat.js';
import {loadGlb} from './glb.js';
import {towerMotion} from './second-motion.js';

// A new wash on the same folded paper. Keep the bill and eyes in ordinary ink.
function paint(g) {
  const geo = g.mesh.geometry, saved = geo.attributes.color, kinds = geo.attributes._kj;
  const col = saved.clone(), kj = kinds.clone();
  for (let i = 0; i < kj.count; i++) {
    const name = g.joints[kj.getY(i)].name;
    const r = col.getX(i), v = col.getY(i), b = col.getZ(i);
    if (kj.getX(i) === 13) {
      kj.setX(i, 0);
      if (b > r) col.setXYZ(i, .04, .009, .08);
      else col.setXYZ(i, 1.2, .51, .08);
    } else if (/^(prim|sec)/.test(name) && v < .32*r) {
      const t = .65 + r;
      if (r < .08) col.setXYZ(i, .75*t, .28*t, .15*t);
      else col.setXYZ(i, t, .85*t, .65*t);
    } else if (/^hind[LR]4$/.test(name)) {
      col.setXYZ(i,.51+r,.16+v,.07+b);
    } else col.setXYZ(i,r*1.35,v*1.4,b*1.4);
  }
  return on => {
    geo.setAttribute('color', on ? col : saved);
    geo.setAttribute('_kj', on ? kj : kinds);
  };
}

export function makeSecond({scene, shown, behindRoad}) {
  let library, move, wash, owner;
  const pose = {};
  return {
    async load() {
      await loadGlb({bindings: {url:'silk/tower.glb', exact:true, lift:1.12}});
      prepare(M.bindings);
      library = flat(figure('bindings'));
      library.root.visible = false;
      library.mesh.frustumCulled = false;
      scene.add(library.root);
    },
    bind(g) {
      move = towerMotion(g, library);
      wash = paint(g);
    },
    lit(one) { one(library, 3, 5); },
    update(dt, now) {
      if (!inSecond() || SECOND.kind !== 'tower') {
        if (owner) {
          library.root.visible = false;
          wash(false);
          move.reset();
          owner = null;
        }
        // Preserve the workshop preview for the three other proposals.
        if (!inSecond()) return false;
        const g = shown(), b = boss, t = target2();
        if (!g) return true;
        g.root.visible = true;
        g.root.position.set(X(b.x), Y(b.y), g.deep);
        g.root.scale.setScalar(1);
        Object.assign(pose, b);
        pose.mode = 'idle';
        pose.guard = false;
        pose.beak = 56;
        poseGriffin(g, pose, now, dt);
        g.glow.visible = !!t;
        if (t) g.glow.position.set(X(t.x), Y(t.y), 1.2);
        return true;
      }
      const g = shown();
      if (!g || !move) return true;
      if (boss !== owner) {
        owner = boss;
        wash(true);
        move.reset();
      }
      g.root.visible = library.root.visible = true;
      g.glow.visible = false;
      g.hurt.value = g.flash.w = 0;
      // Keep both meshes in the same narrow depth interval so the road
      // does not clip the bottom book and the player stays in front.
      behindRoad(library.behind.value, -5.5, -.3, -1.54);
      g.behind.value.copy(library.behind.value);
      move.update(boss, dt, now);
      return true;
    },
  };
}
