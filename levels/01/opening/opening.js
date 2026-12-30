// The opening of the game (Arnaud, 28 December 2026: the story of the trailer, "coherent with the game", "smooth travelling camera", "use the philarmoney back to ground floor so band vanish from it"; of the first version, where the cages closed quietly: "not enough happen"; then the five lines, "one of them is actually going to the ground floor too, so maybe make it obvious", "mix the new intro with the old one", at most 30 seconds; and at last "why the guitarist going to castle and then come back", "sella should only shoot 1 arrow", "reduce script duration a bit"). One shot without a cut in the real level:
// in the evening the band plays in The Shell, first of all Linnea with her guitar. Cold lights come down and slam cages of light over them, on the beats of their song. They jump up and run. Ten are pulled up to the castle. Linnea is the last one: Sella's only arrow cracks her cage while it rises.
// Who sends the cages: the last boss, the glass dragon of level 12, as a dark shape (Arnaud, 29 December, 12:38 UTC: "mayvbe instead of teh castle locked them up we could show the last boss wdyt?", and their pick, "A dragon wanted it for itself"). It sweeps past the band, the cages come from it, and it flies home to the castle with the ten.
// So it never gets to the castle. The camera stays with it, in one curve without coming closer or going away (Arnaud, 29 December, 01:39 UTC: "zoom/dezoom" there was "not really natural"): up over the clouds, while the ten lights fly to the castle far behind, and down with it to the sleeping guardian at the far end of the ground floor, where the player finds Linnea. The night turns into morning on the way.
// Then the way leads back along the road to Sella. It ends exactly where the game's own camera is, on any screen.
// Each time the player starts a new game from the title screen (Arnaud, 26 December 2026: "i would like to play the intro again when you manually start a new game"), not on Continue and not on another try after dying; any key, click or button skips it. Nerys is not in it: her place is empty, and nothing says why.
// The Shell is the level's own music hall (core/view/hall.js), left of the town. It stays there, empty, when the game begins (Arnaud, 30 December 2026). The level goes on meanwhile, but the day doesn't: the night is only in the picture.
// How the musicians play, run with their instrument and sit in the cage is Astra's (levels/*/view/mate.js), how Sella runs, shoots and jumps is the game's (people.js).
//   const intro = createOpening({camera, W, focus, still, scene, renderer, her, hall, loaded});   bring() fetches the hall and the band ahead; move(dt, white) after the game's camera has been set, look(dt, light) right before the picture is drawn, draw(pen) on the flat canvas
import * as T from 'three';
import {S, X, clamp01, smooth, lerp} from '../view/kit.js';
import {PHONE} from '../view/mat.js';
import {newPerson, loadBand, lightReady} from '../view/people.js';
import {createHall, loadHall} from '../view/hall.js';
import {arrow} from '../view/arrow.js';
import {ownLamp} from '../view/own-lamps.js';
import {H, createCages} from '../view/band.js';
import {DRAGON} from '../view/mates.js'; // the last boss: tools/build.js puts it there from levels/12/view
import {createCloudSea} from '../view/ending/clouds.js';
const OFF = 'elevenfold-no-opening', WAIT = 8, LONGER = 5, OUT = 0.25, IN = 0.5; // WAIT: seconds it waits for the band to load; LONGER: how much longer a phone may take to make its drawing programs, which would else make the first seconds stutter for whoever plays for the first time and taps at once; OUT, IN: the short dark moment when it is skipped; OFF: tests set this in localStorage, or the shot takes their first key
const TIME = 25.6, SONG = 256 / 3, BEAT = 1.5, HALL_AT = -36.75; // SONG: seconds into the band's song (its loudest part is at 32 bars: opening/voice.mp3 begins there); HALL_AT: metres, as on every other floor
// Who is taken when and where. at: seconds, on the beats of the song, when the cage hits the ground; in voice.mp3 their instrument stops there (tools: the project's files, band-intro/). up: they stop playing and look up; go: they run, along way: [side, height, depth] in metres from the middle of the hall.
// The song loses them in the order in which it gets them back: the last floor's musician first, Linnea last.
const SCRIPT = {
  9: {at: 6}, 10: {at: 8, up: 4.25}, 11: {at: 9, up: 4.15, go: 4.75, way: [[-0.5, 1.6, -4.7], [-0.5, 0.43, -2.9]]},
  8: {at: 9.75, up: 4.2, go: 4.75, way: [[-3.6, 1.6, -4.4], [-3.5, 0.43, -2.7], [-3.0, 0, 0.1]]}, 6: {at: 10.5, up: 4.3, go: 4.9, way: [[4.6, 0, -0.8], [6.9, 0, 0.5]]},
  7: {at: 11.25, up: 4.25, go: 5, way: [[3.3, 0.43, -2.9], [3.6, 0, -0.9], [3.6, 0, 0.5]]}, 5: {at: 12, up: 4.4, go: 5.4, way: [[-2.6, 0, -0.5], [-1.9, 0, 0.7]]},
  3: {at: 12.5, up: 4.35, go: 5.3, way: [[-2.2, 0.43, -2.7], [-0.6, 0, -0.4], [1.9, 0, 0.6]]}, 4: {at: 13, up: 4.3, go: 6.4, way: [[2.3, 0, -0.6], [5, 0, 0.5]]}, 2: {at: 13.5, up: 4.4, go: 6.5, way: [[0.9, 0.43, -3.0], [-0.3, 0, -0.1]]},
  1: {at: 14.25, up: 4.5, go: 7.2, way: [[-1.4, 0, -1.6], [1.4, 0, -1.4], [3.1, 0, 0.8]]},
};
for (const m of Object.values(SCRIPT)) m.at /= BEAT;
const ORDER = [9, 10, 11, 8, 6, 7, 5, 3, 4, 2, 1], TAKEN = ORDER.map(n => SCRIPT[n].at), LAST = TAKEN.at(-1);
const DOWN = 1.15, CLOSE = 0.3, HOLD = ORDER.map(n => n === 1 ? 0.5 : 0.34), FLY = 3.4; // seconds: a light comes down from the dragon, its cage falls, stands, and is on its way up
const LIFT = LAST + HOLD.at(-1), CRACK = LIFT + 1.1, RISE = 5.4; // Linnea's cage: pulled up as if it took RISE seconds to the castle, but Sella's arrow hits it at CRACK
const UP = CRACK + 0.1, AWAY = 13; // the camera leaves the ground, and has the hall out of the picture
const LANDS = 16.9, GROUND = 16.8, ROAD = 19, HOME3 = 23.6, STAY = 23.9, HOME = 25.2; // the cracked cage lands beside the guardian; the camera has come down there, leaves along the road, is close to Sella, leaves her, and stands still over the road
const HIGHEST = 60; // metres: the top of the curve
const FAR_UP = 0.9; // how much of its height the far land rises with the camera: the mountains stay on the horizon, or nothing would be there up at the castle
// Where the lamp of each floor stands on the castle: to the side of its middle, and in front of it (measured on castle.glb), from the ground floor up.
const SPOTS = [[-4, 18.6], [1.7, 59.7], [-11.9, 37], [1.9, 42.9], [-5.2, 24.4], [-7.4, 17.3], [1.6, 18.7], [-8.6, 11.8], [-2.4, 12.4], [-2.4, 14.1], [-7.3, 9.9]];
const LINES = [{from: 0.85, to: 3.9, said: 2.4, say: 'They shared their music with the world'}, {from: 6.05, to: 9.75, said: 3.1, say: 'A dragon wanted it for itself, and locked it up'}, {from: 16.95, to: 19.6, said: 2.1, say: 'Its guardian sleeps in the snow'}, {from: 19.75, to: 22.85, said: 2.6, say: 'Build your way there, wall by wall'}, {from: 23, to: 25.2, said: 1.1, say: 'Free the band'}];

const L1 = new T.Vector3(), L2 = new T.Vector3(); let ending = null;
const ease = t => { t = clamp01(t); return t * t * t * (t * (t * 6 - 15) + 10); }, V = new T.Vector3(), M = new T.Matrix4(), Q = new T.Quaternion(), P = new T.Vector3(), Z = new T.Vector3(), C = new T.Color();
// adds light without touching alpha, which holds the outline strength (view.js)
const LIGHTEN = {transparent: true, depthWrite: false, fog: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor};

/* ---------- the cages, the lights they become, and the eleven lamps on the castle ---------- */
const WIDE = 1.03, TAIL = 36, DUST = 14; // WIDE: the cages' radius (view/band.js)
function createLights(count) {
  const root = new T.Group(), DUSTY = count * (TAIL + 1), cold = new T.MeshBasicMaterial({color: '#9db8ff', ...LIGHTEN}), many = (g, n) => { const m = new T.InstancedMesh(g, cold, n); m.frustumCulled = false; m.renderOrder = 6; m.setColorAt(0, C.set(0)); root.add(m); return m; };
  const rings = many(new T.TorusGeometry(WIDE, 0.026, 6, 40).rotateX(Math.PI / 2), count);
  // Points of light: for each of them the head and its tail, and the lamp that stays on the castle.
  const n = DUSTY + count * DUST, g = new T.BufferGeometry(), at = new Float32Array(n * 3), how = new Float32Array(n * 4); g.setAttribute('position', new T.BufferAttribute(at, 3)); g.setAttribute('how', new T.BufferAttribute(how, 4)); g.setAttribute('core', new T.BufferAttribute(new Float32Array(n).map((_, i) => +(i < DUSTY && (i % (TAIL + 1) === 0 || i % (TAIL + 1) === TAIL))), 1)); // how: colour, and size as a part of the picture's height
  const lights = new T.Points(g, new T.ShaderMaterial({...LIGHTEN, uniforms: {high: {value: 540}}, vertexShader: 'attribute vec4 how;attribute float core;varying vec3 k;varying float c;uniform float high;void main(){k=how.rgb;c=core;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=how.a*high;if(how.a<=0.)gl_Position=vec4(2.,2.,2.,1.);}', fragmentShader: 'varying vec3 k;varying float c;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;float a=pow(1.-r,3.);gl_FragColor=vec4(k*(a*.7+c*smoothstep(.2,.08,r)*1.6),1.);}'})); lights.frustumCulled = false; lights.renderOrder = 7; root.add(lights);
  const put = (m, i, x, y, z, sx, sy, sz, power) => { m.setMatrixAt(i, M.compose(P.set(x, y, z), Q.identity(), Z.set(sx, sy, sz))); m.setColorAt(i, C.setScalar(power)); };
  const pose3 = (q, x, y, z, r, g, b, size) => { at[q * 3] = x; at[q * 3 + 1] = y; at[q * 3 + 2] = z; how[q * 4] = r; how[q * 4 + 1] = g; how[q * 4 + 2] = b; how[q * 4 + 3] = size; };
  return {root, high: v => { lights.material.uniforms.high.value = v; },
    /** what the blow does to the ground, at: seconds since then: a ring of light that runs outwards, and dust */
    blow(i, x, y, z, at) {
      const k = clamp01(at / 0.7), on = at >= 0 && k < 1; put(rings, i, x, y + 0.06, z, 1 + 3.4 * (1 - (1 - k) ** 3), 1, 1 + 3.4 * (1 - (1 - k) ** 3), on ? 1.5 * (1 - k) ** 2 : 0);
      for (let d = 0; d < DUST; d++) { const q = DUSTY + i * DUST + d, a = d * 2.4 + i, far = WIDE + (1 - Math.exp(-at * (3 + d % 4))) * (1.1 + d % 5 * 0.35), l = clamp01(1 - at / (0.9 + d % 3 * 0.25)), f = at >= 0 ? l * l * 0.6 : 0; pose3(q, x + Math.sin(a) * far, y + 0.15 + at * (0.5 + d % 4 * 0.3), z + Math.cos(a) * far, 0.75 * f, 0.72 * f, 0.8 * f, f > 0.004 ? 0.07 + 0.1 * clamp01(at * 2) : 0); }
    },
    light(i, j, p, r, g, b, size) { pose3(i * (TAIL + 1) + j, p.x, p.y, p.z, r, g, b, size); },
    done() { rings.instanceMatrix.needsUpdate = rings.instanceColor.needsUpdate = true; g.attributes.position.needsUpdate = g.attributes.how.needsUpdate = true; },
    end() { root.removeFromParent(); rings.geometry.dispose(); rings.dispose(); cold.dispose(); g.dispose(); lights.material.dispose(); },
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
const way = {at: new T.Vector3(), to: new T.Vector3(), fov: 40, base: 0, own: 0};
// The camera in front of the hall: seconds, where it is, what it looks at (metres from the middle of the hall), lens. A smooth curve goes through all of them.
const KEYS = [
  [0, -0.5, 2.05, 1.0, -1.6, 1.55, -4, 38], [3.4, 0.2, 2.5, 7.6, 0, 2.6, -4, 38], [5.2, 0.9, 2.7, 9.6, 0.6, 2.9, -4, 40], [7.4, 2.9, 2.5, 11.4, 2.3, 2.3, -2, 41],
  [9.4, 5, 2.2, 11.4, 4.7, 2.1, 0, 41], [10.3, 5.2, 2.1, 11.7, 5.1, 2.8, 0, 41], [11.1, 5.3, 2.2, 12.3, 5.2, 3.7, -0.6, 42], [UP + 1.2, 5.4, 2.6, 13, 5.4, 4.6, -4, 42],
]; const LANE = Array(7).fill(0);
function lane(t, keys = KEYS, out = LANE) {
  let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++; const a = keys[i], b = keys[i + 1], d = b[0] - a[0], u = clamp01((t - a[0]) / d), o = keys[i - 1], n = keys[i + 2];
  for (let k = 1; k < a.length; k++) { const m = o ? (b[k] - o[k]) / (b[0] - o[0]) : 0, q = n ? (n[k] - a[k]) / (n[0] - a[0]) : 0, u2 = u * u, u3 = u2 * u; out[k - 1] = (2 * u3 - 3 * u2 + 1) * a[k] + (u3 - 2 * u2 + u) * d * m + (3 * u2 - 2 * u3) * b[k] + (u3 - u2) * d * q; }
  return out;
}
// Where Linnea's cracked cage is in the picture while the camera flies with it: seconds, to the right, up (1: half the picture's height).
const SINKS = [[UP, -0.12, 0.16], [UP + 1, -0.3, 0.2], [13.8, -0.42, 0.14], [15, -0.55, 0.06], [16, -0.64, 0.12], [LANDS, -0.6, -0.45]], SINK = [0, 0];
const D1 = new T.Vector3(), D2 = new T.Vector3(), E1 = new T.Vector3(), E2 = new T.Vector3(), E3 = new T.Vector3(), E4 = new T.Vector3();
function camera3(t, end, c, boss) { // the ways to the guardian and along the road are Astra's, from the opening shot before this one
  // the guardian: where the curve comes down. D1: the way it looks there
  const since = Math.max(0, t - GROUND), drift = since * ease(since / 1.2), gx = boss - 6.6 - drift * 0.8, gy = 3.6 - drift * 0.1, gz = 28 - drift * 1.7;
  if (t < ROAD) { // along with what happens in front of the hall, and then one curve over the land, up and down
    const u = clamp01((t - UP) / (GROUND - UP)), go = ease(u), up = Math.sin(Math.PI * u) ** 2; way.own = 0; way.base = boss;
    D1.set(1.2, 1.4 - drift * 0.3, -28).normalize(); if (u === 1) { way.at.set(gx, gy, gz); way.to.copy(D1); way.fov = 33; return way; }
    const [x, y, z, ax, ay, az, fov] = lane(t); let shake = 0; for (const h of TAKEN) if (t > h) shake += Math.exp(-(t - h) * 7); shake = Math.min(shake, 1.3) * 0.035 * (1 - go); // every blow is felt in the ground
    way.at.set(HALL_AT + x, y + shake * Math.sin(t * 71), z); way.to.set(HALL_AT + ax, ay + shake * Math.sin(t * 57 + 1), az).sub(way.at).normalize().lerp(D1, go); way.to.x -= 0.05 * up; way.to.y -= 0.1 * up; way.to.normalize();
    way.at.lerp(E1.set(gx, gy, gz), go); way.at.y += HIGHEST * up; way.fov = lerp(fov, 33, go); way.base = u ? lerp(HALL_AT + x, boss, ease(u * 1.1)) : way.at.x; return way;
  }
  D1.set(1.2, 1.4 - drift * 0.3, -28).normalize();
  const r = along3(clamp01((t - ROAD) / (HOME3 - ROAD))), far = 1 - r, wide = 4 * r * far, k = smooth(ROAD, ROAD + 1.5, t), a = end.at, f = end.from;
  E2.set(lerp(boss - 5.5, f.x, r), lerp(6.6, f.y, r) + 2.4 * wide, lerp(26, f.z, r) + 7 * wide); E3.set(lerp(boss - 6.5, a.x, r), lerp(5.6, a.y, r) + 1.2 * wide, lerp(0, a.z, r)).sub(E2).normalize(); way.at.set(gx, gy, gz).lerp(E2, k); way.to.copy(D1).lerp(E3, k).normalize(); way.fov = lerp(33, lerp(34, end.fov, r) + 6 * wide, k); way.own = r; way.base = lerp(boss, f.x, r);
  // close to Sella: the game's own view, only nearer and a little further up, so that the castle stays in the same corner
  const close = ease((t - HOME3 + 2) / 2) * (1 - ease((t - STAY) / (HOME - STAY))); if (close > 0) { D1.copy(a).sub(f); const long = D1.length(); D1.divideScalar(long); D1.y += 0.035; D1.normalize(); E4.set(end.her.x + 1.7, 2.35, end.her.z).addScaledVector(D1, -long * 0.46); way.at.lerp(E4, close); way.to.lerp(D1, close).normalize(); }
  return way;
}
// along the road, 0 to 1: gathers speed softly, cruises, and slows down again
const along3 = u => { const e = 0.24, n = Math.min(u, 1 - u), v = n / e, d = (n < e ? e * v * v * v * (1 - 0.5 * v) : n - e / 2) / (1 - e); return u <= 0.5 ? d : 1 - d; };

/* ---------- the last boss: the line it flies on. How its body, legs and tail move while it flies is Astra's (levels/12/view/dragon.js) ---------- */
const DRAGON_FILES = Object.fromEntries(['head', 'body', 'legs', 'tail'].map((n, nth) => ['dragon-' + n, {url: 'opening/dragon.glb', nth, joints: n !== 'body', exact: true /* it is coarse already */}])); // tools/pack-dragon.js
// seconds, and where its head is then: metres from the middle of the hall. Out of the castle, down in front of the band, round behind the hall, before the moon, and home
const FLIGHT = [[1.2, 62, 62, -190], [2.3, 30, 27, -72], [2.9, 13.5, 11.5, -29], [3.25, 9, 9, -18], [3.65, 13, 7.8, -8], [4.12, 11, 5.4, 0.4], [4.7, 2, 4.5, 1], [5.3, -7.5, 5.4, 0.8], [6, -15, 9.5, -8], [6.7, -7, 11.2, -17], [7.3, 2.5, 9.6, -18], [8.1, 11, 6.8, -17], [8.8, 15.5, 8.8, -21], [9.5, 10, 11.4, -26], [10.3, 14.5, 12, -38], [11.6, 34, 34, -110], [13.2, 62, 62, -190]];
function createFlight() {
  const D = DRAGON.dragon(), P = FLIGHT.map(([t, x, y, z]) => [t, HALL_AT + x, y, z]), START = P[0][0], END = P.at(-1)[0], N = 3000, line = [], TRACK = 135, GAP = 0.17, out = [0, 0, 0], was = new T.Vector3(), dir = new T.Vector3(), want = new T.Vector3(), up = new T.Vector3(0, 1, 0); let s = 0;
  for (let i = 0; i <= N; i++) { const t = START + (END - START) * i / N, p = new T.Vector3().fromArray(lane(t, P, out)); if (i) { s += p.distanceTo(was); dir.subVectors(p, was).normalize(); up.addScaledVector(dir, -up.dot(dir)); up.addScaledVector(want.set(0, 1, 0).addScaledVector(dir, -dir.y), 0.03).normalize(); } line.push({t, s, p, up: up.clone()}); was.copy(p); }
  const find = (key, v) => { let a = 0, b = N; while (b - a > 1) { const m = (a + b) >> 1; if (line[m][key] <= v) a = m; else b = m; } return [line[a], line[b], clamp01((v - line[a][key]) / Math.max(1e-6, line[b][key] - line[a][key]))]; };
  const b = {phase: 1, mode: 'cross', face: -1, dirX: -1, jaw: 0, flash: 0, shut: 0, arm: true, v: 500, vx: 0, vy: 0, crumble: 0, change: 0, sweep: 0, x: 0, y: 0, track: Array.from({length: TRACK}, () => ({x: 0, y: 0, z: 0, up: new T.Vector3()}))}; // what the rules of level 12 tell its picture
  const it = {root: D.root,
    /** where its head is at a time of the shot */
    at(t, to) { const [a, c, k] = find('t', t); return to.lerpVectors(a.p, c.p, k); },
    move(t, dt, light) {
      const on = D.root.visible = t > START + 0.4 && t < END - 0.05; if (!on) return; const [a, c, k] = find('t', t), head = lerp(a.s, c.s, k);
      for (let i = 0; i < TRACK; i++) { const [q, r, u] = find('s', Math.max(0, head - i * GAP)), o = b.track[i]; o.x = lerp(q.p.x, r.p.x, u) / S; o.y = 312 - lerp(q.p.y, r.p.y, u) / S; o.z = lerp(q.p.z, r.p.z, u); o.up.lerpVectors(q.up, r.up, u).normalize(); }
      b.x = b.track[0].x; b.y = b.track[0].y; b.jaw = t > 3.9 && t < 5 ? 1 : 0; D.time = t; DRAGON.dusk.value = 1; DRAGON.poseDragon(D, b, t, dt); D.light.intensity = 0; D.root.updateMatrixWorld(true); D.lit(light.camera, light.renderer, null, light.light);
    }};
  D.root.visible = false; return it;
}

export function createOpening({camera, W, sky, focus, still, scene, renderer, her, hall: ours, loaded}) {
  let on = false, t = 0, wait = 0, held = 0, ready = false, veil = 0, leaving = false, castle = null, day = null, view = null, said = false, coming = null, set = null, now = 0;
  const off = () => { try { return !!localStorage.getItem(OFF); } catch { return false; } }, ELEVEN = ORDER;
  const rocks = () => W.marks.filter(m => m.x < HALL_AT + 14 && m.x > HALL_AT - 36); // the end of the road, left of the hall
  // From the script: where the musician runs, how fast, and where the cage gets them
  function plan(m) {
    const s = m.do = SCRIPT[m.n], here = w => [HALL_AT + w[0], w[1], w[2]], seat = [m.seat.x, m.seat.y, m.seat.z]; m.way = s.way ? [seat, ...s.way.map(here)] : null; m.long = m.way ? long(m.way) : 0; m.caught = m.way ? m.way.at(-1) : seat; return m;
  }
  async function people(hall) {
    const all = await loadBand(), band = []; for (const n of ELEVEN) { const a = newPerson(`mate-${n}`, false, true); a.root.visible = false; if (PHONE) thin(a.root); scene.add(a.root); band.push(plan({n, a, how: all[n], seat: hall.seat(n)})); await new Promise(ok => setTimeout(ok, 0)); } return band;
  }
  async function fetchAll() {
    await loaded.catch(() => {}); sea ||= createCloudSea(T, scene); await sea.prepare(renderer, camera); await lightReady(); const [, all] = await Promise.all([loadHall(), loadBand(), DRAGON.loadGlb(DRAGON_FILES)]); if (!all) throw Error('no band in this build');
    if (set) { set.band = await people(set.hall); ready = true; return; } // a phone let them go after the last time
    const root = new T.Group(), hall = ours || createHall({scene, still, at: HALL_AT, players: ELEVEN}), cages = createLights(ELEVEN.length), jails = createCages(ELEVEN.length, {LIGHTEN}); hall.first(); root.visible = hall.root.visible = false; root.add(cages.root, jails.root); scene.add(root);
    const band = await people(hall);
    const shot = arrow(), cold = ownLamp('#8fb0ff', 16); shot.scale.setScalar(1.25); shot.userData.trail(1); shot.visible = false; root.add(shot, cold); const foe = createFlight(); root.add(foe.root); if (PHONE) thin(foe.root); set = {foe, root, hall, cages, jails, band, shot, cold}; ready = true;
  }
  // From up there the castle hangs in front of the mountains, although it is further away: the sky and they are drawn first and hide nothing.
  let back = false; const behind = on => { if (on === back) return; back = on; sky.renderOrder = on ? -30 : 10; for (const m of W.farMats) m.depthWrite = !on; W.far.traverse(o => { if (o.isMesh) o.renderOrder = on ? -20 : 0; }); };
  let sea = null; function away() { sea?.off(); behind(false); W.far.visible = true; if (!set) return; set.root.visible = set.hall.root.visible = false; set.hall.update(0, 0, {show: false}); set.cold.intensity = 0; for (const m of set.band) m.a.root.visible = false; for (const m of rocks()) m.g.visible = true; if (PHONE) free(); }
  // phones: eleven people 50 points high need no drawn line round each part, a quarter of all triangles in front of the hall
  const thin = root => { const lines = []; root.traverse(o => { if (o.isMesh && o.material.type === 'MeshBasicMaterial') lines.push(o); }); for (const o of lines) o.removeFromParent(); };
  // phones: the graphics chip forgets the band and the hall again, and the page lets go of its eleven people: Safari closes a page that grows too big. Whoever starts another new game waits a moment for them
  const free = () => {
    if (!set.band.length) return; for (const r of [...(ours ? [] : [set.hall.root]) /* the level's own stays */, set.foe.root, ...set.band.map(m => m.a.root)]) r.traverse(o => { if (!o.isMesh) return; o.geometry.dispose(); if (o.isSkinnedMesh) { o.material.map?.dispose(); o.skeleton.dispose(); } });
    for (const m of set.band) { m.a.root.removeFromParent(); delete m.a; } set.band = []; ready = false; coming = null;
  };
  const path = (m, i, q, out) => { // the way of one light, q: 0 to 1, from the seat out of the hall and over the trees to its floor of the castle
    const s = {x: m.caught[0], y: m.caught[1], z: m.caught[2]}, e = castle.at, k = m.n - 1, a = 1 - q, x3 = e.x + SPOTS[k][0], y3 = e.y - 34 + k * 9.4, z3 = e.z + SPOTS[k][1] + 1.5;
    return out.set(a * a * a * s.x + 3 * a * a * q * (s.x * 1.02 + 1.5) + 3 * a * q * q * (s.x + 40) + q * q * q * x3, a * a * a * (s.y + 1.2) + 3 * a * a * q * 17 + 3 * a * q * q * (e.y * 0.9) + q * q * q * y3, a * a * a * s.z + 3 * a * a * q * 6 + 3 * a * q * q * -260 + q * q * q * z3);
  };
  // Linnea's cage, the last one: it rises over Sella, is hit, and flies off down the road. The camera flies with it, so it keeps its place in the picture (SINKS), and at the end it falls down beside the guardian. at: a time of the shot, cam: the time whose camera counts
  const G3 = new T.Vector3(), bossX = () => X(boss.x), landing = () => G3.set(bossX() - 9.7, 0, 1.6); // in the game she waits left of the guardian, about nine metres
  const flight = (m, i, at, end, out, cam = at) => {
    path(m, i, clamp01((Math.min(at, CRACK) - LIFT) / RISE) ** 1.75, out); if (at > CRACK) { const s = at - CRACK; out.x += 7 * s; out.y += 4.5 * s - 1.5 * s * s; out.z -= 3 * s; }
    const k = smooth(CRACK, CRACK + 0.9, at); if (!k) return out;
    const v = camera3(cam, end, castle.at, bossX()), half = Math.tan(v.fov * Math.PI / 360), [sx, sy] = lane(at, SINKS, SINK); L1.set(-v.to.z, 0, v.to.x).normalize(); L2.crossVectors(L1, v.to); out.lerp(L1.multiplyScalar(sx * half).addScaledVector(L2, sy * half).add(v.to).multiplyScalar(lerp(9, 26, smooth(CRACK + 0.4, LANDS - 0.1, at))).add(v.at), k);
    const down = smooth(LANDS - 0.9, LANDS - 0.1, at), u = Math.max(0, (LANDS - at) / 0.9), g = landing(); return down ? out.lerp(L1.set(g.x - 3 * u, 1.2 + 7 * u, g.z), down) : out;
  };
  // One of the band at this moment: where, which way they look, how much they run, how far the cage has them
  const at3 = {x: 0, y: 0, z: 0, yaw: 0, up: 0, runs: 0, way: 0, shut: 0, beat: 0};
  function where(m, i) {
    const d = m.do, at = TAKEN[i], o = at3, seat = m.seat, stop = d.up ?? at; o.x = seat.x; o.y = seat.y; o.z = seat.z; o.yaw = seat.turn; o.runs = o.way = 0; o.up = smooth(stop, stop + 0.25, t); o.beat = (SONG + Math.min(t, stop + 0.1)) * BEAT; o.shut = ease((t - at + 0.03) / 0.3);
    if (!d.way) { if (d.up) o.shut = Math.max(o.shut, 0.55 * smooth(stop + 0.35, stop + 0.8, t)); return o; } // too late to run: she ducks
    const run = (w, l, from, to) => { const k = clamp01((t - from) / (to - from)), gone = l * (k - 0.06 * Math.sin(Math.PI * 2 * k) / Math.PI), p = along(w, gone); o.x = p.x; o.y = p.y; o.z = p.z; const y = p.yaw; along(w, Math.min(l, gone + 0.5)); o.yaw = lerp(o.yaw, (y + spot.yaw) / 2, smooth(from - 0.1, from + 0.25, t)); o.way = gone; };
    if (t > d.go - 0.1) { run(m.way, m.long, d.go, at); o.runs = smooth(d.go - 0.1, d.go + 0.2, t); }
    return o;
  }
  // Linnea's cracked cage and she in it: it staggers, tips over at the top of the curve, and rights itself in the snow. Round its own middle
  const lean = () => smooth(CRACK, CRACK + 0.4, t) * (1 - smooth(LANDS - 0.25, LANDS + 0.15, t)) * (0.16 * Math.sin((t - CRACK) * 5) * Math.exp(-(t - CRACK) * 0.5) - 0.5 * smooth(13.2, 15, t)) + 0.1 * smooth(LANDS - 0.1, LANDS, t) * Math.exp(-Math.max(0, t - LANDS) * 5) * Math.cos((t - LANDS) * 16);
  const tip = (o, x, y, z) => { const a = lean(); o.rotation.z = a; o.rotation.order = 'ZYX'; o.position.set(x + 1.25 * Math.sin(a), y + 1.25 * (1 - Math.cos(a)), z); };
  const FROM = new T.Vector3(), CP = new T.Vector3(), CC = new T.Vector3();
  function stage(dt, light) {
    const {hall, cages, jails, band, cold} = set, b = (SONG + t) * BEAT, here = Array(12).fill(0), night = smooth(0.35, 1, clockLight), shown = t < AWAY, near = Math.min(1, 340 / camera.position.distanceTo(castle.at)) /* their lamps grow with the castle */; cages.high(renderer.domElement.height); let blow = 0; cold.intensity = 0;
    for (const [i, m] of band.entries()) {
      const hers = m.n === 1, down = hers && t > CRACK, at = TAKEN[i], o = where(m, i), q = clamp01((t - at - HOLD[i]) / (hers ? RISE : FLY)), small = hers ? 0 : smooth(0.04, 0.36, q), a = m.a; here[m.n - 1] = 1 - Math.max(o.up, o.shut);
      if (down) o.yaw = lerp(o.yaw, 0.35, smooth(CRACK, CRACK + 1.5, t)); if (q > 0) { if (hers) flight(m, i, t, ending, V); else path(m, i, q ** 2.1, V); o.x = V.x; o.y = V.y - 1.2; o.z = V.z; } const {x, y, z} = o, size = 1 - small, seen = (shown || down) && size > 0.02;
      const hit = down && t > LANDS - CLOSE ? LANDS : at, since = t - hit, flash = since > 0 ? Math.exp(-since * 6) : 0; a.root.visible = seen;
      if (seen) { a.root.position.set(x, y + small * 1.2, z); a.root.scale.setScalar(size); a.update(dt, {time: now, wind: 1 + o.runs + small * 3, pose: pose(m.how, {b: o.beat, up: o.up * (1 - o.runs), runs: o.runs, way: o.way, shut: o.shut, now})}); a.root.rotation.y = o.yaw + small * 2.4; a.root.rotation.z = 0; if (down) tip(a.root, x, y, z); a.flash.w = (down ? 0.15 : 0.8) * flash + small * 1.2; a.lit(camera, renderer, P.set(x, y + 0.9, z), light); }
      // the cage: it falls out of the sky with its whole weight, stands, and is pulled up
      const c = down ? landing().toArray() : m.caught, fall = down ? 1 : clamp01((since + CLOSE) / CLOSE), over = 15 * (1 - fall * fall), up = q > 0 || down, cx = up ? x : c[0], cz = up ? z : c[2], cy = up ? y + small * 1.2 : c[1] + over;
      const ill = hers && t > CRACK ? 0.72 + 0.28 * Math.sin(t * 47) * Math.sin(t * 13) : 1; // cracked: its light trembles
      if (seen && fall > 0) jails.set(i, {x: cx, y: cy, z: cz, size: Math.max(0.02, size) * (m.caught[1] > 1.2 ? 0.75 : 1) /* under the hall's low roof */, turn: lerp(now * small * 3, 0.3, hers ? smooth(CRACK - 0.8, CRACK, t) : 0), tilt: down ? [0, lean()] : null, power: ill * (0.7 + (down ? 0.5 : 1.7) * flash + small * 0.5), crack: hers ? t - CRACK : -1, now}); else jails.hide(i);
      cages.blow(i, c[0], c[1], c[2], shown || down ? since : -1);
      const lit = seen && fall > 0 ? Math.max(flash * (down ? 0.6 : 1.6), 0.5 * fall * (since < 0 ? 1 : 0)) : 0; if (lit > blow) { blow = lit; cold.position.set(c[0], c[1] + 1.6, c[2] + 0.9); cold.color.set('#8fb0ff'); }
      const bright = smooth(0.03, 0.3, q), there = smooth(0.94, 1, q), arrive = q >= 1 ? Math.exp(-(t - at - HOLD[i] - FLY) * 3) : 0;
      if (since < 0 && !down) { // before it falls: a cold light comes from the dragon
        const from = set.foe.at(hit - CLOSE - DOWN + 0.25, FROM), dive = tt => { const k = clamp01((tt - hit + CLOSE + DOWN) / DOWN), f = 1 - (1 - k) ** 1.6; return CP.set(lerp(from.x, c[0], f), lerp(from.y, c[1] + 15, f), lerp(from.z, c[2], f)); }, f0 = smooth(hit - CLOSE - DOWN, hit - CLOSE - DOWN + 0.3, t);
        for (let j = 0; j < TAIL; j++) { const u = t - j * 0.012, p = u > hit - CLOSE ? CP.set(c[0], c[1] + 1.2 + 15 * (1 - clamp01((u - hit + CLOSE) / CLOSE) ** 2), c[2]) : dive(u), f = (1 - j / TAIL) ** 1.6 * f0; cages.light(i, j, p, 0.5 * f, 0.68 * f, 1.25 * f, shown && f > 0.004 ? 0.085 * (1 - 0.6 * j / TAIL) : 0); }
      } else if (hers) { // her light trembles, and pales once it has fallen
        const on = 0.45 * smooth(CRACK + 0.2, CRACK + 0.7, t) * (1 - smooth(LANDS - 0.2, LANDS + 0.2, t)), step = 0.02;
        for (let j = 0; j < TAIL; j++) { const p = flight(m, i, Math.max(CRACK, Math.min(t, LANDS) - j * step), ending, V, t).addScaledVector(view.to, 1.3) /* behind her */, f = (1 - j / TAIL) ** 1.6 * on * ill; cages.light(i, j, p, 1.15 * f, 0.86 * f, 0.55 * f, f > 0.004 ? 0.06 * (1.3 - 0.6 * j / TAIL) : 0); }
      } else for (let j = 0; j < TAIL; j++) { const p = path(m, i, clamp01((t - j * 0.014 - at - HOLD[i]) / FLY) ** 2.1, V), f = (1 - j / TAIL) ** 1.6 * bright * (1 - there); cages.light(i, j, p, 1.15 * f, 0.82 * f, 0.42 * f, f > 0.004 ? (0.075 - 0.045 * q) * (1 - 0.55 * j / TAIL) : 0); }
      const glow = hers ? 0 : there * (0.55 + 0.45 * night) * (1 - smooth(LANDS - 1.2, LANDS, t)) + arrive * 1.5; path(m, i, 1, V); cages.light(i, TAIL, V, 1.2 * glow, 0.85 * glow, 0.45 * glow, glow > 0.01 ? (0.05 + 0.08 * arrive) * near : 0); // the lamp that stays on their floor
    }
    set.foe.move(t, dt, {camera, renderer, light});
    // Sella's arrow cracks the last cage when it is already up there
    const last = band.length - 1, to = AIM.copy(flight(band[last], last, CRACK, ending, L1)), shot = set.shot, k = (t - SHOT) / 0.16; shot.visible = k >= 0 && k <= 1; if (shot.visible) { V.set(HALL_AT + SHE.x - 0.5, 2, SHE.z); shot.position.copy(V).lerp(to, k); shot.lookAt(P.copy(to).sub(V).multiplyScalar(9).add(V)); }
    const bang = clamp01((t - CRACK) / 0.7); if (bang > 0 && bang < 0.4) { blow = Math.max(blow, 1.5 * (1 - bang * 2.5)); cold.position.copy(to); cold.color.set('#ffb070'); }
    cold.intensity = 46 * blow; cages.done(); jails.done(); hall.update(dt, now, {show: shown, dark: smooth(0.4, 1.2, clockLight) * (1 - 0.72 * smooth(TAKEN[1], LAST, t)), lod: 0, beat: b, open: 1 - 0.6 * smooth(TAKEN[4], LAST + 1, t), here});
  }
  // Sella: she comes running, too late, and shoots once, up at Linnea's cage. [seconds, side, depth] from the middle of the hall
  const SHE = {x: 7.3, z: 2.8}, SHOT = CRACK - 0.16, RUN = [[7.5, 14, 3.3], [9, 8.9, 2.9], [9.55, 8.9, 2.9], [10.12, SHE.x, SHE.z]], AIM = new T.Vector3();
  function acts(a, dt) {
    let i = 0; while (i < RUN.length - 2 && t > RUN[i + 1][0]) i++; const p = RUN[i], q = RUN[i + 1], k = clamp01((t - p[0]) / (q[0] - p[0])), x = lerp(p[1], q[1], k), z = lerp(p[2], q[2], k), speed = k > 0 && k < 1 ? Math.hypot(q[1] - p[1], q[2] - p[2]) / (q[0] - p[0]) : 0;
    const aim = t > SHOT - 0.72 && t < SHOT + 0.4, drawn = clamp01((t - SHOT + 0.64) / 0.5); let ran = 0; for (let n = 1; n <= i + 1; n++) ran += Math.hypot(RUN[n][1] - RUN[n - 1][1], RUN[n][2] - RUN[n - 1][2]) * (n > i ? k : 1) * 48;
    a.root.position.set(HALL_AT + x, 0, z);
    a.update(dt, {mode: speed > 0.9 ? 'run' : 'stand', run: ran, speed: Math.max(speed * 48, 1), vy: 0, flip: 0, aim: aim ? [AIM.x - HALL_AT - SHE.x, 1.6 - AIM.y] : null, drawn: aim ? t < SHOT ? drawn : 0.05 : 0, face: -1, time: now, yaw: t > SHOT + 0.4 ? 2.75 : undefined});
  }
  let clockLight = 0, wasDark = false;
  const it = {
    calm: 0, // since when the castle floats: it stands still during the shot, and then starts softly from there
    voice: null, // {play(from), stop()}, given by main.js: the band's song, how it loses them, and the storyteller
    busy: false, // view.js: phones still make its drawing programs
    get on() { return on; }, get time() { return t; }, set time(v) { t = v; } /* for the tests */, TIME,
    /** how loud the level's own song may be meanwhile: it comes with the day */
    get song() { return on ? smooth(HOME3 - 2, HOME, t) : 1; },
    wanted: () => !still && !off(),
    /** the hall and the band, fetched while the title screen is open. Gives a promise */
    bring() { return coming ||= fetchAll().catch(e => { coming = null; throw e; }); },
    start() { on = true; t = wait = held = veil = 0; leaving = said = false; castle = view = null; it.bring().catch(e => { console.warn('No opening', e); wait = WAIT + 1; }); day = {part: clock.part, t: clock.t, time: stats.time, light: clock.light}; it.calm = performance.now(); document.documentElement.dataset.film = '1'; },
    stop() { if (!on) return; on = false; it.voice?.stop(); away(); it.calm = performance.now(); if (window.views) window.views.fresh = true; delete document.documentElement.dataset.film; },
    skip() { if (on && !it.quiet && !leaving && t + wait > 0.4) { leaving = true; it.voice?.stop(); } },
    // The game's camera has just been set for Sella. For the land, light and lines it now stands beside the place we fly over.
    move(dt, white) {
      if (!on) { if (!leaving) veil = Math.max(0, veil - dt / IN); return; } if (state !== 'play') return it.stop();
      dt = Math.min(dt, 0.1); clock.part = day.part; clock.t = day.t; stats.time = day.time; it.calm = performance.now(); now = t;
      if (leaving) { veil = Math.min(1, veil + dt / OUT); if (veil === 1) { leaving = false; return it.stop(); } } else if (veil) veil = Math.max(0, veil - dt / IN);
      const holds = !t && (!ready || it.busy && (held += dt) < LONGER); if (holds) { wait += dt; if (!ready && wait > WAIT) leaving = true; } // the band isn't here yet; if it doesn't come, the game begins without the shot
      else if (white < 0.75 && !leaving) { if (!t && wait) veil = 1; t += dt; if (!said && !it.quiet) { said = true; it.voice?.play(t); } }
      if (t >= TIME) return it.stop(); if (!ready || holds) return;
      const c = W.castle, first = !castle, end = ending = {from: camera.position.clone(), at: focus.clone(), fov: camera.fov, her: focus.clone()}; castle ||= {at: c.position.clone(), turn: c.rotation.y, haze: c.userData.hazeAmount.value};
      const own = {at: c.position.clone(), turn: c.rotation.y, haze: c.userData.hazeAmount.value}, v = camera3(t, end, castle.at, X(boss.x)), lens = Math.min(Math.max(1, 1.6 / camera.aspect), 1.7), wide = f => 2 * Math.atan(Math.tan(f * Math.PI / 360) * lens) * 180 / Math.PI, k = smooth(ROAD, HOME3, t);
      view = {at: v.at.clone(), to: v.to.clone(), fov: lerp(wide(v.fov), v.fov, v.own), haze: lerp(lerp(castle.haze, 0.25, smooth(UP, UP + 2, t)), own.haze, k), castle: castle.at.clone().lerp(own.at, k), turn: lerp(castle.turn, own.turn, k)};
      camera.position.x += v.base - focus.x; focus.x = v.base; camera.updateMatrixWorld();
      // The night is only in the picture: look() gives the clock back before the level takes its next step.
      clockLight = 2 - 0.75 * (1 - smooth(2.6, 4.4, t)) - 1.15 * smooth(UP + 1, LANDS - 0.4, t) - 0.85 * smooth(LANDS + 0.9, ROAD + 0.4, t); /* the cage of light still shines on the snow */ clock.light = clockLight; const dark = t < 14.2; /* the moon gives way to the sun while the clouds' own sky hides both */ if (dark) { clock.part = 'night'; clock.t = 34; } if ((first || dark !== wasDark) && window.views) window.views.fresh = true; wasDark = dark; // the sun comes up where it rises, and doesn't cross the sky first
    },
    /** she moves as the shot wants it, not as the game does. Gives false once the game has her again */
    leads(a, dt) { if (!on || !view || t >= AWAY) return false; acts(a, dt); return true; },
    look(dt, light) {
      if (!on || !view) return; clock.part = day.part; clock.t = day.t; clock.light = day.light; const c = W.castle; camera.fov = view.fov; camera.position.copy(view.at); camera.lookAt(V.copy(view.at).add(view.to)); camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); sea?.update(camera, t, smooth(UP + 1.4, LANDS - 1.4, t));
      c.visible = true; c.position.copy(view.castle); c.rotation.y = view.turn; c.userData.hazeAmount.value = view.haze; c.userData.relod(PHONE ? 1 : 0); W.far.visible = !(PHONE && t < UP - 0.1) /* behind the trees */; W.graze(focus.x, 99, 99); behind(t > UP && t < LANDS - 0.6); W.far.position.set(camera.position.x * 0.9, Math.max(0, view.at.y - 9) * FAR_UP, camera.position.z * 0.9 - 8); if (!set) return;
      const there = t < AWAY; for (const m of rocks()) if (there) m.g.visible = false; set.root.visible = true; stage(dt, light);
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
  const small = Math.min(1, w / h / 1.45, 39 / s.say.length) /* a long line stays inside the picture */, z = h * 0.056 * small, y = h * 0.865, at = t - s.from, out = soft((s.to - t) / 0.45);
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
