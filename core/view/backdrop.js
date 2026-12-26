// Phones and tablets: everything far behind the road (woods, hills, sky, castle) is drawn into a picture of its own only now and then, a little wider than the screen. In between that picture slides with the camera, each point by as much as its distance asks for,
// so near trees pass quicker than far hills. The parting line is exact to the point (it is the far end of one picture and the near end of the other), so nothing shows a seam, and things that lie on both sides are simply drawn in both.
//   const backdrop = createBackdrop({renderer, scene, screen});
//   backdrop.look(camera, metres)   as soon as the camera has its place: how many metres behind the road the far land begins; 0 = no backdrop. Until end(), the camera sees no further than that (what a level works out from camera.far must fit)
//   backdrop.begin(camera)          before the picture and its mirror in the water: draws the backdrop anew if it is time, and puts it in the place of the far things
//   backdrop.end()
import * as T from 'three';
const OVER = 0.3 /* metres that both pictures show */, WIDER = 1.14, HIGHER = 1.12, FOLLOWS = [200, 330, 480, 580]; // metres: the mountains (W.far) go along with nine tenths of the camera's way, the castle and the sky with all of it
export function createBackdrop({renderer, scene, screen, stays = []}) { // stays: what always belongs to the front, whatever it measures (Sella, the boss ...)
  const target = new T.WebGLRenderTarget(4, 4, {type: T.HalfFloatType, samples: 4}); target.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType); target.texture.generateMipmaps = false;
  const eye = new T.PerspectiveCamera(), was = new T.Vector3(1e9, 0, 0), way = new T.Vector3(); eye.matrixAutoUpdate = eye.matrixWorldAutoUpdate = false; eye.layers.enable(1);
  const L = screen.last.uniforms, U = {t: {value: target.texture}, depth: {value: target.depthTexture}, to: {value: new T.Matrix4()}, from: {value: new T.Vector3()}, at: {value: new T.Vector3()}, now: {value: new T.Vector3()}, axis: {value: new T.Vector3()}, turn: {value: new T.Matrix4()}, lens: {value: new T.Vector4()}, ends: {value: new T.Vector2()}, daylight:L.daylight,apart_: L.apart_, air: L.air};
  // Where on the backdrop does this point of the screen look? Three guesses at the distance, each better than the one before.
  const sheet = new T.Mesh(new T.BufferGeometry(), new T.ShaderMaterial({depthTest: false, depthWrite: false, fog: false, toneMapped: false, blending: T.NoBlending, uniforms: U, vertexShader: 'uniform vec4 lens;varying vec3 r;uniform mat4 turn;void main(){r=mat3(turn)*vec3((position.x+lens.z)/lens.x,(position.y+lens.w)/lens.y,-1.);gl_Position=vec4(position.xy,1.,1.);}',
    fragmentShader: `uniform sampler2D t,depth;uniform mat4 to;uniform vec3 from,at,now,axis,air;uniform vec2 ends,apart_;uniform float daylight;varying vec3 r;
      float lin(float z){z=z*2.-1.;return 2.*ends.x*ends.y/(ends.y+ends.x-z*(ends.y-ends.x));}
      void main(){vec3 way=now-at;float d=ends.x,a=dot(r,axis),sky=0.;vec2 v;for(int i=0;i<4;i++){float k=.9*smoothstep(${FOLLOWS[0]}.,${FOLLOWS[1]}.,d)+.1*smoothstep(${FOLLOWS[2]}.,${FOLLOWS[3]}.,d);vec3 c=sky>.5?from:now-way*k;vec4 p=to*vec4(c+r*d,1.);v=clamp(p.xy/p.w*.5+.5,.001,.999);if(i<3){float z=texture2D(depth,v).r;sky=step(.99999,z);d=max(ends.x,(lin(z)-dot(c-from,axis))/a);}}
        vec3 c=texture2D(t,v).rgb;if(apart_.y>0.){float k=smoothstep(apart_.x+4.2,apart_.x+7.5,d)*smoothstep(500.,120.,d)*apart_.y,g=dot(c,vec3(.25,.65,.1));float elevation=from.y+r.y*d;
          float pool=1.-smoothstep(1.,18.,elevation);
          float mass=smoothstep(apart_.x+5.,apart_.x+54.,d)*(1.-smoothstep(135.,420.,d));
          c=mix(mix(c,air,k*.13+mass*(.22+pool*.45)),mix(mix(c,vec3(g),k*.30),air,k*.40),daylight);}
        gl_FragColor=vec4(c,1.);}`}));
  sheet.geometry.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); sheet.frustumCulled = false; sheet.matrixAutoUpdate = false; sheet.renderOrder = -1e9; sheet.visible = false; scene.add(sheet);
  sheet.onBeforeRender = (r, s, c) => { const e = c.projectionMatrix.elements; U.lens.value.set(e[0], e[5], e[8], e[9]); U.turn.value.extractRotation(c.matrixWorld); U.now.value.setFromMatrixPosition(c.matrixWorld); sheet.material.uniformsNeedUpdate = true; };
  let on = false, age = 1e9, line = 0, full = 0, cam = null, back = [], front = [], hidden = [], plane = 0; const V = new T.Vector3(), S = new T.Vector3();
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
  function draw() {
    const r = renderer, e = cam.projectionMatrix.elements, w = Math.round(screen.w * WIDER * api.sharp), h = Math.round(screen.h * HIGHER * api.sharp); if (target.width !== w || target.height !== h) target.setSize(w, h);
    // a little ahead, where the camera will be half way to the next one
    V.setFromMatrixPosition(cam.matrixWorld); way.subVectors(V, was).divideScalar(Math.max(1, age)); if (way.length() > 1) way.set(0, 0, 0); was.copy(V); V.addScaledVector(way, api.every / 2);
    eye.matrixWorld.copy(cam.matrixWorld).setPosition(V); eye.matrixWorldInverse.copy(eye.matrixWorld).invert(); const near = line - OVER, far = full; eye.near = near; eye.far = far; eye.projectionMatrix.set(e[0] / WIDER, 0, 0, 0, 0, e[5] / HIGHER, 0, 0, 0, 0, -(far + near) / (far - near), -2 * far * near / (far - near), 0, 0, -1, 0); eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert(); eye.fov = 2 * Math.atan(HIGHER / e[5]) * 180 / Math.PI; eye.aspect = w / h;
    U.to.value.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse); U.from.value.copy(V); U.at.value.copy(was); // where the eye of the backdrop stood, and where the camera did: castle and mountains were put round the camera
    U.axis.value.set(0, 0, -1).transformDirection(eye.matrixWorld); U.ends.value.set(near, far); plane = V.setFromMatrixPosition(cam.matrixWorld).z - line;
    sort(V.setFromMatrixPosition(cam.matrixWorld).z - line); hide(front); const s = r.shadowMap.needsUpdate, clear = r.autoClear; r.shadowMap.needsUpdate = false; r.autoClear = true; r.setRenderTarget(target); r.render(scene, eye); r.shadowMap.needsUpdate = s; r.autoClear = clear; show(); age = 0; api.drawn++;
  }
  // The far things still throw their shadows: they are hidden only once three.js has begun with the shadows.
  const shadows = renderer.shadowMap, cast = shadows.render; shadows.render = function (...a) { if (!shadows.needsUpdate || !hidden.length) return cast.apply(this, a); const l = [...hidden]; show(); cast.apply(this, a); hide(l); };
  const api = {every: 8 /* pictures from one backdrop to the next */, swift: false /* the far land itself changes just now: every 2nd picture */, sky: null, sharp: 1, drawn: 0, target, get on() { return on; }, stays,
    look(camera, metres) { if (cam && cam.far !== full) { cam.far = full; cam.updateProjectionMatrix(); } cam = camera; full = camera.far; on = metres > 0; if (!on) { age = 1e9; return; } camera.far = camera.position.z + metres; camera.updateProjectionMatrix(); },
    begin(camera) {
      if (!on) return; line = camera.far; age++; // the parting line stands still in the world; where a level moves it, there is a new backdrop
      if (age >= (api.swift ? Math.min(2, api.every) : api.every) && !(screen.turn & 1) /* not together with the mirror or the shadows */ || screen.fresh || Math.abs(V.setFromMatrixPosition(camera.matrixWorld).z - line - plane) > OVER || !fits(camera)) draw(); hide(back); sheet.visible = true;
    },
    end() { if (!on) return; sheet.visible = false; show(); cam.far = full; cam.updateProjectionMatrix(); on = false; }};
  return api;
}
