// The griffin's last part, drawn: what rules/third.js knows (boss.mode 't-...', boss.t, boss.long, boss.hits and what each fight says there).
// STAND-IN: until Astra's models and movements are in, the paper griffin only stands where the rules say, and a glow marks the place to hit, so that the fight can be tried.
//   const part = makeThird({scene, shown});  await part.load();  each picture: part.update(dt, now), true while it draws the griffin
import {X, Y} from './kit.js';
import {poseGriffin} from './boss.js';
export function makeThird({scene, shown}) { // shown(): the griffin of cut paper (figure('griffin-paper') with .root, .rig, .J and .motion)
  const pose = {}; // what the paper griffin is shown doing: one and the same object, so that its movement runs on
  return {
    async load() {}, // models of this fight only: loadGlb and prepare, as in stage.js
    update(dt, now) {
      if (!inThird()) return false; const g = shown(), b = boss, t = target3(); if (!g) return true;
      g.root.visible = true; g.root.position.set(X(b.x), Y(b.y), g.deep); g.root.scale.setScalar(b.size || 1); poseGriffin(g, Object.assign(pose, b, {mode: 'idle', phase: 2, guard: false, beak: 56}), now, dt);
      g.glow.visible = !!t; if (t) g.glow.position.set(X(t.x), Y(t.y), 1.2); return true;
    },
  };
}
