// The title screen of The Last Hunt: Sella rests by the wine at first light, in front of the tents of the royal hunt. Copper leaves blow past her.
// Same shape as level 1's: const night = await openTitle(level);  night.draw(dt);  night.on('play');  night.end();
import * as T from 'three';
import {still as model} from './models.js';
import {groundAt} from './hunt-land.js';
import {newPerson} from './people.js';
import {shared} from './mat.js';
import {leave} from '../title/title.js';
const AT = 81, V = new T.Vector3(), ease = v => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
export async function openTitle({scene, camera, renderer, screen, lamps, W, land, still, quality, light}) {
  const hidden = scene.children.filter(o => o.visible && !land.has(o) && !lamps.includes(o)); for (const o of hidden) o.visible = false;
  const group = new T.Group(), sella = newPerson('sella'); scene.add(group, sella.root); W.trees([], () => false); for (const l of lamps) l.intensity = 0;
  const leaves = Array.from({length: 16}, (_, i) => { const m = model('litter'); m.scale.setScalar(0.7 + (i % 4) * 0.15); group.add(m); return m; });
  let clock = 0, n = 0, open = true, gone = -1;
  return {
    on(event) { if (event === 'play') gone = 0; }, life: {},
    draw(dt) {
      if (!open) return; clock += dt; n++; const t = still ? 0 : clock, gust = 0.5 + 0.5 * Math.sin(clock * 0.57); if (gone >= 0) gone += dt;
      shared.uTime.value = t; shared.uWind.value = still ? 0 : 0.5; shared.uTownL.value = shared.uTownR.value = -1e3; shared.uStage.value = shared.uFrom.value = 0; shared.uCam.value = AT; W.wet(dt, AT);
      const wide = camera.aspect > 1, sway = still ? 0 : Math.sin(clock * 0.13) * 0.35, fly = ease(gone / leave) * 1.6; camera.fov = wide ? 42 : 54; camera.position.set(AT - 2.9 + sway, 1.5 + fly * 0.6, 8.6 - fly * 2.4); camera.lookAt(AT + (wide ? 0.4 : 0.6), 2.1 + fly, -2); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      if (n % 20 === 1) W.update(AT, () => false, quality.near, quality.coarse, 1); W.motes.material.uniforms.high.value = screen.h || 720;
      leaves.forEach((m, i) => { const k = (t * (0.07 + (i % 5) * 0.012) + i * 0.137) % 1; m.position.set(AT - 8 + k * 18, 3.4 - k * 3.1 + Math.sin(k * 14 + i) * 0.35, -2.6 + (i % 7) * 0.8); m.rotation.set(t * 2.1 + i, t * 1.3 + i * 2, t * 1.7); });
      sella.root.position.set(AT, groundAt(AT, 0), 0); sella.z = 0; sella.update(dt, {time: t, face: 1, mode: 'stand', yaw: 0.75, wind: 0.6 + gust * 0.7}); const now = light(AT); sella.lit(camera, renderer, V.set(AT, 0.9, 0), now); screen.last.uniforms.white.value = gone < 0 ? 0 : ease(gone / leave); screen.apart(camera, 0, now); screen.render(scene, camera);
    },
    end() { if (!open) return; open = false; group.removeFromParent(); sella.root.removeFromParent(); for (const o of hidden) o.visible = true; },
  };
}
