// What only level 2 has in its picture: its land and monsters (Astra's single models), Old Barley and the Great Threshing, the red zones, the canal and the round wall of the castle around it all.
// core/view/view.js calls createLevel once and then these functions for every picture (see README.md).
import {today,margin} from './field.js';
import * as T from 'three';
import {S, X, Y, clamp01, lerp, smooth} from './kit.js';
import {MAT, have, still as model} from './models.js';
import {loadLand, loadBase, loadBoss, SAILS} from './world.js';
import {barley, poseBarley} from './foes.js';
import {loadThreshing, makeThreshing} from './threshing.js';
import {frameChange, stairDepth} from './change.js';
import {makeZones} from './zones.js';
import {STAIR_FILES} from './stairs.js';
export * as MATE from './mate.js'; // the musician to free here (people/mate.glb)

export const BUILT = ['hall', 'gate-wall', 'town-wall', 'archer-tower']; // Astra's own for this level, loaded by loadBase
export const first = loadLand, later = async () => { for (const level of [1, 2, 3]) await loadBase(level); await loadBoss(); await loadThreshing(); return ['bull', 'calf', 'ox', 'barley']; };
export const LAMPS = 2; // the most lamps of its own that shine at once (view/own-lamps.js)
export const SOON = STAIR_FILES, IN_FRONT = true, INSIDE = true, PERCH = [-2.1, -1.1];
export const rock = () => { const g = new T.Group(), sheaf = model('l2-sheaf'); sheaf.position.y = -0.67; g.add(sheaf); g.scale.setScalar(1.6); return g; }; // Old Barley throws sheaves
const CANAL = {deep: ['#1f5f78', '#4a4658', '#0c1f36'], sky: ['#8fc4dc', '#e0a583', '#2c4a72'], tint: ['#d6ecf4', '#ffd0a0', '#7f9fd0']}; // the water by day, dusk and night

export function createLevel(o) {
  const {scene, camera, screen, W, focus, land, seen, behindRoad, quality3, sun, sky, sky3, mixed} = o;
  const zones = makeZones(scene), fight = makeThreshing({scene, halo: o.halo, W, land, fixed: new Set([sky3.mesh, W.vault.group, W.motes, W.shafts, W.far, W.woods]), sun, sky, sky3, screen, camera, lights: () => o.lights}); W.keeps = fight.keeps;
  W.mirror = (renderer, c) => { c.updateMatrixWorld(); return W.canal.mesh.visible && W.canal.mirror(renderer, scene, c); };
  // Follow the light on the town. The red disc appears earlier.
  const moonLight={value:0};
  W.fieldAir?.(screen.last.uniforms,moonLight);
  let bull = null, sails = null; const body = () => { const g = barley(); scene.add(g.root); return g; };
  return {
    boss(dt) {
      const b = boss, near = seen(b.x, 60) && b.mode !== 'fallen'; if (near && !bull && have('barley')) bull = body(); if (bull) bull.root.visible = near;
      if (near && bull && !stage.on) { bull.lod(Math.min(1, quality3.coarse)); const shakes = b.mode === 'roar' || b.onTop > TUNE.boss.topTime - 0.9 ? Math.sin(now * 60) * 0.1 : 0; bull.root.position.set(X(b.x) + shakes, Y(b.y), 0); behindRoad(bull.behind.value); poseBarley(bull, b, now, dt); bull.flash.w = b.flash > 0 ? 0.5 : 0; }
      if (fight.boss(dt, now, behindRoad, bull) && bull) bull.root.visible = false;
      if (bull) bull.hurt.value = o.fresh ? bossHurt() : bull.hurt.value + (bossHurt() - bull.hurt.value) * (1 - Math.exp(-dt * 5));
      zones(dt);
    },
    glow(add) { if (boss.mode !== 'burst' && awake() && boss.shut <= 0) add(boss.x + GOLEM.coreX, 12, 0.6, '#ffb84d', 1); },
    lit(one) { one(bull, 5, 9); for (const f of fight.figures) one(f, 5, 9); },
    // The sails of the great halls turn in the wind.
    dressed(slot, level) { if (slot.kind !== 'hall') return; sails = null; const part = SAILS[level]; if (!part) return; sails = new T.Mesh(part.geometry, MAT.solid); sails.name = 'sails'; sails.castShadow = true; sails.position.set(...part.at); slot.model.add(sails); },
    things(dt, now) { if (sails) sails.rotation.z = -now * 0.35; },
    // the fight on the loose stone: the whole plain turns, and the eye sees the stone from the side and a little higher
    set(dt) { const loose = fight.set(dt); if (loose) { fight.field(stage.turn); if (loose === true) W.stand(focus.x, 60); } return loose; },
    // A little more of the original sky light reaches the most distant props.
    staged() {
      if (W.fieldAir) screen.last.uniforms.apart_.value.y *= 1 + .046 * (1 - sky3.u.night.value);
    },
    late(dt, now) { fight.late(dt, now); W.tracks?.(dt,o.actors); },
    depth: stairDepth, eye: () => ({aside: stage.on}), behind: () => fight.figures[2]?.root.visible ? 28 : 0 /* the giant walks 6 to 18 metres behind the road */, deep: () => boss.mode === 'burst' ? 34 * smooth(0, 1.65, boss.t) : stage.on ? 34 : 0,
    view(at, eye, dt, snap) {
      // Keep the distant wood above the heads. Aim and labels share this eye.
      if(!today && !stage.on && state==='play' && !guide){
        const rise=smooth(-1,6,margin(eye.px))*(1-smooth(0,.45,eye.close))*(1-eye.far)*(1-eye.globe);
        if(rise>0){
          // A charging ox and its long rein need the full side view.
          let left=0,right=0,wide=0;
          for(const enemy of mobs)if(enemy.kind==='redmane'||enemy.kind==='drumox'){
            const dx=X(enemy.x)-eye.px;
            const weight=1-smooth(15,25,Math.abs(dx));
            wide=Math.max(wide,weight);
            if(dx<0)left=Math.max(left,weight*smooth(0,8,-dx));
            else right=Math.max(right,weight*smooth(0,8,dx));
          }
          // Reveal the horns before they cross the frame. Equal threats
          // to either side cancel. Turning Sella around has no effect.
          const follow=snap?1:1-Math.exp(-dt*5);
          eye.herd=(eye.herd??0)+(wide-(eye.herd??0))*follow;
          eye.reach=(eye.reach??0)+(right-left-(eye.reach??0))*follow;
          const space=1-eye.herd;
          at.cx+=1.56*rise*eye.reach;
          at.high+=.46*rise*space;
          at.dist*=1-.168*rise*space;
          at.cy-=.44*rise*space;
        }
      }
      eye.stage = (eye.stage ?? 0) + ((stage.on || stage.after && boss.crumble > 0 ? 1 : 0) - (eye.stage ?? 0)) * (snap ? 1 : 1 - Math.exp(-dt * 1.7)); const k = smooth(0, 1, eye.stage); if (k <= 0) return at; if (stage.on || stage.after) eye.sx = X(stage.x);
      return frameChange(boss, {cx: lerp(at.cx, eye.sx + (eye.px - eye.sx) * 0.12, k), cy: lerp(at.cy, 5.3 + eye.py * 0.1, k), high: lerp(at.high, 2.7, k), dist: lerp(at.dist, 40, k)}, k);
    },
    // Inside the castle you rise towards the open ceiling.
    leave(camera, t) { const k = smooth(1.2, 8, t); camera.fov = 50; camera.position.set(focus.x - 6 + k * 6, 5 + k * 34, 26); camera.lookAt(focus.x + 8, 10 + k * 62, -120); camera.updateProjectionMatrix(); screen.last.uniforms.white.value = 1 - smooth(1.2, 2.4, t); },
    sky(n, L) { moonLight.value=n.red||0; W.around(camera, n, clamp01((focus.x - X(START)) / X(WORLD.max - START))); W.day?.(L); for (const k in CANAL) mixed(W.canal.uniforms[k].value, CANAL[k], L); },
    lamps(all) { W.canal.glow(all.slice(0, 8).map(l => ({x: l[0], y: l[1], z: l[2], colour: l[3], strength: l[4] * 0.9}))); },
    water(dt, pastimes) { W.wet(dt, focus.x, pastimes?.lines); },
    sharp(level) { W.canal.setQuality(level > 2 ? 'low' : 'medium'); }, // 'high' looks the same and costs twice as much
    get golem() { return bull; }, get fight() { return fight; },
  };
}
export const FAR_LAND = 12; // phones: the gusts run through the wheat up to 12 m behind the road, and in the far picture (view/backdrop.js) they would run in steps
