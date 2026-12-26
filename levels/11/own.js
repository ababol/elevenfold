// What the shared main.js and sound.js take from level 11.
import {SPOUTS} from './view/world.js';
import {hers, big} from './boss-sounds.js';
export {seeBoss, hearBoss} from './boss-sounds.js';
// One song for exploring (pick A), Lux in Tenebris for the nights and one for the White Archer (pick G), all picked by Arnaud. files: the first one the browser can read is used
export const MUSIC = {
  explore: {files: [{file: 'music/level-11.ogg', from: 0, loop: 65.476792}, {file: 'music/level-11.mp3', from: 0.15, loop: 65.476792}], volume: 0.2},
  fight: {files: [{file: 'music/fight.ogg', from: 0, loop: 64}, {file: 'music/fight.mp3', from: 0.15, loop: 64}], volume: 0.22},
  boss: {files: [{file: 'music/boss-11.ogg', from: 0, loop: 20.536063}, {file: 'music/boss-11.mp3', from: 0.15, loop: 20.536063}], volume: 0.22, fresh: true},
};
// The hunt's own sounds, made with ElevenLabs.
export const BANK = './sounds/hunt/', AIR = {day: 'park-day-loop', night: 'park-night-loop'};
export const VOICES = {
  page: {warn: 'page-warn', act: 'page-shot', down: 'page-down'},
  setter: {warn: 'setter-warn', down: 'setter-down', holds: 'setter-snatch'},
  kite: {warn: 'kite-cry', act: 'kite-swoop', down: 'kite-down'},
  boar: {warn: 'boar-warn', act: 'boar-charge', down: 'boar-down'},
};
// The wine, the fountains, the kites and every arrow in the air. Called before the shared sounds: what is heard here is taken from their list (a = what the rules asked for since the last picture).
let last = {clashes: 0, shots: new Set()};
export function hearFirst({now, o, a, at, loop}) {
  const play = state === 'play', near = (x, far) => Math.max(0, 1 - Math.abs(x - p.x) / far), clashes = stats.clashes || 0, foes = shots.filter(s => !s.ally), fresh = foes.filter(s => !last.shots.has(s)), kites = mobs.filter(m => MOBS[m.kind].flies);
  loop('canal-loop', play ? 0.16 : 0); loop('fountain-loop', play ? 0.4 * Math.max(0, ...SPOUTS.map(x => near(x, 260))) ** 1.5 : 0); loop('kite-wings-loop', play ? 0.35 * Math.max(0, ...kites.map(m => near(m.x, 300))) : 0);
  if (clashes > last.clashes) { const c = sparks.at(-1); if (c && !c.big) at('clash', c.x, 1); a.caught = 0; } // a big one is heard as her mask comes free
  const hersNow = fresh.find(s => s.big); if (hersNow) { big(at, hers('shot'), 1, hersNow.x); a.shoot = Math.max(0, (a.shoot || 0) - 1); } else for (const s of fresh) if (s.by?.kind === 'kite') at('page-shot', s.x, 0.6); // a hare's shot is heard as it strikes
  o.foeShots = now.foeShots; if (a.block) { at('arrow-blocked', p.x, 0.55); a.block = 0; } last = {clashes, shots: new Set(foes)};
}
