// What only level 1 has in its picture: the Wintering House with its three seasons, the glass dome round it, the port and the zeppelin at the end, and the opening shot.
// core/view/view.js calls createLevel once and then these functions for every picture. A level leaves out what it doesn't need.
import {sleeping, snowCaps} from './waking.js';
import * as T from 'three';
import {S, X, smooth} from './kit.js';
import {shared} from './mat.js';
import {townLight, gateLight} from './areas.js';
import {M, have, still as model, figure} from './models.js';
import {gatekeeper, poseGate, brokenArm, dropArm} from './boss.js';
import {makeGlobe, seasonAt, weather, MODELS as GLOBE_MODELS} from './globe.js';
import {change as changeBoss} from './bosschange.js';
import {LIGHT} from './ending/film.js';
import {createEnding, FILES as ENDING_FILES} from './ending.js';
export * as MATE from './mate.js'; // the musician to free here (people/mate.glb)
export {createOpening} from '../opening/opening.js';

export const PROGRAMS = true; // there is a list of what this level draws with (programs.json, tools/programs.js)
export const SOON = ['boss', 'boss-rock'], LATER = ['boss-spring', 'boss-autumn', ...GLOBE_MODELS, ...ENDING_FILES], DRAWN = ['boss']; // models: loaded with the town, and after everything else. DRAWN: which of SOON get the drawn look
export const mood = (mood, x) => { [mood.spring, mood.autumn] = seasonAt(shared.uGlobe.value, x); mood.winter *= 1 - Math.min(1, mood.spring + mood.autumn); }; // the seasons under the dome colour the light
export const warm = () => weather.warm || 0; // how far the snow has melted, 0 to 1
export function createLevel(o) {
  const {scene, camera, renderer, screen, W, focus, land, still, crowd, halo, flame, seen, behindRoad, quality3} = o; // o.fresh: the first picture after a jump
  shared.uPlain ||= {value: 0};
  // Match the town's sky and key without changing the seasonal gardens or arena.
  const u = o.sky3.u, light = townLight.value, colour = new T.Color();
  // Keep the light around the moon local so the castle reads against blue sky.
  const sky = o.sky3.mesh.material;
  sky.uniforms.townLight = townLight;
  // The flight's second shot looks down from the climbing zeppelin, past the end of the land: haze lies there, in the colour of the far hills, not the lower sky and the feet of the mountains.
  const landHaze = sky.uniforms.landHaze = {value: new T.Color()}, fromAbove = sky.uniforms.fromAbove = {value: 0};
  sky.fragmentShader = 'uniform vec2 townLight;uniform vec3 landHaze;uniform float fromAbove;\n' + sky.fragmentShader
    .replace('gl_FragColor=vec4(c,1.);', 'if(flat_<.5)c=mix(c,landHaze,fromAbove*smoothstep(.01,-.05,q.y));gl_FragColor=vec4(c,1.);')
    .replace('pow(s,600.)*.5', 'pow(s,600.)*(.5-.3*townLight.y)')
    .replace('vec3(.11,.23,.48)', 'vec3(.11,.23,.48)*(1.-.94*townLight.y)')
    .replace('smoothstep(.35,.05,length(o))', 'smoothstep(.35+.11*townLight.y,.05,length(o))')
    // The evening disc grades from gold to orange, and its glow fades wide into the sky.
    .replace('halo*=halo*halo;', `halo*=halo*halo;
      float setting=smoothstep(.08,.6,daySunGlow.a);
      halo=mix(halo,.70/(1.+r2*70.)*(1.-smoothstep(.0,.55,r2)),setting);`)
    .replace('daySunColor,face);', `daySunColor*mix(vec3(1.),mix(vec3(.74,.40,.6),vec3(.80,.92,1.6),smoothstep(-.032,.032,delta.y)),setting),face);`);
  // Above the clouds: the plain film curve, on phones too, and the castle's haze in the colour of the painted sky.
  const AIR = LIGHT.map(l => ({fog: new T.Color(l.fog), sun: new T.Color(l.sun)}));
  const blend = (to, h, k) => { const [a, b, c] = AIR; return to.setRGB(a[k].r * h.x + b[k].r * h.y + c[k].r * h.z, a[k].g * h.x + b[k].g * h.y + c[k].g * h.z, a[k].b * h.x + b[k].b * h.y + c[k].b * h.z); };
  function aloft(n, h) { // the lights of film.js shine there; the level's own sun only gives leaves and edges their colour
    light.set(0, 0); shared.uFine.value = 0; n.exposure = 1; n.power = 0; n.strength = .9 * h.x + .8 * h.y + .5 * h.z;
    blend(n.sun, h, 'sun'); blend(n.fog, h, 'fog'); u.mid.value.copy(n.fog);
  }
  const EAST = new T.Vector3(.82, .34, .5);
  function townHour(n) {
    if (end3?.aloft) return aloft(n, end3.aloft);
    if (shared.airborne) { // the opening, over the sea of clouds (ending/clouds.js): the castle stands in the last warm light
      const on = shared.airborne, k = on * shared.sunrise; shared.uFine.value *= 1 - on; n.light.lerp(EAST, on).normalize(); /* from where the sun will stand: the change from moon to sun doesn't show on the castle */ n.exposure += (1 - n.exposure) * k; n.strength += (2.1 - n.strength) * k; n.power += (1.7 - n.power) * k;
      n.sun.lerp(colour.set('#ffc09a'), k); n.hemi[0].lerp(colour.set('#9aa4ea'), k); n.hemi[1].lerp(colour.set('#8d78ac'), k);
    }
    const town = 1 - smooth(20, 52, Math.abs(focus.x));
    const open = 1 - smooth(90, 146, focus.x);
    const sun = u.daySun.value;
    const day = town * sun.z * (1 - smooth(.08, .73, clock.light));
    const moon = open * smooth(.18, .98, n.night) * (.18 + .82 * town);
    light.set(day, moon);
    // A low side light on stone, with cool skylight in the cast shadows. The
    // whole road has it: shadows may not turn while somebody walks.
    const side = sun.z * (1 - smooth(.08, .73, clock.light));
    if (side > 0) {
      n.light.z -= .21 * side;
      n.light.y -= .065 * side;
      n.light.normalize();
    }
    if (day > 0) {
      n.sun.lerp(colour.set('#ffe0c0'), day);
      n.hemi[0].lerp(colour.set('#ebdfdd'), day);
      n.power *= 1 - .053 * day;
      n.exposure *= 1 - .128 * day;
      n.fog.lerp(colour.set('#93a79c'), day);
      u.mid.value.lerp(colour.set('#8dc2fc'), day);
      u.top.value.lerp(colour.set('#3667b2'), day);
      u.sunC.value.multiplyScalar(1 - .53 * day);
    }
    // Broad daylight, gone before the sun turns gold: more light on stone, road and lawn while the sun stands near the side of the picture, little at noon.
    const aside = Math.abs(sun.x) / (Math.tan(17 * Math.PI / 180) * Math.min(2.4, camera.aspect));
    const plain = shared.uPlain.value = day * (1 - smooth(0, .48, clock.light)), low = plain * (.2 + .8 * smooth(.35, .8, aside));
    if (plain > 0) {
      n.strength *= 1 + 1.35 * low;
      n.power *= 1 + .35 * low;
      n.sun.lerp(colour.set('#ffe2ca'), plain);
      n.hemi[0].lerp(colour.set('#ece0dc'), .8 * plain);
      n.hemi[1].lerp(colour.set('#a89a84'), .8 * plain);
    }
    if (moon > 0) {
      n.exposure *= 1 - .109 * moon;
      n.fog.lerp(colour.set('#123673'), moon);
      n.hemi[0].lerp(colour.set('#548bdb'), moon);
      n.hemi[1].lerp(colour.set('#253771'), moon);
      u.mid.value.lerp(colour.set('#0b4983'), moon);
      u.top.value.lerp(colour.set('#032555'), moon);
      u.cloud.value.lerp(colour.set('#1e3965'), moon);
    }
  }
  const SEASONS = ['', 'boss', 'boss-spring', 'boss-autumn'], golems = {}; let globe3 = null, end3 = null; // the boss has another body in each season (rules/globe.js)
  let golem = null, arm3 = null, stump = null;
  // Snow lies against the house while it sleeps, and slides down when it stands up.
  const snow = new T.MeshStandardMaterial({color: '#e6eff8', roughness: 1, envMapIntensity: 0.7});
  const caps = snowCaps(scene, snow);
  const snow3 = new T.Group(), bank = new T.SphereGeometry(1, 22, 10, 0, Math.PI * 2, 0, Math.PI / 2);
  for (const [dx, z, w, h, d] of [
    [-6.6, 1.2, 3.2, 1.5, 2], [-3.4, 2.7, 3.6, .95, 1.5], [.6, 3, 3.4, .6, 1.4], [4, 2.6, 3.4, 1.05, 1.6],
    [7, 1, 3, 1.7, 2.1], [-8.4, -1, 2.6, .8, 2], [9, -.6, 2.6, .9, 2]
  ]) {
    const q = new T.Mesh(bank, snow);
    q.position.set(dx, -.05, z); q.scale.set(w, h, d); q.userData.h = h; q.userData.x = dx;
    q.receiveShadow = true; snow3.add(q);
  }
  snow3.visible = false;
  scene.add(snow3);
  function drifts(k, x) {
    snow3.visible = k > 0;
    if (!snow3.visible) return;
    snow3.position.set(x, 0, -1.2);
    for (const q of snow3.children) {
      const {x: dx, h} = q.userData;
      q.scale.y = h * k;
      q.position.x = dx * (1 + .58 * (1 - k));
      q.position.y = -.05 + 1.18 * k * (1 - k);
    }
  }
  function showBoss(dt) {
    const b = boss, near = seen(b.x, 60) && !(b.mode === 'fallen' && !b.crumble); const turn3 = turning() && globe.morph > 0 && globe.morph < 1, now3 = turn3 ? globe.to : season(), body = have(SEASONS[now3]) ? SEASONS[now3] : 'boss', made = name => golems[name] ||= (() => { const g = gatekeeper(name); scene.add(g.root); return g; })(); if (near && have(body)) golem = made(body);
    caps.visible = false;
    if (!near) drifts(0);
    if (!near || body !== 'boss') golems.boss?.shutters(1, 1);
    const old = turn3 && near && have(SEASONS[globe.from]) && SEASONS[globe.from] !== body ? made(SEASONS[globe.from]) : null; for (const k in golems) golems[k].root.visible = near && (golems[k] === golem || golems[k] === old);
    const wake = near && golem && sleeping(b);
    if (wake) changeBoss(null, golem, 1); // clear an interrupted season before folding the lids
    if (near && golem) for (let i = old ? 0 : 1; i < 2; i++) {
      const g = i ? golem : old;
      g.lod(old ? 0 : Math.min(1, quality3.coarse));
      const sh = !wake && (b.mode === 'roar' || b.onTop > TUNE.boss.topTime - 0.9) ? Math.sin(now * 60) * 0.1 : 0;
      g.root.position.set(X(b.x) + sh, b.fly * S, 0);
      behindRoad(g.behind.value);
      poseGate(g, {...bossMove, wake, fists: b.fists, dip: b.dip, ridden: !!p.on?.boss, arm: b.arm || !!old, step: b.step,
        walking: b.slammed <= 0 && b.mode === 'idle', closed: b.shut > 0 && !(b.open > 0) || !awake(), roar: b.mode === 'roar', time: now}, dt);
      g.flash.w = b.flash > 0 ? 0.5 : 0;
      g.sleep.value.set(wake?.asleep ? wake.coat : 0, 1);
      if (wake) caps.draw(g, wake);
      drifts(wake?.bank || 0, X(b.x));
    }
    if (!wake && b.mode !== 'fallen') changeBoss(old, golem, old ? globe.morph : 1); // the old body goes and the new one comes, piece by piece
    if (golem) { // what the fight did to it
      { const hurt = b.mode === 'fallen' ? 0 : old ? 0 : turning() && !(globe.morph > 0) ? 0.6 : 0.6 * Math.min(1, b.hits / TUNE.boss.hitsPerPhase); golem.hurt.value = o.fresh ? hurt : golem.hurt.value + (hurt - golem.hurt.value) * (1 - Math.exp(-dt * 5)); } // each new body begins whole
      if (!b.arm && !arm3 && golem === golems.boss) { arm3 = brokenArm(); scene.add(arm3.root); stump = new T.Group(); stump.add(flame(), flame(), halo('#ff7a30', 5)); stump.children[1].position.set(0.5, 0.6, -0.4); golem.root.add(stump); }
      if (arm3) { if (b.arm) arm3.age = 0; arm3.root.visible = !b.arm && golem === golems.boss && Math.abs(X(b.lostAt) - focus.x) < 60 && !(b.mode === 'fallen' && !b.crumble); arm3.hurt.value = golem.hurt.value; if (!b.arm) dropArm(arm3, dt); arm3.root.position.set(X(b.lostAt), 0, -1.3); stump.visible = !b.arm; const hot = b.mode === 'fireWarn' ? 4.2 : 2.3; stump.position.set(5.6, 6.6 - hot * 0.35 - b.dip * 0.05, 0.6).add(golem.stump); stump.children[0].scale.setScalar(hot); stump.children[1].scale.setScalar(hot * 0.7); stump.children[2].scale.setScalar(hot * 3 + Math.sin(now * 9) * 0.4); }
    }
  }
  const dome = () => globe3 ||= makeGlobe(scene, {shared, have, model, crowd, halo, flame});
  return {
    hour: townHour,
    late: W.tracks && (dt => W.tracks(dt, o.actors)),
    sky(n) {
      const down = !!end3?.below; fromAbove.value = down ? 1 : 0; landHaze.value.copy(n.fog); if (W.farMats[0].visible === down) for (const m of W.farMats) m.visible = !down;
      const h = end3?.aloft; W.castle.userData.cosy.value = h ? h.y + h.z : .8 * (shared.airborne || 0); if (shared.airborne) shared.uNight.value *= 1 - .45 * shared.airborne; if (h) { shared.uNight.value = .3 * h.y + .5 * h.z; scene.environmentIntensity = .7 * h.x + .5 * h.y + 1.1 * h.z; return; } // windows glow warm, not white
      const night = light.y *= 1 - .85 * (n.red || 0);
      gateLight.value.set(smooth(.6, 1.3, clock.light), n.red || 0);
      scene.environmentIntensity *= 1 - .20 * light.x;
      if (light.x > 0) {
        const w = W.water.material.uniforms;
        w.deep.value.lerp(colour.set('#525f65'), .42 * light.x);
        w.shallow.value.lerp(colour.set('#88977f'), .46 * light.x);
      }
      // Do not tint the reflection probe with the last gold in the sky.
      const sun = u.daySun.value;
      if (W.sunPath) W.sunPath.value = (1 - smooth(52, 100, focus.x)) * (1 - smooth(.55, 1.15, n.night + clock.light * .5));
      if (sun.z > 0 && sun.x < 0) {
        // Follow the eased disc, even when the clock switches phase. Its
        // halo reaches .27 at 85% of the crossing. Cool as it sinks.
        const west = sun.z * smooth(.27, .72, u.daySunGlow.value.w)
          * smooth(-.08, .15, sun.y) * (1 - smooth(86, 145, focus.x));
        u.mid.value.lerp(colour.set('#e29184'), .45 * west);
        u.low.value.lerp(colour.set('#ffa461'), .62 * west);
      }
      if (night > 0) {
        o.sky.color.lerp(colour.set('#659adf'), night);
        u.sunC.value.lerp(colour.set('#74ceff'), night);
      }
    },
    lamps(all) {
      const night = light.y;
      if (night > 0) for (const lamp of all) {
        lamp[4] *= 1 - .38 * night;
        lamp[5] *= 1 - .50 * night;
      }
    },
    boss: showBoss,
    things(dt, now) { dome().update(dt, now, o.fresh); },
    glow(add) { if (boss.mode !== 'fallen' && awake() && !houseRising(boss) && boss.shut <= 0) add(boss.x + GOLEM.coreX, 12, 0.6, '#ffb84d', 1); }, // its open heart lights the road
    lit(one) { one(golem, 5, 9); for (const k in golems) if (golems[k] !== golem && golems[k].root.visible) one(golems[k], 5, 9); one(arm3, 2, 9); if (globe) for (const f of globe3?.figures || []) one(f, 0.8, 2); },
    near: () => turning() ? null : {x0: boss.x - 190, x1: boss.x + 190, y0: boss.y - [270, 284, 300][boss.phase - 1], y1: GROUND_Y}, // on a phone: up to its forehead, with both fists; in part 3 it rises before a blow, and at 272 its eyes went out of the picture
    eye: () => ({about: !turning() ? 0 : globe.to === 2 && !(globe.morph > 0) ? 1 : 0.42, tall: awake() ? [0, 0, 0.35, 1][season()] : 0}), // the whole dome while it grows
    // the port and the zeppelin (ending.js), made when the last part of the fight begins
    ahead(hero, crew) { // before the game begins: the bodies of the other seasons, the port and the zeppelin
      for (const n of SEASONS) if (n && have(n) && !golems[n]) { const g = golems[n] = gatekeeper(n); g.root.visible = false; scene.add(g.root); }
      if (have('globe')) dome().ready(); end3 ||= createEnding({scene, W, screen, camera, renderer, shared, focus, land, still, figure, M, have}); return end3?.ahead(hero, crew);
    },
    end(dt, now, hero) { end3 ||= gate || season() === 3 ? createEnding({scene, W, screen, camera, renderer, shared, focus, land, still, figure, M, have}) : null; end3?.show(dt, now, {golem, hero}); },
    film: () => end3?.film, small: () => end3?.small, more: () => end3?.more || 0, sella: (...a) => end3.sella(...a), look: c => end3.look(c), crew: (...a) => end3?.crew(...a), guest: m => end3?.guest(m),
    get ending() { return end3; }, get golems() { return golems; }, get golem() { return golem; },
  };
}
