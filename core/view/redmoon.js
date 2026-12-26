// What rules/redmoon.js knows, drawn: the red sky and moon, the red marks where the elite's stones land, and the elite itself.
//   const red3 = createRedMoon({scene, S, X, Y, low, seen, actor, crowd, still});
//   red3.hour(n, sky, dt, at once)   dyes the light the sky has just worked out (view/sky.js: hour), and its colours
//   red3.water(uniforms)            the same for the water
//   red3.show(now)                   the marks on the ground
//   red3.elite(m, dt, tools)         the elite; false: this level has nothing to draw it with
import * as T from 'three';
import {foe, poseFoe, file as foeFile} from './foes.js';
import {have} from './models.js';
const C = h => new T.Color(h), TINT = {top: C('#16030c'), mid: C('#5c0f1c'), low: C('#c0402a'), cloud: C('#7a1f2a'), sunC: C('#c8210f'), sun: C('#ff6a4a'), above: C('#d8707a'), below: C('#5a2a34'), fog: C('#5e1a20')}, WET = [C('#2a0a14'), C('#6a2226'), C('#ff8a70')], HOW = 0.82;
export function createRedMoon({scene, X, low, seen, actor, crowd, still}) {
  let k = 0, shown = 0;
  const wanted = () => state !== 'play' && state !== 'pause' ? k : clock.bloody ? 1 : clock.red && clock.part === 'dusk' ? 0.75 : clock.red && clock.part === 'day' && clock.t > TUNE.day - 14 ? 0.35 : 0;
  function hour(n, u, dt, snap) {
    const goal = wanted(); k = snap ? goal : k + Math.max(-dt / 4, Math.min(dt / 4, goal - k)); if (u.red) u.red.value = k; if (k <= 0) return; const w = k * HOW;
    for (const c of ['top', 'mid', 'low', 'cloud', 'sunC']) u[c]?.value.lerp(TINT[c], w); n.sun.lerp(TINT.sun, w); n.hemi[0].lerp(TINT.above, w * 0.75); n.hemi[1].lerp(TINT.below, w * 0.75); n.fog.lerp(TINT.fog, w);
    n.strength *= 1 + 0.25 * k; n.power *= 1 + 0.12 * k; // red light looks darker: a little more of it, so that everybody stays easy to see
  }
  const water = w => { if (k > 0) { w.deep.value.lerp(WET[0], k * 0.6); w.shallow.value.lerp(WET[1], k * 0.6); w.glint.value.lerp(WET[2], k * 0.7); } };
  // The marks: a ring that closes in and a disc that fills, flat on the road
  const ringG = new T.RingGeometry(0.86, 1, 40).rotateX(-Math.PI / 2), discG = new T.CircleGeometry(1, 40).rotateX(-Math.PI / 2), paint = o => new T.MeshBasicMaterial({color: '#ff2a1c', transparent: true, opacity: o, depthWrite: false, fog: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4});
  const marks = crowd(() => { const g = new T.Group(); g.add(new T.Mesh(discG, paint(0.3)), new T.Mesh(ringG, paint(0.95))); g.renderOrder = 3; return g; }, 8);
  const show = now => marks(embers.filter(e => e.mark !== undefined && !e.gone && seen(e.mark)), (m, e) => { m.position.set(X(e.mark), low(e.mark) + 0.06, 0); m.scale.set(1.05, 1, 0.8); m.children[1].material.opacity = still ? 0.95 : 0.7 + 0.3 * Math.sin(now * 22); });
  // Until Astra's elite for a level is approved, the level's own monster ELITE.like stands in, larger and violet.
  const AS = {arrive: 'warn', wind: 'warn', special: 'act', rest: 'walk'}, twins = new WeakMap();
  function elite(m, dt, {stand, deep, lod, flash, now, rest}) {
    const kind = ELITE.like, K = MOBS[kind]; if (!K || !have(foeFile(kind))) return false;
    const a = actor(m, 'elite-' + kind, () => foe(kind, true)); if (!a) return true; let q = twins.get(m); if (!q) twins.set(m, q = Object.create(m, {kind: {value: kind}, mode: {value: 'walk', writable: true}, tough: {value: true}})); q.mode = AS[m.mode] || m.mode; m.lane ??= 0;
    stand(a, m.x, m.y, deep(m, 0) + ELITE.z, dt); m.walked = (m.walked || 0) + Math.min(0.6, Math.abs(m.x - (m.was ?? m.x)) * 0.05); m.was = m.x; lod(a, m.x); const warn = m.mode === 'warn' || m.mode === 'wind', size = Math.max(1.2, ELITE.h / K.h);
    poseFoe(a, q, {run: m.walked, time: now, moving: Math.abs(m.vx) > 4 && q.mode === 'walk', warn: q.mode === 'warn', act: q.mode === 'act', stun: m.mode === 'stun'}, dt); flash(a, m.flash > 0 ? 0.6 : warn && m.t * 12 % 2 < 1 ? 0.28 : 0); a.root.scale.setScalar(size); rest?.(m, a); return true;
  }
  return {hour, water, show, elite, get strength() { return k; }};
}
