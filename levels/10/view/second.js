// The griffin's second part, drawn: what rules/second.js knows (boss.mode 's-...', boss.t, boss.long, boss.round and what each fight says there).
// STAND-IN: until Astra's models and movements are in, the paper griffin only stands where the rules say, so that the fight can be tried.
//   const second = makeSecond({scene, shown});  await second.load();  each picture: second.update(dt, now), true while it draws the griffin
import {X, Y} from './kit.js';
import {poseGriffin} from './boss.js';
import {makeZones} from './zones.js';
export function makeSecond({scene, shown}) { // shown(): the griffin of cut paper (figure('griffin-paper') with .root, .rig, .J and .motion)
  const zones = makeZones(scene);
  return {
    async load() {}, // models of this fight only: loadGlb and prepare, as in stage.js
    update(dt, now) {
      zones(dt); if (!inSecond()) return false;
      const g = shown(), b = boss; if (!g) return true; g.root.visible = true; g.glow.visible = isDown(); g.root.position.set(X(b.x), Y(b.y), g.deep); g.root.scale.setScalar(1);
      poseGriffin(g, {...b, mode: isDown() ? 'pounceWarn' : 'idle', stance: 1, t: 0.4, beak: isDown() ? 20 : 60}, now, dt); const m = mouth2(); g.glow.position.set(X(m.x), Y(m.y), 1.2); return true;
    },
  };
}
