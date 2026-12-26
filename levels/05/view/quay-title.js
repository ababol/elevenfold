// The title screen of Pearl Lowlands: Sella stands at the end of the high quay. The moon hangs over the sea, and now and then a wave runs home along the sand.
// Same shape as core/view/title.js: const night = await openTitle(level);  night.draw(dt);  night.on('play');  night.end();
import * as T from 'three';
import {X} from './kit.js';
import {newPerson} from './people.js';
import {shared} from './mat.js';
import {leave} from '../title/title.js';
const V = new T.Vector3(), ease = v => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
export async function openTitle({scene, camera, renderer, screen, lamps, W, land, still, quality, light}) {
  const hidden = scene.children.filter(o => o.visible && !land.has(o) && !lamps.includes(o)); for (const o of hidden) o.visible = false;
  const sella = newPerson('sella'); scene.add(sella.root); W.trees([], () => false); for (const l of lamps) l.intensity = 0;
  const AT = X(quay.end) - 1.3; let clock = 0, n = 0, open = true, gone = -1;
  return {
    on(event) { if (event === 'play') gone = 0; }, life: {},
    draw(dt) {
      if (!open) return; clock += dt; n++; const t = still ? 0 : clock; if (gone >= 0) gone += dt;
      const run = (clock + 4) % 13, surge = run < 5.4 && !still ? {x: quay.end + 1100 - run * 200, to: quay.end + 60, age: run} : null; // a wave of the picture's own: the rules stand still
      shared.uTime.value = t; shared.uWind.value = still ? 0 : 0.45; shared.uCam.value = AT;
      const wide = camera.aspect > 1, sway = still ? 0 : Math.sin(clock * 0.13) * 0.3, fly = ease(gone / leave) * 1.4; camera.fov = wide ? 38 : 54; camera.position.set(AT - 2.2 + sway, 1.15 + fly * 0.4, 9.4 - fly * 2.4); camera.lookAt(AT + (wide ? -1.5 : 1), 1.05 + fly, -2); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      if (n % 20 === 1) { W.update(AT, () => false, quality.near, quality.coarse, 1); W.lay(AT); } W.wet(dt, AT); W.tide(dt, AT, t, {surge, y: TIDE.low - 1}); W.motes.material.uniforms.high.value = renderer.domElement.height;
      sella.root.position.set(AT, 0, 0.6); sella.z = 0; sella.update(dt, {time: t, face: 1, mode: 'stand', yaw: 0.75, wind: 0.8 + 0.4 * Math.sin(t * 0.5)});
      const now = light(AT); for (const l of lamps) l.intensity = 0; sella.lit(camera, renderer, V.set(AT, 0.9, 0), now); screen.last.uniforms.white.value = gone < 0 ? 0 : ease(gone / leave); screen.apart(camera, 0, now); screen.render(scene, camera);
    },
    end() { if (!open) return; open = false; sella.root.removeFromParent(); sella.root.traverse(o => { if (o.isMesh) { o.skeleton?.dispose(); o.material.dispose(); } }); for (const o of hidden) o.visible = true; },
  };
}
