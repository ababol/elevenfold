// What only level 3 has in its picture: the wood and its buildings, the grates and their wind, the Root Hydra and what its fight does to the wood.
// core/view/view.js calls createLevel once and then these functions for every picture (see README.md).
import * as T from 'three';
import {X, Y, clamp01, lerp, smooth} from './kit.js';
import {M, have, figure, still as model} from './models.js';
import {loadGlb} from './glb.js';
import {loadLand, LAND} from './world.js';
import {loadBase} from './base.js';
import {KEYS, MIST, OPEN} from './areas.js';
import {file as foeFile} from './foes.js';
import {loadHydra, createHydra, frame} from './hydra.js'; // the boss: everything one sees of it
import {loadPhases, createPhases} from './lung.js';
import {makeDrafts} from './draft.js';
import {makeDangers} from './danger.js';
import {grate3, vents} from './grate.js';
export * as MATE from './mate.js'; // the musician to free here (people/mate.glb)
export {openTitle} from './grate-title.js';
export {BUILT} from './base.js';

export const first = () => Promise.all([loadLand(), loadBase()]);
const PIVOTS = {jaw: [0, 1.622, 1.896], tail: [0, 1.57, -0.65], eaveL: [1.566, 1.688, 0], footL: [0.462, 0.121, -0.182], eaveR: [-1.566, 1.688, 0], footR: [-0.462, 0.121, -0.182]}; // where the roof hen's joints turn
export const later = async () => {
  const birds = Object.keys(MOBS).map(foeFile); await loadGlb(Object.fromEntries(birds.map(n => [n, {url: `wood/${n}.glb`, kinds: {'*': 'enamel'}, size: {'foe-kite': 1.2, 'foe-hammer': 1.15}[n] || 1, pivots: n === 'foe-hen' ? PIVOTS : {}}]))); await Promise.all([loadPhases(), loadHydra()]); return birds;
};
export const SOON = ['boss-rock'], INSIDE = true, PERCH = [-2.7, -2.7], RIFT_LIGHT = '#ff7a30', APART = 0.55;
let thick = {deep: 0, nest: 0}; export const mood = (m, x) => { m.deep *= smooth(X(edge(1)) - 2, X(edge(1)) + 9, x); thick = m; }; // the town keeps the thick wood away
const CANAL = {deep: ['#2b5a78', '#4a4a66', '#0c1f36'], sky: ['#93bed1', '#c9a59a', '#2c4a72'], tint: ['#c0e2f4', '#f2cdb4', '#7f9fd0']}; // the water by day, dusk and night

export function createLevel(o) {
  const {scene, camera, renderer, screen, W, focus, still, shared, crowd, halo, beamMat, LIGHTEN, seen, behindRoad, quality3, sun, sky, sky3, mixed} = o;
  // Compress just the shoulder of the daylight exposure. Preserve the solar
  // core, identified by its incoming radiance before bloom and tone mapping.
  const last = screen.last;
  last.uniforms.woodDay = W.daylight;
  last.fragmentShader = 'uniform float woodDay;\n' + last.fragmentShader
    .replace('c+=texture2D(b1,v)', 'float solar=step(.63,v.y)*smoothstep(2.,3.4,min(c.r,min(c.g,c.b)));c+=texture2D(b1,v)')
    .replace('vec2 q=v-.5;c*=', `
      // Let warm window light stand out against the cool open shade.
      float pane=smoothstep(.35,.8,c.r)*smoothstep(.10,.31,c.r-c.b);
      // Cool bounce in dark wood preserves black joints. The separate
      // sunlit range stops below the shoulder on cloth and pale stone.
      float bounce=1.-smoothstep(.007,.113,l);
      float direct=smoothstep(.10,.33,l)*(1.-smoothstep(.48,.78,l));
      c*=1.-woodDay*pane*vec3(0.,.02,.08);
      c=mix(c,vec3(l),.13*woodDay*(1.-solar));
      float peak=max(c.r,max(c.g,c.b));
      float shoulder=max(0.,peak-.76);
      c*=1.-woodDay*(1.-solar)*shoulder*shoulder/((.15+shoulder)*max(.76,peak));
      vec2 q=(v-.5)*(1.-woodDay*solar);c*=`);
  if (W.goldLight) {
    // The basic phone path has no material marks. Ease only strong yellow
    // highlights after dark, using the existing colour before the vignette.
    last.uniforms.goldLight = W.goldLight;
    last.fragmentShader = 'uniform float goldLight;\n' + last.fragmentShader.replace('float peak=max(c.r,max(c.g,c.b));', `
      float gold=goldLight*smoothstep(.19,.58,c.g)*smoothstep(.06,.26,c.g-c.b);
      c*=1.-gold*vec3(.21,.32,.11);
      float peak=max(c.r,max(c.g,c.b));`);
  }
  const hue = new T.Color(), settingSun = new T.Vector3(3.65,1.62,.24);
  let hydra = null, phases = null, vane = null;
  W.mirror = (r, c) => W.canal.mesh.visible && W.canal.mirror(r, scene, c);
  // Portals: an old bellows wheel by Astra, and a curtain of light across the road.
  const rifts3 = crowd(() => {
    const g = new T.Group(), f = figure('portal'); f.axis = new T.Vector3(-0.795602, 0, 0.60582).normalize(); f.root.position.z = -1.7; f.root.scale.setScalar(1.08);
    const wall = new T.Mesh(new T.CylinderGeometry(0.34, 0.34, 15, 14, 1, true), beamMat('#ff7a30', {a: 0.34})), sheet = new T.Mesh(new T.PlaneGeometry(14, 9), beamMat('#ff6a2a', {a: 0.26, bands: 22, sheet: true})), h = halo('#ff7a30', 6); wall.position.set(0, 7.5, 0); sheet.rotation.y = Math.PI / 2; sheet.position.set(0, 4.5, -2.5); h.position.set(-0.3, 1.9, -1);
    g.add(f.root, wall, sheet, h); g.userData = {f, h}; return g;
  }, 2);
  // What the hydra blows out runs along the road: a low roll of air with feathers in it.
  const down = new T.MeshStandardMaterial({color: '#ffffff', emissive: '#bfeaff', emissiveIntensity: 0.5, side: T.DoubleSide}), steel = new T.MeshStandardMaterial({color: '#ffb45e', emissive: '#ff7a2e', emissiveIntensity: 0.7, side: T.DoubleSide, roughness: 0.4});
  const waves3 = crowd(() => {
    const g = new T.Group(), air = new T.Mesh(new T.CylinderGeometry(0.62, 0.62, 3.2, 24, 1, true, 0, Math.PI * 1.35), new T.ShaderMaterial({transparent: true, depthWrite: false, ...LIGHTEN, side: T.DoubleSide, uniforms: {uTime: shared.uTime}, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float uTime;varying vec2 u;void main(){float s=.5+.5*sin(u.x*34.+u.y*5.-uTime*26.);gl_FragColor=vec4(vec3(1.05,1.25,1.4),(.16+.5*s*s)*smoothstep(0.,.3,u.x)*smoothstep(1.,.6,u.x)*smoothstep(0.,.2,u.y)*smoothstep(1.,.8,u.y));}'}));
    air.rotation.x = Math.PI / 2; air.position.y = 0.6; g.add(air); g.userData.f = [0, 1, 2, 3, 4].map(() => { const m = new T.Mesh(M.feather.solid[0], down); m.scale.setScalar(1.4); g.add(m); return m; }); return g;
  }, 10);
  const quills3 = crowd(() => { const g = new T.Group(), m = new T.Mesh(M.feather.solid[0], steel); m.scale.set(4.6, 4.2, 4.6); g.add(m, halo('#ff9a4a', 1.5)); return g; }, 18), scaffolds = crowd(() => model('scaffold'), 6); // thorns that rain from the Root Hydra; the stage archers stand on behind a palisade
  const dangers3 = makeDangers(scene, crowd, {uTime: shared.uTime}), wind3 = makeDrafts(scene, {feather: M.feather.solid[0], uTime: shared.uTime, tint: '#dff6ff', grate: grate3});
  return {
    view: frame,
    late: W.tracks && (dt => W.tracks(dt, o.actors)),
    flat: () => W.sway.bow.value > .002 || W.sway.sink.value > .002, // phones: the trees bend to the boss's breath and sink, far ones too, so no stored picture of them then (core/view/backdrop.js). Drawn directly it is fewer triangles
    ahead() { if (have('lung-fold')) phases ||= createPhases({scene, shared, halo, wood: W.sway}); }, // what the fight itself brings, made during the title screen (computers)
    boss(dt) {
      const b = boss, ready = have('lung-fold');
      if (ready && !phases && (awake() || b.crumble > 0)) { phases = createPhases({scene, shared, halo, wood: W.sway}); renderer.compileAsync(scene, camera).catch(() => {}); } phases?.update(dt, focus.x, o.fresh);
      if (ready && (hydra || seen(b.x, 60))) { hydra ||= createHydra({scene, shared, halo, behindRoad}); hydra.update(b, dt, {fresh: !!o.fresh, near: seen(b.x, 60), coarse: quality3.coarse}); }
    },
    glow(add) { if (awake()) for (const h of boss.heads) if (boss.breathing && !h.cut) add(h.x, 1, 0.5, '#5fc8ff', 0.7); },
    lit(one) { hydra?.lit(one); for (const f of phases?.slabs3 || []) one(f, 0, 2); for (const f of vents) one(f, 0.1, 1); },
    // The vane of the hall turns in the wind.
    dressed(slot, level) {
      if (slot.kind !== 'hall') return;
      vane = null; const part = M['vane-' + level]; if (!part) return; vane = model('vane-' + level); vane.position.set(...part.pivot); slot.model.add(vane);
    },
    rifts(open) { rifts3(open, (m, r) => { const {f, h} = m.userData; m.position.set(X(r.x) + (r.hit > 0 ? Math.sin(now * 80) * 0.08 : 0), 0, 0); f.J.swirl.quaternion.setFromAxisAngle(f.axis, still ? 0 : now * 1.6); f.flash.w = r.hit > 0.15 ? 0.5 : 0; h.scale.setScalar(5 + Math.sin(now * 3) * 0.5); }); return true; },
    things(dt, now) {
      const list = l => l.filter(q => seen(q.x)); if (vane) vane.rotation.z = -now * 0.7; wind3.update(drafts, focus.x, dt, clamp01(clock.light - 1)); dangers3(dangers());
      waves3(list(waves), (m, w) => { m.position.set(X(w.x), 0, 0); m.scale.set(w.d, 0.9 + Math.sin(now * 30) * 0.12, 1); m.userData.f.forEach((q, i) => { const a = -now * 13 + i * 1.26; q.position.set(Math.cos(a) * 0.6, 0.62 + Math.sin(a) * 0.5, -1.2 + i * 0.6); q.rotation.set(0.3 * i, a, a * 1.3); }); });
      quills3(list([...rocks.filter(r => r.feather), ...stuck()]), (m, r) => { m.position.set(X(r.x), Y(r.y), 0); m.children[0].rotation.set(0, r.stuck ? r.x : now * 9, Math.PI + Math.atan2(r.vx, Math.max(1, r.vy)) + (r.shake ? 0.12 * Math.sin(now * 60) : 0)); });
      scaffolds(town.walls.filter(w => w.hp > 0 && !STAGES[w.stage].top && w.age > 1 && seen(w.x)), (m, w) => m.position.set(X(w.x - 24), 0, -2.2));
    },
    // Up out of the nest: a last look over the wood from above.
    leave(camera, t) { const k = smooth(1.2, 6.5, t), x = X(gate?.x ?? p.x) + 6; camera.fov = 46; camera.position.set(x - 14 + t * 0.35, lerp(4, 13, k), lerp(23, 20, k)); camera.lookAt(x - 7 + t * 0.2, lerp(5, 12, k), -30); camera.updateProjectionMatrix(); focus.set(x, 6, 0); screen.last.uniforms.white.value = 1 - smooth(1.2, 2.4, t); },
    hour(n) {
      const u = sky3.u;
      const day = u.daySun.value.z * (1 - smooth(.03, 1, clock.light));
      if (!day) return;
      // Use the same continuous sunset weight as the disc. Keep the low
      // light warm against the cool shadow side of each tree.
      const west = u.daySunGlow.value.w / .72 * day;
      n.power *= 1 - .21*west;
      // Keep direct sunlight on silhouettes, with the shade set by the sky.
      n.strength *= 1 - .025*west;
      n.exposure *= 1;
      n.fog.lerp(hue.set('#7590ab'), .65*west).lerp(hue.set('#de8695'), .82*west);
      n.sun.lerp(hue.set('#ff994f'), west);
      n.hemi[0].lerp(hue.set('#ffb38f'), .42*west);
      u.mid.value.lerp(hue.set('#d3849b'), .87*west);
      u.low.value.lerp(hue.set('#ffaf7a'), west);
      u.cloud.value.lerp(hue.set('#ffad8b'), west);
      // Gold first, then ember as the disc approaches the gallery.
      u.daySunColor.value.lerp(settingSun, west);
      u.daySunGlow.value.x *= 1 - .49*west;
      u.daySunGlow.value.y *= 1 - .34*west;
    },
    sky(n, L) {
      const fog = i => KEYS.reduce((v, k) => lerp(v, MIST[k][i], thick[k]), OPEN[i]), shut = phases?.shut || 0; scene.fog.near = fog(0); scene.fog.far = fog(1); if (shut) { const {full} = phases; sun.intensity *= 1 - 0.42 * shut * (1 - full * 0.35); sky.intensity *= 1 - 0.3 * shut * (1 - full * 0.3); } // the trunks close over the road
      scene.environmentIntensity *= 1 - .365*sky3.u.daySunGlow.value.w/.72*sky3.u.daySun.value.z*(1-smooth(.03, 1, clock.light));
      const H = W.hall; H.haze.value.copy(n.fog); H.top.value.copy(sky3.u.mid.value); H.sun.value.copy(n.light); H.sunCol.value.copy(n.sun).multiplyScalar(0.4 + 0.12 * n.strength); H.follow(camera, clamp01((focus.x - LAND.from) / (LAND.to - LAND.from)));
      W.air(focus.x, n.light, ((n.shaft ?? 1) + 3 * (n.red || 0)) * clamp01(n.strength / 4.5) * (1 - clamp01(L - 1) * 0.6), n.fog, clock.light, n.red || 0,
        (clock.part === 'day' ? clock.t : clock.part === 'dusk' ? TUNE.day + clock.t : TUNE.day + TUNE.dusk)); for (const k in CANAL) mixed(W.canal.uniforms[k].value, CANAL[k], L);
    },
    lamps(all) { W.canal.glow(all.slice(0, 8).map(l => ({x: l[0], y: l[1], z: l[2], colour: l[3], strength: l[4] * 0.9}))); },
    water(dt) { W.wet(dt, focus.x); },
    sharp(level) { W.canal.setQuality(['high', 'medium', 'medium', 'low'][level]); },
    get golem() { return hydra; }, get phases() { return phases; },
  };
}
