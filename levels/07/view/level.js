import {upperHoops, prepareGate, fallProgress} from './change.js';
// What only level 7 has in its picture: its land, buildings and monsters (Astra's single models), the twin hoops, the Fossil Eater, and the canyon that hangs upside down over the road in its last part.
// core/view/view.js calls createLevel once and then these functions for every picture (see README.md).
import * as T from 'three';
import {S, X, Y, clamp01, lerp, smooth} from './kit.js';
import {M, have, figure, still as model} from './models.js';
import {loadGlb} from './glb.js';
import {loadLand, LAND} from './world.js';
import {loadBase, loadToned} from './base.js';
import {FINE} from './mat.js';
import {KEYS, MIST, OPEN, weigh} from './areas.js';
import {file as foeFile} from './foes.js';
import {arrow} from './arrow.js';
import {eater, poseEater, poseWater, loadEater, openWay} from './boss.js';
import {makeHoops} from './hoops.js';
import {loadPhases, makePhases, over} from './phases.js';
import {makeTwin} from './twin.js';
export * as MATE from './mate.js'; // the musician to free here (people/mate.glb)

export {BUILT} from './base.js';
export {openTitle} from './hoop-title.js';
const base = Promise.all([loadLand(), loadBase()]); base.catch(() => {}); await loadToned(); // the toned things must be there before core loads its own of the same names
let prepareEater;
export const first = () => base, later = async () => { const names = Object.keys(MOBS).map(foeFile); for (const n of names) await loadGlb({[n]: {url: `canyon/${n}.glb`, kinds: {'*': 'enamel'}}}); await loadEater(); prepareEater?.(); await loadPhases(); return names; };
export const INSIDE = true, PERCH = [-2.7, -2.7];
export const mood = (m, x) => { m.deep *= smooth(X(edge(1)) - 2, X(edge(1)) + 9, x); }; // no deep canyon inside the town
export const rock = () => model('boss-rock');
export const RIFT_LIGHT = '#ff7a30';
const CANAL = {deep: ['#a02c3a', '#7e2440', '#2c1030'], sky: ['#cf8f8a', '#d98a6a', '#4a3a66'], tint: ['#ffc0b0', '#ffae8c', '#a98fc8']}; // the water by day, dusk and night

export function createLevel(o) {
  const {scene, camera, screen, W, focus, shared, crowd, halo, seen, behindRoad, quality3, mixed} = o;
  // Both phone and desktop use this pass. Keep separation in the darker
  // midtones and roll off bright paint and cloth without shifting their hue.
  // The solar core is already in the scene sample at much higher radiance.
  const daylight = screen.last.uniforms.canyonDay = {value: 0};
  const shade = shared.uCanyonDay = {value: 0};
  const air = shared.uCanyonAir = {value: 0};
  const copper = screen.last.uniforms.canyonCopper = {value: 0};
  screen.last.fragmentShader = 'uniform float canyonDay,canyonCopper;\n' + screen.last.fragmentShader
    .replace('c+=texture2D(b1,v)', 'float disc=smoothstep(2.,3.4,min(c.r,min(c.g,c.b))); c+=texture2D(b1,v)')
    .replace('c=mix(c,vec3(1.,.97,.88),white);', `
      float peak=max(c.r,max(c.g,c.b));
      float extra=max(peak-.815,0.);
      // Keep the shadow side of the figures distinct against lit windows
      // as the setting sun warms the rest of the town.
      float shade07=.21*canyonCopper*(1.-smoothstep(.015,.084,l));
      c*=1.-canyonDay*(1.-disc)*(shade07+extra*extra/((extra+.09)*max(.815,peak)));
      // Keep the exposed core brighter than its bloom even at the edges
      // of the vignette. Only the original hot scene sample qualifies.
      c=mix(c,mix(vec3(.965,.948,.86),vec3(.99,.39,.075),canyonCopper),canyonDay*smoothstep(.94,1.,disc));
      c=mix(c,vec3(1.,.97,.88),white);`);
  const blue = new T.Color('#7396b7'), cloud = new T.Color('#d3c9c8');
  const slate = new T.Color('#9c9eb6');
  const ember = new T.Color('#ff7749'), rose = new T.Color('#bf6884');
  // The rocks stay where they are. The sun lingers in the open sky between them,
  // passes quicker behind the stone and takes its time above the western rock.
  const stops = [[0,.003],[.05,.036],[.24,.115],[.33,.334],[.42,.390],[.51,.576],[.62,.615],[.70,.783],[.90,.828],[1,.93]];
  const crossing = t => { let i = 1; while (i < stops.length - 1 && t > stops[i][0]) i++; return lerp(stops[i-1][1], stops[i][1], clamp01((t - stops[i-1][0]) / (stops[i][0] - stops[i-1][0]))); };
  // The gate lantern and paper windows are part of the models, separate
  // from the street lights. Track the built slots, including portal views.
  const buildings = new Set(), gates = new T.Vector4(), towers = new T.Vector4(), homes = new T.Vector4();
  shared.uGateLamps = {value: gates};
  shared.uTowerLights = {value: towers};
  shared.uHomes = {value: homes};
  // The merchant's gear stand has a floating backing glow even when the
  // icon hasn't drawn. Leave the cart lantern and the other wares alone.
  let gearGlow, childCount = 0;
  function shadeStand() {
    if (!gearGlow && scene.children.length !== childCount) {
      childCount = scene.children.length;
      const cart = scene.children.find(o => o.children.some(c =>
        c.isSprite && c.material.color.getHex() === 0xffb65c && c.scale.x === 2.4));
      const stand = cart?.children.find(c => c.position.x < -1.7 && c.children[0]?.isSprite);
      gearGlow = stand?.children[0];
    }
    // shop.show refreshes the opacity before the level's end callback.
    if (gearGlow && gearGlow.parent.visible) gearGlow.material.opacity *= 1 - shared.uFine.value;
  }
  function paperLights() {
    let g = 0, t = 0, h = 0;
    const lit = shared.uFine.value * shared.uLocal.value.x;
    gates.set(1e4, 1e4, 0, 0);
    towers.set(1e4, 1e4, 0, 0);
    homes.setScalar(1e4);
    for (const s of buildings) {
      if (!s.m.visible) continue;
      const x = s.m.position.x;
      const towerY = s.tower && s.level >= 2 ? (s.level === 2 ? 5.54 : 6.34) * TOWER_SIZE : 0;
      // The closest wall lines are 39 m apart.
      if (!lit || Math.abs(x - focus.x) > 32) continue;
      if (s.gate) {
        if (s.wall.hp > 0) {
          gates.setComponent(g, x).setComponent(g + 2, 1.98 * s.m.scale.y);
          g++;
        }
      } else if (s.tower) {
        if (towerY) {
          towers.setComponent(t, x - .06).setComponent(t + 2, towerY * s.m.scale.y);
          t++;
        }
      } else homes.setComponent(h++, x);
    }
  }
  W.mirror = (r, c) => W.canal.mesh.visible && W.canal.mirror(r, scene, c);
  scene.traverse(q => { if (q.isMesh && /^ledge-/.test(q.parent?.userData.model)) q.material = W.rock; });
  let lay07 = null, still07 = 99; const showHoops = makeHoops(scene, shared.uTime, W.rock), phases = makePhases(scene, shared, crowd, makeHoops), twin = makeTwin(scene), V = new T.Vector3(); let golem = null, vane = null;
  const showGate = prepareGate(M['way-out'], figure, scene, halo, openWay);
  prepareEater = () => {
    golem = eater(); golem.glow = halo('#ffb52e', 3);
    showGate.pair(T, golem, M['boss-head'].solid[0].attributes.position.count);
    golem.root.visible = golem.glow.visible = false; scene.add(golem.root, golem.glow);
  };
  if (have('boss')) prepareEater();
  // A few of the same thing in the canyon overhead
  const upper = (make, max) => { const all = []; return (list, put) => { let n = 0; for (const e of over.visible ? list : []) { if (n >= max) break; const m = all[n] ||= (() => { const m = make(); over.add(m); return m; })(); m.visible = true; put(m, e, X(e.x) - over.position.x); n++; } for (; n < all.length; n++) all[n].visible = false; }; };
  // A wave of bones that rolls over the road
  const tooth = new T.ConeGeometry(0.13, 0.62, 4), ivory = new T.MeshStandardMaterial({color: '#e8cfa0', roughness: 0.7, flatShading: true}), crest = () => { const g = new T.Group(); for (let i = 0; i < 5; i++) { const m = new T.Mesh(tooth, ivory); m.castShadow = true; g.add(m); } return g; };
  const roll = (m, w, x, now) => { m.position.set(x, 0, 0); m.scale.set(w.d, 0.9 + Math.sin(now * 30) * 0.12, 1); m.children.forEach((q, i) => { const a = -now * 13 + i * 1.26; q.position.set(Math.cos(a) * 0.55, 0.5 + Math.sin(a) * 0.45, -1.2 + i * 0.6); q.rotation.set(0.3 * i, 0, a); }); };
  const flight = () => { const g = new T.Group(), m = arrow(0xff5a3c).children[0], t = new T.Mesh(new T.PlaneGeometry(1, 0.22).translate(-0.5, 0, 0), new T.MeshBasicMaterial({color: '#ff8a5c', transparent: true, opacity: 0.35, depthWrite: false, side: T.DoubleSide})); m.scale.set(1.25, 1.25, 1.1); m.rotation.y = Math.PI / 2; m.position.x = -1.1; t.position.x = -0.5; g.add(m, t); g.scale.setScalar(1.35); return g; };
  const ring = () => { const m = new T.Mesh(new T.RingGeometry(0.55, 0.8, 28), new T.MeshBasicMaterial({color: new T.Color(2, 0.15, 0.4), transparent: true, opacity: 0.8, depthWrite: false, side: T.DoubleSide})); m.rotation.x = -Math.PI / 2; m.position.y = 0.05; return m; };
  // A monster portal: a ring that turns, and a curtain of light across the road
  const curtain = (colour, bright, bands, sides = '1.') => new T.ShaderMaterial({transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, side: T.DoubleSide, uniforms: {uTime: shared.uTime, c: {value: new T.Color(colour)}},
    vertexShader: 'varying vec2 u;varying float e;void main(){u=uv;vec4 m=modelViewMatrix*vec4(position,1.);e=abs(dot(normalize(normalMatrix*normal),normalize(m.xyz)));gl_Position=projectionMatrix*m;}', fragmentShader: `uniform vec3 c;uniform float uTime;varying vec2 u;varying float e;void main(){float s=.75+.25*sin(u.y*${bands}.-uTime*3.);gl_FragColor=vec4(c*s*pow(max(0.,1.-u.y),1.4)*smoothstep(0.,.8,e)*${sides}*${bright},1.);}`});
  const portals = crowd(() => {
    const g = new T.Group(), f = figure('portal'); f.axis = new T.Vector3(-0.795602, 0, 0.60582).normalize(); f.root.position.z = -1.7; f.root.scale.setScalar(1.08);
    const wall = new T.Mesh(new T.CylinderGeometry(0.34, 0.34, 15, 14, 1, true), curtain('#ff7a30', 0.34, 14)), sheet = new T.Mesh(new T.PlaneGeometry(14, 9), curtain('#ff6a2a', 0.26, 22, 'smoothstep(0.,.45,u.x)*smoothstep(1.,.55,u.x)')), h = halo(RIFT_LIGHT, 6);
    wall.position.y = 7.5; sheet.rotation.y = Math.PI / 2; sheet.position.set(0, 4.5, -2.5); h.position.set(-0.3, 1.9, -1); g.add(f.root, wall, sheet, h); g.userData = {f, h}; return g;
  }, 2);
  const waves3 = crowd(crest, 10), wavesUp = upper(crest, 6), rocksUp = upper(rock, 8), ringsUp = upper(ring, 8), arrowsUp = upper(flight, 24); crowd(flight, 1); // never shown: only so that view/warm.js prepares it before the fight
  return {
    late: W.tracks && (dt => W.tracks(dt, o.actors)),
    flat: () => { const y = over.visible ? over.position.y : null; still07 = y === lay07 ? still07 + 1 : 0; lay07 = y; return still07 < 20; }, // phones: while the upper canyon comes down or goes up, no stored picture of the far land (core/view/backdrop.js), which showed its rocks twice
    boss(dt) {
      phases.show(boss, dt, now, camera.position, clock.light > 1 ? 1 : 0); if (!golem?.root.visible || !boss.act) phases.hide();
      const b = boss, near = seen(b.x, 75) && !(b.mode === 'fallen' && fallProgress(b) >= .867); if (golem) golem.root.visible = golem.glow.visible = near;
      if (near && golem) {
        golem.lod(Math.min(1, quality3.coarse)); const wet = b.act && phases.serpent(golem, b, now, dt); if (wet) poseWater(golem, b, wet, dt); else { phases.hide(); if (b.act && b.mode !== 'fallen') golem.root.visible = false; else poseEater(golem, b, now, dt); }
        behindRoad(golem.behind.value); golem.flash.w = b.flash > 0 ? 0.5 : 0; const hurt = bossHurt() * 0.8; golem.hurt.value = o.fresh ? hurt : golem.hurt.value + (hurt - golem.hurt.value) * (1 - Math.exp(-dt * 5));
        golem.glow.visible = eyeOpen(); golem.glow.scale.setScalar(3 + Math.sin(now * 11) * 0.4); golem.eye.getWorldPosition(golem.glow.position); golem.glow.position.z += 0.5; // the eye shines only while it can be hurt
      }
      if (!near) phases.hide();
      showGate(gate && seen(gate.x, 60) ? gate : null, b);
    },
    things(dt, now) {
      showHoops(boss.morph && boss.act===2 && boss.t>boss.len*.62 ? stowed : hoops, focus.x, 52, camera.position); const cx = over.position.x, ring = over.visible && hoops.find(h => h.i === 90);
      phases.upper(upperHoops(ring,boss.cx), 0, 60, V.copy(camera.position).setX(camera.position.x - cx));
      waves3(waves.filter(w => w.own && !w.up && seen(w.x)), (m, w) => roll(m, w, X(w.x), now)); wavesUp(waves.filter(w => w.up), (m, w, x) => roll(m, w, x, now));
      const stones = rocks.filter(r => r.up); rocksUp(stones, (m, r, x) => { m.position.set(x, Y(r.y), 0); m.rotation.set(now * 5, now * 3, 0); }); ringsUp(stones, (m, r) => { m.position.x = X(r.goal) - cx; m.scale.setScalar(1 + Math.sin(now * 12) * 0.12); });
      arrowsUp(arrows.filter(a => seen(a.x)), (m, a, x) => { const trail = a.mode === 'fly' || a.mode === 'home' ? Math.min(2.6, a.age * 26) : 0; m.position.set(x, Y(a.y), 0); m.rotation.z = -a.a; m.children[1].visible = trail > 0; m.children[1].scale.x = trail || 1; });
      if (vane) vane.rotation.z = -now * 0.7;
    },
    rifts(open) { portals(open, (m, r) => { const {f, h} = m.userData; m.position.set(X(r.x) + (r.hit > 0 ? Math.sin(now * 80) * 0.08 : 0), 0, 0); f.J.swirl.quaternion.setFromAxisAngle(f.axis, now * 1.6); f.flash.w = r.hit > 0.15 ? 0.5 : 0; h.scale.setScalar(5 + Math.sin(now * 3) * 0.5); }); return true; },
    // The vane on the hall turns in the wind.
    dressed(slot, level) {
      if (FINE && (slot.gate || slot.tower || slot.kind.startsWith('home-'))) buildings.add(slot);
      if (slot.kind !== 'hall') return;
      vane = null; const name = `vane-${level}`; if (!have(name)) return; vane = model(name); vane.position.set(...M[name].pivot); slot.model.add(vane);
    },
    end(dt, now, hero) { if (FINE) shadeStand(); twin.show(hero.root, over.visible ? over.position.y : 0); },
    lit(one) { one(golem, 5, 9); },
    glow(add) {
      if (eyeOpen()) add(eyeAt().x, Y(eyeAt().y), 1, '#ffb52e', 1.1); for (const h of hoops) for (const q of [h.lo, h.hi]) if (q.wave > 0) add(q.x, Y(q.y), 0.6, '#7fe6ee', q.wave * 1.4, 7);
    },
    near: () => { if (!boss.act || boss.act < 2) return {x0: boss.x - 150, x1: boss.x + 150, y0: boss.y - 250, y1: GROUND_Y}; const at = hoops.flatMap(h => [h.lo.x, h.hi.x]).filter(x => Math.abs(x - boss.cx) < 460); return {x0: Math.min(boss.cx - 200, ...at) - 24, x1: Math.max(boss.cx + 200, ...at) + 24, y0: boss.y - (boss.act === 3 ? 330 : 275), y1: GROUND_Y}; }, // on a phone: every hoop of the fight stays in the picture
    // Both giant hoops in the picture, or both roads.
    view(at, eye, dt, snap) {
      // Ease the daylight palette out in battle and at twilight.
      const side = !awake() && !gate ? 1 : 0;
      eye.canyon = snap ? side : lerp(eye.canyon ?? side, side, 1 - Math.exp(-dt * 1.4));
      const room = clock.part === 'day' ? smooth(2, .7, clock.light) :
        clock.part === 'dusk' ? 1 - smooth(2, TUNE.dusk, clock.t) : 0;
      // Closing a rift can skip dusk. Let the colour settle over the
      // turn to red even when the clock switches straight to night.
      const previous = eye.room07 ?? room;
      eye.room07 = snap ? room : previous + Math.max(-dt * .32, Math.min(dt * .5, room - previous));
      daylight.value = eye.room07 * smooth(0, 1, eye.canyon);
      W.ridges(0);
      // The clock can skip forward. Follow the moving sun's easing instead
      // of changing the sky colour on the first frame of a time skip.
      const hour = clock.part === 'day' ? clock.t / TUNE.day : 1;
      eye.hour07 = snap ? hour : lerp(eye.hour07 ?? hour, hour, 1 - Math.exp(-dt * .9));
      copper.value = daylight.value * smooth(.81, .95, eye.hour07);
      // The street needs less shade at first light. As the sun sets,
      // lose the cool bounce on the wall before the copper rim takes over.
      const dawn = 1 - smooth(.055, .185, eye.hour07);
      shade.value = copper.value;
      air.value = 0;
      // Raise the view at the high ledge without shrinking the people.
      const ledge = daylight.value * (1 - smooth(8, 29, Math.abs(at.cx - 167.5))) * (1 - eye.close);
      at.cy += 1.8 * ledge;
      at.high += .18 * ledge;
      const act = boss.act && boss.mode !== 'fallen' && Math.abs(boss.cx - p.x) < 460 ? boss.act : 0, ease = snap ? 1 : 1 - Math.exp(-dt * 1.4); eye.two = lerp(eye.two ?? 0, act === 2 ? 1 : 0, ease); eye.twin = lerp(eye.twin ?? 0, act === 3 ? 1 : 0, ease);
      if (boss.mode === 'fallen') eye.twin = 1 - smooth(.12,.68,fallProgress(boss));
      return {cx: at.cx, cy: at.cy + eye.twin * 2.4, high: at.high * (1 - eye.twin), dist: lerp(lerp(at.dist, 31, eye.two), 40.5, eye.twin)};
    },
    hour(n) {
      const day = daylight.value;
      W.rim.value.set(0, 0, 0, 0);
      if (!day) return;
      const sky = o.sky3.u, late = copper.value;
      sky.mid.value.lerp(blue, late * .86).lerp(rose, late * .65);
      sky.low.value.lerp(slate, late * .58).lerp(ember, late * .88);
      sky.cloud.value.lerp(cloud, late * .73).lerp(ember, late * .84);
      n.fog.lerp(slate, late * .64).lerp(rose, late * .46);
      // Copper light belongs to the sky and sandstone, leaving the cast
      // under the original direct and ambient light.
      sky.daySunColor.value.y *= 1 - late * .39;
      sky.daySunColor.value.z *= 1 - late * .71;
      const sun = sky.daySun.value;
      if (sun.z > 0) {
        const span = .89 * Math.tan(17 * Math.PI / 180) * Math.min(2.4, camera.aspect);
        const t = clamp01(.5 - .5 * sun.x / span);
        sun.x = lerp(sun.x, span * (1 - 2 * crossing(t)), day * sun.z);
        sun.y += day * sun.z * (.022 * late + .008 + .013 * Math.cos(Math.PI * t) * (1 - t));
        W.rim.value.set(sun.x, sun.y, day * sun.z, late * sun.z);
      }
      // The player reads the hour from the sun. Shade the cloud behind it
      // and keep the halo small, so that the pale disc has a clear edge.
      sky.daySunGlow.value.x += .50 * late + .09 * (day - late);
      sky.daySunGlow.value.y += .08 * (day - late);
      sky.daySunGlow.value.z += .07 * (day - late);
      sky.daySunGlow.value.w += .55 * (day - late);
    },
    // Up the ramp: a last look over the canyon from above.
    leave(camera, t) { const k = smooth(1.2, 6.5, t), x = X(gate?.x ?? p.x) + 6; camera.fov = 46; camera.position.set(x - 14 + t * 0.35, lerp(4, 13, k), lerp(23, 20, k)); camera.lookAt(x - 7 + t * 0.2, lerp(5, 12, k), -30); camera.updateProjectionMatrix(); focus.set(x, 6, 0); screen.last.uniforms.white.value = 1 - smooth(1.2, 2.4, t); },
    sky(n, L) {
      const H = W.hall; H.haze.value.copy(n.fog); H.top.value.copy(o.sky3.u.mid.value); H.sun.value.copy(n.light); H.sunCol.value.copy(n.sun).multiplyScalar(0.4 + 0.12 * n.strength); H.follow(camera, clamp01((focus.x - LAND.from) / (LAND.to - LAND.from))); W.air(focus.x, n.light, clamp01(n.strength / 4.5) * (1 - clamp01(L - 1) * 0.6), n.fog);
      const m = {}; for (const k of KEYS) m[k] = weigh(k, focus.x); mood(m, focus.x); scene.fog.near = KEYS.reduce((v, k) => lerp(v, MIST[k][0], m[k]), OPEN[0]); scene.fog.far = KEYS.reduce((v, k) => lerp(v, MIST[k][1], m[k]), OPEN[1]); for (const k in CANAL) mixed(W.canal.uniforms[k].value, CANAL[k], L);
    },
    lamps(all) {
      if (FINE) paperLights();
      W.canal.glow(all.slice(0, 8).map(l => ({x: l[0], y: l[1], z: l[2], colour: l[3], strength: l[4] * 0.9})));
    },
    water(dt) { W.wet(dt, focus.x); },
    sharp(level) { W.canal.setQuality(['high', 'medium', 'medium', 'low'][level]); },
    get golem() { return golem; }, twin,
  };
}
