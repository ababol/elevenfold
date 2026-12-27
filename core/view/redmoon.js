// What rules/redmoon.js knows, drawn: the red sky and moon, the red marks where the elite's big attack will hurt, and the elite itself.
//   const red3 = createRedMoon({scene, S, X, Y, low, seen, actor, crowd, still});
//   red3.turn(was)                  while the sky turns to the red moon (clock.turn): where it is now, from redTurn below; was: how it stood when the portal fell
//   red3.hour(n, sky, dt, at once)   dyes the light the sky has just worked out (view/sky.js: hour), and its colours
//   red3.water(uniforms)            the same for the water
//   red3.show(now)                   the marks on the ground, and glowing balls where it hurts for an elite without a model of its own
//   await red3.load()                Astra's elite (view/elite.js), if the level has one
//   red3.elite(m, dt, tools)         the elite and the effect of its big attack
//   red3.fallen(d, dt, tools)        one that has been beaten (downedElites)
import * as T from 'three';
import {foe, poseFoe, file as foeFile} from './foes.js';
import {have} from './models.js';
import {loadElite} from './elite.js';
const C = h => new T.Color(h), TINT = {top: C('#16030c'), mid: C('#5c0f1c'), low: C('#c0402a'), cloud: C('#7a1f2a'), sunC: C('#c8210f'), sun: C('#ff6a4a'), above: C('#d8707a'), below: C('#5a2a34'), fog: C('#5e1a20')}, WET = [C('#2a0a14'), C('#6a2226'), C('#ff8a70')], HOW = 0.82;
// The sky from the hour it was to the red moon, in RED.turn seconds: the sun sets, the red moon rises. Only a function of time, so it looks the same on every device.
// t: seconds since the portal fell. was: {light, across, high}: the same three at that moment. Gives, in the same object each time:
//   light: 0 day, 1 dusk, 2 night. From 1.5 on the disc in the sky is the moon.
//   across: where the disc stands, 0 in the east (right edge) to 1 in the west (left edge). high: its height in radians; under -0.08 it is behind the hills, 0.2 is the top of the picture
//   red: how red all light, mist and water are, 0 to 1. disc: how much the disc is the big red moon, 0 to 1
// It must begin with `was` and red 0, and end with MOON, so that nothing jumps.
const MOON = {light: 2, across: 0.347, high: 0.182, red: 1, disc: 1}, now3 = {...MOON}, ease = (a, b, t) => { const k = Math.max(0, Math.min(1, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
export function redTurn(t, was) {
  const D = RED.turn, night = was.light > 1.5, down = ease(0, D * 0.42, t), up = ease(D * 0.46, D, t), rises = t > D * 0.45;
  now3.light = night ? 2 : was.light + (1 - was.light) * ease(0, D * 0.34, t) + ease(D * 0.34, D * 0.62, t);
  now3.across = rises ? MOON.across - 0.05 * (1 - up) : was.across; now3.high = rises ? -0.1 + (MOON.high + 0.1) * up : was.high + (-0.1 - was.high) * down;
  now3.red = ease(D * 0.2, D * 0.8, t); now3.disc = rises ? 1 : 0; return now3;
}
export function createRedMoon({scene, X, low, seen, actor, actors, crowd, still}) {
  let k = 0; const turn = was => redTurn(clock.turn, was);
  const wanted = () => state !== 'play' && state !== 'pause' ? k : clock.bloody ? 1 : 0;
  function hour(n, u, dt, snap) {
    const goal = wanted(), turns = clock.turn != null; k = turns ? now3.red : snap ? goal : k + Math.max(-dt / 4, Math.min(dt / 4, goal - k)); if (u.red) u.red.value = turns ? now3.disc : k; if (k <= 0) return; const w = k * HOW;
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
    hot(e && !make ? BIG.danger(e.at, e.spots) : [], (m, d) => { const x = xOf(e, d.z); m.position.set(X(x), low(x) + (d.y0 + d.y1) / 2, 0.2); m.scale.set(d.r, (d.y1 - d.y0) / 2, 0.5); });
  }
  // Astra's elite. What it does is worked out from the rules for each picture; `shows` remembers, for each figure, what the rules don't say: since when it does this, and the effect of an attack that goes on when its own movement is over.
  let make = null, first = null; const KEY = 'elite-own', FADES = 1.9; // seconds after its last blow; then it vanishes
  const figure = () => { if (first) { const a = first; first = null; return a; } const e = make(), a = {root: e.root, J: e.J, e, lit: (camera, renderer, at, light) => e.lit(camera, renderer, light), shows: null, gone: () => { e.fx.root.visible = false; }}; e.root.visible = e.fx.root.visible = false; scene.add(e.root, e.fx.root); return a; };
  async function load() { if (ELITE.model) try { make = await loadElite(); first = figure(); } catch (e) { make = null; console.warn('No elite', e); } }
  function play(a, clip, t, dt, more) { const s = a.shows; if (s.clip !== clip) { s.clip = clip; s.since = 0; } else s.since += dt; const K = a.e.clips[clip], at = t ?? s.since; a.e.update(dt, {clip, t: K.loop && K.time && !K.stride ? at % K.time : Math.min(at, K.time ?? at), run: s.run, ...more}); }
  function own(m, dt, {stand, deep, lod, now, rest}) {
    const a = actor(m, KEY, figure), e = a.e; if (!a.shows || a.shows.of !== m) { a.shows = {of: m, run: 0, was: m.x, turn: m.face, hurt: 9, clip: '', since: 0, fx: null}; e.rest(); e.f.fade.value = 0; } const s = a.shows;
    m.lane ??= 0; stand(a, m.x, m.y, deep(m, -0.4) + ELITE.z, dt); lod(e, m.x); s.run += Math.min(0.6, Math.abs(m.x - s.was) / METRE); s.was = m.x; s.turn += (m.face - s.turn) * (1 - Math.exp(-dt * 14)); a.root.rotation.y = s.turn * (Math.PI / 2 - 0.18);
    s.hurt = m.flash > 0 && s.hurt > 1.6 ? 0 : s.hurt + dt; const moving = Math.abs(m.vx) > 4, K = ELITE;
    if (m.mode === 'arrive') play(a, 'arrive', K.arrive - m.t, dt); else if (m.mode === 'special') play(a, 'special', m.at, dt); else if (m.mode === 'stun') play(a, 'dazed', null, dt);
    else if (m.mode === 'warn' || m.mode === 'act') play(a, 'strike', m.mode === 'warn' ? e.hits.strike - m.t : e.hits.strike + K.act - m.t, dt); else if (s.hurt < e.clips.hurt.time && !moving) play(a, 'hurt', s.hurt, dt); else play(a, moving ? 'walk' : 'idle', null, dt);
    e.warn(m.mode === 'warn' && m.t < 0.25 ? 0.35 : 0); e.flash(m.flash > 0 ? 0.5 : 0); effect(a, m, dt); rest?.(m, a); return true;
  }
  // The effect stays where the attack began, and dies away after it. One that was broken off (it ran into a wall, or it was beaten) is gone at once.
  function effect(a, m, dt) {
    const s = a.shows, fx = a.e.fx; if (m?.at !== undefined) { s.fx = {at: m.at, spots: m.spots, x: m.from, way: m.way}; } else if (s.fx) { s.fx.at += dt; if (!m || s.fx.at < BIG.until || s.fx.at > BIG.until + 0.5) s.fx = null; }
    if (!s.fx) return fx.draw(-1); const {at, spots, x, way} = s.fx, y = low(x); fx.root.position.set(X(x), y, ELITE.z); fx.root.rotation.y = way * Math.PI / 2; fx.draw(at, spots, z => low(x + z * way * METRE) - y);
  }
  function fallen(d, dt) {
    if (!make) return; for (const [m, a] of actors) if (a.key === KEY && m.elite && !mobs.includes(m) && !actors.has(d) && Math.abs(m.x - d.x) < 60) { actors.delete(m); actors.set(d, a); a.shows.of = d; break; } // the same figure falls that has just fought
    const a = actor(d, KEY, figure); a.shows ||= {run: 0}; if (a.shows.of !== d) { a.shows = {of: d, run: 0, clip: '', since: 0}; a.e.rest(); a.root.position.set(X(d.x), low(d.x), ELITE.z - 0.4); a.root.rotation.y = d.face * (Math.PI / 2 - 0.18); }
    play(a, 'fall', d.age, dt); a.e.warn(0); a.e.flash(0); a.e.f.fade.value = Math.max(0, Math.min(1, (d.age - FADES) / (ELITE.fall + 1.2 - FADES))); effect(a, null, dt);
  }
  // A level without one of Astra's: its own monster ELITE.like stands in, larger and violet.
  const AS = {arrive: 'warn', rest: 'walk'}, twins = new WeakMap();
  function elite(m, dt, tools) {
    if (make) return own(m, dt, tools); const {stand, deep, lod, flash, now, rest} = tools;
    const kind = ELITE.like, K = MOBS[kind]; if (!K || !have(foeFile(kind))) return false;
    const a = actor(m, 'elite-' + kind, () => foe(kind, true)); if (!a) return true; let q = twins.get(m); if (!q) twins.set(m, q = Object.create(m, {kind: {value: kind}, mode: {value: 'walk', writable: true}, tough: {value: true}})); q.mode = m.mode === 'special' ? m.at < BIG_HITS ? 'warn' : 'act' : AS[m.mode] || m.mode; m.lane ??= 0;
    stand(a, m.x, m.y, deep(m, 0) + ELITE.z, dt); m.walked = (m.walked || 0) + Math.min(0.6, Math.abs(m.x - (m.was ?? m.x)) * 0.05); m.was = m.x; lod(a, m.x); const warn = q.mode === 'warn' && m.mode !== 'arrive', size = Math.max(1.2, ELITE.h / K.h);
    poseFoe(a, q, {run: m.walked, time: now, moving: Math.abs(m.vx) > 4 && q.mode === 'walk', warn: q.mode === 'warn', act: q.mode === 'act', stun: m.mode === 'stun'}, dt); flash(a, m.flash > 0 ? 0.6 : warn && m.t * 12 % 2 < 1 ? 0.28 : 0); a.root.scale.setScalar(size); rest?.(m, a); return true;
  }
  return {turn, hour, water, show, load, elite, fallen, get strength() { return k; }};
}
