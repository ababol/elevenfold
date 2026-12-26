// What E acts on right now (Arnaud, 2026-12-25: "sometimes i dont know which one is selected"): a gold line with a soft glow round that thing, and round nothing else. The rules say which one it is: spot(). To change its look, change CHOSEN.
import * as T from 'three';
export const CHOSEN = {colour: [2.6, 1.55, 0.36], line: 3.4, glow: 15, soft: 0.5, beat: 0.12, back: 1.2}; // line and glow: their width in pixels on a screen 900 high. soft: strength of the glow. back: metres the light lies behind the middle of the thing, so that people in front of it stay in front
export function createChosen(scene, renderer) {
  // Its shape in white, in a small picture of its own. The light round it is made from that.
  const shape = new T.Scene(), white = new T.MeshBasicMaterial({color: '#fff', side: T.DoubleSide, fog: false, toneMapped: false}), S = new T.Vector2(), V = new T.Vector3(), clear = new T.Color(); shape.matrixWorldAutoUpdate = false;
  const target = new T.WebGLRenderTarget(4, 4, {depthBuffer: false, samples: 0}), uniforms = {t: {value: target.texture}, px: {value: new T.Vector2()}, line: {value: 1}, glow: {value: 1}, a: {value: 0}, soft: {value: CHOSEN.soft}, z: {value: 0}, c: {value: new T.Vector3(...CHOSEN.colour)}};
  const light = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({transparent: true, depthWrite: false, fog: false, uniforms, vertexShader: 'uniform float z;varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,z,1.);}', fragmentShader: `uniform sampler2D t;uniform vec2 px;uniform float line,glow,a,soft;uniform vec3 c;varying vec2 u;
    void main(){float m=texture2D(t,u).r;if(m>.97)discard;float near=0.,far=0.;for(int i=0;i<16;i++){float w=float(i)*.3927;vec2 d=vec2(cos(w),sin(w))*px;near=max(near,max(texture2D(t,u+d*line).r,texture2D(t,u+d*line*.55).r));far+=texture2D(t,u+d*glow*.4).r+texture2D(t,u+d*glow*.75).r+texture2D(t,u+d*glow).r;}
    float k=max(near,min(1.,far/24.)*soft)*(1.-m);if(k<.004)discard;gl_FragColor=vec4(c,k*a);}`}));
  light.frustumCulled = false; light.renderOrder = 6; light.visible = false; light.layers.set(1); scene.add(light);
  const pool = [], drawn = new Map(); let shown = 0, key = null;
  const stand = (q, m) => { q.matrixAutoUpdate = q.matrixWorldAutoUpdate = false; q.frustumCulled = false; q.geometry = m.geometry; q.matrixWorld.copy(m.matrixWorld); q.visible = true; };
  // what: null, or {key, x: [x, y, z] of its middle, objects: [Object3D with up to date world matrices], figure: a drawn figure (flat.js)}
  return {get key() { return key; }, light, update(what, camera, now, dt, still) {
    const next = what?.key ?? null; if (next !== key) { key = next; shown = still ? 1 : 0; } shown = Math.min(1, shown + dt * 6); light.visible = !!what; if (!what) return;
    for (const q of shape.children) q.visible = false; let n = 0;
    for (const o of what.objects || []) o.traverse(m => { if (!m.isMesh || !m.visible) return; if (!pool[n]) shape.add(pool[n] = new T.Mesh(m.geometry, white)); stand(pool[n++], m); });
    if (what.figure) { let l = drawn.get(what.figure); if (!l) { drawn.set(what.figure, l = what.figure.meshes.map(m => { const q = m.isSkinnedMesh ? new T.SkinnedMesh(m.geometry, white) : new T.Mesh(m.geometry, white); if (m.isSkinnedMesh) { q.bindMode = m.bindMode; q.bind(m.skeleton, m.bindMatrix); } shape.add(q); return [q, m]; })); } for (const [q, m] of l) if (m.visible) { stand(q, m); if (m.isSkinnedMesh) q.bindMatrixInverse.copy(m.bindMatrixInverse); } }
    renderer.getDrawingBufferSize(S); const w = S.x >> 1, h = S.y >> 1; if (target.width !== w || target.height !== h) target.setSize(w, h);
    const was = renderer.getRenderTarget(), auto = renderer.autoClear, alpha = renderer.getClearAlpha(), shade = renderer.shadowMap.needsUpdate, mask = camera.layers.mask; renderer.getClearColor(clear); renderer.setRenderTarget(target); renderer.setClearColor(0, 0); renderer.autoClear = true; camera.layers.enable(0); renderer.shadowMap.needsUpdate = false; renderer.render(shape, camera); renderer.setRenderTarget(was); renderer.setClearColor(clear, alpha); renderer.autoClear = auto; renderer.shadowMap.needsUpdate = shade; camera.layers.mask = mask;
    V.set(...what.at); V.z -= CHOSEN.back; uniforms.z.value = V.project(camera).z; const one = S.y / 900; uniforms.px.value.set(1 / S.x, 1 / S.y); uniforms.line.value = CHOSEN.line * one; uniforms.glow.value = CHOSEN.glow * one; uniforms.a.value = shown * (still ? 1 : 1 - CHOSEN.beat + CHOSEN.beat * Math.sin(now * 4.2));
  }};
}
