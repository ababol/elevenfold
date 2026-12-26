// What the shared main.js and sound.js take from level 6.
export {seeBoss, hearBoss} from './boss-sounds.js';
// Arnaud's picks of 24 December 2026: A by day, Lux in Tenebris at night, B for the Long Whisker. files: the first one the browser can read is used
const song = (name, loop, volume, o) => ({files: [{file: `music/${name}.ogg`, from: 0, loop}, {file: `music/${name}.mp3`, from: 0.15, loop}], volume, ...o});
export const MUSIC = {explore: song('level-06', 43.667438, 0.2), fight: song('fight', 64, 0.22), boss: song('boss-06', 83.997313, 0.22, {fresh: true})};
// The canal's own sounds, made with ElevenLabs. The town by night is heard at every hour (hearFirst), so the shared loops for day and night stay silent.
export const BANK = './sounds/canal/', AIR = {day: 'silence', night: 'silence'};
export const VOICES = {
  fantail: {warn: 'fantail-warn', act: 'fantail-leap', down: 'fantail-down'},
  imp: {warn: 'imp-warn', act: 'imp-oar', down: 'imp-down'},
  mink: {warn: 'mink-warn', act: 'mink-charge', down: 'mink-down'},
  lantern: {warn: 'lantern-warn', act: 'lantern-spit', down: 'lantern-down'},
  toad: {warn: 'toad-warn', act: 'toad-drum', down: 'toad-down'},
};
// The canal, the birds and the fireworks. Called before the shared sounds (a = what the rules asked for since the last picture).
const splashed = new WeakSet(), known = new WeakMap(); let bang = null, clang = -1e9;
window.boom = x => bang?.('firework', p.x + Math.max(-300, Math.min(300, x / 0.05 - p.x)), 0.5); // view/sparks.js, when one opens
export function hearFirst({a, at, loop}) {
  bang = at; const play = state === 'play', day = clock.part === 'day' || clock.part === 'dusk'; loop('town-night-loop', play ? day ? 0.25 : 0.5 : 0); loop('canal-loop', play ? 0.3 : 0);
  for (const s of splashes) if (!splashed.has(s)) { splashed.add(s); at(s.big > 2 ? 'bird-dive' : s.big === 2 ? 'whisker-dive' : s.big > 1.5 ? 'bird-dive' : s.big > 1 ? 'bird-rise' : 'arrow-splash', s.x, s.big > 1 ? 0.9 : 0.8); }
  for (const b of flock) { const was = known.get(b); if (b.mode === 'fly' && was === 'perch' || b.mode === 'dive' && was !== 'dive' && Math.random() < 0.5) at('bird-call', b.x, 0.5); known.set(b, b.mode); }
  if (a.block && awake()) { const t = performance.now(); if (t - clang < 600) a.block = 0; else clang = t; } // the knights' blows on the boss would ring without a pause
}
