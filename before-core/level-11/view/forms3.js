// The Hedge Stag and the garden bow, parts 2 and 3 of the White Archer's fight (rules/forms.js).
// Models and movements by Astra: hunt/stag.glb, bowlimb.glb, cypress.glb, leafhound.glb; view/hunt-stag.js (stag, hounds, hedges), view/hunt-bow.js (bow, wine, tree), view/hunt-archer.js (she herself).
import * as T from 'three';
import {figure, still, M} from './models.js';
import {flat, prepare} from './flat.js';
import {loadGlb} from './glb.js';
import {createMotion as stagMotion, hedges as closeIn} from './hunt-stag.js';
import {createBowMotion, LIMBS, PLACEMENT, YAW, nock, fly, trail as fray, split} from './hunt-bow.js';
const {PI, min, max, sin, cos, abs, exp, atan2} = Math, S = 0.05, c01 = v => min(1, max(0, v)), V = new T.Vector3(), V2 = new T.Vector3(), Q = new T.Quaternion();
const look = {kinds: {'glow | mask': 'window', 'glow*': 'ember', '*': 'enamel'}, tint: {'glow | mask': '#f2b024'}};
let loading = null; export const loadForms = () => loading ||= Promise.all(['stag', 'bowlimb', 'cypress', 'leafhound'].map(n => loadGlb({[n]: {url: `hunt/${n}.glb`, ...look}}).then(() => prepare(M[n]))));
const rest = f => { f.rest0 = {}; for (const j of f.joints) f.rest0[j.name] = new T.Vector3(...j.at); return f; };
// One part of a figure as a thing of its own, around its joint: the glowing tine in the air.
function piece(model, joint) { const g = M[model].solid[0], k = M[model].joints.findIndex(j => j.name === joint), at = M[model].joints[k].world, of = g.attributes.skinIndex, idx = [], map = new Map(), pos = [], nor = [], col = []; for (let i = 0; i < g.index.count; i += 3) { const t = [0, 1, 2].map(q => g.index.getX(i + q)); if (of.getX(t[0]) !== k) continue; for (const v of t) { if (!map.has(v)) { map.set(v, pos.length / 3); for (let c = 0; c < 3; c++) { pos.push(g.attributes.position.getComponent(v, c) - at[c]); nor.push(g.attributes.normal.getComponent(v, c)); col.push(g.attributes.color.getComponent(v, c)); } } idx.push(map.get(v)); } } const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); q.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); q.setAttribute('color', new T.Float32BufferAttribute(col, 3)); q.setIndex(idx); q.computeBoundingBox(); return q; }

// Brighter than the dark hedges behind them.
const bright = (f, c, e) => { for (const m of f.meshes) { m.material.color.setRGB(...c); m.material.emissive.set(e); } return f; }, COPPER = [3.1, 2.1, 1.25];
export const turned = YAW, sideOn = b => b.form === 'bow' || b.mode === 'burst'; // part 3 is moved as if she always looked left; looking right is its mirror image
export function makeForms({scene, halo, trail}) {
  const F = {side: null}, X = x => x * S, Y = y => (312 - y) * S, made = {}, fig = (n, tint) => rest(tint ? bright(flat(figure(n), M[n].solid), ...tint) : flat(figure(n), M[n].solid)), step = {};
  const wine = new T.MeshPhysicalMaterial({color: '#a3062c', emissive: '#4a0214', roughness: 0.14, metalness: 0.15, clearcoat: 1, side: T.DoubleSide}), lit = [];
  let stag = null, bow = null, hounds = [], hedges = null, flying = [], halves = [], tines = [], waves = [], yaw = null, lastX = 0;
  /* ---------- the stag ---------- */
  function showStag(b, now, dt, ctx) {
    const on = b.form === 'stag' && b.mode !== 'ram'; if (stag) stag.root.visible = on; if (!on) { yaw = null; if (stag) stag.s.mode = ''; lastX = b.x; return; }
    if (!stag) { stag = made.stag = fig('stag'); scene.add(stag.root); stag.motion = stagMotion(T, stag.J, 'stag'); stag.s = {mode: '', t: 0, length: 1, seed: 3, hits: 0, left: 0, speed: 0, run: 0}; stag.glow = halo('#ffc24a', 3.4); stag.J.mask.add(stag.glow); stag.glow.position.z = 0.5; stag.fire = ['tineL', 'tineR'].map(n => { const h = halo('#ff5a24', 1.8); stag.J[n].add(h); h.position.set(0, 1.15, 0); return h; }); }
    const s = stag.s, first = !s.mode, went = (b.x - lastX) * S * b.face, walks = b.mode === 'idle' && abs(b.speed) > 1; lastX = b.x; if (walks && abs(went) < 2) s.run += went;
    s.mode = b.mode === 'roam' ? 'idle' : b.mode; s.t = max(0, b.long - b.t); s.length = b.long; s.left = b.left || 0; s.hits = b.hits; s.speed = walks ? b.speed * b.face * S : 0; if (first) stag.motion.reset(s); else stag.motion.update(min(dt, 0.1), s);
    const want = b.face * PI / 2; if (yaw === null) yaw = want; yaw += (want - yaw) * (1 - exp(-dt * (b.mode === 'open' ? 16 : 7))); if (abs(want - yaw) < 0.004) yaw = want; stag.root.rotation.y = yaw; stag.root.position.set(X(b.x), Y(b.y), -1.2); ctx.behind(stag.behind.value, -9, 3.8); stag.flash.w = b.flash > 0 ? 0.4 : 0; stag.hurt.value = b.hits / TUNE.boss.hitsPerPhase * 0.3; stag.lod(0);
    const bare = b.mode === 'open' && b.shut <= 0; stag.shine = (stag.shine || 0) + ((bare ? 1 : 0) - (stag.shine || 0)) * (1 - exp(-dt * 12)); stag.glow.visible = stag.shine > 0.02; stag.shines.value = stag.shine; stag.glow.scale.setScalar((5 + sin(now * 11) * 0.6) * max(0.01, stag.shine)); lit.push([stag, 8, 17]);
  }
  // The hedges at the ride tear loose and close around her.
  function showHedges(b) {
    const on = b.form === 'stag' && (b.mode === 'ram' || b.mode === 'rise'); if (!on && !hedges) return; hedges ||= [0, 1, 2, 3].map(i => { const h = still(i % 2 ? 'hedge-b' : 'hedge-a', 1); scene.add(h); return h; });
    const t = b.long - b.t + (b.mode === 'rise' ? 1.1 : 0); hedges.forEach((h, i) => { h.visible = on; if (!on) return; closeIn(c01(t / 3.9), i, h); h.position.x += X(b.x); h.visible = h.scale.x > 0.001; });
  }
  /* ---------- the garden bow ---------- */
  const N = 90, R = 9; function cord() { const g = new T.BufferGeometry(), idx = []; g.setAttribute('position', new T.BufferAttribute(new Float32Array(N * R * 3), 3)); for (let i = 0; i < N - 1; i++) for (let j = 0; j < R; j++) { const a = i * R + j, b = i * R + (j + 1) % R; idx.push(a, a + R, b, b, a + R, b + R); } g.setIndex(idx); const m = new T.Mesh(g, wine); m.frustumCulled = false; return m; }
  function lay(m, pts, now, thick, part = 1) { const a = m.geometry.attributes.position, d = new T.Vector3(), up = new T.Vector3(), front = new T.Vector3(); const curve = (t, out) => { const s = t * (pts.length - 1), i = min(pts.length - 2, Math.floor(s)); return out.lerpVectors(pts[i], pts[i + 1], s - i); }; for (let i = 0; i < N; i++) { const u = i / (N - 1), t = u * part; curve(t, V); curve(min(1, t + 0.01), V2); if (t > 0.995) curve(0.98, d).sub(V).negate(); else d.copy(V2).sub(V); d.normalize(); front.set(0, 0, 1).addScaledVector(d, -d.z).normalize(); up.crossVectors(d, front); const r = thick * (0.8 + 0.25 * sin(t * 31 - now * 9) + 0.18 * sin(t * 13 + now * 5)); for (let j = 0; j < R; j++) { const w = j / R * PI * 2; a.setXYZ(i * R + j, V.x + (up.x * sin(w) + front.x * cos(w)) * r, V.y + (up.y * sin(w) + front.y * cos(w)) * r, V.z + (up.z * sin(w) + front.z * cos(w)) * r); } } a.needsUpdate = true; m.geometry.computeVertexNormals(); }
  const POOL = new T.Vector3(-7.17, -0.32, 3.9), line = []; // the wine: out of the canal, up to the lower limb, to her hand, to the upper limb
  function strand(a, b, sag, n) { for (let j = 1; j <= n; j++) { const u = j / n, q = 4 * u * (1 - u) * sag, v = new T.Vector3().lerpVectors(a, b, u); v.x += q; v.y -= q * 0.76; v.z += q * 0.45; line.push(v); } }
  F.turn = (b, dt) => { const want = -b.face; if (F.side === null || !sideOn(b)) F.side = want; F.side += clampTo(want - F.side, dt * 7); return abs(F.side) < 0.08 ? 0.08 * (Math.sign(F.side) || 1) : F.side; }; // she turns with all of it: 1 looking left, -1 looking right
  const clampTo = (v, m) => max(-m, min(m, v));
  // After she herself has been posed (view/boss.js): her hands hold it.
  F.bow = (her, b, now, dt, ctx) => {
    if (!M.bowlimb || !M.cypress) return; const on = b.form === 'bow' && !!her; if (bow) bow.root.visible = on; if (!on) { if (bow) bow.first = true; return; }
    if (!bow) { const root = new T.Group(); root.name = 'garden bow'; scene.add(root); const limbs = LIMBS.map(w => { const f = fig('bowlimb', [[1.7, 1.45, 1.3], '#2a0c0a']), g = new T.Group(); g.position.fromArray(PLACEMENT[-1].position); g.add(f.root); root.add(g); f.root.position.fromArray(w.position); f.root.rotation.set(...w.rotationXYZ); f.root.scale.fromArray(w.scale); return f; }), string = cord(), tree = fig('cypress', [COPPER, '#4a1a08']); root.add(string, tree.root); tree.tip = halo('#ff3a24', 3); tree.J.tip.add(tree.tip); tree.tip.position.z = 0.4; bow = {root, limbs, string, tree, first: true, motion: createBowMotion(T, limbs.map(f => f.J), her.J)}; F.garden = bow; }
    const s = her.s, k = F.side, o = bow.first ? bow.motion.reset(s) : bow.motion.update(min(dt, 0.1), s), m = b.mode, t = s.t; bow.first = false; bow.out = o;
    bow.root.position.set(X(b.x), Y(b.y), 0); bow.root.scale.x = abs(k) < 0.08 ? 0.08 * (Math.sign(k) || 1) : k; bow.root.updateMatrixWorld(true); const there = m !== 'gallop'; for (const f of bow.limbs) { f.root.visible = there; ctx.behind(f.behind.value, -9, 3.8); if (there) lit.push([f, 0, 18]); }
    bow.string.visible = there && o.wine > 0.01; if (bow.string.visible) { line.length = 0; line.push(POOL); strand(POOL, o.ties[1], 0, 8); strand(o.ties[1], o.string, o.sag * 0.57, 10); strand(o.string, o.ties[0], o.sag, 14); lay(bow.string, line, now, 0.17, o.wine); }
    bow.tree.root.visible = m === 'bigDraw'; if (m === 'bigDraw') { hang(bow.tree, o.string, s.aim, -1, 0, nock(t, step)); bow.tree.tip.scale.setScalar(3); ctx.behind(bow.tree.behind.value, -9, 3.8); lit.push([bow.tree, 0, 3]); }
  };
  // The cypress with its foot at a point (on the string, or behind its flying tip), pointing up by lift, to the side d.
  const AX = new T.Vector3(), UP = new T.Vector3(); function hang(f, foot, lift, d, far, o) {
    whole(f); fray(f.J.roots, o); AX.set(d * cos(lift), sin(lift), 0); UP.set(-d * sin(lift), cos(lift), 0); const r = f.root; r.rotation.set(-(lift + o.pitch), d * PI / 2, d < 0 ? o.roll : -o.roll, 'YXZ'); r.scale.set(d < 0 ? o.scale : -o.scale, o.scale, o.scale); V.set(0, 1.29, -4.52).multiplyScalar(o.scale).applyQuaternion(r.quaternion); r.position.copy(foot).addScaledVector(AX, far + o.forward).addScaledVector(UP, o.up).sub(V); r.position.z += o.depth; }
  const whole = f => { for (const n in f.J) { f.J[n].position.copy(f.rest0[n]); f.J[n].rotation.set(0, 0, 0); f.J[n].scale.setScalar(1); } };
  const pool = (list, n, make) => { while (list.length < n) list.push(make()); list.forEach((o, i) => { (o.root || o).visible = i < n; }); return list; };
  const newTree = () => { const f = fig('cypress', [COPPER, '#4a1a08']); f.tip = halo('#ff3a24', 3.4); f.J.tip.add(f.tip); f.tip.position.z = 0.4; scene.add(f.root); return f; };
  const FOOT = new T.Vector3(); function inFlight(f, x, y, a, age) { const d = cos(a) < 0 ? -1 : 1, lift = atan2(-sin(a), abs(cos(a))); FOOT.set(X(x), Y(y), 1.17 * exp(-age * 3)); hang(f, FOOT, lift, d, -9.04, fly(age, step)); }
  /* ---------- everything that flies and runs ---------- */
  function showRest(b, now, dt, ctx) {
    const shotsNow = shots.filter(s => s.cypress && !s.gone), H = LEVEL.halves || []; pool(flying, shotsNow.length, newTree); shotsNow.forEach((s, i) => { const f = flying[i]; inFlight(f, s.x, s.y, s.a, s.age || 0); f.tip.scale.setScalar(4 + sin(now * 25) * 0.5); lit.push([f, 0, 3]); });
    pool(halves, H.length, newTree); H.forEach((h, i) => { const f = halves[i]; inFlight(f, h.x, h.y, h.a, h.age || 0); split(h.t, f.J); f.tip.scale.setScalar(max(0.01, 3 * (1 - h.t * 2))); f.fade.value = c01((h.t - 1.05) / 0.34); lit.push([f, 0, 4]); });
    const T0 = shots.filter(s => s.tine && !s.gone); if (T0.length || tines.length) { tines.geo ||= piece('stag', 'tineL'); tines.mat ||= new T.MeshStandardMaterial({vertexColors: true, emissive: '#ff3a10', emissiveIntensity: 0.75, roughness: 0.5}); pool(tines, T0.length, () => { const g = new T.Group(), m = new T.Mesh(tines.geo, tines.mat), h = halo('#ff4a1c', 4.2), a = trail(5.5, 0.9); m.scale.setScalar(1.35); g.add(m, h, a); g.userData = {m, h}; scene.add(g); return g; }); T0.forEach((s, i) => { const g = tines[i]; g.position.set(X(s.x), Y(s.y), 0); g.rotation.z = -s.a; g.userData.m.rotation.set(now * 9, 0, -PI / 2); g.userData.h.scale.setScalar(4 + sin(now * 25) * 0.5); }); }
    const W = waves0().filter(w => w.wine); pool(waves, W.length, () => { const s = new T.Shape(); s.moveTo(-1.5, 0); s.bezierCurveTo(-0.9, 0.1, -0.7, 1.75, 0.3, 1.8); s.bezierCurveTo(0.9, 1.8, 1.05, 1.35, 0.8, 1.1); s.bezierCurveTo(0.4, 1.35, 0.1, 0.8, 0.45, 0); s.closePath(); const g = new T.Mesh(new T.ExtrudeGeometry(s, {depth: 3.6, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.2, curveSegments: 14}), wine); g.geometry.translate(0, 0, -1.6); scene.add(g); return g; }); W.forEach((w, i) => { const far = abs(w.x - w.from) / (w.reach || 620); waves[i].position.set(X(w.x), 0, 0); waves[i].scale.set(w.d * (1 + 0.08 * sin(now * 21)), (1 - far * 0.3) * (0.95 + 0.07 * sin(now * 17)), 1); });
    const L = LEVEL.hounds || []; for (const h of L) if (!hounds.some(f => f.of === h)) { let f = hounds.find(f => !L.includes(f.of)); if (!f) { f = fig('leafhound', [[2.6, 2.1, 1.6], '#5a200c']); f.root.scale.setScalar(0.72); scene.add(f.root); f.motion = stagMotion(T, f.J, 'leafhound'); hounds.push(f); } f.of = h; f.s = null; }
    for (const f of hounds) { const h = f.of; f.root.visible = L.includes(h); if (!f.root.visible) continue; const LONG = {out: 0.6, crouch: 0.28, turn: 0.25, leap: 0.65, run: 1}, first = !f.s, s = f.s ||= {seed: h.x % 7, scale: 0.72}; s.mode = h.mode; s.t = h.since || 0; s.length = LONG[h.mode] || 1; s.run = h.run * S; s.speed = h.mode === 'run' ? 205 * S : 0; s.vy = -(h.vy || 0) * S; if (first) f.motion.reset(s); else f.motion.update(min(dt, 0.1), s);
      const u = h.mode === 'turn' ? c01(s.t / 0.25) : 0; f.root.position.set(X(h.x), Y(h.y), h.z); f.root.rotation.y = h.d * PI / 2 * (1 - 2 * u * u * (3 - 2 * u)); lit.push([f, 1, 3]); }
  }
  const waves0 = () => ctxWaves; let ctxWaves = [];
  F.show = (b, now, dt, ctx) => { lit.length = 0; ctxWaves = ctx.waves; if (!b.wild) return; if (!M.stag || !M.bowlimb || !M.cypress || !M.leafhound) { loadForms().catch(e => console.warn('The new boss could not be loaded', e)); return; } showStag(b, now, dt, ctx); showHedges(b); showRest(b, now, dt, ctx); };
  F.hides = b => b.wild && b.form === 'stag' && !(b.mode === 'ram' || b.mode === 'rise' && b.long - b.t < 0.9 || b.mode === 'burst' && b.long - b.t >= 1); F.lit = lit; F.made = made;
  return F;
}
