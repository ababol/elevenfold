// The Paper Plane. Both rigs share the boss's depth range and ink pass.
import {X, Y} from './kit.js';
import {poseGriffin} from './boss.js';
import {loadGlb} from './glb.js';
import {figure} from './models.js';
import {flat} from './flat.js';
import {planeMotion} from './second-motion.js';

export function makeSecond({scene, shown}) {
  const pose = {};
  let dart, animate, active = false;
  return {
    async load() {
      await loadGlb({dart: {url: 'silk/dart.glb', exact: true, lift: 1.32}});
      dart = flat(figure('dart'));
      dart.root.visible = false;
      scene.add(dart.root);
      animate = planeMotion(dart);
    },
    get figure() { return dart; },
    update(dt, now) {
      if (!dart) return false;
      const bird = shown();
      if (!inSecond() || SECOND.kind !== 'plane') {
        dart.root.visible = false;
        if (active) animate.restore(bird);
        active = false;
        // Leave the other prototypes available to the test player.
        if (!inSecond() || !bird) return false;
        const t = target2();
        bird.root.visible = true;
        bird.root.position.set(X(boss.x), Y(boss.y), bird.deep);
        bird.root.scale.setScalar(1);
        Object.assign(pose, boss);
        pose.mode = 'idle';
        pose.guard = false;
        pose.beak = 56;
        poseGriffin(bird, pose, now, dt);
        bird.glow.visible = !!t;
        if (t) bird.glow.position.set(X(t.x), Y(t.y), 1.2);
        return true;
      }
      if (!bird) return true;
      active = true;
      bird.glow.visible = false;
      dart.behind.value.copy(bird.behind.value);
      animate(bird, boss, dt, now);
      return true;
    },
  };
}
