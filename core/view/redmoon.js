// What rules/redmoon.js knows, drawn: the red sky and moon, the red marks where the elite's big attack will hurt, and the elite itself.
//   const red3 = createRedMoon({scene, S, X, Y, low, seen, actor, crowd, still});
//   red3.hour(n, sky, dt, at once)   dyes the light the sky has just worked out (view/sky.js: hour), and its colours
//   red3.water(uniforms)            the same for the water
//   red3.show(now)                   the marks on the ground, and what hurts, as long as the level has no effect of its own for it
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
  // The marks: flat on the road, with a bright edge and a low glow that stands up from it, because the eye looks along the road
  const flatP = (o, color = '#ff2a1c') => new T.MeshBasicMaterial({color, transparent: true, opacity: o, depthWrite: false, fog: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4}), EDGE = '#ffb39a';
  const glow = new T.ShaderMaterial({transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: {k: {value: 1}}, vertexShader: 'varying float h; void main(){ h = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying float h; uniform float k; void main(){ gl_FragColor = vec4(1., .32, .2, 1.) * (1. - h) * (1. - h) * k; }'});
  const ringG = new T.RingGeometry(0.88, 1, 40).rotateX(-Math.PI / 2), discG = new T.CircleGeometry(1, 40).rotateX(-Math.PI / 2), roundG = new T.CylinderGeometry(1, 1, 0.7, 40, 1, true).translate(0, 0.35, 0);
  const barG = new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), wallG = new T.PlaneGeometry(2, 0.7).translate(0, 0.35, 0), group = (...l) => { const g = new T.Group(); g.add(...l); g.renderOrder = 3; return g; }, at = (m, z, sz) => { m.position.z = z; if (sz) m.scale.z = sz; return m; }, LONG = 44; // pixels: a wider one is a strip along the road
  const marks = crowd(() => group(new T.Mesh(discG, flatP(0.45)), new T.Mesh(ringG, flatP(0.95, EDGE)), new T.Mesh(roundG, glow)), 4), strips = crowd(() => group(new T.Mesh(barG, flatP(0.35)), at(new T.Mesh(barG, flatP(0.95, EDGE)), -0.95, 0.05), at(new T.Mesh(barG, flatP(0.95, EDGE)), 0.95, 0.05), at(new T.Mesh(wallG, glow), -0.95), at(new T.Mesh(wallG, glow), 0.95)), 2);
  const hot = crowd(() => new T.Mesh(new T.SphereGeometry(1, 14, 10), new T.MeshBasicMaterial({color: '#ff6a3c', transparent: true, opacity: 0.75, depthWrite: false, fog: false, toneMapped: false})), 4);
  function show(now) {
    const red = redMarks().filter(w => seen(w.x) || seen(w.x - w.r) || seen(w.x + w.r)), pulse = still ? 0.9 : 0.7 + 0.3 * Math.sin(now * 22), e = attacking(), put = deep => (m, w) => { m.position.set(X(w.x), low(w.x) + 0.06, 0); m.scale.set(w.r / METRE, 1, deep); };
    glow.uniforms.k.value = pulse;
    marks(red.filter(w => w.r <= LONG), put(0.8)); strips(red.filter(w => w.r > LONG), put(0.75));
    hot(e ? BIG.danger(e.at, e.spots) : [], (m, d) => { const x = xOf(e, d.z); m.position.set(X(x), low(x) + (d.y0 + d.y1) / 2, 0.2); m.scale.set(d.r, (d.y1 - d.y0) / 2, 0.5); });
  }
  // Until Astra's elite for a level is approved, the level's own monster ELITE.like stands in, larger and violet.
  const AS = {arrive: 'warn', rest: 'walk'}, twins = new WeakMap();
  function elite(m, dt, {stand, deep, lod, flash, now, rest}) {
    const kind = ELITE.like, K = MOBS[kind]; if (!K || !have(foeFile(kind))) return false;
    const a = actor(m, 'elite-' + kind, () => foe(kind, true)); if (!a) return true; let q = twins.get(m); if (!q) twins.set(m, q = Object.create(m, {kind: {value: kind}, mode: {value: 'walk', writable: true}, tough: {value: true}})); q.mode = m.mode === 'special' ? m.at < BIG_HITS ? 'warn' : 'act' : AS[m.mode] || m.mode; m.lane ??= 0;
    stand(a, m.x, m.y, deep(m, 0) + ELITE.z, dt); m.walked = (m.walked || 0) + Math.min(0.6, Math.abs(m.x - (m.was ?? m.x)) * 0.05); m.was = m.x; lod(a, m.x); const warn = q.mode === 'warn' && m.mode !== 'arrive', size = Math.max(1.2, ELITE.h / K.h);
    poseFoe(a, q, {run: m.walked, time: now, moving: Math.abs(m.vx) > 4 && q.mode === 'walk', warn: q.mode === 'warn', act: q.mode === 'act', stun: m.mode === 'stun'}, dt); flash(a, m.flash > 0 ? 0.6 : warn && m.t * 12 % 2 < 1 ? 0.28 : 0); a.root.scale.setScalar(size); rest?.(m, a); return true;
  }
  return {hour, water, show, elite, get strength() { return k; }};
}
