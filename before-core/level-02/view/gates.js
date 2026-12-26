// The door in each wall (Arnaud, 2026-12-23). It swings away from whoever comes, and shuts behind them. When it opens and which way is decided by the rules (openDoors in rules/game.js).
// LEVEL: the doors are Astra's, taken out of the wall models by plain-land.js.
import * as T from 'three';
import {mats} from './models.js';
const made = []; export const setDoor = (level, door) => { made[level] = door; };
// slot: the place of a wall in view.js. Turns its door a little further each picture.
export function turnDoor(slot, dt, still) {
  const w = slot.wall, mat = slot.model?.children.find(m => m.name === 'solid')?.material || mats().solid, level = typeof slot.level === 'number' ? slot.level : -1; let d = slot.door; if (!w || !slot.m.visible || !made[level]) { if (d) d.visible = false; return; }
  if (!d) { d = slot.door = new T.Mesh(made[level].geometry, mats().solid); d.castShadow = d.receiveShadow = true; d.turn = 0; slot.m.add(d); }
  if (d.level !== level) { d.level = level; d.geometry = made[level].geometry; d.position.set(...made[level].at); }
  d.material = mat; const goal = w.open ? (w.way || 1) * 1.38 : 0; d.turn = still ? goal : d.turn + (goal - d.turn) * (1 - Math.exp(-dt * (w.open ? 11 : 5.5))); d.rotation.y = d.turn; d.visible = true;
}
