// A lamp that belongs to a level (the fire in a boss, its eye). The number of lamps that the graphics chip knows must never change while playing: with each new number three.js makes all drawing programs anew, and the picture stands still, on a phone for up to a second.
// So this is only a place with a colour and a strength; view.js lets a real lamp shine there, one of those that are always lit.
//   const l = ownLamp('#ff7a30', 16);   somewhere.add(l);   l.intensity = 40;   l.color, l.distance as with a PointLight. How many may shine at once on a computer: LAMPS in the level's view/level.js
import * as T from 'three';
export const ownLamps = [];
export function ownLamp(colour, distance) { const l = new T.Object3D(); l.color = new T.Color(colour); l.intensity = 0; l.distance = distance; ownLamps.push(l); return l; }
const shown = (o, scene) => { for (; o; o = o.parent) { if (!o.visible) return false; if (o === scene) return true; } return false; };
// more: real lamps kept for this; none on a phone, where the strongest take the places of the farthest street lamps instead. A level may light the last of the four itself, so that one is left alone.
export function shineOwn(scene, more, lights) {
  const lit = ownLamps.filter(l => l.intensity > 0.01 && shown(l, scene)).sort((a, b) => b.intensity - a.intensity); for (const l of more) l.intensity = 0;
  (more.length ? more : [lights[2], lights[1]]).forEach((l, i) => { const o = lit[i]; if (!o || o.intensity <= l.intensity) return; o.getWorldPosition(l.position); l.color.copy(o.color); l.intensity = o.intensity; l.distance = o.distance; });
}
