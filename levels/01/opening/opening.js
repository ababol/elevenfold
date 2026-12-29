// The opening of the game (Arnaud, 28 December 2026: the story of the trailer, "coherent with the game", "smooth travelling camera", "use the philarmoney back to ground floor so band vanish from it"; of the first version, where the cages closed quietly: "not enough happen"; then the five lines, "one of them is actually going to the ground floor too, so maybe make it obvious", "mix the new intro with the old one", at most 30 seconds). One shot without a cut in the real level:
// in the evening the band plays in The Shell, first of all Linnea with her guitar. Cold lights come down from the castle and slam cages of light over them, on the beats of their song. They jump up and run. Sella comes and shoots Linnea's cage open, a second one takes her again and is pulled up just before Sella's hand, and her last arrow cracks it.
// The camera follows that last light up to the castle, which has ten lamps now. The cracked cage falls back, down to the sleeping guardian at the far end of the ground floor, where the player finds Linnea: the day breaks, and the way leads back along the road to Sella. It ends exactly where the game's own camera is, on any screen.
// Each time the player starts a new game from the title screen (Arnaud, 26 December 2026: "i would like to play the intro again when you manually start a new game"), not on Continue and not on another try after dying; any key, click or button skips it. Nerys is not in it: her place is empty, and nothing says why or who sends the cages.
// The Shell stands left of the road, behind the rocks where nobody can walk or look, and only while the opening runs. The level goes on meanwhile, but the day doesn't: the night is only in the picture.
// How the musicians play, run with their instrument and sit in the cage is Astra's (levels/*/view/mate.js), how Sella runs, shoots and jumps is the game's (people.js).
//   const intro = createOpening({camera, W, focus, still, scene, renderer, her, loaded});   bring() fetches the hall and the band ahead; move(dt, white) after the game's camera has been set, look(dt, light) right before the picture is drawn, draw(pen) on the flat canvas
import * as T from 'three';
import {X, clamp01, smooth, lerp} from '../view/kit.js';
import {PHONE} from '../view/mat.js';
import {newPerson, loadBand, lightReady} from '../view/people.js';
import {createHall, loadHall} from '../view/hall.js';
import {arrow} from '../view/arrow.js';
import {ownLamp} from '../view/own-lamps.js';
import {H} from '../view/band.js';
const OFF = 'elevenfold-no-opening', WAIT = 8, OUT = 0.25, IN = 0.5; // WAIT: seconds it waits for the band to load; OUT, IN: the short dark moment when it is skipped; OFF: tests set this in localStorage, or the shot takes their first key
const TIME = 29.5, SONG = 256 / 3, BEAT = 1.5, HALL_AT = -36.75; // SONG: seconds into the band's song (its loudest part is at 32 bars: opening/voice.mp3 begins there); HALL_AT: metres, as on every other floor
// Who is taken when and where. at: seconds, on the beats of the song, when the cage hits the ground; in voice.mp3 their instrument stops there (tools: the project's files, band-intro/). up: they stop playing and look up; go: they run, along way: [side, height, depth] in metres from the middle of the hall. first: the cage that Sella opens; on: she runs on, to then, where the second one gets her.
// The song loses them in the order in which it gets them back: the last floor's musician first, Linnea last.
const SCRIPT = {
  9: {at: 6}, 10: {at: 8, up: 4.25}, 11: {at: 9, up: 4.15, go: 4.75, way: [[-0.5, 1.6, -4.7], [-0.5, 0.43, -2.9]]},
  8: {at: 9.75, up: 4.2, go: 4.75, way: [[-3.6, 1.6, -4.4], [-3.5, 0.43, -2.7], [-3.0, 0, 0.1]]}, 6: {at: 10.5, up: 4.3, go: 4.9, way: [[4.6, 0, -0.8], [6.9, 0, 0.5]]},
  7: {at: 11.25, up: 4.25, go: 5, way: [[3.3, 0.43, -2.9], [3.6, 0, -0.6], [4.7, 0, 1.9]]}, 5: {at: 12, up: 4.4, go: 5.4, way: [[-2.6, 0, -0.5], [-0.8, 0, 2.4]]},
  3: {at: 12.5, up: 4.35, go: 5.3, way: [[-2.2, 0.43, -2.7], [-0.6, 0, -0.2], [1.5, 0, 1.4]]}, 4: {at: 13, up: 4.3, go: 6.4, way: [[2.3, 0, -0.6], [3.5, 0, 0.5]]}, 2: {at: 13.5, up: 4.4, go: 6.5, way: [[0.9, 0.43, -3.0], [-0.3, 0, -0.1]]},
  1: {at: 17, up: 4.5, go: 6.9, way: [[-0.9, 0, -0.6], [3.1, 0, 2.4]], first: 14.25, on: 10.2, then: [5.7, 0, 2.7]},
};
for (const m of Object.values(SCRIPT)) { m.at /= BEAT; if (m.first) m.first /= BEAT; }
const ORDER = [9, 10, 11, 8, 6, 7, 5, 3, 4, 2, 1], TAKEN = ORDER.map(n => SCRIPT[n].at), LAST = TAKEN.at(-1), FREED = 10.05; // FREED: Sella's arrow opens Linnea's first cage
const DOWN = 1.15, CLOSE = 0.3, HOLD = ORDER.map(n => n === 1 ? 0.5 : 0.34), FLY = 2.1; // seconds: a light comes down from the castle, its cage falls, stands, and is on its way up
const LIFT = LAST + HOLD.at(-1), CRACK = LIFT + 1.35, RISE = 4.3; // Linnea's cage: pulled up, hit by the last arrow, and at the castle RISE seconds after LIFT
const UP = 13.9, THERE = 15.9, BACK = 16.2; // the camera leaves Sella and the hall, is at the castle, pulls back and down
const FALLS = LIFT + RISE + 0.25, LANDS = 19, GROUND = 19.3, ROAD = 21.4, HOME3 = 26.4, STAY = 27, HOME = 29; // the cracked cage falls back, lands beside the guardian; the camera has come down there, leaves along the road, is close to Sella, leaves her, and stands still over the road
const FAR_UP = 0.9; // how much of its height the far land rises with the camera: the mountains stay on the horizon, or nothing would be there up at the castle
// Where the lamp of each floor stands on the castle: to the side of its middle, and in front of it (measured on castle.glb), from the ground floor up.
const SPOTS = [[-4, 18.6], [1.7, 59.7], [-11.9, 37], [1.9, 42.9], [-5.2, 24.4], [-7.4, 17.3], [1.6, 18.7], [-8.6, 11.8], [-2.4, 12.4], [-2.4, 14.1], [-7.3, 9.9]];
const LINES = [{from: 0.75, to: 3.9, said: 2.3, say: 'They shared their music with the world'}, {from: 6, to: 9.5, said: 2.6, say: 'The castle was afraid, and locked it up'}, {from: 19.4, to: 21.8, said: 1.8, say: 'Its guardian sleeps in the snow'}, {from: 22.1, to: 25.1, said: 2.1, say: 'Build your way there, wall by wall'}, {from: 25.5, to: 26.9, said: 0.9, say: 'Free the band'}, {from: 26.95, to: 29.4, said: 1.9, say: 'Music should be for everyone'}];

const L1 = new T.Vector3(), L2 = new T.Vector3(); let ending = null;
const ease = t => { t = clamp01(t); return t * t * t * (t * (t * 6 - 15) + 10); }, V = new T.Vector3(), M = new T.Matrix4(), Q = new T.Quaternion(), P = new T.Vector3(), Z = new T.Vector3(), C = new T.Color();
// adds light without touching alpha, which holds the outline strength (view.js)
const LIGHTEN = {transparent: true, depthWrite: false, fog: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor};

/* ---------- the cages, the lights they become, and the eleven lamps on the castle ---------- */
const BARS = 9, WIDE = 0.86, HIGH = 2.5, TAIL = 36, DUST = 14;
// On white snow light alone does not show: there the fallen cage gets bars that cover what is behind them.
function solidCage() { const g = new T.Group(), m = new T.MeshBasicMaterial({color: '#5574e6'}); for (let b = 0; b < BARS; b++) { const a = b / BARS * 6.2832, o = new T.Mesh(new T.CylinderGeometry(0.035, 0.035, HIGH, 6), m); o.position.set(Math.sin(a) * WIDE, HIGH / 2, Math.cos(a) * WIDE); if (b === 1) { o.rotation.z = 0.5; o.position.x += 0.3; } /* the cracked one */ g.add(o); } for (const y of [0.03, HIGH]) { const o = new T.Mesh(new T.TorusGeometry(WIDE, 0.045, 6, 40).rotateX(Math.PI / 2), m); o.position.y = y; g.add(o); } g.visible = false; return g; }
function createCages(count) {
  const root = new T.Group(), DUSTY = count * (TAIL + 1), cold = new T.MeshBasicMaterial({color: '#9db8ff', ...LIGHTEN}), many = (g, n) => { const m = new T.InstancedMesh(g, cold, n); m.frustumCulled = false; m.renderOrder = 6; m.setColorAt(0, C.set(0)); root.add(m); return m; };
  const bars = many(new T.CylinderGeometry(0.03, 0.03, 1, 5).translate(0, 0.5, 0), BARS * count), rings = many(new T.TorusGeometry(WIDE, 0.026, 6, 40).rotateX(Math.PI / 2), 3 * count), Y = new T.Vector3(0, 1, 0), A = new T.Vector3();
  const veil = new T.InstancedMesh(new T.CylinderGeometry(WIDE, WIDE, 1, 24, 1, true).translate(0, 0.5, 0), new T.ShaderMaterial({...LIGHTEN, side: T.DoubleSide, vertexShader: 'varying vec2 u;varying float e;varying vec3 k;void main(){u=uv;k=instanceColor;vec4 m=modelViewMatrix*instanceMatrix*vec4(position,1.);e=abs(dot(normalize(normalMatrix*normal),normalize(m.xyz)));gl_Position=projectionMatrix*m;}', fragmentShader: 'varying vec2 u;varying float e;varying vec3 k;void main(){gl_FragColor=vec4(vec3(.32,.46,1.)*k*(.25+.75*pow(1.-u.y,1.5))*(1.-.75*e),1.);}'}), count); veil.frustumCulled = false; veil.renderOrder = 5; veil.setColorAt(0, C.set(0)); root.add(veil);
  // Points of light: for each of them the head and its tail, and the lamp that stays on the castle.
  const n = DUSTY + count * DUST, g = new T.BufferGeometry(), at = new Float32Array(n * 3), how = new Float32Array(n * 4); g.setAttribute('position', new T.BufferAttribute(at, 3)); g.setAttribute('how', new T.BufferAttribute(how, 4)); g.setAttribute('core', new T.BufferAttribute(new Float32Array(n).map((_, i) => +(i < DUSTY && (i % (TAIL + 1) === 0 || i % (TAIL + 1) === TAIL))), 1)); // how: colour, and size as a part of the picture's height
  const lights = new T.Points(g, new T.ShaderMaterial({...LIGHTEN, uniforms: {high: {value: 540}}, vertexShader: 'attribute vec4 how;attribute float core;varying vec3 k;varying float c;uniform float high;void main(){k=how.rgb;c=core;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=how.a*high;if(how.a<=0.)gl_Position=vec4(2.,2.,2.,1.);}', fragmentShader: 'varying vec3 k;varying float c;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;float a=pow(1.-r,3.);gl_FragColor=vec4(k*(a*.7+c*smoothstep(.2,.08,r)*1.6),1.);}'})); lights.frustumCulled = false; lights.renderOrder = 7; root.add(lights);
  const put = (m, i, x, y, z, sx, sy, sz, power) => { m.setMatrixAt(i, M.compose(P.set(x, y, z), Q.identity(), Z.set(sx, sy, sz))); m.setColorAt(i, C.setScalar(power)); };
  const pose3 = (q, x, y, z, r, g, b, size) => { at[q * 3] = x; at[q * 3 + 1] = y; at[q * 3 + 2] = z; how[q * 4] = r; how[q * 4 + 1] = g; how[q * 4 + 2] = b; how[q * 4 + 3] = size; };
  return {root, high: v => { lights.material.uniforms.high.value = v; },
    /** cage i at x, y, z: high 0 to 1 how far it has grown, power its light, size. burst: 0 to 1, how far its bars have flown apart */
    cage(i, x, y, z, high, power, size, turn, burst = 0) {
      const h = Math.max(0.001, HIGH * high * size), light = power * (1 - burst) ** 2;
      for (let b = 0; b < BARS; b++) { const a = b / BARS * 6.2832 + turn, far = WIDE * size + burst * (2.2 + b % 3), k = i * BARS + b; if (!burst) put(bars, k, x + Math.sin(a) * far, y, z + Math.cos(a) * far, size, h, size, power); else { A.set(Math.cos(a), 0, -Math.sin(a)); bars.setMatrixAt(k, M.compose(P.set(x + Math.sin(a) * far, y + burst * (1.4 + b % 4 * 0.5) - burst * burst * 2.6, z + Math.cos(a) * far), Q.setFromAxisAngle(A, burst * (2 + b % 3)), Z.set(size, h * 0.8, size))); bars.setColorAt(k, C.setScalar(light)); } }
      put(rings, i * 3, x, y + 0.03, z, size, size, size, light * 1.2); put(rings, i * 3 + 1, x, y + h, z, size, size, size, light * (high > 0.02 ? 1.2 : 0)); put(veil, i, x, y, z, size, h, size, burst ? 0 : power);
    },
    /** what the blow does to the ground, at: seconds since then: a ring of light that runs outwards, and dust */
    blow(i, x, y, z, at) {
      const k = clamp01(at / 0.7), on = at >= 0 && k < 1; put(rings, i * 3 + 2, x, y + 0.06, z, 1 + 3.4 * (1 - (1 - k) ** 3), 1, 1 + 3.4 * (1 - (1 - k) ** 3), on ? 1.5 * (1 - k) ** 2 : 0);
      for (let d = 0; d < DUST; d++) { const q = DUSTY + i * DUST + d, a = d * 2.4 + i, far = WIDE + (1 - Math.exp(-at * (3 + d % 4))) * (1.1 + d % 5 * 0.35), l = clamp01(1 - at / (0.9 + d % 3 * 0.25)), f = at >= 0 ? l * l * 0.6 : 0; pose3(q, x + Math.sin(a) * far, y + 0.15 + at * (0.5 + d % 4 * 0.3), z + Math.cos(a) * far, 0.75 * f, 0.72 * f, 0.8 * f, f > 0.004 ? 0.07 + 0.1 * clamp01(at * 2) : 0); }
    },
    light(i, j, p, r, g, b, size) { pose3(i * (TAIL + 1) + j, p.x, p.y, p.z, r, g, b, size); },
    done() { for (const m of [bars, rings, veil]) m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; g.attributes.position.needsUpdate = g.attributes.how.needsUpdate = true; },
    end() { root.removeFromParent(); for (const m of [bars, rings, veil]) { m.geometry.dispose(); m.dispose(); } cold.dispose(); veil.material.dispose(); g.dispose(); lights.material.dispose(); },
  };
}
// Playing, running and locked up in the cage: one pose melts into the next. up: 0 to 1, they have stopped and look up at what comes down.
const kept = [];
function pose({play, walk, locked, STEP}, {b, up, runs, way, shut, now}) {
  return f => {
    const home = () => { for (const j of f.joints) { const J = f.J[j.name]; J.position.fromArray(j.at); J.rotation.set(0, 0, 0); J.scale.setScalar(1); } };
    const keep = () => f.joints.forEach((j, i) => { const J = f.J[j.name], o = kept[i] ||= {p: new T.Vector3(), q: new T.Quaternion(), s: new T.Vector3()}; o.p.copy(J.position); o.q.copy(J.quaternion); o.s.copy(J.scale); }), melt = k => f.joints.forEach((j, i) => { const J = f.J[j.name], o = kept[i]; J.position.lerp(o.p, 1 - k); J.quaternion.slerp(o.q, 1 - k); J.scale.lerp(o.s, 1 - k); });
    let any = false; const next = (k, work) => { if (k <= 0) return; if (any && k < 1) keep(); home(); work(); if (any && k < 1) melt(k); any = true; };
    if (runs < 1 && shut < 1) next(1, () => { play(f.J, b, H); if (up) { f.J.head.rotation.x -= 0.5 * up; f.J.chest.rotation.x -= 0.1 * up; f.J.chest.rotation.y += 0.05 * up * Math.sin(now * 31 + b); } });
    if (shut < 1) next(runs, () => walk(f.J, way / STEP, H)); next(shut, () => locked(f.J, now * BEAT * 0.5, H));
    if (f.J.flame) { const w = Math.sin(now * 4.7 + b) * 0.5 + Math.sin(now * 11 + 1) * 0.3; f.J.flame.scale.set(1 + w * 0.05, 1 + w * 0.12, 1 + w * 0.05).multiplyScalar(Math.max(0.001, 1 - shut)); f.J.flame.rotation.z = w * 0.07; }
  };
}
// Where somebody is on their way: points, metres gone. Gives the place, the direction, and how long the way is.
const spot = {x: 0, y: 0, z: 0, yaw: 0};
const long = w => { let l = 0; for (let i = 1; i < w.length; i++) l += Math.hypot(w[i][0] - w[i - 1][0], w[i][2] - w[i - 1][2]); return l; };
function along(w, gone, out = spot) {
  let i = 1, l = 0; for (; ; i++) { l = Math.hypot(w[i][0] - w[i - 1][0], w[i][2] - w[i - 1][2]); if (gone <= l || i === w.length - 1) break; gone -= l; }
  const k = clamp01(gone / Math.max(l, 0.01)), a = w[i - 1], c = w[i], drop = a[1] - c[1]; out.x = lerp(a[0], c[0], k); out.z = lerp(a[2], c[2], k);
  out.y = lerp(a[1], c[1], drop > 0.2 ? smooth(0.55, 1, k) ** 1.5 : k) + (drop > 0.2 ? 0.45 * Math.sin(Math.PI * smooth(0.4, 1, k)) : 0); // a jump down from step to step
  out.yaw = Math.atan2(c[0] - a[0], c[2] - a[2]); return out;
}

/* ---------- the camera ---------- */
// end: the game's own camera {from, at, fov}; c: where the castle stands. Gives where the eye is, which way it looks (a unit vector) and its lens.
const HITS = [...TAKEN, SCRIPT[1].first]; const way = {at: new T.Vector3(), to: new T.Vector3(), fov: 40, base: 0, own: 0};
// The camera in front of the hall: seconds, where it is, what it looks at (metres from the middle of the hall), lens. A smooth curve goes through all of them.
const KEYS = [
  [0, -0.5, 2.05, 1.0, -1.6, 1.55, -4, 38], [3.4, 0.2, 2.5, 7.6, 0, 2.6, -4, 38], [5.2, 0.9, 2.7, 9.6, 0.6, 2.9, -4, 40], [7.4, 2.9, 2.5, 11.4, 2.3, 2.3, -2, 41],
  [9.4, 5, 2.2, 11.2, 4.6, 1.9, 0, 41], [10.6, 5.6, 2, 10.4, 5.5, 1.7, 0.8, 40], [11.4, 6.1, 2, 10.4, 6.1, 1.8, 1, 40], [12.4, 6.2, 2, 11, 6.1, 3.1, 0, 42], [13.3, 6, 1.9, 11.4, 5.9, 3, -1, 42], [UP + 0.6, 5.4, 2.4, 12.4, 5.3, 4, -4, 42],
]; const LANE = Array(7).fill(0);
function lane(t) {
  let i = 0; while (i < KEYS.length - 2 && t > KEYS[i + 1][0]) i++; const a = KEYS[i], b = KEYS[i + 1], d = b[0] - a[0], u = clamp01((t - a[0]) / d), o = KEYS[i - 1], n = KEYS[i + 2];
  for (let k = 1; k < 8; k++) { const m = o ? (b[k] - o[k]) / (b[0] - o[0]) : 0, q = n ? (n[k] - a[k]) / (n[0] - a[0]) : 0, u2 = u * u, u3 = u2 * u; LANE[k - 1] = (2 * u3 - 3 * u2 + 1) * a[k] + (u3 - 2 * u2 + u) * d * m + (3 * u2 - 2 * u3) * b[k] + (u3 - u2) * d * q; }
  return LANE;
}
const D1 = new T.Vector3(), D2 = new T.Vector3(), E1 = new T.Vector3(), E2 = new T.Vector3(), E3 = new T.Vector3(), E4 = new T.Vector3();
function camera3(t, end, c, boss) { // the ways to the guardian and along the road are Astra's, from the opening shot before this one
  const near = E1.set(c.x - 29, c.y + 12, c.z + 322);
  if (t < BACK) {
    const [x, y, z, ax, ay, az, fov] = lane(t), u = clamp01((t - UP) / (THERE - UP)), go = ease(u); // along with what happens, then up and after the last light
    let shake = 0; for (const h of HITS) if (t > h) shake += Math.exp(-(t - h) * 7); shake = Math.min(shake, 1.3) * 0.035 * (1 - go); // every blow is felt in the ground
    way.at.set(HALL_AT + x, y + shake * Math.sin(t * 71), z); D1.set(HALL_AT + ax, ay + shake * Math.sin(t * 57 + 1), az).sub(way.at).normalize();
    if (go > 0) { const rise = 1 - (1 - go) ** 2.2; D2.set(c.x - near.x, c.y + 19 - near.y, c.z - near.z).normalize(); way.at.set(lerp(way.at.x, near.x, go), lerp(way.at.y, near.y, rise) + 10 * Math.sin(Math.PI * Math.min(1, u * 1.15)) * (1 - go), lerp(way.at.z, near.z, go)); D1.lerp(D2, ease(u * 1.2)).normalize(); }
    way.to.copy(D1); way.fov = lerp(fov, 26, go); way.base = lerp(way.at.x, boss, ease((u - 0.5) * 2)); way.own = 0; return way;
  }
  // the guardian: E1 the eye, D1 where it looks
  const since = Math.max(0, t - GROUND), drift = since * ease(since / 1.2); D2.set(c.x - near.x, c.y + 19 - near.y, c.z - near.z).normalize(); const gx = boss - 6.6 - drift * 0.8, gy = 3.6 - drift * 0.1, gz = 28 - drift * 1.7; D1.set(1.2, 1.4 - drift * 0.3, -28).normalize(); way.fov = 33;
  if (t < ROAD) { const rest = pull(clamp01((t - BACK) / (GROUND - BACK))); way.at.set(lerp(gx, near.x, rest), lerp(gy, near.y, rest ** 0.62), lerp(gz, near.z, rest)); way.to.copy(D1).lerp(D2, smooth(0, 0.55, rest ** 0.5)).normalize(); way.fov = lerp(33, 26, rest ** 0.7); way.base = boss; way.own = 0; return way; }
  const r = along3(clamp01((t - ROAD) / (HOME3 - ROAD))), far = 1 - r, wide = 4 * r * far, k = smooth(ROAD, ROAD + 1.5, t), a = end.at, f = end.from;
  E2.set(lerp(boss - 5.5, f.x, r), lerp(6.6, f.y, r) + 2.4 * wide, lerp(26, f.z, r) + 7 * wide); E3.set(lerp(boss - 6.5, a.x, r), lerp(5.6, a.y, r) + 1.2 * wide, lerp(0, a.z, r)).sub(E2).normalize(); way.at.set(gx, gy, gz).lerp(E2, k); way.to.copy(D1).lerp(E3, k).normalize(); way.fov = lerp(33, lerp(34, end.fov, r) + 6 * wide, k); way.own = r; way.base = lerp(boss, f.x, r);
  // close to Sella: the game's own view, only nearer and a little further up, so that the castle stays in the same corner
  const close = ease((t - HOME3 + 2) / 2) * (1 - ease((t - STAY) / (HOME - STAY))); if (close > 0) { D1.copy(a).sub(f); const long = D1.length(); D1.divideScalar(long); D1.y += 0.035; D1.normalize(); E4.set(end.her.x + 1.7, 2.35, end.her.z).addScaledVector(D1, -long * 0.46); way.at.lerp(E4, close); way.to.lerp(D1, close).normalize(); }
  return way;
}
// along the road, 0 to 1: gathers speed softly, cruises, and slows down again
const along3 = u => { const e = 0.24, n = Math.min(u, 1 - u), v = n / e, d = (n < e ? e * v * v * v * (1 - 0.5 * v) : n - e / 2) / (1 - e); return u <= 0.5 ? d : 1 - d; };
// 1 to 0: starts softly, is fast, and settles for a long time
const pull = u => { const v = u < 0.16 ? u * u / 0.32 : u - 0.08, k = v / 0.92; return (1 - k) ** 3.2; };

export function createOpening({camera, W, sky, focus, still, scene, renderer, her, loaded}) {
  let on = false, t = 0, wait = 0, ready = false, veil = 0, leaving = false, castle = null, day = null, view = null, said = false, coming = null, set = null, now = 0;
  const off = () => { try { return !!localStorage.getItem(OFF); } catch { return false; } }, ELEVEN = ORDER;
  const rocks = () => W.marks.filter(m => m.x < HALL_AT + 14 && m.x > HALL_AT - 16);
  // From the script: where the musician runs, how fast, and where the cage gets them
  function plan(m) {
    const s = m.do = SCRIPT[m.n], here = w => [HALL_AT + w[0], w[1], w[2]], seat = [m.seat.x, m.seat.y, m.seat.z]; m.way = s.way ? [seat, ...s.way.map(here)] : null; m.long = m.way ? long(m.way) : 0; m.caught = m.way ? m.way.at(-1) : seat;
    if (s.first) { m.once = m.caught; m.then = [m.caught, here(s.then)]; m.caught = m.then[1]; } return m;
  }
  async function fetchAll() {
    await loaded.catch(() => {}); await lightReady(); const [, all] = await Promise.all([loadHall(), loadBand()]); if (!all) throw Error('no band in this build');
    const root = new T.Group(), hall = createHall({scene, still, at: HALL_AT, players: ELEVEN}), cages = createCages(ELEVEN.length + 1); hall.first(); root.visible = hall.root.visible = false; root.add(cages.root); scene.add(root);
    const band = []; for (const n of ELEVEN) { const a = newPerson(`mate-${n}`, false, true); a.root.visible = false; if (PHONE) thin(a.root); scene.add(a.root); band.push(plan({n, a, how: all[n], seat: hall.seat(n)})); await new Promise(ok => setTimeout(ok, 0)); }
    const shot = arrow(), cold = ownLamp('#8fb0ff', 16); shot.scale.setScalar(1.25); shot.userData.trail(1); shot.visible = false; const solid = solidCage(); root.add(shot, cold, solid); set = {root, hall, cages, band, shot, cold, solid}; ready = true;
  }
  // From up there the castle hangs in front of the mountains, although it is further away: the sky and they are drawn first and hide nothing.
  let back = false; const behind = on => { if (on === back) return; back = on; sky.renderOrder = on ? -30 : 10; for (const m of W.farMats) m.depthWrite = !on; W.far.traverse(o => { if (o.isMesh) o.renderOrder = on ? -20 : 0; }); };
  function away() { behind(false); W.far.visible = true; if (!set) return; set.root.visible = set.hall.root.visible = false; set.hall.update(0, 0, {show: false}); set.cold.intensity = 0; for (const m of set.band) m.a.root.visible = false; for (const m of rocks()) m.g.visible = true; if (PHONE) free(); }
  // phones: eleven people 50 points high need no drawn line round each part, a quarter of all triangles in front of the hall
  const thin = root => { const lines = []; root.traverse(o => { if (o.isMesh && o.material.type === 'MeshBasicMaterial') lines.push(o); }); for (const o of lines) o.removeFromParent(); };
  // phones: the graphics chip forgets the band and the hall again; whoever starts another new game waits a moment for them
  const free = () => { for (const r of [set.hall.root, ...set.band.map(m => m.a.root)]) r.traverse(o => { if (!o.isMesh) return; o.geometry.dispose(); if (o.isSkinnedMesh) o.material.map?.dispose(); }); };
  const path = (m, i, q, out) => { // the way of one light, q: 0 to 1, from the seat out of the hall and over the trees to its floor of the castle
    const s = {x: m.caught[0], y: m.caught[1], z: m.caught[2]}, e = castle.at, k = m.n - 1, a = 1 - q, x3 = e.x + SPOTS[k][0], y3 = e.y - 34 + k * 9.4, z3 = e.z + SPOTS[k][1] + 1.5;
    return out.set(a * a * a * s.x + 3 * a * a * q * (s.x * 1.02 + 1.5) + 3 * a * q * q * (s.x + 40) + q * q * q * x3, a * a * a * (s.y + 1.2) + 3 * a * a * q * 17 + 3 * a * q * q * (e.y * 0.9) + q * q * q * y3, a * a * a * s.z + 3 * a * a * q * 6 + 3 * a * q * q * -260 + q * q * q * z3);
  };
  // Linnea's cage, the last one: it rises over Sella, flies ahead of the camera and shows it the way, cannot get into the castle, and falls down to the guardian. at: a time of the shot
  const G3 = new T.Vector3(), bossX = () => X(boss.x), landing = () => G3.set(bossX() - 9.7, 0, 2.6); // in the game she waits left of the guardian, about nine metres
  const below = out => out.set(castle.at.x - 17, castle.at.y - 27, castle.at.z + 40); // as far as it gets: just under the castle's gate
  const flight = (m, i, at, end, out) => {
    const q = clamp01((at - LIFT) / RISE); path(m, i, q ** 1.75, out); if (at > FALLS) { const u = clamp01((at - FALLS) / (LANDS - CLOSE - FALLS)) ** 1.35, a = 1 - u, g = landing(); below(L1); return out.set(a * a * L1.x + 2 * a * u * (g.x - 14) + u * u * g.x, a * a * L1.y + 2 * a * u * (L1.y * 0.8) + u * u * 15, a * a * L1.z + 2 * a * u * -150 + u * u * g.z); }
    const k = smooth(UP - 0.15, UP + 0.45, at); if (!k) return out;
    const s = clamp01((at - UP + 0.15) / (LIFT + RISE - UP + 0.15)), v = camera3(Math.min(at, BACK - 0.01), end, castle.at, bossX()), goal = below(L1).sub(v.at), far = goal.length(), w = s * s * (3 - 2 * s);
    L2.copy(v.to); L2.y -= 0.1 + 0.1 * Math.sin(at * 3.1); L2.x += 0.1 * Math.sin(at * 4.3 + 1); L2.normalize().lerp(goal.divideScalar(far), w).normalize().multiplyScalar(11 * (far / 11) ** w).add(v.at); return out.lerp(L2, k);
  };
  // One of the band at this moment: where, which way they look, how much they run, how far the cage has them. first: the cage that Sella opens again
  const at3 = {x: 0, y: 0, z: 0, yaw: 0, up: 0, runs: 0, way: 0, shut: 0, beat: 0};
  function where(m, i) {
    const d = m.do, at = TAKEN[i], o = at3, seat = m.seat, stop = d.up ?? at; o.x = seat.x; o.y = seat.y; o.z = seat.z; o.yaw = seat.turn; o.runs = o.way = 0; o.up = smooth(stop, stop + 0.25, t); o.beat = (SONG + Math.min(t, stop + 0.1)) * BEAT; o.shut = ease((t - at + 0.03) / 0.3);
    if (!d.way) { if (d.up) o.shut = Math.max(o.shut, 0.55 * smooth(stop + 0.35, stop + 0.8, t)); return o; } // too late to run: she ducks
    const run = (w, l, from, to) => { const k = clamp01((t - from) / (to - from)), gone = l * (k - 0.06 * Math.sin(Math.PI * 2 * k) / Math.PI), p = along(w, gone); o.x = p.x; o.y = p.y; o.z = p.z; const y = p.yaw; along(w, Math.min(l, gone + 0.5)); o.yaw = lerp(o.yaw, (y + spot.yaw) / 2, smooth(from - 0.1, from + 0.25, t)); o.way = gone; };
    const end = d.first || at; if (t > d.go - 0.1) { run(m.way, m.long, d.go, end); o.runs = smooth(d.go - 0.1, d.go + 0.2, t); }
    if (d.first) { o.shut = Math.max(o.shut, ease((t - d.first + 0.03) / 0.3) * (1 - ease((t - FREED - 0.05) / 0.35))); if (t > d.on - 0.1) { run(m.then, long(m.then), d.on, at); o.yaw = lerp(m.last ?? o.yaw, o.yaw, smooth(d.on - 0.1, d.on + 0.15, t)); } else m.last = o.yaw; }
    return o;
  }
  const drops = i => ELEVEN[i] === 1 && t < FREED + 0.7 ? SCRIPT[1].first : TAKEN[i], CP = new T.Vector3(), CC = new T.Vector3();
  function stage(dt, light) {
    const {hall, cages, band, cold} = set, b = (SONG + t) * BEAT, here = Array(12).fill(0), night = smooth(0.35, 1, clockLight), shown = t < THERE, near = Math.min(1, 340 / camera.position.distanceTo(castle.at)) /* their lamps grow with the castle */; cages.high(renderer.domElement.height); let blow = 0; cold.intensity = 0;
    for (const [i, m] of band.entries()) {
      const hers = m.n === 1, down = hers && t > LANDS - CLOSE, at = TAKEN[i], o = where(m, i), q = clamp01((t - at - HOLD[i]) / (hers ? RISE : FLY)), small = down ? 0 : hers ? smooth(0.42, 0.62, q) : smooth(0.04, 0.36, q), a = m.a; here[m.n - 1] = 1 - Math.max(o.up, o.shut);
      if (down) { const g = landing(), f = clamp01((t - LANDS + CLOSE) / CLOSE); o.x = g.x; o.y = 15 * (1 - f * f); o.z = g.z; o.yaw = 0.35; } else if (q > 0) { if (hers) flight(m, i, t, ending, V); else path(m, i, q ** 2.1, V); o.x = V.x; o.y = V.y - 1.2; o.z = V.z; } const {x, y, z} = o, size = 1 - small, seen = (shown || down) && size > 0.02;
      const hit = down ? LANDS : drops(i), since = t - hit, flash = since > 0 ? Math.exp(-since * 6) : 0; a.root.visible = seen;
      if (seen) { a.root.position.set(x, y + small * 1.2, z); a.root.scale.setScalar(size); a.update(dt, {time: now, wind: 1 + o.runs + small * 3, pose: pose(m.how, {b: o.beat, up: o.up * (1 - o.runs), runs: o.runs, way: o.way, shut: o.shut, now})}); a.root.rotation.y = o.yaw + small * 2.4; a.flash.w = 0.8 * flash + small * 1.2; a.lit(camera, renderer, P.set(x, y + 0.9, z), light); }
      // the cage: it falls out of the sky with its whole weight, stands, and is pulled up
      const c = down ? [x, 0, z] : hit === at ? m.caught : m.once, fall = down ? 1 : clamp01((since + CLOSE) / CLOSE), burst = hit === at || down ? 0 : clamp01((t - FREED) / 0.6), over = 15 * (1 - fall * fall), up = q > 0 || down, cx = up ? x : c[0], cz = up ? z : c[2], cy = up ? y + small * 1.2 : c[1] + over;
      if (hers) { set.solid.visible = down; if (down) { set.solid.position.set(x, y, z); set.solid.rotation.y = 0.3; } } const ill = hers && t > CRACK ? 0.72 + 0.28 * Math.sin(t * 47) * Math.sin(t * 13) : 1; // cracked: its light trembles
      cages.cage(i, cx, cy, cz, 1, seen && fall > 0 && burst < 1 ? ill * (0.6 + 1.7 * flash + small * 0.5 + (burst ? 1.2 : 0)) : 0, Math.max(0.02, size), now * (0.2 + small * 3) * (down ? 0 : 1) + i, burst); cages.blow(i, c[0], c[1], c[2], shown || down ? since : -1);
      const lit = seen && fall > 0 ? Math.max(flash * 1.6, 0.5 * fall * (since < 0 ? 1 : 0)) : 0; if (lit > blow) { blow = lit; cold.position.set(c[0], c[1] + 1.6, c[2] + 0.9); cold.color.set('#8fb0ff'); }
      if (burst && burst < 1 && 1.6 * (1 - burst) > blow) { blow = 1.6 * (1 - burst); cold.position.set(c[0], 1.5, c[2] + 0.9); cold.color.set('#ffb070'); }
      const bright = smooth(0.03, 0.3, q), there = smooth(0.94, 1, q), arrive = q >= 1 ? Math.exp(-(t - at - HOLD[i] - FLY) * 3) : 0;
      if (since < 0 && !down) { // before it falls: a cold light comes down from where the castle is
        const e = castle.at, dive = tt => { const k = clamp01((tt - hit + CLOSE + DOWN) / DOWN), f = 1 - (1 - k) ** 1.6; return CP.set(lerp(c[0] + (e.x - c[0]) * 0.12 + 9, c[0], f), lerp(46, c[1] + 15, f), lerp(-46, c[2], f)); }, f0 = smooth(hit - CLOSE - DOWN, hit - CLOSE - DOWN + 0.3, t);
        for (let j = 0; j < TAIL; j++) { const u = t - j * 0.012, p = u > hit - CLOSE ? CP.set(c[0], c[1] + 1.2 + 15 * (1 - clamp01((u - hit + CLOSE) / CLOSE) ** 2), c[2]) : dive(u), f = (1 - j / TAIL) ** 1.6 * f0; cages.light(i, j, p, 0.5 * f, 0.68 * f, 1.25 * f, shown && f > 0.004 ? 0.085 * (1 - 0.6 * j / TAIL) : 0); }
      } else if (hers) { // her light trembles, and pales once it has fallen
        const on = smooth(0.3, 0.5, q) * (1 - smooth(LANDS, LANDS + 0.4, t)), step = t > FALLS ? 0.011 : 0.0017;
        for (let j = 0; j < TAIL; j++) { const u = t - j * step, p = u > LANDS - CLOSE ? V.copy(landing()).setY(1.2 + 15 * (1 - clamp01((u - LANDS + CLOSE) / CLOSE) ** 2)) : flight(m, i, u, ending, V), f = (1 - j / TAIL) ** 1.6 * on * ill; cages.light(i, j, p, 1.15 * f, 0.86 * f, 0.55 * f, f > 0.004 ? 0.06 * (1.3 - 0.6 * j / TAIL) : 0); }
      } else for (let j = 0; j < TAIL; j++) { const p = path(m, i, clamp01((t - j * 0.014 - at - HOLD[i]) / FLY) ** 2.1, V), f = (1 - j / TAIL) ** 1.6 * bright * (1 - there); cages.light(i, j, p, 1.15 * f, 0.82 * f, 0.42 * f, f > 0.004 ? (0.075 - 0.045 * q) * (1 - 0.55 * j / TAIL) : 0); }
      const glow = hers ? 0 : there * (0.55 + 0.45 * night) * (1 - smooth(BACK + 1.6, BACK + 3.2, t)) + arrive * 1.5; path(m, i, 1, V); cages.light(i, TAIL, V, 1.2 * glow, 0.85 * glow, 0.45 * glow, glow > 0.01 ? (0.05 + 0.08 * arrive) * near : 0); // the lamp that stays on their floor
    }
    // Sella's arrows: the first opens the cage, the last cracks it when it is already up there
    const last = band.length - 1, one = t < 11, to = one ? L1.fromArray(band[last].once).setY(1.2) : flight(band[last], last, CRACK, ending, L1), shot = set.shot, k = (t - (one ? SHOT : LATE)) / 0.16; shot.visible = k >= 0 && k <= 1; if (shot.visible) { V.set(HALL_AT + (one ? SHE.x - 0.9 : 5.95), one ? 1.45 : 1.9, one ? SHE.z : 2.65); shot.position.copy(V).lerp(to, k); shot.lookAt(P.copy(to).sub(V).multiplyScalar(9).add(V)); }
    const bang = clamp01((t - CRACK) / 0.7); cages.cage(last + 1, to.x, to.y - 1.2, to.z, 0.7, bang > 0 && bang < 1 && !one ? 1.8 : 0, 1, 1, bang); cages.blow(last + 1, 0, 0, 0, -1); if (bang > 0 && bang < 0.4) { blow = Math.max(blow, 1.5 * (1 - bang * 2.5)); cold.position.copy(to); cold.color.set('#ffb070'); }
    cold.intensity = 46 * blow; cages.done(); hall.update(dt, now, {show: shown, dark: smooth(0.4, 1.2, clockLight) * (1 - 0.72 * smooth(TAKEN[1], LAST, t)), lod: 0, beat: b, open: 1 - 0.6 * smooth(TAKEN[4], LAST + 1, t), here});
  }
  // Sella: she comes running, shoots Linnea's cage open, runs to her, jumps after the second one and shoots once more. [seconds, side, depth] from the middle of the hall
  const SHE = {x: 8.9, z: 2.9}, SHOT = FREED - 0.16, LATE = CRACK - 0.16, RUN = [[7.5, 14, 3.3], [9, SHE.x, SHE.z], [10.3, SHE.x, SHE.z], [LAST + 0.06, 6.95, 2.75], [LIFT + 0.02, 6.9, 2.7], [LIFT + 0.62, 6, 2.65]], JUMP = RUN[4][0], JUMPS = 0.6;
  function acts(a, dt) {
    let i = 0; while (i < RUN.length - 2 && t > RUN[i + 1][0]) i++; const p = RUN[i], q = RUN[i + 1], k = clamp01((t - p[0]) / (q[0] - p[0])), x = lerp(p[1], q[1], k), z = lerp(p[2], q[2], k), speed = k > 0 && k < 1 ? Math.hypot(q[1] - p[1], q[2] - p[2]) / (q[0] - p[0]) : 0;
    const j = (t - JUMP) / JUMPS, air = j > 0 && j < 1, one = t < 11, shot = one ? SHOT : LATE, aim = t > shot - 0.72 && t < shot + 0.34, drawn = clamp01((t - shot + 0.64) / 0.5), stood = t - JUMP - JUMPS; let ran = 0; for (let n = 1; n <= i + 1; n++) ran += Math.hypot(RUN[n][1] - RUN[n - 1][1], RUN[n][2] - RUN[n - 1][2]) * (n > i ? k : 1) * 48;
    a.root.position.set(HALL_AT + x, air ? 4 * 1.25 * j * (1 - j) : 0, z);
    a.update(dt, {mode: air ? 'air' : t > LAST + 0.06 && t < JUMP ? 'catch' : speed > 0.9 ? 'run' : 'stand', run: ran, speed: Math.max(speed * 48, 1), vy: air ? (1 - 2 * j) * 380 : 0, flip: 0, aim: aim ? one ? [-1, 0.02] : [0.25, -1] : null, drawn: aim ? t < shot ? drawn : 0.05 : 0, face: one || t < JUMP + 0.3 ? -1 : 1, time: now, yaw: t > shot + 0.34 && !one ? 2.75 : undefined});
  }
  let clockLight = 0, wasDark = false;
  const it = {
    calm: 0, // since when the castle floats: it stands still during the shot, and then starts softly from there
    voice: null, // {play(from), stop()}, given by main.js: the band's song, how it loses them, and the storyteller
    get on() { return on; }, get time() { return t; }, set time(v) { t = v; } /* for the tests */, TIME,
    /** how loud the level's own song may be meanwhile: it comes with the day */
    get song() { return on ? smooth(HOME3 - 2, HOME, t) : 1; },
    wanted: () => !still && !off(),
    /** the hall and the band, fetched while the title screen is open. Gives a promise */
    bring() { return coming ||= fetchAll().catch(e => { coming = null; throw e; }); },
    start() { on = true; t = wait = veil = 0; leaving = said = false; castle = view = null; it.bring().catch(e => { console.warn('No opening', e); wait = WAIT + 1; }); day = {part: clock.part, t: clock.t, time: stats.time, light: clock.light}; it.calm = performance.now(); document.documentElement.dataset.film = '1'; },
    stop() { if (!on) return; on = false; it.voice?.stop(); away(); it.calm = performance.now(); if (window.views) window.views.fresh = true; delete document.documentElement.dataset.film; },
    skip() { if (on && !leaving && t + wait > 0.4) { leaving = true; it.voice?.stop(); } },
    // The game's camera has just been set for Sella. For the land, light and lines it now stands beside the place we fly over.
    move(dt, white) {
      if (!on) { if (!leaving) veil = Math.max(0, veil - dt / IN); return; } if (state !== 'play') return it.stop();
      dt = Math.min(dt, 0.1); clock.part = day.part; clock.t = day.t; stats.time = day.time; it.calm = performance.now(); now = t;
      if (leaving) { veil = Math.min(1, veil + dt / OUT); if (veil === 1) { leaving = false; return it.stop(); } } else if (veil) veil = Math.max(0, veil - dt / IN);
      if (!ready && !t) { wait += dt; if (wait > WAIT) leaving = true; } // the band isn't here yet; if it doesn't come, the game begins without the shot
      else if (white < 0.75 && !leaving) { if (!t && wait) veil = 1; t += dt; if (!said) { said = true; it.voice?.play(t); } }
      if (t >= TIME) return it.stop(); if (!ready) return;
      const c = W.castle, first = !castle, end = ending = {from: camera.position.clone(), at: focus.clone(), fov: camera.fov, her: focus.clone()}; castle ||= {at: c.position.clone(), turn: c.rotation.y, haze: c.userData.hazeAmount.value};
      const own = {at: c.position.clone(), turn: c.rotation.y, haze: c.userData.hazeAmount.value}, v = camera3(t, end, castle.at, X(boss.x)), lens = Math.min(Math.max(1, 1.6 / camera.aspect), 1.7), wide = f => 2 * Math.atan(Math.tan(f * Math.PI / 360) * lens) * 180 / Math.PI, k = smooth(ROAD, HOME3, t);
      view = {at: v.at.clone(), to: v.to.clone(), fov: lerp(wide(v.fov), v.fov, v.own), haze: lerp(lerp(castle.haze, 0.05, smooth(UP, THERE, t)), own.haze, k), castle: castle.at.clone().lerp(own.at, k), turn: lerp(castle.turn, own.turn, k)};
      camera.position.x += v.base - focus.x; focus.x = v.base; camera.updateMatrixWorld();
      // The night is only in the picture: look() gives the clock back before the level takes its next step.
      clockLight = t < THERE ? 2 - 0.75 * (1 - smooth(2.6, 4.4, t)) : 2 - 1.15 * smooth(THERE + 0.3, GROUND - 1, t) - 0.85 * smooth(LANDS + 0.9, ROAD + 0.4, t) /* the cage of light still shines on the snow */; clock.light = clockLight; const dark = clockLight > 0.9; if (dark) { clock.part = 'night'; clock.t = 34; } if ((first || dark !== wasDark) && window.views) window.views.fresh = true; wasDark = dark; // the sun comes up where it rises, and doesn't cross the sky first
    },
    /** she moves as the shot wants it, not as the game does. Gives false once the game has her again */
    leads(a, dt) { if (!on || !view || t >= THERE) return false; acts(a, dt); return true; },
    look(dt, light) {
      if (!on || !view) return; clock.part = day.part; clock.t = day.t; clock.light = day.light; const c = W.castle; camera.fov = view.fov; camera.position.copy(view.at); camera.lookAt(V.copy(view.at).add(view.to)); camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
      c.visible = true; c.position.copy(view.castle); c.rotation.y = view.turn; c.userData.hazeAmount.value = view.haze; c.userData.relod(PHONE ? 1 : 0); W.far.visible = !(PHONE && t < UP - 0.1) /* behind the trees */; W.graze(focus.x, 99, 99); behind(t > UP && t < BACK + 0.72 * (GROUND - BACK)); W.far.position.set(camera.position.x * 0.9, Math.max(0, view.at.y - 9) * FAR_UP, camera.position.z * 0.9 - 8); if (!set) return;
      const there = t < THERE; for (const m of rocks()) if (there) m.g.visible = false; set.root.visible = true; stage(dt, light);
      if (!there) { const a = her(); if (a) a.root.rotation.y = lerp(a.root.rotation.y, Math.PI - 0.55, 1 - ease((t - STAY + 0.4) / 1.3)); } // she looks up at the castle, and then turns round to begin
    },
    draw({g}) {
      const w = g.canvas.width, h = g.canvas.height, dark = Math.max(veil, on && !t && wait ? clamp01(wait * 2) : 0); if (!on && !dark) return; g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
      if (on && t) { g.globalAlpha = 1 - veil; words(g, w, h, t); g.globalAlpha = 1; } if (dark) { g.fillStyle = `rgba(12,24,34,${dark})`; g.fillRect(0, 0, w, h); }
      if (on && !t && wait && !leaving) { g.globalAlpha = dark; g.fillStyle = '#fff6dc'; g.textAlign = 'center'; g.font = `600 ${Math.min(h * 0.05, w * 0.045)}px Cinzel, Georgia, serif`; g.fillText('Growing the garden', w / 2, h * 0.52); } g.restore();
    },
  };
  return it;
}

/* ---------- the words, in the letters of the game's own "Day" title: Cinzel, ivory, thin gold lines with a small diamond ---------- */
const soft = v => { v = clamp01(v); return v * v * (3 - 2 * v); };
function words(g, w, h, t) {
  const s = LINES.find(o => t >= o.from && t < o.to); if (!s) return;
  const small = Math.min(1, w / h / 1.45), z = h * 0.056 * small, y = h * 0.865, at = t - s.from, out = soft((s.to - t) / 0.45);
  // a little shade below, so that ivory letters stand out by day too
  const shade = soft(at / 0.6) * out, l = g.createLinearGradient(0, h * 0.62, 0, h); l.addColorStop(0, 'rgba(12,24,34,0)'); l.addColorStop(1, `rgba(12,24,34,${0.62 * shade})`); g.fillStyle = l; g.fillRect(0, h * 0.62, w, h * 0.38);
  g.save(); g.font = `600 ${z}px Cinzel, Georgia, serif`; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; if ('letterSpacing' in g) g.letterSpacing = `${(z * 0.035).toFixed(2)}px`;
  const wide = g.measureText(s.say).width, left = (w - wide) / 2, n = s.say.length;
  for (let i = 0; i < n; i++) { // every letter fades in when the voice gets there
    const a = soft((at - s.said * 0.86 * i / n) / 0.5) * out; if (a <= 0 || s.say[i] === ' ') continue;
    const x = left + g.measureText(s.say.slice(0, i + 1)).width - g.measureText(s.say[i]).width, up = (1 - soft((at - s.said * 0.86 * i / n) / 0.5)) * z * 0.12;
    g.globalAlpha = a; g.lineWidth = z * 0.13; g.strokeStyle = 'rgba(12,24,34,.5)'; g.strokeText(s.say[i], x, y + up); g.fillStyle = '#fff6dc'; g.fillText(s.say[i], x, y + up);
  }
  const far = z * 2.3 * soft(at / 1.5), gap = wide / 2 + z * 0.75, m = y - z * 0.33; g.globalAlpha = soft(at / 0.6) * out;
  for (const d of [-1, 1]) {
    const x = w / 2 + d * gap; g.beginPath(); g.moveTo(x, m); g.lineTo(x + d * far, m); g.strokeStyle = 'rgba(12,24,34,.45)'; g.lineWidth = z * 0.09; g.stroke(); g.strokeStyle = '#f3d58a'; g.lineWidth = z * 0.04; g.stroke();
    g.save(); g.translate(x, m); g.rotate(Math.PI / 4); g.fillStyle = '#f3d58a'; g.fillRect(-z * 0.075, -z * 0.075, z * 0.15, z * 0.15); g.restore();
  }
  g.restore();
}
