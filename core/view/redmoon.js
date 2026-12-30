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
import * as AREAS from './areas.js';
import {foe, poseFoe, file as foeFile} from './foes.js';
import {have} from './models.js';
import {loadElite} from './elite.js';
const C = h => new T.Color(h), TINT = {top: C('#16030c'), mid: C('#5c0f1c'), low: C('#c0402a'), cloud: C('#7a1f2a'), sunC: C('#c8210f'), sun: C('#ff6a4a'), above: C('#d8707a'), below: C('#5a2a34'), fog: C('#5e1a20')}, WET = [C('#2a0a14'), C('#6a2226'), C('#ff8a70')], HOW = 0.82;
// The sky from the hour it was to the red moon, in RED.turn seconds: the sun sets, the red moon rises. Only a function of time, so it looks the same on every device.
// t: seconds since the portal fell. was: {light, across, high}: the same three at that moment. Gives, in the same object each time:
//   light: 0 day, 1 dusk, 2 night. From 1.5 on the disc in the sky is the moon.
//   across: where the disc stands, 0 in the east (right edge) to 1 in the west (left edge). high: its height in radians; under -0.08 it is behind the hills, 0.2 is the top of the picture
//   red: how red all light, mist and water are, 0 to 1. disc: how much the disc is the big red moon, 0 to 1
//   warm: the sunset, ember: how far from gold to orange, blue: the short violet twilight. down and up follow the two lights.
// It must begin with `was` and red 0, and end with MOON, so that nothing jumps.
const MOON = {light: 2, across: AREAS.RED_ACROSS ?? 0.715, high: AREAS.RED_HIGH ?? 0.137, red: 1, disc: 1, warm: 0, ember: 1, blue: 0, down: 1, up: 1}, now3 = {...MOON};
const ease = (a, b, t) => { const k = Math.max(0, Math.min(1, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
export function redTurn(t, was) {
  if (t >= RED.turn) return Object.assign(now3, MOON);
  const f = t / RED.turn, pale = was.light >= 1.5 || AREAS.PALE, fall = ease(0, pale ? 0.31 : 0.43, f);
  const sink = fall * (0.32 + 0.68 * fall), start = pale ? 0.32 : 0.43;
  // Change sides below the horizon. Ease out longer than we ease in.
  const cross = ease(start, start + 0.06, f), rise = ease(start + 0.04, 1, f), up = rise * (1.65 - 0.65 * rise);
  const set = AREAS.SUN_GAP && !pale ? was.across + (AREAS.SUN_GAP - was.across) * ease(0, 0.27, f) : was.across + (0.51 - was.across) * 0.48 * fall;
  now3.across = set + (MOON.across + 0.032 * (1 - up) - set) * cross;
  now3.high = was.high - (was.high + 0.15) * sink + (MOON.high + 0.15) * up;
  now3.light = was.light >= 1 ? was.light + (2 - was.light) * sink : was.light + (1 - was.light) * ease(0, 0.25, f) + ease(0.25, 0.47, f);
  now3.warm = pale ? 0 : (1 - 0.25 * was.light) * ease(0, 0.13, f) * (1 - ease(0.30, 0.45, f));
  now3.ember = ease(0.13, 0.30, f); now3.blue = ease(pale ? 0 : 0.31, start + 0.04, f) * (1 - ease(start + 0.10, 0.76, f));
  now3.red = ease(start + 0.10, 0.91, f); now3.disc = cross; now3.down = fall; now3.up = up; return now3;
}
// The last sunlight turns from honey to copper before the blue hour.
const GOLD = {top: C('#453c97'), mid: C('#dc7747'), low: C('#ffdc71'), cloud: C('#ffca62'), sunC: C('#ffcd65'), fog: C('#ffbe67')};
const FIRE = {top: C('#291656'), mid: C('#872954'), low: C('#ff601b'), cloud: C('#ed542b'), sunC: C('#ff631e'), fog: C('#e36239')};
const BLUE = {top: C('#0a1039'), mid: C('#252672'), low: C('#854c99'), cloud: C('#503988'), sunC: C('#708bfd'), fog: C('#413e83')};
const TWILIGHT = C('#aa95dc'), SKY = ['top', 'mid', 'low', 'cloud', 'sunC'], colour = C('#fff'), lowLight = new T.Vector3();
function sunset(c, key, r, warm = r.warm, blue = r.blue) {
  if (warm) c.lerp(colour.copy(GOLD[key]).lerp(FIRE[key], r.ember), warm);
  if (blue) c.lerp(BLUE[key], blue * 0.72);
}
export function createRedMoon({scene, X, low, seen, actor, actors, crowd, still}) {
  let k = 0, turning = false, firstLight;
  function turn(was) { firstLight = was.dir; return redTurn(clock.turn, was); }
  // Bake the red sky once while neither disc lights the town. The sky we see keeps moving.
  const saved = SKY.map(() => C('#fff')), dir = new T.Vector3();
  function reflect(sky, wide) {
    const u = sky.u, angle = Math.cos(Math.PI * MOON.across) * wide, h = MOON.high;
    dir.copy(u.sunD.value); u.sunD.value.set(Math.sin(angle) * Math.cos(h), Math.sin(h), -Math.cos(angle) * Math.cos(h));
    for (let i = 0; i < SKY.length; i++) {
      const c = SKY[i]; saved[i].copy(u[c].value); u[c].value.lerp(TINT[c], HOW);
    }
    sky.mirror(scene, undefined, true);
    for (let i = 0; i < SKY.length; i++) u[SKY[i]].value.copy(saved[i]);
    u.sunD.value.copy(dir);
  }
  const wanted = () => state !== 'play' && state !== 'pause' ? k : clock.bloody ? 1 : 0;
  function hour(n, u, dt, snap) {
    const goal = wanted(), r = now3; turning = clock.turn != null;
    k = turning ? r.red : snap ? goal : k + Math.max(-dt / 4, Math.min(dt / 4, goal - k));
    // Where there is no sky, the shafts go out and the distant haze catches fire first.
    n.shaft = turning ? 1 - r.down : 1 - k; n.red = k; n.warm = turning ? r.warm : 0;
    n.ember = TINT.sun; n.rise = turning ? r.up : k;
    if (u.warm) u.warm.value = n.warm;
    if (u.red) u.red.value = turning ? r.disc : k;
    if (turning) {
      // Let the shadows stretch, then pass the light across while the sky is dim.
      lowLight.set(firstLight.x < -0.22 ? -1 : 1, 0.21, 0.48).normalize().lerp(firstLight, 1 - r.down);
      const f = clock.turn / RED.turn, fade = ease(0.19, 0.39, f), lift = ease(0.24, 1, r.up);
      if (AREAS.GLASS_ROOF) {
        // Cross under the angle that reflects straight off the glass into the camera.
        lowLight.x += (-0.8 - lowLight.x) * ease(0, 0.27, r.up);
        n.light.lerp(lowLight, 1 - lift).normalize();
        n.strength *= 1 - fade * (1 - lift);
      } else {
        n.light.lerp(lowLight, 1 - r.up).normalize();
        if (!AREAS.PALE) n.strength += (0.32 - n.strength) * fade * (1 - r.up);
      }
      for (const c of SKY) sunset(u[c].value, c, r);
      // The roofs lose the sun a little before the high clouds.
      const last = r.warm * (1 - ease(0.28, 0.385, f)), shade = AREAS.PALE ? r.blue : ease(0.29, 0.39, f) * (1 - ease(0.53, 0.76, f));
      sunset(n.fog, 'fog', r); sunset(n.sun, 'sunC', r, last, shade); sunset(n.hemi[1], 'fog', r, last, shade);
      if (!AREAS.PALE) n.hemi[0].lerp(TWILIGHT, 0.48 * shade);
      n.power *= 1 + (AREAS.PALE ? 0.15 : 0.44) * shade;
      u.sunC.value.multiplyScalar(1 - r.down * r.down + r.up);
    }
    if (k <= 0) return; const w = k * HOW;
    for (const c of SKY) u[c].value.lerp(TINT[c], w); n.sun.lerp(TINT.sun, w); n.hemi[0].lerp(TINT.above, w * 0.75); n.hemi[1].lerp(TINT.below, w * 0.75); n.fog.lerp(TINT.fog, w);
    n.strength *= 1 + 0.25 * k; n.power *= 1 + 0.12 * k; // red light looks darker: a little more of it, so that everybody stays easy to see
  }
  function water(w) {
    if (!turning && !k) return;
    const deep = w.deep.value, sky = (w.shallow || w.sky).value, glint = (w.glint || w.tint).value;
    if (turning) { sunset(sky, 'fog', now3); sunset(glint, 'low', now3); }
    deep.lerp(WET[0], k * 0.6); sky.lerp(WET[1], k * 0.6); glint.lerp(WET[2], k * 0.7);
  }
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
    hot(e && !make ? bigOf(e).danger(e.at, e.spots) : [], (m, d) => { const x = xOf(e, d.z); m.position.set(X(x), low(x) + (d.y0 + d.y1) / 2, 0.2); m.scale.set(d.r, (d.y1 - d.y0) / 2, 0.5); });
  }
  // Astra's elite. What it does is worked out from the rules for each picture; `shows` remembers, for each figure, what the rules don't say: since when it does this, and the effect of an attack that goes on when its own movement is over.
  let make = null, first = null; const KEY = 'elite-own', FADES = 1.9; // seconds after its last blow; then it vanishes
  const figure = () => { if (first) { const a = first; first = null; return a; } const e = make(), a = {root: e.root, J: e.J, e, lit: (camera, renderer, at, light) => e.lit(camera, renderer, light), shows: null, gone: () => { e.fx.root.visible = false; }}; e.root.visible = e.fx.root.visible = false; scene.add(e.root, e.fx.root); return a; };
  async function load() { if (ELITE.model) try { make = await loadElite(); first = figure(); } catch (e) { make = null; console.warn('No elite', e); } }
  function play(a, clip, t, dt, more) { const s = a.shows; if (s.clip !== clip) { s.clip = clip; s.since = 0; } else s.since += dt; const K = a.e.clips[clip], at = t ?? s.since; a.e.update(dt, {clip, t: K.loop && K.time && !K.stride ? at % K.time : Math.min(at, K.time ?? at), run: s.run, ...more}); }
  function own(m, dt, {stand, deep, lod, now, rest}) {
    const a = actor(m, KEY, figure), e = a.e; if (!a.shows || a.shows.of !== m) { a.shows = {of: m, run: 0, was: m.x, turn: m.face, hurt: 9, clip: '', since: 0, fx: null}; e.rest(); e.f.fade.value = 0; } const s = a.shows;
    m.lane ??= 0; stand(a, m.x, m.y, deep(m, -0.4) + ELITE.z, dt); lod(e, m.x); s.run += Math.min(0.6, Math.abs(m.x - s.was) / METRE); s.was = m.x; s.turn += (m.face - s.turn) * (1 - Math.exp(-dt * 14)); a.root.rotation.y = s.turn * (Math.PI / 2 - 0.18);
    s.hurt = m.flash > 0 && s.hurt > 1.6 || (m.knocks || 0) !== (s.knocks || 0) ? 0 : s.hurt + dt; s.knocks = m.knocks; /* each knock of the Eye's beam shows */ const moving = Math.abs(m.vx) > 4, K = ELITE;
    if (m.mode === 'arrive') play(a, 'arrive', K.arrive - m.t, dt); else if (m.mode === 'special') play(a, e.clips[bigOf(m).clip] ? bigOf(m).clip : 'special', m.at, dt); else if (m.mode === 'stun') play(a, 'dazed', null, dt);
    else if (m.mode === 'warn' || m.mode === 'act') play(a, 'strike', m.mode === 'warn' ? e.hits.strike - m.t : e.hits.strike + K.act - m.t, dt); else if (s.hurt < e.clips.hurt.time && !moving) play(a, 'hurt', s.hurt, dt); else play(a, moving ? 'walk' : 'idle', null, dt);
    e.warn(m.mode === 'warn' && m.t < 0.25 ? 0.35 : 0); e.flash(m.flash > 0 ? 0.5 : 0); effect(a, m, dt); rest?.(m, a); return true;
  }
  // The effect stays where the attack began, and dies away after it. One that was broken off (it ran into a wall, or it was beaten) is gone at once.
  function effect(a, m, dt) {
    const s = a.shows, fx = a.e.fx; if (m?.at !== undefined) { s.fx = {at: m.at, spots: m.spots, x: m.from, way: m.way, big: bigOf(m)}; fx.also = !!m.also; } else if (s.fx) { s.fx.at += dt; if (!m || s.fx.at < s.fx.big.until || s.fx.at > s.fx.big.until + 0.5) s.fx = null; }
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
    const a = actor(m, 'elite-' + kind, () => foe(kind, true)); if (!a) return true; let q = twins.get(m); if (!q) twins.set(m, q = Object.create(m, {kind: {value: kind}, mode: {value: 'walk', writable: true}, tough: {value: true}})); q.mode = m.mode === 'special' ? m.at < bigOf(m).firstHit ? 'warn' : 'act' : AS[m.mode] || m.mode; m.lane ??= 0;
    stand(a, m.x, m.y, deep(m, 0) + ELITE.z, dt); m.walked = (m.walked || 0) + Math.min(0.6, Math.abs(m.x - (m.was ?? m.x)) * 0.05); m.was = m.x; lod(a, m.x); const warn = q.mode === 'warn' && m.mode !== 'arrive', size = Math.max(1.2, ELITE.h / K.h);
    poseFoe(a, q, {run: m.walked, time: now, moving: Math.abs(m.vx) > 4 && q.mode === 'walk', warn: q.mode === 'warn', act: q.mode === 'act', stun: m.mode === 'stun'}, dt); flash(a, m.flash > 0 ? 0.6 : warn && m.t * 12 % 2 < 1 ? 0.28 : 0); a.root.scale.setScalar(size); rest?.(m, a); return true;
  }
  return {moon: MOON, turn, reflect, hour, water, show, load, elite, fallen, get strength() { return k; }};
}
