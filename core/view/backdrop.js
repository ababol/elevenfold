// Phones and tablets: everything far behind the road (woods, hills, sky, castle) is drawn into a picture of its own only now and then, a little wider than the screen. In between that picture slides with the camera, each point by as much as its distance asks for,
// so near trees pass quicker than far hills. The parting line is exact to the point (it is the far end of one picture and the near end of the other), so nothing shows a seam, and things that lie on both sides are simply drawn in both.
// It is drawn in four upright strips, each in another picture, so that no picture has to carry the whole of it (that was a late picture every eighth time); once the last strip is done, the new backdrop takes the place of the old one.
//   const backdrop = createBackdrop({renderer, scene, screen});
//   backdrop.look(camera, metres)   as soon as the camera has its place: how many metres behind the road the far land begins; 0 = no backdrop. Until end(), the camera sees no further than that (what a level works out from camera.far must fit)
//   backdrop.begin(camera)          before the picture and its mirror in the water: draws the next strip if it is time, and puts it in the place of the far things
//   backdrop.end()
import * as T from 'three';
const OVER = 0.3 /* metres that both pictures show */, WIDER = 1.16, HIGHER = 1.12, STRIPS = 4, FOLLOWS = [200, 330, 480, 580]; // metres: the mountains (W.far) go along with nine tenths of the camera's way, the castle and the sky with all of it
export function createBackdrop({renderer, scene, screen, stays = []}) { // stays: what always belongs to the front, whatever it measures (Sella, the boss ...)
  // strip: where a strip is drawn. whole: the backdrop on show and the next one, its colours and in the fourth number the distance (0: the sky).
  const strip = new T.WebGLRenderTarget(4, 4, {type: T.HalfFloatType, samples: 4}); strip.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType); const whole = [0, 1].map(() => new T.WebGLRenderTarget(4, 4, {type: T.HalfFloatType, depthBuffer: false}));
  const lay = new T.ShaderMaterial({depthTest: false, depthWrite: false, blending: T.NoBlending, toneMapped: false, uniforms: {t: {value: strip.texture}, depth: {value: strip.depthTexture}, ends: {value: new T.Vector2()}}, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform sampler2D t,depth;uniform vec2 ends;varying vec2 v;void main(){float z=texture2D(depth,v).r;gl_FragColor=vec4(texture2D(t,v).rgb,z>.99999?0.:2.*ends.x*ends.y/(ends.y+ends.x-(z*2.-1.)*(ends.y-ends.x)));}'});
  const eye = new T.PerspectiveCamera(), was = new T.Vector3(1e9, 0, 0), way = new T.Vector3(); eye.matrixAutoUpdate = eye.matrixWorldAutoUpdate = false; eye.layers.enable(1);
  const L = screen.last.uniforms, U = {t: {value: null}, to: {value: new T.Matrix4()}, from: {value: new T.Vector3()}, at: {value: Array.from({length: STRIPS}, () => new T.Vector3())}, now: {value: new T.Vector3()}, axis: {value: new T.Vector3()}, turn: {value: new T.Matrix4()}, lens: {value: new T.Vector4()}, ends: {value: new T.Vector2()}, apart_: L.apart_, air: L.air};
  // Where on the backdrop does this point of the screen look? Three guesses at the distance, each better than the one before; the haze goes by the distance of what it found, else the edges of trees shine in their bare colours while the camera moves.
  const sheet = new T.Mesh(new T.BufferGeometry(), new T.ShaderMaterial({depthTest: false, depthWrite: false, fog: false, toneMapped: false, blending: T.NoBlending, uniforms: U, vertexShader: 'uniform vec4 lens;varying vec3 r;uniform mat4 turn;void main(){r=mat3(turn)*vec3((position.x+lens.z)/lens.x,(position.y+lens.w)/lens.y,-1.);gl_Position=vec4(position.xy,1.,1.);}',
    fragmentShader: `uniform sampler2D t;uniform mat4 to;uniform vec3 from,at[${STRIPS}],now,axis,air;uniform vec2 ends,apart_;varying vec3 r;
      void main(){vec2 size=vec2(textureSize(t,0));vec3 way=now-at[${STRIPS >> 1}];float d=ends.x,a=dot(r,axis),sky=0.;vec2 v;for(int i=0;i<4;i++){float k=.9*smoothstep(${FOLLOWS[0]}.,${FOLLOWS[1]}.,d)+.1*smoothstep(${FOLLOWS[2]}.,${FOLLOWS[3]}.,d);vec3 c=sky>.5?from:now-way*k;vec4 p=to*vec4(c+r*d,1.);v=clamp(p.xy/p.w*.5+.5,.001,.999);if(i<3){float z=texelFetch(t,ivec2(v*size),0).a;sky=z>0.?0.:1.;d=sky>.5?ends.y:max(ends.x,(z-dot(c-from,axis))/a);way=now-at[int(v.x*${STRIPS}.)];}}
        vec3 c=texture2D(t,v).rgb;d=texelFetch(t,ivec2(v*size),0).a;if(apart_.y>0.&&d>0.){float k=smoothstep(apart_.x+4.2,apart_.x+7.5,d)*smoothstep(500.,120.,d)*apart_.y,g=dot(c,vec3(.25,.65,.1));c=mix(mix(c,vec3(g),k*.42),air,k*.40);}
        gl_FragColor=vec4(c,1.);}`}));
  sheet.geometry.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); sheet.frustumCulled = false; sheet.matrixAutoUpdate = false; sheet.renderOrder = -1e9; sheet.visible = false; scene.add(sheet);
  sheet.onBeforeRender = (r, s, c) => { const e = c.projectionMatrix.elements; U.lens.value.set(e[0], e[5], e[8], e[9]); U.turn.value.extractRotation(c.matrixWorld); U.now.value.setFromMatrixPosition(c.matrixWorld); sheet.material.uniformsNeedUpdate = true; };
  let on = false, age = 1e9, since = 1e9, line = 0, full = 0, cam = null, back = [], front = [], hidden = [], plane = 0; const V = new T.Vector3(), S = new T.Vector3();
  const hide = list => { for (const o of list) if (o.visible) { o.visible = false; hidden.push(o); } }, show = () => { for (const o of hidden) o.visible = true; hidden.length = 0; };
  // How far back a crowd of plants reaches; worked out again when it was planted anew.
  function reach(m) { const u = m.userData, v = m.instanceMatrix.version; if (u.reach3 && u.reach3[2] === v && u.reach3[3] === m.count) return u.reach3; const g = m.geometry; g.boundingSphere || g.computeBoundingSphere(); const e = m.instanceMatrix.array, B = g.boundingSphere, r0 = B.radius + B.center.length(); let lo = 1e9, hi = -1e9; for (let i = 0; i < m.count; i++) { const k = i * 16, r = r0 * Math.max(Math.hypot(e[k], e[k + 1], e[k + 2]), Math.hypot(e[k + 4], e[k + 5], e[k + 6])); if (r === 0) continue; lo = Math.min(lo, e[k + 14] - r); hi = Math.max(hi, e[k + 14] + r); } const z = m.matrixWorld.elements[14]; return u.reach3 = [lo + z, hi + z, v, m.count]; }
  // Who stands wholly behind the line, who wholly before it. three.js leaves out by itself what it can measure; the rest is sorted here.
  function sort(z) {
    back = []; front = []; const go = o => { if (!o.visible || o === sheet) return; if (stays.includes(o)) { front.push(o); return; }
      if (o.isInstancedMesh) { if (o.count) { const [lo, hi] = reach(o); if (hi < z) back.push(o); else if (lo > z) front.push(o); } } else if (o.isSkinnedMesh) { V.setFromMatrixPosition(o.skeleton.bones[0].matrixWorld); if (V.z > z) front.push(o); }
      else if (o.isMesh && o.frustumCulled && !o.geometry.isInstancedBufferGeometry) { const g = o.geometry; g.boundingSphere || g.computeBoundingSphere(); const B = g.boundingSphere; if (V.copy(B.center).applyMatrix4(o.matrixWorld).z + B.radius * o.matrixWorld.getMaxScaleOnAxis() < z) back.push(o); }
      else if (o === api.sky) back.push(o);
      for (const c of o.children) go(c); }; for (const o of scene.children) go(o);
  }
  const fits = c => { for (const d of [line, 400]) for (const [x, y] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) { V.set((x + c.projectionMatrix.elements[8]) / c.projectionMatrix.elements[0], (y + c.projectionMatrix.elements[9]) / c.projectionMatrix.elements[5], -1).multiplyScalar(d).applyMatrix4(c.matrixWorld); if (d > 300) V.sub(S.setFromMatrixPosition(c.matrixWorld)).add(U.from.value); V.applyMatrix4(U.to.value); if (Math.abs(V.x) > 1.004 || Math.abs(V.y) > 1.004) return false; } return true; };
  let job = null, shown = 0; // job: the backdrop being drawn
  function start(ahead) { // ahead: in how many pictures it will be half way through its time on show. That is where its eye stands
    const e = cam.projectionMatrix.elements, w = Math.round(screen.w * WIDER * api.sharp / STRIPS) * STRIPS, h = Math.round(screen.h * HIGHER * api.sharp); if (strip.width !== w / STRIPS || strip.height !== h) strip.setSize(w / STRIPS, h); const to = whole[1 - shown]; if (to.width !== w || to.height !== h) to.setSize(w, h);
    V.setFromMatrixPosition(cam.matrixWorld); way.subVectors(V, was).divideScalar(Math.max(1, since)); if (way.length() > 1) way.set(0, 0, 0); was.copy(V); since = 0; const z = V.z - line, near = line - OVER, far = full; V.addScaledVector(way, ahead);
    const J = job = {n: 0, to, z, near, far, w, h, from: V.clone(), at: [], turn: cam.matrixWorld.clone().setPosition(V), lens: new T.Matrix4().set(e[0] / WIDER, 0, 0, 0, 0, e[5] / HIGHER, 0, 0, 0, 0, -(far + near) / (far - near), -2 * far * near / (far - near), 0, 0, -1, 0)};
    J.whole = J.lens.clone().multiply(new T.Matrix4().copy(J.turn).invert()); eye.fov = 2 * Math.atan(HIGHER / e[5]) * 180 / Math.PI; eye.aspect = w / h; sort(z);
  }
  function next() { // one strip, and with the last one the new backdrop is on show
    const r = renderer, J = job, n = J.n++, wide = J.w / STRIPS, s = r.shadowMap.needsUpdate, clear = r.autoClear;
    eye.matrixWorld.copy(J.turn); eye.matrixWorldInverse.copy(J.turn).invert(); eye.near = J.near; eye.far = J.far; const q = eye.projectionMatrix.copy(J.lens).elements; q[0] *= STRIPS; q[8] = 2 * n + 1 - STRIPS; eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
    J.at.push(new T.Vector3().setFromMatrixPosition(cam.matrixWorld)); // castle and mountains stand round the camera of this moment
    hide(front); r.shadowMap.needsUpdate = false; r.autoClear = true; r.setRenderTarget(strip); r.render(scene, eye); show();
    lay.uniforms.ends.value.set(J.near, J.far); J.to.viewport.set(n * wide, 0, wide, J.h); r.autoClear = false; screen.pass(lay, J.to); r.shadowMap.needsUpdate = s; r.autoClear = clear;
    if (J.n < STRIPS) return; shown = 1 - shown; job = null; U.t.value = J.to.texture; U.to.value.copy(J.whole); U.from.value.copy(J.from); J.at.forEach((v, i) => U.at.value[i].copy(v)); U.axis.value.set(0, 0, -1).transformDirection(J.turn); U.ends.value.set(J.near, J.far); plane = J.z; api.drawn++;
  }
  // The far things still throw their shadows: they are hidden only once three.js has begun with the shadows.
  const shadows = renderer.shadowMap, cast = shadows.render; shadows.render = function (...a) { if (!shadows.needsUpdate || !hidden.length) return cast.apply(this, a); const l = [...hidden]; show(); cast.apply(this, a); hide(l); };
  const api = {every: 8 /* pictures from one backdrop to the next */, swift: false /* the far land itself changes just now: twice as often */, sky: null, sharp: 1, drawn: 0, get target() { return whole[shown]; }, get on()  { return on; }, stays,
    look(camera, metres) { if (cam && cam.far !== full) { cam.far = full; cam.updateProjectionMatrix(); } cam = camera; full = camera.far; on = metres > 0; if (!on) { age = 1e9; job = null; return; } camera.far = camera.position.z + metres; camera.updateProjectionMatrix(); },
    begin(camera) {
      if (!on) return; line = camera.far; since++; age++; const every = api.swift ? Math.min(4, api.every) : api.every, moved = z => Math.abs(V.setFromMatrixPosition(camera.matrixWorld).z - line - z) > OVER;
      if (screen.fresh || age > 1e8 || moved(plane) || !fits(camera)) { since = Math.max(since, 1); start(every / 2); while (job) next(); age = 0; } // all at once: the first one, after a jump, or when the parting line has moved (it stands still in the world; where a level moves it, there is a new backdrop)
      else if (age >= every / STRIPS) { age = 0; if (!job || moved(job.z)) start(every * 1.5); next(); }
      hide(back); sheet.visible = true;
    },
    end() { if (!on) return; sheet.visible = false; show(); cam.far = full; cam.updateProjectionMatrix(); on = false; }};
  return api;
}
