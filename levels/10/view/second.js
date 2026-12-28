// The griffin's second part, drawn: what rules/second.js knows (boss.mode 's-...', boss.t, boss.long, boss.round and what each fight says there).
// STAND-IN: until Astra's models and movements are in, the paper griffin only stands where the rules say, so that the fight can be tried.
//   const second = makeSecond({scene, shown});  await second.load();  each picture: second.update(dt, now), true while it draws the griffin
import {X, Y} from './kit.js';
import {poseGriffin} from './boss.js';
export function makeSecond({scene, shown}) { // shown(): the griffin of cut paper (figure('griffin-paper') with .root, .rig, .J and .motion)
  const pose = {}; // what the paper griffin is shown doing: one and the same object, so that its movement runs on
  return {
    async load() {}, // models of this fight only: loadGlb and prepare, as in stage.js
    update(dt, now) {
      if (!inSecond()) return false;
      const g = shown(), b = boss; if (!g) return true; g.root.visible = true; g.glow.visible = isDown(); g.root.position.set(X(b.x), Y(b.y), g.deep); g.root.scale.setScalar(1);
      poseGriffin(g, Object.assign(pose, b, {mode: 'idle', low: isDown(), guard: false}), now, dt); if (isDown()) g.J?.jaw && (g.J.jaw.rotation.x += 0.7); const m = mouth2(); g.glow.position.set(X(m.x), Y(m.y), 1.2); return true;
    },
  };
}
