// The title screen of The Hanging Sawmill: Sella stands on the raft road at dusk while the logs pass above her on their cable.
// In place of the shared view/title.js: const night = await openTitle(level);  night.draw(dt);  night.on('play');  night.end();
import * as T from 'three';
import {newPerson} from './people.js';
import {shared} from './mat.js';
import {leave} from '../title/title.js';
const AT = 128, V = new T.Vector3(), ease = v => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
export async function openTitle({scene, camera, renderer, screen, W, land, still, lamps, quality, light, ropes}) {
  const rail = ropes(), hidden = scene.children.filter(o => o.visible && !land.has(o) && !lamps.includes(o) && o !== rail.group); for (const o of hidden) o.visible = false; rail.group.visible = true;
  const sella = newPerson('sella'); scene.add(sella.root); W.trees([], () => false); for (const l of lamps) l.intensity = 0; let clock = 0, n = 0, open = true, gone = -1;
  return {
    on(event) { if (event === 'play') gone = 0; }, life: {},
    draw(dt) {
      if (!open) return; clock += dt; n++; const t = still ? 0 : clock; if (gone >= 0) gone += dt; if (!still) for (const l of logs) { l.s += ROPE.speed * 0.6 * dt; placeLog(l); l.swing = 0.035 * Math.sin(t * 0.8 + l.id * 2); }
      shared.uTime.value = t; shared.uWind.value = still ? 0 : 0.45; shared.uTownL.value = shared.uTownR.value = -1e3; shared.uCam.value = AT;
      const wide = camera.aspect > 1, sway = still ? 0 : Math.sin(clock * 0.13) * 0.4, fly = ease(gone / leave) * 1.6; camera.fov = wide ? 42 : 54; camera.position.set(AT - 4.4 + sway, 1.5 + fly * 0.8, 9.6 - fly * 2.6); camera.lookAt(AT + (wide ? -0.4 : 0.8), 3.1 + fly, -3); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      if (n % 20 === 1) W.update(AT, () => false, quality.near, quality.coarse, 1); W.wet(dt, AT); rail.update(AT, 60, dt);
      sella.root.position.set(AT, 0, 0); sella.z = 0; sella.update(dt, {time: t, face: 1, mode: 'stand', yaw: 0.75, wind: 1});
      const now = light(AT); sella.lit(camera, renderer, V.set(AT, 0.9, 0), now); screen.last.uniforms.white.value = gone < 0 ? 0 : ease(gone / leave); screen.apart(camera, 0, now); screen.render(scene, camera);
    },
    end() { if (!open) return; open = false; sella.root.removeFromParent(); for (const o of hidden) o.visible = true; },
  };
}
