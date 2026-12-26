// What only level 6 has in its picture: the canal town, the fishing birds, fireworks, and the Long Whisker in its three shapes (catfish, lantern moon, living ink).
// core/view/view.js calls createLevel once and then these functions for every picture (see README.md).
import * as T from 'three';
import {S, X, Y, clamp01, lerp, smooth} from './kit.js';
import {shared, PHONE} from './mat.js';
import {M, have, still as model, figure} from './models.js';
import {flat} from './paper.js';
import {loadGlb} from './glb.js';
import {loadLand, LAND} from './world.js';
import {loadHouses, tonePlain} from './houses.js';
import {MIST, OPEN, KEYS, weigh} from './areas.js';
import {file} from './foes.js';
import {catfish, poseCatfish, brokenWhisker, dropWhisker} from './boss.js';
import {fishChange} from './change.js';
import {shape} from './shapes.js';
import {poseLantern, poseInk} from './shape-motion.js';
import {makeBirds, wetZ} from './bird.js';
import {woodblock} from './print.js';
import {openTitle as title} from './title-boat.js';
export {BUILT} from './houses.js';

export const first = () => Promise.all([loadLand(), loadHouses()]);
const BEASTS = () => [...Object.keys(MOBS).map(file), 'cormorant', 'whisker', 'way-out', 'lantern-moon', 'living-ink', 'ink-wave', 'ink-bolt', 'ink-splash', 'small-lantern'];
export const later = async () => { const names = BEASTS(); for (const n of names) await loadGlb({[n]: {url: `fishing/${n}.glb`, kinds: {'glow*': 'ember', paper: 'lamp', sumi: 'shell', '*': 'enamel'}, tint: {'glow | bead': '#ffc040'}}}); return names; };
export const INSIDE = true, MOONLIT = true, RIFT_LIGHT = '#ff7a30', PERCH = [-1.75, -1.75, 0.75];
const LIGHTEN = {blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.SrcAlphaFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor}; // adds light without touching alpha
const CANAL = {deep: ['#2c2f6e', '#221c58', '#0c0d36'], sky: ['#c3a0cc', '#a868a4', '#35469c'], tint: ['#f2dcf8', '#ffc9cf', '#c9d2ff']}; // the water by day, dusk and night
let birds3 = null; const WHIRL = new T.Vector3(-0.819, 0, 0.574).normalize();
// The enemies' portal: a burning whirl, seen half from the side.
const portal = ({halo, beamMat}) => {
  const g = new T.Group(), f = figure('whirl'); f.root.position.z = -1.7;
  const wall = new T.Mesh(new T.CylinderGeometry(0.34, 0.34, 15, 14, 1, true), beamMat('#ff7a30', {a: 0.34})), sheet = new T.Mesh(new T.PlaneGeometry(14, 9), beamMat('#ff6a2a', {a: 0.26, bands: 22, sheet: true})), h = halo('#ff7a30', 6);
  wall.position.set(0, 7.5, 0); sheet.rotation.y = Math.PI / 2; sheet.position.set(0, 4.5, -2.5); h.position.set(-0.3, 1.9, -1); g.add(f.root, wall, sheet, h); g.userData = {f, h}; return g;
};
export const openTitle = o => title({...o, birds: birds3});

export function createLevel(o) {
  tonePlain(); const {scene, camera, screen, W, focus, still, crowd, halo, seen, behindRoad, quality3, sun, sky, sky3, mixed} = o, V = new T.Vector3(), Cc = new T.Color(), soft = halo('#fff', 1).material.map;
  const sparks = W.sparks, birds = birds3 = makeBirds(scene, {sparks, canal: W.canal}), print = woodblock(screen), list = all => all.filter(q => seen(q.x)); let count = 0, dark = 0, vane = null;
  /* ---------- the Long Whisker ---------- */
  let whisker = null, arm = null, lantern = null, ink = null, ready = false, red = 0, out = null; const MID = {2: 2.45, 3: 2.75}; // the height of the boats below it is b.y (the rules), its middle is MID metres higher
  const change = fishChange(o);
  const danger = new T.Mesh(new T.PlaneGeometry(13, 3.4), new T.MeshBasicMaterial({map: soft, color: new T.Color(3, 0.1, 0.08), transparent: true, depthWrite: false, ...LIGHTEN, fog: false})); danger.rotation.x = -Math.PI / 2; danger.position.y = 0.07; danger.visible = false; scene.add(danger); // where the lantern is about to crash down
  const drawn = n => have(n) ? flat(figure(n), M[n].solid) : {root: new T.Group()}, both = () => have('lantern-moon') && have('living-ink');
  function shapes(dt, near) {
    const b = boss, is = near && both() ? b.shape : 1; if (is !== 2) { red = 0; danger.visible = false; }
    if (near && whisker && !ready && both()) { ready = true; lantern = shape('lantern-moon'); ink = shape('living-ink'); change.prepare(whisker, lantern, ink); for (const f of [lantern, ink]) { scene.add(f.root); f.root.visible = false; o.renderer.compileAsync(f.root, camera, scene).catch(() => {}); } } // made while the first phase runs, so that the change doesn't stutter
    if (change.draw(near, now)) { danger.visible = false; red = 0; return; }
    if (is === 2) {
      const f = lantern, r = b.mode === 'rake' ? rakeAt() : null; f.paper.value = 1.35 * turned.moon * (/^inhale/.test(b.mode) ? 1.25 : 1) * (0.97 + 0.03 * Math.sin(now * 13));
      red += (crashing() - red) * (1 - Math.exp(-(crashing() > red ? 14 : 5) * dt)); const beat = 0.82 + 0.18 * Math.sin(now * 14);
      f.halo.scale.setScalar(12 + Math.sin(now * 3) * 0.6); f.halo.material.color.setRGB(1, lerp(0.32, 0.03, red), lerp(0.04, 0.02, red)); f.halo.material.opacity = 0.3 + 0.6 * red * beat; danger.visible = red > 0.02; danger.position.x = X(b.x); danger.material.opacity = red * beat;
      f.bead.visible = mouthOpen() && b.shut <= 0; f.bead.scale.setScalar(3.6 + Math.sin(now * 9) * 0.4); poseLantern(f, b, now, dt, r && {z: Math.abs(r.x - b.x) * S, low: (GROUND_Y - b.y) * S + MID[2] - 0.1});
      f.root.position.set(X(b.x), Y(b.y) + MID[2] + 0.12 * Math.sin(now * 1.7) * Math.min(1, b.high / 30), -1.2); behindRoad(f.behind.value); if (b.flash > 0) f.flash.set(1, 1, 1, 0.5); else f.flash.set(1.9, 0.07, 0.05, 0.62 * red * beat);
    }
    if (is === 3) { const f = ink, fell = b.mode === 'fallen'; poseInk(f, fell ? {...b, t: Math.max(0, b.crumble), length: 1.6} : b, now, dt, fell ? 0 : 1 - b.hits / LEVEL.hits[2]); f.root.position.set(X(b.x) - b.face * 3.4, Y(b.y) + MID[3] - 7 * b.deep, -1.2); behindRoad(f.behind.value); f.flash.w = b.flash > 0 ? 0.5 : 0; }
    if (lantern) lantern.root.visible = is === 2; if (ink) ink.root.visible = is === 3 && b.deep < 0.99;
  }
  function catfishAt(dt, near) {
    const b = boss; if (near && !whisker && have('whisker')) { whisker = catfish(); whisker.glow = halo('#ffdf8a', 2.1); (whisker.J.bead || whisker.rig).add(whisker.glow); scene.add(whisker.root); } if (!whisker) return;
    const f = whisker; f.root.visible = near && b.deep < 0.99 && b.shape === 1; f.hurt.value += (bossHurt() - f.hurt.value) * (1 - Math.exp(-dt * 5)); if (b.arm) f.hurt.value = Math.min(f.hurt.value, bossHurt());
    if (near && b.shape === 1 && !changingFish()) {
      f.lod(Math.min(1, quality3.coarse)); poseCatfish(f, b, now, dt); const shakes = b.onTop > TUNE.boss.topTime - 0.9 ? Math.sin(now * 60) * 0.1 : 0, sink = b.mode === 'fallen' ? clamp01(0.75 - b.crumble) / 0.75 : 0;
      f.root.position.set(X(b.x) + f.shift + shakes, f.lift - sink * sink * 6.5, -0.4); behindRoad(f.behind.value); f.flash.w = b.flash > 0 ? 0.5 : 0; f.glow.visible = b.open > 0.4 && mouthOpen() && b.shut <= 0; f.glow.scale.setScalar(4.4 + Math.sin(now * 9) * 0.4); // the pearl shines only while it can be hurt
      if (b.mode === 'suck' && count % 4 === 0) W.canal.ripple(X(b.x) + b.face * (1.5 + Math.random() * 7), 2.6 + Math.random() * 1.5, 0.5);
    }
    if (!b.arm && !arm && (arm = brokenWhisker())) scene.add(arm.root); if (arm) { if (b.arm) arm.age = 0; else dropWhisker(arm, dt, now, LAND.water); arm.root.visible = !b.arm && Math.abs(X(b.lostAt) - focus.x) < 60; arm.root.position.x = X(b.lostAt); }
  }
  function wayOut(dt) { // the bridge its whiskers held up comes down, and its doors open
    if (gate && !out && have('way-out')) { out = figure('way-out'); out.open = 0; out.halo = halo('#ffd9a0', 7); out.halo.position.set(0, 2.2, 0); out.root.add(out.halo); scene.add(out.root); } if (!out) return;
    out.root.visible = !!gate && seen(gate.x, 60); if (!gate) { out.open = 0; return; }
    out.open += ((gate.open ? 1 : 0) - out.open) * (1 - Math.exp(-dt * 2.2)); const e = smooth(0, 1, (1.6 - boss.crumble) / 1.5), J = out.J; out.root.position.set(X(gate.x), 0, 0); J.span.position.y = out.joints.find(j => j.name === 'span').at[1] + 4.5 * (1 - e);
    for (let i = 0; i < 4; i++) J['whisk' + i]?.scale.set(1, Math.max(0.05, 1 - 0.55 * e), 1); J.doorL.rotation.y = 1.55 * out.open; J.doorR.rotation.y = -1.55 * out.open; out.halo.visible = out.open > 0.05; out.halo.scale.setScalar(7 * out.open);
  }
  /* ---------- what it throws ---------- */
  const drop = new T.SphereGeometry(0.42, 18, 12), dropMat = new T.MeshStandardMaterial({color: '#8fd4ff', emissive: '#4fb0ff', emissiveIntensity: 0.7, roughness: 0.12, transparent: true, opacity: 0.86}), balls = crowd(() => { const g = new T.Group(); g.add(new T.Mesh(drop, dropMat), halo('#7cc8ff', 1.7)); return g; }, 10);
  const lamps = crowd(() => { const f = drawn('small-lantern'); f.root.add(halo('#ffb35a', 2.2)); return f.root; }, 10), pools = crowd(() => { const m = new T.Mesh(new T.PlaneGeometry(1.5, 1), new T.MeshBasicMaterial({map: soft, color: new T.Color(1.6, 0.75, 0.22), transparent: true, depthWrite: false, ...LIGHTEN})); m.rotation.x = -Math.PI / 2; m.position.y = 0.06; return m; }, 8);
  const inkWaves = crowd(() => drawn('ink-wave').root, 10), inkBolts = crowd(() => drawn('ink-bolt').root, 8), inkBlots = crowd(() => drawn('ink-splash').root, 3);
  // The wave it throws along the boats: a curl of water with a white lip.
  const curl = new T.CylinderGeometry(0.62, 0.72, 4.2, 26, 1, true, 0, Math.PI * 1.3), curlMat = new T.ShaderMaterial({transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: {uTime: shared.uTime}, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float uTime;varying vec2 u;void main(){float s=.5+.5*sin(u.x*30.+sin(u.y*17.)*1.4-uTime*22.),lip=smoothstep(.30,.02,u.x)+.55*s*s*smoothstep(.75,.2,u.x);float a=(.42+.5*lip)*smoothstep(1.,.75,u.x)*smoothstep(0.,.12,u.y)*smoothstep(1.,.88,u.y);gl_FragColor=vec4(mix(vec3(.10,.30,.62),vec3(.95,1.35,1.6),lip),a);}'}), curls = crowd(() => { const g = new T.Group(), roll = new T.Mesh(curl, curlMat); roll.rotation.x = Math.PI / 2; roll.position.y = 0.55; g.add(roll); return g; }, 10);
  function thrown() {
    curls(list(waves.filter(w => !w.ink)), (m, w) => { m.position.set(X(w.x), 0, 0); m.scale.set(w.d, 0.95 + Math.sin(now * 24) * 0.1, 1); if (count % 5 === 0) sparks.splash(X(w.x), 2.4, 0.4); });
    inkWaves(list(waves.filter(w => w.ink)), (m, w) => { const k = (w.tall ? 1.55 : 0.8) * Math.min(1, 0.3 + Math.abs(w.x - w.from) / 90); m.position.set(X(w.x), 0, 0); m.scale.set(0.8 * k, k, 1.6); m.rotation.y = w.d > 0 ? 0 : Math.PI; });
    inkBolts(strokes, (m, s) => { m.position.set(X(s.x), Y(s.y), 0); m.rotation.set(0, s.d > 0 ? 0 : Math.PI, 0.2 * Math.sin(now * 20)); }); inkBlots(boss.shape === 3 && (boss.deep > 0.3 || boss.rising) ? [boss] : [], (m, b) => { m.position.set(X(b.x), 0.04, 0.2); m.scale.setScalar(1.6 + 0.2 * Math.sin(now * 9)); });
    const lit = list(rocks.filter(r => r.lamp)); lamps(lit, (m, r) => { m.position.set(X(r.x), Y(r.y) + 0.2, 0); m.rotation.z = 0.35 * Math.sin(now * 5 + r.goal); }); pools(lit, (m, r) => { m.position.x = X(r.goal); m.scale.setScalar(1.5 + 2 * clamp01(1 - (GROUND_Y - r.y) / 330)); });
    balls(list(rocks.filter(r => r.water)), (m, r) => { const w = Math.sin(now * 17 + r.goal) * 0.12; m.position.set(X(r.x), Y(r.y), 0); m.children[0].scale.set(1 + w, 1 - w, 1 + w); });
  }
  /* ---------- fireworks: when night falls, when a night is won, when the boss is beaten, and one now and then in a quiet night ---------- */
  const party = {part: '', next: 9, fell: false};
  function fireworks(dt) {
    if (state !== 'play' && state !== 'ending') return; const night = clock.part === 'night';
    if (party.part !== clock.part) { if (party.part && !o.fresh) sparks.show(focus.x, night ? 4 : party.part === 'night' ? 5 : 0); party.part = clock.part; }
    if (gate && !party.fell) sparks.show(focus.x, 5); party.fell = !!gate; if ((night || gate || awake()) && (party.next -= dt) < 0) { party.next = (gate ? 2.5 : 9) + Math.random() * 7; sparks.show(focus.x, 1 + (Math.random() < 0.4)); }
  }
  // Where an arrow is that floats, or that a bird has; one that falls beside the road drifts to the front of the boats on its last metre.
  const arrowAt = a => {
    if (a.mode === 'float') return {...a, y: a.y + 5 + Math.sin(now * 3 + a.x) * 1.6, a: Math.PI / 2 - 0.5 + Math.sin(now * 2 + a.x) * 0.12, z: wetZ(400)}; if (a.mode === 'carried') return {...a, z: (a.bird && birds.birds[a.bird.id]?.z + 0.1) || 0.4};
    return a.mode === 'perched' ? {...a, z: -1.2} : a.mode === 'fly' && a.vy > 0 ? {...a, z: wetZ(a.y)} : null;
  };
  const portals = crowd(() => portal(o), 2);
  const platforms = crowd(() => model('scaffold'), 6); // behind a palisade the archers stand on a scaffold
  return {
    boss(dt) { const near = seen(boss.x, 60) && !(boss.mode === 'fallen' && !boss.crumble); count++; change.restore(); catfishAt(dt, near); shapes(dt, near); wayOut(dt); },
    things(dt, now) {
      platforms(town.walls.filter(w => w.hp > 0 && !STAGES[w.stage].top && w.age > 1 && seen(w.x)), (m, w) => m.position.set(X(w.x - 24), 0, -2.2)); if (vane) vane.rotation.z = -now * 0.7; if (!dt) return; // no time passes: only what a travel portal shows
      for (const b of birds.birds) b.eye = focus.x; birds.update(flock, dt, now); W.rafts(boss, dt); fireworks(dt); sparks.update(dt, camera.aspect); thrown();
    },
    rifts(list) { portals(list, (m, r) => { const {f, h} = m.userData; m.position.set(X(r.x) + (r.hit > 0 ? Math.sin(now * 80) * 0.08 : 0), 0, 0); f.J.swirl.quaternion.setFromAxisAngle(WHIRL, still ? 0 : now * 1.6); f.flash.w = r.hit > 0.15 ? 0.5 : 0; h.scale.setScalar(5 + Math.sin(now * 3) * 0.5); }); return true; },
    arrow(m, a, put) {
      const at = arrowAt(a); if (!at) return false; const by = boss.mode !== 'fallen' && Math.abs(a.x - boss.x) < 220 && a.y > boss.y - 330; m.userData.rim.visible = by; m.scale.setScalar(by ? 1.35 : 1);
      put(m, at, at.z, a.mode === 'fly' ? Math.min(2.6, a.age * 26) : 0); return true;
    },
    dressed(slot, level) { if (slot.kind !== 'hall') return; vane = null; const name = `vane-${level}`; if (!have(name)) return; vane = model(name); vane.position.set(...M[name].pivot); slot.model.add(vane); }, // the weather vane on the great hall
    glow(add) {
      if (dark < 0.03) for (const x of TOWN.lamps) if (inTown(x)) add(x, 2.5, -1, '#ff9a4e', 0.25); for (const l of W.lamps) add(l[0] / S, l[1], l[2], l[3], l[4] * (0.3 + dark * 1.1), 10);
      if (boss.shape === 2) { const k = change.light(Math.min(1, turned.moon * 1.2)), b = boss; add(b.x, Y(b.y) + 1.2, 1.6, red > 0.4 ? '#ff2a1c' : '#ffb45c', 3.4 * k * (1 + red), 26); if (red > 0.05) add(b.x, 1.4, 1.2, '#ff2418', 5 * red, 16); add(b.x + b.face * 70, Y(b.y) + 2, 2.6, '#ffd08a', 1.6 * k, 18); }
      for (const r of rocks) if (r.lamp) add(r.x, Y(r.y), 0.6, '#ff9a48', 0.8, 9); if (awake() && boss.open > 0.3 && boss.shape === 1) add(boss.x + boss.face * 60, 2.2, 1.4, '#ffd27a', 1.5 * boss.open);
    },
    lamps(all, L) {
      for (const l of all) if (l[3] === '#ffc76a') { l[2] = -1; l[3] = '#ff9a4e'; l[4] = 0.25 + dark * 0.8; } // the town's lamps are lanterns here, lit at every hour
      for (const q of sparks.glows) if (q.k < 0.7) all.push([q.x, 9, -14, Cc.setRGB(q.c.x / 3, q.c.y / 3, q.c.z / 3).getStyle(), 1.2 * (1 - q.k), 40, 6]); all.sort((a, b) => a[6] - b[6]);
      for (const k in CANAL) mixed(W.canal.uniforms[k].value, CANAL[k], L); W.canal.glow(all.slice(0, 12).map(l => ({x: l[0], y: l[1], z: l[2], colour: l[3], strength: l[4] * 0.9})));
    },
    lit(one) { one(lantern, 1, 5); one(ink, 1, 5); one(whisker, 5, 9); one(arm, 2, 9); for (const f of birds.birds) one(f, 0.6, 2); },
    view(at, eye) { const k = smooth(0, 1, eye.close); return change.frame({...at, cy: at.cy - (camera.aspect < 1.6 ? 0 : 0.5) * (1 - eye.far) * (1 - k)}); }, // a little lower than elsewhere: more of the water
    sky(n, L) {
      dark = clamp01(L * 0.6 - 0.2); const fog = scene.fog, on = Object.fromEntries(KEYS.map(k => [k, weigh(k, focus.x)])); on.deep *= smooth(X(edge(1)) - 2, X(edge(1)) + 9, focus.x); [fog.near, fog.far] = [0, 1].map(i => KEYS.reduce((v, k) => lerp(v, MIST[k][i], on[k]), OPEN[i]));
      const H = W.hall; H.haze.value.copy(n.fog); H.top.value.copy(sky3.u.mid.value); H.sun.value.copy(n.light); H.sunCol.value.copy(n.sun).multiplyScalar(0.4 + 0.12 * n.strength); H.follow(camera, clamp01((focus.x - LAND.from) / (LAND.to - LAND.from))); W.air(focus.x, n.light, clamp01(n.strength / 4.5) * (1 - clamp01(L - 1) * 0.6), n.fog);
      const eaten = smooth(0, 1, turned.moon), P = print.spread; if (eaten > 0) { sun.intensity *= 1 - 0.85 * eaten; sky.intensity *= 1 - 0.5 * eaten; scene.environmentIntensity *= 1 - 0.45 * eaten; sky3.u.sunC.value.multiplyScalar(1 - eaten); shared.uSunCol.value.multiplyScalar(1 - 0.8 * eaten); for (const k of ['top', 'mid', 'low', 'cloud']) sky3.u[k].value.multiplyScalar(1 - 0.72 * eaten); for (const c of [fog.color, H.haze.value, H.top.value]) c.multiplyScalar(1 - 0.66 * eaten); } // it ate the moon
      P.x = turned.print; if (P.x) { V.set(X(turned.x), 3, 0).project(camera); P.y = (V.x + 1) / 2; P.z = (V.y + 1) / 2; P.w = 1 / camera.aspect; } change.sky(P);
    },
    water(dt) { W.wet(dt, focus.x); },
    sharp(level) { W.canal.setQuality(level > 2 ? 'low' : level || PHONE ? 'medium' : 'high'); },
    late() { if (state === 'ending' && ending < 1.2) screen.last.uniforms.white.value = ending / 1.2; },
    flat: () => print.spread.x > 0, // the woodblock print paints its own sky behind whatever is far away
    leave(camera, t) { const k = smooth(1.2, 6.5, t), x = X(gate?.x ?? p.x) + 6; camera.fov = 46; camera.position.set(x - 14 + t * 0.35, lerp(4, 13, k), lerp(23, 20, k)); camera.lookAt(x - 7 + t * 0.2, lerp(5, 12, k), -30); camera.updateProjectionMatrix(); focus.set(x, 6, 0); screen.last.uniforms.white.value = 1 - smooth(1.2, 2.4, t); }, // a last look over the canal from above
    get golem() { return boss.shape === 2 ? lantern : boss.shape === 3 ? ink : whisker; }, birds,
  };
}
export const mood = (m, x) => { m.deep *= smooth(X(edge(1)) - 2, X(edge(1)) + 9, x); }; // the shade of the bamboo ends at the town's wall
