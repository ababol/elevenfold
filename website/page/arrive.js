// The arrival, in the game's own scene: out of the cloud, over the ship's rail down to the living floor, the landing, the leap to the road, through the gate, and into the camera of the tape.
// Nothing here is a second picture of the place: V.intro is the hook that the game's view offers (move: after its own camera, look: just before it draws).
import * as T from 'three';
import {load, figure, still as model} from './view/models.js';
import {newPerson} from './view/people.js';
import * as SHIP from './air/zeppelin.js';
import * as FILM from './air/film.js';
import {createSlices} from './slices.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, soft = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, ease5 = x => { x = clamp(x, 0, 1); return x * x * x * (x * (x * 6 - 15) + 10); };
export const HAND = 4.8, ROAD = .62; // ROAD: part of the arrival at which Sella stands on the road
//          // second of the tape at which the page's normal camera has the picture
const LAND = .5, DOWN = ROAD;       // parts of the arrival: the ship is down, Sella stands on the road
const GATE = -21.6, PROW = 8.43;

/* ---------- the cloud between the flight and the castle's floor: drawn over whichever of the two is on the canvas ---------- */
export function createCloud(R) {
  const scene = new T.Scene(), camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), u = {cover: {value: 0}, go: {value: 0}, day: {value: 0}, aspect: {value: 1.6}};
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({uniforms: u, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 st;void main(){st=position.xy;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `varying vec2 st;uniform float cover,go,day,aspect;
    float hash(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
    float fbm(vec2 p){mat2 r=mat2(1.6,1.2,-1.2,1.6);float a=0.,w=.52;for(int i=0;i<5;i++){a+=w*n2(p);p=r*p+3.1;w*=.5;}return a;}
    // three walls of cloud that come nearer and pass, so that the eye flies through them
    vec2 wall(vec2 p,float k){float f=fract(go+k),i=floor(go+k);vec2 q=p*mix(2.5,.55,f)+vec2(i*7.3+k*19.,i*3.1);float w=fbm(q+.9*vec2(fbm(q*1.3+go*.4),fbm(q*1.1+7.)));return vec2(w,sin(f*3.14159));}
    void main(){vec2 p=st*vec2(aspect,1.);float d=0.,l=0.,s=0.;
      for(int i=0;i<3;i++){vec2 a=wall(p,float(i)/3.),b=wall(p+vec2(-.09,.13),float(i)/3.);d+=a.x*a.y;l+=(a.x-b.x)*a.y;s+=a.y;}
      d/=s;l=clamp(.5+l/s*3.2+.18*st.y,0.,1.);
      float full=smoothstep(.9,1.,cover),a=max(full,smoothstep(0.,.34,d-1.02+cover*1.02+.12*(1.-st.y)*cover));
      float lum=clamp(l*.75+d*.42,0.,1.);
      vec3 eve=mix(mix(vec3(.30,.24,.45),vec3(.72,.40,.50),smoothstep(.1,.5,lum)),mix(vec3(.96,.55,.44),vec3(1.,.80,.60),smoothstep(.72,1.,lum)),smoothstep(.4,.8,lum));
      vec3 noon=mix(mix(vec3(.55,.70,.86),vec3(.76,.86,.95),smoothstep(.1,.5,lum)),vec3(.985,.975,.945),smoothstep(.42,.85,lum));
      gl_FragColor=vec4(mix(eve,noon,day),a);}`}));
  quad.frustumCulled = false; scene.add(quad); let time = 0;
  /** cover: 0 to 1. go: how far the ship is in it. day: 0 the evening outside, 1 the light of the floor */
  return {draw(dt, cover, go, day, still) { if (cover <= .001) return; if (!still) time += dt; u.cover.value = cover; u.go.value = go * 2.4 + time * .07; u.day.value = day; u.aspect.value = R.domElement.width / R.domElement.height; const auto = R.autoClear, tone = R.toneMapping, out = R.outputColorSpace; R.autoClear = false; R.toneMapping = T.NoToneMapping; R.outputColorSpace = T.LinearSRGBColorSpace; R.setRenderTarget(null); R.render(scene, camera); R.autoClear = auto; R.toneMapping = tone; R.outputColorSpace = out; }};
}

// The gate's model has a closed door in a deep frame. This cuts a clean arch through it: triangles on its edge are divided, what lies inside falls away
function open(from) {
  const g = from.clone(), names = Object.keys(g.attributes), data = names.map(n => { const o = g.attributes[n], raw = o.array || o.data.array, step = o.data ? o.data.stride : o.itemSize, off = o.offset || 0, d = []; for (let i = 0; i < o.count; i++) for (let j = 0; j < o.itemSize; j++) d.push(raw[i * step + off + j]); return d; }), size = names.map(n => g.attributes[n].itemSize), P = data[names.indexOf('position')], made = new Map(), keep = []; let count = g.attributes.position.count;
  const inside = (x, y) => y > .3 && (y < 2.42 ? Math.abs(x) : Math.hypot(x, y - 2.42)) < .95, half = (a, b) => { const k = a < b ? a + '/' + b : b + '/' + a; if (!made.has(k)) { data.forEach((d, i) => { for (let j = 0; j < size[i]; j++) d.push((d[a * size[i] + j] + d[b * size[i] + j]) / 2); }); made.set(k, count++); } return made.get(k); };
  const cut = (a, b, c, n) => { const at = [a, b, c].map(i => inside(P[i * 3], P[i * 3 + 1])), all = at.filter(Boolean).length, mid = inside((P[a * 3] + P[b * 3] + P[c * 3]) / 3, (P[a * 3 + 1] + P[b * 3 + 1] + P[c * 3 + 1]) / 3); if (all === 3 && mid) return; const big = Math.max(...[[a, b], [b, c], [c, a]].map(([i, j]) => Math.hypot(P[i * 3] - P[j * 3], P[i * 3 + 1] - P[j * 3 + 1]))); if (!all && !mid && (big < .4 || Math.min(...[a, b, c].map(i => Math.abs(P[i * 3]))) > .96 && P[a * 3] * P[b * 3] > 0 && P[a * 3] * P[c * 3] > 0) || !n || big < .05) { if (!mid) keep.push(a, b, c); return; } const x = half(a, b), y = half(b, c), z = half(c, a); cut(a, x, z, n - 1); cut(x, b, y, n - 1); cut(z, y, c, n - 1); cut(x, y, z, n - 1); };
  const ix = from.index.array; for (let i = 0; i < ix.length; i += 3) cut(ix[i], ix[i + 1], ix[i + 2], 5);
  names.forEach((n, i) => { const o = g.attributes[n]; g.setAttribute(n, new T.BufferAttribute(new (o.array || o.data.array).constructor(data[i]), size[i], o.normalized)); }); g.setIndex(keep); return g;
}

/* ---------- the arrival ---------- */
export async function createArrival({V, R, player, still, coarse}) {
  await load(['zeppelin', 'castle-gate'], '');
  const {scene, camera, focus} = V.debug, ship = figure('zeppelin'), hold = new T.Group(), rest = Object.fromEntries(ship.joints.map(j => [j.name, {at: [...j.at]}])), vapour = SHIP.makeAir(T);
  hold.rotation.order = 'YXZ'; hold.add(ship.root, vapour.group); ship.lod(0); scene.add(hold); vapour.update(0, {}, camera); /* gives the ship's material its mist now, before anything is compiled */
  // the gate of the floor stands on the road, where the town begins. Its closed door is taken out: she walks through
  const gate = model('castle-gate'); gate.traverse(m => { if (m.isMesh && m.geometry?.index) m.geometry = open(m.geometry); });
  gate.position.set(GATE, 0, 0); gate.rotation.y = -Math.PI / 2; scene.add(gate);
  const crew = [], seats = [[2.62, 2.5, 1.25], [2.35, -3.1, 1.5], [-2.55, 5.1, -1.3], [2.5, 5.9, .9]];
  ['knight-marta', 'archer-wren', 'builder-noor', 'archer-tobin'].forEach((n, i) => { try { const a = newPerson(n); scene.add(a.root); a.root.visible = false; crew.push({a, at: seats[i], i}); } catch {} });

  const S = {u: 0, on: false}, A = new T.Vector3(), B = new T.Vector3(), C = new T.Vector3(), D = new T.Vector3(), spot = new T.Vector3(), low = new T.Vector3(), own = {p: new T.Vector3(), l: new T.Vector3(), f: 34};
  let clock9 = 0, pose = null, lastU = -1, going = 0, kept = null, run = 0;
  const seconds = u => HAND * clamp((u - DOWN) / (1 - DOWN), 0, 1); S.second = seconds;
  const swing = t => soft(1.5, HAND - .1, t);
  /** the ship: high over the wheat, then down beside the road, and away again when she has left it */
  function sail(u) { const q = clamp(u / LAND, 0, 1), k = mix(q, soft(0, 1, q), .75), up = soft(DOWN, 1, u), kick = 8 * soft(LAND + .01, LAND + .075, u), bob = still ? 0 : Math.sin(clock9 * 1.35) * .1; return {x: mix(-54, -42.2, 1 - (1 - k) ** 1.35) - 9 * up - kick, kick, y: mix(21.5, 1.05, k) + 17 * up * up + 5 * up + bob, z: mix(21, 8.4, k) + 7 * up, yaw: Math.PI / 2 - .10 * (1 - k), pitch: .05 * Math.sin(Math.PI * q) * (1 - up) - .1 * up, roll: still ? 0 : .012 * Math.sin(clock9 * .9), speed: mix(.55, .05, soft(.6, 1, q)) + .3 * up, power: .62 - .3 * soft(.8, 1, q) + .3 * up}; }
  function place(u) { // where she is, and what she does there
    const jump = clamp((u - LAND - .015) / (DOWN - LAND - .015), 0, 1); hold.updateMatrixWorld(true); A.set(-.22, 3.98, PROW).applyMatrix4(hold.matrixWorld); A.x += sail(u).kick; // the ship gives way a little under her leap
    if (jump <= 0) { pose = 'rail'; return spot.copy(A); }
    const x = p.x * .05, y = (312 - p.y) * .05; if (jump >= 1) { pose = null; return spot.set(x, y, 0); }
    pose = 'jump'; run = jump; const j = jump; return spot.set(mix(A.x, x, j), mix(A.y, y, j) + 4 * 1.7 * j * (1 - j), mix(A.z, 0, soft(0, 1, j)));
  }
  function eye(u, t) {
    const aspect = camera.aspect, tall = aspect < 1, q = soft(0, LAND, u), leave = soft(LAND - .01, DOWN + .07, u);
    // over her shoulder at the rail
    A.set(mix(.1, .5, q), mix(2.5, 2.05, q) + (tall ? .9 : 0), tall ? 5.6 : mix(4.7, 5, q));
    low.copy(spot); if (pose === 'jump') low.y -= 4 * 1.1 * run * (1 - run);
    C.copy(low).add(A); B.set(spot.x + (tall ? 8 : mix(30, 21, q)), tall ? -5 : 0, tall ? 0 : -5); B.sub(C).normalize(); D.set(spot.x, spot.y + .75, spot.z).sub(C).normalize(); D.lerp(B, tall ? .38 : .43).normalize(); // she stands on one side of the picture, the town on the other
    own.p.copy(C); own.l.copy(C).addScaledVector(D, 12); own.f = 49;
    if (leave > 0) { // behind her on the road, through the gate
      // round her in a half circle, so that she stays in the middle of the picture while she leaps
      const far = tall ? 5.4 : 4.7, b0 = Math.atan2(A.z, A.x), b1 = Math.PI - .15 * (1 - soft(.6, 1.8, t)), b = mix(b0, b1, leave), r = mix(Math.hypot(A.x, A.z), far, leave) + Math.sin(leave * Math.PI) * 2.2; own.p.set(low.x + Math.cos(b) * r, low.y + mix(A.y, 2.15 - .15 * soft(.8, 2, t), leave) + Math.sin(leave * Math.PI) * .7, low.z + Math.sin(b) * r);
      D.set(spot.x + 7, spot.y + 1.55, spot.z - .3); own.l.lerp(D, leave); if (pose === 'jump') own.l.lerp(D.set(spot.x + 1.2, spot.y + .5, spot.z - .4), .85 * Math.sin(leave * Math.PI) ** .6); // she leaps, the camera follows her
      own.f = mix(49, 50, leave);
    }
    const lens = (f, l = 1.6) => 360 / Math.PI * Math.atan(Math.tan(f * Math.PI / 360) * clamp(l / aspect, 1, 1.62));
    own.f = lens(own.f);
    const turn = clamp((t - ROUND) / (HAND - .1 - ROUND), 0, 1); if (turn > 0) round(ease5(turn));
  }
  // Round her into the game's own view, which the camera holds already. Not two pictures mixed: the camera goes round HER, farther and farther away, and is turned so that she glides over the picture from her place in the one view to her place in the other. So she can never leave it
  const ROUND = 1.9, up = new T.Vector3(0, 1, 0), her = new T.Vector3(), F = new T.Vector3(), Q = new T.Vector3(), W = new T.Vector3();
  const inside = v => Math.abs(v) < .56 ? v : Math.sign(v) * (.56 + .16 * Math.tanh((Math.abs(v) - .56) / .16)); // the game's view does not show her yet: near its edge
  const seat = (eye, to, f) => { const h = Math.tan(f * Math.PI / 360); F.copy(to).sub(eye).normalize(); Q.crossVectors(F, up).normalize(); W.copy(her).sub(eye); const z = W.dot(F), x = W.dot(Q); Q.cross(F); return [x / z / h / camera.aspect, W.dot(Q) / z / h]; };
  function round(s) {
    const N = camera.position, look = focus; if (s > .9999) { own.p.copy(N); own.l.copy(look); own.f = camera.fov; return; }
    her.set(spot.x, spot.y + 1, spot.z); const a = seat(own.p, own.l, own.f), b = seat(N, look, camera.fov), last = soft(.9, 1, s), x0 = own.p.x - her.x, z0 = own.p.z - her.z, x1 = N.x - her.x, z1 = N.z - her.z;
    let a0 = Math.atan2(z0, x0); if (a0 < 0) a0 += 2 * Math.PI; const g = mix(a0, Math.atan2(z1, x1), s), r0 = Math.hypot(x0, z0), r1 = Math.hypot(x1, z1), r = mix(r0 ** (1 - s) * r1 ** s, mix(r0, r1, s), .4), tan = f => Math.tan(f * Math.PI / 360);
    own.f = 360 / Math.PI * Math.atan(tan(own.f) ** (1 - s) * tan(camera.fov) ** s); own.p.set(her.x + Math.cos(g) * r, mix(own.p.y, N.y, s), her.z + Math.sin(g) * r);
    // the one direction, without any roll, in which she stands at this place of the picture
    const cx = mix(a[0], mix(inside(b[0]), b[0], last), s) * tan(own.f) * camera.aspect, cy = mix(a[1], b[1], s) * tan(own.f); W.copy(her).sub(own.p).normalize(); const n = Math.hypot(cx, cy, 1), tip = Math.asin(clamp(W.y * n / Math.hypot(cy, 1), -1, 1)) - Math.atan(cy), way = Math.atan2(W.z, W.x) - Math.atan2(cx, Math.cos(tip) - cy * Math.sin(tip));
    own.l.set(Math.cos(way) * Math.cos(tip), Math.sin(tip), Math.sin(way) * Math.cos(tip)).multiplyScalar(12).add(own.p);
  }
  let bend = null, back = 0; const seen = []; // back from the tape: the two cameras never stand in quite the same place, so the difference is carried along and fades
  S.enter = (glides = false, same = false) => { S.on = V.intro.on = true; V.intro.move = move; V.intro.look = look; hold.visible = true; if (glides) { lastU = 1; back = 1; bend = {p: camera.position.clone(), l: focus.clone(), f: camera.fov}; if (seen.length > 1 && seen[1].p.distanceTo(seen[0].p) < 3) for (const k of ['p', 'l']) bend[k].add(seen[1][k]).sub(seen[0][k]); /* and at the same speed */ } else { V.views.fresh = !same; V.views.snap = true; lastU = -1; back = 0; } };
  S.leave = () => { S.on = V.intro.on = false; V.intro.move = V.intro.look = () => {}; hold.visible = false; for (const c of crew) c.a.root.visible = false; };
  let step = 0;
  function move(dt) {
    const u = S.u, s = sail(u); step = dt; hold.position.set(s.x, s.y, s.z); hold.rotation.set(s.pitch, s.yaw, s.roll);
    for (const n in rest) { const j = ship.J[n]; j.position.set(...rest[n].at); j.rotation.set(0, 0, 0); j.scale.setScalar(1); }
    SHIP.pose(ship.J, {t: clock9, spin: clock9 * 1.6, rudder: 0, climb: -.4 * (1 - soft(.3, LAND, u)), door: 0, ropes: soft(.36, LAND, u) * (1 - soft(DOWN, DOWN + .06, u)), still, ...s}); hold.updateMatrixWorld(true); vapour.update(clock9, s, camera);
    place(u); const at = player.step / 120, t = Math.abs(seconds(u) - at) < .05 ? seconds(u) : at; eye(u, t); if (back > 0) { if (bend) { bend.p.sub(own.p); bend.l.sub(own.l); bend.f -= own.f; S.bend = bend; bend = null; } const k = soft(0, 1, back), b = S.bend; own.p.addScaledVector(b.p, k); own.l.addScaledVector(b.l, k); own.f += b.f * k; back = Math.max(0, back - dt / .7); } camera.position.copy(own.p); camera.up.set(0, 1, 0); camera.lookAt(own.l); camera.fov = own.f; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    if (swing(t) < 1) focus.set(mix(spot.x + 13 * (1 - soft(.45, .7, u)) + 5, focus.x, swing(t)), mix(3, focus.y, swing(t)), 0);
  }
  function look() {
    const hero = V.debug.hero, now9 = V.debug.sky3.now;
    if (pose) {
      const yaw = pose === 'rail' ? hold.rotation.y + .5 : mix(hold.rotation.y + .5, Math.PI / 2, run);
      if (pose === 'rail') hero.update(step, {mode: 'stand', pose: FILM.poses.prow, look: 1, wonder: 0, wind: 1, yaw, run: 0, speed: 0, face: 1, time: clock9}); else hero.update(step, {mode: 'air', vy: mix(-260, 330, run), flip: 0, run: 0, speed: 200, face: 1, time: clock9, yaw});
      hero.root.position.copy(spot); if (pose === 'rail') hero.root.rotation.y = yaw; hero.root.visible = true; hero.root.updateMatrixWorld(true); hero.lit(camera, R, D.copy(spot).setY(spot.y + .9), now9);
    }
    for (const {a, at, i} of crew) { const seen = S.u < .9; a.root.visible = seen; if (!seen) continue; a.root.position.set(at[0], SHIP.lift(at[1]), at[1]).applyMatrix4(hold.matrixWorld); a.update(step, {mode: S.u > LAND + .02 && S.u < .8 ? 'cheer' : 'stand', time: clock9 + i * .7, face: 1, seed: i * .3, run: 0, speed: 0, yaw: hold.rotation.y + at[2]}); a.root.updateMatrixWorld(true); a.lit(camera, R, D.copy(a.root.position).setY(a.root.position.y + .85), now9); }
  }
  /** Draws the arrival at u, 0 to 1. The rules stand at the tape's first second until she is on the road. Until then the free people walk to where the tape finds them */
  S.draw = (dt, u) => {
    S.u = u; if (!still) clock9 += dt; if (lastU < 0 || Math.abs(u - lastU) > .25) V.views.snap = true; going = Math.abs(u - lastU) > 1e-5 ? .25 : Math.max(0, going - dt); lastU = u;
    player.seek(seconds(u) * 120); window.FILM?.at?.(seconds(u)); const left = clamp(DOWN - u, 0, 1) * 26, was = [], at = {x: p.x, y: p.y, now}; now = at.now + clock9;
    if (left > 0) for (const f of folk) if (f.mode === 'stand' && !f.inside && f.y === 312) { const way = f.look % 2 ? 1 : -1, far = Math.max(0, left - (f.seed * 5)) * 26; was.push([f, f.x, f.mode, f.run, f.face]); f.x -= way * far; f.back = 1.15 * soft(0, 5, left); /* a step deeper: nobody walks between her and the camera */ f.run += far; f.face = far ? way : f.face; if (far > 0 && going > 0) f.mode = 'go'; }
    if (pose || u < DOWN) { p.x = Math.max(p.x, -540); }
    const gone = u < .97 ? folk.filter(f => f.job === 'builder' && f.look === 2 && !f.inside) : []; for (const f of gone) f.inside = true; // the one who goes fishing would walk right between the camera and her; when they are out of the picture they are back
    try { V.draw3(dt, false); } finally { for (const f of gone) f.inside = false; now = at.now; p.x = at.x; p.y = at.y; for (const [f, x, m, r, d] of was) { f.x = x; f.mode = m; f.run = r; f.face = d; f.back = 0; } }
  };
  /** the clock of wind and water has gone on during the arrival: the tape's pictures keep that lead, so that no sail jumps */
  S.lead = f => { const at = now; now = at + clock9; try { f(); } finally { now = at; } seen.push({p: camera.position.clone(), l: focus.clone()}); if (seen.length > 2) seen.shift(); };
  /** everything that the graphics card has to learn, before anybody sees it: shaders first, side by side, then hidden pictures of the places on the way */
  S.warm = async (before, after, gently, each) => {
    const pause = () => new Promise(r => setTimeout(r, 60)); before(); S.enter(); S.u = 0; camera.updateMatrixWorld(); R.setRenderTarget(V.debug.screen.main); const ready = R.compileAsync ? R.compileAsync(scene, camera).catch(() => {}) : null; R.setRenderTarget(null); S.leave(); after(); await Promise.race([ready, new Promise(r => setTimeout(r, 6000))]); await gently?.(); /* the first draw of a program costs 30 ms even when it is built: a few in each picture, so that the flight goes on */
    const {main} = V.debug.screen, slices = window.SLICES = createSlices(R, each, to => !to || to === main || !!to.again);
    await slices.run([.05, .45, .8, 1].map(u => same => { before(); S.enter(false, same); V.debug.screen.fresh = true; /* with reflection and shadows */ S.draw(0, u); S.leave(); after(true); }));
  };
  S.leave(); return S;
}
