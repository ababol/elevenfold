// The sounds of the Fossil Eater. core/sound.js calls seeBoss for every picture and hearBoss with what was there now and one picture before.
import {sound} from './sound.js';
const BLOW = {strike: 'bite', sweep: 'whip', spit: 'spit', leap: 'leap', roll: 'leap'}, SAYS = {open: ['eater-open', 0.9], dive: ['eater-dive', 1], rise: ['eater-rise', 1], fallen: ['eater-fall', 1], swap: ['eater-portal', 0.7]};
let struck = false, cracks = 0;
export const seeBoss = () => boss.phase * 10 + boss.hits; // how far the fight is
export function hearBoss({now, o, at, loop}) {
  const b = now.boss, c = o.boss, bx = boss.x, near = reach => Math.max(0, 1 - Math.abs(bx - p.x) / reach), play = state === 'play', big = (n, g = 1) => at(n, p.x + Math.max(-260, Math.min(260, bx - p.x)), Math.abs(bx - p.x) < 900 ? g : 0);
  if (b.awake && !c.awake && b.mode !== 'fallen') big('eater-wake');
  if (b.mode !== c.mode) {
    if (b.mode === 'roar') { big('eater-roar'); if (b.phase > 1) big('eater-shatter', 0.8); if (b.phase > 2) big('eater-river-roar'); } if (/Warn$/.test(b.mode)) { big('eater-windup', 0.75); struck = false; }
    if (b.mode === 'enter') { big('eater-rise'); big(b.phase > 2 ? 'eater-river-rise' : 'eater-portal'); } if (SAYS[b.mode]) big(...SAYS[b.mode]);
  }
  // Each attack has its own sound in each part (Arnaud, 2026-12-24). It starts early enough for its loudest moment to fall on the blow.
  const kind = BLOW[b.mode.replace('Warn', '')], blow = kind && `eater-${kind}-${b.phase}`; if (!kind) struck = false; else if (!struck && (!/Warn$/.test(b.mode) || boss.t <= (sound.box?.list[blow]?.lead || 0))) { struck = true; big(blow); }
  const crack = boss.crack?.n || 0; if (crack > cracks) { at('eater-shatter', boss.crack.x, 0.7); at('lizard-plate', boss.crack.x, 0.9); } cracks = crack; // its red scales break
  if (b.slammed && !c.slammed) big('eater-slam', 0.55); if (now.rocks < o.rocks) at('seed-burst', p.x, 0.4); if (now.own > o.own) big('eater-eye-hit');
  loop('eater-dig-loop', play && /dive|travel|rise/.test(b.mode) ? 0.5 * near(700) : 0); loop('eater-open-loop', play && eyeOpen() ? 0.4 * near(700) : 0); // you hear it exactly as long as the eye can be shot
}
