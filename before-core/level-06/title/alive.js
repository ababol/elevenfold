// Sella's little life on the night garden's bank: her eyes and head follow the cursor, and now and then she walks a few steps
// or lights the campfire and sits down beside it to play the banjo with the menu's song, fish in the river, cook her fish and eat it. Her lips sing the words of the song. She does not jump: this is a calm place (Arnaud, 2026-12-24). Everything is measured in metres from `base`, the middle of the scene.
import {newFishing} from './fishing.js';
import {props} from './props.js';
import {newBanjo} from './banjo.js';
import {lips, hands, untilWord, untilNote} from './song.js';
const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), soft = v => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); };
const WALK = 0.95, REST = [6, 10], BURN = 16, LIE = 0.03;       // metres a second; seconds between two things she does, and the fire lasts after she left
const BANK = 2.78;                                             // the clear strip in front of the flowers
const EYES = [[[169, 451, 288, 451, 303, 466, 303, 512.5, 195, 512.5, 169, 501], 204], [[480, 451, 599, 451, 599, 501, 573, 512.5, 465, 512.5, 465, 466], 483]]; // the whites in her face picture (768 dots), and where each iris starts

// Her bow is part of her figure. This finds it: the pieces her left hand carries that reach further than her fist. Gives the triangles of the bow, and those of the rest.
function apart(g, bones) {
  const p = g.attributes.position, joint = g.attributes.skinIndex, ix = g.index.array, up = Array.from({length: p.count}, (_, i) => i), top = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, seen = new Map(), far = new Map();
  for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(3)).join(); if (seen.has(k)) up[top(i)] = top(seen.get(k)); else seen.set(k, i); } for (let i = 0; i < ix.length; i += 3) { up[top(ix[i])] = top(ix[i + 1]); up[top(ix[i])] = top(ix[i + 2]); }
  for (let i = 0; i < p.count; i++) { const t = top(i), hers = /^(foreL|nock)$/.test(bones[joint.getX(i)].name); far.set(t, hers ? Math.max(far.get(t) ?? 0, Math.abs(p.getZ(i))) : NaN); }
  const bow = [], rest = []; for (let i = 0; i < ix.length; i += 3) (far.get(top(ix[i])) > 0.066 ? bow : rest).push(ix[i], ix[i + 1], ix[i + 2]); return bow.length ? {bow: new ix.constructor(bow), rest: new ix.constructor(rest)} : null;
}

export async function alive(c, base, yaw0) {
  const {T, camera, group, still} = c, el = c.renderer.domElement, shut = new Image(); shut.src = new URL('./blink.webp', import.meta.url); const [things] = await Promise.all([props(T), shut.decode(), c.load(['fire'])]);

  /* ---------- her face: the same drawing with the irises moved between the lids ---------- */
  const faces = []; c.sella.root.traverse(o => { if (o.isMesh && o.material.name === 'face') faces.push(o.material); });
  const open = faces[0].map, page = Object.assign(document.createElement('canvas'), {width: 768, height: 768}), pen = page.getContext('2d'), face = new T.CanvasTexture(page); Object.assign(face, {colorSpace: T.SRGBColorSpace, flipY: false, anisotropy: 8, wrapS: open.wrapS, wrapT: open.wrapT});
  let drawn = '';
  // her open mouth, in the same flat shapes as the rest of her face; it covers the closed one
  function mouthOf(gap, wide) {
    const x = 384, y = 634 - gap * 7, h = 9 + gap * 50, w = wide < 0 ? 58 + wide * 27 : 58 + wide * 14, shape = (c, ...p) => { pen.fillStyle = c; pen.beginPath(); for (let i = 0; i < p.length; i += 2) pen.lineTo(x + p[i], y + p[i + 1]); pen.fill(); }, [r, g, b] = skin;
    pen.fillStyle = `rgb(${r},${g},${b})`; pen.fillRect(300, 622, 168, 54); const n = w * 0.62, low = w * 0.7;
    shape('#964232', -w - 5, 1, -n, -7, n, -7, w + 5, 1, low + 5, h + 3, -low - 5, h + 3); shape('#e0906e', -low, h, low, h, low * 0.62, h + 11, -low * 0.62, h + 11); shape('#4a1c22', -w, 2, -n, -1, n, -1, w, 2, low, h - 1, -low, h - 1);
    if (h > 30) shape('#c4605a', -low * 0.6, h - 1, -low * 0.42, h - 10, low * 0.42, h - 10, low * 0.6, h - 1); if (wide > -0.5) { const t = Math.min(9, h * 0.32); shape('#f1e6d8', -w + 5, 1, -n, -1, n, -1, w - 5, 1, w - 9, t, -w + 9, t); } shape('#d5946f', -19, h + 17, 19, h + 17, 19, h + 22, -19, h + 22);
  }
  function draw(dx, dy, blink, gap = 0, wide = 0) {
    dx = Math.round(dx); dy = Math.round(dy); gap = Math.round(gap * 24); wide = gap ? Math.round(wide * 6) : 0; const key = (blink ? 'shut' : dx + ' ' + dy) + ' ' + gap + ' ' + wide; if (key === drawn) return; drawn = key; pen.drawImage(blink ? shut : open.image, 0, 0, 768, 768);
    if (!blink && (dx || dy)) for (const [white, x] of EYES) { pen.save(); pen.beginPath(); for (let i = 0; i < 12; i += 2) pen.lineTo(white[i], white[i + 1]); pen.clip(); pen.fillStyle = '#e6dccd'; pen.fillRect(160, 440, 450, 80); pen.drawImage(open.image, x, 452, 81, 68, x + dx, 452 + dy, 81, 68); pen.restore(); }
    if (gap) mouthOf(gap / 24, wide / 6); face.needsUpdate = true;
  }
  pen.drawImage(open.image, 0, 0, 768, 768); const skin = pen.getImageData(384, 700, 1, 1).data; draw(0, 0); for (const m of faces) m.map = face;

  /* ---------- the campfire ---------- */
  const camp = new T.Group(), wood = c.model('fire'), heat = {value: 0}, glow = new T.PointLight('#ff9340', 0, 9, 1.8); wood.scale.setScalar(0.62);
  const flames = new T.Mesh(new T.PlaneGeometry(0.92, 0.9), new T.ShaderMaterial({transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: {heat, t: c.shared.uTime},
    vertexShader: 'varying vec2 u;uniform float heat;void main(){u=uv;vec4 o=modelMatrix*vec4(0.,0.,0.,1.);vec3 r=normalize(cross(vec3(0.,1.,0.),cameraPosition-o.xyz));gl_Position=projectionMatrix*viewMatrix*vec4(o.xyz+r*position.x*(.6+.4*heat)+vec3(0.,(position.y+.45)*(.35+.65*heat),0.),1.);}',
    fragmentShader: `varying vec2 u;uniform float heat,t;float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4375.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      void main(){vec2 p=vec2(u.x*2.-1.,u.y);p.x+=(n(vec2(p.x*1.6,p.y*2.4-t*1.7))-.5)*.75*p.y;p.y/=.5+.3*n(vec2(p.x*2.6+7.,t*.9))+.14*(1.-abs(p.x));float w=.6*sqrt(max(0.,1.-p.y))*smoothstep(-.12,.2,p.y);if(p.y>1.)discard;float e=abs(p.x)/max(w,.001)+.55*(n(vec2(p.x*4.,p.y*3.5-t*2.6))-.5)+p.y*.32;
        float a=smoothstep(1.,.86,e),b=smoothstep(.72,.6,e),d=smoothstep(.42,.3,e+p.y*.25);vec3 k=mix(mix(vec3(1.25,.3,.05),vec3(1.7,.72,.13),b),vec3(2.,1.5,.65),d);gl_FragColor=vec4(k*a*smoothstep(.0,.12,heat),1.);}`}));
  flames.position.y = 0.06; flames.frustumCulled = false; glow.position.y = 0.62; camp.add(wood, flames, glow); group.add(camp);

  /* ---------- the rod, the fish on its stick and the banjo ---------- */
  const angler = newFishing(T, {...things, hang: 0.05}), stick = new T.Group(), sweet = new T.Group(), rack = new T.Vector3(), hand = new T.Vector3(), aim = new T.Vector3(), mouth = new T.Vector3(), UP = new T.Vector3(0, 1, 0), LONG = 0.62, banjo = newBanjo(T, things.banjo);
  sweet.add(things.meal); sweet.position.y = LONG; sweet.scale.setScalar(1.35); stick.add(things.stick, sweet); stick.visible = false; group.add(angler.root, stick, banjo.root);
  const herLight = c.sella.lit; c.sella.lit = (camera, renderer, p, light) => { herLight(camera, renderer, p, light); things.lit(camera, renderer, p, light); };

  /* ---------- her bow: while she sits it lies in the grass beside her ---------- */
  const inHand = [], laid = new T.Group(); laid.visible = false; group.add(laid);
  c.sella.root.traverse(o => { if (!o.isSkinnedMesh || !['cloth', 'line'].includes(o.material.name)) return; const cut = apart(o.geometry, o.skeleton.bones); if (!cut) return; inHand.push([o, o.geometry.index, new T.BufferAttribute(cut.rest, 1)]);
    const g = new T.BufferGeometry(), m = o.material.clone(); for (const [n, a] of Object.entries(o.geometry.attributes)) if (!n.startsWith('skin')) g.setAttribute(n, a); g.setIndex(new T.BufferAttribute(cut.bow, 1)); m.onBeforeCompile = o.material.onBeforeCompile; m.customProgramCacheKey = o.material.customProgramCacheKey; const b = new T.Mesh(g, m); b.castShadow = b.receiveShadow = true; b.frustumCulled = false; b.position.set(-0.185, -0.65, 0); laid.add(b); });
  const layDown = down => { if (laid.visible === down) return; laid.visible = down; for (const [o, all, rest] of inHand) o.geometry.setIndex(down ? rest : all); };

  /* ---------- the cursor ---------- */
  const cursor = {x: 0, y: 0, last: -99}, eye = new T.Vector3(), at = new T.Vector3(); let clock = 0;
  const move = e => { const r = el.getBoundingClientRect(); cursor.x = (e.clientX - r.left) / r.width * 2 - 1; cursor.y = 1 - (e.clientY - r.top) / r.height * 2; cursor.last = clock; }, leave = () => { cursor.last = Math.min(cursor.last, clock - 9); };
  addEventListener('pointermove', move, {passive: true}); document.documentElement.addEventListener('pointerleave', leave);

  /* ---------- what she does, one thing after another ---------- */
  const me = {x: 0.9, z: 2.44, y: 0, yaw: yaw0, mode: 'stand', run: 0, up: 0, home: 1, bend: 0, vy: 0, task: null, pitch: 0.03, toast: 0, eat: 0, gaze: null, reach: 1.98}, spot = {x: 0.9, side: -1};
  let plan = null, nth = 0, rest = 4, playFor = 0, begun = false, lit = 0, burn = 0, steps = 0;
  const walk = function* (x, z) { let go = 0; me.mode = 'run'; while (true) { const dx = x - me.x, dz = z - me.z, far = Math.hypot(dx, dz); if (far < 0.03) break; const dt = yield, want = Math.atan2(dx, dz); go = Math.min(go + dt * 3, 1, 0.35 + far * 2.2); turn(clamp(want, -1.42, 1.42), dt, 7); const s = Math.min(far, WALK * go * dt); me.x += dx / far * s; me.z += dz / far * s; me.run += s; me.pace = go; } me.mode = 'stand'; };
  const wait = function* (s, yaw, f) { while (s > 0) { const dt = yield; s -= dt; if (yaw != null) turn(yaw, dt, 5); f?.(dt); } };
  const turn = (to, dt, k) => { me.yaw += (to - me.yaw) * (1 - Math.exp(-dt * k)); };
  const back = function* () { yield* walk(spot.x + (me.x > spot.x ? 0.35 : -0.35), BANK); yield* walk(spot.x, 2.44); yield* wait(0.7, yaw0); };
  const leant = () => -spot.side * 1.5; // the rod lies along the bank when she does not fish, out of the way
  const wrap = s => -s * 0.5; // sitting, she turns to the water on the side away from the fire
  const beatNow = () => window.menuBeat?.() ?? null; // where the song is; null while it can't be heard
  const perform = function* (s) { // the banjo: only the song's high notes. She takes it up shortly before one comes, and does not stop just before or in the middle of a sung line
    const face = -s * 0.12; for (let t = 0; t < 21 && beatNow() != null && untilNote(beatNow()) > 5; ) { const dt = yield; t += dt; turn(face, dt, 4); } if (beatNow() != null && untilNote(beatNow()) > 5) return;
    me.task = 'play'; me.gaze = null; let t = 0; while (true) { const dt = yield, b = beatNow(); t += dt; turn(face, dt, 4); if (t > 75 || (b != null && t > 4 && untilNote(b) > 8) || (t > 32 && (b == null || (untilWord(b) > 8 && b % 4 < 0.3)))) break; } me.task = null; yield* wait(0.9, face);
  };
  const angle = function* (s) { // takes the rod from the grass, throws the float out, waits, catches a fish, and lays the rod down again
    const w = (t, f) => wait(t, wrap(s), f); me.task = 'fish'; me.pitch = 0.75; angler.reel(0.72); yield* w(1.1); me.pitch = 0.86; yield* w(0.5); me.pitch = 0.42; yield* w(0.12); angler.cast(base + me.x - s * me.reach, me.z + 1.5); yield* w(1.1);
    yield* w(5.5); me.gaze = angler.end; yield* w(0.5); angler.bite(); yield* w(1.15); me.pitch = 0.88; angler.lift(true); yield* w(2.6); me.gaze = null; angler.reel(0.3); me.pitch = 0.4; yield* w(0.6); angler.take(); angler.reel(0.05); me.pitch = LIE; me.task = null; yield* w(1);
  };
  const cook = function* (s) { // the fish goes on a stick and over the fire until it is brown, then she eats it
    const w = (t, f) => wait(t, s * 0.8, f); me.toast = me.eat = 0; things.cook(0); things.eaten(0); me.task = 'toast'; me.gaze = sweetAt; yield* w(1.8); me.gaze = null; yield* w(8, dt => { me.toast = Math.min(1, me.toast + dt / 7.5); });
    for (let t = 0; t < 17 && beatNow() != null && untilWord(beatNow()) < 9; t += yield) turn(s * 0.8, 1 / 60, 5); // no singing with a full mouth: she lets it cook a little longer
    me.gaze = sweetAt; yield* w(0.7); me.task = 'eat'; me.gaze = null; yield* w(1.1); for (const left of [1, 1, 2]) { me.eat = 1; yield* w(0.16); things.eaten(left); yield* w(1.25); } yield* w(0.6); me.task = 'toast'; yield* w(1.8); me.task = null; yield* w(0.5);
  };
  const ACTS = [
    function* fire() { const s = spot.side, x = spot.fire - s * 1.04; yield* walk(spot.x + s * 0.4, BANK); yield* walk(x, BANK - 0.06); // she kneels, strikes a light, and sits down
      if (lit < 0.4) { me.mode = 'work'; yield* wait(0.9, s * 1.2); burn = 999; yield* wait(0.9, s * 1.2); me.mode = 'stand'; } else burn = 999;
      yield* wait(0.35, wrap(s)); me.mode = 'sit'; yield* wait(0.3, wrap(s)); laid.position.set(base + x - s * 0.5, 0.05, BANK - 0.3); laid.rotation.set(0.12, PI / 2 - s * 0.25, PI / 2, 'YXZ'); layDown(true); yield* wait(1.1, wrap(s)); yield* angle(s); yield* cook(s); yield* perform(s); burn = BURN; layDown(false); me.mode = 'stand'; yield* wait(0.5, s * 0.3); yield* back(); },
    function* stroll() { const s = -spot.side; yield* walk(spot.x + s * 0.4, BANK); yield* walk(spot.x + s * (spot.side < 0 ? 2.3 : 1.7), BANK); yield* wait(3.2, s * 0.7); yield* back(); }];

  const pose = c.pose, head = {x: -0.3, y: 0}, look = {x: 0, y: 0}; const laidQ = new T.Quaternion(), turned = new T.Matrix4(), X = new T.Vector3(), Z = new T.Vector3(), kept = [], sweetAt = new T.Vector3(), hold = {play: 0, fish: 0, toast: 0, eat: 0, grip: 0, pitch: 0.03, yaw: 0, chew: 0}; let blink = 0, next = 3; const hipsY = c.sella.J.hips.position.y;
  return {
    me, act(n) { nth = n; rest = 0; begun = true; },
    begin() { begun = true; if (!nth && !plan) rest = 0; }, // she sets off at the first key or click (Arnaud, 2026-12-24)
    layout(cx, half, home) { // where the fire has room: left of her, or right of her in a narrow window
      me.reach = clamp(half * 0.68 + (spot.fire - spot.side * 1.04 - cx + base) * spot.side, 1.2, 1.98) || 1.98; /* in a phone's narrow picture the float lands nearer */ const x = home - base, left = cx - base - half; if (!plan) me.x = x; spot.x = x; const fire = left < -3.1 ? -2.3 : 3.75; if (fire !== spot.fire) { spot.fire = fire; spot.side = fire < 0 ? -1 : 1; camp.position.set(base + fire, 0, 2.42); rack.set(base + fire - spot.side * 1.5, 0.05, 2.97); hold.yaw = leant(); laidQ.setFromEuler(new T.Euler(-0.32, -spot.side * 0.25, spot.side * 0.12, 'YXZ')); banjo.lay(new T.Vector3(base + fire - spot.side * 1.34, 0.15, 2.3), laidQ); }
    },
    update(dt, playing) {
      clock += dt; if (!still && begun) { if (!plan && !playing && (rest -= dt) < 0) { plan = ACTS[nth++ % ACTS.length](); plan.next(); } else if (plan?.next(dt).done) { plan = null; me.x = spot.x; rest = REST[0] + Math.random() * (REST[1] - REST[0]); } }
      const stood = !plan; me.home = clamp(me.home + (stood || (me.mode === 'stand' && Math.abs(me.x - spot.x) < 0.02) ? dt : -dt) * 4, 0, 1);
      burn = Math.max(0, burn - dt); const hot = burn > 0 ? Math.min(1, burn / 7) : 0; lit += (hot - lit) * (1 - Math.exp(-dt * 1.6)); heat.value = lit < 0.01 ? 0 : lit; flames.visible = lit > 0.01; glow.intensity = lit * (still ? 13 : 12.4 + 1.1 * Math.sin(clock * 7.3) * Math.sin(clock * 3.1));
      for (const [o, q] of kept) o.quaternion.copy(q); kept.length = 0; // her pose is made from where it was before the song moved her
      c.at.set(base + me.x, me.y - 0.016, me.z); pose.yaw = me.yaw; pose.mode = me.mode === 'stand' ? 'stand' : me.mode; pose.vy = -me.vy; pose.flip = 0; pose.speed = 39 * (me.pace || 1); pose.run = me.run / 1.02 * 2 * PI / 0.082; pose.wind = 0.6;
      return me;
    },
    /* after her pose is made: knees for the jump, then head and eyes towards the cursor */
    after({J}, dt) {
      const b = me.bend; if (b > 0.01) { const to = (o, k, v) => { o[k] += (v - o[k]) * b; }; to(J.hips.position, 'y', hipsY - 0.1); to(J.chest.rotation, 'x', 0.26); for (const n of ['L', 'R']) { to(J['leg' + n].rotation, 'x', -0.55); to(J['shin' + n].rotation, 'x', 1.05); } }
      // her arms when she fishes, toasts and eats; then the rod and the stick go where her right hand is
      const near = (k, v, q) => { hold[k] += (v - hold[k]) * (1 - Math.exp(-dt * q)); }, sit = me.mode === 'sit', s = spot.side; near('fish', me.task === 'fish' && sit ? 1 : 0, 7); near('toast', me.task === 'toast' || me.task === 'eat' ? 1 : 0, 6); near('eat', me.task === 'eat' ? 1 : 0, 4.5); hold.play = clamp(hold.play + (me.task === 'play' ? dt : -dt) * 1.4, 0, 1); near('grip', me.task === 'fish' ? 1 : 0, 6); near('pitch', me.pitch, me.pitch < hold.pitch ? 11 : 7); near('yaw', me.task === 'fish' ? -s * 0.92 : leant(), 5); me.eat = Math.max(0, me.eat - dt * 3);
      const arm = (n, goal, k) => goal.forEach((v, i) => { const q = J[n].rotation, a = 'xyz'[i]; q[a] += (v - q[a]) * k; });
      if (hold.fish > 0.01) { const up = (hold.pitch - 0.42) * 0.62; arm('armR', [-0.82 - up, 0.1, 0.12], hold.fish); arm('foreR', [-0.78, 0, 0], hold.fish); arm('chest', [0.1 - up * 0.16], hold.fish); }
      if (hold.toast > 0.01) { arm('armR', [-1.02 - 0.5 * hold.eat, 0.12, 0.1 + 0.2 * hold.eat], hold.toast); arm('foreR', [-0.5 - 0.7 * hold.eat, 0, 0], hold.toast); }
      J.hips.parent.updateMatrixWorld(true); J.tool.getWorldPosition(hand); aim.copy(rack).lerp(hand, soft(hold.grip)); angler.update(dt, aim, hold.yaw, hold.pitch, c.W.water.position.y, clock);
      if ((stick.visible = hold.toast > 0.25)) { // over the fire the tip is in the flames; to eat, the stick slides through her hand until the fish is at her mouth
        J.head.localToWorld(mouth.set(0, -0.02, 0.325 - me.eat * 0.03)); aim.copy(camp.position); aim.y = 0.6; aim.x -= s * 0.16; aim.z += 0.34; aim.sub(hand); const e = soft(hold.eat), far = aim.length(); aim.normalize(); at.copy(mouth).sub(hand); const close = at.length(), out = 0.5 * close; at.x -= Math.sin(me.yaw) * out; at.z -= Math.cos(me.yaw) * out; at.normalize(); // the lower end stays clear of her knees
        aim.lerp(at, e).normalize(); X.set(-Math.sin(me.yaw) * e, 1 - e, -Math.cos(me.yaw) * e + 1.1 * e).addScaledVector(aim, -X.dot(aim)).normalize(); Z.crossVectors(X, aim); stick.quaternion.setFromRotationMatrix(turned.makeBasis(X, aim, Z)); // the fish's back is up, and towards her and a little to us when she eats
        stick.position.copy(hand).addScaledVector(aim, far - LONG).lerp(at.copy(mouth).addScaledVector(aim, -LONG), e); stick.updateMatrixWorld(true); sweet.getWorldPosition(sweetAt); things.cook(me.toast);
      }
      // the song: her hands on the banjo, her head, shoulders and foot with the beat, her lips with the words
      const beat = beatNow(), h = hands(beat ?? 32 + clock * 1.5 % 64), in_ = soft(hold.play), sway = Math.sin(h.beat * PI / 4) * in_ * (0.3 + 0.7 * h.busy), tap = Math.max(0, Math.cos(h.beat * PI * 2)) ** 3 * in_ * h.busy;
      if (in_ > 0) { for (const n of ['chest', 'armL', 'foreL', 'armR', 'foreR', 'legL', 'shinL', 'legR', 'shinR']) kept.push([J[n], J[n].quaternion.clone()]); arm('legL', [-1.5, 0.12, 0.2], in_); arm('legR', [-1.46, -0.12, -0.2], in_); arm('shinL', [1.2, 0, 0], in_); arm('shinR', [1.32, 0, 0], in_); /* knees down, feet over the water, so the banjo is in sight */ J.chest.rotation.z += sway * 0.035; J.chest.rotation.x += tap * 0.012; J.legL.rotation.x -= tap * 0.035; J.shinL.rotation.x += tap * 0.02; J.hips.updateMatrixWorld(true); } banjo.play(J, me.yaw, hold.play, h, dt);
      J.head.getWorldPosition(at); at.y += 0.12; const body = me.yaw + J.hips.rotation.y + J.chest.rotation.y, free = me.mode === 'run' ? 0.55 : me.mode === 'work' ? 0.15 : 1; let yaw = 0.62 - body, up = 0.42;
      if (me.mode === 'sit') { yaw = 0.35 * -spot.side; up = me.task === 'fish' ? -0.12 : 0.12; }
      if (me.gaze || clock - cursor.last < 9) { if (me.gaze) eye.copy(me.gaze).sub(at); else { eye.set(cursor.x, cursor.y, 0.5).unproject(camera).sub(camera.position); const k = (at.z + 1.7 - camera.position.z) / eye.z; eye.multiplyScalar(k).add(camera.position).sub(at); } yaw = Math.atan2(eye.x, eye.z) - body; up = Math.atan2(eye.y, Math.hypot(eye.x, eye.z)); if (me.gaze === sweetAt) yaw = clamp(yaw, -0.32, 0.32); }
      yaw = clamp(yaw * free, -1.35, 1.35); up = clamp(up * free, -0.6, 0.75); const slow = 1 - Math.exp(-dt * 6), quick = 1 - Math.exp(-dt * 16);
      head.y += (clamp(yaw * 0.78, -0.95, 0.95) - head.y) * slow; head.x += (clamp(-up * 0.8, -0.5, 0.34) - head.x) * slow; look.x += (clamp((yaw - head.y) * 44, -18, 18) - look.x) * quick; look.y += (clamp(-(up + head.x) * 34, -5, 9) - look.y) * quick;
      const lean = J.chest.rotation.x; J.head.rotation.set(head.x - lean * 0.8, head.y, -0.09 * me.home); J.head.rotation.x += tap * 0.045; J.head.rotation.z += sway * 0.05; if (me.mode === 'work') J.head.rotation.x += 0.35;
      if ((next -= dt) < 0) { blink = 0.13; next = 2.8 + Math.random() * 3.4; } blink -= dt; const [gap, wide] = me.task === 'eat' ? [me.eat * 0.6, 0.2] : lips(beat); draw(look.x, look.y, blink > 0 && !still, gap, wide); for (const m of faces) m.map = face; // every picture: people.js puts its own face back when it blinks
    },
    end() { removeEventListener('pointermove', move); document.documentElement.removeEventListener('pointerleave', leave); for (const m of faces) m.map = open; face.dispose(); c.sella.lit = herLight; layDown(false); laid.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); banjo.end(); things.dispose(); angler.dispose(); flames.geometry.dispose(); flames.material.dispose(); },
  };
}
