// The sounds of the ending (made with ElevenLabs, 25 December 2026; sounds/sounds.json, group 'ship'). sound.js calls endSounds once a picture; view/ending.js writes into `hum` what the ship is doing.
import {CUES} from './film.js';
export const hum = {on: false, power: 0, speed: 0, far: 0, high: 0}; // far: metres from the ship to where you stand, or to the camera in the film; high: 0 on the ground to 1 above the clouds
// [seconds, sound, loudness] on three clocks: since the last blow, since the zeppelin set out, since she boarded.
export const SCORE = {
  change: [[0, 'port-change', 1.2]],
  coming: [[1.55, 'ship-horn', 0.55], [9.05, 'ship-dock', 1], [11, 'ship-gangway', 1]], // the clamps close at 11, the bell rings at 12.6
  going: [...[0.24, 0.56, 0.86, 1.14, 1.44, 1.84, 2.88, 3.2].map(t => [t, 'step-wood', 0.45]), [3.2, 'ship-gangway', 0.55], [3.5, 'ship-start', 1.1], [4.6, 'ship-horn', 0.7], [6.95, 'ship-speed', 1.1], [10.9, 'ship-cloud', 1], [13.3, 'ship-cloud', 0.6], [CUES.going.land - 1.95, 'ship-dock', 0.8], [CUES.going.gangway, 'ship-gangway', 0.7], ...CUES.going.bridgeSteps.map(t => [t, 'step-wood', 0.45]), ...CUES.going.stone.filter(t => t < CUES.going.enter + 0.3).map(t => [t, 'step-stone', 0.4]), [CUES.going.door, 'ship-castle', 0.9]], // as in CUES of film.js
};
let was = {change: -1, coming: -1, going: -1};
export function endSounds(at, loop) {
  const t = {change: gate && boss.mode === 'fallen' ? portGrown() * PORT.change : -1, coming: gate && air && state === 'play' ? air.t : -1, going: state === 'ending' && !air?.skip ? ending : -1};
  for (const c in SCORE) { if (t[c] >= 0) for (const [s, name, gain] of SCORE[c]) if (t[c] >= s && was[c] < s && t[c] - s < 0.5) at(name, p.x, gain); was[c] = t[c] >= 0 ? Math.max(t[c], was[c]) : -1; }
  const on = hum.on && gate && air && /play|ending|won/.test(state), near = on ? 1 / (1 + (hum.far / 26) ** 1.6) : 0;
  loop('ship-engine-loop', on ? near * (0.18 + 0.82 * hum.power) * 0.9 : 0); loops(loop, on);
}
// The wind drops once the ship lies at the castle's door.
const loops = (loop, on) => loop('ship-wind-loop', on && state !== 'play' ? (0.15 + 0.75 * Math.max(hum.high * 0.6, hum.speed)) * (ending > 27 ? Math.max(0.35, 1 - (ending - 27) / 7) : 1) : 0);
export const pitch = () => 0.82 + 0.3 * hum.power + 0.08 * hum.speed; // the propellers turn faster under power
