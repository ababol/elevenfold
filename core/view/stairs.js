// The ordinary end of a fight: six steps rise out of the boss's body, up to a gate of light (rules: bossFalls in rules/boss.js). For levels without an ending of their own.
//   in view/level.js:  export const SOON = [...STAIR_FILES];  const stairs = makeStairs(o);  each picture: stairs();
import {X, Y} from './kit.js';
import {have, still as model} from './models.js';
export const STAIR_FILES = ['castle-gate', ...[0, 1, 2, 3, 4, 5].map(i => 'step-' + i)];
export function makeStairs({scene, halo}) {
  let steps = null, door = null;
  const build = () => {
    steps = [0, 1, 2, 3, 4, 5].map(i => { const m = model('step-' + i); m.visible = false; scene.add(m); return m; });
    door = model('castle-gate'); const h = halo('#ffdf9a', 6); h.position.set(0, 1.6, 0.2); door.add(h); door.visible = false; scene.add(door);
  };
  return () => {
    if (!steps) { if (!gate || !STAIR_FILES.every(have)) return; build(); }
    const shown = gate ? Math.floor((1.6 - boss.crumble) / 1.6 * 6.01) : 0;
    steps.forEach((m, i) => { m.visible = i < shown; if (m.visible) m.position.set(X(gate.steps[i].x + 23), 0, 0); });
    door.visible = shown >= 6; if (gate) door.position.set(X(gate.x), Y(gate.y), -0.9);
  };
}
