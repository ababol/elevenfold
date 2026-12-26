// The place of your next wall, made easy to see (Arnaud, 2026-12-25: "make more obvious the spot where i can extend wall"): the wall itself as a shape of light, a tall banner with a wall on it, and (hud.js) its price above it, all seen from far away.
import * as T from 'three';
import {banner} from './recruit-banners.js';
import {X} from './kit.js';
export function createPlot(scene, model) {
  const root = new T.Group(), glow = {value: 1}, uTime = {value: 0};
  const light = new T.ShaderMaterial({transparent: true, depthWrite: true, fog: false, uniforms: {glow, uTime}, // full at its edges and thin in the middle, with one slow band of light that climbs it
    vertexShader: 'varying vec3 n,w,e;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;n=normalize(mat3(modelMatrix)*normal);e=normalize(cameraPosition-q.xyz);gl_Position=projectionMatrix*viewMatrix*q;}',
    fragmentShader: 'uniform float glow,uTime;varying vec3 n,w,e;void main(){float rim=pow(max(0.,1.-abs(dot(normalize(n),normalize(e)))),1.5),band=smoothstep(.55,0.,abs(w.y-mod(uTime*1.1,5.5)));gl_FragColor=vec4(mix(vec3(1.,.72,.26),vec3(1.,.93,.7),rim)*(.85+.5*band)*glow,.42+.45*rim+.22*band);}'});
  const flag = banner('wall'); flag.position.set(-0.85, 0, -2.6); flag.scale.setScalar(1.3); root.add(flag); let ghost = null, shown = 0, was = 0; root.visible = false; scene.add(root);
  // x: where the next wall can stand, or null. It fades in, and gives way to the scaffold once it is paid.
  return {update(x, now, night, still) {
    const dt = Math.max(0, now - was); was = now;
    if (x !== null && root.userData.x !== x) { root.userData.x = x; root.position.x = X(x); shown = 0; was = now; }
    shown += ((x === null ? 0 : 1) - shown) * (still ? 1 : 1 - Math.exp(-dt * 5)); root.visible = shown > 0.02; if (!root.visible) return;
    if (!ghost) { try { ghost = model('gate-wall-0'); ghost.traverse(o => { if (o.isMesh) { o.material = light; o.castShadow = o.receiveShadow = false; } }); root.add(ghost); } catch { ghost = null; } }
    root.scale.y = shown; uTime.value = still ? 2 : now; glow.value = 1 - 0.35 * night; flag.userData.paid(0);
  }};
}
