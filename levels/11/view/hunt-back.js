// One solid, one tongue of light and one halo. The point is the pivot
// throughout the reversal, so even a grazing counter lands on the rule point.
import * as T from 'three';
import {X, Y, smooth, clamp01} from './kit.js';
const {sin, cos, PI, atan2} = Math;

export function makeReturn(scene, redArrow, tine, tip, trail, halo) {
  const shot = new T.Group(), shaft = new T.Group();
  const arrow = redArrow().children[0].children[0];
  arrow.castShadow = false;
  arrow.geometry.rotateY(PI / 2).translate(-1, 0, 0);
  arrow.scale.set(3.35, 5, 5);
  function point(geo, length) {
    const m = new T.Mesh(geo, new T.MeshStandardMaterial({vertexColors:true, roughness:.5}));
    geo.computeBoundingBox();
    const box = geo.boundingBox;
    geo.translate(-box.max.x, -(box.max.y + box.min.y)/2, -(box.max.z + box.min.z)/2);
    m.scale.set(length / (box.max.x - box.min.x), 1.4, 1.4);
    return m;
  }
  const horn = point(tine.clone().applyQuaternion(new T.Quaternion().setFromUnitVectors(
    new T.Vector3(1.38,3.69,2.65).normalize(), new T.Vector3(1,0,0))), 3.85);
  const wood = point(tip.rotateY(PI/2), 2.65);
  const tail = trail(1,1), fire = halo('#ff3048', 3);
  tail.material = tail.material.clone();
  shaft.add(arrow, horn, wood);
  shot.add(shaft, fire, tail);
  shot.visible = false;
  scene.add(shot);
  const red = new T.Color('#ff182c'), gold = new T.Color(2,1.14,.24), sea = new T.Color(.03,1.6,1.9);
  return o => {
    shot.visible = !!o;
    if (!o) return;
    const t = o.t, u = clamp01((t-BACK.turn)/(o.long-BACK.turn));
    const turn = smooth(.032, BACK.turn, t), shake = sin(139*t)*(1-turn);
    const start = -o.from.a, end = -o.a;
    // Swing the feathers over the road, clear of the player's silhouette.
    let sweep = atan2(sin(end-start), cos(end-start));
    if (cos(start)*sweep > 0) sweep -= Math.sign(sweep)*2*PI;
    shot.position.set(X(o.x), Y(o.y), .48*(1-u));
    shot.rotation.z = start + sweep*turn + .135*shake;
    arrow.visible = o.kind === 'arrow';
    horn.visible = o.kind === 'tine';
    wood.visible = o.kind === 'cypress';
    const m = arrow.visible ? arrow : horn.visible ? horn : wood;
    const take = smooth(.025,.11,t), light = smooth(.09,.18,t);
    m.material.emissive.copy(red).lerp(gold,take).lerp(sea,.08*light).multiplyScalar(.86);
    shaft.rotation.x = .18*shake + 3*u + 10*u*u;
    const swell = 1 + .33*sin(PI*turn);
    shaft.scale.set(swell + .54*u*u, swell, swell);
    fire.scale.setScalar(2.3 + .8*sin(turn*PI) + 1.15*u);
    fire.material.color.copy(red).lerp(gold,take).lerp(sea,.86*light);
    tail.material.uniforms.c.value.copy(red).lerp(sea, take).multiplyScalar(1.65);
    tail.position.x = -.72;
    tail.scale.set(2.5 + 2*turn + 7*u*u, .64 + .86*turn + .48*u, 1);
  };
}

export function turnGuard(start, end, t) {
  return start + (end-start)*smooth(0,.27,t);
}

// During hit stop the existing mask halo belongs to the point of impact.
// Resolve in mask space after the recoil, including the mirrored garden rig.
const contact = new T.Vector3(), hot = new T.Color(.36, 1.65, 1.95), amber = new T.Color('#ffc24a');
export function struckGlow(f, b) {
  const h = f.glow, t = f.s.t;
  h.position.set(0,0,.5);
  h.material.color.copy(amber);
  if (b.mode !== 'open') return;
  const force = b.struck ? 1-smooth(.015,.16,t) : 0;
  const wake = smooth(.35,.17,b.t);
  const shine = b.shut > 0 ? 0 : (.82+.18*wake)*smooth(0,.15,t);
  f.shines.value = f.shine = shine;
  h.visible = force+shine > .01;
  h.scale.setScalar((3.62+.42*sin(10*t)+wake)*shine+5.25*force);
  if (force > 0) {
    contact.set(X(b.struck.x),Y(b.struck.y),.38);
    f.J.mask.worldToLocal(contact);
    h.position.lerp(contact,force);
    h.material.color.lerp(hot,force);
  }
}
