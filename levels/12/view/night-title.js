// The title screen of Night Meridian: Sella stands beside a star bowl, one arrow of hers circles in the ring of light, the moon and the sea of cloud behind.
// Same shape as core/view/title.js: const night = await openTitle(level);  night.draw(dt);  night.on('play');  night.end();
import * as T from 'three';
import {newPerson} from './people.js';
import {arrow} from './arrow.js';
import {shared} from './mat.js';
import {S, X, Y} from './kit.js';
import {makeRings} from './rings.js';
import {makeLight} from './light-at.js';
import {leave} from '../title/title.js';
const RINGX = 2250, AT = X(RINGX), V = new T.Vector3(), ease = v => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
export async function openTitle({scene, camera, renderer, screen, sun, hemi, sky, lamps, W, land, still, quality}) {
  const hidden = scene.children.filter(o => o.visible && !land.has(o) && !lamps.includes(o)); for (const o of hidden) o.visible = false;
  const group = new T.Group(), sella = newPerson('sella'), rings = makeRings(group, shared), a = {mode: 'orbit', at: 0, turn: 1, round: 1.2}, g = {x: RINGX, glow: 1, lit: 1, call: 0, flash: 0, on: [a]}, dart = arrow(0xff5a3c).children[0].clone(), shaft = new T.Group(); dart.scale.set(1.5, 1.5, 1.2); dart.rotation.y = Math.PI / 2; dart.position.x = -1.2; shaft.add(dart); group.add(shaft);
  const lightAt = makeLight({scene, camera, screen, sun, hemi, sky}); scene.add(group, sella.root); W.trees([], () => false); for (const l of lamps) l.intensity = 0;
  let clock = 0, n = 0, open = true, gone = -1;
  return {
    on(event) { if (event === 'play') gone = 0; }, life: {},
    draw(dt) {
      if (!open) return; clock += dt; n++; const t = still ? 2 : clock; if (gone >= 0) gone += dt;
      shared.uTime.value = t; shared.uWind.value = still ? 0 : 0.45; shared.uTownL.value = shared.uTownR.value = -1e3; shared.uStage.value = shared.uFrom.value = 0; shared.uCam.value = AT;
      const wide = camera.aspect > 1, sway = still ? 0 : Math.sin(clock * 0.13) * 0.4, fly = ease(gone / leave) * 1.6; camera.fov = wide ? 40 : 52; camera.position.set(AT - 5.2 + sway, 1.5 + fly * 0.6, 9.6 - fly * 2.4); camera.lookAt(AT + (wide ? -1.2 : 0.2), 2.3 + fly, -2); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      if (n % 20 === 1) W.update(AT, () => false, quality.near, quality.coarse, 1); W.motes.material.uniforms.high.value = screen.h || 720; W.wet(dt, AT); W.sway(t);
      a.at = t * 2.1; rings.update([g], AT, dt); const r = ringR(g) * S, y = (312 - ringY(g)) * S; shaft.position.set(AT + Math.cos(a.at) * r, y - Math.sin(a.at) * r, 0); shaft.rotation.z = -a.at - Math.PI / 2;
      const x = AT - 2.9; sella.root.position.set(x, Y(floorAt(x / S)), 0.1); sella.z = 0; sella.update(dt, {time: t, face: 1, mode: 'stand', yaw: 0.85, wind: 0.8 + 0.4 * Math.sin(t * 0.6)});
      const now = lightAt(AT, {dusk: 0.1, sun: 0.13}, n === 1); sella.lit(camera, renderer, V.set(x, 0.9, 0), now); screen.last.uniforms.white.value = gone < 0 ? 0 : ease(gone / leave); screen.apart(camera, 0, now); screen.render(scene, camera);
    },
    end() { if (!open) return; open = false; group.removeFromParent(); sella.root.removeFromParent(); for (const o of hidden) o.visible = true; },
  };
}
