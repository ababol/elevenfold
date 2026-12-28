// The title screen of Aurora Works: Sella stands beside a harbour crane whose magnet wakes now and then, northern lights over the dark city of gears.
// In place of the shared view/title.js: const night = await openTitle(level);  night.draw(dt);  night.on('play');  night.end();
import * as T from 'three';
import {newPerson} from './people.js';
import {shared} from './mat.js';
import {X} from './kit.js';
import {makeMagnets} from './magnets.js';
import {leave} from '../title/title.js';
const AT = X(4830), V = new T.Vector3(), ease = v => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
export async function openTitle({scene, camera, renderer, screen, lamps, W, land, still, quality, light, sky}) {
  sky.title = true;
  const hidden = scene.children.filter(o => o.visible && !land.has(o) && !lamps.includes(o)); for (const o of hidden) o.visible = false;
  const group = new T.Group(), sella = newPerson('sella'), machine = makeMagnets(group, shared), g = {x: 4900, away: 0, flash: 0, call: 0, cool: 0, cover: false, clanks: 0, kick: 0, part: 'ready', t: 0};
  scene.add(group, sella.root); W.trees([], () => false); W.snap(true); W.deck(1); for (const l of lamps) l.intensity = 0;
  let clock = 0, n = 0, open = true, gone = -1;
  return {
    on(event) { if (event === 'play') gone = 0; }, life: {},
    draw(dt) {
      if (!open) return; clock += dt; n++; const t = still ? 2 : clock; if (gone >= 0) gone += dt;
      shared.uTime.value = t; shared.uWind.value = still ? 0 : 0.45; shared.uTownL.value = shared.uTownR.value = -1e3; shared.uStage.value = shared.uFrom.value = 0; shared.uCam.value = AT;
      const wide = camera.aspect > 1, sway = still ? 0 : Math.sin(clock * 0.13) * 0.4, fly = ease(gone / leave) * 1.6; camera.fov = wide ? 42 : 54; camera.position.set(AT - 4.6 + sway, 1.5 + fly * 0.6, 13.2 - fly * 2.4); camera.lookAt(AT + (wide ? 1 : 0.2), 4.1 + fly, -2) /* far enough for the whole crane */; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      if (n % 20 === 1) W.update(AT, () => false, quality.near, quality.coarse, 1); W.motes.material.uniforms.high.value = screen.h || 720; W.wet(dt, AT); W.sway(t);
      const k = t % 11; [g.part, g.t] = k < 5 ? ['ready', k] : k < 7.7 ? ['lift', k - 5] : ['rest', k - 7.7]; machine.update([g], AT, dt, t);
      const x = AT - 2.6; sella.root.position.set(x, 0, 0.35); sella.z = 0; sella.update(dt, {time: t, face: 1, mode: 'stand', yaw: 0.85, wind: 0.8 + 0.4 * Math.sin(t * 0.6)});
      const now = light(AT); sella.lit(camera, renderer, V.set(x, 0.9, 0), now); screen.last.uniforms.white.value = gone < 0 ? 0 : ease(gone / leave); screen.apart(camera, 0, now); screen.render(scene, camera);
    },
    end() { if (!open) return; open = false; sky.title = false; W.snap(false); group.removeFromParent(); sella.root.removeFromParent(); for (const o of hidden) o.visible = true; },
  };
}
