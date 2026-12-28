// We are inside the castle: its round outer wall, the galleries and the open ceiling, far away in the haze. Model: vault.glb (392 m from the middle to the wall, 214 m high).
//   const hall = await inside('plain/vault.glb');  scene.add(hall.group);  each picture: hall.follow(camera, along 0..1);  hall.haze.value.copy(fog colour); hall.top.value.copy(sky colour);
import {FINE, shared} from './mat.js';
import * as T from 'three';
import {GLTFLoader} from '../vendor/GLTFLoader.js';
// 40 000 triangles all round, and never more than a part of them in the picture: so each mesh is cut into blocks of BLOCK metres, and three.js leaves out those beside the picture.
const BLOCK = 130;
function cut(o) {
  const g = o.geometry, at = g.attributes.position, I = g.index.array, V = new T.Vector3(), M = new T.Vector3(), parts = new Map(); o.updateWorldMatrix(true, false);
  for (let i = 0; i < I.length; i += 3) { M.set(0, 0, 0); for (let k = 0; k < 3; k++) M.add(V.fromBufferAttribute(at, I[i + k])); M.divideScalar(3).applyMatrix4(o.matrixWorld).divideScalar(BLOCK).round(); const key = `${M.x},${M.y},${M.z}`; let p = parts.get(key); if (!p) parts.set(key, p = {list: [], box: new T.Box3()}); for (let k = 0; k < 3; k++) { p.list.push(I[i + k]); p.box.expandByPoint(V.fromBufferAttribute(at, I[i + k])); } }
  for (const {list, box} of parts.values()) { const q = new T.BufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(new T.BufferAttribute(new I.constructor(list), 1)); q.boundingBox = box; q.boundingSphere = box.getBoundingSphere(new T.Sphere()); const m = new T.Mesh(q, o.material); m.name = o.name; m.position.copy(o.position); m.quaternion.copy(o.quaternion); m.scale.copy(o.scale); o.parent.add(m); }
  o.removeFromParent();
}
export async function inside(url, {tall = 0.62, wide = 1, down = -14, near = 0.42, far = 0.86} = {}) {
  const g = await new GLTFLoader().loadAsync(url), haze = {value: new T.Color('#cfe4ea')}, top = {value: new T.Color('#8fc4e4')}, sun = {value: new T.Vector3(0.4, 0.6, 0.5)}, sunCol = {value: new T.Color('#fff2d8')}, amount = {value: new T.Vector2(near, far)}, group = new T.Group(); group.add(g.scene); group.scale.set(wide, tall, wide);
  const lighting = FINE ? {uFine: shared.uFine, uBlood: shared.uBlood, uLocal: shared.uLocal} : {};
  const whole = []; g.scene.traverse(o => { if (o.isMesh) whole.push(o); }); for (const o of whole) cut(o); g.scene.traverse(o => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = false; const old = o.material; o.material = new T.ShaderMaterial({side: T.DoubleSide, fog: false, uniforms: {...lighting, haze, top, sun, sunCol, amount, base: {value: old.color}, map: {value: old.map}}, vertexShader: 'varying vec3 n,w;varying vec2 u;varying float h,d;void main(){u=uv;n=normalize(mat3(modelMatrix)*normal);vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;h=(modelMatrix*vec4(position,1.)).y;vec4 v=viewMatrix*p;d=-v.z;gl_Position=projectionMatrix*v;}',
    fragmentShader: `${FINE ? 'uniform float uFine,uBlood;uniform vec2 uLocal;' : ''}
    uniform vec3 haze,top,sun,sunCol,base;uniform vec2 amount;uniform sampler2D map;varying vec3 n,w;varying vec2 u;varying float h,d;void main(){vec3 N=normalize(n);if(!gl_FrontFacing)N=-N;vec3 c=base*texture2D(map,u).rgb;float l=max(0.,dot(N,normalize(sun)));c*=mix(top*.55,sunCol,.25+.75*l);float up=clamp(h/130.,0.,1.);vec3 air=mix(haze,top,up*.75);float k=mix(amount.x,amount.y,clamp(d/620.,0.,1.));k=mix(min(1.,k+.12),k,smoothstep(0.,.35,up));vec3 wall=mix(c,air,k);
      ${FINE ? `if(uFine>0.){
        // Skylight along the gallery, falling away to a silhouette at the crown.
        float foot=1.-smoothstep(.06,.48,up);
        vec3 stone=c*mix(vec3(.53,.69,1.08),vec3(.89,.43,.48),uBlood);
        vec3 distanceLight=mix(vec3(.036,.054,.14),vec3(.014,.047,.165),uLocal.y);
        distanceLight=mix(distanceLight,vec3(.105,.012,.029),uBlood);
        vec3 reflected=mix(distanceLight,air,.14)*(.49+.74*foot);
        wall=mix(wall,mix(stone,reflected,.36+.38*foot),uFine);
      }` : ''}
      gl_FragColor=vec4(wall,1.);}`}); });
  return {group, haze, top, sun, sunCol, amount, follow(camera, along = 0) { group.position.set(camera.position.x - (along - 0.5) * 120, down, camera.position.z - 175); group.rotation.y = 0.32 + along * 0.5; }}; // it moves only a little while you cross the floor
}
