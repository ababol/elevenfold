// What runs on the TV in paradise: the credits. One long picture is painted once and then only pushed upwards, so it costs nothing while you watch.
// To change the credits: LINES. '#' = big, '-' = a heading, anything else is a line; '' = a gap.
import * as T from 'three';
export const LINES = ['#ElevenFold', 'Eleven floors, one archer', '', '', '-A game by', 'Arnaud Babol', '', '-3D models', 'Astra 6.3', '', '-Code, worlds and rules', 'Claude Opus 5.6', '', '-Music, voices of things, noise', 'ElevenLabs', '', '',
  '#The cast', '', '-The archer', 'Sella', '', '-The people of the camp', 'Wren  ·  Tobin  ·  Noor  ·  Idris', 'Mei  ·  Ren  ·  Marta  ·  Aldo', 'and their children', '', '-Monsters, now friends', 'Lens Rat and her pup', 'Star Midge  ·  Moon Sail', 'Dial Mantis  ·  Ring Beetle', '', '-The one who was very angry', 'The Long Comet', '', '',
  '#The floors', '', 'The Glasshouse Garden', 'The Threshing Plain', 'The Breathing Wood', 'The Hanging Sawmill', 'The Pearl Lowlands', 'Cormorant Night', 'Canyon of Twins', 'Bubble Trench', 'Aurora Works', 'The Library of Silk', 'The Last Hunt', 'Night Meridian', '', '',
  '#Made with', '', 'three.js, MIT licence', 'meshoptimizer, MIT licence', 'Figtree, Nunito Sans and Cinzel,', 'SIL Open Font License', '', '', 'No dragon was hurt.', 'It only wanted to dance.', '', '', '#Thank you', 'for climbing all the way up', '', '', ''];
const WIDE = 768, SHOW = 480, STEP = 46, FAST = 46; // pixels: width of the picture, how much of it the TV shows, a line, a second
export function credits() {
  const tall = SHOW + LINES.reduce((h, l) => h + (l[0] === '#' ? 96 : l ? STEP : 34), 0) - 130, c = Object.assign(document.createElement('canvas'), {width: WIDE, height: Math.min(4096, tall)}), k = c.height / tall, g = c.getContext('2d'); g.scale(1, k);
  const back = g.createLinearGradient(0, 0, 0, tall); ['#1b1040', '#3a1a5e', '#162a5c', '#4a1d52', '#1b1040'].forEach((q, i) => back.addColorStop(i / 4, q)); g.fillStyle = back; g.fillRect(0, 0, WIDE, tall); for (let i = 0; i < 260; i++) { const r = n => { const v = Math.sin(i * 91.7 + n * 47.3) * 43758.5; return v - Math.floor(v); }; g.fillStyle = `rgba(255,240,214,${0.12 + 0.4 * r(3)})`; g.fillRect(r(1) * WIDE, r(2) * tall, 1.5 + 2 * r(4), 1.5 + 2 * r(4)); }
  g.textAlign = 'center'; g.textBaseline = 'middle'; let y = SHOW * 0.55; for (const l of LINES) { if (l[0] === '#') { y += 48; g.font = '700 74px Garden, system-ui, sans-serif'; g.fillStyle = '#ffd76a'; g.fillText(l.slice(1), WIDE / 2, y, WIDE - 60); y += 48; } else if (!l) y += 34; else { y += STEP / 2; const head = l[0] === '-'; g.font = `700 ${head ? 27 : 38}px Garden, system-ui, sans-serif`; g.fillStyle = head ? '#ff9fc4' : '#fff3df'; g.fillText(head ? l.slice(1) : l, WIDE / 2, y, WIDE - 60); y += STEP / 2; } }
  const texture = new T.CanvasTexture(c); texture.colorSpace = T.SRGBColorSpace; texture.anisotropy = 8; texture.wrapT = T.RepeatWrapping; texture.repeat.set(1, SHOW / tall); let at = 0, wait = 0, speed = 0, push = 0; const way = tall - SHOW;
  return {texture, long: way / FAST, restart() { at = speed = push = 0; wait = 2.2; },
    // It rolls by itself. hand: 1 = quickly on, -1 = quickly back (Arnaud, 2026-12-24), quicker the longer it is held; roll() is the mouse wheel. It waits a moment at the last words, then starts again.
    update(dt, hand = 0) {
      const want = hand * Math.min(1500, 500 + Math.abs(speed) * 1.6); if (speed * hand < 0) speed = 0; speed = hand ? speed + (want - speed) * (1 - Math.exp(-dt * 5)) : speed * Math.exp(-dt * 14); const step = push * (1 - Math.exp(-dt * 14)); push -= step;
      if (hand || Math.abs(push) > 2) { at += speed * dt + step; wait = at >= way ? 5 : 0.6; } else { at += speed * dt + step; if (wait > 0) wait -= dt; else if (at >= way) { at = 0; wait = 2.2; } else if ((at += FAST * dt) >= way) wait = 5; }
      at = Math.min(way, Math.max(0, at)); texture.offset.y = 1 - (at + SHOW) / tall;
    }, roll(pixels) { push = Math.max(-way, Math.min(way, push + pixels)); }, get at() { return at / way; }, free() { texture.dispose(); }};
}
