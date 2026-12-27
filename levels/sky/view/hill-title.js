// The title screen of the Sleeping Hills: Sella stands on the clouds at sunrise, and every now and then a hill breathes up under her. STAND-IN until Astra's land takes its place.
// Called by core/view/view.js in place of the shared title picture (OWN.openTitle).
import * as T from 'three';
import {groundAt} from './world.js';
import {newPerson} from './people.js';
import {uHills} from './hills.js';
import {shared} from './mat.js';
import {leave} from '../title/title.js';
const AT = 112, V = new T.Vector3(), ease = v => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
export async function openTitle({scene, camera, renderer, screen, sun, hemi, sky, lamps, W, land, still, quality, light}) {
  const hidden = scene.children.filter(o => o.visible && !land.has(o) && !lamps.includes(o)); for (const o of hidden) o.visible = false;
  const group = new T.Group(), sella = newPerson('sella'); scene.add(group, sella.root); W.trees([], () => false); for (const l of lamps) l.intensity = 0;
  W.lay(AT, 1e4); W.stand(AT, 1e4); W.graze(AT, 99, 99); // after a game all of the ground comes back
  let clock = 0, n = 0, open = true, gone = -1;
  return {
    on(event) { if (event === 'play') gone = 0; }, life: {},
    draw(dt) {
      if (!open) return; clock += dt; n++; const t = still ? 0 : clock, rise = still ? 0 : ease((Math.sin(clock * 0.35 - 1.4) + 0.2) / 1.2) * 1.5; if (gone >= 0) gone += dt;
      shared.uTime.value = t; shared.uWind.value = still ? 0 : 0.45; shared.uTownL.value = shared.uTownR.value = -1e3; shared.uStage.value = shared.uFrom.value = 0; shared.uCam.value = AT;
      const wide = camera.aspect > 1, sway = still ? 0 : Math.sin(clock * 0.13) * 0.35, fly = ease(gone / leave) * 1.6; camera.fov = wide ? 40 : 52; camera.position.set(AT - 3.6 + sway, 1.25 + fly * 0.6, 7.4 - fly * 2.4); camera.lookAt(AT + (wide ? -0.6 : 0.6), 2.35 + fly, -2); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      if (n % 20 === 1) W.update(AT, () => false, quality.near, quality.coarse, 1); W.motes.material.uniforms.high.value = screen.h || 720;
      uHills.value[0].set(AT, rise, 4.6, 0); sella.root.position.set(AT, groundAt(AT, 0) + rise, 0); sella.z = 0; sella.update(dt, {time: t, face: 1, mode: 'stand', yaw: 0.75, wind: 0.8});
      const now = light(AT); sella.lit(camera, renderer, V.set(AT, 0.9, 0), now); screen.last.uniforms.white.value = gone < 0 ? 0 : ease(gone / leave); screen.apart(camera, 0, now); screen.render(scene, camera);
    },
    end() { if (!open) return; open = false; group.removeFromParent(); sella.root.removeFromParent(); for (const o of hidden) o.visible = true; },
  };
}
