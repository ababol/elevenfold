// The title screen of The Library of Silk: Sella stands on the lacquer road between a silk lamp and a great page that sways, blue light falls from the roof, the wheel turns behind her.
// Same shape as core/view/title.js: const night = await openTitle(level);  night.draw(dt);  night.on('play');  night.end();
import * as T from 'three';
import {still as model} from './models.js';
import {newPerson} from './people.js';
import {makePages} from './pages.js';
import {shared} from './mat.js';
import {leave} from '../title/title.js';
const AT = 76.5, V = new T.Vector3(), ease = v => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
export async function openTitle({scene, camera, renderer, screen, sun, hemi, sky, lamps, W, land, still, quality, light}) {
  const hidden = scene.children.filter(o => o.visible && !land.has(o) && !lamps.includes(o)); for (const o of hidden) o.visible = false;
  const group = new T.Group(), sella = newPerson('sella'); scene.add(group, sella.root); W.trees([], () => false); for (const l of lamps) l.intensity = 0;
  const pages = makePages(group), page = {x: (AT + 4.4) / 0.05, up: 0, holes: [], flap: 0, seed: 3}, lamp = model('lamp'); lamp.position.set(AT - 1.7, 0, -0.5); lamp.scale.setScalar(1.1); group.add(lamp); const spot = [AT - 1.7, 1.45, -0.5]; W.lamps.push(spot);
  let clock = 0, n = 0, open = true, gone = -1;
  return {
    on(event) { if (event === 'play') gone = 0; }, life: {},
    draw(dt) {
      if (!open) return; clock += dt; n++; const t = still ? 0 : clock; if (gone >= 0) gone += dt;
      shared.uTime.value = t; shared.uWind.value = still ? 0 : 0.3; shared.uTownL.value = shared.uTownR.value = -1e3; shared.uStage.value = shared.uFrom.value = 0; shared.uCam.value = AT; shared.uPlayer.value.set(AT, 0, 0);
      const wide = camera.aspect > 1, sway = still ? 0 : Math.sin(clock * 0.13) * 0.35, fly = ease(gone / leave) * 1.6; camera.fov = wide ? 42 : 54; camera.position.set(AT - 3.4 + sway, 1.5 + fly * 0.6, 8.2 - fly * 2.6); camera.lookAt(AT + (wide ? 0.4 : 0.6), 2.6 + fly, -2); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      if (n % 20 === 1) W.update(AT, () => false, quality.near, quality.coarse, 1); W.motes.material.uniforms.high.value = screen.h || 720; page.flap = 0.12 * Math.sin(t * 0.5); pages.update([page], AT, dt); W.turn(dt, t); W.wet(dt, AT);
      sella.root.position.set(AT, 0, 0); sella.z = 0; sella.update(dt, {time: t, face: 1, mode: 'stand', yaw: 0.6, wind: 0.35});
      W.title = true; const now = light(AT); W.title = false; for (const [i, l] of lamps.entries()) if (!i) { l.position.set(AT - 1.7, 1.7, 0.4); l.color.set('#ffad57'); l.intensity = 11; l.distance = 9; } sella.lit(camera, renderer, V.set(AT, 0.9, 0), now); screen.last.uniforms.white.value = gone < 0 ? 0 : ease(gone / leave); screen.apart(camera, 0, now); screen.render(scene, camera);
    },
    end() { if (!open) return; open = false; W.lamps.splice(W.lamps.indexOf(spot), 1); group.removeFromParent(); sella.root.removeFromParent(); for (const o of hidden) o.visible = true; },
  };
}
