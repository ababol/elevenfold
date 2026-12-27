// The musician of a level (rules/band.js): locked up in a cage of light on the way to the gate, then free, with their lamp lit, playing.
// The cage, the flame and the notes are only light. The figure is a stand-in, a wanderer in travelling clothes, until Arnaud has picked the twelve: the level then names its own in view/level.js, MATE = {file: 'people/....glb', pose: (figure, mate, dt, beat) => {}}.
import * as T from 'three';
const BARS = 9, WIDE = 0.78, HIGH = 2.5, BACK = -1.35, NOTES = 7, BEAT = 1.5; // BARS of the cage, its radius and height in metres; how far behind the middle of the road; notes in the air at once; beats a second (90 a minute)
const clamp01 = v => Math.min(1, Math.max(0, v)), ease = t => { t = clamp01(t); return t * t * (3 - 2 * t); };
const drawn = paint => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = g.strokeStyle = '#fff'; g.lineWidth = 5; g.lineCap = 'round'; paint(g); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; };
const head = (g, x, y) => { g.save(); g.translate(x, y); g.rotate(-0.35); g.beginPath(); g.ellipse(0, 0, 9.5, 7, 0, 0, 7); g.fill(); g.restore(); };
const quaver = g => { head(g, 24, 49); g.beginPath(); g.moveTo(32, 46); g.lineTo(32, 12); g.quadraticCurveTo(36, 24, 47, 30); g.stroke(); }, two = g => { head(g, 15, 50); head(g, 43, 45); g.beginPath(); g.moveTo(23, 47); g.lineTo(23, 16); g.lineTo(51, 11); g.lineTo(51, 42); g.stroke(); g.lineWidth = 9; g.beginPath(); g.moveTo(24, 18); g.lineTo(50, 13); g.stroke(); };

export function createBand({scene, halo, flame, beamMat, LIGHTEN, still}) {
  const root = new T.Group(), cage = new T.Group(), light = new T.Group(); root.visible = false; root.add(cage, light); scene.add(root);
  // The cage: thin bars of cold light round one place, and a ring above and below.
  const cold = new T.MeshBasicMaterial({color: '#9db8ff', transparent: true, depthWrite: false, fog: false, ...LIGHTEN}), bar = new T.CylinderGeometry(0.018, 0.018, HIGH, 5), ring = new T.TorusGeometry(WIDE, 0.022, 6, 40).rotateX(Math.PI / 2), bars = [];
  for (let i = 0; i < BARS; i++) { const m = new T.Mesh(bar, cold); m.position.set(Math.sin(i / BARS * 6.2832) * WIDE, HIGH / 2, Math.cos(i / BARS * 6.2832) * WIDE); bars.push(m); cage.add(m); }
  const rings = [0.04, HIGH].map(y => { const m = new T.Mesh(ring, cold); m.position.y = y; cage.add(m); return m; }), veil = new T.Mesh(new T.CylinderGeometry(WIDE, WIDE, HIGH, 20, 1, true).translate(0, HIGH / 2, 0), beamMat('#6f8dff', {a: 0.5})), chill = halo('#7f9cff', 3.4); chill.position.y = 1.1; cage.add(veil, chill);
  // Their flame and the notes that rise from it.
  const fire = flame(), glow = halo('#ffb65c', 2.6), wave = new T.Mesh(ring, new T.MeshBasicMaterial({color: '#ffd9a0', transparent: true, depthWrite: false, fog: false, ...LIGHTEN})); fire.geometry = new T.PlaneGeometry(0.3, 0.42); fire.position.set(0, 0, 0); wave.position.y = 0.12; light.add(fire, glow, wave);
  const maps = [quaver, two].map(drawn), notes = Array.from({length: NOTES}, (_, i) => { const s = new T.Sprite(new T.SpriteMaterial({map: maps[i % 2], color: ['#ffe9b0', '#ffc37a', '#fff6e0'][i % 3], transparent: true, depthWrite: false, fog: false})); s.renderOrder = 5; light.add(s); return s; });
  const hand = new T.Vector3();
  return {
    first: () => root,
    /** where a lamp should shine: [metres to the side, up, behind the road, colour, strength], or null */
    lamp: m => !m ? null : m.free === null ? [0, 1.2, BACK + 0.5, '#8fa8ff', LEVEL.traitor ? 0.35 : 0.7] : [0.5, 1.4, BACK + 1.1, '#ffb65c', 0.8 * ease(m.free)],
    back: BACK,
    /** m: the musician of the rules (mate), at: [x, y] in metres, a: the figure, posed already */
    show(m, at, a, dt, now) {
      root.visible = !!m; if (!m) return; root.position.set(at[0], at[1], BACK); const free = m.free ?? -1, open = ease(free / 0.9), t = now * 0.6;
      cage.visible = free < 0.95 && !LEVEL.traitor; if (cage.visible) { cold.opacity = (0.55 + 0.2 * Math.sin(now * 2.1)) * (1 - open) * clamp01(m.age * 1.2); veil.material.uniforms.a.value = 0.42 * (1 - open) * clamp01(m.age); chill.material.opacity = 0.3 * (1 - open) * clamp01(m.age); cage.rotation.y = still ? 0 : t * 0.25; bars.forEach((b, i) => { const k = 1 + open * (0.9 + (i % 3) * 0.4), q = i / BARS * 6.2832; b.position.set(Math.sin(q) * WIDE * k, HIGH / 2 + open * 0.5, Math.cos(q) * WIDE * k); b.rotation.z = -Math.sin(q) * open * 0.8; b.rotation.x = Math.cos(q) * open * 0.8; }); rings.forEach((r, i) => r.scale.setScalar(1 + open * (i ? 0.7 : 1.6))); veil.scale.set(1 + open * 0.6, 1, 1 + open * 0.6); }
      light.visible = free >= 0; if (!light.visible) return; const lit = ease(free / 0.6), J = a?.J?.flame;
      if (J) root.worldToLocal(J.getWorldPosition(hand)); else hand.set(0.46, 1.12 + 0.03 * Math.sin(now * 1.7), 0.2); // the stand-in has no lamp: the flame floats beside their hand
      fire.position.copy(hand).add({x: 0, y: 0.12, z: 0.06}); fire.visible = lit > 0.15; glow.position.copy(fire.position); glow.material.opacity = 0.42 * lit * (0.92 + 0.08 * Math.sin(now * 11)); glow.scale.setScalar(0.7 + 0.8 * lit + 2.2 * Math.max(0, 1 - free * 1.4));
      wave.visible = free < 1.6; wave.scale.setScalar(1 + free * 5); wave.material.opacity = 0.7 * (1 - ease(free / 1.6));
      notes.forEach((s, i) => { const life = NOTES / BEAT, q = free - 0.5 - i / BEAT, k = q < 0 ? -1 : (q % life) / life; s.visible = k >= 0 && !still; if (!s.visible) return; s.position.set(hand.x + Math.sin(i * 2.4 + k * 5) * (0.2 + k * 0.55), hand.y + 0.35 + k * 2.3, hand.z + 0.15); s.scale.setScalar(0.34 * ease(k * 8)); s.material.opacity = ease(k * 8) * (1 - ease((k - 0.55) / 0.45)); });
    },
  };
}
/** The stand-in while they are locked up (sitting, head down) and once they are free: up, a cheer, then swaying on the beat with their lamp. */
export const matePose = (m, now) => m.free === null ? {mode: 'sit', time: now * 0.5, seed: 0.3, face: LEVEL.traitor ? -1 : 1, yaw: LEVEL.traitor ? -2.5 : undefined} : m.free < 1.9 ? {mode: 'cheer', time: now, seed: 0.2, face: 1} : {mode: 'talk', says: 1, time: m.free * BEAT * 3.1416 / 2.1, seed: 0, yaw: 0.28 * Math.sin(m.free * BEAT * 1.5708)};
