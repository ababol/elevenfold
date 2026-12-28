// The opening of the game (Arnaud, 28 December 2026: the story of the trailer, "coherent with the game", "smooth travelling camera", "use the philarmoney back to ground floor so band vanish from it"). One shot without a cut, 15 seconds, in the real level:
// at night the band plays in The Shell and Sella listens; cages of light close round them, on the beats of their song, and carry them up to the castle, one after the other; the camera follows the last one, and while the day breaks it pulls straight back down to Sella, who is alone. It ends exactly where the game's own camera is, on any screen.
// Each time the player starts a new game from the title screen (Arnaud, 26 December 2026: "i would like to play the intro again when you manually start a new game"), not on Continue and not on another try after dying; any key, click or button skips it. Nerys is not in it: her place is empty, and nothing says why.
// The Shell stands left of the road, behind the rocks where nobody can walk or look, and only while the opening runs. The level goes on meanwhile, but the day doesn't: the night is only in the picture.
//   const intro = createOpening({camera, W, focus, still, scene, renderer, her, loaded});   bring() fetches the hall and the band ahead; move(dt, white) after the game's camera has been set, look(dt, light) right before the picture is drawn, draw(pen) on the flat canvas
import * as T from 'three';
import {clamp01, smooth, lerp} from '../view/kit.js';
import {PHONE} from '../view/mat.js';
import {newPerson, loadBand, lightReady} from '../view/people.js';
import {createHall, loadHall} from '../view/hall.js';
import {H} from '../view/band.js';
const OFF = 'elevenfold-no-opening', WAIT = 8, OUT = 0.25, IN = 0.5; // WAIT: seconds it waits for the band to load; OUT, IN: the short dark moment when it is skipped; OFF: tests set this in localStorage, or the shot takes their first key
const TIME = 15.5, SONG = 256 / 3, BEAT = 1.5, HALL_AT = -36.75; // SONG: seconds into the band's song (its loudest part is at 32 bars: opening/voice.mp3 begins there); HALL_AT: metres, as on every other floor
// When each cage has closed, in beats of the song: slowly, then faster, and Linnea with her guitar a moment later than the others. In voice.mp3 their instrument stops there (tools: the project's files, band-intro/).
const TAKEN = [3, 4.5, 5.5, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 11].map(b => b / BEAT), LAST = TAKEN.at(-1);
const CLOSE = 0.5, HOLD = 0.22, FLY = 2.1; // seconds: the cage grows round them, stands still, and is on its way up
const UP = LAST + 0.55, THERE = 10.1, BACK = 10.3, HOME = 15; // the camera leaves the hall, is at the castle, pulls back, and stands still over the road
const FAR_UP = 0.9; // how much of its height the far land rises with the camera: the mountains stay on the horizon, or nothing would be there up at the castle
// Where the lamp of each floor stands on the castle: to the side of its middle, and in front of it (measured on castle.glb), from the ground floor up.
const SPOTS = [[-4, 18.6], [1.7, 59.7], [-11.9, 37], [1.9, 42.9], [-5.2, 24.4], [-7.4, 17.3], [1.6, 18.7], [-8.6, 11.8], [-2.4, 12.4], [-2.4, 14.1], [-7.3, 9.9]];
const LINES = [{from: 2.1, to: 6.9, said: 1.7, say: 'They locked up the music'}, {from: 10.8, to: 14.6, said: 1.1, say: 'Free the band'}];

const L1 = new T.Vector3(), L2 = new T.Vector3(); let ending = null;
const ease = t => { t = clamp01(t); return t * t * t * (t * (t * 6 - 15) + 10); }, V = new T.Vector3(), M = new T.Matrix4(), Q = new T.Quaternion(), P = new T.Vector3(), Z = new T.Vector3(), C = new T.Color();
// adds light without touching alpha, which holds the outline strength (view.js)
const LIGHTEN = {transparent: true, depthWrite: false, fog: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor};

/* ---------- the cages, the lights they become, and the eleven lamps on the castle ---------- */
const BARS = 9, WIDE = 0.86, HIGH = 2.5, TAIL = 36;
function createCages(count) {
  const root = new T.Group(), cold = new T.MeshBasicMaterial({color: '#9db8ff', ...LIGHTEN}), many = (g, n) => { const m = new T.InstancedMesh(g, cold, n); m.frustumCulled = false; m.renderOrder = 6; m.setColorAt(0, C.set(0)); root.add(m); return m; };
  const bars = many(new T.CylinderGeometry(0.02, 0.02, 1, 5).translate(0, 0.5, 0), BARS * count), rings = many(new T.TorusGeometry(WIDE, 0.026, 6, 40).rotateX(Math.PI / 2), 2 * count);
  const veil = new T.InstancedMesh(new T.CylinderGeometry(WIDE, WIDE, 1, 24, 1, true).translate(0, 0.5, 0), new T.ShaderMaterial({...LIGHTEN, side: T.DoubleSide, vertexShader: 'varying vec2 u;varying float e;varying vec3 k;void main(){u=uv;k=instanceColor;vec4 m=modelViewMatrix*instanceMatrix*vec4(position,1.);e=abs(dot(normalize(normalMatrix*normal),normalize(m.xyz)));gl_Position=projectionMatrix*m;}', fragmentShader: 'varying vec2 u;varying float e;varying vec3 k;void main(){gl_FragColor=vec4(vec3(.32,.46,1.)*k*(.25+.75*pow(1.-u.y,1.5))*(1.-.75*e),1.);}'}), count); veil.frustumCulled = false; veil.renderOrder = 5; veil.setColorAt(0, C.set(0)); root.add(veil);
  // Points of light: for each of them the head and its tail, and the lamp that stays on the castle.
  const n = count * (TAIL + 1), g = new T.BufferGeometry(), at = new Float32Array(n * 3), how = new Float32Array(n * 4); g.setAttribute('position', new T.BufferAttribute(at, 3)); g.setAttribute('how', new T.BufferAttribute(how, 4)); g.setAttribute('core', new T.BufferAttribute(new Float32Array(n).map((_, i) => +(i % (TAIL + 1) === 0 || i % (TAIL + 1) === TAIL)), 1)); // how: colour, and size as a part of the picture's height
  const lights = new T.Points(g, new T.ShaderMaterial({...LIGHTEN, uniforms: {high: {value: 540}}, vertexShader: 'attribute vec4 how;attribute float core;varying vec3 k;varying float c;uniform float high;void main(){k=how.rgb;c=core;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=how.a*high;if(how.a<=0.)gl_Position=vec4(2.,2.,2.,1.);}', fragmentShader: 'varying vec3 k;varying float c;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;float a=pow(1.-r,3.);gl_FragColor=vec4(k*(a*.7+c*smoothstep(.2,.08,r)*1.6),1.);}'})); lights.frustumCulled = false; lights.renderOrder = 7; root.add(lights);
  const put = (m, i, x, y, z, sx, sy, sz, power) => { m.setMatrixAt(i, M.compose(P.set(x, y, z), Q.identity(), Z.set(sx, sy, sz))); m.setColorAt(i, C.setScalar(power)); };
  return {root, high: v => { lights.material.uniforms.high.value = v; },
    /** cage i at x, y, z: high 0 to 1 how far it has grown, power its light, size */
    cage(i, x, y, z, high, power, size, turn) {
      const h = Math.max(0.001, HIGH * high * size); for (let b = 0; b < BARS; b++) { const a = b / BARS * 6.2832 + turn; put(bars, i * BARS + b, x + Math.sin(a) * WIDE * size, y, z + Math.cos(a) * WIDE * size, size, h, size, power); }
      put(rings, i * 2, x, y + 0.03, z, size, size, size, power * 1.2); put(rings, i * 2 + 1, x, y + h, z, size, size, size, power * (high > 0.02 ? 1.2 : 0)); put(veil, i, x, y, z, size, h, size, power);
    },
    light(i, j, p, r, g, b, size) { const q = i * (TAIL + 1) + j; at[q * 3] = p.x; at[q * 3 + 1] = p.y; at[q * 3 + 2] = p.z; how[q * 4] = r; how[q * 4 + 1] = g; how[q * 4 + 2] = b; how[q * 4 + 3] = size; },
    done() { for (const m of [bars, rings, veil]) m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; g.attributes.position.needsUpdate = g.attributes.how.needsUpdate = true; },
    end() { root.removeFromParent(); for (const m of [bars, rings, veil]) { m.geometry.dispose(); m.dispose(); } cold.dispose(); veil.material.dispose(); g.dispose(); lights.material.dispose(); },
  };
}
// Playing, and locked up in the cage: one pose melts into the other while it closes.
const kept = [];
function pose({play, locked}, b, shut, now) {
  return f => {
    const home = () => { for (const j of f.joints) { const J = f.J[j.name]; J.position.fromArray(j.at); J.rotation.set(0, 0, 0); J.scale.setScalar(1); } }, k = locked ? shut : 0;
    if (k < 1) { home(); play(f.J, b, H); } if (k > 0) { if (k < 1) f.joints.forEach((j, i) => { const J = f.J[j.name], o = kept[i] ||= {p: new T.Vector3(), q: new T.Quaternion(), s: new T.Vector3()}; o.p.copy(J.position); o.q.copy(J.quaternion); o.s.copy(J.scale); }); home(); locked(f.J, now * BEAT * 0.5, H); if (k < 1) f.joints.forEach((j, i) => { const J = f.J[j.name], o = kept[i]; J.position.lerp(o.p, 1 - k); J.quaternion.slerp(o.q, 1 - k); J.scale.lerp(o.s, 1 - k); }); }
    if (f.J.flame) { const w = Math.sin(now * 4.7 + b) * 0.5 + Math.sin(now * 11 + 1) * 0.3; f.J.flame.scale.set(1 + w * 0.05, 1 + w * 0.12, 1 + w * 0.05).multiplyScalar(Math.max(0.001, 1 - shut)); f.J.flame.rotation.z = w * 0.07; }
  };
}

/* ---------- the camera ---------- */
// end: the game's own camera {from, at, fov}; c: where the castle stands. Gives where the eye is, which way it looks (a unit vector) and its lens.
const way = {at: new T.Vector3(), to: new T.Vector3(), fov: 40, base: 0};
const A = {from: new T.Vector3(HALL_AT + 0.4, 2.5, 8.2), at: new T.Vector3(HALL_AT, 2.75, -4)}, B = {from: new T.Vector3(HALL_AT + 3.4, 3.1, 15.5), at: new T.Vector3(HALL_AT + 4.6, 5.3, -4)}, D1 = new T.Vector3(), D2 = new T.Vector3(), E1 = new T.Vector3();
function camera3(t, end, c) {
  const near = E1.set(c.x - 29, c.y + 12, c.z + 322);
  if (t < BACK) {
    const a = ease(t / (LAST - 0.2)) * 0.96 + 0.04 * clamp01(t / LAST), u = clamp01((t - UP) / (THERE - UP)), go = ease(u); // back from the band until everybody is in the picture, then up and after the last light
    way.at.lerpVectors(A.from, B.from, a); D1.lerpVectors(A.at, B.at, a).sub(way.at).normalize();
    if (go > 0) { const rise = 1 - (1 - go) ** 2.2; D2.set(c.x - near.x, c.y + 19 - near.y, c.z - near.z).normalize(); way.at.set(lerp(way.at.x, near.x, go), lerp(way.at.y, near.y, rise) + 10 * Math.sin(Math.PI * Math.min(1, u * 1.15)) * (1 - go), lerp(way.at.z, near.z, go)); D1.lerp(D2, ease(u * 1.2)).normalize(); }
    way.to.copy(D1); way.fov = lerp(lerp(38, 42, a), 26, go); way.base = lerp(way.at.x, end.from.x, ease((u - 0.5) * 2)); if (t > UP) way.base = Math.min(way.base, end.from.x); return way;
  }
  const rest = pull(clamp01((t - BACK) / (HOME - BACK))); D1.copy(end.at).sub(end.from).normalize(); D2.set(c.x - near.x, c.y + 19 - near.y, c.z - near.z).normalize();
  way.at.set(lerp(end.from.x, near.x, rest), lerp(end.from.y, near.y, rest ** 0.62), lerp(end.from.z, near.z, rest)); way.to.copy(D1).lerp(D2, smooth(0, 0.55, rest ** 0.5)).normalize(); way.fov = lerp(end.fov, 26, rest ** 0.7); way.base = end.from.x; return way;
}
// 1 to 0: starts softly, is fast, and settles for a long time
const pull = u => { const v = u < 0.16 ? u * u / 0.32 : u - 0.08, k = v / 0.92; return (1 - k) ** 3.2; };

export function createOpening({camera, W, sky, focus, still, scene, renderer, her, loaded}) {
  let on = false, t = 0, wait = 0, ready = false, veil = 0, leaving = false, castle = null, day = null, view = null, said = false, coming = null, set = null, now = 0;
  const off = () => { try { return !!localStorage.getItem(OFF); } catch { return false; } }, ELEVEN = TWELVE_UP.filter(n => n !== 12).reverse(); // the last floor's musician goes first, Linnea last: so the song loses them in the order in which it gets them back
  const rocks = () => W.marks.filter(m => m.x < HALL_AT + 14 && m.x > HALL_AT - 16);
  async function fetchAll() {
    await loaded.catch(() => {}); await lightReady(); const [, all] = await Promise.all([loadHall(), loadBand()]); if (!all) throw Error('no band in this build');
    const root = new T.Group(), hall = createHall({scene, still, at: HALL_AT, players: ELEVEN}), cages = createCages(ELEVEN.length); hall.first(); root.visible = hall.root.visible = false; root.add(cages.root); scene.add(root);
    const band = []; for (const n of ELEVEN) { const a = newPerson(`mate-${n}`, false, true); a.root.visible = false; if (PHONE) thin(a.root); scene.add(a.root); band.push({n, a, how: all[n], seat: hall.seat(n)}); await new Promise(ok => setTimeout(ok, 0)); }
    set = {root, hall, cages, band}; ready = true;
  }
  // From up there the castle hangs in front of the mountains, although it is further away: the sky and they are drawn first and hide nothing.
  let back = false; const behind = on => { if (on === back) return; back = on; sky.renderOrder = on ? -30 : 10; for (const m of W.farMats) m.depthWrite = !on; W.far.traverse(o => { if (o.isMesh) o.renderOrder = on ? -20 : 0; }); };
  function away() { behind(false); W.far.visible = true; if (!set) return; set.root.visible = set.hall.root.visible = false; set.hall.update(0, 0, {show: false}); for (const m of set.band) m.a.root.visible = false; for (const m of rocks()) m.g.visible = true; if (PHONE) free(); }
  // phones: eleven people 50 points high need no drawn line round each part, a quarter of all triangles in front of the hall
  const thin = root => { const lines = []; root.traverse(o => { if (o.isMesh && o.material.type === 'MeshBasicMaterial') lines.push(o); }); for (const o of lines) o.removeFromParent(); };
  // phones: the graphics chip forgets the band and the hall again; whoever starts another new game waits a moment for them
  const free = () => { for (const r of [set.hall.root, ...set.band.map(m => m.a.root)]) r.traverse(o => { if (!o.isMesh) return; o.geometry.dispose(); if (o.isSkinnedMesh) o.material.map?.dispose(); }); };
  const path = (m, i, q, out) => { // the way of one light, q: 0 to 1, from the seat out of the hall and over the trees to its floor of the castle
    const s = m.seat, e = castle.at, k = ELEVEN.length - 1 - i, a = 1 - q, x3 = e.x + SPOTS[k][0], y3 = e.y - 34 + k * 9.4, z3 = e.z + SPOTS[k][1] + 1.5;
    return out.set(a * a * a * s.x + 3 * a * a * q * (s.x * 1.02 + 1.5) + 3 * a * q * q * (s.x + 40) + q * q * q * x3, a * a * a * (s.y + 1.2) + 3 * a * a * q * 15 + 3 * a * q * q * (e.y * 0.9) + q * q * q * y3, a * a * a * s.z + 3 * a * a * q * 6 + 3 * a * q * q * -260 + q * q * q * z3);
  };
  // Linnea's light, the last one, flies ahead of the camera and shows it the way. at: a time of the shot
  const ahead = (m, i, at, end, out) => {
    const q = clamp01((at - TAKEN[i] - HOLD) / FLY); path(m, i, q ** 1.7, out); const k = smooth(UP - 0.15, UP + 0.45, at); if (!k) return out;
    const s = clamp01((at - UP + 0.15) / (LAST + HOLD + FLY - UP + 0.15)), v = camera3(Math.min(at, BACK - 0.01), end, castle.at), spot = path(m, i, 1, L1).sub(v.at), far = spot.length(), w = s * s * (3 - 2 * s);
    L2.copy(v.to); L2.y -= 0.1 + 0.1 * Math.sin(at * 3.1); L2.x += 0.1 * Math.sin(at * 4.3 + 1); L2.normalize().lerp(spot.divideScalar(far), w).normalize().multiplyScalar(11 * (far / 11) ** w).add(v.at); return out.lerp(L2, k);
  };
  function stage(dt, light) {
    const {hall, cages, band} = set, b = (SONG + t) * BEAT, here = Array(12).fill(0), night = smooth(0.35, 1, clockLight), shown = t < THERE, near = Math.min(1, 340 / camera.position.distanceTo(castle.at)) /* their lamps grow with the castle */; cages.high(renderer.domElement.height);
    for (const [i, m] of band.entries()) {
      const at = TAKEN[i], shut = ease((t - at + CLOSE) / CLOSE), q = clamp01((t - at - HOLD) / FLY), w = q ** 2.3, small = smooth(0.0, 0.34, q), a = m.a, s = m.seat; here[m.n - 1] = 1 - shut;
      path(m, i, w, V); const x = V.x, y = V.y - 1.2, z = V.z, size = 1 - small; a.root.visible = shown && size > 0.02;
      if (a.root.visible) { a.root.position.set(x, y + small * 1.2, z); a.root.scale.setScalar(size); a.update(dt, {time: now, wind: 1 + small * 3, pose: pose(m.how, b, shut, now)}); a.root.rotation.y = s.turn * (1 - small) + small * 2.4; a.flash.w = 0.9 * Math.exp(-Math.max(0, t - at) * 7) * (t > at ? 1 : 0) + small * 1.2; a.lit(camera, renderer, P.set(x, y + 0.9, z), light); }
      const flash = t > at ? Math.exp(-(t - at) * 5) : 0; cages.cage(i, x, y + small * 1.2, z, shut, shown && shut > 0 && size > 0.02 ? 0.55 * shut + 1.6 * flash + small * 0.5 : 0, Math.max(0.02, size), now * 0.25 + i);
      const bright = smooth(0.03, 0.3, q), there = smooth(0.94, 1, q), arrive = q >= 1 ? Math.exp(-(t - at - HOLD - FLY) * 3) : 0;
      for (let j = 0; j < TAIL; j++) { const last = i === band.length - 1, back = clamp01((t - j * 0.014 - at - HOLD) / FLY), p = last ? ahead(m, i, t - j * 0.0028, ending, V) : path(m, i, back ** 2.3, V), f = (1 - j / TAIL) ** 1.6 * bright * (1 - there); cages.light(i, j, p, 1.15 * f, 0.82 * f, 0.42 * f, f > 0.004 ? (0.075 - (last ? 0.015 : 0.045) * q) * (last ? 1.3 - 0.5 * j / TAIL : 1 - 0.55 * j / TAIL) : 0); }
      const glow = there * (0.55 + 0.45 * night) * (1 - smooth(BACK + 1.6, BACK + 3.2, t)) + arrive * 1.5; path(m, i, 1, V); cages.light(i, TAIL, V, 1.2 * glow, 0.85 * glow, 0.45 * glow, glow > 0.01 ? (0.05 + 0.08 * arrive) * near : 0); // the lamp that stays on their floor
    }
    cages.done(); hall.update(dt, now, {show: shown, dark: smooth(0.4, 1.2, clockLight), lod: 0, beat: b, open: 1 - 0.75 * smooth(TAKEN[2], LAST + 1, t), here});
  }
  let clockLight = 0;
  const it = {
    calm: 0, // since when the castle floats: it stands still during the shot, and then starts softly from there
    voice: null, // {play(from), stop()}, given by main.js: the band's song, how it loses them, and the storyteller
    get on() { return on; }, get time() { return t; }, set time(v) { t = v; } /* for the tests */, TIME,
    /** how loud the level's own song may be meanwhile: it comes with the day */
    get song() { return on ? smooth(BACK + 0.5, HOME, t) : 1; },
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
      const c = W.castle, first = !castle, end = {from: camera.position, at: focus, fov: camera.fov}; ending = {from: camera.position.clone(), at: focus.clone(), fov: camera.fov}; castle ||= {at: c.position.clone(), turn: c.rotation.y, haze: c.userData.hazeAmount.value};
      const own = {at: c.position.clone(), turn: c.rotation.y, haze: c.userData.hazeAmount.value}, v = camera3(t, end, castle.at), lens = Math.min(Math.max(1, 1.6 / camera.aspect), 1.7), wide = f => 2 * Math.atan(Math.tan(f * Math.PI / 360) * lens) * 180 / Math.PI, k = smooth(BACK + 0.5, HOME, t);
      view = {at: v.at.clone(), to: v.to.clone(), fov: t < BACK ? wide(v.fov) : v.fov + (wide(26) - 26) * clamp01((v.fov - end.fov) / (26 - end.fov)), haze: lerp(lerp(castle.haze, 0.05, smooth(UP, THERE, t)), own.haze, k), castle: castle.at.clone().lerp(own.at, k), turn: lerp(castle.turn, own.turn, k)};
      camera.position.x += v.base - focus.x; focus.x = v.base; camera.updateMatrixWorld();
      // The night is only in the picture: look() gives the clock back before the level takes its next step.
      clockLight = 2 * (1 - smooth(THERE - 0.6, HOME - 1.2, t)); clock.light = clockLight; if (clockLight > 0.9) { clock.part = 'night'; clock.t = 34; } if (first && window.views) window.views.fresh = true;
    },
    look(dt, light) {
      if (!on || !view) return; clock.part = day.part; clock.t = day.t; clock.light = day.light; const c = W.castle; camera.fov = view.fov; camera.position.copy(view.at); camera.lookAt(V.copy(view.at).add(view.to)); camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
      c.visible = true; c.position.copy(view.castle); c.rotation.y = view.turn; c.userData.hazeAmount.value = view.haze; c.userData.relod(PHONE ? 1 : 0); W.far.visible = !(PHONE && t < UP - 0.1) /* behind the trees */; W.graze(focus.x, 99, 99); behind(t > UP && t < HOME - 1); W.far.position.set(camera.position.x * 0.9, Math.max(0, view.at.y - 9) * FAR_UP, camera.position.z * 0.9 - 8); if (!set) return;
      const there = t < THERE; for (const m of rocks()) if (there) m.g.visible = false; set.root.visible = true; stage(dt, light);
      if (there) { const a = her(); if (a) { a.root.position.set(HALL_AT + 8.1, 0, 3.2); a.root.rotation.y = Math.PI + 1; } } // she listens, in front of the stage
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
