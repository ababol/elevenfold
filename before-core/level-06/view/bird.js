// The two fishing birds (model fishing/cormorant.glb and moves fishing/cormorant-motion.js by Astra), and what their dives do to the water. The rules (rules/birds.js) say where they are.
//   const B = makeBirds(scene, {sparks, canal});  each picture: B.update(flock, dt, now)
import * as T from 'three';
import {X, Y, S} from './kit.js';
import {figure, have, M} from './models.js';
import {flat} from './flat.js';
import {PERCH_Z} from './canal-land.js';
const {PI, sin, cos, min, max, exp, abs} = Math, WET_Z = 3.1, soft = v => { v = min(1, max(0, v)); return v * v * (3 - 2 * v); };
let motion = null; try { motion = (await import('../fishing/cormorant-motion.js')).createCormorantMotion; } catch { /* no moves yet: it glides stiffly */ }
export const wetZ = y => WET_Z * soft((y - (GROUND_Y - 34)) / 40); // whatever falls into the canal drifts to the front of the boats on its last metre
export function makeBirds(scene, {sparks, canal}) {
  const birds = []; let last = 0;
  const make = () => { const f = flat(figure('cormorant'), M.cormorant.solid); f.move = motion?.(T, f.J); f.z = PERCH_Z; f.yaw = 0.4; f.pitch = 0; f.age = 0; f.drip = 0; scene.add(f.root); return f; };
  return {birds, update(flock, dt, now) {
    if (!have('cormorant')) return; for (const s of splashes) if (!s.shown) { s.shown = true; sparks.splash(X(s.x), WET_Z, 0.55 + s.big * 0.35); canal.ripple(X(s.x), WET_Z, min(1.3, 0.5 + 0.35 * s.big)); }
    flock.forEach((b, i) => {
      const f = birds[i] ||= make(), k = r => 1 - exp(-dt * r), under = b.mode === 'under', flies = b.mode === 'fly' || b.mode === 'dive', at = X(b.x); if (f.mode !== b.mode) { f.mode = b.mode; f.age = 0; f.long = max(0.05, b.t); } else f.age += dt;
      const z = b.mode === 'dive' ? PERCH_Z + (WET_Z - PERCH_Z) * soft(f.age / f.long) : under ? WET_Z : b.mode === 'fly' ? (b.empty ? -0.9 : 0.35) : PERCH_Z; f.z += (z - f.z) * k(b.mode === 'dive' ? 30 : b.mode === 'fly' ? 5 : 8); f.root.scale.setScalar(1.35); f.root.visible = !under && abs(at - (f.eye ?? at)) < 60;
      f.root.position.set(at, Y(b.y) + (b.mode === 'perch' ? 0 : 0), f.z); const dir = b.face > 0 ? 1 : -1, want = dir * (flies ? 1.4 : 0.8); f.yaw += (want - f.yaw) * k(9);
      const steep = flies ? -Math.atan2(-b.vy, max(120, abs(b.vx))) : 0; f.pitch += (steep - f.pitch) * k(14); f.root.rotation.set(0, f.yaw, 0, 'YXZ');
      const up = b.mode === 'fly' && f.age < 0.35, state = up ? 'takeoff' : b.mode === 'perch' && abs(p.x - b.x) < 260 && (arrows.length || mobs.length) ? 'watch' : b.mode;
      const o = f.move?.update(dt, {mode: state, t: up ? 0.35 - f.age : b.mode === 'fly' || b.mode === 'perch' ? undefined : max(0, b.t), length: up ? 0.35 : b.mode === 'fly' || b.mode === 'perch' ? undefined : f.long, vx: b.vx * S, vy: -b.vy * S, carrying: b.arrow?.mode === 'carried', face: b.face}); if (o) { const B = f.J.body; f.base ??= B.position.y; B.position.y = f.base + o.y; B.rotation.set(o.pitch, 0, o.roll); } else f.rig.rotation.x = f.pitch;
      if (b.mode === 'fly' && !b.empty && f.age < 0.9 && (f.drip -= dt) < 0) { f.drip = 0.07; canal.ripple(at, WET_Z - f.age * 2, 0.3); if (f.age < 0.35) sparks.splash(at, f.z, 0.35, Y(b.y) - 0.5); } // water runs off it
    });
  }};
}
