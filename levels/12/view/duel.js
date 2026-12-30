import {changes} from './change.js';
// The dragon in the picture: its three forms (dragon.js, wyrm.js, eclipse.js), and the last gate it becomes.
//   const D = makeDuel({scene, camera, W, seen, focus, sky3, halo, behindRoad});   D.show(dt)   D.lit(one)   D.end(dt, hero)
import * as T from 'three';
import {S, X, Y, clamp01} from './kit.js';
import {have} from './models.js';
import {dragon, poseDragon} from './dragon.js';
import * as wyrm from './wyrm.js';
import * as eclipse from './eclipse.js';
import {morning} from './areas.js';
export const EXTRA = {2: wyrm, 3: eclipse}; // the forms after the first: files, prepare(), make(), pose()
const eyeAt = new T.Vector3();
// Which side the dragon's warnings face: the way it will fly, or the player.
window.AIM = b => b.toSun || (['low', 'lowWarn', 'come', 'cross', 'beamWarn', 'beam'].includes(b.mode) ? b.dirX || b.face : Math.sign(p.x - b.x) || b.face);
export function makeDuel({scene, camera, W, seen, focus, sky3, halo, behindRoad},rings) {
  let first = null; const forms = {}, climb = {k: 0}, near = b => Math.abs(X(b.x) - focus.x) < 70 && !(b.mode === 'fallen' && !b.crumble), hurts = (D, dt) => { D.hurt.value += (bossHurt() - D.hurt.value) * (1 - Math.exp(-dt * 5)); };
  // True if one of the later forms is in the picture; the first one is then hidden.
  function later(b, dt) {
    for (const k in forms) forms[k].root.visible = false; const F = EXTRA[b.phase]; if (!F || b.mode === 'roam' || !near(b)) { window.BODY = null; return false; }
    const D = forms[b.phase] ||= (() => { const d = F.make(); scene.add(d.root); return d; })(); D.root.visible = true; D.flash.w = b.flash > 0 ? 0.55 : 0; hurts(D, dt); behindRoad(D.behind.value); F.pose(D, b, now, dt, b.flash > 0.2 ? Math.sin(now * 60) * 2 : 0); b.skin = null; window.BODY = D;
    return true;
  }
  function glass(b, dt) {
    const on = near(b); if (on && have('dragon-body') && have('dragon-head')) first ||= (() => { const g = dragon(); scene.add(g.root); return g; })(); if (first) first.root.visible = on; if (!on || !first) { if (b.skin) b.skin = null; return; }
    first.flash.w = b.flash > 0 ? 0.55 : 0; hurts(first, dt); behindRoad(first.behind.value); poseDragon(first, b, now, dt, b.flash > 0.2 ? Math.sin(now * 60) * 2 : 0); if (b.mode === 'fallen' || two.on) { if (b.skin) b.skin = null; return; }
    const L = first.spine.line; if (!b.skin) Object.defineProperty(b, 'skin', {value: Array.from({length: L.length + 1}, () => ({x: 0, y: 0})), writable: true, configurable: true}); /* hidden from the play recorder: it moves in every picture */ const k = b.skin, put = (o, q) => { o.x = q.x / S; o.y = 312 - q.y / S; }; put(k[0], first.head.J.eyeL.getWorldPosition(eyeAt)); for (let i = 0; i < L.length; i++) put(k[i + 1], L[i].p);
  }
  const morph=changes(scene,forms,behindRoad,rings,camera,sky3,halo,seen);
  return {
    prepare(){first=morph.prepare(); W.globe('prepare');},
    show(dt) { const b = boss; if (morph.show(b)) return; if (later(b, dt)) { if (first) first.root.visible = false; } else glass(b, dt); morning.k = 0; },
    lit(one) { one(first, 0); for (const k in forms) one(forms[k], 0); },
    // Up the last stair, which turns away behind the road.
    end(dt, hero) { if (!gate?.open) { climb.k = 0; return; } const t = clamp01((p.x - gate.foot) / (gate.x - gate.foot)), on = p.climbs && p.x > gate.foot && p.x < gate.x + 14; if (!on && climb.k <= 0.01) return; climb.k += ((on ? 1 : 0) - climb.k) * (1 - Math.exp(-dt * 14)); const m = hero.root.position; m.z += (0.62 - 2.64 * t * t - m.z) * climb.k; m.y += (Y(p.y) - m.y) * climb.k; },
    get first() { return first; }, get forms() { return forms; },
  };
}
