// Everything one sees of Zeus. STAND-IN: plain shapes that show what the rules do, until Astra's Zeus takes their place (sky/game/zeus.md).
import * as T from 'three';
import {X, Y, S, clamp01, lerp, smooth} from './kit.js';
import {makeDangers} from './danger.js';
import {hillY} from './hills.js';
export const loadZeus = async () => {}; // fetches his models, after the land and the people
const paint = (c, glow = 0) => new T.MeshStandardMaterial({color: c, roughness: 0.8, emissive: glow ? c : '#000', emissiveIntensity: glow}), ball = (r, m) => { const o = new T.Mesh(new T.SphereGeometry(r, 28, 18), m); o.castShadow = true; return o; };
function createZeus({scene, halo}) {
  const g = new T.Group(), skin = paint('#e6b08c'), cloud = paint('#fff0e6'), gold = paint('#ffd27a', 1.6), body = ball(3.6, cloud), head = ball(1.7, skin), beard = ball(2, cloud), sun = ball(0.75, gold), hand = new T.Group(), palm = ball(1.05, skin), arm = new T.Mesh(new T.CylinderGeometry(0.55, 0.9, 1, 14), skin), glow = halo('#ffd98a', 5);
  palm.scale.set(1.35, 0.55, 1); hand.add(palm); for (let i = 0; i < 4; i++) { const f = new T.Mesh(new T.CapsuleGeometry(0.2, 0.8, 4, 9), skin); f.rotation.z = 1.4; f.position.set(-1.5, 0, -0.6 + i * 0.4); hand.add(f); } g.add(body, head, beard, sun, arm, glow, hand); scene.add(g);
  const thunder = new T.Group(); thunder.add(ball(TUNE.boss.ballR * S, paint('#8fc4ff', 0.9)), halo('#9fd0ff', 5)); scene.add(thunder); const bolts3 = [], strike = new T.MeshBasicMaterial({color: '#eaf6ff'}); let up = 0;
  return {
    group: g,
    update(b, dt, {near = true} = {}) {
      g.visible = near; const lies = b.phase === 1 && b.mode !== 'fallen', want = b.mode === 'fallen' ? 0 : b.phase - 1; up += (want - up) * (1 - Math.exp(-dt * 1.6)); const shake = b.flash > 0 ? Math.sin(now * 70) * 0.12 : 0, x = X(b.x) + shake, tall = [3.4, 7.2, 10.2], k = Math.min(1.99, up), i = Math.floor(k), hy = lerp(tall[i], tall[i + 1], k - i);
      body.position.set(x + 1.5, lerp(1.5, hy * 0.45, clamp01(up)), -5); body.scale.set(1.3, lerp(0.7, hy / 7.4, clamp01(up)), 0.8); head.position.set(x + (lies ? -1 : 0.4), hy, -4.2); beard.position.set(x - 1, hy - 1.7, -3.8); beard.scale.set(1.1, 1.2, 0.7);
      const e = sunAt(); sun.position.set(X(e.x), Y(e.y), -1.6); sun.scale.setScalar(0.45 + 0.55 * b.open); glow.position.copy(sun.position); glow.scale.setScalar(1.5 + 4 * b.open * (b.shut > 0 ? 0.3 : 1)); sun.material.emissiveIntensity = 0.3 + 1.6 * b.open;
      hand.position.set(X(b.hand.x), Y(b.hand.y), b.mode === 'rest' || b.mode === 'lay' ? -0.4 : -1); if (b.mode === 'fallen') hand.position.set(X((gate?.foot ?? b.x) + HAND.run + HAND.wide / 2), HAND.high * S - 0.5, 0); const from = new T.Vector3(x + 0.5, hy * 0.55, -3.4), to = hand.position, d = from.distanceTo(to); arm.position.copy(from).lerp(to, 0.5); arm.scale.set(1, d, 1); arm.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), to.clone().sub(from).normalize());
    },
    hazards(list, thunderBall) {
      thunder.visible = !!thunderBall; if (thunderBall) { thunder.position.set(X(thunderBall.x), Y(thunderBall.y), 0); thunder.rotation.z = -thunderBall.spin; }
      const on = list.filter(q => q.on > 0); while (bolts3.length < on.length) { const m = new T.Mesh(new T.CylinderGeometry(0.16, 0.07, 1, 6), strike); scene.add(m); bolts3.push(m); } bolts3.forEach((m, i) => { const q = on[i]; m.visible = !!q; if (q) { const h = q.tree ? 9 : 14; m.scale.set(q.tree ? 2 : 1, h, 1); m.position.set(X(q.x), h / 2, 0); } });
    },
  };
}
// What view/level.js asks for in every picture.
export function createFight(o) {
  const {scene, camera, screen, focus, shared, crowd, halo, seen, quality3} = o;
  let zeus = null; const make = () => zeus ||= createZeus({scene, shared, halo, crowd});
  const roll = crowd(() => { const g = new T.Group(); for (let i = 0; i < 3; i++) { const m = new T.Mesh(new T.SphereGeometry(0.55 - i * 0.12, 14, 9), new T.MeshStandardMaterial({color: '#fff1e8', emissive: '#ffe0d0', emissiveIntensity: 0.3})); m.position.set(-i * 0.7, 0.45, 0); g.add(m); } return g; }, 8);
  const sparks = crowd(() => { const g = new T.Group(); g.add(new T.Mesh(new T.IcosahedronGeometry(0.45, 0), new T.MeshBasicMaterial({color: '#cfe8ff'})), halo('#9fd0ff', 3)); g.position.y = 0.5; return g; }, 6), dangers3 = makeDangers(scene, crowd, {uTime: shared.uTime});
  return {
    boss(dt) { const b = boss; if (zeus || seen(b.x, 80)) make().update(b, dt, {fresh: !!o.fresh, near: seen(b.x, 80), coarse: quality3.coarse}); },
    glow(add) { if (awake() || boss.mode === 'fallen') { const e = sunAt(); add(e.x, (GROUND_Y - e.y) / 20, -1, '#ffcf80', 0.4 + boss.open); } if (boss.ball) add(boss.ball.x, 1.4, 0.4, '#8fc4ff', 1); for (const q of bolts) if (q.on > 0) add(q.x, 2, 0.5, '#cfe8ff', 2 * Math.min(1, q.on * 6)); },
    lit(one) { zeus?.lit?.(one); },
    things(dt, now) {
      const list = l => l.filter(q => seen(q.x)); dangers3(dangers()); zeus?.hazards(bolts, boss.ball);
      roll(list(waves.filter(w => !w.crackle)), (m, w) => { m.position.set(X(w.x), hillY(X(w.x)), 0); m.scale.set(w.d > 0 ? 1 : -1, 1 + 0.1 * Math.sin(now * 20), 1); }); sparks(list(waves.filter(w => w.crackle)), (m, w) => { m.position.set(X(w.x), hillY(X(w.x)) + 0.5, 0); m.rotation.z = now * 9; });
    },
    // Zeus lifts her up in his hand.
    leave(camera, t) { const k = smooth(1.2, 6.5, t), x = X(gate?.x ?? p.x); camera.fov = 46; camera.position.set(x - 8 + t * 0.35, lerp(4, 13, k), lerp(23, 20, k)); camera.lookAt(x - 1 + t * 0.2, lerp(5, 12, k), -30); camera.updateProjectionMatrix(); focus.set(x, 6, 0); screen.last.uniforms.white.value = 1 - smooth(1.2, 2.4, t); },
    get golem() { return zeus; },
  };
}
