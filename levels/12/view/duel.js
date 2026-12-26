// The dragon in the picture: its three forms (dragon.js, wyrm.js, eclipse.js), and the last gate that rises when it has fallen.
//   const D = makeDuel({scene, camera, W, seen, focus, sky3, halo, behindRoad});   D.show(dt)   D.lit(one)   D.end(dt, hero)
import * as T from 'three';
import {S, X, Y, clamp01} from './kit.js';
import {have, figure} from './models.js';
import {dragon, poseDragon} from './dragon.js';
import * as wyrm from './wyrm.js';
import * as eclipse from './eclipse.js';
import {morning} from './areas.js';
import {FILES} from './art.js';
export const EXTRA = {2: wyrm, 3: eclipse}; // the forms after the first: files, prepare(), make(), pose()
const soft = t => t * t * (3 - 2 * t), eyeAt = new T.Vector3();
// Which side the dragon's warnings face: the way it will fly, or the player.
window.AIM = b => b.toSun || (['low', 'lowWarn', 'come', 'cross'].includes(b.mode) ? b.dirX || b.face : Math.sign(p.x - b.x) || b.face);
export function makeDuel({scene, camera, W, seen, focus, sky3, halo, behindRoad}) {
  let first = null, gate3 = null; const forms = {}, climb = {k: 0}, near = b => Math.abs(X(b.x) - focus.x) < 70 && !(b.mode === 'fallen' && !b.crumble), hurts = (D, dt) => { D.hurt.value += (bossHurt() - D.hurt.value) * (1 - Math.exp(-dt * 5)); };
  // The rules ask for two things only the picture knows: where one sees the sun, and where the body of glass is. When two play they do without, or their worlds would drift apart.
  function tell() { if (two.on) { if (boss.skin) boss.skin = null; other.sun = null; return; } if (!other.hold || W.round) return; const d = sky3.now.dir, k = -camera.position.z / d.z; if (d.z < -0.01) { const q = other.sun ||= {x: 0, y: 0}; q.x = (camera.position.x + d.x * k) / S; q.y = 312 - (camera.position.y + d.y * k) / S; } }
  // True if one of the later forms is in the picture; the first one is then hidden.
  function later(b, dt) {
    for (const k in forms) forms[k].root.visible = false; const F = EXTRA[b.phase]; if (!F || b.mode === 'roam' || !near(b)) { window.BODY = null; return false; }
    const D = forms[b.phase] ||= (() => { const d = F.make(); scene.add(d.root); return d; })(); D.root.visible = true; D.flash.w = b.flash > 0 ? 0.55 : 0; hurts(D, dt); behindRoad(D.behind.value); F.pose(D, b, now, dt, b.flash > 0.2 ? Math.sin(now * 60) * 2 : 0); b.skin = null; window.BODY = D;
    if (D.old && b.phase === 3 && forms[2]) { const L = forms[2]; if (b.last?.of !== b) b.last = Object.create(b, {mode: {value: 'roar'}, phase: {value: 2}, of: {value: b}, toSun: {value: Math.sign((other.sun?.x ?? b.x - 1) - b.x) || -1}}); L.root.visible = true; L.flash.w = 0; wyrm.pose(L, b.last, now, dt, 0); return true; } // the lion flies up and swallows the sun, then the serpent breaks out of it
    return !D.old;
  }
  function glass(b, dt) {
    const on = near(b); if (on && have('dragon-body') && have('dragon-head')) first ||= (() => { const g = dragon(); scene.add(g.root); return g; })(); if (first) first.root.visible = on; if (!on || !first) { if (b.skin) b.skin = null; return; }
    first.flash.w = b.flash > 0 ? 0.55 : 0; hurts(first, dt); behindRoad(first.behind.value); poseDragon(first, b, now, dt, b.flash > 0.2 ? Math.sin(now * 60) * 2 : 0); if (b.mode === 'fallen' || two.on) { if (b.skin) b.skin = null; return; }
    const L = first.spine.line; if (!b.skin) Object.defineProperty(b, 'skin', {value: Array.from({length: L.length + 1}, () => ({x: 0, y: 0})), writable: true, configurable: true}); /* hidden from the play recorder: it moves in every picture */ const k = b.skin, put = (o, q) => { o.x = q.x / S; o.y = 312 - q.y / S; }; put(k[0], first.head.J.eyeL.getWorldPosition(eyeAt)); for (let i = 0; i < L.length; i++) put(k[i + 1], L[i].p);
  }
  function wayOut(b, dt) {
    if (gate && !gate3 && have('way-out')) { const f = figure('way-out'), h = halo('#ffe2b0', 9); f.J.stair.at = f.J.stair.position.clone(); h.position.set(1.7, 6, -2.4); gate3 = {root: f.root, J: f.J, open: 0, halo: h}; f.root.add(h); scene.add(f.root); } if (!gate3) return;
    gate3.root.visible = !!gate && seen(gate.x, 120); if (!gate) { gate3.open = 0; return; } gate3.open += ((gate.open ? 1 : 0) - gate3.open) * (1 - Math.exp(-dt * 1.6)); const up = clamp01((b.fell - b.crumble) / (b.fell - 0.1));
    gate3.root.position.set(X(gate.foot) + 4.33, Y(floorAt(gate.foot)) - 11 * (1 - soft(clamp01(up / 0.5))), 0); FILES.wayOut(gate3.J, up); gate3.halo.visible = gate3.open > 0.03; gate3.halo.scale.setScalar(9 * gate3.open + 0.01);
  }
  return {
    show(dt) { const b = boss; tell(); if (later(b, dt)) { if (first) first.root.visible = false; } else glass(b, dt); wayOut(b, dt); morning.k += ((gate?.open ? 1 : 0) - morning.k) * (gate ? 1 - Math.exp(-dt * 0.55) : 1); if (morning.k < 0.001) morning.k = 0; },
    lit(one) { one(first, 0); for (const k in forms) one(forms[k], 0); },
    // Up the last stair, which turns away behind the road.
    end(dt, hero) { if (!gate?.open) { climb.k = 0; return; } const t = clamp01((p.x - gate.foot) / (gate.x - gate.foot)), on = p.x > gate.foot && p.x < gate.x + 14; if (!on && climb.k <= 0.01) return; climb.k += ((on ? 1 : 0) - climb.k) * (1 - Math.exp(-dt * 14)); const m = hero.root.position; m.z += (0.62 - 2.64 * t * t - m.z) * climb.k; m.y += (Y(p.y) - m.y) * climb.k; },
    get first() { return first; }, get forms() { return forms; },
  };
}
