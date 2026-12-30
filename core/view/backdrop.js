import {haze} from './mat.js';
// Phones and tablets: everything far behind the road (woods, hills, sky, castle) is drawn into a picture of its own only now and then, a little wider than the screen. In between that picture slides with the camera, each point by as much as its distance asks for,
// so near trees pass quicker than far hills. The parting line is exact to the point (it is the far end of one picture and the near end of the other), so nothing shows a seam, and things that lie on both sides are simply drawn in both.
// Plants are not: with crowns that reach over the line, a wood 3 m behind it was drawn twice, and leaves are the dearest thing in a picture (12 of 31 ms on an iPhone, 26 December 2026). Each plant belongs to the side the middle of its crown is on, and is drawn whole there (mat.js: WHOLE).
// It is drawn in eight upright strips, each in another picture, so that no picture has to carry much of it (the whole at once was a late picture every eighth time, a quarter still one now and then), and never in one that has the mirror or the shadows to draw; once the last strip is done, the new backdrop takes the place of the old one.
//   const backdrop = createBackdrop({renderer, scene, screen});
//   backdrop.look(camera, metres)   as soon as the camera has its place: how many metres behind the road the far land begins; 0 = no backdrop. Until end(), the camera sees no further than that (what a level works out from camera.far must fit)
//   backdrop.begin(camera, rest)    before the picture and its mirror in the water: draws the next strip if it is time (rest: not in this picture), and puts it in the place of the far things
//   backdrop.end()
import * as T from 'three';
import {joints, slightly} from './models.js';
const OVER = 0.3 /* metres that both pictures show */, NEAR = 0.97 /* the far picture begins this much before the line: the room for the crowns that reach over it (mat.js) */, REACH = 10, WIDER = 1.16, HIGHER = 1.12, STRIPS = 8, FOLLOWS = [200, 330, 480, 580]; // metres: the mountains (W.far) go along with nine tenths of the camera's way, the castle and the sky with all of it
// The same points once more, as a shape of its own. Never dispose() it: that would take the points from the first one too.
const alike = g => { const b = new T.BufferGeometry(); Object.assign(b.attributes, g.attributes); b.index = g.index; b.boundingSphere = g.boundingSphere; b.userData = g.userData; return b; };
export const FLAG = [1, 2].map(v => new T.InstancedBufferAttribute(new Float32Array([v]), 1, false, 1e6)); // 1: this crowd is drawn whole in front of the line, 2: behind it. One number for all of it
// Warming up (warm.js): on Apple's chips a crowd with that number needs a drawing recipe of its own
export const flagged = m => { const g = alike(m.geometry); g.setAttribute('whole', FLAG[0]); return g; };
export function createBackdrop({renderer, scene, screen, stays = []}) { // stays: what always belongs to the front, whatever it measures (Sella, the boss ...)
  // strip: where a strip is drawn. whole: the backdrop on show and the next one, its colours and in the fourth number the distance (0: the sky).
  const strip = new T.WebGLRenderTarget(4, 4, {type: T.HalfFloatType, samples: 4}); strip.again = true; /* always drawn again: with WebGPU something in it may wait for its drawing program (GPU.road in view.js) */ strip.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType); const whole = [0, 1].map(() => new T.WebGLRenderTarget(4, 4, {type: T.HalfFloatType, depthBuffer: false}));
  const lay = new T.ShaderMaterial({depthTest: false, depthWrite: false, blending: T.NoBlending, toneMapped: false, uniforms: {t: {value: strip.texture}, depth: {value: strip.depthTexture}, ends: {value: new T.Vector2()}}, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `uniform sampler2D t,depth;uniform vec2 ends;varying vec2 v;void main(){float z=texture2D(depth,v).r,q=z*2.-1.,line=ends.x/${NEAR},e=1.+(ends.y+ends.x-2.*ends.x*ends.y/line)/(ends.y-ends.x);gl_FragColor=vec4(texture2D(t,v).rgb,z>.99999?0.:q<e-1.?line-${REACH}.*(1.-(q+1.)/e):2.*ends.x*ends.y/(ends.y+ends.x-q*(ends.y-ends.x)));}`});
  const eye = new T.PerspectiveCamera(), was = new T.Vector3(1e9, 0, 0), way = new T.Vector3(); eye.matrixAutoUpdate = eye.matrixWorldAutoUpdate = false; eye.layers.enable(1);
  const L = screen.last.uniforms, U = {t: {value: null}, to: {value: new T.Matrix4()}, from: {value: new T.Vector3()}, at: {value: Array.from({length: STRIPS}, () => new T.Vector3())}, now: {value: new T.Vector3()}, axis: {value: new T.Vector3()}, turn: {value: new T.Matrix4()}, lens: {value: new T.Vector4()}, ends: {value: new T.Vector2()}, apart_: L.apart_, air: L.air};
  if(L.uFine)Object.assign(U,{uFine:L.uFine,openNight:L.openNight});
  // Where on the backdrop does this point of the screen look? Three guesses at the distance, each better than the one before; the haze goes by the distance of what it found, else the edges of trees shine in their bare colours while the camera moves.
  const sheet = new T.Mesh(new T.BufferGeometry(), new T.ShaderMaterial({depthTest: false, depthWrite: false, fog: false, toneMapped: false, blending: T.NoBlending, uniforms: U, vertexShader: 'uniform vec4 lens;varying vec3 r;uniform mat4 turn;void main(){r=mat3(turn)*vec3((position.x+lens.z)/lens.x,(position.y+lens.w)/lens.y,-1.);gl_Position=vec4(position.xy,1.,1.);}',
    fragmentShader: `uniform sampler2D t;uniform mat4 to;uniform vec3 from,at[${STRIPS}],now,axis,air;uniform vec2 ends,apart_;varying vec3 r;
      void main(){vec2 size=vec2(textureSize(t,0));vec3 way=now-at[${STRIPS >> 1}];float d=ends.x,a=dot(r,axis),sky=0.;vec2 v;for(int i=0;i<4;i++){float k=.9*smoothstep(${FOLLOWS[0]}.,${FOLLOWS[1]}.,d)+.1*smoothstep(${FOLLOWS[2]}.,${FOLLOWS[3]}.,d);vec3 c=sky>.5?from:now-way*k;vec4 p=to*vec4(c+r*d,1.);v=clamp(p.xy/p.w*.5+.5,.001,.999);if(i<3){float z=texelFetch(t,ivec2(v*size),0).a;sky=z>0.?0.:1.;d=sky>.5?ends.y:max(ends.x-${REACH}.,(z-dot(c-from,axis))/a);way=now-at[int(v.x*${STRIPS}.)];}}
        vec3 c=texture2D(t,v).rgb;d=texelFetch(t,ivec2(v*size),0).a;if(apart_.y>0.&&d>0.){float k=smoothstep(apart_.x+4.2,apart_.x+7.5,d)*smoothstep(500.,120.,d)*apart_.y,g=dot(c,vec3(.25,.65,.1));c=mix(mix(c,vec3(g),k*.42),air,k*.40);}
        gl_FragColor=vec4(c,1.);}`}));
  // The cache packs distance into alpha. Match the live haze without
  // rebuilding the far land or fogging the characters on top of it.
  if(L.uFine)sheet.material.fragmentShader='uniform float uFine,openNight;\n'+sheet.material.fragmentShader.replace('c=mix(mix(c,vec3(g),k*.42),air,k*.40);',`
    vec3 clear=c;
    if(uFine<1.)c=mix(mix(c,vec3(g),k*.42),air,k*.40);
    if(uFine>0.){
      ${haze('now.y+r.y*d')}
      c=mix(c,mix(clear,air,extinction),uFine);
    }`);
  sheet.geometry.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); sheet.frustumCulled = false; sheet.matrixAutoUpdate = false; sheet.renderOrder = -1e9; sheet.visible = false; scene.add(sheet);
  sheet.onBeforeRender = (r, s, c) => { const e = c.projectionMatrix.elements; U.lens.value.set(e[0], e[5], e[8], e[9]); U.turn.value.extractRotation(c.matrixWorld); U.now.value.setFromMatrixPosition(c.matrixWorld); sheet.material.uniformsNeedUpdate = true; };
  let on = false, age = 1e9, since = 1e9, line = 0, full = 0, cam = null, back = [], front = [], hidden = [], plane = 0; const V = new T.Vector3(), S = new T.Vector3();
  // Crowds of plants and the ground: only what is in the picture. A crowd is one order, so three.js draws all of it or nothing: at the ruins of level 1 that made a million triangles a picture, for half a million points of the screen.
  // From each a part is taken for the picture itself (as far as the line) and for each strip (from the line on), a little wider than what is seen, so that it changes only every metre or so.
  const LOOSE = 2.5, cutNow = [];
  function field(c, lo, hi) { // what a camera sees: at the depth z from x + l * d to x + r * d, d metres away, whichever way it looks (level 2's boss is seen a little from the side)
    const e = c.projectionMatrix.elements, m = c.matrixWorld.elements, turned = Math.abs(m[8]) * 80 /* its near and far end then stand askew too */; let l = 1e9, r = -1e9;
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const u = (sx + e[8]) / e[0], v = (sy + e[9]) / e[5], away = m[10] - m[2] * u - m[6] * v, k = away > .2 ? (m[0] * u + m[4] * v - m[8]) / away : sx * 1e3; l = Math.min(l, k); r = Math.max(r, k); }
    return {x: m[12], z: m[14], l, r, lo: lo - turned, hi: hi + turned, turned, from: lo, to: hi};
  }
  const same = (a, b) => a && Math.abs(a.x - b.x) < LOOSE * .8 && Math.abs(a.z - b.z) < .5 && Math.abs(a.l - b.l) + Math.abs(a.r - b.r) < .02 && Math.abs(a.lo - b.lo) < .5 && Math.abs(a.hi - b.hi) < .5;
  // Where a crowd or a piece of ground lies just now, seen from above: level 2's whole plain turns under the boss, with all that stands on it. W: x' = a x + b z + x0, z' = c x + d z + z0, s: its size.
  const W = {a: 1, b: 0, c: 0, d: 1, x: 0, z: 0, s: 1}, KEYS = ['a', 'b', 'c', 'd'];
  function lies(m) { const e = m.matrixWorld.elements; if (Math.abs(e[1]) + Math.abs(e[4]) + Math.abs(e[6]) + Math.abs(e[9]) > .01) return false; /* tilted: drawn whole */ W.a = e[0]; W.b = e[8]; W.c = e[2]; W.d = e[10]; W.x = e[12]; W.z = e[14]; W.s = Math.max(Math.hypot(e[0], e[2]), Math.abs(e[5]), Math.hypot(e[8], e[10])); return true; }
  const still = q => q.W && Math.abs(q.W.x - W.x) < .2 && Math.abs(q.W.z - W.z) < .2 && KEYS.every(k => Math.abs(q.W[k] - W[k]) < .003);
  function balls(m) { // where each plant of a crowd is within it and how big: x, z, half its width
    const u = m.userData, v = m.instanceMatrix.version; if (u.balls3?.v === v && u.balls3.n === m.count) return u.balls3; if (u.balls3) u.balls3.late = u.balls3.v === v ? 0 : 3; const o = u.balls3 ||= {late: 0, at: null}; o.v = v; o.n = m.count; const g = m.geometry; g.boundingSphere || g.computeBoundingSphere(); const B = g.boundingSphere, c = B.center, e = m.instanceMatrix.array, at = o.at?.length >= m.count * 3 ? o.at : o.at = new Float32Array(m.count * 3);
    for (let i = 0; i < m.count; i++) { const k = i * 16; at[i * 3] = e[k] * c.x + e[k + 4] * c.y + e[k + 8] * c.z + e[k + 12]; at[i * 3 + 1] = e[k + 2] * c.x + e[k + 6] * c.y + e[k + 10] * c.z + e[k + 14]; at[i * 3 + 2] = B.radius * Math.max(Math.hypot(e[k], e[k + 1], e[k + 2]), Math.hypot(e[k + 4], e[k + 5], e[k + 6]), Math.hypot(e[k + 8], e[k + 9], e[k + 10])); }
    return o;
  }
  const tall = g => g.userData.tall3 ??= (() => { g.boundingBox || g.computeBoundingBox(); const B = g.boundingBox; return B.max.y - B.min.y > .35 * Math.max(B.max.x - B.min.x, B.max.z - B.min.z); })(); // not a floor or a leaf on the water: those are drawn on both sides
  // How deep a plant stands: the middle of its crown, for its trunk too. Trunk and leaves are two crowds, and by the middle of each a trunk once stood before the line without its crown.
  const crown = (e, i, g) => { const q = g.userData.crown || g; q.boundingSphere || q.computeBoundingSphere(); const c = q.boundingSphere.center, k = i * 16, x = e[k] * c.x + e[k + 4] * c.y + e[k + 8] * c.z + e[k + 12], z = e[k + 2] * c.x + e[k + 6] * c.y + e[k + 10] * c.z + e[k + 14]; return W.c * x + W.d * z + W.z; };
  function some(m, slot, F) { if (!lies(m)) return false; const near = slot === 'front', whole = !!m.material.userData?.whole && F.turned < .3 && tall(m.geometry), spots = balls(m); if (spots.late > 0) { spots.late--; return false; } // one that changes all the time stays whole
    const all = m.userData.some3 ||= {}, q = all[slot] ||= {n: 0, a: null}, src = m.instanceMatrix; if (!q.a || q.a.array.length < src.array.length) { q.a = new T.InstancedBufferAttribute(new Float32Array(src.array.length), 16); q.a.setUsage(T.DynamicDrawUsage); q.v = -1; }
    if (q.v !== spots.v || q.count !== spots.n || q.whole !== whole || !same(q.F, F) || !still(q)) { q.v = spots.v; q.count = spots.n; q.whole = whole; q.F = F; q.W = {...W}; let n = 0; const at = spots.at; for (let i = 0; i < spots.n; i++) { const x0 = at[i * 3], z0 = at[i * 3 + 1], x = W.a * x0 + W.b * z0 + W.x, z = W.c * x0 + W.d * z0 + W.z, r = at[i * 3 + 2] * W.s, d = F.z - z, more = r * 1.3 + LOOSE; if (r === 0 || (whole ? near === crown(src.array, i, m.geometry) < (near ? F.from : F.to) : z + r < F.lo || z - r > F.hi) || x + more < F.x + F.l * d || x - more > F.x + F.r * d) continue; q.a.array.set(src.array.subarray(i * 16, i * 16 + 16), n++ * 16); } q.n = n; q.a.clearUpdateRanges(); if (n) { q.a.addUpdateRange(0, n * 16); q.a.needsUpdate = true; } }
    if (!q.n) { m.visible = false; cutNow.push(() => { m.visible = true; }); return true; } const was = m.instanceMatrix, count = m.count, g = m.geometry; const of = (q.of ||= [new Map(), new Map()])[+whole]; let b = of.get(g); if (!b) { of.set(g, b = alike(g)); if (whole) b.setAttribute('whole', FLAG[near ? 0 : 1]); } /* a shape of its own for each part: with one shape for all, three.js ties places and shape together anew for each order, 300 calls a picture */
    m.geometry = b; m.instanceMatrix = q.a; m.count = q.n; cutNow.push(() => { m.geometry = g; m.instanceMatrix = was; m.count = count; }); return true;
  }
  // Ground: its triangles are put in order once, by squares of 8 by 8 metres. A part is then a few pieces copied as they are, and only when another square comes into view.
  const SIDE = 8;
  function fill(t, q) { let n = 0; const to = q.b.index.array, S = t.squares; for (let i = 0; i < S.length; i++) if (q.had[i]) { to.set(S[i].l, n); n += S[i].l.length; } q.b.setDrawRange(0, n); q.b.index.clearUpdateRanges(); if (n) { q.b.index.addUpdateRange(0, n); q.b.index.needsUpdate = true; } }
  function patch(m, slot, F) { const g = m.geometry, u = m.userData; if (!g.index || !lies(m)) return;
    if (u.tiles3?.g !== g) { const a = g.index.array, p = g.attributes.position, n = a.length / 3 | 0, of = new Map(); for (let i = 0; i < n; i++) { const x = [0, 1, 2].map(k => p.getX(a[i * 3 + k])), z = [0, 1, 2].map(k => p.getZ(a[i * 3 + k])), x0 = Math.min(...x), x1 = Math.max(...x), z0 = Math.min(...z), z1 = Math.max(...z), key = Math.floor((x0 + x1) / 2 / SIDE) + ',' + Math.floor((z0 + z1) / 2 / SIDE); let q = of.get(key); if (!q) of.set(key, q = {x0, x1, z0, z1, l: []}); q.x0 = Math.min(q.x0, x0); q.x1 = Math.max(q.x1, x1); q.z0 = Math.min(q.z0, z0); q.z1 = Math.max(q.z1, z1); q.l.push(a[i * 3], a[i * 3 + 1], a[i * 3 + 2]); }
      u.tiles3 = {g, parts: {}, squares: [...of.values()].sort((p, q) => q.z1 - p.z1 || p.x0 - q.x0).map(q => ({...q, l: new a.constructor(q.l)}))}; }
    const t = u.tiles3, q = t.parts[slot] ||= (() => { const b = new T.BufferGeometry(); Object.assign(b.attributes, g.attributes); b.setIndex(new T.BufferAttribute(new g.index.array.constructor(g.index.array.length), 1)); b.index.setUsage(T.DynamicDrawUsage); b.boundingSphere = g.boundingSphere; return {b, F: null, had: new Uint8Array(t.squares.length)}; })();
    if (!F) return; // openGround()
    if (!same(q.F, F) || !still(q)) { q.F = F; q.W = {...W}; let other = false; const S = t.squares, had = q.had; for (let i = 0; i < S.length; i++) { const s = S[i], x = (s.x0 + s.x1) / 2, z = (s.z0 + s.z1) / 2, hx = (s.x1 - s.x0) / 2, hz = (s.z1 - s.z0) / 2, X = W.a * x + W.b * z + W.x, Z = W.c * x + W.d * z + W.z, HX = Math.abs(W.a) * hx + Math.abs(W.b) * hz, HZ = Math.abs(W.c) * hx + Math.abs(W.d) * hz, d0 = F.z - Z - HZ, d1 = F.z - Z + HZ, y = +!(Z + HZ < F.lo || Z - HZ > F.hi || X + HX + LOOSE < F.x + F.l * (F.l > 0 ? d0 : d1) || X - HX - LOOSE > F.x + F.r * (F.r < 0 ? d0 : d1)); /* its near edge or its far one, whichever sees more of it */ if (y !== had[i]) { had[i] = y; other = true; } }
      if (other) fill(t, q); }
    m.geometry = q.b; cutNow.push(() => { m.geometry = g; });
  }
  let crowds = [], tints = [], looked = 0; // all crowds, and the colours and numbers of the level's own GLSL, looked up twice a second: going through the whole level for each part cost more than the parts
  const find = () => { if (looked-- <= 0) { looked = 60; crowds = []; const of = new Set(); scene.traverse(o => { if (o.isInstancedMesh && !o.instanceColor && !o.morphTexture && !o.userData.twin) crowds.push(o); if (o.isMesh && o.material.isShaderMaterial) for (const k in o.material.uniforms) if (!/time|cam|^t$/i.test(k)) of.add(o.material.uniforms[k]); }); tints = [...of].filter(u => typeof u.value === 'number' || u.value?.isColor).map(u => [u, 'value']); } };
  function cut(slot, F, casts) {
    if (!api.parts) return; find();
    for (const o of crowds) if (o.visible && o.parent?.visible && (o.count > 1 || o.count && o.material.userData?.whole)) { const all = o.instanceMatrix, n = o.count, g = o.geometry; if (some(o, slot, F) && casts && o.castShadow) throwing.push([o, all, n, g]); } for (const o of api.tiles) if (o.visible) patch(o, slot, F);
  }
  // A film (the opening shot, level 1's zeppelin) or an eye that is led somewhere looks any way it likes, so there is no line and no backdrop, and once all plants and the whole ground of the level were drawn: 24 to 38 pictures a second on an iPhone (28 December 2026).
  // There each plant and each square of ground is asked whether it is in the picture, and small plants take their coarser shape (the one the water mirrors). A place changes sides only a little later than it could, so that few pictures have something new to send.
  const view = new T.Frustum(), VP = new T.Matrix4(), BALL = new T.Sphere(), EDGE = 1.5 /* metres */, SMALL = 40 /* points of the picture */; let zoom = 0;
  const sees = (x, y, z, r, had) => { BALL.center.set(x, y, z); BALL.radius = r + (had ? 2 * EDGE : EDGE); return view.intersectsSphere(BALL); };
  function places(m) { // the middle of each plant and its size, in the world
    const u = m.userData, v = m.instanceMatrix.version, g = m.geometry; let q = u.places3; if (q && q.v === v && q.n === m.count && q.g === g && q.W.equals(m.matrixWorld)) return q;
    g.boundingSphere || g.computeBoundingSphere(); const B = g.boundingSphere, at = q?.at.length >= m.count * 4 ? q.at : new Float32Array(m.count * 4); q = u.places3 = {v, n: m.count, g, W: m.matrixWorld.clone(), at, side: new Uint8Array(m.count)};
    for (let i = 0; i < m.count; i++) { N4.fromArray(m.instanceMatrix.array, i * 16).premultiply(m.matrixWorld); V.copy(B.center).applyMatrix4(N4); at.set([V.x, V.y, V.z, B.radius * N4.getMaxScaleOnAxis()], i * 4); } return q;
  }
  const part = (m, u, k) => { const l = u.parts3 ||= [], q = l[k] ||= {n: 0, a: null, of: new Map()}; if (!q.a || q.a.array.length < m.instanceMatrix.array.length) { q.a = new T.InstancedBufferAttribute(new Float32Array(m.instanceMatrix.array.length), 16); q.a.setUsage(T.DynamicDrawUsage); } return q; }, own = (q, g) => { let b = q.of.get(g); if (!b) q.of.set(g, b = alike(g)); return b; };
  function open(m, casts) {
    const u = m.userData, all = m.instanceMatrix, count = m.count, g = m.geometry, q = places(m), coarse = g.userData.coarse, at = q.at, C = S; let other = !q.sent; // side: 0 not in the picture, 1 as it is, 2 coarser
    for (let i = 0; i < count; i++) { const k = i * 4, r = at[k + 3], had = q.side[i]; let side = 0; if (r > 1e-4 && sees(at[k], at[k + 1], at[k + 2], r, had)) { const size = 2 * r * zoom / Math.max(.1, Math.hypot(at[k] - C.x, at[k + 1] - C.y, at[k + 2] - C.z)); side = coarse && size < SMALL * (had === 2 ? 1.15 : 1) ? 2 : 1; } if (side !== had) { q.side[i] = side; other = true; } }
    if (casts && m.castShadow) { balls(m); throwing.push([m, all, count, g]); }
    const near = part(m, u, 0), far = part(m, u, 1); if (other) { q.sent = true; near.n = far.n = 0; for (let i = 0; i < count; i++) { const to = q.side[i] === 1 ? near : q.side[i] === 2 ? far : null; if (to) to.a.array.set(all.array.subarray(i * 16, i * 16 + 16), to.n++ * 16); } for (const p of [near, far]) { p.a.clearUpdateRanges(); if (p.n) { p.a.addUpdateRange(0, p.n * 16); p.a.needsUpdate = true; } } }
    if (far.n) { let t = u.far3; if (!t) { t = u.far3 = new T.InstancedMesh(new T.BufferGeometry(), m.material, 1); t.userData.twin = true; t.matrixAutoUpdate = t.matrixWorldAutoUpdate = t.frustumCulled = t.visible = false; t.name = 'far part of a crowd'; scene.add(t); }
      t.geometry = own(far, coarse); t.material = m.material; t.instanceMatrix = far.a; t.count = far.n; t.matrixWorld.copy(m.matrixWorld); t.layers.mask = m.layers.mask; t.renderOrder = m.renderOrder; t.receiveShadow = m.receiveShadow; t.visible = true; cutNow.push(() => { t.visible = false; }); }
    if (near.n) { m.geometry = own(near, g); m.instanceMatrix = near.a; m.count = near.n; cutNow.push(() => { m.geometry = g; m.instanceMatrix = all; m.count = count; }); } else { m.visible = false; cutNow.push(() => { m.visible = true; }); }
  }
  function openGround(m) { const g = m.geometry; patch(m, 'film', null); /* only puts the squares in order */ const t = m.userData.tiles3, q = t?.g === g && t.parts.film, e = m.matrixWorld, size = e.getMaxScaleOnAxis(); if (!q) return;
    let other = !q.F; q.F = true; t.squares.forEach((s, i) => { V.set((s.x0 + s.x1) / 2, 0, (s.z0 + s.z1) / 2).applyMatrix4(e); const y = +sees(V.x, V.y, V.z, Math.hypot(s.x1 - s.x0, s.z1 - s.z0) / 2 * size + 2 /* hills */, q.had[i]); if (y !== q.had[i]) { q.had[i] = y; other = true; } });
    if (other) fill(t, q); m.geometry = q.b; cutNow.push(() => { m.geometry = g; });
  }
  // The shadows need more than the part on show, also what stands outside the picture: while they are drawn, a twin with all that the lamp sees stands in for the part.
  const lamp = new T.Matrix4(), N4 = new T.Matrix4(), MARKS = [0, 1, 2].map(() => new T.Vector3()), HERE = [0, 1, 2].map(() => new T.Vector3());
  function lit(m, all, n, g, wide, high) { // wide, high: one metre in the lamp's picture
    lies(m); const q = m.userData.lit3 ||= {n: 0, a: null, at: [0, 1, 2].map(() => new T.Vector3())}, spots = m.userData.balls3 /* from some(): just now only the part hangs on m */; if (!q.a || q.a.array.length < all.array.length) { q.a = new T.InstancedBufferAttribute(new Float32Array(all.array.length), 16); q.a.setUsage(T.DynamicDrawUsage); q.v = -1; }
    if (q.v === spots.v && q.count === n && still(q) && q.at.every((p, i) => Math.abs(p.x - HERE[i].x) < LOOSE * wide && Math.abs(p.y - HERE[i].y) < LOOSE * high)) return q;
    q.v = spots.v; q.count = n; q.W = {...W}; q.at.forEach((p, i) => p.copy(HERE[i])); N4.multiplyMatrices(lamp, m.matrixWorld); const e = all.array, c = g.boundingSphere.center; q.n = 0;
    for (let i = 0; i < n; i++) { const r = spots.at[i * 3 + 2] * W.s, k = i * 16; if (r === 0) continue; V.set(e[k] * c.x + e[k + 4] * c.y + e[k + 8] * c.z + e[k + 12], e[k + 1] * c.x + e[k + 5] * c.y + e[k + 9] * c.z + e[k + 13], e[k + 2] * c.x + e[k + 6] * c.y + e[k + 10] * c.z + e[k + 14]).applyMatrix4(N4); if (Math.abs(V.x) < 1 + (r + LOOSE) * wide && Math.abs(V.y) < 1 + (r + LOOSE) * high) q.a.array.set(e.subarray(k, k + 16), q.n++ * 16); }
    q.a.clearUpdateRanges(); if (q.n) { q.a.addUpdateRange(0, q.n * 16); q.a.needsUpdate = true; } return q;
  }
  const throwing = []; function twins(sun, work) {
    const c = sun?.shadow.camera; if (throwing.length && c) { sun.shadow.updateMatrices(sun); lamp.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); const p = MARKS[0].setFromMatrixPosition(sun.target.matrixWorld); MARKS[1].set(p.x + 40, p.y, p.z); MARKS[2].set(p.x, p.y + 20, p.z - 20); MARKS.forEach((p, i) => HERE[i].copy(p).applyMatrix4(lamp)); } const L4 = lamp.elements, wide = Math.hypot(L4[0], L4[4], L4[8]), high = Math.hypot(L4[1], L4[5], L4[9]);
    const l = throwing.splice(0).map(([m, all, n, g]) => { let t = m.userData.shadow3; if (!t) { t = m.userData.shadow3 = new T.InstancedMesh(new T.BufferGeometry(), m.material, 1); t.userData.twin = true; t.matrixAutoUpdate = t.matrixWorldAutoUpdate = false; t.visible = false; t.name = 'shadow of a crowd'; scene.add(t); /* not beside the crowd: its group switches all its members on */ }
      const L = m.userData.shapes3 ||= new Map(); let b = L.get(g); if (!b) L.set(g, b = alike(g)); t.geometry = b;
      t.material = m.material; t.customDepthMaterial = m.customDepthMaterial; const own = c ? lit(m, all, n, g, wide, high) : {a: all, n}; t.instanceMatrix = own.a; t.count = own.n; t.matrixWorld.copy(m.matrixWorld); t.layers.mask = m.layers.mask; t.frustumCulled = false; t.castShadow = t.visible = own.n > 0; m.castShadow = false; return [m, t]; });
    work(); for (const [m, t] of l) { m.castShadow = true; t.visible = false; }
  }
  const line3 = c => c.matrixWorld.elements[14] - c.far;
  const uncut = () => { while (cutNow.length) cutNow.pop()(); };
  const hide = list => { for (const o of list) if (o.visible) { o.visible = false; hidden.push(o); } }, show = () => { for (const o of hidden) o.visible = true; hidden.length = 0; };
  // How far back a crowd of plants reaches; worked out again when it was planted anew.
  function reach(m) { const u = m.userData, v = m.instanceMatrix.version; let R = u.reach3; if (!R || R.v !== v || R.n !== m.count) { const g = m.geometry; g.boundingSphere || g.computeBoundingSphere(); const e = m.instanceMatrix.array, B = g.boundingSphere, r0 = B.radius + B.center.length(); R = u.reach3 = {v, n: m.count, lo: 1e9, hi: -1e9, far: 0}; for (let i = 0; i < m.count; i++) { const k = i * 16, r = r0 * Math.max(Math.hypot(e[k], e[k + 1], e[k + 2]), Math.hypot(e[k + 4], e[k + 5], e[k + 6])); if (r === 0) continue; R.lo = Math.min(R.lo, e[k + 14] - r); R.hi = Math.max(R.hi, e[k + 14] + r); R.far = Math.max(R.far, Math.hypot(e[k + 12], e[k + 13], e[k + 14]) + r); } }
    const e = m.matrixWorld.elements, z = e[14]; if (e[10] === 1 && e[2] === 0 && e[6] === 0) return [R.lo + z, R.hi + z]; const far = R.far * m.matrixWorld.getMaxScaleOnAxis(); return [z - far, z + far]; } // one that is turned: as far as it can reach at all
  // Who stands wholly behind the line, who wholly before it. three.js leaves out by itself what it can measure; the rest is sorted here.
  function sort(z) {
    back = []; front = []; const go = o => { if (!o.visible || o === sheet) return; const span = o.userData.span3; /* a row of grass: from where to where it goes */ if (stays.includes(o) || span && span[0] > z - .35) { front.push(o); return; } if (api.rear.includes(o) || o.userData.rear3 || span && span[1] < z + .35) { back.push(o); return; } if (span) return;
      if (o.isInstancedMesh) { if (o.count) { const [lo, hi] = reach(o); if (hi < z) back.push(o); else if (lo > z) front.push(o); } } else if (o.isSkinnedMesh) { V.setFromMatrixPosition(o.skeleton.bones[0].matrixWorld); if (V.z > z) front.push(o); }
      else if (o.isMesh && !o.isSkinnedMesh && o.frustumCulled && !o.geometry.isInstancedBufferGeometry) { const g = o.geometry; g.boundingSphere || g.computeBoundingSphere(); const B = g.boundingSphere; if (V.copy(B.center).applyMatrix4(o.matrixWorld).z + B.radius * o.matrixWorld.getMaxScaleOnAxis() < z) back.push(o); }
      else if (o === api.sky) back.push(o);
      for (const c of o.children) go(c); }; for (const o of scene.children) go(o);
  }
  // All strips get the light of the first one, and all colours and numbers of the level's own GLSL (haze, mist): in the evening and while a boss changes they move on from picture to picture, and where two strips meet there was a faint upright line in the sky.
  const get = (o, k) => o[k]?.isColor || o[k]?.isVector3 ? o[k].toArray() : o[k], put = (o, k, v) => { if (Array.isArray(v)) o[k].fromArray(v); else o[k] = v; };
  function kept(J, work) {
    const l = J.kept ||= [scene.fog && [scene.fog, 'color'], [scene, 'environmentIntensity'], ...Object.entries(api.sky?.material.uniforms || {}).filter(([k, u]) => k !== 't' && (typeof u.value === 'number' || u.value?.isColor || u.value?.isVector3)).map(([, u]) => [u, 'value']), ...api.lights.flatMap(l => ['color', 'groundColor', 'intensity'].filter(k => k in l).map(k => [l, k])), ...tints].filter(Boolean), now = l.map(q => get(...q));
    if (!J.light) { J.light = now; return work(); } l.forEach((q, i) => put(...q, J.light[i])); work(); l.forEach((q, i) => put(...q, now[i]));
  }
  const fits = c => { for (const d of [line, 400]) for (const [x, y] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) { V.set((x + c.projectionMatrix.elements[8]) / c.projectionMatrix.elements[0], (y + c.projectionMatrix.elements[9]) / c.projectionMatrix.elements[5], -1).multiplyScalar(d).applyMatrix4(c.matrixWorld); if (d > 300) V.sub(S.setFromMatrixPosition(c.matrixWorld)).add(U.from.value); V.applyMatrix4(U.to.value); if (Math.abs(V.x) > 1.004 || Math.abs(V.y) > 1.004) return false; } return true; };
  let lacks = false; /* something in it had no drawing program yet: behind the loading screen it is drawn anew until it is whole, in play it is anyway */ let job = null, shown = 0; // job: the backdrop being drawn
  function start(ahead) { // ahead: in how many pictures it will be half way through its time on show. That is where its eye stands
    throwing.length = 0; const e = cam.projectionMatrix.elements, w = Math.round(screen.w * WIDER * api.sharp / STRIPS) * STRIPS, h = Math.round(screen.h * HIGHER * api.sharp); if (strip.width !== w / STRIPS || strip.height !== h) strip.setSize(w / STRIPS, h); const to = whole[1 - shown]; if (to.width !== w || to.height !== h) to.setSize(w, h);
    V.setFromMatrixPosition(cam.matrixWorld); way.subVectors(V, was).divideScalar(Math.max(1, since)); if (way.length() > 1) way.set(0, 0, 0); was.copy(V); since = 0; const z = V.z - line, far = full; V.addScaledVector(way, ahead); const near = (V.z - z) * NEAR; // from where its eye will stand: measured from here, the land began too late while the eye came closer, and a light line showed along the edge
    const J = job = {n: 0, to, z, lineZ: z, near, far, w, h, from: V.clone(), at: [], turn: cam.matrixWorld.clone().setPosition(V), lens: new T.Matrix4().set(e[0] / WIDER, 0, 0, 0, 0, e[5] / HIGHER, 0, 0, 0, 0, -(far + near) / (far - near), -2 * far * near / (far - near), 0, 0, -1, 0)};
    J.whole = J.lens.clone().multiply(new T.Matrix4().copy(J.turn).invert()); eye.fov = 2 * Math.atan(HIGHER / e[5]) * 180 / Math.PI; eye.aspect = w / h; sort(z);
  }
  function next() { // one strip, and with the last one the new backdrop is on show
    api.strips++; const r = renderer, J = job, n = J.n++, wide = J.w / STRIPS, s = r.shadowMap.needsUpdate, clear = r.autoClear;
    eye.matrixWorld.copy(J.turn); eye.matrixWorldInverse.copy(J.turn).invert(); eye.near = J.near; eye.far = J.far; const q = eye.projectionMatrix.copy(J.lens).elements; q[0] *= STRIPS; q[8] = 2 * n + 1 - STRIPS; eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
    J.at.push(new T.Vector3().setFromMatrixPosition(cam.matrixWorld)); // castle and mountains stand round the camera of this moment
    hide(front); r.shadowMap.needsUpdate = false; r.autoClear = true; r.setRenderTarget(strip); slightly(scene, cam.projectionMatrix.elements[5] * screen.h / 2 / J.near, () => { cut('strip' + n, field(eye, -1e9, J.lineZ + OVER), false); joints.on = true; kept(J, () => r.render(scene, eye)); joints.on = false; uncut(); }); show();
    lay.uniforms.ends.value.set(J.near, J.far); J.to.viewport.set(n * wide, 0, wide, J.h); r.autoClear = false; screen.pass(lay, J.to); r.shadowMap.needsUpdate = s; r.autoClear = clear;
    if (J.n < STRIPS) return; shown = 1 - shown; job = null; U.t.value = J.to.texture; U.to.value.copy(J.whole); U.from.value.copy(J.from); J.at.forEach((v, i) => U.at.value[i].copy(v)); U.axis.value.set(0, 0, -1).transformDirection(J.turn); U.ends.value.set(J.near / NEAR, J.far); plane = J.z; api.drawn++;
  }
  // The far things still throw their shadows: they are hidden only once three.js has begun with the shadows.
  const shadows = renderer.shadowMap, cast = shadows.render; shadows.render = function (...a) { if (!shadows.needsUpdate) return cast.apply(this, a); const l = [...hidden]; show(); slightly(scene, 0, () => twins(a[0].length === 1 && a[0][0].isDirectionalLight ? a[0][0] : null, () => cast.apply(this, a))); hide(l); };
  const api = {sheet /* a level may add to its colours (level 6) */, parts: true /* false: whole crowds, as before (speedtest.js) */, rear: [] /* always behind the line: mountains */, tiles: [] /* big pieces of ground that lie flat: drawn in parts too */, cut(camera, shadows) { throwing.length = 0; if (on) return cut('front', field(camera, line3(camera), 1e9), shadows); if (!api.parts) return;
      find(); view.setFromProjectionMatrix(VP.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); S.setFromMatrixPosition(camera.matrixWorld); zoom = camera.projectionMatrix.elements[5] * screen.h / 2; for (const o of crowds) if (o.visible && o.parent?.visible && o.count > 1) open(o, shadows); for (const o of api.tiles) if (o.visible) openGround(o); }, uncut, every: 8 /* pictures from one backdrop to the next */, swift: false /* the far land itself changes just now: twice as often */, sky: null, lights: [] /* sun and sky light */, sharp: 1, drawn: 0, strips: 0 /* so many so far */, get target() { return whole[shown]; }, get on()  { return on; }, stays,
    look(camera, metres) { if (cam && cam.far !== full) { cam.far = full; cam.updateProjectionMatrix(); } cam = camera; full = camera.far; on = metres > 0; if (!on) { age = 1e9; job = null; return; } camera.far = camera.position.z + metres; camera.updateProjectionMatrix(); },
    begin(camera, rest) { // answers whether it has drawn a strip
      if (!on) return false; const had = api.strips; line = camera.far; since++; age++; const every = api.swift ? Math.min(4, api.every) : api.moonrise ? Math.min(8, api.every) : api.every, moved = z => Math.abs(V.setFromMatrixPosition(camera.matrixWorld).z - line - z) > OVER;
      const gpu = window.GPU, gone = gpu?.count.skipped; if (screen.fresh || age > 1e8 || lacks && gpu.forge?.rank > 1 || moved(plane) || !fits(camera)) { since = Math.max(since, 1); start(every / 2); while (job) next(); age = 0; } // all at once: the first one, after a jump, or when the parting line has moved (it stands still in the world; where a level moves it, there is a new backdrop)
      else if (age >= every / STRIPS && !rest) { age = 0; for (let i = api.swift ? 2 : 1; i > 0; i--) { if (!job || moved(job.z)) start(every * 1.5); next(); } }
      if (gpu && api.strips > had) lacks = gpu.count.skipped !== gone;
      hide(back); sheet.visible = true; return api.strips > had;
    },
    end() { if (!on) return; sheet.visible = false; show(); cam.far = full; cam.updateProjectionMatrix(); on = false; }};
  return api;
}
