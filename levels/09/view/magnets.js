// The machines of rules/magnets.js: a horseshoe magnet, a pair of gears, and the blade they drive. A soft line of light shows the way an arrow is bent.
//   const R = makeMagnets(scene, shared);   R.update(magnets, x of the camera in metres, dt, now)
import * as T from 'three';
import {X, S, clamp01} from './kit.js';
import {still, figure, M} from './models.js';
export const LIGHT = {transparent: true, depthWrite: false, side: T.DoubleSide, fog: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.SrcAlphaFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor};
export const SIZE = {magnet: 0.8, bare: 0.68, z: -1.5, swing: 1.3, machine: -1.05};
// A ribbon that always faces us, along points [x, y]; u runs from 0 to 1 along it.
export function ribbon(points, wide) { const n = points.length, pos = [], uv = [], idx = []; points.forEach(([x, y], i) => { const a = points[Math.max(0, i - 1)], b = points[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * wide, ny = (b[0] - a[0]) / l * wide; pos.push(x + nx, y + ny, 0, x - nx, y - ny, 0); uv.push(i / (n - 1), 1, i / (n - 1), 0); if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1); }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g; }
const bowPoints = (reach, down) => Array.from({length: 41}, (_, i) => { const k = i / 40, j = 1 - k, P = [[-1.6, 4.15], [reach * 0.62, 4.5], [reach, 4.6], [reach, down]], w = [j * j * j, 3 * j * j * k, 3 * j * k * k, k * k * k]; return [0, 1].map(a => P.reduce((s, q, n) => s + q[a] * w[n], 0)); });
const upPoints = (over, high) => Array.from({length: 41}, (_, i) => { const k = i / 40, j = 1 - k, P = [[-1.5, 2.3], [0.7, 4.5], [over, 0.9], [over, high]], w = [j * j * j, 3 * j * j * k, 3 * j * k * k, k * k * k]; return [0, 1].map(a => P.reduce((s, q, n) => s + q[a] * w[n], 0)); }); // the flower of part 3: flung up into its heart
export const pathMat = (uTime, u) => new T.ShaderMaterial({...LIGHT, uniforms: {uTime, ...u}, vertexShader: 'varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float uTime,on,flash;varying vec2 p;void main(){float d=abs(p.y-.5)*2.,run=fract(p.x*3.-uTime*.8);float dash=smoothstep(.0,.25,run)*smoothstep(1.,.55,run);
  vec3 c=vec3(.10,.85,1.25);float core=exp(-d*d*26.),soft=exp(-d*d*4.)*.22;gl_FragColor=vec4(c*(core*(.16+.55*dash)+soft)*on*smoothstep(0.,.14,p.x)*smoothstep(1.,.90,p.x)+vec3(.5,1.5,2.)*core*flash,1.);}`});
const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(0.35, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
export const halo = (color, size) => { const s = new T.Sprite(new T.SpriteMaterial({map: glowTex, color, ...LIGHT})); s.scale.setScalar(size); return s; };
export function makeMagnets(scene, {uTime}) {
  const sets = [], arc = {full: ribbon(bowPoints(MAG.reach * S, 1.75), 0.34), bare: ribbon(bowPoints(MAG.reach * S, 1.75), 0.34), up: ribbon(upPoints(2.2, 4.6), 0.34)};
  const make = bare => {
    const root = new T.Group(), size = bare ? SIZE.bare : SIZE.magnet, horse = still('magnet', 0), u = {on: {value: 0}, flash: {value: 0}}, path = new T.Mesh(arc.full, pathMat(uTime, u)), poles = [-1, 1].map(s => { const h = halo('#2fd0ff', 1.6); h.position.set(s * 1.08 * size, 3.08 * size, 0.5); return h; });
    horse.scale.setScalar(size); horse.position.z = SIZE.z; for (const h of poles) h.position.z = SIZE.z + 0.6; path.position.z = 0; path.renderOrder = 22; root.add(horse, path, ...poles); scene.add(root); const s = {root, horse, path, poles, u, bare, of: null};
    if (!bare) { const f = s.f = figure('cutter'); f.root.position.set(MAG.reach * S, 0, SIZE.machine); root.add(f.root); s.spark = halo('#8ff0ff', 2.2); s.spark.position.set(MAG.reach * S, 1.5, 0.35); root.add(s.spark); f.rest = Object.fromEntries(f.joints.map(j => [j.name, [...j.at]])); }
    return s;
  };
  return {sets, update(list, x, dt, now) {
    const near = list.filter(g => g.away < 0.995 && Math.abs(X(g.x) + 3 - x) < 32); for (const s of sets) if (s.of && !near.includes(s.of)) s.of = null;
    for (const g of near) if (!sets.some(s => s.of === g)) { const s = sets.find(s => !s.of && s.bare === !!g.bare) || (sets.push(make(!!g.bare)), sets.at(-1)); s.of = g; }
    for (const s of sets) { const g = s.of; s.root.visible = !!g; if (!g) continue; const beat = 0.5 + 0.5 * Math.sin(now * 5), call = g.call > 0 ? 1 : 0, aim = g.boss && boss.mode === 'open' && boss.magnet === g; s.root.position.set(X(g.x), -g.away * g.away * 4.6, 0);
      // the light shows where a bent arrow goes: always a little at a machine that waits for one, bright when the boss lies open
      const want = g.shut ? 0 : g.bare ? (aim ? 1.5 + 0.5 * beat : 0) : g.jam ? 0 : 0.6; s.u.on.value += (want - s.u.on.value) * (1 - Math.exp(-dt * 6)); s.u.flash.value = g.flash * 0.8; s.path.visible = s.u.on.value > 0.02 || g.flash > 0; if (g.bare) { const up = boss.phase === 3 && boss.flower > 0; s.path.geometry = up ? arc.up : arc.full; s.path.scale.x = up ? Math.sign(boss.x - g.x) || 1 : boss.side === 1 ? -1 : 1; } // the hand lies on that side
      for (const h of s.poles) { h.material.opacity = Math.min(1, g.glow * (0.32 + 0.12 * beat + 0.6 * call + g.flash)); h.scale.setScalar(1.5 + 0.5 * call + g.flash); }
      if (!s.f) continue; const J = s.f.J, up = 1 - g.down, a = up * SIZE.swing, shiver = g.part === 'shake' || g.jam && g.push > MAG.strain * 0.55 ? Math.sin(now * 70) * 0.03 : 0, R = s.f.rest;
      J.gearB.rotation.z = -g.spin; J.gearS.rotation.z = g.spin * 4 / 3 + 0.02; J.crank.rotation.z = a + shiver; const arm = R.blade[0] - R.crank[0]; J.blade.position.set(R.crank[0] + arm * Math.cos(a + shiver), R.crank[1] + arm * Math.sin(a + shiver), R.blade[2] + 0.35); J.blade.scale.z = 1.8; s.f.hot.value = g.part === 'shake' || g.part === 'drop' ? 1 : 0;
      s.spark.visible = !!g.jam || g.flash > 0; s.spark.material.opacity = g.jam ? 0.75 + 0.25 * beat : g.flash; s.f.lod(Math.abs(X(g.x) - x) > 22 ? 1 : 0); }
  }};
}
