// What the shared main.js and sound.js take from level 7.
import {sound} from './sound.js';
export {seeBoss, hearBoss} from './boss-sounds.js';
// files: the first one the browser can read is used
export const MUSIC = {
  explore: {files: [{file: 'music/explore.ogg', from: 0, loop: 28.790563}, {file: 'music/explore.mp3', from: 0.15, loop: 28.790563}], volume: 0.2}, // song G for this level (Arnaud, 2026-12-24)
  fight: {files: [{file: 'music/fight.ogg', from: 0, loop: 64}, {file: 'music/fight.mp3', from: 0.15, loop: 64}], volume: 0.22}, // the nights: Lux in Tenebris (Arnaud, 2026-12-23)
  boss: {files: [{file: 'music/boss.ogg', from: 0, loop: 30.473854}, {file: 'music/boss.mp3', from: 0.15, loop: 30.473854}], volume: 0.22, fresh: true}, // song G for the Fossil Eater (Arnaud, 2026-12-24)
};
// The canyon's own sounds, made with ElevenLabs.
export const BANK = './sounds/canyon/', AIR = {day: 'canyon-day-loop', night: 'canyon-night-loop'};
export const VOICES = {
  hopper: {warn: 'hopper-warn', act: 'hopper-leap', down: 'hopper-down'},
  lizard: {warn: 'lizard-warn', act: 'lizard-snap', down: 'lizard-down'},
  hook: {warn: 'hook-cry', act: 'hook-dive', down: 'hook-down'},
  coil: {warn: 'coil-warn', act: 'coil-roll', down: 'coil-down'},
  crab: {warn: 'crab-warn', act: 'crab-slam', down: 'crab-down'},
};
// A hoop: a drop into deep water with a ring to it, made here. One note going in, a higher one coming out.
function drip(x, gain) {
  const bus = sound.box?.bus, d = x - p.x, far = Math.abs(d) / 520; if (!bus || !soundOn || far > 1) return; const ctx = bus.context, t = ctx.currentTime, side = ctx.createStereoPanner(), out = ctx.createGain(); side.pan.value = Math.max(-0.8, Math.min(0.8, d / 420)); out.gain.value = gain * (1 - far) ** 1.4; out.connect(side).connect(bus);
  for (const [at, from, to, len, loud] of [[0, 220, 620, 0.16, 0.5], [0.05, 740, 740, 0.7, 0.16], [0.05, 1112, 1110, 0.5, 0.07], [0.11, 988, 988, 0.8, 0.13]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(from, t + at); o.frequency.exponentialRampToValueAtTime(to, t + at + len * 0.5); g.gain.setValueAtTime(0.0001, t + at); g.gain.exponentialRampToValueAtTime(loud, t + at + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + at + len); o.connect(g).connect(out); o.start(t + at); o.stop(t + at + len + 0.02); }
  setTimeout(() => side.disconnect(), 1200);
}
// The river, the hoops and the lizards' plates. Called before the shared sounds (a = what the rules asked for since the last picture).
let plates = new Set(), lastHoop = 0;
export function hearFirst({a, at, loop}) {
  const play = state === 'play'; loop('river-loop', play ? 0.16 : 0);
  if (a.hoop) {
    if (boss.act && boss.wave?.t > 0.55) { const t = performance.now(); if (t - lastHoop > 300) { lastHoop = t; at('eater-portal', p.x, 0.4); } drip(p.x, 0.4); }
    else { const h = hoops.flatMap(h => [h.lo, h.hi]).filter(o => o.wave > 0.6).sort((x, y) => Math.abs(x.x - p.x) - Math.abs(y.x - p.x))[0]; at('hoop', h?.x, 0.9); drip(h?.x ?? p.x, 0.4); }
  }
  const bare = new Set(mobs.filter(m => m.bare > 0)); for (const m of bare) if (!plates.has(m)) at('lizard-plate', m.x, 0.8); plates = bare;
}
