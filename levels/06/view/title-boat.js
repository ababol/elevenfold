// The title screen of Cormorant Night: Sella on the bow of a moored boat before the red bridge, under the moon. A cormorant sits beside her and now and then dives; fireworks open over the roofs and in the water.
// Same shape as core/view/title.js: const night = await openTitle(level);  night.draw(dt);  night.on('play');  night.end();
import * as T from 'three';
import {newPerson} from './people.js';
import {shared} from './mat.js';
import {leave} from '../title/title.js';
const AT = 264.6, S = 0.05, V = new T.Vector3(), ease = v => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
export async function openTitle({scene, camera, renderer, screen, lamps, W, land, still, quality, light, birds}) {
  const sparks = W.sparks;
  const hidden = scene.children.filter(o => o.visible && !land.has(o) && !lamps.includes(o)); for (const o of hidden) o.visible = false;
  const sella = newPerson('sella'); scene.add(sella.root); W.trees([], () => false);
  const home = (AT + 2.3) / S, bird = {id: 0, x: home, y: 282, perch: home, mode: 'perch', t: 0, vx: 0, vy: 0, face: -1, arrow: null, empty: false}, water = 328;
  let clock = 0, n = 0, open = true, gone = -1, next = 1.2, dive = 7;
  const step = dt => { // one long lazy round: off the post, into the water, back over the boat
    const x = bird.x, y = bird.y; bird.t -= dt; const go = (mode, t) => { bird.mode = mode; bird.t = bird.long = t; bird.from = [bird.x, bird.y]; }, k = Math.min(1, 1 - bird.t / (bird.long || 1));
    if (bird.mode === 'perch') { if ((dive -= dt) < 0) { bird.goal = home - 95 - Math.random() * 60; bird.face = -1; go('dive', 0.95); } }
    else if (bird.mode === 'dive') { bird.x = bird.from[0] + (bird.goal - bird.from[0]) * k; bird.y = k < 0.45 ? bird.from[1] - 34 * Math.sin(k / 0.45 * Math.PI / 2) : bird.from[1] - 34 + (water - bird.from[1] + 34) * ((k - 0.45) / 0.55) ** 2; if (k >= 1) { splashes.push({x: bird.x, t: 0, big: 1.6}); go('under', 1.1); } }
    else if (bird.mode === 'under') { if (k >= 1) { splashes.push({x: bird.x, t: 0, big: 1}); bird.face = 1; go('fly', 1.25); } }
    else if (bird.mode === 'fly') { bird.x = bird.from[0] + (home - bird.from[0]) * k; bird.y = bird.from[1] + (282 - bird.from[1]) * ease(k * 1.15) - 26 * Math.sin(k * Math.PI); if (k >= 1) { bird.x = home; bird.y = 282; go('land', 0.4); } }
    else if (k >= 1) { bird.mode = 'perch'; bird.face = -1; dive = 9 + Math.random() * 7; }
    bird.vx = (bird.x - x) / Math.max(dt, 1e-3); bird.vy = (bird.y - y) / Math.max(dt, 1e-3);
  };
  return {
    on(event) { if (event === 'play') gone = 0; }, life: {},
    draw(dt) {
      if (!open) return; clock += dt; n++; const t = still ? 0 : clock; if (gone >= 0) gone += dt; if (!still && (next -= dt) < 0) { next = 5 + Math.random() * 5; sparks.show(AT - 4, 1 + Math.floor(Math.random() * 3)); }
      shared.uTime.value = t; shared.uWind.value = still ? 0 : 0.45; shared.uTownL.value = shared.uTownR.value = -1e3; shared.uStage.value = shared.uFrom.value = 0; shared.uCam.value = AT;
      const wide = camera.aspect > 1.2, sway = still ? 0 : Math.sin(clock * 0.13) * 0.3, fly = ease(gone / leave) * 1.6; camera.fov = wide ? 42 : 54; camera.position.set(AT - 3.2 + sway, 1.7 + fly * 0.4, 9.6 - fly * 2.6); camera.lookAt(AT + (wide ? -1.4 : 0.2), 2.1 + fly, -3); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      if (n % 20 === 1) W.update(AT, () => false, quality.near, quality.coarse, 1); W.wet(dt, AT); W.rafts({mode: 'roam', deep: 1, x: 0}, dt); W.motes.material.uniforms.high.value = screen.h || 720;
      sella.root.position.set(AT, 0, 0.5); sella.z = 0.5; sella.update(dt, {time: t, face: 1, mode: 'stand', yaw: 0.55, wind: 0.8}); if (!still) step(dt); birds.update([bird], dt, t); sparks.update(dt, camera.aspect);
      const now = light(AT, 2, {sun: 0.13, moon: 0.66}); sella.lit(camera, renderer, V.set(AT, 0.9, 0.5), now); for (const b of birds.birds) if (b.root.visible) b.lit(camera, renderer, V.copy(b.root.position), now, 2); screen.last.uniforms.white.value = gone < 0 ? 0 : ease(gone / leave); screen.apart(camera, 0, now); screen.render(scene, camera);
    },
    end() { if (!open) return; open = false; splashes = []; sella.root.removeFromParent(); for (const o of hidden) o.visible = true; },
  };
}
