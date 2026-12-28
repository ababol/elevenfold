// We are inside the castle: its round outer wall, the galleries and the open ceiling, far away in the haze. Model: vault.glb (392 m from the middle to the wall, 214 m high).
//   const hall = await inside('plain/vault.glb');  scene.add(hall.group);  each picture: hall.follow(camera, along 0..1);  hall.haze.value.copy(fog colour); hall.top.value.copy(sky colour);
import * as T from 'three';
import {GLTFLoader} from '../vendor/GLTFLoader.js';
// 40 000 triangles all round, and never more than a part of them in the picture: so each mesh is cut into blocks of BLOCK metres, and three.js leaves out those beside the picture.
const BLOCK = 178;
function cut(o) {
  const g = o.geometry, at = g.attributes.position, I = g.index.array, V = new T.Vector3(), M = new T.Vector3(), parts = new Map(); o.updateWorldMatrix(true, false);
  for (let i = 0; i < I.length; i += 3) { M.set(0, 0, 0); for (let k = 0; k < 3; k++) M.add(V.fromBufferAttribute(at, I[i + k])); M.divideScalar(3).applyMatrix4(o.matrixWorld).divideScalar(BLOCK).round(); const key = `${M.x},${M.z}`; let p = parts.get(key); if (!p) parts.set(key, p = {list: [], box: new T.Box3()}); for (let k = 0; k < 3; k++) { p.list.push(I[i + k]); p.box.expandByPoint(V.fromBufferAttribute(at, I[i + k])); } }
  for (const {list, box} of parts.values()) { const q = new T.BufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(new T.BufferAttribute(new I.constructor(list), 1)); q.boundingBox = box; q.boundingSphere = box.getBoundingSphere(new T.Sphere()); const m = new T.Mesh(q, o.material); m.name = o.name; m.position.copy(o.position); m.quaternion.copy(o.quaternion); m.scale.copy(o.scale); o.parent.add(m); }
  o.removeFromParent();
}
// Keep each rib on its pier. Narrow it about the radial centreline and
// slim the first hoop. The vault mesh is normalised to 784 m.
function daylightVault(o) {
  const pos = o.geometry.attributes.position, iron = o.material.name === 'iron';
  const offsets = new Float32Array(3 * pos.count);
  const bay = Math.PI / 18;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) - .5, z = pos.getZ(i) - .5, y = pos.getY(i) * 784;
    if (iron) {
      const angle = (Math.floor(Math.atan2(x, z) / bay) + .5) * bay;
      const dx = Math.cos(angle), dz = -Math.sin(angle), width = dx*x + dz*z;
      const inset = Math.abs(width) < .006 ? -.62 * width : 0;
      const lift = y > 150 && y < 180 ? 25 - .55 * (y - 172) : 0;
      offsets.set([inset*dx, lift / 784, inset*dz], 3*i);
    } else if (o.material.name === 'stone' && y < 128) {
      // Carry the arch crowns a little closer to the coping.
      offsets[3*i+1] = 4.5 / 784 * T.MathUtils.smoothstep(y, 92, 113);
    }
  }
  o.geometry.setAttribute('opening', new T.BufferAttribute(offsets, 3));
}
export async function inside(url, {tall = 0.62, wide = 1, down = -14, near = 0.42, far = 0.86} = {}) {
  const g = await new GLTFLoader().loadAsync(url), haze = {value: new T.Color('#cfe4ea')}, top = {value: new T.Color('#8fc4e4')}, sun = {value: new T.Vector3(0.4, 0.6, 0.5)}, sunCol = {value: new T.Color('#fff2d8')}, amount = {value: new T.Vector2(near, far)}, group = new T.Group(); group.add(g.scene); group.scale.set(wide, tall, wide);
  const whole = [], day = {value: 0}, hour = {value: new T.Vector3()};
  g.scene.traverse(o => { if (o.isMesh) whole.push(o); });
  for (const o of whole) {
    daylightVault(o);
    cut(o);
  }
  const disc = {value: new T.Vector3()}, materials = new Map();
  g.scene.traverse(o => {
    if (!o.isMesh) return;
    o.castShadow = o.receiveShadow = false;
    const old = o.material, iron = old.name === 'iron';
    if (materials.has(old)) o.material = materials.get(old);
    else {
      o.material = new T.ShaderMaterial({
        side: T.DoubleSide, fog: false, transparent: iron, forceSinglePass: true,
        uniforms: {day, disc, uCanalHour: hour, canopy: {value: iron ? 1 : 0}, haze, top, sun, sunCol, amount, base: {value: old.color}, map: {value: old.map}},
        vertexShader: `
          uniform float day;
          attribute vec3 opening;
          varying vec3 n,w;
          varying vec2 u;
          varying float h,d;
          void main(){
            u=uv;
            n=normalize(mat3(modelMatrix)*normal);
            vec4 p=modelMatrix*vec4(position+day*opening,1.);
            // Ease the rise of the curved parapet at the edges of the view.
            float x=p.x-cameraPosition.x;
            p.y-=day*(3.+.000085*x*x);
            w=p.xyz;
            h=p.y;
            vec4 v=viewMatrix*p;
            d=-v.z;
            gl_Position=projectionMatrix*v;
          }`,
        fragmentShader: `
          uniform float day,canopy;
          uniform vec3 uCanalHour;
          uniform vec3 haze,top,sun,sunCol,base,disc;
          uniform vec2 amount;
          uniform sampler2D map;
          varying vec3 n,w;
          varying vec2 u;
          varying float h,d;
          void main(){
            vec3 N=normalize(n);
            if(!gl_FrontFacing)N=-N;
            vec3 c=base*texture2D(map,u).rgb;
            float stone=dot(c,vec3(.3,.55,.15));
            float l=max(0.,dot(N,normalize(sun)));
            c*=mix(top*.55,sunCol,.25+.75*l);
            float up=clamp(h/130.,0.,1.);
            vec3 air=mix(haze,top,up*.75);
            float k=mix(amount.x,amount.y,clamp(d/620.,0.,1.));
            k=mix(min(1.,k+.12),k,smoothstep(0.,.35,up));
            vec3 vault=mix(c,air,k);
            float alpha=1.;
            if(day>0.){
              vec3 ray=w-cameraPosition;
              vec2 delta=ray.xy/max(.01,-ray.z)-disc.xy;
              float radius=length(delta);
              float glow=1./(1.+130.*radius*radius);
              vec3 limestone=vec3(.058,.093,.239)+stone*(.32+.25*l)*vec3(.56,.64,.89);
              limestone+=glow*vec3(.106,.044,.054);
              if(canopy>.5){
                vec3 glass=vec3(.061,.125,.263)+vec3(.12,.164,.26)*l;
                limestone=glass+glow*vec3(.12,.038,.034);
                alpha=mix(1.,.23+.46*smoothstep(.04,.081,radius),day);
              }
              vault=mix(vault,limestone,day);
            }
            // Beyond the roofline the stone takes its colour from the open sky.
            vault=mix(vault,vec3(.201,.165,.413)+stone*.105,uCanalHour.x*.64);
            vault*=1.-uCanalHour.z*vec3(.21,.22,.21);
            vault=mix(vault,vec3(.005,.022,.13)+stone*vec3(.024,.043,.15)*(.6+l),uCanalHour.y*.92);
            gl_FragColor=vec4(vault,alpha);
          }`
      });
      materials.set(old, o.material);
    }
    o.updateMatrix();
    o.matrixAutoUpdate = false;
    if (iron) {
      o.geometry.boundingSphere.radius += .06;
      // Draw the glass over the sky and under the floating mist and effects.
      o.renderOrder = -10;
    }
  });
  return {group, day, hour, disc, haze, top, sun, sunCol, amount, follow(camera, along = 0) {
    group.position.set(camera.position.x - (along - .5) * 120, down, camera.position.z - 175);
    group.rotation.y = .32 + along * .5 + .048 * day.value;
  }};
}
