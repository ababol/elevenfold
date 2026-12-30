// What only level 5 has in its picture: the quay and the sea over the sand (world.js), its buildings, the pearl monsters, and the Net Kraken in its three forms (boss.js, wild.js, wild-water.js).
// core/view/view.js calls createLevel once and then these functions for every picture (see README.md).
import * as T from 'three';
import {X, Y, clamp01, lerp, smooth} from './kit.js';
import {daySunColor} from './sky.js';
import {FINE, shared} from './mat.js';
import {M, have, figure, load, still as model} from './models.js';
import {loadGlb} from './glb.js';
import {loadLand, ledge, UNDER_WALL, LAND, LOW, solar} from './world.js';
import {BUILT as HOUSES, loadBuildings, toneFirst, toneLater, hangDoor, vane} from './buildings.js';
import {MIST, KEYS, OPEN} from './areas.js';
import {file as foeFile} from './foes.js';
import {frame, hinges, prepareChange, change, makeExit, showExit} from './change.js';
import {kraken, poseKraken, readyBoss} from './boss.js';
import {WILD_FILES, readyWild, wildReady, makeWild, poseWild, mirrorWild} from './wild.js';
export * as MATE from './mate.js'; // the musician to free here (people/mate.glb)
export {ledge, UNDER_WALL};
export {openTitle} from './quay-title.js';

const mine = (names, joints) => Promise.all(names.map(n => loadGlb({[n]: {url: `tide/${n}.glb`, kinds: {'*': 'enamel'}, joints: joints(n), exact: /-arm$/.test(n) /* bent by rig() */}}))), foes = Object.keys(MOBS).map(foeFile);
export const first = () => Promise.all([loadLand(), loadBuildings()]);
export const later = async () => { await mine([...foes, 'ink', 'kraken-head', 'kraken-arm'], n => n !== 'kraken-arm' && n !== 'ink'); readyBoss(); await mine(Object.keys(WILD_FILES), n => WILD_FILES[n]); readyWild(); if (wildReady()) hinges(M); await load(['rock-a']); toneLater(); return foes; };
export const SOON = ['boss-rock'], INSIDE = true, PERCH = [-2.7, -2.7];
export const MOONLIT = true;
let bayMoon = 0;
// Coral forest, ordinary night, red moon and standing sea. Share the
// continuous weights with the plain materials, water and final pass.
const tideTone = shared.uTideTone = {value: new T.Vector4(0,0,0,0)};
const reefSky = [new T.Color('#003e62'),new T.Color('#005b78'),new T.Color('#00b8b2')];
export const BUILT = [...HOUSES, 'ledge'], DARK = L => .62 + .3 * clamp01(L - 1), FIRE_LIGHT = '#ff4f86', RIFT_LIGHT = '#ff5a8a';
let air = null; // the lands you are in now, see KEYS
export const mood = (m, x) => { air = m; m.lagoon = 1; m.deep *= smooth(X(edge(1)) - 2, X(edge(1)) + 9, x); m.flood = 0.64; }; // flood: how clearly people stand out from what lies behind them

// The monsters' portal: Astra's shell with a whirl inside, and a curtain of light across the road.
const MIDDLE = new T.Vector3(), AXIS = new T.Vector3(-0.764329, 0, 0.644827).normalize();
function rift({halo, beamMat}) {
  const g = new T.Group(), f = figure('portal'); f.root.position.z = -1.7; f.root.scale.setScalar(1.08);
  const wall = new T.Mesh(new T.CylinderGeometry(0.34, 0.34, 15, 14, 1, true), beamMat('#ff4f86', {a: 0.34})); wall.position.set(0, 7.5, 0); const sheet = new T.Mesh(new T.PlaneGeometry(14, 9), beamMat('#ff3f7a', {a: 0.26, bands: 22, sheet: true})); sheet.rotation.y = Math.PI / 2; sheet.position.set(0, 4.5, -2.5); const h = halo('#ff4f86', 6); h.position.set(-0.3, 1.9, -1); g.add(f.root, wall, sheet, h);
  g.userData.show = (r, now) => { f.J.swirl.quaternion.setFromAxisAngle(AXIS, now * 1.6); f.flash.w = r.hit > 0.15 ? 0.5 : 0; h.scale.setScalar(5 + Math.sin(now * 3) * 0.5); }; return g;
}
const SEA_COLOURS = {deep: ['#0c5680', '#2a4a78', '#08466a'], sky: ['#228fbc', '#8a6aa8', '#2a7a9e'], tint: ['#cffcff', '#f0d8f4', '#bfeaff']}; // at low tide, at dusk and at high tide

const MOON_SEA = {...SEA_COLOURS, deep: ['#0a6076', ...SEA_COLOURS.deep.slice(1)], sky: ['#2f9fb4', ...SEA_COLOURS.sky.slice(1)]};

// Lit fronts follow construction and disappear with the building.
const fronts = new Set(['hall','home-a','home-b','builder-hut','armourer','bowmaker','workshop','gate-wall','archer-tower']);
if (FINE) {
  shared.uPortA = {value: new T.Vector4().setScalar(1e4)};
  shared.uPortB = {value: new T.Vector4().setScalar(1e4)};
}

export function createLevel(o) {
  const windows = new Set();
  let inBay = false, sideView = 1;
  const previousLight = new T.Vector3();
  let descent = 0;
  const {scene, camera, renderer, screen, W, focus, crowd, halo, beamMat, seen, behindRoad, sky3, mixed} = o; toneFirst(); hangDoor(); const gate3 = makeExit(scene, halo); let golem = null, wheel = null;
  // Compress the existing cloud field into small streaks high over the
  // lagoon. Return to the original sampling and gradient at the blue hour.
  const sky = sky3.mesh.material;
  const setting = shared.uSetting = sky3.u.daySunGlow;
  sky.uniforms.uSolar = solar;
  W.canal.mesh.material.uniforms.uSetting = setting;
  sky.fragmentShader = 'uniform vec4 uSolar;\n' + sky.fragmentShader
    .replace('float y=max(q.y,0.);', 'float y=max(q.y,0.)*(1.+.90*uSolar.w);')
    .replace('smoothstep(0.,.2,y)', 'smoothstep(0.,.2+.22*uSolar.w,y)')
    // Keep the sea colour overhead. The rose strip follows the horizon
    // while the existing cloud field picks up copper on its sunlit edges.
    .replace('c+=sunC*(pow(s,6.)', `
      if(daySunGlow.a>0.){
        float h=q.y+.017*q.x;
        vec3 band=mix(vec3(1.04,.278,.072),vec3(.50,.112,.156),smoothstep(.012,.115,h));
        band=mix(band,vec3(.011,.081,.127),smoothstep(.085,.225,h));
        c=mix(c*(1.-.65*daySunGlow.a),band,daySunGlow.a*.98);
      }
      c+=sunC*(pow(s,6.)`)
    .replace('c=mix(c,cc,k*', `
      cc=mix(cc,daySunGlow.rgb*(.33+.68*s+.52*(1.-k)),daySunGlow.a);
      c=mix(c,cc,k*`)
    .replace('float f=fb(p+', 'if(uSolar.w>.5)p=q.xy*vec2(6.6,32.)+vec2(.008*t,2.1);float f=fb(p+')
    .replace('smoothstep(.50,.80,f)', 'smoothstep(.50+.126*uSolar.w,.80+.012*uSolar.w,f)*(1.-.49*uSolar.w)*smoothstep(0.,.37,abs(uSolar.w-.5))');
  // Both screen curves end in sRGB. Roll their brightest channel gently
  // towards 228 together with the other two, preserving colour and folds.
  // Only the projected sun gets the full range. No extra pass or samples.
  const direction = new T.Vector3();
  const prepare = screen.last.onBeforeCompile;
  screen.last.uniforms.uSolar = solar;
  screen.last.uniforms.uTideTone = tideTone;
  screen.last.uniforms.uSetting = setting;
  screen.last.onBeforeCompile = function(shader, renderer) {
    prepare.call(this, shader, renderer);
    shader.fragmentShader = 'uniform vec4 uSolar,uTideTone,uSetting;\n' + shader.fragmentShader.replace('void main()', 'void harbour()') + `
      void main(){
        harbour();
        vec3 c=gl_FragColor.rgb;
        float peak=max(c.r,max(c.g,c.b));
        // Moonlit timber falls back between lamps. Preserve the bright
        // glass, stars and their reflections at the top of the curve.
        if(uTideTone.y>0.){
          float warm=smoothstep(.025,.25,c.r-c.b);
          float lamp=smoothstep(.72,.99,peak)*warm;
          vec3 tone=1.-vec3(.075,.054,.04)-warm*vec3(.04,.116,.106);
          gl_FragColor.rgb=mix(c,c*mix(tone,vec3(.99,1.08,.98),lamp)+vec3(.072)*smoothstep(.78,.93,min(c.r,c.b)),uTideTone.y);
        }
        if(uTideTone.w>0.){
          float deep=smoothstep(.072,.24,c.b-c.r)*(1.-smoothstep(.42,.83,peak));
          gl_FragColor.rgb*=1.-uTideTone.w*deep*vec3(.52,.22,.07);
        }
        if(uSolar.w<=0.)return;
        c=gl_FragColor.rgb;
        // Sky bounce in the deepest recesses, tapering off before the
        // bright linen and lamps. Preserve true black at contact edges.
        float bounce=smoothstep(.0,.08,peak)*(1.-smoothstep(.20,.59,peak));
        // Temper bright paint and reflected sky without losing the darkest grain.
        gl_FragColor.rgb=mix(c, .988*mix(c,vec3(dot(c,vec3(.21,.72,.07))),.05),uSolar.w);
        gl_FragColor.rgb+=uSolar.w*bounce*.011;
        // Let turquoise through the daylight curve in the coral forest.
        gl_FragColor.r*=1.-.89*uTideTone.x*smoothstep(.04,.24,min(c.g,c.b)-c.r)*(1.-smoothstep(.53,.73,peak));
        // Keep the shaded folds distinct against the sunlit boards.
        // Taper both ends so the curve never clips fabric or lamp glass.
        if(uSetting.a>0.){
          float l=dot(c,vec3(.21,.72,.07));
          float contrast=smoothstep(.15,.55,l)-.42;
          gl_FragColor.rgb*=1.+uSetting.a*contrast*.34*(1.-smoothstep(.59,.93,peak));
        }
        if(peak>.81){
          vec2 offset=(v-uSolar.xy)*vec2(uSolar.z,1.);
          float r2=dot(offset,offset);
          float land=smoothstep(.0027,.0034,r2);
          // Keep the low disc coloured through the highlight roll-off.
          // Only the bright face qualifies, leaving silhouettes intact.
          float face=1.-smoothstep(.00162,.00204,r2);
          land=mix(land,1.-face,uSetting.a);
          float excess=peak-.81;
          // Retain a little extra amber in glass as the stalls darken.
          float amber=uSetting.a*smoothstep(.15,.43,c.r-c.b);
          gl_FragColor.rgb*=1.-uSolar.w*land*(1.-.61*amber)*excess*excess/(peak*(.115+excess));
          gl_FragColor.rgb+=uSolar.w*(1.-land)*smoothstep(.89,.97,peak)*vec3(.033,.023,.009);
          gl_FragColor.gb*=1.-face*smoothstep(.87,.94,peak)*uSetting.a*vec2(.73,.71)*(1.-uSetting.gb);
        }
      }`;
  };
  scene.environmentIntensity = 0.8; W.mirror = (r, c) => mirrorWild(golem?.wild, r, scene, c) || W.canal.mesh.visible && W.canal.mirror(r, scene, c);
  const quills = crowd(() => { const g = new T.Group(); g.add(model('ink'), halo('#8a5cff', 1.9)); return g; }, 12); // the ink that the Kraken spits
  const portals = crowd(() => rift(o), 2);
  const wake = () => { const g = kraken(); g.glow = halo('#4dffa0', 5); g.root.add(g.glow); scene.add(g.root); if (wildReady()) { g.wild = makeWild(W.canal); prepareChange(g); scene.add(g.wild.root); renderer.compileAsync(g.wild.root, camera, scene).catch(() => {}); } return g; };
  return {
    late: W.tracks && (dt => W.tracks(dt, o.actors)),
    staged() {
      direction.copy(sky3.u.sunD.value).transformDirection(camera.matrixWorldInverse);
      const visible = direction.z < -.2;
      if (visible) direction.applyMatrix4(camera.projectionMatrix);
      solar.value.set(visible ? .5 + .5 * direction.x : -2, .5 + .5 * direction.y, camera.aspect, solar.value.w);
    },
    rifts(list) { portals(list, (m, r) => { m.position.set(X(r.x) + (r.hit > 0 ? Math.sin(now * 80) * 0.08 : 0), Y(floorAt(r.x)), 0); m.userData.show(r, o.still ? 0 : now); }); return true; },
    boss(dt) {
      const b = boss, near = seen(b.x, 62) && !(b.mode === 'fallen' && (gate?.open || b.crumble <= 0.02)); if (near && !golem && have('kraken-arm')) golem = wake();
      if (golem) { golem.root.visible = near; if (golem.wild) golem.wild.root.visible = near; }
      if (near && golem) for (const f of golem.parts) behindRoad(f.behind.value);
      if (golem?.wild) change(golem, near ? b : null, now, dt, behindRoad, poseWild);
      if (near && golem) {
        const wild = golem.wild && b.phase > 1;
        if (!wild) poseKraken(golem, b, now, dt);
        const e = eyeOf(); golem.glow.visible = b.open > 0.5 && b.shut <= 0 && !wild; golem.glow.position.set(X(e.x) + 1, Y(e.y), -5); golem.glow.scale.setScalar(13 + Math.sin(now * 9) * 0.8);
      }
      showExit(gate3, golem?.wild, b, gate, LOW, near, seen);
    },
    lit(one) { if (golem) for (const f of [...golem.parts, ...golem.wild?.parts || []]) if (f.root.visible && f.root.parent.visible) {
      // The arms lie along their bones, so light them from the body’s position.
      one({root: {visible: true, position: MIDDLE.set(X(boss.x), 2, 0)}, lit: f.lit}, 0, 9);
      // The fill for small figures flattens the folds of the much larger mantle.
      // one() resets these uniforms for every view, including the mirror.
      if (FINE) {
        f.look.U.uFill.value -= .116 * shared.uFine.value;
        f.look.U.uRim.value *= 1 - .34 * shared.uFine.value;
      }
    } },
    glow(add) {
      const w = golem?.wake;
      if (boss.mode === 'roam' && w?.glint) add(w.at.x - w.sweep * 153, Y(SEA) + .55, 1, '#32ff91', 4 * w.glint);
      if (boss.mode !== 'fallen' && awake() && boss.shut <= 0) {
      const lens = boss.molt && golem?.wild?.change.eye;
      add(lens ? lens.x * 20 : eyeOf().x, lens ? lens.y : Y(eyeOf().y), 1.2, boss.phase === 2 ? '#ffc579' : '#4dffa0', 1.3);
    } if (quay.end > 0) for (let i = 1; i < 6; i++) add(quay.end - i * 160 + 80, -0.8, 2.6, '#ffc27a', 0.55); }, // lanterns under the edge of the quay
    dressed(slot, level) {
      if (FINE && fronts.has(slot.kind)) windows.add(slot);
      if (slot.kind !== 'hall') return;
      wheel = vane(level); if (wheel) slot.model.add(wheel);
    },
    things(dt, now) { if (wheel) wheel.rotation.z = -now * 0.7; quills(rocks.filter(r => r.ink && seen(r.x)), (m, r) => { m.position.set(X(r.x), Y(r.y), 0); m.children[0].rotation.set(now * 5, now * 7, 0); const q = 1 + 0.14 * Math.sin(now * 16 + r.goal); m.children[0].scale.set(q, 2 - q, q); }); },
    water(dt) { if (state === 'ending' && ending < 1.2) screen.last.uniforms.white.value = ending / 1.2; /* into the light of the gate */ W.tide(dt, focus.x, now); W.wet(dt, focus.x); },
    near: () => boss.molt ? null : {x0: boss.x - 150, x1: boss.x + 150, y0: boss.y - (boss.phase === 3 ? 310 : 250), y1: boss.y}, // on a phone: up to the pearls on its crown
    // The eye stands a little lower and further back than on the other floors: the sea floor lies deep below the quay.
    view(at, eye, dt, snap) {
      // Keep the horizon in view above the high ledges at low tide.
      sideView = 1 - smooth(0, 1, eye.close);
      const fighting = awake() || gate;
      inBay = !!fighting && (snap || inBay);
      const far = eye.far;
      const lift = 0; // the same picture as at night: the sun keeps to the sky that is there
      const cy = at.cy - (lerp(1.5, 1.3, far) - (camera.aspect < 1.6 ? .55 * (1 - far) : 0)) * sideView;
      return frame({...at, cy: cy + .57 * lift, high: at.high - lift, dist: at.dist * lerp(1, lerp(24.5 / 21.5, 35 / 34, far), sideView)}, boss);
    },
    // Up the stairs: a last look over the bay from above.
    leave(camera, t) { const k = smooth(1.2, 6.5, t), x = X(gate?.x ?? p.x) + 6; camera.fov = 46; camera.position.set(x - 14 + t * 0.35, lerp(4, 7, k), lerp(23, 26, k)); camera.lookAt(x - 7 + t * 0.2, lerp(5, 8, k), -30); camera.updateProjectionMatrix(); focus.set(x, 6, 0); screen.last.uniforms.white.value = 1 - smooth(1.2, 2.4, t); },
    hour(n) {
      // The fight uses the low western moon and blue-hour light of the
      // original bay. The core's fight fade goes both ways when Sella flees.
      bayMoon = descent = 0;
      setting.value.set(1,1,1,0);
      if (clock.turn != null || clock.bloody) return;
      // Recover the smoothed solar phase from the key light. The clock
      // can skip to dusk while the visible sun is still crossing the sky.
      const side = .5 * n.light.x / (.88 * n.light.z);
      const k = Math.acos(Math.max(-1, Math.min(1, side))) / Math.PI;
      if (clock.part !== 'night' && k > .80 && !inBay) {
        // The glow lingers a little after the disc drops behind the quay.
        const warmth = smooth(.80,.88,k) * (1 - smooth(.50,1,clock.light));
        descent = .645 * smooth(.80,1,k);
        const gold = daySunColor(k, sky3.u.daySunColor.value);
        setting.value.set(gold.x/3.2, (gold.y/2.98)**1.55, (gold.z/2.53)**1.3, warmth);
        // Direct light warms the west-facing edges. Keep the sky fill cool.
        n.sun.r += .21*warmth;
        n.sun.g *= 1 - .16*warmth;
        n.sun.b *= 1 - .55*warmth;
        n.hemi[0].r *= 1 - .18*warmth;
        n.hemi[0].g *= 1 - .06*warmth;
      }
      const nightFight = (awake() || gate) && clock.part === 'night' && clock.light < 1.35;
      if (inBay || nightFight || (n.night > 0 && clock.light <= 1 && clock.part !== 'night')) {
        bayMoon = inBay ? 1 : nightFight ? 1 - smooth(1, 1.35, clock.light) : smooth(0, .42, n.night);
        previousLight.copy(n.light);
        const wide = .86 * Math.atan(Math.tan(17 * Math.PI / 180) * Math.min(2.4, camera.aspect));
        const path = {sun: .93, wide};
        // The reef used to blend from cool low-tide moonlight to dusk
        // while the Kraken woke. Keep that palette independent of the sun.
        const ebb = bayMoon * (1 - clamp01(clock.light));
        const weight = 1 + ebb * .45 / .55;
        sky3.hour({dusk: 1, mood: {bay: ebb, deep: air.deep * weight, nest: air.nest * weight}, path});
        n.light.lerp(previousLight, 1 - bayMoon).normalize();
        n.dir.y -= .35 * (1 - bayMoon);
        n.dir.normalize();
      }
    },
    sky(n, L) {
      L = lerp(L, 1, bayMoon);
      sky3.u.night.value = Math.max(bayMoon, smooth(1, 1.4, L));
      // Raise the day arc above the roofs. Sink both ends below the horizon
      // before the shared path switches sides, including on the plain sky.
      if (clock.turn == null && !clock.bloody && !bayMoon && L < 1.4) {
        const disc = n.dir;
        const set = lerp(descent, 1, smooth(.65, 1, L));
        // Space equal hours evenly across the side view. Preserve the full
        // angular sweep when looking down the road from behind Sella.
        const half = Math.tan(17 * Math.PI / 180) * Math.min(2.4, camera.aspect);
        const wide = .86 * Math.atan(half);
        const side = Math.atan2(disc.x, -disc.z) / wide;
        let x = 1 - 2 * Math.acos(Math.max(-1, Math.min(1, side))) / Math.PI;
        // In the west it slows down in the open sky between the flag and the great roof.
        const west = smooth(.55, .86, -x);
        x += .17 * west;
        const height = .182 - .012 * x * x + .035 * west;
        const arc = sideView * (1 - smooth(1, 1.4, L));
        disc.x = lerp(disc.x, -.78 * x * half * disc.z, arc);
        disc.y = lerp(disc.y, -disc.z * lerp(height, -.11, set), arc);
        disc.normalize();
      }
      shared.uNight.value = .75 + .25 * clamp01(L - 1) - .045 * (1 - smooth(.65, 1, L));
      // The sky probe updates in steps. At low tide let the continuous
      // hemisphere light carry more of the fill between those updates.
      const daylight = solar.value.w = 1 - smooth(.65, 1, L);
      const wall = golem?.wild?.wall;
      const ocean = wall?.mesh.visible ? smooth(0, 25, wall.uniforms.rise.value) * wall.uniforms.thin.value : 0;
      const red = clamp01(n.red || 0);
      const moon = smooth(.75,1.3,L) * (1 - red) * (1 - bayMoon);
      const forest = daylight * air.deep;
      tideTone.value.set(forest,moon,red,ocean);
      const u = sky3.u;
      if (forest > 0) {
        u.top.value.lerp(reefSky[0],forest);
        u.mid.value.lerp(reefSky[1],forest);
        u.low.value.lerp(reefSky[2],forest);
        u.cloud.value.multiplyScalar(1 - .78*forest);
        // Keep a bright patch of sky behind the passing reef creatures.
        u.sunC.value.multiplyScalar(1 + 6.2*forest);
      }
      if (moon > 0) {
        const late = smooth(1.48,2,L);
        u.mid.value.g *= 1 - (.25 - .18*late)*moon;
        u.low.value.g *= 1 - (.32 - .04*late)*moon;
        u.low.value.r *= 1 - .53*late*moon;
        u.sunC.value.multiplyScalar(1 - .53*moon);
      }
      const sunset = setting.value;
      u.sunC.value.g *= lerp(1, sunset.y, sunset.w);
      u.sunC.value.b *= lerp(1, sunset.z, sunset.w);
      const ebb = (1 - smooth(.82, 1, L)) * smooth(0, .62, clock.light);
      scene.environmentIntensity *= 1 - .84 * ebb;
      sky3.u.sunC.value.multiplyScalar(1 - (FINE ? .55 : .83) * daylight);
      ['near', 'far'].forEach((side, i) => { scene.fog[side] = KEYS.reduce((v, k) => lerp(v, MIST[k][i], air[k]), OPEN[i]); });
      W.around(camera, n, sky3.u, clamp01((focus.x - LAND.from) / (LAND.to - LAND.from)));
      const seaColours = inBay ? MOON_SEA : SEA_COLOURS;
      for (const k in seaColours) mixed(W.canal.uniforms[k].value, seaColours[k], inBay ? clock.light : L);
      if (FINE) {
        const reef = shared.uFine.value * air.deep * (1 - clamp01(L)) * (1 - shared.uBlood.value);
        const sea = W.canal.uniforms.deep.value;
        sea.g *= 1 + 1.06 * reef;
        sea.b *= 1 + .94 * reef;
        W.canal.uniforms.tint.value.r *= 1 - .63 * reef;
      }
    },
    lamps(all) {
      if (FINE) {
        shared.uLocal.value.x = lerp(shared.uLocal.value.x, smooth(.45, 1, clock.light), bayMoon);
        shared.uLocal.value.y *= 1 - bayMoon;
        const a = shared.uPortA.value.setScalar(1e4), b = shared.uPortB.value.setScalar(1e4);
        const x = [];
        for (const slot of windows) if (slot.m.visible && typeof slot.level === 'number') x.push(slot.m.position.x);
        x.sort((l, r) => Math.abs(l - focus.x) - Math.abs(r - focus.x));
        for (let i = 0; i < Math.min(8, x.length); i++) (i < 4 ? a : b).setComponent(i % 4, x[i]);
      }
      // Narrow the overlap of the lantern pools on the planks.
      const tone = tideTone.value;
      if (tone.y + tone.z > 0) for (const lamp of all) {
        if (lamp[1] > 0 && lamp[2] < 0) lamp[5] *= 1 - .35*tone.y - .16*tone.z;
      }
      W.canal.glow(all.slice(0, 8).map(l => ({x: l[0], y: l[1], z: l[2], colour: l[3], strength: l[4] * 0.9})));
    },
    sharp(level) { W.canal.setQuality(['high', 'medium', 'medium', 'low'][level] || 'low'); },
    get golem() { return golem; },
  };
}
