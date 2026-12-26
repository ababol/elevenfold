// Sella's little life on the night garden's bank: her eyes and head follow the cursor, and after the first key press she
// lights the campfire, sits down beside it, fishes in the river, cooks and eats her fish, chops wood for the fire, plays the banjo with the menu's song, and fishes again. Her lips sing the words of the song. She does not jump: this is a calm place (Arnaud, 2026-12-24). Everything is measured in metres from `base`, the middle of the scene.
import {newFishing} from './fishing.js';
import {workPose} from './pose.js';
import {river} from './river.js';
import {props} from './props.js';
import {newBanjo} from './banjo.js';
import {newWood, AWAY, TURN} from './wood.js';
import {lips, hands, blows, untilWord, untilNote} from './song.js';
const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), soft = v => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); };
const WALK = 1.34, REST = [3, 5], BURN = 16, LOOP = 192, EMBER = 0.7, LOG = 0.4; // metres a second; seconds between two things she does, and the fire lasts after she left; the fire's size when its wood is nearly gone, and what each piece adds
const BANK = 2.455, SEAT = 2.4;                                             // the clear strip in front of the flowers
const EYES = [[[169, 451, 288, 451, 303, 466, 303, 512.5, 195, 512.5, 169, 501], 204], [[480, 451, 599, 451, 599, 501, 573, 512.5, 465, 512.5, 465, 466], 483]]; // the whites in her face picture (768 dots), and where each iris starts

// Her bow is part of her figure. This finds it: the pieces her left hand carries that reach further than her fist. Gives the triangles of the bow, and those of the rest.
function apart(g, bones) {
  const p = g.attributes.position, joint = g.attributes.skinIndex, ix = g.index.array, up = Array.from({length: p.count}, (_, i) => i), top = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, seen = new Map(), far = new Map();
  for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(3)).join(); if (seen.has(k)) up[top(i)] = top(seen.get(k)); else seen.set(k, i); } for (let i = 0; i < ix.length; i += 3) { up[top(ix[i])] = top(ix[i + 1]); up[top(ix[i])] = top(ix[i + 2]); }
  for (let i = 0; i < p.count; i++) { const t = top(i), hers = /^(foreL|nock)$/.test(bones[joint.getX(i)].name); far.set(t, hers ? Math.max(far.get(t) ?? 0, Math.abs(p.getZ(i))) : NaN); }
  const bow = [], rest = []; for (let i = 0; i < ix.length; i += 3) (far.get(top(ix[i])) > 0.066 ? bow : rest).push(ix[i], ix[i + 1], ix[i + 2]); return bow.length ? {bow: new ix.constructor(bow), rest: new ix.constructor(rest)} : null;
}

export async function alive(c, base, yaw0) {
  const {T, camera, group, still} = c, el = c.renderer.domElement, shut = new Image(), closed = async (n = 0) => { shut.src = new URL(`./blink.webp${n ? '?again=' + n : ''}`, import.meta.url); try { await shut.decode(); } catch (e) { if (n > 4) throw e; await new Promise(ok => setTimeout(ok, 500 << n)); return closed(n + 1); } }; /* asked for again if it gets lost */ const [things] = await Promise.all([props(T), closed(), c.load(['fire', 'stump'])]);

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
  const camp = new T.Group(), wood = c.model('fire'), heat = {value: 0}, own = !c.phone, glow = own ? new T.PointLight('#ff9340', 0, 9, 1.8) : c.lamps[2]; if (!own) { glow.color.set('#ff9340'); glow.intensity = 0; glow.distance = 9; glow.decay = 1.8; } /* phones: a fifth light would need every drawing program of the title once more, 3 s of waiting */ wood.scale.setScalar(0.62);
  const flames = new T.Mesh(new T.PlaneGeometry(0.92, 0.9), new T.ShaderMaterial({transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: {heat, t: c.shared.uTime},
    vertexShader: 'varying vec2 u;uniform float heat;void main(){u=uv;vec4 o=modelMatrix*vec4(0.,0.,0.,1.);vec3 r=normalize(cross(vec3(0.,1.,0.),cameraPosition-o.xyz));gl_Position=projectionMatrix*viewMatrix*vec4(o.xyz+r*position.x*(.6+.4*heat)*(1.+.1*max(0.,heat-1.))+vec3(0.,(position.y+.45)*(.35+.65*heat),0.),1.);}',
    fragmentShader: `varying vec2 u;uniform float heat,t;float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4375.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      void main(){vec2 p=vec2(u.x*2.-1.,u.y);p.x+=(n(vec2(p.x*1.6,p.y*2.4-t*1.7))-.5)*.75*p.y;p.y/=.5+.3*n(vec2(p.x*2.6+7.,t*.9))+.14*(1.-abs(p.x));float w=.6*sqrt(max(0.,1.-p.y))*smoothstep(-.12,.2,p.y);if(p.y>1.)discard;float e=abs(p.x)/max(w,.001)+.55*(n(vec2(p.x*4.,p.y*3.5-t*2.6))-.5)+p.y*.32;
        float a=smoothstep(1.,.86,e),b=smoothstep(.72,.6,e),d=smoothstep(.42,.3,e+p.y*.25);vec3 k=mix(mix(vec3(1.25,.3,.05),vec3(1.7,.72,.13),b),vec3(2.,1.5,.65),d);gl_FragColor=vec4(k*a*smoothstep(.0,.12,heat),1.);}`}));
  flames.position.y = 0.06; flames.frustumCulled = false; glow.position.y = 0.62; camp.add(wood, flames); if (own) camp.add(glow); group.add(camp);

  /* ---------- the rod, the fish on its stick and the banjo ---------- */
  const angler = newFishing(T, {...things, hang: 0.05}), stick = new T.Group(), sweet = new T.Group(), rack = new T.Vector3(), banjo = newBanjo(T, things.banjo);
  sweet.add(things.meal); sweet.visible = false; stick.add(things.stick); group.add(angler.root, stick, sweet, banjo.root);
  const byWater = river(T,angler,stick,sweet,things,rack,camp,group);
  const block = c.model('stump'), sq = 0.56; block.scale.setScalar(sq); const timber = newWood(T, {block, ...things}, 0.49 * sq), post = new T.Vector3(), target = new T.Vector3(); group.add(timber.root);
  const herLight = c.sella.lit; c.sella.lit = (camera, renderer, p, light) => { herLight(camera, renderer, p, light); things.lit(camera, renderer, p, light); };

  /* ---------- her bow rests in the grass behind the flowers ---------- */
  const inHand = [], laid = new T.Group(); laid.visible = false; group.add(laid);
  c.sella.root.traverse(o => { if (!o.isSkinnedMesh || !['cloth', 'line'].includes(o.material.name)) return; const cut = apart(o.geometry, o.skeleton.bones); if (!cut) return; const own = o.geometry.userData; for (const g of new Set([own.fine || o.geometry, own.light || o.geometry])) { const c = apart(g, o.skeleton.bones); if (c) inHand.push([g, g.index, new T.BufferAttribute(c.rest, 1)]); } // phones: the body for far away too
    const g = new T.BufferGeometry(), m = o.material.clone(); for (const [n, a] of Object.entries(o.geometry.attributes)) if (!n.startsWith('skin')) g.setAttribute(n, a); g.setIndex(new T.BufferAttribute(cut.bow, 1)); m.onBeforeCompile = o.material.onBeforeCompile; m.customProgramCacheKey = o.material.customProgramCacheKey; const b = new T.Mesh(g, m); b.castShadow = b.receiveShadow = true; b.frustumCulled = false; b.position.set(-0.185, -0.65, 0); laid.add(b); });
  const layDown = down => { if (laid.visible === down) return; laid.visible = down; for (const [g, all, rest] of inHand) g.setIndex(down ? rest : all); };

  /* ---------- the cursor ---------- */
  const cursor = {x: 0, y: 0, last: -99}, eye = new T.Vector3(), at = new T.Vector3(); let clock = 0;
  const move = e => { const r = el.getBoundingClientRect(); cursor.x = (e.clientX - r.left) / r.width * 2 - 1; cursor.y = 1 - (e.clientY - r.top) / r.height * 2; cursor.last = clock; }, leave = () => { cursor.last = Math.min(cursor.last, clock - 9); };
  addEventListener('pointermove', move, {passive: true}); document.documentElement.addEventListener('pointerleave', leave);

  /* ---------- what she does, one thing after another ---------- */
  const me = {x: 0.9, z: 2.44, y: 0, yaw: yaw0, mode: 'stand', run: 0, up: 0, home: 1, work: 0, follow: 0, play: 0, rod: 0, catch: 0, spit: 0, off: false, bite: 0, vy: 0, task: null, pitch: 0.03, toast: 0, eat: 0, gaze: null, reach: 1.98, blow: 0.3}, spot = {x: 0.9, side: -1};
  let plan = null, nth = 0, rest = 4, begun = false, lit = 0, burn = 0, fuel = 1, busy = false;
  const walk = function* (x, z, through = false, facing) { let go = me.pace || 0; me.mode = 'run'; while (true) { const dx = x - me.x, dz = z - me.z, far = Math.hypot(dx, dz); if (far < .002) { me.x=x; me.z=z; break; } const dt = yield, want = dz<0 && Math.abs(dx)<.3*-dz ? -spot.side*2.44 : Math.atan2(dx, dz); go = Math.min(go + dt * 3, 1, through ? 1 : .53 + far * 2.55); turn(facing ?? clamp(want, -2.44, 2.44), dt, 6); const s = Math.min(far, (me.work===9 ? 1.88 : me.work===2 ? 2.15 : facing!=null ? 1.58 : WALK) * go * dt); me.x += dx / far * s; me.z += dz / far * s; me.run += s; me.pace = go; } if (!through) me.pace = 0; me.mode = 'stand'; };
  const wait = function* (s, yaw, f) { while (s > 0) { const dt = yield; s -= dt; if (yaw != null) turn(yaw, dt, 5); f?.(dt); } };
  const turn = (to, dt, k) => { me.yaw += (to - me.yaw) * (1 - Math.exp(-dt * k)); };
  const back = function* () { yield* walk(spot.x + (me.x > spot.x ? 0.35 : -0.35), BANK); yield* walk(spot.x, 2.44); yield* wait(0.7, yaw0); };
  const wrap = s => -s * 0.5; // sitting, she turns to the water on the side away from the fire
  const beatNow = () => window.menuBeat?.() ?? null; let pulse = 0; // where the song is, null while it can't be heard; pulse goes on counting without it, so her evening keeps the same order in silence
  const cuts = b => blows(b + 9)[0] - b < 17; // are there high notes to cut wood to, by the time she stands at the block?
  // End each interval on its exact endpoint before yielding to the next.
  const moveTo = function* (key, end, seconds, yaw) {
    const start = me[key], from = me.yaw;
    for (let t=0;t<seconds;) {
      const dt = yield; t += dt; me[key] = start + (end-start)*(key==='pitch' ? soft(t/seconds) : Math.min(1,t/seconds));
      if (yaw != null) {
        const toward = key==='spit' || key==='catch' ? soft((t/seconds-(key==='spit' && end===4 ? .19 : 0))*1.52) : 1;
        turn(from+(yaw-from)*toward,dt,9);
      }
    }
    me[key] = end;
  };
  const perform = function* (s) {
    const face = -s*.12;
    for (let t=0;t<34 && untilNote(pulse)>2;) { const dt = yield; t+=dt; turn(face,dt,4); }
    me.gaze = banjo.root.position; me.task = 'play';
    yield* moveTo('play',1,.96,face);
    me.gaze = null;
    let t = 0, cut = false;
    while (t < 75) {
      const dt = yield; t += dt; turn(face,dt,4);
      if (t>3 && untilNote(pulse)>8) break;
      if (t>8 && untilWord(pulse)>15.5 && cuts(pulse)) { cut=true; break; }
    }
    me.gaze = banjo.root.position;
    yield* moveTo('play',0,.92,face);
    me.gaze = me.task = null;
    return cut;
  };
  const angle = function* (s) {
    const face = wrap(s), w = t => wait(t,face);
    me.task = 'fish'; me.gaze = rack; me.pitch = .79;
    yield* moveTo('rod',1,.46,face);
    angler.reel(.72);
    yield* moveTo('rod',2,.58,face);
    me.gaze = angler.end;
    yield* moveTo('pitch',1.04,.23,face);
    yield* moveTo('pitch',.37,.22,face);
    angler.cast(base+me.x-s*me.reach,me.z+1.5);
    // The later instrumental break leaves time for a longer cast.
    const spare = untilNote(pulse);
    yield* w(1.1 + (spare>31 ? 5 : 0));
    angler.bite(); yield* w(.96);
    angler.reel(1.35); angler.lift(true);
    yield* moveTo('pitch',1.22,.81,face);
    me.gaze = byWater.at;
    yield* moveTo('catch',1,1.05,-s*.10);
    yield* wait(.36);
    angler.take(); me.off = true;
    angler.reel(.32);
    yield* moveTo('catch',0,.76,face);
    yield* moveTo('rod',1,.84,face);
    yield* moveTo('rod',0,.43,0);
  };
  const cook = function* (s) {
    const move = (p,t,face) => moveTo('spit',p,t,s*face);
    me.task = 'thread'; me.gaze = stick.position;
    yield* move(1,.70,.82); yield* wait(.12);
    me.gaze = byWater.at;
    yield* move(2,1.03,.12); yield* wait(.26);
    yield* move(3,1.04,.12); yield* wait(.34);
    me.task = 'toast';
    yield* move(4,1.04,.63);
    yield* moveTo('toast',1,3.8);
    me.task = 'eat';
    yield* move(5,.97,.36);
    for (let i=1;i<=3;i++) {
      me.bite=i;
      yield* moveTo('eat',1,1.05);
      me.eat=0;
    }
    // Dip the bones into the bowl and withdraw the bare twig along its axis.
    me.task = 'clear';
    yield* move(6,1.12,1.16);
    yield* move(7,.54,1.16);
    me.gaze = stick.position;
    yield* move(8,1.08,.82);
    yield* move(9,.41,0);
    me.gaze = me.task = null; me.off = false;
    me.toast = me.spit = me.bite = 0;
  };
  const chop = function* (s) {
    // work 1–3 picks and sets the log, 4–6 takes and swings the
    // axe, 7–10 returns to the wood and carries it to the fire.
    const face = s*TURN, x = post.x-base-AWAY*Math.sin(face), z = post.z-AWAY*Math.cos(face);
    const step = (p,t) => moveTo('work',p,t);
    me.mode = 'stand';
    yield* wait(.36,-s*.55);
    yield* walk(spot.fire-s*1.43,1.86,true,-s*2.35);
    yield* walk(spot.fire-s*1.61,1.48,true,-s*.85);
    yield* walk(timber.stack.x-base-s*.325,timber.stack.z-.325,false,s*.54);
    me.gaze = timber.stack;
    yield* wait(.14,s*.785);
    yield* step(1,.54);
    me.task = 'carry'; yield* step(2,.55);
    me.gaze=post;
    yield* walk(x,z);
    yield* wait(.085,face);
    target.copy(post).setY(timber.top+.18); me.gaze = target;
    yield* step(3,.64);
    me.task = null; me.gaze = timber.axe.position;
    yield* step(4,.49);
    me.task = 'chop'; me.blow = 0; me.gaze = target; target.y = timber.top+.28;
    const beats = blows(pulse);
    for (const [i,beat] of beats.entries()) {
      let left = (beat-pulse+LOOP)%LOOP/1.5, elapsed = 0;
      if (left > 5) left = 4/3;
      while (left>1e-6) {
        const dt = yield; elapsed += dt; left -= dt;
        const now = (beat-pulse+LOOP)%LOOP/1.5;
        if (Math.abs(now-left)<.25) left = now;
        // A short stop in the cut, a rebound, then lift. Save the last
        // quarter second for the accelerating fall.
        me.work = i ? 6 : 4+2*clamp(elapsed/.91,0,1);
        me.blow = left < .265 ? (1-Math.max(0,left)/.265)**2 :
          i ? (1-.069*soft((elapsed-.052)/.09))*(1-soft((elapsed-.17)/.62)) : 0;
      }
      me.blow = 1; me.work = 6;
      timber.hit(i+1,i===beats.length-1);
    }
    yield* wait(.067);
    yield* step(5,.25); me.blow = 0;
    yield* step(4,.37);
    me.task = null; me.work = 7; me.gaze = timber.halves[s>0?1:0].position;
    yield* step(8,.47); me.task = 'carry';
    me.gaze = timber.halves[s>0?0:1].position;
    yield* step(8.5,.39);
    yield* step(9,.44); me.gaze = camp.position;
    yield* walk(spot.fire-s*1.52,1.29,true);
    yield* walk(spot.fire-s*1.428,1.92,true);
    yield* walk(spot.fire-s*1.04,SEAT);
    yield* moveTo('work',10,.26,s*1.47);
    timber.feed(); me.work = 0; me.task = null; me.follow = 1;
    yield* moveTo('follow',0,.46,s*1.47); fuel += LOG*2;
    me.gaze = null;
  };
  const sit = function* (s) { me.mode = 'sit'; yield* wait(0.3, wrap(s)); };
  const ACTS = [
    function* fire() { const s = spot.side, x = spot.fire - s * 1.04; yield* walk(x-s*.32, BANK); yield* walk(x, SEAT); // she kneels, strikes a light, and sits down
      if (lit < 0.4) { me.mode = 'work'; yield* wait(0.65, s * 1.2); burn = 999; fuel = 1; yield* wait(0.5, s * 1.2); me.mode = 'stand'; } else burn = 999;
      yield* wait(0.2, wrap(s)); yield* sit(s); yield* wait(0.38, wrap(s)); const here = spot.fire, on = () => here === spot.fire && !busy;
      while (on()) { // one evening is one round of the song: she fishes and eats while it has no high notes, then banjo, wood, banjo, wood ... (Arnaud, 2026-12-24), until the window changes shape or the game starts
        yield* angle(s); yield* cook(s); while (on() && (yield* perform(s))) { yield* chop(s); yield* wait(.12, wrap(s)); yield* sit(s); yield* wait(0.3, wrap(s)); timber.restock(); } }
      burn = BURN; me.mode = 'stand'; yield* wait(0.5, s * 0.3); yield* back(); }];

  const pose = c.pose, head = {x: -0.3, y: 0}, look = {x: 0, y: 0}; const laidQ = new T.Quaternion(), kept = [], {J} = c.sella;
  const tails = [J.sway_scarfA,J.sway_scarfB], squat = workPose(T,J);
  const seated = new T.Quaternion(), lower = new T.Quaternion(), legs = new T.Euler();
  let embers = 0, seat = 0, kneel = 0, blink = 0, next = 3, savedPose = false, previous = me.mode, settle = 1, duration = 1;
  // Save once per joint, including translations. In particular a deep
  // crouch must never become the starting pose of the following frame.
  for (const name of ['hips','chest','head','armL','armR','foreL','foreR','legL','legR','shinL','shinR','coatL','coatR','sway_scarfA','sway_scarfB'])
    kept.push({o:J[name], q:new T.Quaternion(), p:new T.Vector3(), fromQ:new T.Quaternion(), fromP:new T.Vector3(), shownQ:new T.Quaternion(), shownP:new T.Vector3()});
  const watch = window.KEEP ? {} : null;
  if (watch) {
    for (const [key,obj] of Object.entries({bow:laid, rod:angler.pole, axe:timber.axe, log:timber.log, halfL:timber.halves[0], halfR:timber.halves[1], stick, fish:sweet, meal:things.meal, banjo:banjo.root, float:angler.bob}))
      watch[key] = {obj, left:new T.Vector3(), right:new T.Vector3()};
    me.inspect = {watch, timber, angler, byWater, things, camp, base};
  }
  function touch(key,n,point,k) {
    if (!k) return;
    const side = n>0 ? 'L' : 'R', yaw = c.sella.root.rotation.y, f = Math.sin(yaw), g = Math.cos(yaw);
    if (watch && key && k>=1) {
      const o = watch[key]; o[side] = true; (n>0 ? o.left : o.right).copy(point);
    }
    // Keep the elbow behind the long end of the twig as it passes her sleeve.
    eye.set(n*g-.32*f,-.72,-n*f-.32*g);
    if (key==='stick') eye.set(.45*n,-.78,-1.12);
    const cross=me.work>=7 ? 1-soft((me.work-7)*2) : soft((me.work-3)*2)*(1-soft(me.work-4));
    if (cross && n===-spot.side) {
      eye.x+=cross*(n*.15-eye.x);
      eye.y-=.12*cross;
      eye.z+=cross*(.85-eye.z);
    }
    if (me.work>7 && me.work<9 && n===spot.side) {
      const high=T.MathUtils.smoothstep(me.work,7.45,8)*(1-T.MathUtils.smoothstep(me.work,8.6,9));
      eye.y+=3.1*high;
      if (n>0) eye.z-=1.65*high;
    }
    banjo.reach(J,side,point,eye,k);
  }
  return {
    me, act(n) { nth = n; rest = 0; begun = true; },
    begin() { begun = true; if (!nth && !plan) rest = 0; }, // she sets off at the first key or click (Arnaud, 2026-12-24)
    layout(cx, half, home) { // where the fire has room: left of her, or right of her in a narrow window
      me.reach = clamp(half * 0.68 + (spot.fire - spot.side * 1.04 - cx + base) * spot.side, 1.2, 1.98) || 1.98; /* in a phone's narrow picture the float lands nearer */ const x = home - base, left = cx - base - half; if (!plan) me.x = x; spot.x = x; const fire = left < -3.1 ? -2.3 : 3.75; if (fire !== spot.fire) { spot.fire = fire; spot.side = fire < 0 ? -1 : 1; camp.position.set(base + fire, 0, 2.42); timber.lay(post.set(base + fire - spot.side * 2.445, 0, 2.025), spot.side, camp.position);
        laid.position.set(base + fire - spot.side*.24,.068,1.03);
        laid.rotation.set(.055,PI/2-spot.side*.25,PI/2,'YXZ');
        layDown(true);
        rack.set(base + fire - spot.side * 1.55, .056, 2.759);
        laidQ.setFromEuler(new T.Euler(-.14,spot.side*.16,spot.side*.21,'YXZ'));
        banjo.lay(new T.Vector3(base + fire - spot.side * 1.784,.138,2.123),laidQ);
      }
    },
    update(dt, playing) {
      clock += dt; busy = !!playing; pulse = beatNow() ?? (begun ? (pulse + dt * 1.5) % LOOP : 0); if (!still && begun) { if (!plan && !playing && (rest -= dt) < 0) { plan = ACTS[nth++ % ACTS.length](); plan.next(); } else if (plan?.next(dt).done) { plan = null; me.x = spot.x; rest = REST[0] + Math.random() * (REST[1] - REST[0]); } }
      const stood = !plan; me.home = clamp(me.home + (stood || (me.mode === 'stand' && Math.abs(me.x - spot.x) < 0.02) ? dt : -dt) * 4, 0, 1);
      burn = Math.max(0, burn - dt); fuel += (EMBER - fuel) * (1 - Math.exp(-dt / 32)); const hot = burn > 0 ? fuel * Math.min(1, burn / 7) : 0; lit += (hot - lit) * (1 - Math.exp(-dt * 1.6)); heat.value = lit < 0.01 ? 0 : lit; flames.visible = lit > 0.01; if (!own) glow.position.copy(camp.position).y += 0.62; glow.intensity = lit * (still ? 13 : 12.4 + 1.1 * Math.sin(clock * 7.3) * Math.sin(clock * 3.1));
      if (savedPose) for (const {o,q,p} of kept) { o.quaternion.copy(q); o.position.copy(p); }

      if (me.work && me.work<9 && me.work!==2) {
        const yaw = spot.side*(me.work<2 ? .785 : TURN);
        turn(yaw,dt,me.work<1 ? 8 : 19);
      }
      c.at.set(base + me.x, me.y - 0.016, me.z); pose.yaw = me.yaw; pose.mode = me.mode === 'stand' ? 'stand' : me.mode; pose.vy = -me.vy; pose.flip = 0; pose.speed = 39 * (me.pace || 1); pose.run = me.run / 1.02 * 2 * PI / 0.082; pose.wind = 0.6;
      return me;
    },
    after({J}, dt) {
      const s = spot.side, d = -s, p = me.work, smooth = T.MathUtils.smoothstep;
      if (!savedPose && J.footL) for (const o of [J.footL,J.footR])
        kept.push({o, q:new T.Quaternion(), p:new T.Vector3(), fromQ:new T.Quaternion(), fromP:new T.Vector3(), shownQ:new T.Quaternion(), shownP:new T.Vector3()});
      // Blend the whole base pose through sitting down and getting up.
      if (previous !== me.mode && savedPose) {
        duration = me.mode==='sit' ? .48 : previous==='sit' ? .38 : .28;
        settle = 0; previous = me.mode;
        for (const b of kept) {
          b.fromQ.copy(b.shownQ); b.fromP.copy(b.shownP);
        }
      }
      settle = Math.min(1,settle+dt/duration);
      for (const b of kept) {
        b.q.copy(b.o.quaternion); b.p.copy(b.o.position);
        if (settle < 1 && !b.o.name.startsWith('sway_')) {
          b.o.quaternion.slerp(b.fromQ,1-soft(settle)); b.o.position.lerp(b.fromP,1-soft(settle));
        }
        b.shownQ.copy(b.o.quaternion); b.shownP.copy(b.o.position);
      }
      savedPose = true;
      kneel += ((me.mode==='work' ? 1 : 0)-kneel)*(1-Math.exp(-dt*10));
      if (watch) for (const o of Object.values(watch)) { o.L = o.R = false; o.free = false; }
      // One clock for fingers, lips, the change of portion and chewing.
      const t=me.eat;
      me.lift=smooth(t,.025,.32)*(1-smooth(t,.52,.78));
      me.open=smooth(t,.02,.22)*(1-smooth(t,.395,.52));
      const chew=Math.sin(2*PI*smooth(t,.68,1))**2;
      if (!me.toast) embers=0;
      else if (me.toast>.18+.32*embers) { timber.ember(); embers++; }
      if (t>=.36 && me.bite>things.bites) things.eaten(me.bite);
      const beat = beatNow(), h = hands(pulse), in_ = soft(me.play), sway = Math.sin(h.beat*PI/4)*in_*(.3+.7*h.busy), tap = Math.max(0,Math.cos(h.beat*PI*2))**3*in_*h.busy;
      const leanFor = me.rod || Math.min(me.spit,9-me.spit);
      if (leanFor) {
        const v = soft(leanFor)-soft(leanFor-1);
        J.hips.rotation.x += .52*v; J.chest.rotation.x += .54*v; J.chest.rotation.z -= d*.29*v;
      }

      // Shorten the stride through the gap beside the stack.
      if (me.mode==='run' && !p) {
        const small=smooth(2.16-me.z,0,.32);
        for (const n of ['L','R']) J['leg'+n].rotation.x*=1-.54*small;
      }
      const tip = smooth(me.play,0,.4)*(1-smooth(me.play,.4,.88));
      if (me.play) {
        J.chest.rotation.z += sway*.035 - d*.74*tip;
        J.chest.rotation.x += tap*.012;
        J.hips.rotation.z -= d*.28*tip;
        J.hips.position.x += d*.151*tip;
      }
      // Her legs stay on the bank while her shoulders follow the cast.
      seat = clamp(seat + (me.mode==='sit' ? 1 : -1)*dt*3.1,0,1);
      const seatedWeight = soft(seat);
      if (seat) {
        seated.copy(J.hips.quaternion).invert();
        let correction=0;
        for (const n of ['L','R']) {
          const leg=J['leg'+n], shin=J['shin'+n], foot=J['foot'+n];
          const yaw=-c.sella.root.rotation.y + (n==='L'?.095:-.095);
          // Raise the knees to the height needed for a level sole.
          const hip=leg.getWorldPosition(at).y, shinAngle=-1.145;
          const thigh=-Math.acos(clamp((hip-.122-.255*Math.cos(shinAngle))/.378,-1,1));
          lower.setFromEuler(legs.set(thigh,yaw,0,'YXZ'));
          leg.quaternion.slerp(lower.premultiply(seated),seatedWeight);
          shin.rotation.x += (shinAngle-thigh-shin.rotation.x)*seatedWeight;
          foot.rotation.x = -shinAngle*seatedWeight;
          if (seatedWeight<1) {
            // Keep the sole flat while the base pose settles into the seat.
            shin.getWorldQuaternion(foot.quaternion).invert();
            foot.quaternion.multiply(lower.setFromEuler(legs.set(0,c.sella.root.rotation.y+yaw*seatedWeight,0)));
            correction=Math.max(correction,.122-foot.getWorldPosition(at).y);
          }
        }
        J.hips.position.y+=correction;
      }
      timber.pose(p,me.blow,squat);
      // Turn the far shoulder toward the second half, then unwind as she rises.
      const far=smooth(p,8,8.5)*(1-smooth(p,8.5,9));
      if (far) {
        J.chest.rotation.y -= s*.78*far;
        const arm=s>0 ? J.armL : J.armR;
        arm.getWorldPosition(at);
        const reach=smooth(p,8,8.38)*(1-smooth(p,8.52,8.65));
        at.x+=s*.073*reach; at.y+=.043*reach; at.z-=.006*reach;
        arm.position.copy(arm.parent.worldToLocal(at));
      }
      // Let the reaching shoulder slide forward and down under the wrap.
      const across = Math.max(soft(leanFor)-soft(leanFor-1),
        p>=7 ? 1-soft((p-7)*2) : soft((p-3)*2)*(1-soft((p-4.48)*2)));
      if (across) {
        const arm=d>0 ? J.armL : J.armR;
        arm.getWorldPosition(at);
        J.chest.worldToLocal(at);
        at.x+=d*.012*across; at.y-=.036*across; at.z+=.021*across;
        arm.position.copy(arm.parent.worldToLocal(J.chest.localToWorld(at)));
      }
      // Keep the tails behind the shoulders as the torso folds forward.
      for (const tail of tails) {
        const bend=J.chest.rotation.x+J.hips.rotation.x;
        tail.rotation.x -= clamp(bend*1.05,0,1.56);
        // Counter the sideways roll into the banjo reach. The tails
        // both trail to local -x, even when the instrument swaps sides.
        tail.rotation.z = .10 + .14*smooth(bend,.1,.95) + (d>0 ? .98 : -.64)*tip;
      }
      J.hips.parent.updateMatrixWorld(true);
      const inFlight = timber.state==='toss' || timber.falling;
      timber.update(dt,p,me.blow,c.sella.root.rotation.y,J.chest,touch,lit);
      if (me.follow) timber.follow(me.follow,touch);
      if (seat) for (const n of [-1,1]) {
        const knee = J[n>0?'shinL':'shinR'];
        knee.getWorldPosition(at); at.y += .111;
        touch(null,n,at,seatedWeight);
      }
      byWater.pose(J,me,s,touch,dt,c.W.water.position.y,clock,timber.ember);
      banjo.play(J,d,me.play,h,dt,touch);
      if (watch) watch.halfL.free = watch.halfR.free = inFlight;
      J.head.getWorldPosition(at); at.y += 0.12; const body = me.yaw + J.hips.rotation.y + J.chest.rotation.y, free = me.mode === 'run' ? 0.55 : me.mode === 'work' ? 0.15 : me.task === 'eat' && me.spit===5 ? .23 : 1; let yaw = 0.62 - body, up = 0.42;
      if (me.mode === 'sit') { yaw = 0.35 * -spot.side; up = me.task === 'fish' ? -0.12 : 0.12; }
      if (me.gaze || clock - cursor.last < 9) { if (me.gaze) eye.copy(me.gaze).sub(at); else { eye.set(cursor.x, cursor.y, 0.5).unproject(camera).sub(camera.position); const k = (at.z + 1.7 - camera.position.z) / eye.z; eye.multiplyScalar(k).add(camera.position).sub(at); } yaw = Math.atan2(eye.x, eye.z) - body; up = Math.atan2(eye.y, Math.hypot(eye.x, eye.z)); if (me.gaze === byWater.at) yaw = clamp(yaw,-.66,.66); }
      const roast=smooth(me.spit,3.2,4)*(1-smooth(me.spit,4,4.85));
      yaw += (s*.19-yaw)*roast;
      yaw = clamp(yaw * free, -1.35, 1.35); up = clamp(up * free, -0.6, 0.75); const slow = 1 - Math.exp(-dt * 6), quick = 1 - Math.exp(-dt * 16);
      head.y += (clamp(yaw * 0.78, -0.95, 0.95) - head.y) * slow; head.x += (clamp(-up * 0.8, -0.5, 0.34) - head.x) * slow; look.x += (clamp((yaw - head.y) * 44, -18, 18) - look.x) * quick; look.y += (clamp(-(up + head.x) * 34, -5, 9) - look.y) * quick;
      const lean = J.chest.rotation.x + J.hips.rotation.x; J.head.rotation.set(head.x - lean * 0.8, head.y, -0.09 * me.home); J.head.rotation.x += tap * 0.045 + (me.task === 'eat' ? 0.09*me.lift + .024*chew : 0); J.head.rotation.z += sway * 0.05; J.head.rotation.x += .35 * kneel;
      if(far) {
        // Keep her gaze level across the turn of the shoulders.
        J.head.rotation.x-=.21*far;
        J.head.rotation.y+=J.chest.rotation.y;
        J.head.quaternion.premultiply(lower.setFromAxisAngle(at.set(0,1,0),-J.chest.rotation.y));
      }
      if ((next -= dt) < 0) { blink = 0.13; next = 2.8 + Math.random() * 3.4; } blink -= dt; const [gap, wide] = me.task === 'eat' ? [me.open*.79+.06*chew, .2+.24*chew] : me.play === 1 ? lips(beat) : [0, 0]; /* she sings only with the banjo (Arnaud, 2026-12-24) */ draw(look.x, look.y, blink > 0 && !still, gap, wide); for (const m of faces) m.map = face; // every picture: people.js puts its own face back when it blinks
    },
    end() { removeEventListener('pointermove', move); document.documentElement.removeEventListener('pointerleave', leave); for (const m of faces) m.map = open; face.dispose(); c.sella.lit = herLight; layDown(false); laid.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); banjo.end(); timber.end(); things.dispose(); angler.dispose(); flames.geometry.dispose(); flames.material.dispose(); },
  };
}
