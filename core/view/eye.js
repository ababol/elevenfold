// The Eye on the last wall (rules/orb.js), and its beam. Four designs by Astra to pick from (Arnaud, 2026-12-25): models/eye-a.glb to eye-d.glb with their moves in view/eyes/. EYES names them; the first one is in use until Arnaud picks. The developer menu changes it while you play.
// Each file gives `clips`, `light` (its colour), pose(J, clip, seconds, {strength, rest, seed}) and makeBeam(T). If a file is missing, a plain stand-in takes its place.
// Sizes: origin in the middle of the foot, on the turret; it looks along +x; the middle of the eyeball is 1.4 m up.
import * as T from 'three';
import {Look} from './ink.js';
import {flat, LEVEL} from './flat.js';
import {load, figure, M} from './models.js';
import {X, Y, smooth, lerp} from './kit.js';
import {makeWakeBeam} from './eyes/eye-a.js';
export const EYES = {d: 'eye-d', a: 'eye-a', b: 'eye-b', c: 'eye-c'}, FIRST_EYE = new URLSearchParams(location.search).get('eye') || 'a'; /* The Lighthouse: picked by Arnaud, 2026-12-25 */ // ?eye=b behind the address starts with another one
const TAIL = 0.9; // seconds that the waking beam needs to let go after its last knock
const CALM = {dull: 0.8, size: 0.55}; const Z = -2.7, V = new T.Vector3(), W = new T.Vector3(), UP = new T.Vector3(0, 1, 0);

/* ---------- the stand-in ---------- */
function standIn() {
  const root = new T.Group(), J = {}, joint = (name, parent, y = 0) => { const g = J[name] = new T.Group(); g.name = name; g.position.y = y; (parent || root).add(g); return g; };
  const mat = (color, o = {}) => new T.MeshStandardMaterial({color, roughness: 0.55, metalness: 0, envMapIntensity: 0.8, ...o}), bronze = mat('#a9743a', {metalness: 0.35, roughness: 0.4}), dark = mat('#4c3a34'), shell = mat('#f0e6cf'), lid = mat('#c9924a', {metalness: 0.3, side: T.DoubleSide}), iris = new T.MeshBasicMaterial({color: '#f2a93a', fog: false}), pupil = new T.MeshBasicMaterial({color: '#1c1220'}), core = new T.MeshBasicMaterial({color: '#fff', fog: false});
  const put = (g, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; g.add(o); return o; };
  const base = joint('base'), turn = joint('turn', base), look = joint('look', turn, 1.4);
  put(base, new T.CylinderGeometry(0.62, 0.78, 0.3, 20), dark, 0, 0.15); put(base, new T.TorusGeometry(0.66, 0.07, 8, 24), bronze, 0, 0.3, 0, Math.PI / 2);
  put(turn, new T.CylinderGeometry(0.16, 0.3, 0.42, 12), bronze, 0, 0.5); put(turn, new T.TorusGeometry(0.86, 0.075, 8, 32, Math.PI), bronze, 0, 1.4, 0, 0, Math.PI / 2, Math.PI); for (const z of [-0.86, 0.86]) put(turn, new T.SphereGeometry(0.14, 12, 10), bronze, 0, 1.4, z); // a fork that holds it on both sides
  put(look, new T.SphereGeometry(0.64, 32, 24), shell); put(look, new T.SphereGeometry(0.655, 28, 12, 0, Math.PI * 2, 0, 0.62), iris, 0, 0, 0, 0, 0, -Math.PI / 2); put(look, new T.SphereGeometry(0.667, 20, 10, 0, Math.PI * 2, 0, 0.27), pupil, 0, 0, 0, 0, 0, -Math.PI / 2); const spark = put(look, new T.SphereGeometry(0.674, 12, 8, 0, Math.PI * 2, 0, 0.09), core, 0, 0, 0, 0, 0, -Math.PI / 2);
  const half = new T.SphereGeometry(0.72, 28, 12, 0, Math.PI); const up = joint('lidUp', look), low = joint('lidLow', look); put(up, half, lid, 0, 0, 0, -Math.PI / 2); put(low, half, lid, 0, 0, 0, Math.PI / 2); // two half shells that turn about the fork
  const crown = joint('crown', look); for (let i = 0; i < 5; i++) { const a = -0.5 + i * 0.42; put(crown, new T.ConeGeometry(0.085, 0.42, 6), bronze, -Math.sin(a) * 0.86, Math.cos(a) * 0.86, 0, 0, 0, a); }
  const beam = joint('beam', look); beam.position.x = 0.72; root.traverse(o => { if (o.isMesh) o.receiveShadow = true; });
  const ink = new Look(root, {level: LEVEL}); ink.U.uInk.value.set(LEVEL.colour); for (const [line] of ink.hulls) { line.material.color.set(LEVEL.colour); line.layers.set(1); }
  const gold = new T.Color('#f2a93a'), cold = new T.Color('#5c4a44'), hot = new T.Color(3, 2.2, 0.9);
  return {root, J, pose(clip, t, o) {
    const open = {asleep: 0, wake: smooth(0.25, 1.1, t), idle: Math.abs((t + 0.4) % 4.3) < 0.13 ? 0.15 : 0.82, charge: lerp(0.82, 1.15, smooth(0, 0.6, t)), fire: 1.25, spent: lerp(1.1, 0.34, smooth(0, 0.8, t)), dark: 0.8 * (1 - smooth(0, 0.7, t))}[clip] ?? 0.8;
    up.rotation.z = -0.02 + open * 1.0; low.rotation.z = 0.02 - open * 0.75; const warm = {asleep: 0.1, wake: open, idle: 1, charge: 1, fire: 1, spent: 0.35, dark: open}[clip] ?? 1, k = clip === 'charge' ? smooth(0, 1.2, t) : clip === 'fire' ? 1 : 0;
    iris.color.copy(cold).lerp(gold, warm).lerp(hot, k * 0.7); pupil.color.set('#1c1220').lerp(hot, k); spark.visible = warm > 0.5; crown.rotation.z = -0.1 + 0.35 * k; turn.position.y = 0; look.position.x = clip === 'fire' ? -0.07 + Math.sin(t * 50) * 0.012 : clip === 'charge' ? -0.1 * k : 0; look.position.y = 1.4 + (clip === 'asleep' ? -0.06 : clip === 'idle' ? Math.sin(t * 1.4) * 0.02 : 0);
  }, lit: (camera, renderer, at, light) => ink.update(camera, renderer, 2.2, at, light)};
}
async function astras(name) {
  const own = await import(`./eyes/${name}.js`); await load([name]); const f = flat(figure(name), M[name].solid), rest = Object.fromEntries(f.joints.map(j => [j.name, {at: [...j.at]}]));
  const still = () => { for (const n in rest) if (n !== 'turn' && n !== 'look') { const j = f.J[n]; j.position.set(...rest[n].at); j.rotation.set(0, 0, 0); j.scale.setScalar(1); } }; // no movement leaves anything behind for the next one
  const side = f.joints.map((j, i) => /^(sol|daylight|luna)$/.test(j.name) ? i : -1).filter(i => i >= 0); let calm = 0; if (side.length) f.quiet.value.set(0, side[0] - 0.5, side.at(-1) + 0.5);
  // Awake, the Eye itself is what counts: its sun and moon are small and dull then (Arnaud, 2026-12-25), and full again while they show how it recharges.
  // Only one of them turns round it: the sun by day, the moon by night (Arnaud, 2026-12-25). dark: 0 day, 1 night; in between one shrinks away and the other grows.
  const quiet = (on, dt, dark) => { if (!side.length) return; calm = dt < 0 ? on : calm + (on - calm) * (1 - Math.exp(-dt * 4)); f.quiet.value.x = calm * CALM.dull; for (const n of ['sol', 'luna']) f.J[n].scale.multiplyScalar((1 - calm * (1 - CALM.size)) * Math.max(0.001, n === 'sol' ? 1 - smooth(0.2, 1, dark) : smooth(0, 0.8, dark))); };
  return {figure: f, root: f.root, J: f.J, own, rest, quiet, refill: own.refill && ((k, t, ready, night) => { still(); own.refill(f.J, k, t, {T, rest, seed: 1, ready, night}); }), pose(clip, t, o) { still(); const c = own.clips[clip]; own.pose(f.J, clip, c.loop ? t % c.time : Math.min(t, c.time), {...o, rest}); }, lit: (camera, renderer, at, light) => f.lit(camera, renderer, at, light, 2.4)};
}

/* ---------- the beam ---------- */
const LIGHT = {transparent: true, depthWrite: false, fog: false, side: T.DoubleSide, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.SrcAlphaFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor};
function plainBeam(halo, uTime) {
  const group = new T.Group(), geo = new T.CylinderGeometry(1, 1, 1, 18, 1, true).translate(0, 0.5, 0), a = {value: 0};
  const tube = (color, soft) => new T.Mesh(geo, new T.ShaderMaterial({...LIGHT, uniforms: {uTime, a, c: {value: new T.Color(...color)}}, vertexShader: 'varying vec2 u;varying float e;void main(){u=uv;vec4 m=modelViewMatrix*vec4(position,1.);e=abs(dot(normalize(normalMatrix*normal),normalize(m.xyz)));gl_Position=projectionMatrix*m;}', fragmentShader: `uniform vec3 c;uniform float uTime,a;varying vec2 u;varying float e;void main(){float s=.86+.14*sin(u.y*46.-uTime*34.);gl_FragColor=vec4(c*s*pow(max(0.,e),${soft})*smoothstep(0.,.03,u.y),a);}`}));
  const core = tube([2.6, 2.3, 1.5], '1.2'), glow = tube([1.25, 0.62, 0.12], '2.2'), end = halo('#ffc35a', 3.4), start = halo('#ffd98a', 2.2), ring = new T.Mesh(new T.RingGeometry(0.42, 0.62, 30), new T.MeshBasicMaterial({...LIGHT, color: new T.Color(2, 1.2, 0.3), opacity: 0.8})); ring.rotation.x = -Math.PI / 2; group.add(core, glow, end, start, ring);
  return {group, update(from, to, t, k) {
    group.visible = k > 0.01; if (!group.visible) return; a.value = Math.min(1, k); V.subVectors(to, from); const long = V.length(); V.divideScalar(long); const beat = 1 + 0.12 * Math.sin(t * 41); for (const [m, r] of [[core, 0.1], [glow, 0.34]]) { m.position.copy(from); m.quaternion.setFromUnitVectors(UP, V); m.scale.set(r * k * beat, long, r * k * beat); }
    end.position.copy(to); end.scale.setScalar(3.4 * k * beat); start.position.copy(from); start.scale.setScalar(2.2 * k); ring.visible = to.y < 0.6; ring.position.set(to.x, 0.07, to.z); ring.scale.setScalar(beat * (0.8 + 0.4 * k));
  }};
}

/* ---------- how long until it can shoot again (Arnaud, 2026-12-25) ---------- */
// A ring of light round the Eye that fills clockwise while it recharges, and opens like a ripple once it is ready. An Eye with its own `makeRefill` (Astra) shows that one instead: {group, update(k, t, ready)}, k from 0 to 1, t = seconds since the beam, ready = seconds since k is 1; its `refill` moves the Eye itself.
const READY = 0.6; // seconds of the ripple
function ring() {
  const k = {value: 0}, t = {value: 0}, c = {value: new T.Color('#ffc36a')}, group = new T.Mesh(new T.PlaneGeometry(5.4, 5.4), new T.ShaderMaterial({transparent: true, depthWrite: false, fog: false, uniforms: {k, t, c}, vertexShader: 'varying vec2 u;void main(){u=(uv-.5)*5.4;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float k,t;uniform vec3 c;varying vec2 u;void main(){
      float r=length(u),a=mod(atan(u.x,u.y)/6.2831853+1.,1.),done=step(1.,k),wave=done*clamp(t/${READY},0.,1.),R=1.42+wave*1.05;
      float line=smoothstep(.13,.09,abs(r-R)),under=smoothstep(.2,.15,abs(r-R)),on=max(done,step(a,k)),head=(1.-done)*smoothstep(.24,.06,length(u-R*vec2(sin(k*6.2831853),cos(k*6.2831853))));
      float glow=exp(-pow(max(0.,abs(r-R)*4.),1.4))*on*.5,alpha=max(max(under*.62*(1.-done),line*on),max(glow,head))*(1.-wave*wave);
      gl_FragColor=vec4(mix(vec3(.02,.045,.07),mix(c*1.5,vec3(2.2),max(head,wave*.5)),clamp(max(line*on,max(glow,head)),0.,1.)),alpha);}`}));
  group.renderOrder = 3; return {group, colour(x) { c.value.set(x); }, update(a, b) { k.value = a; t.value = b; }};
}

/* ---------- in the level ---------- */
export async function createEye(scene, {halo, uTime, model}) {
  const wake = makeWakeBeam(T);
  scene.add(wake.mesh); // present for warm.js even when the wall isn't built yet
  const get = async key => { let e = null; try { e = await astras(EYES[key]); } catch (err) { console.warn('No model for the Eye', key, err); } e ||= standIn(); e.beam = e.own?.makeBeam?.(T) || plainBeam(halo, uTime); e.fill = e.own?.makeRefill?.(T) || ring(); e.foot = new T.Group(); e.foot.add(e.fill.group); /* Astra's part moves inside its group, so the place is set on the group around it */ e.fill.colour?.(e.own?.light || '#ffc36a'); e.root.visible = e.beam.group.visible = e.fill.group.visible = false; scene.add(e.root, e.beam.group, e.foot); return e; }, made = {};
  let e = made[FIRST_EYE] = await get(FIRST_EYE); const charge = halo('#ffd27a', 1), mast = new T.Group(); scene.add(charge, mast); const tint = () => { if (e.own?.light) charge.material.color.set(e.own.light); }; tint();
  const wood = new T.MeshStandardMaterial({color: '#7a5a3c', roughness: 0.9}), pole = (r, h, x, z, tilt = 0) => { const m = new T.Mesh(new T.CylinderGeometry(r * 0.85, r, h, 9), wood); m.position.set(x, h / 2, z); m.rotation.z = tilt; m.castShadow = m.receiveShadow = true; mast.add(m); }; // on a palisade: a stand of its own
  for (const [x, z] of [[-0.5, -0.45], [0.5, -0.45], [-0.5, 0.45], [0.5, 0.45]]) pole(0.13, 4.9, x, z); const deck = new T.Mesh(new T.CylinderGeometry(0.95, 0.95, 0.16, 8), wood); deck.position.y = 4.9; deck.castShadow = true; mast.add(deck); for (const y of [1.6, 3.3]) for (const z of [-0.45, 0.45]) { const b = new T.Mesh(new T.BoxGeometry(1.25, 0.13, 0.1), wood); b.position.set(0, y, z); b.castShadow = true; mast.add(b); }
  let ready = 9, resting = false, late = false, yaw = 0, pitch = 0, high = 5, strength = 0, fresh = true; const from = new T.Vector3(), to = new T.Vector3();
  const pose3 = () => { const at = {}; for (const n in e.rest) if (n !== 'turn' && n !== 'look') { const j = e.J[n]; at[n] = {p: j.position.clone(), q: j.quaternion.clone(), s: j.scale.clone()}; } return at; };
  const from3 = (kept, b) => { for (const n in kept) { const j = e.J[n], w = kept[n]; j.position.lerpVectors(w.p, j.position, b); j.quaternion.slerpQuaternions(w.q, j.quaternion.clone(), b); j.scale.lerpVectors(w.s, j.scale, b); } }; // b: how much of the pose it has now, the rest is the kept one
  return {get root() { return e.root; }, get figure() { return e.root.visible ? e.figure : null; }, light: () => e.own?.light || '#ffc36a', async use(key) { const n = made[key] ||= await get(key); if (n === e) return; e.root.visible = e.beam.group.visible = e.fill.group.visible = false; e = n; tint(); fresh = true; }, top: () => high + 3.5, 
    show(o, wallTop, stage, visible, now, dt, snap) {
      wake.mesh.visible = false;
      const on = visible && !!wallTop; e.root.visible = on; mast.visible = on && (stage < 1 || !!EYE.mast); if (!on) { e.beam.group.visible = charge.visible = e.fill.group.visible = false; resting = false; ready = 9; fresh = true; return; }
      const goal = stage < 1 ? 4.98 : EYE.mast ? Math.max(EYE.mast > 1 ? EYE.mast : 5.5, wallTop) : wallTop, quick = snap || fresh ? 1 : 1 - Math.exp(-dt * 6); fresh = false; high += (goal - high) * quick; mast.position.set(X(o.x), 0, Z); mast.scale.y = high / 4.98; e.root.position.set(X(o.x), high, Z);
      // It looks at what the rules give it; when nothing is there, a little towards the viewer, so that you see it is an eye.
      const busy = o.mode === 'charge' || o.mode === 'fire', tx = X(o.look[0]) - X(o.x), ty = Y(o.look[1]) - high - 1.4, tz = (busy ? 0 : 7) - Z, wide = Math.hypot(tx, tz), sway = o.mode === 'idle' ? Math.sin(now * 0.5) * 0.12 : 0, low = o.mode === 'asleep' || o.mode === 'spent' ? -0.25 : 0;
      const y1 = -Math.atan2(tz, tx) + sway, p1 = Math.atan2(ty, wide) + low;
      // On contact four, stepOrb clears on/at and changes fire to spent, then
      // asleep one step later. look still holds the exact last hit, including z.
      // The beam on an elite is the same one; it ends in spent, and there o.t counts from its last knock.
      const firing = (o.on === 'boss' || o.on === 'elite') && o.mode === 'fire', freed = o.mode === 'spent' && o.last === 'elite', up = freed ? o.t : boss.woke;
      const tail = (o.mode === 'spent' || o.mode === 'asleep') && o.look.length === 3 && up >= 0 && up < TAIL;
      if (firing || tail) {
        const hit = firing ? o.at : o.look;
        if (hit) to.set(X(hit[0]), Y(hit[1]), hit[2] ?? 1.2);
        const release = tail ? smooth(0.32, TAIL, up) : 0;
        const depth = hit ? (hit[2] ?? 1.2) - Z : -Z;
        yaw = lerp(-Math.atan2(depth, tx), y1, release);
        pitch = lerp(Math.atan2(ty, Math.hypot(tx, depth)), p1, release);
        e.J.turn.rotation.y = yaw; e.J.look.rotation.z = pitch;
        strength = 0; resting = late = false; ready = 9;
        e.beam.group.visible = e.fill.group.visible = false;
        wake.time(firing ? o.t : EYE.wake, beamLit(), tail ? up : -1);
        if (e.own?.poseWake) e.own.poseWake(e.J, wake, e.rest);
        else e.pose(firing ? 'fire' : 'asleep', o.t, {strength: +firing, seed: 1});
        e.quiet?.(1 - release, -1, smooth(0.9, 1.7, clock.light));
        e.freed = freed && e.rest ? pose3() : null; // where Astra's movement ends, for the way into recharging
        e.root.updateMatrixWorld(true); e.J.beam.getWorldPosition(from);
        // The very first fire step has no target yet. Keep the lamp lit.
        charge.visible = !hit;
        if (hit) wake.draw(from, to);
        else { charge.position.copy(from); charge.scale.setScalar(2.8); }
        return;
      }
      const k = snap ? 1 : 1 - Math.exp(-dt * (busy ? 14 : 4)); yaw += (y1 - yaw) * k; pitch += (p1 - pitch) * k; e.J.turn.rotation.y = yaw; e.J.look.rotation.z = pitch;
      const clip = o.mode === 'spent' && o.t > 1 && e.own?.clips['spent-loop'] ? 'spent-loop' : o.mode; late = o.mode === 'idle' && (late || resting && !!e.refill); e.pose(clip, clip === 'spent-loop' ? o.t - 1 : late ? Math.max(0, o.t - READY) : o.t, {strength, seed: 1}); // after Astra's opening its idle begins from the start
      // The wall breaks while it recharges: over 0.15 s from that pose into the dark one, no jump.
      if (e.refill && o.mode === 'dark' && o.t < 0.15) { if (resting) e.kept = e.last; if (e.kept) from3(e.kept, o.t / 0.15); } else e.kept = null;
      const rest = o.mode === 'spent'; if (rest) ready = 0; else if (resting && o.mode !== 'idle') ready = 9; else ready += dt; resting = rest; const filling = rest || ready < READY + 0.1; e.fill.group.visible = filling;
      if (filling) { e.foot.position.set(X(o.x), high + (e.own?.makeRefill ? 0 : 1.4), Z - (e.own?.makeRefill ? 0 : 0.35)); const k = rest ? Math.min(0.999, o.t / EYE.rest) : 1; const since = rest ? 0 : ready, dark = smooth(0.9, 1.7, clock.light); /* at night the moon shows the time, not the sun */ e.fill.update(k, e.own?.makeRefill ? o.t + (rest ? 0 : EYE.rest) : rest ? o.t : ready, since, dark); if (e.refill) { e.refill(k, o.t + (rest ? 0 : EYE.rest), since, dark); if (e.freed && freed && o.t < TAIL + 0.4) from3(e.freed, smooth(TAIL, TAIL + 0.4, o.t)); e.last = pose3(); } }
      e.quiet?.(/^(idle|charge|fire)$/.test(o.mode) && !filling ? 1 : 0, snap ? -1 : dt, smooth(0.9, 1.7, clock.light));
      strength += ((o.mode === 'fire' ? 1 : 0) - strength) * (1 - Math.exp(-dt * (o.mode === 'fire' ? 18 : 9))); e.root.updateMatrixWorld(true); e.J.beam.getWorldPosition(from); if (o.at) to.set(X(o.at[0]), Math.max(Y(standAt(o.at[0])) + 0.05, Y(o.at[1])), o.on === 'rift' ? -0.9 : o.on === 'boss' ? o.at[2] ?? 1.2 : 0); e.beam.update(from, to, now, o.mode === 'fire' && o.at || strength > 0.03 ? strength : 0);
      const c = o.mode === 'charge' ? smooth(0, 1.2, o.t) : 0; charge.visible = c > 0.01; charge.position.copy(from); charge.scale.setScalar(0.4 + 2.4 * c * (1 + 0.1 * Math.sin(now * 30)));
    },
    lit(camera, renderer, light) {
      if (e.root.visible) e.lit(camera, renderer, W.copy(e.root.position), light);
      if (wake.mesh.visible) {
        // The level's haze follows the backdrop even on floors moonlit at noon.
        const {r, g, b} = light.fog;
        wake.daylight.value = smooth(0.16, 0.36, 0.2126 * r + 0.7152 * g + 0.0722 * b);
      }
    }, get strength() { return strength; }, from, to};
}

// How a sleeping boss answers the beam of the Eye (rules/orb.js). A pure function of the rules' own numbers, so that two players, a saved game and a restart show the same picture.
// wakeOf(boss) gives  asleep: 1 while it sleeps, 0 once it is awake (mode 'roam' is asleep)   lit: 0 to 1, how long the beam has held on to it   knocks: how many have hit it (4 = the last, it wakes)
//   since: seconds since the last knock (99 before the first)   jolt: the shock of the last knock, 1 and gone after about half a second, stronger with each one   up: seconds since it woke, -1 while it sleeps
export function wakeOf(b) {
  const asleep = b.mode === 'roam', lit = asleep ? b.lit || 0 : 1, up = asleep ? -1 : b.woke ?? 99, K = EYE.knocks; let knocks = 0; while (knocks < K.length && lit >= K[knocks]) knocks++;
  const since = !asleep ? up : knocks ? (lit - K[knocks - 1]) * EYE.wake : 99;
  return {asleep: +asleep, lit, knocks, since, up, jolt: since > 1.4 ? 0 : Math.min(1, since / 0.05) * Math.exp(-since * 5.5) * (0.4 + 0.15 * knocks)};
}
