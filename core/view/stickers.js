// Phones and tablets: small people, monsters and animals become live stickers. In a boss fight a soldier is a finger's width high on the screen, but 30 of them took two thirds of all drawing: 8,000 triangles each, drawn again as line, shadow and mirror image
// (Arnaud's recording of 26 December 2026, the boss's last part). So each is really drawn only now and then, into a small picture of its own, exactly as the camera sees it, and stands in the world as that picture, on a card that faces the camera.
// The card moves in every picture; the pose changes 10 to 30 times a second, as in a drawn film. Whoever is too large for a card, new, or finds no place is drawn as always.
//   const stickers = createStickers({renderer, scene, camera, sun, lights});
//   stickers.slow(actor)               its update() then runs only when its turn comes, for all the time it missed
//   stickers.plan(dt, n)               before anybody moves: who gets a new picture now (n of them, 0: no stickers at all)
//   stickers.shoot(actors, bones)      right before the picture: takes the new ones and puts all others away; stickers.done() brings them back
import * as T from 'three';
const LINE = 1.02, INK = 'vec3(.033,.019,.024)'; // the drawn line round them, in points: worked out from the picture. As shapes of its own behind each part it was a third of the drawing
const CELL = 160, ACROSS = 12, DOWN = 6, SHEET = [4, 2], SHOTS = SHEET[0] * SHEET[1], PAD = 3, FIRST_LAYER = 8; // the album holds 72 pictures of 160 points; up to 8 are taken at once
// How far the skin reaches round each joint, in metres: one point in seven is enough.
const reaches = new WeakMap();
function reachOf(mesh) {
  const g = mesh.geometry; let r = reaches.get(g); if (r) return r; r = new Float32Array(mesh.skeleton.bones.length).fill(-1); const p = g.attributes.position, I = g.attributes.skinIndex, W = g.attributes.skinWeight, V = new T.Vector3(), inv = mesh.skeleton.boneInverses;
  for (let i = 0; i < p.count; i += 7) for (let k = 0; k < 4; k++) if (W.getComponent(i, k) > 0.2) { const b = I.getComponent(i, k); r[b] = Math.max(r[b], V.fromBufferAttribute(p, i).applyMatrix4(mesh.bindMatrix).applyMatrix4(inv[b]).length()); }
  reaches.set(g, r); return r;
}
export function createStickers({renderer, scene, camera, sun, lights}) {
  const half = {type: T.HalfFloatType, generateMipmaps: false}, album = new T.WebGLRenderTarget(CELL * ACROSS, CELL * DOWN, {...half, depthBuffer: false}), sheet = new T.WebGLRenderTarget(CELL * SHEET[0], CELL * SHEET[1], {...half, samples: 4});
  const eyes = new T.ArrayCamera(Array.from({length: SHOTS}, (_, i) => { const c = new T.PerspectiveCamera(); c.matrixAutoUpdate = c.matrixWorldAutoUpdate = false; c.layers.set(FIRST_LAYER + i); c.viewport = new T.Vector4(i % SHEET[0] * CELL, Math.floor(i / SHEET[0]) * CELL, CELL, CELL); return c; })); eyes.matrixAutoUpdate = eyes.matrixWorldAutoUpdate = false; eyes.layers.mask = 0; for (let i = 0; i < SHOTS; i++) eyes.layers.enable(FIRST_LAYER + i);
  const booth = new T.Scene(); booth.matrixWorldAutoUpdate = false; // the light of the level, and only those who have their picture taken
  renderer.initRenderTarget(album); renderer.initRenderTarget(sheet); const free = Array.from({length: ACROSS * DOWN}, (_, i) => ACROSS * DOWN - 1 - i), most = ACROSS * DOWN, cards = new Map(); // actor: {cell, rect, age, ...}
  /* ---------- the cards: one order for all of them ---------- */
  const at = new T.InstancedBufferAttribute(new Float32Array(most * 3), 3), box = new T.InstancedBufferAttribute(new Float32Array(most * 4), 4), uv = new T.InstancedBufferAttribute(new Float32Array(most * 4), 4), all = [at, box, uv]; for (const a of all) a.setUsage(T.DynamicDrawUsage);
  const geo = new T.InstancedBufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0], 3)); geo.setIndex([0, 1, 2, 2, 1, 3]); geo.setAttribute('at', at); geo.setAttribute('box', box); geo.setAttribute('cut', uv); geo.instanceCount = 0;
  const U = {album: {value: album.texture}, right: {value: new T.Vector3(1, 0, 0)}, up: {value: new T.Vector3(0, 1, 0)}, eye: {value: new T.Vector3()}, side: {value: new T.Vector3(1, 0, 0)}}, head = 'attribute vec3 at;attribute vec4 box,cut;uniform vec3 right,up,eye,side;varying vec2 v;';
  const look = (frag, o) => new T.ShaderMaterial({uniforms: U, side: T.DoubleSide, vertexShader: head + 'void main(){v=mix(cut.xy,cut.zw,position.xy);vec3 p=at+right*mix(box.x,box.z,position.x)+up*mix(box.y,box.w,position.y);p+=(eye-p)*(.3/length(eye-at));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}', fragmentShader: 'uniform sampler2D album;varying vec2 v;void main(){vec4 c=texture2D(album,v);' + frag + '}', ...o}); // .3: a body is that much thicker than a card
  const body = new T.Mesh(geo, look(`vec2 o=vec2(${(LINE / CELL / ACROSS).toFixed(6)},${(LINE / CELL / DOWN).toFixed(6)});float m=max(c.a,max(max(texture2D(album,v+vec2(o.x,0.)).a,texture2D(album,v-vec2(o.x,0.)).a),max(texture2D(album,v+vec2(0.,o.y)).a,texture2D(album,v-vec2(0.,o.y)).a)));if(m<.1)discard;gl_FragColor=vec4((c.rgb+${INK}*(m-c.a))/m,m);`, {alphaToCoverage: true})), glow = new T.Mesh(geo, look('if(c.a>=.1||c.r+c.g+c.b<.02)discard;gl_FragColor=c;', {transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor}));
  // its shadow: the same picture, turned to the sun
  body.castShadow = true; body.customDepthMaterial = new T.ShaderMaterial({uniforms: U, side: T.DoubleSide, vertexShader: head + 'void main(){v=mix(cut.xy,cut.zw,position.xy);vec3 p=at+side*mix(box.x,box.z,position.x)+vec3(0.,1.,0.)*mix(box.y,box.w,position.y);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}', fragmentShader: 'uniform sampler2D album;varying vec2 v;void main(){if(texture2D(album,v).a<.5)discard;gl_FragColor=vec4(1.);}'});
  for (const m of [body, glow]) { m.frustumCulled = false; m.matrixAutoUpdate = false; m.visible = false; scene.add(m); }
  /* ---------- who is next ---------- */
  const V = new T.Vector3(), W = new T.Vector3(), S = new T.Vector3(), crop = new T.Matrix4(), size = new T.Vector2(); let away = [], on = false;
  const drop = a => { const c = cards.get(a); if (c) { free.push(c.cell); cards.delete(a); } a.card = null; }, small = a => a.small && a.root.visible;
  function plan(dt, n) {
    on = n > 0; if (!on) { for (const a of [...cards.keys()]) drop(a); return; } const l = [];
    for (const c of cards.values()) { c.age += dt; const a = c.actor; c.due = false; l.push([(a.flash?.w > 0.12) !== c.lit ? 1e9 : c.age * (a.quick || 1) * (c.still ? 0.55 : 1), c]); } // who begins or stops flashing goes first; who stands still can wait
    l.sort((a, b) => b[0] - a[0]); for (const [, c] of l.slice(0, n)) c.due = true;
  }
  // Not posed this time? The time it missed is handed over at the next turn: a.owed
  const slow = a => { const move = a.update; a.small = true; a.update = (dt, ...more) => { if (!waits(a, dt)) move.call(a, paid(a), ...more); }; return a; };
  const waits = (a, dt) => { a.owed = (a.owed || 0) + dt; return !!a.card && !a.card.due; }, paid = a => { const t = a.owed; a.owed = 0; return t; };
  // Where somebody is in the picture: [left, bottom, right, top] in points from their feet, or null if too near
  function frame(a) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const P = camera.projectionMatrix.elements, view = camera.matrixWorldInverse; const put = (p, r) => { p.applyMatrix4(view); const w = -p.z; if (w < 1) { x0 = -1e9; return; } const k = size.x / 2 * P[0] / w, x = p.x * k, y = p.y * k; r *= k; x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); y0 = Math.min(y0, y - r); y1 = Math.max(y1, y + r); };
    for (const m of a.meshes3) { if (!m.visible) continue; if (m.isSkinnedMesh) { const r = reachOf(m), B = m.skeleton.bones; for (let i = 0; i < r.length; i++) if (r[i] >= 0) { const e = B[i].matrixWorld; put(V.setFromMatrixPosition(e), r[i] * S.setFromMatrixColumn(e, 0).length()); } } else { const g = m.geometry; g.boundingSphere || g.computeBoundingSphere(); put(V.copy(g.boundingSphere.center).applyMatrix4(m.matrixWorld), g.boundingSphere.radius * S.setFromMatrixColumn(m.matrixWorld, 0).length()); } }
    return x1 - x0 > CELL - PAD * 2 || y1 - y0 > CELL - PAD * 2 ? null : [x0 - PAD, y0 - PAD, x1 + PAD, y1 + PAD];
  }
  const listen = a => { a.meshes3 = []; a.parts3 = []; a.hulls3 = []; a.root.traverse(o => { if (o.isMesh || o.isSprite || o.isPoints) { (o.userData.hull ? a.hulls3 : a.parts3).push(o); if (o.isMesh && !o.userData.noInk) a.meshes3.push(o); } }); };
  function shoot(actors, sendBones) {
    away = []; if (!on) return; renderer.getDrawingBufferSize(size); const shots = [], E = camera.matrixWorld.elements; U.right.value.setFromMatrixColumn(camera.matrixWorld, 0); U.up.value.setFromMatrixColumn(camera.matrixWorld, 1); U.eye.value.setFromMatrixPosition(camera.matrixWorld);
    const s = W.copy(sun.position).sub(sun.target.position); U.side.value.set(s.z, 0, -s.x).normalize(); if (U.side.value.dot(U.right.value) < 0) U.side.value.negate(); booth.children.length = 0; for (const a of [...cards.keys()]) if (!a.used) drop(a);
    for (const a of [...actors].sort((a, b) => !!a.card - !!b.card)) { // whoever has none yet goes first
      if (!small(a)) { if (a.card) drop(a); continue; } let c = a.card; if (c && !c.due) continue; if (shots.length >= SHOTS || !c && !free.length) { if (c) c.due = false; continue; }
      if (!a.parts3 || a.parts3.length !== a.count3) { listen(a); a.count3 = a.parts3.length; } a.root.updateMatrixWorld(true); const r = frame(a); if (!r) { if (c) drop(a); continue; }
      if (!c) cards.set(a, c = a.card = {actor: a, cell: free.pop(), feet: new T.Vector3()}); c.age = 0; c.due = false; c.lit = a.flash?.w > 0.12; c.still = a.root.position.distanceTo(c.feet) < 0.02; c.feet.copy(a.root.position);
      // The part of the picture round them, enlarged to a whole cell
      const i = shots.length, e = eyes.cameras[i], X = size.x / 2, Y = size.y / 2, w = r[2] - r[0], h = r[3] - r[1], // Fill spare texels in a cell with a slightly larger render of small
      // characters. Their screen size and album allocation stay unchanged.
      zoom = Math.min(1.43,(CELL-1)/Math.max(w,h)), kx = X * 2 * zoom / CELL, ky = Y * 2 * zoom / CELL, x = r[0] / X, y = r[1] / Y; crop.set(kx, 0, 0, -1 - x * kx, 0, ky, 0, -1 - y * ky, 0, 0, 1, 0, 0, 0, 0, 1); e.projectionMatrix.multiplyMatrices(crop, camera.projectionMatrix); e.projectionMatrixInverse.copy(e.projectionMatrix).invert(); e.matrixWorld.copy(camera.matrixWorld); e.matrixWorldInverse.copy(camera.matrixWorldInverse); e.near = camera.near; e.far = camera.far;
      const bit = 1 << (FIRST_LAYER + i); for (const o of a.parts3) { o.userData.mask3 = o.layers.mask; o.layers.mask = bit; } V.copy(a.root.position).applyMatrix4(camera.matrixWorldInverse); const m = -V.z / (X * camera.projectionMatrix.elements[0]), g = [album.width, album.height], cx = c.cell % ACROSS * CELL, cy = Math.floor(c.cell / ACROSS) * CELL; c.box = [r[0] * m - V.x, r[1] * m - V.y, r[2] * m - V.x, r[3] * m - V.y]; c.uv = [cx / g[0], cy / g[1], (cx + w*zoom) / g[0], (cy + h*zoom) / g[1]]; shots.push([a, c, cx, cy]);
    }
    if (shots.length) {
      booth.environment = scene.environment; booth.environmentIntensity = scene.environmentIntensity; booth.environmentRotation.copy(scene.environmentRotation); booth.fog = scene.fog; booth.children.push(sun, ...lights, ...shots.map(([a]) => a.root)); sendBones(booth);
      eyes.matrixWorld.copy(camera.matrixWorld); eyes.matrixWorldInverse.copy(camera.matrixWorldInverse); eyes.projectionMatrix.makePerspective(-9, 9, 9, -9, 1, 1e4); // whoever is only half in the picture counts too
      const r = renderer, shadows = r.shadowMap.needsUpdate, clear = r.autoClear, alpha = r.getClearAlpha(), own = eyes.cameras; r.shadowMap.needsUpdate = false; r.autoClear = true; r.setClearAlpha(0); eyes.cameras = own.slice(0, shots.length); const masks = lights.concat(sun).map(l => [l, l.layers.mask]); for (const [l] of masks) l.layers.mask = -1;
      r.setRenderTarget(sheet); r.render(booth, eyes); eyes.cameras = own; r.shadowMap.needsUpdate = shadows; r.autoClear = clear; r.setClearAlpha(alpha); for (const [l, m] of masks) l.layers.mask = m;
      /* into the album. Not with three.js's copyTextureToTexture: that asks the graphics chip five questions for each copy and waits for the answers, a quarter of all our time in a boss fight */ const gl = r.getContext(), from = r.properties.get(sheet).__webglFramebuffer, to = r.properties.get(album.texture).__webglTexture; r.setRenderTarget(null); r.state.bindFramebuffer(gl.READ_FRAMEBUFFER, from); r.state.activeTexture(gl.TEXTURE0); r.state.bindTexture(gl.TEXTURE_2D, to);
      shots.forEach(([a, , x, y], i) => { const e = own[i].viewport; gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, x, y, e.x, e.y, CELL, CELL); for (const o of a.parts3) o.layers.mask = o.userData.mask3; }); r.state.unbindTexture(); r.state.bindFramebuffer(gl.READ_FRAMEBUFFER, null); booth.children.length = 0;
    }
    let n = 0; for (const [a, c] of cards) { const p = a.root.position; at.setXYZ(n, p.x, p.y, p.z); box.setXYZW(n, ...c.box); uv.setXYZW(n, ...c.uv); n++; a.root.visible = false; away.push(a); } geo.instanceCount = n; for (const b of all) { b.clearUpdateRanges(); b.addUpdateRange(0, n * b.itemSize); b.needsUpdate = true; } body.visible = glow.visible = n > 0;
  }
  const done = () => { for (const a of away) a.root.visible = true; away = []; body.visible = glow.visible = false; };
  return {body, plan, slow, waits, paid, shoot, done, cards, album, sheet, get on() { return on; }};
}
