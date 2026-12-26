// The title screen of Canyon of Twins: Sella rests beside a hoop above the red river, late in the day. Now and then an arrow of light comes out of the water ring behind her and flies on over the canyon.
// Same shape as level 1's: const night = await openTitle(level);  night.draw(dt);  night.on('play');  night.end();
import * as T from 'three';
import {groundAt} from './world.js';
import {newPerson} from './people.js';
import {makeHoops} from './hoops.js';
import {shared} from './mat.js';
import {leave} from '../title/title.js';
const AT = 136, V = new T.Vector3(), ease = v => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
export async function openTitle({scene, camera, renderer, screen, lamps, W, land, still, quality, light}) {
  const hidden = scene.children.filter(o => o.visible && !land.has(o) && !lamps.includes(o)); for (const o of hidden) o.visible = false;
  const group = new T.Group(), sella = newPerson('sella'); scene.add(group, sella.root); W.trees([], () => false); for (const l of lamps) l.intensity = 0;
  const show = makeHoops(group, shared.uTime), end = (x, y, how) => ({x: x / 0.05, y: 312 - y * 20, how, wave: 0, at: 0}), hoop = {lo: end(AT + 1.9, 1.05, 'ground'), hi: end(AT + 8.4, 4.6, 'spur'), full: 1};
  const streak = new T.Mesh(new T.PlaneGeometry(1, 0.09), new T.ShaderMaterial({transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;void main(){gl_FragColor=vec4(vec3(.8,2.2,2.3)*u.x*u.x*(1.-abs(u.y-.5)*2.),1.);}'})); streak.visible = false; group.add(streak);
  let clock = 0, n = 0, open = true, gone = -1;
  return {
    on(event) { if (event === 'play') gone = 0; }, life: {},
    draw(dt) {
      if (!open) return; clock += dt; n++; const t = still ? 0 : clock; if (gone >= 0) gone += dt;
      // the light: into the low hoop, out of the high one
      const f = (clock + 5) % 9 - 6; for (const o of [hoop.lo, hoop.hi]) o.wave = Math.max(0, o.wave - dt); if (f > 0.25 && f < 0.32) hoop.lo.wave = hoop.hi.wave = 0.7; streak.visible = !still && f > 0 && f < 1.3; if (streak.visible) { const inn = f < 0.27, x = inn ? AT - 4 + f / 0.27 * 5.9 : AT + 8.4 + (f - 0.27) * 22; streak.scale.x = 2; streak.position.set(x - 1, inn ? 1.05 : 4.6, inn ? -0.5 : -0.95); }
      shared.uTime.value = t; shared.uWind.value = still ? 0 : 0.6; shared.uTownL.value = shared.uTownR.value = -1e3; shared.uStage.value = shared.uFrom.value = 0; shared.uCam.value = AT; W.wet(still ? 0 : dt, AT);
      const wide = camera.aspect > 1.3, sway = still ? 0 : Math.sin(clock * 0.13) * 0.35, fly = ease(gone / leave) * 1.6; camera.fov = wide ? 42 : 52; camera.position.set(AT - 3.2 + sway, 1.5 + fly * 0.6, 8.8 - fly * 2.4); camera.lookAt(AT + (wide ? 0.4 : 1), 2.7 + fly, -2); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      if (n % 20 === 1) W.update(AT, () => false, quality.near, quality.coarse, 1); W.motes.material.uniforms.high.value = screen.h || 720; show([hoop], AT, 60, camera.position);
      sella.root.position.set(AT, groundAt(AT, 0), 0); sella.z = 0; sella.update(dt, {time: t, face: 1, mode: 'stand', yaw: 0.75, wind: 0.8});
      const now = light(AT); sella.lit(camera, renderer, V.set(AT, 0.9, 0), now); screen.last.uniforms.white.value = gone < 0 ? 0 : ease(gone / leave); screen.apart(camera, 0, now); screen.render(scene, camera);
    },
    end() { if (!open) return; open = false; screen.last.uniforms.white.value = 0; group.removeFromParent(); sella.root.removeFromParent(); for (const o of hidden) o.visible = true; },
  };
}
