// Light for a picture that is not the game itself: the title screen and the party. It sets the sky, the haze and the sun for one place and one time of day, as light() in core/view/view.js does for the game.
//   const lightAt = makeLight({scene, renderer, screen, sun, hemi, sky});   const hour = lightAt(x in metres, {dusk: 0.1, sun: 0.13, wide: 0.42}, fresh)
import {shared} from './mat.js';
import {KEYS, MIST, weigh} from './areas.js';
const clamp01 = v => Math.max(0, Math.min(1, v)), lerp = (a, b, k) => a + (b - a) * k;
export const makeLight = ({scene, camera, screen, sun, hemi, sky}) => (x, {dusk = 0, sun: at, wide}, fresh) => {
  // This path bypasses the game clock, including its material weights.
  shared.uFine.value = shared.uBlood.value = 0;
  const mood = Object.fromEntries(KEYS.map(k => [k, weigh(k, x)])), n = sky.hour({dusk, night: 0, mood, path: {sun: at, moon: 0, still: true, wide: wide ?? Math.atan(Math.tan(17 * Math.PI / 180) * Math.min(2.4, camera.aspect)) * 0.86}});
  sky.u.t.value = shared.uTime.value; sky.mirror(scene, undefined, fresh); scene.environmentIntensity = 0.8;
  shared.uSunDir.value.copy(n.light); shared.uSunCol.value.copy(n.sun).multiplyScalar(n.strength * 0.3); shared.uNight.value = 0; for (const [i, k] of ['near', 'far'].entries()) scene.fog[k] = KEYS.reduce((v, m) => lerp(v, MIST[m][i], clamp01(mood[m])), MIST.base[i]);
  sun.color.copy(n.sun); sun.intensity = n.strength; hemi.color.copy(n.hemi[0]); hemi.groundColor.copy(n.hemi[1]); hemi.intensity = n.power; scene.fog.color.copy(n.fog); screen.exposure = n.exposure;
  const step = 52 / sun.shadow.mapSize.x; sun.target.position.set(Math.round(x / step) * step, 0, -3); sun.position.copy(sun.target.position).addScaledVector(n.light, 60); return n;
};
