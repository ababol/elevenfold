// What only level 10 has in its picture: Astra's library (world.js), its town (buildings.js), the silk pages, the monsters, the Binding Griffin and what it does to the hall (stage.js), the great book at the end.
// core/view/view.js calls createLevel once and then these functions for every picture (see README.md).
import * as T from 'three';
import {X, Y, clamp01, lerp, smooth} from './kit.js';
import {M, have, still as model, figure} from './models.js';
import {prepare} from './flat.js';
import {loadGlb} from './glb.js';
import {loadLand} from './world.js';
import {loadBuildings, toneShared, vaneOf, BUILT} from './buildings.js';
import {makeWind} from './griffin-wind.js';
import {griffin, poseGriffin, beakOf} from './boss.js';
import {changes, closeIn, frameBook, passBook} from './change.js';
import {makeStage} from './stage.js';
import {makeTower} from './tower.js';
import {makePages} from './pages.js';
import {makeZones} from './zones.js';
import {gateShade, FINE, KEYS, MIST, OPEN, weigh} from './areas.js';
import {DYES} from './people.js';
import {DYE} from './recruit-banners.js';
export * as MATE from './mate.js'; // the musician to free here (people/mate.glb)
export {openTitle} from './hall-title.js';

export {BUILT};
export const INSIDE = true, RIFT_LIGHT = '#ff7a30', PERCH = [-2.7, -2.7];
export const ledge = l => { const g = model('ledge-' + l.art); g.position.y = Y(l.y); return g; }; // the shelves hang: their models start at the shelf
DYES.archer = {h: 0.105, s: 0.86}; DYE.archer = '#c98a1e'; // the archers' purple vanishes before the violet shelves: here they wear saffron
const BEASTS = ['foe-louse', 'foe-knight', 'foe-owl', 'foe-moth', 'foe-press', 'boss'], SIZE = {'foe-moth': 1.25, 'foe-owl': 1.15}, LIFT = {'foe-louse': 2.4, 'foe-owl': 2.1, 'foe-press': 1.5, 'foe-moth': 1.2}; // LIFT: dark monsters before a dark hall
let stage3 = null, tower3 = null; // what the griffin does to the hall; its tower of books
export const first = () => Promise.all([loadLand(), loadBuildings()]);
export const later = async () => { await loadGlb(Object.fromEntries(BEASTS.map(n => [n, {url: `silk/${n}.glb`, kinds: {'glow*': 'ember', '*': 'enamel'}, size: SIZE[n] || 1, lift: LIFT[n] || 1}]))); for (const n of BEASTS) prepare(M[n]); await stage3.load(); await tower3.load(); stage3.prepareChange(); return []; };

const moonblue = new T.Color('#142d61'), ruby = new T.Color('#66102f');
const dusk = new T.Color('#543455'), skylight = new T.Color('#586d91');
const INK = {deep: ['#430a78', '#4d0f62', '#1f0a52'], sky: ['#7d6cc4', '#a8708e', '#3a2f7c'], tint: ['#dcc2ff', '#f0bfd2', '#a894ee']}; // the canal by day, dusk and night
export const BOSS_DEPTH = [-5.5, 5.5]; // the griffin comes nearer to the eye than the garden's boss
// The beat of its wings runs along the road: a low roll of air with feathers in it.
const ROLL = {vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float uTime;varying vec2 u;void main(){float s=.5+.5*sin(u.x*34.+u.y*5.-uTime*26.);gl_FragColor=vec4(vec3(1.05,1.25,1.4),(.16+.5*s*s)*smoothstep(0.,.3,u.x)*smoothstep(1.,.6,u.x)*smoothstep(0.,.2,u.y)*smoothstep(1.,.8,u.y));}'};
const ADD = {transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.SrcAlphaFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor}; // the picture's alpha holds the outline

export function createLevel(o) {
  const {scene, camera, renderer, screen, W, focus, land, still, shared, crowd, halo, beamMat, trail, seen, behindRoad, lampOff, quality3, sun, sky, mixed} = o;
  // Both screen recipes can reach full scale after tint and bloom. Roll
  // the top end off together, preserving hue and the folds in light cloth.
  const finish = screen.last.onBeforeCompile;
  W.eye = camera;
  screen.last.onBeforeCompile = function(shader, renderer) {
    finish.call(this, shader, renderer);
    shader.uniforms.uHall = shared.uHall;
    shader.uniforms.uPane = shared.uPane;
    shader.uniforms.uSetting = shared.uSetting;
    shader.uniforms.uSunSpot = W.sunSpot;
    // The fine pass has already separated the figures, gate and lamps.
    shader.fragmentShader = 'uniform vec4 uPane,uSunSpot,uHall;uniform vec2 uSetting;vec3 libraryMask=vec3(0.);float libraryWall=0.,libraryTown=0.,libraryFar=0.,libraryShelf=0.;\n' + shader.fragmentShader.replace('void main()', 'void libraryPicture()') + `
      void main(){
        libraryPicture();
        vec3 rgb=gl_FragColor.rgb;
        float peak=max(rgb.r,max(rgb.g,rgb.b));
        // Take magenta out of the darkest stacks and the ink. The lanterns
        // keep their own colour, even when the light in the vault turns red.
        float shadow=1.-smoothstep(.19,.62,peak);
        vec3 night=uHall.x*vec3(.07,.08,.04)+uHall.y*vec3(.03,.03,.06);
        vec3 shade=vec3(.13,-.03,.05)*uHall.y+vec3(.05,.05,.01)*uHall.x;
        vec3 blood=uHall.z*(vec3(.04,.12,.04)+shadow*vec3(0.,.39,-.06));
        float dark=uHall.x+uHall.z;
        vec3 trim=night+shade*shadow+blood;
        trim=mix(trim,vec3(.012,.012,.16)*dark,libraryMask.y);
        // Lit doorposts frame moving silhouettes. Preserve the light side
        // and deepen the ink in shaded folds without lifting skin or hair.
        trim*=1.-libraryMask.z;
        float folds=1.-smoothstep(.15,.55,peak);
        float town=uHall.x-uHall.y;
        // The green channel carries most of the brightness. Keep the red
        // stitching and blue slates saturated in the darker town bays.
        trim-=town*shadow*vec3(.17,-.045,.055);
        // Keep a crisp ink contour where the lit gate meets dark cloth.
        vec3 ink=vec3(folds*(.30*dark+.20*(town+uHall.z)));
        trim=mix(trim,ink,libraryMask.x);
        gl_FragColor.rgb*=1.-trim*(1.-white);
        // Opposite the gate at night the haze lifts off the shelves: readable
        // spines in blue green shade. In town the hall keeps its violet.
        float camp=min(1.,uHall.y*1.6)*(1.-uHall.z), quiet=(1.-white)*(1.-libraryMask.x);
        vec3 page=gl_FragColor.rgb;
        vec3 clear=max(page-mix(vec3(.030,.030,.022),vec3(.070,.070,.050),libraryFar),0.)*vec3(1.55,1.22,1.42);
        page=mix(page,clear,camp*libraryShelf*(1.-smoothstep(.34,.62,peak)));
        page*=1.-camp*quiet*(1.-libraryShelf)*(1.-libraryMask.y)*vec3(.16,.09,.16)*(1.-smoothstep(.25,.6,peak));
        // The skylight is thin here. Books and rosewood carry the colour.
        float beamed=max(0.,page.b-.21)*camp*libraryShelf*(1.-smoothstep(.55,.75,peak));
        page-=beamed*vec3(.42,.40,.62);
        float hue=(max(page.r,max(page.g,page.b))-min(page.r,min(page.g,page.b)))/max(.02,max(page.r,max(page.g,page.b)));
        float red=smoothstep(.10,.42,(page.r-page.b)/max(.03,page.r));
        float near=camp*quiet*(1.-libraryMask.y)*(1.-.8*libraryFar)*(1.-smoothstep(.3,.6,peak));
        page*=1.+near*(.02+.36*hue*libraryShelf);
        page*=1.+near*mix(vec3(-.22,-.01,.10),vec3(.36,.16,-.12),red);
        // The lamps in town reach the wood beside them.
        float warmth=smoothstep(.03,.22,page.r-page.b);
        page*=1.+town*libraryTown*vec3(.03,.06,.14)*(.55+.45*warmth);
        // Clearer steps between light and shade on spines, planks and carvings.
        float lum=max(.004,dot(page,vec3(.30,.55,.15)));
        float open=1.-smoothstep(.42,.72,lum);
        float bite=(uPane.w*.33+town*.30)*libraryWall+camp*mix(.50,.15,libraryFar)*libraryShelf;
        float grain=(uPane.w*.26+town*.22)*libraryTown;
        float around=mix(.115,.225,uPane.w);
        page*=mix(1.,clamp(pow(lum/around,bite+grain),.45,mix(1.75,1.5,camp)),open);
        gl_FragColor.rgb=page;
        if(peak>.918 && uPane.w>0.){
          vec2 offset=(v-uSunSpot.xy)*uSunSpot.zw;
          float surface=smoothstep(.35,.47,dot(offset,offset));
          // On near-neutral cloth let each channel keep its midtones.
          float excess=peak-.918;
          vec3 high=max(rgb-.918,0.);
          vec3 roll=rgb*(excess*excess/((excess+.043)*peak));
          gl_FragColor.rgb-=surface*uPane.w*(1.-white)*mix(roll,high*high/(high+.043),.72);
        }
      }`;
  };
  toneShared(); stage3 = makeStage({scene, renderer, camera, W, land}); W.uncovered = () => { screen.fresh = true; }; /* the far land is drawn anew at once */ const pages3 = makePages(scene), zones3 = makeZones(scene);
  W.mirror = (r, c) => { c.updateMatrixWorld(); return W.canal.mesh.visible && W.canal.mirror(r, scene, c); };

  /* ---------- quills, gusts, portals ---------- */
  const quill = scale => { const q = model('quill'); q.scale.setScalar(scale); return q; };
  const quills = crowd(() => { const g = new T.Group(), t = trail('#ffe9a8'); g.add(quill(1.25), t); g.userData.t = t; return g; }, 20);
  const falling = crowd(() => { const g = new T.Group(), m = new T.Group(), q = quill(1.6); q.rotation.z = Math.PI / 2; q.position.y = 0.7; m.add(q); g.add(m, halo('#ff9a4a', 1.5)); return g; }, 10); // the griffin rains them down, point first
  const down = new T.MeshStandardMaterial({color: '#ffffff', emissive: '#bfeaff', emissiveIntensity: 0.5, side: T.DoubleSide});
  const gusts = crowd(() => { const g = new T.Group(), air = new T.Mesh(new T.CylinderGeometry(0.62, 0.62, 3.2, 24, 1, true, 0, Math.PI * 1.35), new T.ShaderMaterial({...ADD, ...ROLL, uniforms: {uTime: shared.uTime}})); air.rotation.x = Math.PI / 2; air.position.y = 0.6; g.add(air); g.userData.f = [0, 1, 2, 3, 4].map(() => { const m = new T.Mesh(M.feather.solid[0], down); m.scale.setScalar(1.4); g.add(m); return m; }); return g; }, 10);
  const AXIS = new T.Vector3(-0.795602, 0, 0.60582).normalize(), portals = crowd(() => { const g = new T.Group(), f = figure('portal'); f.root.position.z = -1.7; f.root.scale.setScalar(1.08);
    const wall = new T.Mesh(new T.CylinderGeometry(0.34, 0.34, 15, 14, 1, true), beamMat(RIFT_LIGHT, {a: 0.34})), sheet = new T.Mesh(new T.PlaneGeometry(14, 9), beamMat('#ff6a2a', {a: 0.26, bands: 22, sheet: true})), h = halo(RIFT_LIGHT, 6); wall.position.set(0, 7.5, 0); sheet.rotation.y = Math.PI / 2; sheet.position.set(0, 4.5, -2.5); h.position.set(-0.3, 1.9, -1); g.add(f.root, wall, sheet, h); g.userData = {f, h}; return g; }, 2);
  const scaffolds = crowd(() => model('scaffold'), 6); let vane = null;

  /* ---------- the griffin ---------- */
  const rolls = [];
  let wind, living = null, paper = null, shown = null, book = null; // the one of flesh, the one of cut paper, the one in this picture; the great book it is pressed into
  const born = name => { wind ||= makeWind(scene,W); const g = griffin(name); g.glow = halo('#ffb040', 3.4); scene.add(g.root, g.glow); return g; };
  let change;
  tower3 = makeTower({scene, behindRoad, shown: () => paper});
  stage3.prepareChange = () => {
    living ||= born('boss'); paper ||= born('griffin-paper');
    living.root.visible = paper.root.visible = living.glow.visible = paper.glow.visible = false;
    change = changes(living, paper, behindRoad); tower3.bind(paper);
    book = stage3.book(halo('#ffd59a', 7));
    book.root.visible = false; scene.add(book.root);
  };
  function showGriffin(dt, now) {
    const b = boss, T0 = TUNE.boss, near = seen(b.x, 180), ready = stage3.ready; stage3.update(dt); if (near && have('boss')) living ||= born('boss'); if (near && ready) paper ||= born('griffin-paper'); // both exist before the fight, so that turning the hall never waits
    if (!nesting(b)) living?.releasePose();
    if (ready && tower3.update(dt, now, change)) { shown = paper; living.root.visible = living.glow.visible = false; return; }
    if (ready && change?.(b)) { shown = paper.root.visible ? paper : living; return; }
    shown = stage3.paper || b.mode === 'lampsOut' ? paper : living;
    for (const g of [living, paper]) if (g) g.root.visible = g.glow.visible = near && g === shown && !stage3.shadowed() && !(ready && b.mode === 'fallen'); if (!near || !shown?.root.visible) return;
    shown.lod(Math.min(1, quality3.coarse)); shown.root.position.set(X(b.x) + (b.onTop > T0.topTime - 0.9 ? Math.sin(now * 60) * 0.1 : 0), Y(b.y), shown.deep); poseGriffin(shown, b, now, dt); shown.rig.position.z -= stage3.behind * 6; behindRoad(shown.behind.value);
    shown.flash.w = 0.16 * clamp01(b.flash / 0.35); shown.hurt.value += (bossHurt() - shown.hurt.value) * (o.fresh ? 1 : 1 - Math.exp(-dt * 5));
    const glow = shown.glow;
    if (shown.eye) return shown.eyeGlow(glow);
    glow.material.color.setHex(0xffb040);
    glow.position.copy(beakOf(shown)); glow.position.z = 1.2; glow.visible = beakOpen(); glow.scale.setScalar(4.6 + Math.sin(now * 7) * 0.6); // it shines only while it can be hurt
  }

  return {
    boss(dt) { showGriffin(dt, now); },
    // She goes past a silk page and the griffin on the near side, so that they never hide her.
    depth: (o, z) => o !== p ? z : gate ? passBook(z, gate) : z > 0.9 ? z : z + (pages.some(g => g.up < 0.7 && Math.abs(g.x - p.x) < 34) ? 0.8 : 0),
    dressed(slot, level) { W.shades(slot); if (slot.kind === 'hall') vane = vaneOf(slot, level); },
    things(dt, now) {
      zones3(dt);
      const here = list => list.filter(q => seen(q.x)); if (vane) vane.rotation.z = -now * 0.7; W.turn(dt, still ? 0 : now);
      pages3.update(boss.phase > 1 ? pages.filter(g => !g.boss || g.up < 0.97) : pages, focus.x, dt);
      scaffolds(here(town.walls).filter(w => w.hp > 0 && !STAGES[w.stage].top && w.age > 1), (m, w) => m.position.set(X(w.x - 24), 0, -2.2)); // steps up to a wall without a walk
      falling(here(rocks).filter(r => r.own), (m, r) => { m.position.set(X(r.x), Y(r.y), 0); m.children[0].rotation.set(0, now * 9, Math.PI + Math.atan2(r.vx, Math.max(1, r.vy))); });
      let gust;
      rolls.length = 0;
      for (const w of waves) {
        if (w.gust) gust = w;
        else if (seen(w.x)) rolls.push(w);
      }
      wind?.(boss,gust);
      gusts(rolls, (m, w) => { m.position.set(X(w.x), 0, 0); m.scale.set(w.d, 0.9 + Math.sin(now * 30) * 0.12, 1); m.userData.f.forEach((q, i) => { const a = -now * 13 + i * 1.26; q.position.set(Math.cos(a) * 0.6, 0.62 + Math.sin(a) * 0.5, -1.2 + i * 0.6); q.rotation.set(0.3 * i, a, a * 1.3); }); });
    },
    rifts(open) { portals(open, (m, r) => { const {f, h} = m.userData; m.position.set(X(r.x) + (r.hit > 0 ? Math.sin(now * 80) * 0.08 : 0), 0, 0); f.J.swirl.quaternion.setFromAxisAngle(AXIS, now * 1.6); f.flash.w = r.hit > 0.15 ? 0.5 : 0; h.scale.setScalar(5 + Math.sin(now * 3) * 0.5); }); return true; },
    shots(theirs) { quills(theirs, (m, s) => { m.position.set(X(s.x), Y(s.y), 0); m.rotation.set(0, 0, -s.a); m.userData.t.visible = !s.still; m.userData.t.scale.set(1.4, 0.22, 1); }); return true; },
    lit(one) { one(living, 5, 9); one(paper, 5, 9); tower3.lit(one); for (const f of stage3.figures || []) one(f, 3, 6); },
    // The hall is dim, so its lamps count by day too. all: [x, y, z, colour, strength, reach, how far away]
    lamps(all, L) {
      // Core passes the town bulbs as numeric colours during the blend.
      // Replace them once here just as we do for the ordinary string colour.
      const townBulb = l => typeof l[3] === 'number' && l[1] === 2.5 && l[2] === -0.5;
      const dark = 0.35 + 0.65 * clamp01(L * 0.6 - 0.1), STRONG = {'#ffc76a': (0.8 + FINE.lamps.boost * shared.uFine.value) * dark, '#ff9a48': 1.2 * dark, '#c4d6ff': 0.3 * dark}, list = all.filter(l => !STRONG[l[3]] && !townBulb(l)), add = (x, y, z, c, r = 13) => seen(x, 34) && list.push([X(x), y, z, c, STRONG[c], r, Math.abs(X(x) - focus.x)]);
      // The travel gate has its own point light, distinct from the rifts.
      const gates = shared.uGateLamps.value;
      gates.set(1e4, 1e4, 0, 0);
      let slot = 0;
      for (const l of list) if (slot < 2 && l[1] === 1.9 && l[2] === -1.6) {
        const amount = gateShade.value;
        gates.setComponent(slot, l[0]);
        gates.setComponent(slot + 2, smooth(0, .35, l[4]) * amount * 2);
        slot++;
      }
      for (const l of list) if (l[3] === RIFT_LIGHT) l[4] = 0.35 + dark * 0.9; // the portals
      for (const x of TOWN.lamps) if (inTown(x) && !lampOff(x)) add(x, 2.5, -0.5, '#ffc76a'); for (const x of [TOWN.fire, camp.x + 74]) add(x, 1, -1.2, '#ff9a48'); add(p.x + p.face * 14, 2.4, 1.6, '#c4d6ff', 9);
      for (const [x, y, z] of W.lamps) if (Math.abs(x - focus.x) < 18) list.push([x, y, z + 0.7, '#ffad57', 0.5 + 0.4 * dark, 11, Math.abs(x - focus.x) + 5]); // a lamp of the hall gives way to one of the town
      W.glow(focus.x, 0.65 + 0.35 * dark); all.splice(0, all.length, ...list.sort((a, b) => a[6] - b[6])); W.canal.glow(all.slice(0, 8).map(l => ({x: l[0], y: l[1], z: l[2], colour: l[3], strength: l[4] * 0.9})));
    },
    glow(add) {
      if (boss.mode !== 'fallen' && awake() && (!stage3.shadowed() || boss.mode === 'stab') && beakOpen()) add(beakX(boss), Y(beakY(boss)), 1.4, '#ffa03c', 0.45);
      if (stage3.lit > 0) { for (const d of [-190, 0, 190]) add(boss.x + d, 1.2, -1.2, '#ff8a34', 0.8 * stage3.lit, 9); add(p.x + p.face * 8, 2.2, 2.2, '#ffd9b0', 0.55 * stage3.lit, 7); }
    },
    hour(n) {
      // sky.hour encodes cos(pi * path) in the X/Z ratio before the red turn.
      // Undo the cosine so equal intervals always cover equal lengths of glass.
      const side = .5 * n.light.x / ((n.night < .5 ? .88 : .6) * n.light.z);
      n.across = 2 / Math.PI * Math.asin(T.MathUtils.clamp(side, -1, 1));
    },
    sky(n, L) {
      const at = i => KEYS.reduce((v, k) => lerp(v, MIST[k][i], weigh(k, focus.x)), OPEN[i]); scene.fog.near = at(0); scene.fog.far = at(1);
      // Keep the shadows between the windows cool enough to see the last gold rays.
      if (n.warm) scene.fog.color.lerp(dusk, 0.8 * n.warm);
      // Draw the red haze through the stacks and leave the nearest books clear.
      if (n.rise) { scene.fog.far -= 28 * n.red; scene.fog.color.lerp(n.ember, 0.24 * n.rise); }
      W.air(focus.x, n, clamp01(n.strength / 4.5) * (1 - clamp01(L - 1) * 0.6), L);
      scene.fog.color.lerp(skylight, .26 * shared.uPane.value.w);
      const hall = shared.uHall.value;
      gateShade.value = hall.x / 3 + hall.z * .5;
      scene.fog.color.lerp(moonblue, .76 * hall.y).lerp(ruby, .52 * hall.z);
      W.dark.color.copy(scene.fog.color).multiplyScalar(0.32);
      for (const k in INK) mixed(W.canal.uniforms[k].value, INK[k], L);
    },
    late() { stage3.dim(sun, sky); }, // the lamps go out for the shadow play
    near: () => ({x0: boss.x - 140, x1: boss.x + 140, y0: boss.y - 130, y1: boss.y}), // on a phone: the griffin with its wings
    // The griffin has fallen: the great book and she are both in the picture.
    view(at, eye, dt, snap) {
      closeIn(at, boss);
      const far = gate ? Math.abs(gate.x - p.x) : 1e9, ease = r => snap ? 1 : 1 - Math.exp(-dt * r); eye.book = (eye.book ?? 0) + ((far > 120 && far < 700 ? 1 : 0) - (eye.book ?? 0)) * ease(1.6); eye.pull = (eye.pull ?? 0) + ((far < 520 ? T.MathUtils.clamp(X(gate.x - p.x) * 0.55, -8, 8) : 0) - (eye.pull ?? 0)) * ease(2.2);
      return frameBook({cx: at.cx + eye.pull, cy: lerp(at.cy, 6.9 + eye.py * 0.25, eye.book), high: at.high, dist: Math.max(at.dist, lerp(at.dist, 34, eye.book))}, gate);
    },
    water(dt) { W.wet(dt, focus.x); },
    sharp(level) { W.canal.setQuality(level > 2 ? 'low' : 'medium'); },
    // Through the book: a last look over the hall from above.
    leave(camera, t) { const k = smooth(1.2, 6.5, t), x = X(gate?.x ?? p.x) + 6; camera.fov = 46; camera.position.set(x - 14 + t * 0.35, lerp(4, 9.5, k), lerp(23, 25, k)); camera.lookAt(x - 7 + t * 0.2, lerp(5, 5.5, k), -30); camera.updateProjectionMatrix(); focus.set(x, 6, 0); screen.last.uniforms.white.value = 1 - smooth(1.2, 2.4, t); },
    get golem() { return shown; }, get golems() { return [living, paper]; }, get stage() { return stage3; }, get book() { return book; },
  };
}
