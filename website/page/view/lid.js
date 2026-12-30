// The closed lid of the giant, seen from very near: old bronze with seed heads on its rim, and the light that runs along the split at every knock of the beam. Drawn by Astra for "From the ship's rail".
import * as T from 'three';
import {smooth, clamp01} from './kit.js';
const make = () => {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.translate(128, 128);
  const old = g.createLinearGradient(0, -76, 0, 78); old.addColorStop(0, '#ffe4a52e'); old.addColorStop(.52, '#59233344'); old.addColorStop(1, '#220f2bac'); g.fillStyle = old; g.beginPath(); g.arc(0, 0, 75, 0, 7); g.fill(); g.lineWidth = 1.5;
  for (let i = 0; i < 3; i++) { g.strokeStyle = i === 1 ? '#452033a8' : '#ffc35ba3'; g.beginPath(); g.arc(0, 0, 62 + i * 3, .13, Math.PI - .13); g.stroke(); }
  g.fillStyle = '#ffcc6f'; g.fillRect(-57, -2, 114, 1.6);
  for (let i = 0; i < 5; i++) {
    g.save(); g.translate(-75 + 36 * i, -75 + 5 * (i - 2) ** 2); g.rotate(-.87 + i * .24); g.strokeStyle = '#f8b13f'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, -25); g.lineTo(0, 32); g.stroke();
    for (let j = 0; j < 7; j++) { const side = j % 2 ? 1 : -1, y = j * 4 - 7; g.fillStyle = j % 3 ? '#ffd976' : '#db8030'; g.beginPath(); g.ellipse(3 * side, y, 2, 7, -.46 * side, 0, 7); g.fill(); g.beginPath(); g.moveTo(4 * side, y); g.lineTo(11 * side, y + 12); g.stroke(); }
    g.restore();
  }
  const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; const flat = {transparent: true, depthTest: false, depthWrite: false}, lid = new T.Mesh(new T.PlaneGeometry(1.89, 1.89), new T.MeshBasicMaterial({map, ...flat}));
  const l = document.createElement('canvas'); l.width = l.height = 256; const q = l.getContext('2d'), spot = q.createRadialGradient(128, 128, 0, 128, 128, 127); spot.addColorStop(0, 'white'); spot.addColorStop(.2, '#ffb13c9a'); spot.addColorStop(1, '#fa880000'); q.fillStyle = spot; q.fillRect(0, 0, 256, 256);
  const glint = new T.Mesh(lid.geometry, new T.MeshBasicMaterial({map: new T.CanvasTexture(l), color: new T.Color(4, 2.4, .74), blending: T.AdditiveBlending, ...flat})); lid.position.z = .7; lid.renderOrder = 101; glint.scale.set(.34, .05, 1); glint.renderOrder = 102; return {lid, glint};
};
/** f: his figure, w: wakeOf(boss) */
export function lid(f, w) {
  const near = FILM.near * FILM.w; if (!f.lid) { if (near <= 0) return; const q = f.lid = make(); f.J.guard.add(q.lid, q.glint); }
  const {lid, glint} = f.lid, up = w.up, k = near * smooth(.2, .3, w.lit) * (1 - smooth(.17, .235 + .13 * near, up)); lid.visible = glint.visible = k > .01; if (!lid.visible) return;
  const run = w.asleep ? clamp01(w.since / .62) : clamp01((up - .03) / .16); lid.material.opacity = k; glint.material.opacity = k * Math.min(1, Math.sin(Math.PI * run) * 1.6); glint.position.set(.84 * smooth(0, 1, run) - .42, 0, .72);
}
