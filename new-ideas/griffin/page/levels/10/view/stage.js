// The hall is a book: what the griffin does to the hall itself in phases 2 and 3 (rules/griffin.js). Models by Astra 6.3 high (batch G1).
// Phase 2: the picture of the hall is a page that curls away and leaves a hall of cut paper, with towers that fold up out of the road. Phase 3: the lamps go out, one sheet of silk falls, and the griffin is a shadow on it.
//   const stage = makeStage({scene, renderer, camera, W, land});  await stage.load();  each picture: stage.update(dt) before the light, stage.dim(sun, sky, lights) after it
import * as T from 'three';
import {X, Y, clamp01, lerp, smooth} from './kit.js';
import {M, many, figure} from './models.js';
import {loadGlb} from './glb.js';
import {GLTFLoader} from '../vendor/GLTFLoader.js';
import {MeshoptDecoder} from '../vendor/meshopt_decoder.module.js';
import {flat, prepare} from './flat.js';
import {createGriffinMotion} from './griffin-motion.js';
import {hangSilk, lights, curtain, project, bindBook} from './change.js';
import {shadowPose} from './shadow-pose.js';
import {silk, tornSilk, anchorCuts} from './great-silk.js';
import {SURFACES} from './world.js';
const FROM = 240, TO = 320, CLOTH = -3, TALL = 1.36, SIZE = 1.42; // the arena in metres; where the silk hangs; how much the silk is stretched to fill the picture; how much larger the shadow is than the griffin
const ADD = {transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false, side: T.DoubleSide}, BEAST = {'glow*': 'ember', '*': 'enamel'};
export function makeStage({scene, renderer, camera, W, land}) {
  const S = {ready: false, dark: 0, paper: false, silkDown: 0, behind: 0, lit: 0}, all = new T.Group(); all.visible = false; scene.add(all); let paperHall, moon, bays, shadow, clawArm, bird, glow, back, towers, cloth = null, clothKey = '', last = null, seen = '', lampX = 0;
  /* ---------- the page that curls away with a picture of the hall on it ---------- */
  const shot = new T.WebGLRenderTarget(1600, 900, {type: T.HalfFloatType, samples: 4}), wide = 64, tall = 26, page = new T.Mesh(new T.PlaneGeometry(wide, tall, 150, 8), new T.ShaderMaterial({side: T.DoubleSide, uniforms: {map: {value: shot.texture}, view: {value: new T.Matrix4()}, curl: {value: 0}, way: {value: 1}, r: {value: 1.25}}, vertexShader: `
      uniform mat4 view;uniform float curl,way,r;varying vec4 at;varying float turn;varying vec2 u;
      void main(){vec4 w=modelMatrix*vec4(position,1.);at=view*w;float s=position.x*way+(position.y-4.)*.16,over=s-curl;turn=0.;vec3 q=w.xyz;u=position.xy;
        if(over>0.){float a=over/r;if(a<3.14159){q.x+=way*(r*sin(a)-over);q.z+=r*(1.-cos(a));turn=a;}else{q.x+=way*(-(over-3.14159*r)-over);q.z+=2.*r;turn=3.14159;}}
        gl_Position=projectionMatrix*viewMatrix*vec4(q,1.); // Keep the curled lip behind every feather, including during a camera push.
        q.z=mix(w.z,q.z,.20); vec4 depth=projectionMatrix*viewMatrix*vec4(q,1.);
        gl_Position.z=gl_Position.w*depth.z/depth.w;}`, fragmentShader: `
      uniform sampler2D map;varying vec4 at;varying float turn;varying vec2 u;
      void main(){float shade=.55+.45*abs(cos(turn));if(turn<1.5708){gl_FragColor=vec4(texture2D(map,at.xy/at.w*.5+.5).rgb*shade,1.);return;}
        // the back of the page: old dark paper, a woodcut of arches in gold ink, a gold edge
        vec2 q=u;float bay=abs(fract(q.x/5.2)-.5)*5.2,floor_=mod(q.y+13.,6.4),arch=length(vec2(bay,max(0.,floor_-3.1)))-1.9;float ink=smoothstep(.09,.03,abs(arch))+smoothstep(.06,.02,abs(arch+.3))*.7+smoothstep(.10,.04,abs(floor_-.2))+smoothstep(.05,.02,abs(floor_-.55))*.6;
        float grain=.86+.14*sin(q.x*1.7+sin(q.y*2.3))*sin(q.y*1.1);vec3 c=mix(vec3(.23,.075,.12),vec3(.36,.14,.13),smoothstep(-13.,13.,q.y))*grain;c=mix(c,vec3(.95,.55,.20),clamp(ink,0.,1.)*.62);
        float hem=smoothstep(.34,.22,min(abs(q.x-31.4),abs(q.x+31.4)));c=mix(c,vec3(1.1,.66,.24),hem);gl_FragColor=vec4(c*(shade+.12),1.);}`})); page.frustumCulled = false; page.visible = false; scene.add(page);
  // Takes a picture of the hall as it stands, without the people and the griffin.
  const hidden = [], lamps = [];
  function takePicture() {
    const zoom = camera.zoom; camera.zoom *= .64; camera.updateProjectionMatrix();
    hidden.length = 0;
    for (const o of scene.children) if (o.visible && !land.has(o)) { if (o.isPointLight) { lamps.push([o, o.intensity]); o.intensity = 0; } /* dark, but still counted: another number of lamps would need every drawing program anew */ else { hidden.push(o); o.visible = false; } }
    const old = renderer.getRenderTarget(), clear = renderer.autoClear; renderer.autoClear = true; camera.updateMatrixWorld(); renderer.setRenderTarget(shot); renderer.render(scene, camera); renderer.setRenderTarget(old); renderer.autoClear = clear; for (const o of hidden) o.visible = true; for (const [l, k] of lamps.splice(0)) l.intensity = k;
    page.material.uniforms.view.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); page.position.set(camera.position.x, 6.6, -2.7); page.material.uniforms.way.value = -boss.face; camera.zoom = zoom; camera.updateProjectionMatrix();
  }
  /* ---------- loading ---------- */
  S.load = async () => {
    const own = (n, o = {}) => ({url: `silk/${n}.glb`, kinds: SURFACES, ...o}); await loadGlb({'paper-hall': own('paper-hall', {joints: false, loose: 0.03 /* its thin arches */}), 'book-road': own('book-road', {joints: false}), 'paper-moon': own('paper-moon', {joints: false}), 'pop-a': own('pop-a'), 'pop-b': own('pop-b'), 'pop-c': own('pop-c'), crane: own('crane', {size: 1.7}), 'end-page': own('end-page'), 'griffin-paper': {url: 'silk/griffin-paper.glb', kinds: {'*': 'enamel'}, tint: {'glow | beak': '#ffbd39', 'glow | eye': '#b3ffff'}}, 'griffin-blade': {url: 'silk/griffin-blade.glb', kinds: BEAST}, 'claw-through': {url: 'silk/claw-through.glb', kinds: BEAST}, 'beak-through': {url: 'silk/beak-through.glb', kinds: BEAST}});
    for (const n of ['griffin-paper', 'griffin-blade', 'claw-through', 'beak-through']) prepare(M[n]);
    const list = []; for (let x = FROM; x < TO; x += 8) list.push({x, z: 0}); paperHall = new T.Group(); paperHall.add(many('paper-hall', list.map(e => ({...e, z: -8.75})), 0, {wide: true}), many('book-road', list.map(e => ({...e, y: 0.02})), 0, {wide: true})); moon = many('paper-moon', [{x: 0, z: 0}]); moon.position.set(0, 7.6, -5.2); paperHall.add(moon); all.add(paperHall);
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), raw = async n => (await loader.parseAsync(await (await fetch(`silk/${n}.glb`)).arrayBuffer(), '')).scene, [cl, gr] = await Promise.all([raw('great-silk'), raw('boss')]);
    // the griffin behind the silk: only its shadow is drawn. Its packed meshes get a group each, so that Astra's pose can stretch them
    const root = gr.getObjectByName('root') || gr, J = {}; root.traverse(o => { if (o.name && !o.isMesh) J[o.name] = o; }); const meshes = []; root.traverse(o => { if (o.isMesh) meshes.push(o); }); for (const m of meshes) { const g = new T.Group(); g.position.copy(m.position); m.position.set(0, 0, 0); m.parent.add(g); g.add(m); g.isMeshBox = true; }
    root.rotation.y = -1.25; const motion = createGriffinMotion(T, J, {offset: 0}), pose = shadowPose(T, J), mark = new T.Object3D(); mark.position.set(-1.12, -0.38, 0); root.getObjectByName('shadowBill').parent.add(mark); const play = silk(T, root, mark); /* mark: the middle of the bill that is drawn */ shadow = {root, J, motion, pose, play, off: 0, lift: 0, at: 0, of: null, mode: '', length: 1, flip: 1};
    bays = new T.Group(); for (let x = FROM; x < TO; x += 8) { const g = cl.clone(true); g.position.set(x, 0, 0); g.traverse(o => { if (o.isMesh) { o.material = play.material; o.castShadow = o.receiveShadow = false; o.frustumCulled = true; } }); bays.add(g); } bays.scale.y = TALL; bays.position.z = CLOTH; bays.visible = false; all.add(bays);
    back = new T.Mesh(new T.PlaneGeometry(60, 26), new T.ShaderMaterial({uniforms: {lit: {value: 0}}, vertexShader: 'varying vec2 u;varying float w;void main(){u=position.xy;w=(modelMatrix*vec4(position,1.)).x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 u;varying float w;uniform float lit;void main(){if(w<${FROM - 3.8})discard;gl_FragColor=vec4(vec3(1.15,.40,.07)*lit*(.35+.65*exp(-dot(u,u)*.012)),1.);}`})); back.position.set(0, 6, CLOTH - 1.6); back.visible = false; all.add(back);
    const lift = n => { const f = flat(figure(n)); f.root.visible = false; all.add(f.root); f.at = null; return f; }; clawArm = lift('claw-through'); bird = lift('beak-through'); S.figures = [clawArm, bird];
    towers = [0, 1, 2, 3, 4, 5].map(() => null); S.blade = flat(figure('griffin-blade')); S.blade.root.visible = false; scene.add(S.blade.root); S.figures.push(S.blade);
    shafts = Array.from({length: 7}, () => { const m = new T.Mesh(SHAFT, shaftMat.clone()); m.visible = false; m.renderOrder = 5; all.add(m); return m; }); { const m = tornSilk(T, [{x: 0, y: 6, radius: 1, kind: 2}], CLOTH); m.visible = false; all.add(m); } // never seen: with it the torn silk is prepared before play
    hangSilk(shadow,paperHall,renderer,mark);
    S.ready = true;
  };
  /* ---------- light that falls through a tear ---------- */
  const SHAFT = new T.PlaneGeometry(1, 1, 1, 12), shaftMat = new T.ShaderMaterial({...ADD, uniforms: {a: {value: 1}}, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;uniform float a;void main(){float s=sin(v.x*3.14159);gl_FragColor=vec4(1.,.51,.13,a*s*s*smoothstep(0.,.03,1.-v.y)*smoothstep(0.,.05,v.y)*(.10+.5*pow(v.y,5.)));}'}); let shafts = [];
  const shaft = (m, h, way) => { const g = m.geometry === SHAFT ? m.geometry = SHAFT.clone() : m.geometry, q = g.attributes.position; if (m.of !== h.of) { m.of = h.of; for (let j = 0; j <= 12; j++) for (let i = 0; i < 2; i++) { const t = j / 12, w = h.radius * (0.9 + 2.6 * t); q.setXYZ(j * 2 + i, h.x + way * t * 1.1 + (i - 0.5) * w, h.y * (1 - t) + 0.05, CLOTH + 0.3 + t * 3.6); } q.needsUpdate = true; g.computeBoundingSphere(); } m.material.uniforms.a.value = h.open * S.lit; m.visible = true; };
  /* ---------- towers of folded paper ---------- */
  const HIGH = {'pop-a': [2, 1], 'pop-b': [3.6, 2], 'pop-c': [5, 3]};
  function fold(f, kind, up) { const [high, n] = HIGH[kind], L = (high - 0.016) / (2 * n * Math.cos(0.45)), whole = Math.acos(0.0048 / L) - 0.45, now_ = Math.acos(Math.min(1, Math.max(0.0048, up * high - 0.016) / (2 * n * L))) - 0.45, a = Math.min(whole, Math.max(0, now_)); for (let k = 1; k <= n * 2; k++) { const t = a * (k === 1 ? -1 : k % 2 ? -2 : 2); f.J['Front' + k].rotation.x = t; f.J['Back' + k].rotation.x = -t; if (k % 2 === 0) f.J['Deck' + k / 2].rotation.x = -a; } }
  const kinds = {}; function showTowers() { for (const k in kinds) for (const f of kinds[k]) f.root.visible = false; const used = {}; for (const q of pops) { const n = used[q.art] = (used[q.art] || 0) + 1, list = kinds[q.art] ||= []; if (!list[n - 1]) { list.push(figure(q.art)); scene.add(list[n - 1].root); } const f = list[n - 1]; f.root.visible = q.up > 0.005; f.root.position.set(X(q.x), 0.03, -1.35); f.root.rotation.y = 0.06 * Math.sin(q.x); fold(f, q.art, q.up); } }
  /* ---------- the shadow, and what breaks through the silk ---------- */
  const SHOWS = {clawWarn: 'clawWarn', stabWarn: 'stabWarn', stab: 'high', turnWarn: 'turnWarn', quillWarn: 'quillWarn', sweepWarn: 'sweepWarn', lampsOut: 'lampsOut', roar: 'roar', idle: 'high', fallen: 'fallen'}, V = new T.Vector3();
  function showShadow(dt) {
    const b = boss, s = shadow, flip = b.face > 0 ? -1 : 1, blow = b.hand && b.hand.t > 0.3 ? b.hand.t - 0.3 : 0, mode = blow ? 'claw' : SHOWS[b.mode] || 'high', fresh = s.of !== b; if (b.mode !== s.mode || fresh) { s.mode = b.mode; s.length = Math.max(b.t, 0.01); } if (fresh) { s.of = b; s.at = X(b.x); lampX = s.at; s.was = b.x; }
    s.pose.restore(); const lampsOff = b.mode === 'lampsOut'; const st = {mode, t: blow || Math.max(0, mode === 'high' ? 3 : b.t), length: blow ? 0.4 : mode === 'high' ? 3 : s.length, vx: -Math.abs(b.x - s.was) / 20 / Math.max(dt, 1 / 240) / SIZE, vy: 0, phase: 3, face: -1, side: 1, headY: lampsOff ? undefined : Math.max(0.9, b.beak / 20 / SIZE - 1.05), flash: b.flash}; s.was = b.x; if (fresh) s.motion.reset(st); else if (dt > 0) s.motion.update(Math.min(dt, 0.05), st);
    const gape = beakOpen() ? 0.8 + 0.2 * Math.sin(now * 5) : b.mode === 'clawWarn' || b.mode === 'stabWarn' ? 0 : 0.12; const up = b.mode === 'clawWarn' || b.hand ? 1 : 0; s.claw = fresh ? up : (s.claw ?? 0) + (up - (s.claw ?? 0)) * (1 - Math.exp(-dt * 9)); s.gape = fresh ? gape : (s.gape ?? 0) + (gape - (s.gape ?? 0)) * (1 - Math.exp(-dt * 11)); /* the beak opens while it can be hurt */ s.pose({through: !!b.hand, bite: b.mode === 'stab', open: s.gape, claw: s.claw}); s.flip = flip; s.at += (X(b.x) - s.at) * (1 - Math.exp(-dt * 12)); lampX += (s.at - flip * 0.6 - lampX) * (1 - Math.exp(-dt * 3));
    const holes = tears.map(h => ({x: X(h.x), y: Y(h.y), radius: Math.max(0.01, (h.open ?? 0.4) * (h.r >= 26 ? h.r / 20 : h.r / 20 * 0.55)), kind: h.r >= 26 && h.r !== 30 ? 2 : h.kind % 2, open: h.open ?? 0.4, depth: h.depth, of: h}));
    s.play.material.uniforms.plant.value = Math.max(0,s.root.position.y*SIZE);
    s.play.U.lit.value = S.lit; const hit = s.play.draw(renderer, {lamp: [lampX, 5], scale: SIZE, at: s.at + s.off, flip, soft: 0.35, holes}); // the light of its beak stands where the rules let it be hit
    if (b.mode !== 'stab') { const k = fresh ? 1 : 1 - Math.exp(-dt * 10); s.off += (X(beakX(b)) - hit.x) * k; s.root.position.y = lampsOff ? s.root.position.y * (1 - k) : clamp(s.root.position.y + (Y(beakY(b)) - hit.y) / SIZE * k, -0.35, 0.5); }
    S.hit = [hit.x, hit.y, s.root.position.y]; window.HIT = S.hit; const key = tears.map(h => (h.id ??= ++ids) + (h.open >= 1 ? 'o' : h.open?.toFixed(1))).join(); if (key !== clothKey) { clothKey = key; if (cloth) { all.remove(cloth); cloth.geometry.dispose(); cloth = null; } if (holes.length) { const cuts = anchorCuts(T, bays.children, holes, CLOTH); for (const c of cuts) c.of.depth = c.depth; /* found once for each tear */ cloth = tornSilk(T, cuts, CLOTH); all.add(cloth); } }
    shafts.forEach((m, i) => holes[i] ? shaft(m, holes[i], holes[i].x < lampX ? -1 : 1) : m.visible = false);
    const arm = b.hand; clawArm.root.visible = !!arm; if (arm) { const t = 0.7 - arm.t, out = smooth(0, 0.07, t) * (1 - smooth(0.42, 0.7, t)), x = X(arm.x), r = clawArm.root; r.scale.setScalar(1.5); r.position.set(x - b.face * 2.7, 5.6, CLOTH - 0.2); r.up.set(0, 1, 0); r.lookAt(x - b.face * 0.5, 0.9, 0.2); V.set(0, -1.65, lerp(-3.8, 2.1, out)).applyQuaternion(r.quaternion); r.position.add(V); clawArm.J.wrist.rotation.x = lerp(-0.3, 0.6, out); for (let i = 1; i <= 4; i++) clawArm.J['claw' + i].rotation.x = lerp(-0.1, i === 4 ? 0.4 : 0.35, smooth(0.05, 0.2, t)); }
    const on = b.mode === 'stab'; bird.root.visible = on; if (on) { const t = TUNE.boss.stabStays - b.t, out = smooth(0, 0.1, t) * (1 - smooth(TUNE.boss.stabStays - 0.3, TUNE.boss.stabStays, t)), x = X(b.aim); bird.way = b.face; const r = bird.root; r.scale.setScalar(0.72); r.rotation.set(0.36, bird.way * 1.02, 0, 'YXZ'); bird.J.neck1.rotation.x = 0.16; bird.J.neck2.rotation.x = -0.18; bird.J.head.rotation.set(0.3 + 0.03 * Math.sin(now * 9), 0, 0); bird.J.jaw.rotation.x = 0.25 + 0.3 * Math.abs(Math.sin(now * 5)); r.position.set(0, 0, 0); r.updateMatrixWorld(true); bird.J.head.localToWorld(V.set(0, -0.106, 3.31)); r.position.set(x - V.x, Y(beakY(b)) - V.y, 0.1 - V.z); V.set(0, 0, -6 * (1 - out)).applyEuler(r.rotation); r.position.add(V); r.updateMatrixWorld(true); }
  } let ids = 0;
  /* ---------- the end: the griffin is pressed into the great book as a picture, and its page is the way out ---------- */
  S.book = () => {
    const root = new T.Group(), set = {root, open: 0, halo: null}, mat = (c, o = {}) => new T.MeshStandardMaterial({color: c, roughness: 0.8, side: T.DoubleSide, ...o}), seam = -3, box = (w, h, d, m, x, y, z, to) => { const q = new T.Mesh(new T.BoxGeometry(w, h, d), m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; to.add(q); return q; };
    const half = side => { const g = new T.Group(); g.position.set(seam, 0.05, 0); root.add(g); box(6.5, 4.95, 0.12, mat('#571730'), side * 3.25, 2.45, -0.5, g); for (let i = 0; i < 5; i++) box(6.3 - i * 0.04, 4.7, 0.05, mat(i % 2 ? '#9b4e29' : '#cd8744'), side * (3.18 + i * 0.02), 2.42, -0.4 + i * 0.075, g); return g; }, left = half(-1), right = half(1);
    const leaf = figure('end-page'); leaf.root.position.set(3.05, 0.14, 0.1); right.add(leaf.root); set.leaf = leaf; set.J = {eye: leaf.J.eye};
    { const blank = box(5.9, 4.5, 0.05, mat('#4d2220'), -3.05, 2.4, 0.05, left); blank.castShadow = false; }
    const rod = new T.Mesh(new T.CylinderGeometry(0.17, 0.17, 4.9, 14), mat('#b04f31', {metalness: 0.4})); rod.position.set(seam, 2.45, 0.12); root.add(rod); for (const h of [0.2, 1.3, 3.6, 4.6]) { const o = new T.Mesh(new T.TorusGeometry(0.19, 0.04, 6, 18), mat('#ffd075', {metalness: 0.5})); o.rotation.x = Math.PI / 2; o.position.set(seam, h, 0.12); root.add(o); }
    const door = new T.Mesh(new T.PlaneGeometry(5.6, 4.5), new T.ShaderMaterial({uniforms: {a: {value: 0}}, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float a;void main(){vec2 q=u-vec2(.5,.45);gl_FragColor=vec4(mix(vec3(.5,.16,.05),vec3(2.4,1.25,.45),exp(-dot(q,q)*5.))*a+vec3(.03,.01,.03),1.);}'})); door.position.set(seam + 3.05, 2.35, -0.62); root.add(door);
    S.bind = bindBook(set, left, right, rod, door, shadow, bays, bird, clawArm.root, shafts, back, renderer, SIZE, still_);
    return set;
  }; const still_ = matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* ---------- each picture ---------- */
  S.update = dt => {
    if (!S.ready) return; const b = boss, T0 = TUNE.boss, e = b.mode === 'turnHall' ? T0.turnHall - b.t : b.mode === 'lampsOut' ? T0.lampsOut - b.t : 9, new_ = b !== last; last = b;
    if (b.mode === 'turnHall' && (new_ || seen !== 'turnHall')) { all.visible = false; W.hush?.(false); takePicture(); S.taken = b; } seen = b.mode; const play = b.phase > 1 && b.mode !== 'roam', ends = b.mode === 'fallen';
    page.visible = b.mode === 'turnHall' && S.taken === b && e < 3.86; if (page.visible) page.material.uniforms.curl.value = lerp(22, -46, smooth(0.46, 3.84, e) ** 1.15);
    if (S.bind(S, b, ends && gate, cloth)) {
      all.visible = bays.visible; paperHall.visible = false;
      W.hush?.(S.silkDown === 1); return;
    }
    const silk = b.phase === 3 && !THIRD.kind; // the shadow play behind the great silk. The other last parts (rules/third.js) stay in the hall of paper, only darker
    S.silkDown = !silk || !play ? 0 : smooth(.84, 2.19, e);
    all.visible = play; S.paper = play && (!silk || e < 2.85); paperHall.visible = S.paper;
    if (S.paper) {
      // The paper moon is a cutout on the next leaf. Catch it in the arch.
      const opening = SECOND.kind === 'page' && inSecond(b) && b.page;
      const through = opening ? (b.mode === 's-tear' ? smooth(.05,.69,1-b.t/b.long) : 1) * (1-smooth(.18,1,b.up)*.19-.81*((b.mode==='s-rise'||b.mode==='s-smug'||b.mode==='s-last') ? smooth(0,1,1-b.t/b.long) : 0)) : 0;
      moon.position.x = lerp(X(b.x)-9+.12*Math.sin(now*.5), opening ? X(opening.hole) : 0, through);
      moon.position.y = lerp(7.6,4.79+1.02*smooth(.25,1,b.up||0),through);
    }
    S.dark = !play ? 0 : b.phase === 3 ? silk || b.mode === 'fallen' ? lights(e) : THIRD.kind === 'lamps' ? 0.9 * (b.mode === 't-begin' ? clamp(1 - b.t / b.long, 0, 1) : 1) : 0 : 0; /* one lamp for each snap of its beak */ S.lit = silk && play ? smooth(1.17, 2.76, e) : 0; S.behind = silk && play ? smooth(2.92, 3.67, e) : 0;
    // On the third impact the paper moon and the existing lamps falter together.
    if (b.mode === 's-last' && SECOND.kind === 'page') {
      const t = b.long - b.t;
      S.dark = .7 * smooth(.14,.37,t) * (.25 + .75 * (.5 + .5*Math.sin(17*t + Math.sin(24*t))));
    }
    moon.scale.setScalar(1 - .8*S.dark);
    bays.visible = silk && play && S.silkDown > 0; if (bays.visible) bays.position.y = 21 * (1 - S.silkDown); curtain(shadow,b,bays,e); back.visible = bays.visible && S.lit > 0 && b.mode !== 'lampsOut'; back.position.x = lampX; back.material.uniforms.lit.value = S.lit;
    W.hush?.(S.paper || bays.visible && S.silkDown >= 1); showTowers();
    if (b.mode === 'lampsOut' && bays.visible) lampX = project(shadow,b,e,renderer,SIZE,S.lit);
    else if (bays.visible && S.lit > 0) showShadow(dt); else if (!bays.visible) { clawArm.root.visible = bird.root.visible = false; for (const m of shafts) m.visible = false; shadow.of = null; }
  };
  S.shadowed = () => S.ready && boss.phase === 3 && !THIRD.kind && S.behind >= 1 && boss.mode !== 'fallen';
  S.dim = (sun, sky) => { if (S.dark > 0) { sun.intensity *= 1 - 0.8 * S.dark; sky.intensity *= 1 - 0.62 * S.dark; scene.environmentIntensity = 0.75 * (1 - 0.6 * S.dark); } };
  return S;
}
