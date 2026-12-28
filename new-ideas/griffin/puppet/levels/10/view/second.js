import {X, Y} from './kit.js';
import {poseGriffin} from './boss.js';
import {makeSilk, puppetPaper} from './puppet.js';
import {puppetMotion} from './second-motion.js';

export function makeSecond({scene, behindRoad, shown}) {
  const preview = {};
  let silk, paper, play, original;
  return {
    async load(figures) {
      silk = makeSilk();
      paper = puppetPaper();
      play = puppetMotion(silk.J);
      silk.root.visible = false;
      scene.add(silk.root);
      figures.push(silk);
    },
    update(dt, now) {
      const g = shown();
      if (!inSecond() || SECOND.kind !== 'puppet') {
        if (original) {
          silk.root.visible = false;
          g.mesh.geometry = original;
          g.motion.dispose();
          g.flash.set(1,1,1,0);
          g.root.rotation.order = 'XYZ';
          g.rig.position.set(0,0,-.8);
          original = null;
        }
        if (!inSecond()) return false;
        // Keep the original preview for the other phase-two proposals.
        if (!g) return true;
        const t = target2();
        g.root.visible = true;
        g.root.position.set(X(boss.x), Y(boss.y), g.deep);
        g.root.scale.setScalar(1);
        Object.assign(preview, boss);
        preview.mode = 'idle';
        preview.guard = false;
        preview.beak = 56;
        poseGriffin(g, preview, now, dt);
        g.glow.visible = !!t;
        if (t) g.glow.position.set(X(t.x), Y(t.y), 1.2);
        return true;
      }
      if (!g) return true;
      if (!original) {
        original = g.mesh.geometry;
        g.mesh.geometry = paper;
        g.motion.dispose();
        play.reset();
      }
      g.glow.visible = false;
      g.hurt.value = 0;
      g.root.visible = silk.root.visible = true;
      g.root.position.set(X(boss.x), Y(boss.y), g.deep);
      silk.root.position.copy(g.root.position);
      behindRoad(silk.behind.value);
      g.root.scale.setScalar(1);
      play.pose(g, boss, dt, arrows);
      return true;
    },
  };
}
