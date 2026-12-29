// The cages in which the castle locks up the band (rules/band.js, view/band.js; level 1's opening has eleven at once).
// STAND-IN with today's look, until Astra's is here. Everything is a pure function of what set() gets.
import * as T from 'three';
const BARS = 9, WIDE = 1.03, HIGH = 2.5, M = new T.Matrix4(), Q = new T.Quaternion(), P = new T.Vector3(), Z = new T.Vector3(), A = new T.Vector3(), C = new T.Color();
/** count: how many there are at most. LIGHTEN: adds light without touching the outline (view.js) */
export function createCages(count, {LIGHTEN, still = false} = {}) {
  const root = new T.Group(), cold = new T.MeshBasicMaterial({color: '#9db8ff', transparent: true, depthWrite: false, fog: false, ...LIGHTEN}), many = (g, n) => { const m = new T.InstancedMesh(g, cold, n); m.frustumCulled = false; m.renderOrder = 6; m.setColorAt(0, C.set(0)); root.add(m); return m; };
  const bars = many(new T.CylinderGeometry(0.03, 0.03, HIGH, 5).translate(0, HIGH / 2, 0), BARS * count), rings = many(new T.TorusGeometry(WIDE, 0.026, 6, 40).rotateX(Math.PI / 2), 2 * count), all = [bars, rings];
  const put = (m, i, x, y, z, q, s, power) => { m.setMatrixAt(i, M.compose(P.set(x, y, z), q, Z.setScalar(s))); m.setColorAt(i, C.setScalar(power)); };
  const hide = i => { for (let b = 0; b < BARS; b++) put(bars, i * BARS + b, 0, -99, 0, Q.identity(), 0, 0); for (let r = 0; r < 2; r++) put(rings, i * 2 + r, 0, -99, 0, Q.identity(), 0, 0); };
  for (let i = 0; i < count; i++) hide(i);
  return {root, hide,
    /** cage i. x, y, z: the middle of its floor, in metres. size: 1 = as in the game. turn: round the upright axis. tilt: [round x, round z], tipped round its own middle, 1.25 m up. power: its cold light, 1 = calm, up to 2.5 at a blow.
     *  shown: 0 to 1, how far it is there when it appears by itself. crack: seconds since a blow has cracked it, -1 = whole. open: seconds since they are free, -1 = locked; gone after 1.6 s. now: seconds, for what lives in it */
    set(i, {x = 0, y = 0, z = 0, size = 1, turn = 0, tilt = null, power = 1, shown = 1, crack = -1, open = -1, now = 0}) {
      const k = Math.min(1, Math.max(0, open / 0.9)), out = k * k * (3 - 2 * k), light = power * shown * (1 - out); if (light <= 0 || size <= 0) return hide(i);
      for (let b = 0; b < BARS; b++) { const a = b / BARS * 6.2832 + turn, far = (WIDE + out) * size; A.set(Math.cos(a), 0, -Math.sin(a)); put(bars, i * BARS + b, x + Math.sin(a) * far, y + out * 0.4, z + Math.cos(a) * far, Q.setFromAxisAngle(A, out * 0.8 + (crack >= 0 && b % 4 === 1 ? 0.35 * Math.min(1, crack * 4) : 0)), size, light); }
      for (let r = 0; r < 2; r++) put(rings, i * 2 + r, x, y + 0.03 + r * (HIGH - 0.03) * size, z, Q.identity(), size * (1 + out), light);
    },
    /** after the last set() of a picture */
    done() { for (const m of all) m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; },
    end() { root.removeFromParent(); for (const m of all) { m.geometry.dispose(); m.dispose(); } cold.dispose(); },
  };
}
