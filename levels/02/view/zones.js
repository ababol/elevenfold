// The red zones on the ground where the boss is about to strike (Arnaud, 2026-12-24: "red hint target zone where he attacks"). Which ones: dangerZones() in rules/threshing-fight.js.
import * as T from 'three';
import {X, S} from './kit.js';
import {shared} from './mat.js';
const MOST = 12; // most zones at once

export function makeZones(scene) {
  const flat = new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), all = Array.from({length: MOST}, () => {
    const u = {size: {value: new T.Vector2(1, 1)}, k: {value: 0}, a: {value: 0}, dir: {value: 0}, round: {value: 0}, uTime: shared.uTime};
    const m = new T.Mesh(flat, new T.ShaderMaterial({uniforms: u, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
      vertexShader: 'varying vec2 q;void main(){q=vec2(position.x,-position.z);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      // d: metres to the edge. A soft red floor, a bright edge, and a stronger red that spreads until the blow lands.
      fragmentShader: `uniform vec2 size;uniform float k,a,dir,round,uTime;varying vec2 q;void main(){vec2 m=q*size;float r=length(q),box=min(size.x-abs(m.x),size.y-abs(m.y)),d=mix(box,(1.-r)*size.y,round);
        float edge=smoothstep(.0,.05,d)*(1.-smooth_(d)),far=round>.5?r:dir==0.?abs(q.x):.5+.5*q.x*dir,full=1.-smoothstep(k-.03,k+.01,far),s=smoothstep(.0,.05,d);
        gl_FragColor=vec4(mix(vec3(1.,.07,.05),vec3(1.7,.32,.2),edge),a*s*(.36+.3*full+.5*edge));}`.replace('void main', 'float smooth_(float d){return smoothstep(.09,.2,d);}void main')}));
    m.visible = false; m.layers.set(1); m.renderOrder = 2; m.userData.u = u; scene.add(m); return m;
  }), shown = Array(MOST).fill(null);
  // Every zone keeps its own patch while it lasts, so that it can fade in and out.
  return function (dt) {
    const now = dangerZones(); for (let i = 0; i < MOST; i++) if (shown[i] && !now.some(z => z.id === shown[i])) shown[i] = null;
    for (const z of now) { let i = shown.indexOf(z.id); if (i < 0) { i = all.findIndex((m, j) => !shown[j] && !m.visible); if (i < 0) i = shown.indexOf(null); if (i < 0) continue; shown[i] = z.id; all[i].userData.u.a.value = 0; }
      const m = all[i], u = m.userData.u, w = Math.max(0.05, z.w * S), far = stage.on ? 1.9 : 1.15, deep = z.round ? Math.min(far, w) : far; m.position.set(X(z.x), 0.08, stage.on ? -0.7 : 0); // on the loose stone there is more room behind the walking line
      m.scale.set(w, 1, deep); u.size.value.set(w, deep); u.k.value = z.k; u.dir.value = z.dir || 0; u.round.value = z.round ? 1 : 0; }
    all.forEach((m, i) => { const u = m.userData.u; u.a.value += ((shown[i] ? 1 : 0) - u.a.value) * (1 - Math.exp(-dt * (shown[i] ? 14 : 18))); m.visible = u.a.value > 0.03; });
  };
}
