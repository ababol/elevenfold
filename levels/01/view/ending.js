// The end of level 1: the fallen boss turns into a port, a zeppelin comes down from the castle and flies Sella up to its first floor (rules/port.js; Arnaud, 2026-12-25).
// Models and movement are Astra's: models/port.glb, models/zeppelin.glb, view/ending/port.js, zeppelin.js, film.js. The painted sky and clouds: view/ending/clouds.js. This file only connects them with the level.
// One frame of reference for all of it: metres, y up, +z towards the player, the origin on the ground in the middle of the fallen boss.
import * as T from 'three';
import * as PORT3 from './ending/port.js';
import {change} from './ending/port.js';
import * as SHIP from './ending/zeppelin.js';
import * as FILM from './ending/film.js';
import * as CLOUDS from './ending/clouds.js';
import {hum} from './ending/voice.js';
import {onTheWay, left, lift, BAND as BAND3, GUEST as GUEST3} from './ending/zeppelin.js';
import {newPerson, loadBand} from './people.js';
import {ownPose, bringBand} from './band.js';
import {X as metres, S} from './kit.js';
import {PHONE} from './mat.js';
import {drawOnce} from './warm.js';
export const FILES = ['port', 'zeppelin', 'quay'], NEEDED = ['port', 'zeppelin'];
const V = new T.Vector3(), clamp01 = v => Math.max(0, Math.min(1, v));

export function createEnding({scene, W, screen, camera, renderer, shared, focus, land, still, figure, M, have}) {
  if (!NEEDED.every(have)) return null; // still on its way, or missing: view.js tries again with the next picture
  // Phones: the ship's own coarser versions are for the far distance only, their balloon has holes and their propellers are white plates. The finest one made lighter (models.js, lighten) is whole and hardly has more triangles.
  const finest = PHONE && M.zeppelin.solid[0], light = finest && finest.userData.far; if (light) { for (const k in finest.attributes) light.setAttribute(k, finest.attributes[k]); M.zeppelin.solid = [finest, light]; }
  const root = new T.Group(), port = figure('port'), ship = figure('zeppelin'), quay = have('quay') ? figure('quay') : null, hold = new T.Group(); root.visible = false; scene.add(root); root.add(port.root, hold); hold.userData.live3 = true; /* phones: it comes from far behind the road, so it is never in the picture of the far land (core/view/backdrop.js) */ hold.rotation.order = 'YXZ'; hold.add(ship.root); const shore = new T.Group(); if (quay) { shore.add(quay.root); root.add(shore); shore.visible = false; } for (const m of [...port.meshes, ...ship.meshes, ...(quay?.meshes || [])]) if (m.material.uniforms2?.uArea) m.material.uniforms2.uArea.value = 0; // its flowers keep their own colours in every season
  const rests = f => { const rest = Object.fromEntries(f.joints.map(j => [j.name, {at: [...j.at]}])); return {rest, reset() { for (const n in rest) { const j = f.J[n]; j.position.set(...rest[n].at); j.rotation.set(0, 0, 0); j.scale.setScalar(1); } }}; }, portRest = rests(port), shipRest = rests(ship), quayRest = quay && rests(quay);
  const portLight = PORT3.makeLight?.(T, {shared}), shipAir = SHIP.makeAir?.(T, {shared}), sky = FILM.makeSky?.(T, {shared, clouds: CLOUDS}); CLOUDS.loadClouds(T).then(t => { if (t) renderer.initTexture(t); sky.uniforms.clouds.value = t; }); if (portLight) port.root.add(portLight.group); if (shipAir) hold.add(shipAir.group); if (sky) root.add(sky.group);
  let f = null, at = -1, hid = null, busy = false, turned = null;
  const flying = () => state === 'ending' || state === 'won', o = () => ({T, still, aspect: camera.aspect, from: (air?.from ?? 0) * S - root.position.x, dock: SHIP.DOCK, door: SHIP.DOOR, rail: SHIP.RAIL, time: now});
  const film = () => { const t = state === 'won' ? PORT.going + PORT.rest + won3 : ending; if (t !== at || !f) { at = t; f = FILM.going(t, o()); } return f; }; let won3 = 0, wide = false;
  const shipAt = s => { hold.position.set(s.x, s.y, s.z); hold.rotation.set(s.pitch || 0, s.yaw || 0, s.roll || 0); hold.visible = true; shipRest.reset(); SHIP.pose(ship.J, {t: now, power: 0, speed: 0, rudder: 0, climb: 0, door: 0, ropes: 0, ...s, rest: shipRest.rest, still}); ship.lod(PHONE && camera.position.distanceTo(hold.getWorldPosition(V)) > 36 ? 1 : 0); hold.updateMatrixWorld(true); };
  const comes = () => ({door: clamp01((air.t - PORT.coming) / PORT.door), ...FILM.coming(air.t, o())}); // the ship on its way down and at the port
  // Who is free on the other levels plays on the ship already when it comes (view/ending/zeppelin.js: BAND). Their models are fetched once somebody is, and their pictures go to the graphics card one by one, so that the ship can come without a stop.
  let mates = null, asked = false, who = [], looked = -9, beat3 = null; // beat3: seconds from the clock to the song of the one who was freed here
  async function fetchMates() {
    if (asked || !NAMES.band || !who.length) return; asked = true;
    try { mates = await bringBand({renderer, newPerson, loadBand}, Object.keys(BAND3)); } catch (e) { console.warn('Band missing', e); setTimeout(() => { asked = false; }, 5000); }
  }
  // What stands at the castle's door: the landing place and the wings of the door (models/quay.glb), in the castle's own frame. FILM.quay moves it.
  const shoreAt = f => { const c = f?.castle; shore.visible = !!(quay && f?.above && c); if (!shore.visible) return; shore.position.set(c.x, c.y, c.z); shore.rotation.y = c.yaw || 0; shore.scale.setScalar(c.scale || 1); quayRest.reset(); FILM.quay?.(quay.J, {...f, now, rest: quayRest.rest, still}); quay.lod(0); };
  // Above the clouds only the ship, Sella and the castle are left of the level.
  const hide = (above, hero) => { if (above) { hid ||= new Set(); for (const m of [...land, ...scene.children, port.root]) if (m.visible && !m.isPointLight && m !== root && m !== hero?.root && !m.userData.friend && m !== W.castle && !m.getObjectById(W.castle.id)) { hid.add(m); m.visible = false; } } else if (hid) { for (const m of hid) m.visible = true; hid = null; } };
  // The graphics card needs time to prepare every material, and again when the lights change above the clouds. Done ahead, bit by bit, so that the flight never stops for a moment.
  let warm = 0;
  const inTheAir = (above, hero, work) => { const to = renderer.getRenderTarget(), seen = hold.visible, there = root.visible, quayThere = shore.visible; renderer.setRenderTarget(screen.main); hold.visible = root.visible = true; sky?.update(now, 0, FILM.going(above ? 20 : 11, o()), camera); sky?.group.traverse(l => { if (l.isLight) l.visible = true; }); /* view.js (atBoss) has switched off every lamp that is not the game's: without these two the programs were other ones, and the flight stood still for 4.7 s on an iPhone while it got the right ones */ if (above) { hide(true, hero); shoreAt(FILM.going(30, o())); } if (shipAir) shipAir.update(now, {x: 0, y: 0, z: 0}, camera); work(); if (above) hide(false); sky?.update(now, 0, null, camera); hold.visible = seen; root.visible = there; shore.visible = quayThere; /* or the castle's landing place hangs in the evening sky over the port, a grey shape 600 m away (Arnaud's picture, 2026-12-29) */ renderer.setRenderTarget(to); };
  // First the programs are ordered, later each is drawn once (warm.js: drawOnce), when it is finished. Otherwise the first picture above the clouds still stood for 0.8 s.
  // Every person has materials of their own, but only a few kinds of programs. One of each kind is enough: all 200 materials of an army, while it goes aboard, were 3 seconds with 23 to 45 pictures on a warm iPhone.
  const known = new Set(), kind = ({material: m, geometry: g, ...o}) => [m.type, m.customProgramCacheKey(), JSON.stringify(m.defines), m.side, m.transparent, m.alphaTest, m.vertexColors, m.fog, !!m.map, o.isSkinnedMesh, o.isInstancedMesh, !!o.instanceColor, o.receiveShadow, ...Object.entries(g.attributes).map(([n, a]) => n + a.itemSize + a.array.constructor.name).sort()].join();
  const fresh = q => { const l = [], look = m => { if (m.isMesh && m.material.isMaterial) { const k = kind(m); if (!known.has(k)) { known.add(k); l.push(m); } } for (const c of m.children) if (c.visible || !c.isGroup) look(c); /* not the cage a freed musician has left */ }; look(q); return l; };
  const ordered = [], drawn = new Set(), prepare = (list, above, hero) => inTheAir(above, hero, () => { for (const q of list) q?.traverse(m => {
    if (!m.isMesh) return; renderer.compile(m, camera, scene); const p = renderer.properties.get(m.material).currentProgram, key = [p?.id, m.material.blending, m.type, !!m.instanceColor, ...Object.entries(m.geometry.attributes).map(([n, a]) => n + a.itemSize + a.array.constructor.name).sort()].join(); if (p && !drawn.has(key)) { drawn.add(key); ordered.push({m, p, above}); }
  }); }), drawNext = hero => { const {m, above} = ordered.shift(); inTheAir(above, hero, () => drawOnce(renderer, scene, [m])); };
  return {
    // Above the clouds the sky of ending/clouds.js gives the light (level.js: hour). null: still at the port
    get aloft() { return flying() && f?.above ? sky.uniforms.hours.value : null; },
    get film() { return flying(); }, get small() { return flying() && !f?.above; }, // small: people far from the camera may be stickers (core/view/stickers.js), as in a fight. Above the clouds the light is another one
    get below() { return flying() && !!f && f.t >= 6.9 && f.t < 10.35; }, // the shot from above, between its two cuts (film.js)
    get more() { return flying() && wide ? 18 : 0; }, // more: metres by which scenery is drawn further to each side than in play
    ship: hold, port: port.root, root, get now() { return f; }, fly() { shipAt({x: hold.position.x, y: hold.position.y, z: hold.position.z, yaw: hold.rotation.y, power: 1, speed: 1}); }, // for close-ups
    // The musician on the gangway and aboard (rules/port.js: LEVEL.guest): where they are, in the world, or null while they are on the road.
    guest(m) {
      if (!gate || m.aboard === undefined) { turned = null; return null; } if (!flying()) root.position.set(metres(boss.x), 0, 0); root.updateMatrixWorld(true);
      const s = onTheWay({t: m.aboard, x: m.from, aside: GUEST3.aside, guest: true, n: 0}, (gate.x - boss.x) * S, (m.from - boss.x) * S, SHIP.DOOR, SHIP.DOCK), on = s.on === 'ship'; V.set(s.x, s.y, s.z); (on ? hold : root).localToWorld(V); const yaw = (on ? hold.rotation.y : 0) + s.yaw;
      turned ??= -1.45; turned += Math.atan2(Math.sin(yaw - turned), Math.cos(yaw - turned)) * 0.15; return {x: V.x, y: V.y, z: V.z, yaw: turned};
    },
    // The soldiers on the gangway and aboard (rules/port.js: crew). They stay on the ship for the whole flight.
    crew(draw, dt, now) {
      if (Math.abs(now - looked) > 2) { looked = now; who = (window.band?.everybody?.() || []).filter(n => BAND3[n]); fetchMates(); } // not for every picture: it reads what the browser keeps
      if (!gate || !air) { beat3 = null; return; } if (!flying()) { root.position.set(metres(boss.x), 0, 0); shipAt(comes()); } root.updateMatrixWorld(true); const aboard = who.filter(n => mates?.[n]); beat3 ??= (mate?.free ?? now) - now; const free = left(aboard);
      for (const n of aboard) {
        const [x, z, yaw] = BAND3[n], a = draw.actor(BAND3[n], `mate-${n}`, () => newPerson(`mate-${n}`)); if (!a) continue; hold.localToWorld(a.root.position.set(x, lift(z), z)); a.root.userData.friend = a.root.userData.live3 = true;
        draw.move(a, ownPose(mates[n], {free: now + beat3 + 8}, now), dt); a.root.rotation.y = hold.rotation.y + yaw;
      }
      for (const c of crew) {
        const s = onTheWay(c, (gate.x - boss.x) * S, (c.x - boss.x) * S, SHIP.DOOR, SHIP.DOCK, free), u = c.u; V.set(s.x, s.y, s.z); (s.on === 'ship' ? hold : root).localToWorld(V); u.seed ??= 0.5;
        const yaw = (s.on === 'ship' ? hold.rotation.y : 0) + s.yaw; if (u.kind === 'rider') { u.at3 ||= new T.Vector3(); u.at3.copy(V); u.at3.yaw = c.yaw = c.yaw === undefined ? yaw : c.yaw + Math.atan2(Math.sin(yaw - c.yaw), Math.cos(yaw - c.yaw)) * (1 - Math.exp(-dt * 7)); u.mode = s.walks ? 'go' : 'stand'; u.run = s.run / S; const a = draw.rider(u, dt, now); if (a) a.root.userData.friend = true; continue; }
        const a = draw.someone(u, draw.who(u), u.look); if (!a) continue; a.root.position.copy(V); a.root.userData.friend = true; if (Math.abs(yaw - a.yaw) > Math.PI) a.yaw += Math.round((yaw - a.yaw) / (2 * Math.PI)) * 2 * Math.PI; draw.move(a, {mode: s.walks ? 'run' : 'stand', run: s.run / S, speed: 120, time: now, seed: u.seed, face: 1, yaw}, dt);
      }
    },
    // Before the people are drawn. Sella on foot, on the ship ('ship': the place is the ship's own) or in the world.
    sella(hero, dt, now) {
      const s = film().sella; root.position.set(metres(boss.x), 0, 0); root.updateMatrixWorld(true); shipAt(f.ship); V.set(s.x, s.y, s.z); if (s.on === 'ship') hold.localToWorld(V); else root.localToWorld(V); hero.root.position.copy(V); hero.z = V.z; hero.side = s.mode === 'prow' ? -1 : s.mode === 'ascend' ? 1 : 0; // where a friend stands: beside her at the rail and on the stairs, behind her on the narrow gangway
      const yaw = (s.on === 'ship' ? f.ship.yaw || 0 : 0) + (s.yaw || 0); if (Math.abs(yaw - hero.yaw) > Math.PI) hero.yaw += Math.round((yaw - hero.yaw) / (2 * Math.PI)) * 2 * Math.PI;
      hero.update(dt, {mode: s.mode === 'walk' ? 'run' : 'stand', run: s.run || 0, speed: s.speed || 0, vy: 0, flip: 0, face: 1, time: now, wind: s.wind ?? 1, ...s, yaw, ...(FILM.poses?.[s.mode] && {pose: FILM.poses[s.mode]})});
    },
    look(camera) {
      const c = film().camera; if (!c) return false; const x = metres(boss.x), m = W.castle.userData, castle = f.castle;
      camera.fov = 2 * Math.atan(Math.tan((c.fov || 34) * Math.PI / 360) * Math.max(1, 1.6 / camera.aspect)) * 180 / Math.PI; camera.position.set(x + c.x, c.y, c.z); camera.up.set(0, 1, 0); camera.lookAt(x + c.lx, c.ly, c.lz); if (c.roll) camera.rotateZ(c.roll); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      // What is drawn of the ground stands still from the first cut until the camera turns ahead: a stretch that holds both the port and the last place of the ship. So nothing drops out behind it.
      wide = f.t >= 3.4 && f.t < 10.35; focus.set(x + (wide ? 16 : f.ship.x), 0, 0); if (castle) { W.castle.visible = true; m.relod(PHONE && !f.above ? 1 : 0); /* phones: the finest one only for the way up to its door */ W.castle.position.set(x + castle.x, castle.y, castle.z); W.castle.rotation.y = castle.yaw || 0; W.castle.scale.setScalar(castle.scale || 1); m.hazeAmount.value = castle.haze ?? 0.1; m.first.value = .7 * (castle.first || 0); }
      screen.last.uniforms.white.value = f.white || 0; return true;
    },
    // Everything that show() prepares below, piece by piece, while nobody plays yet (view.js, atBoss).
    // crew: functions, each makes one of those who may come aboard. Their programs for the light above the clouds were made while they stepped on the gangway before, 17 s after the boss fell: a stop of 0.1 s and more on a computer.
    ahead(hero, crew = []) { if (warm) return []; warm = 3; const each = (list, above) => list.flatMap(q => { const all = []; q?.traverse(m => { if (m.isMesh) all.push(m); }); return all.map(m => () => prepare([{traverse: f => f(m)}], above, hero)); }); const jobs = [...each([port.root, hold, sky?.group]), ...each([hold, hero?.root, W.castle, sky?.group, shore], true), ...crew.map(make => () => { const q = make(), l = q ? fresh(q) : []; if (l.length) prepare(l, true, hero); }), () => { for (const _ of ordered) jobs.push(() => drawNext(hero)); }]; return jobs; },
    show(dt, now, {golem, hero}) {
      if (!warm) { warm = 1; prepare([port.root, hold, sky?.group]); } else if (gate && warm === 1 && portGrown() > 0.1) { warm = 2; prepare([hold, hero?.root], true, hero); } else if (warm === 2 && portGrown() > 0.15) { warm = 4; prepare([W.castle, sky?.group, shore], true, hero); }
      else if (gate && warm === 3 && portGrown() > 0.1) { warm = 4; prepare([W.castle], true, hero); } // on computers ahead() runs behind the title screen, whose light lends the castle other materials (title/light.js) and throws their programs away: the flight stood still for 0.4 s at the cut
      if (!flying()) { won3 = 0; f = null; at = -1; hide(false); } else if (state === 'won') { won3 += dt; at = PORT.going + PORT.rest + won3; f = FILM.going(at, o()); }
      if (!gate) { if (busy) { busy = false; change(null, null, 0, now); root.visible = false; } return; } busy = true; root.visible = true; root.position.set(metres(boss.x), 0, 0);
      const k = clamp01(portGrown()), rise = portRise(); portRest.reset(); PORT3.pose(port.J, {k, rise, t: now, docked: air ? clamp01((air.t - PORT.coming) / 1.2) * (flying() ? clamp01(1 - ending / 5) : 1) : 0, rest: portRest.rest, still}); port.root.visible = k > 0; portLight?.update(now, k, {rise}); change(golem, port, k, now);
      if (hold.visible && !f?.above) { const next = scene.children.find(o => o.visible && o.userData.friend && !o.userData.above), l = next ? fresh(next) : []; if (next) next.userData.above = true; if (l.length) prepare(l, true, hero); else if (ordered[0]?.p.isReady()) drawNext(hero); } // who has come aboard needs the light above the clouds too: one of them in a picture
      if (flying()) { shipAt(f.ship); shoreAt(f); } else if (air) shipAt(comes()); else hold.visible = false;
      hum.on = hold.visible; if (hold.visible) { const s = flying() ? f.ship : FILM.coming(air.t, o()); hum.power = clamp01(s.power || 0); hum.speed = clamp01(s.speed || 0); hum.far = flying() ? Math.max(0, camera.position.distanceTo(V.setFromMatrixPosition(hold.matrixWorld)) - 22) : Math.hypot(s.x - SHIP.DOCK.x, s.y - SHIP.DOCK.y, s.z - SHIP.DOCK.z); hum.high = flying() ? clamp01((s.y - 5) / 40) : 0; }
      hide(flying() && f.above, hero); if (hold.visible) shipAir?.update(now, flying() ? f.ship : FILM.coming(air.t, o()), camera); sky?.update(now, dt, flying() ? f : null, camera, clock.light, clock.bloody ? 1 : 0);
    },
  };
}
