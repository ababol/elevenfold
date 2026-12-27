// The arrow Arnaud asked for with Sella's moves: thick, dark outline, bright. Copied from 3d-variants/sella-mh/moves/page/bow.js. Points along +z, tip at about 1.
import * as T from 'three';
import {mergeGeometries} from '../vendor/utils/BufferGeometryUtils.js';
// All its parts are one mesh and all their dark lines another: with 14 meshes each, the arrows stuck in a boss were a third of all drawing orders. A corner's colour holds how much it glows by itself as its fourth number.
export function arrow(color = 0xff5a3c) {
  const g = new T.Group(), body = new T.Group(), ink = new T.MeshBasicMaterial({color: 0x14262b, side: T.BackSide}), mat = (c, e = .3) => [...new T.Color(c).toArray(), e], solids = [], lines = [], glow = mat(color, .55), pale = mat(0xfff1cf), steel = mat(0xf4fafa, .4); g.add(body);
  const flat = (geo, c) => { const f = geo.index ? geo.toNonIndexed() : geo; f.deleteAttribute('uv'); f.clearGroups(); if (c) { const n = f.attributes.position.count, a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set(c, i * 4); f.setAttribute('color', new T.BufferAttribute(a, 4)); } return f; };
  const part = (geo, c, grow) => { solids.push(flat(geo, c)); lines.push(flat(grow)); }, rod = (r, z0, z1) => new T.CylinderGeometry(r, r, z1 - z0, 8).rotateX(Math.PI / 2).translate(0, 0, (z0 + z1) / 2), E = .013;
  part(rod(.02, .06, .8), pale, rod(.02 + E, .05, .81)); part(rod(.029, .66, .72), glow, rod(.029 + E, .65, .73));
  const head = (r, a, b, c) => new T.LatheGeometry([[0, c], [r, b], [r * .3, a], [0, a]].map(([x, y]) => new T.Vector2(x, y)).reverse(), 4).rotateX(Math.PI / 2); part(head(.078, .76, .80, 1), steel, head(.078 + E * 1.5, .745, .792, 1.035));
  const vane = (e, d) => { const v = new T.Shape(); v.moveTo(-.01 - e, 0); v.lineTo(-.07 - e, .1 + e); v.lineTo(.13 + e * .4, .1 + e); v.lineTo(.25 + e * 1.6, 0); return new T.ExtrudeGeometry(v, {depth: d, bevelEnabled: false}).translate(0, 0, -d / 2).rotateY(-Math.PI / 2).translate(0, 0, .06); };
  for (let i = 0; i < 4; i++) part(vane(0, .012).rotateZ(i * Math.PI / 2 + .2), glow, vane(E, .012 + E * 1.4).rotateZ(i * Math.PI / 2 + .2));
  const skin = new T.MeshStandardMaterial({vertexColors: true, roughness: .55, flatShading: true}); skin.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vColor.rgb*vColor.a;'); }; skin.customProgramCacheKey = () => 'arrow';
  const o = new T.Mesh(mergeGeometries(solids), skin), line = new T.Mesh(mergeGeometries(lines), ink); o.castShadow = true; line.name = 'line'; body.add(o, line);
  const streak = new T.ConeGeometry(.075, 1, 10, 6, true); streak.rotateX(-Math.PI / 2); streak.translate(0, 0, -.5); const n = streak.attributes.position, a = new Float32Array(n.count * 4); for (let i = 0; i < n.count; i++) a.set([1, 1, 1, Math.min(1, Math.max(0, 1 + n.getZ(i))) ** 1.3 * .8], i * 4); streak.setAttribute('color', new T.BufferAttribute(a, 4));
  const t = new T.Mesh(streak, new T.MeshBasicMaterial({color, vertexColors: true, transparent: true, depthWrite: false, toneMapped: false})); t.position.z = .1; t.visible = false; g.add(t);
  g.userData.size = k => body.scale.set(k, k, 1); g.userData.trail = k => { t.visible = k > .02; t.scale.set(1, 1, Math.max(.01, k * 2.6)); }; return g;
}
