// The title screen of Bubble Trench: Sella rests beside a spring on the floor of the sea. Now and then it opens, and a great bubble rises past her into the light.
// Same shape as level 1's: const night = await openTitle(level);  night.draw(dt);  night.on('play');  night.end();
import * as T from 'three';
import {groundAt} from './world.js';
import {newPerson} from './people.js';
import {makeBubbles} from './bubbles.js';
import {shared} from './mat.js';
const leave = 1.6; // seconds from Play to the level
const AT = 121, V = new T.Vector3(), ease = v => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
export async function openTitle({scene, camera, renderer, screen, lamps, W, land, still, quality, light, spring3}) {
  const hidden = scene.children.filter(o => o.visible && !land.has(o) && !lamps.includes(o)); for (const o of hidden) o.visible = false;
  const group = new T.Group(), sella = newPerson('sella'); scene.add(group, sella.root); W.trees([], () => false); for (const l of lamps) l.intensity = 0;
  const view = makeBubbles(group, {spring: spring3, uTime: shared.uTime}), spring = {x: (AT + 1.9) / 0.05, open: 0, shut: false}, list = [];
  let clock = 0, n = 0, open = true, gone = -1, next = 1.2;
  return {
    on(event) { if (event === 'play') gone = 0; }, life: {},
    draw(dt) {
      if (!open) return; clock += dt; n++; const t = still ? 0 : clock; if (gone >= 0) gone += dt;
      next -= dt; spring.open += ((next < 0.8 ? 1 : 0) - spring.open) * (1 - Math.exp(-dt * 5)); if (next < 0) { next = 3.4 + Math.random() * 2.4; list.push({x: spring.x, y: 296, r: 12, big: 17 + Math.random() * 8, age: 0, sway: Math.random() * 6, arrow: null}); }
      for (const b of [...list]) { b.age += dt; b.r = 12 + (b.big - 12) * Math.min(1, b.age / 0.9); b.y -= 30 * Math.min(1, 0.4 + b.age) * dt; b.x = spring.x + Math.sin(b.age * 1.3 + b.sway) * 5 * Math.min(1, b.age); if (b.y < 145) list.splice(list.indexOf(b), 1); }
      shared.uTime.value = t; shared.uWind.value = still ? 0 : 0.45; shared.uTownL.value = shared.uTownR.value = -1e3; shared.uStage.value = shared.uFrom.value = 0; shared.uCam.value = AT;
      const wide = camera.aspect > 1, sway = still ? 0 : Math.sin(clock * 0.13) * 0.35, fly = ease(gone / leave) * 1.6; camera.fov = wide ? 40 : 52; camera.position.set(AT - 3.6 + sway, 1.35 + fly * 0.6, 7.8 - fly * 2.4); camera.lookAt(AT + (wide ? -0.6 : 0.6), 2.35 + fly, -2); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      if (n % 20 === 1) W.update(AT, () => false, quality.near, quality.coarse, 1); W.motes.material.uniforms.high.value = screen.h || 720; W.wet(dt, AT);
      sella.root.position.set(AT, groundAt(AT, 0), 0); sella.z = 0; sella.update(dt, {time: t, face: 1, mode: 'stand', yaw: 0.75, wind: 0.6}); view.update([spring], list, AT, dt, t, 0, screen.h || 720);
      const now = light(AT); sella.lit(camera, renderer, V.set(AT, 0.9, 0), now); screen.last.uniforms.white.value = gone < 0 ? 0 : ease(gone / leave); screen.apart(camera, 0, now); screen.render(scene, camera);
    },
    end() { if (!open) return; open = false; view.clear(); group.removeFromParent(); sella.root.removeFromParent(); for (const o of hidden) o.visible = true; },
  };
}
