// The empty page (story approved by Arnaud, 2026-12-27). It floats in paradise once all twelve musicians are together, and only then. On it the player writes their own tune, although Sella can't read a note.
// The arrow keys, two at once for the slanted ones, play eight notes that fit every chord of the band's song. The page is four bars long and goes round: what you play stays on it and comes back in the next round, until you keep it (E).
// Then the band plays its whole song with that tune, here and on the title screen from now on.
//   const page = createPage({still, onKeep});   page.open(); page.press(code, held); page.tick(dt); page.draw(pen, tools); page.close();
// Sounds: music/page-bed.mp3 = parts 9 and 10 of the band's song without its melody; music/page-notes.mp3 = the eight notes one after the other, a banjo note by ElevenLabs each.
const BARS = 4, SLOTS = BARS * 8, EACH = 1 / 3, ROUND = SLOTS * EACH, LONG = 128, NOTE = 1.8, NOTES = 8, KEY = 'elevenfold-tune'; // EACH: seconds of an eighth at 90 beats a minute, ROUND: the page once, NOTE: seconds of each note in its file
const BED = {file: 'music/page-bed.mp3', from: 0.1, loop: 2 * ROUND, volume: 0.6}, SONG = {file: 'music/band-12.mp3', from: 8 * ROUND, loop: LONG, volume: 0.5}, TUNE = 0.8; // from: where in the file it begins; the whole song begins with the part the page was written over
const PARTS = [2, 3, 6, 7, 8, 9]; // the parts of the song (twelve, each as long as the page) in which their tune is heard on the title screen and in paradise
// Which note an arrow is, from low to high: down is low, up is high, left is lower than right.
const WAYS = [['ArrowDown', 'ArrowLeft'], ['ArrowDown'], ['ArrowDown', 'ArrowRight'], ['ArrowLeft'], ['ArrowRight'], ['ArrowUp', 'ArrowLeft'], ['ArrowUp'], ['ArrowUp', 'ArrowRight']], TURN = [135, 90, 45, 180, 0, 225, 270, 315], COLOUR = ['#5b6fd6', '#4a90d9', '#35b0c4', '#3fb98a', '#8fbf4d', '#e3b341', '#ee8a3c', '#e2604f'];
export const noteOf = codes => { const on = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].filter(c => codes.has(c)); if (on.includes('ArrowUp') && on.includes('ArrowDown')) on.splice(on.indexOf('ArrowDown'), 1); if (on.includes('ArrowLeft') && on.includes('ArrowRight')) on.splice(on.indexOf('ArrowLeft'), 1); return WAYS.findIndex(w => w.length === on.length && w.every(c => on.includes(c))); };

/* ---------- their tune: 32 places, each empty or one of the eight notes ---------- */
let mine = null; const clean = t => Array.isArray(t) && t.length === SLOTS && t.some(n => n !== null) && t.every(n => n === null || Number.isInteger(n) && n >= 0 && n < NOTES) ? t : null;
export const tune = () => { if (mine) return mine; try { return mine = clean(JSON.parse(localStorage.getItem(KEY))); } catch { return null; } };
const keep = t => { mine = t; try { localStorage.setItem(KEY, JSON.stringify(t)); } catch {} };
const files = new Map(), fetched = f => { if (!files.has(f)) files.set(f, fetch(f).then(r => { if (!r.ok) throw Error(f); return r.arrayBuffer(); })); return files.get(f); }, sound = async (a, f) => a.decodeAudioData((await fetched(f)).slice(0));
// The whole song's length of nothing but their tune, so that it stays in step with the song for ever.
function written(a, notes, t) {
  const rate = 24000, b = a.createBuffer(1, LONG * rate, rate), out = b.getChannelData(0), L = notes.getChannelData(0), R = notes.numberOfChannels > 1 ? notes.getChannelData(1) : L, r = notes.sampleRate / rate, n = Math.floor(NOTE * rate);
  for (const part of PARTS) t.forEach((k, i) => { if (k === null) return; const at = Math.round((part * ROUND + i * EACH) * rate), from = k * NOTE * notes.sampleRate; for (let s = 0; s < n; s++) { const q = from + s * r, j = Math.floor(q), f = q - j; out[(at + s) % out.length] += 0.5 * ((L[j] + R[j]) * (1 - f) + ((L[j + 1] || 0) + (R[j + 1] || 0)) * f); } });
  return b;
}
// The title screen plays it too (menu.js calls this whenever its song begins). began: when the song was at its very beginning
window.band.tune = async (a, out, began) => {
  const t = tune(); if (!t) return; try { const b = written(a, await sound(a, 'music/page-notes.mp3'), t); if (a.state === 'closed') return; const s = a.createBufferSource(), g = a.createGain(), now = a.currentTime + 0.05; s.buffer = b; s.loop = true; g.gain.value = TUNE; s.connect(g).connect(out); s.start(now, (now - began) % LONG); } catch (e) { console.warn('Their tune can not be heard', e); }
};

export function createPage({onKeep}) {
  let on = false, slots = Array(SLOTS).fill(null), bed = null, notes = null, began = 0, waits = null, live = new Map(), told = -1, song = null, lit = [], pressed = -1, pressedAt = -9, clock = 0, loud = 1; // began: when round 0 of the page began. live: places that have just been played by hand, and when. told: the last place that was sent to the loudspeaker
  const time = () => bed?.at !== undefined ? audio.currentTime - (audio.outputLatency || 0) - began : -1, at = () => { const t = time(); return t < 0 ? -1 : t / EACH % SLOTS; };
  const begin = async S => { const me = {gain: audio.createGain(), S}; me.gain.gain.value = 0; me.gain.connect(audio.destination); const b = await sound(audio, S.file); const s = me.source = audio.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = S.from; s.loopEnd = Math.min(s.loopStart + S.loop, b.duration); s.connect(me.gain); me.at = audio.currentTime + 0.06; s.start(me.at, S.from); return me; };
  const stop = (me, soft = 0.3) => { if (!me) return; me.gain.gain.setTargetAtTime(0, audio.currentTime, soft); setTimeout(() => { try { me.source?.stop(); me.with?.stop(); } catch {} me.gain.disconnect(); }, 1800); };
  function sing(k, when = 0, gain = 1) { if (!notes || !soundOn) return; const s = audio.createBufferSource(), g = audio.createGain(); s.buffer = notes; g.gain.value = TUNE * gain; s.connect(g).connect(audio.destination); s.start(when, k * NOTE, NOTE - 0.02); }
  function play(k) {
    pressed = k; pressedAt = clock; if (window.KEEP) (window.heard ||= {})['page-' + k] = 1; sing(k); const t = at(); if (t < 0) return; const i = Math.round(t) % SLOTS; slots[i] = k; live.set(i, clock); lit[i] = clock; page.wrote++;
  }
  // By finger or mouse the page is written on directly: a tap on the lines puts a note there (or takes it away again), a tap on a coloured arrow plays it, the words below are buttons, and a tap beside the page leaves it as it is.
  const glass = document.createElement('div'); glass.style.cssText = 'position:absolute;inset:0;z-index:6;touch-action:none;cursor:pointer'; glass.hidden = true; let where = null; // where: what draw() has put in which place, in its own units
  glass.addEventListener('pointerdown', e => {
    e.preventDefault(); e.stopPropagation(); if (!on || !where) return; const turned = document.documentElement.classList.contains('turned'), r = glass.getBoundingClientRect(), [px, py, w, h] = turned ? [e.clientY - r.top, r.right - e.clientX, r.height, r.width] : [e.clientX - r.left, e.clientY - r.top, r.width, r.height], x = px / w * where.W, y = py / h * where.HIGH; // held upright, a phone shows the game turned a quarter (controls.js)
    const word = where.words.find(q => x > q.x - 12 && x < q.x + q.w + 12 && y > where.HIGH - 34); if (word) return page.press(word.code, []); if (x < where.x || x > where.x + where.w || y < where.y || y > where.y + where.h) return page.close();
    if (x < where.left - 8) { const a = (Math.atan2(y - where.cy, x - where.cx) * 180 / Math.PI + 360) % 360, k = TURN.findIndex(t => Math.abs((t - a + 540) % 360 - 180) <= 22.5); return play(Math.max(0, k)); }
    const i = Math.min(SLOTS - 1, Math.max(0, Math.round((x - where.first) / where.step))), k = Math.min(NOTES - 1, Math.max(0, Math.round((where.zero - y) / where.rise))); if (slots[i] === k) { slots[i] = null; return; } pressed = k; pressedAt = clock; sing(k); slots[i] = k; lit[i] = clock; live.set(i, clock); page.wrote++;
  });
  const cover = now => { if (now && !glass.isConnected) document.getElementById('game').append(glass); glass.hidden = !now; const pad = document.getElementById('touch'); if (pad) pad.style.visibility = now ? 'hidden' : ''; };
  const page = {
    wrote: 0, get on() { return on; }, get kept() { return !!song; }, get slots() { return slots; }, get heard() { return song?.at !== undefined ? Math.max(0, audio.currentTime - (audio.outputLatency || 0) - song.at) : null; }, get place() { return at(); },
    async open() {
      if (on) return; on = true; cover(true); if (slots.every(k => k === null)) slots = [...tune() || slots]; /* a page they left with Escape is still as it was */ page.wrote = 0; live.clear(); told = -1; stop(song); song = null; if (!audio) return; bed = null;
      try { const [b, n] = await Promise.all([begin(BED), notes || sound(audio, 'music/page-notes.mp3')]); notes = n; if (!on) return stop(b); bed = b; began = b.at; } catch (e) { console.warn('The page stays silent', e); }
    },
    /** codes: the keys that are down now. Two arrows within 45 ms are one slanted one */
    press(code, codes) {
      if (/^Arrow/.test(code)) { clearTimeout(waits?.timer); const all = new Set([...codes, code]), go = () => { waits = null; const k = noteOf(all); if (k >= 0 && on) play(k); }; if (all.size && [...all].filter(c => /^Arrow/.test(c)).length > 1) return go(); waits = {timer: setTimeout(go, 45)}; return; }
      if (code === 'KeyW') { slots.fill(null); live.clear(); page.wrote = 0; return; }
      if (code === 'KeyE') { if (!clean(slots)) return page.close(); keep([...slots]); page.close(); page.whole(); onKeep(); }
    },
    /** the band plays its whole song with their tune in it */
    async whole() {
      if (!audio || song) return; const me = song = {gain: audio.createGain()}; try {
        const [b, n] = await Promise.all([sound(audio, SONG.file), notes || sound(audio, 'music/page-notes.mp3')]); notes = n; if (song !== me) return; const s = me.source = audio.createBufferSource(), w = me.with = audio.createBufferSource(), g = audio.createGain(), t = audio.currentTime + 0.1; me.gain.gain.value = 0; me.gain.connect(audio.destination); g.gain.value = TUNE * 1.3;
        s.buffer = b; w.buffer = written(audio, n, tune()); s.loop = w.loop = true; s.loopEnd = Math.min(LONG, b.duration); s.connect(me.gain); w.connect(g).connect(me.gain); s.start(t, SONG.from); w.start(t, SONG.from); me.at = t;
      } catch (e) { console.warn('The band is silent', e); song = null; }
    },
    close() { if (!on) return; on = false; cover(false); clearTimeout(waits?.timer); stop(bed); bed = null; }, end() { page.close(); stop(song); song = null; },
    /** every picture. much: how loud it should be, 0 to 1 (the menu is open, the credits run) */
    tick(dt, much) {
      clock += dt; if (!audio) return; bed?.gain.gain.setTargetAtTime(BED.volume * much, audio.currentTime, 0.15); song?.gain.gain.setTargetAtTime(SONG.volume * much, audio.currentTime, 0.3); if (!on || !bed || !much) return;
      const next = Math.floor((audio.currentTime + 0.12 - began) / EACH); for (let i = Math.max(told + 1, next - 2); i <= next; i++) { told = i; const k = slots[i % SLOTS], by = live.get(i % SLOTS); if (k === null || i < 0) continue; if (by !== undefined && clock - by < ROUND / 2) continue; /* they have just played it themselves */ sing(k, Math.max(audio.currentTime, began + i * EACH), 0.85); }
      const now3 = at(); if (now3 >= 0) { const i = Math.floor(now3); if (slots[i] !== null && !(clock - (lit[i] ?? -9) < 1)) lit[i] = clock; }
    },
    /** the page itself, on the flat canvas over the picture (360 high) */
    draw({g, W, HIGH}, {round, text, clamp}) {
      if (!on) return; const w = Math.min(W - 24, 520), h = 128, x = (W - w) / 2, y = HIGH - h - 34, left = x + 84, wide = w - 84 - 20, up = k => y + h - 24 - k * 11.4, now3 = at(), slim = w < 420, finger = (document.getElementById('touch')?.hidden ?? true) === false;
      g.save(); g.shadowColor = 'rgba(40,20,10,.45)'; g.shadowBlur = 16; g.shadowOffsetY = 4; round(x, y, w, h, 7, '#fbf1da'); g.restore(); g.strokeStyle = 'rgba(178,132,72,.55)'; g.lineWidth = 1; g.beginPath(); g.roundRect(x + 4, y + 4, w - 8, h - 8, 5); g.stroke();
      g.strokeStyle = 'rgba(94,70,44,.34)'; g.lineWidth = 0.8; for (let i = 0; i < 5; i++) { const q = up(0.75 + i * 1.375); g.beginPath(); g.moveTo(left - 6, q); g.lineTo(left + wide, q); g.stroke(); } for (let b = 0; b <= BARS; b++) { const q = left - 6 + b * (wide + 6) / BARS; g.beginPath(); g.moveTo(q, up(0.75)); g.lineTo(q, up(6.25)); g.stroke(); }
      const xs = i => left + 4 + i * (wide - 8) / SLOTS; if (now3 >= 0) { const q = xs(now3), f = g.createLinearGradient(q - 26, 0, q, 0); f.addColorStop(0, 'rgba(255,186,88,0)'); f.addColorStop(1, 'rgba(255,186,88,.5)'); g.fillStyle = f; g.fillRect(Math.max(left - 6, q - 26), y + 12, Math.min(26, q - left + 6), h - 24); g.fillStyle = '#e2883a'; g.fillRect(q - 0.6, y + 12, 1.2, h - 24); }
      slots.forEach((k, i) => { if (k === null) return; const q = xs(i), r = up(k), glow = clamp(1 - (clock - (lit[i] ?? -9)) / 0.5, 0, 1); if (glow) { g.beginPath(); g.arc(q, r, 5 + glow * 6, 0, 7); g.fillStyle = `rgba(255,190,90,${0.55 * glow})`; g.fill(); } g.strokeStyle = '#3d2c22'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(q + 3.6, r - 1); g.lineTo(q + 3.6, r - 18); g.stroke(); g.save(); g.translate(q, r); g.rotate(-0.35); g.beginPath(); g.ellipse(0, 0, 4.5, 3.3, 0, 0, 7); g.fillStyle = COLOUR[k]; g.fill(); g.strokeStyle = '#3d2c22'; g.lineWidth = 0.8; g.stroke(); g.restore(); });
      where = {W, HIGH, x, y, w, h, left, first: xs(0), step: xs(1) - xs(0), zero: up(0), rise: 11.4, cx: x + 41, cy: y + h / 2, words: []};
      // the eight arrows, each in the colour of its note
      const cx = x + 41, cy = y + h / 2; for (let k = 0; k < NOTES; k++) { const a = TURN[k] * Math.PI / 180, hit = pressed === k ? clamp(1 - (clock - pressedAt) / 0.35, 0, 1) : 0; g.save(); g.translate(cx + Math.cos(a) * 21, cy + Math.sin(a) * 21); g.rotate(a); g.scale(1 + hit * 0.5, 1 + hit * 0.5); g.beginPath(); g.moveTo(7, 0); g.lineTo(-4, -5.4); g.lineTo(-4, 5.4); g.closePath(); g.fillStyle = COLOUR[k]; g.fill(); if (hit) { g.strokeStyle = '#3d2c22'; g.lineWidth = 1; g.stroke(); } g.restore(); }
      if (!slots.some(k => k !== null)) text(finger ? 'This page is empty. Tap a line.' : slim ? 'Play with the arrows' : 'This page is empty. Play it with the arrows.', left + wide / 2, y + h / 2 + 5, slim ? 11 : 13, 'center', '#7a5b3c', false);
      const cap = (word, q, r) => { round(q, r - 11.5, 15, 15, 3, '#f6efdb'); text(word, q + 7.5, r, 11, 'center', '#14363a', false); }, some = slots.some(k => k !== null), words = some ? [[keyName('KeyE'), 'Let the band play it'], [keyName('KeyW'), 'Empty page']] : [[keyName('KeyE'), 'Leave']]; g.font = '800 11px "Nunito Sans", system-ui, sans-serif';
      const long = words.map(q => 21 + g.measureText(q[1]).width), all = long.reduce((a, b) => a + b, 0) + 22 * (words.length - 1); let q = W / 2 - all / 2; words.forEach(([k, t], i) => { where.words.push({x: q, w: long[i], code: i ? 'KeyW' : 'KeyE'}); cap(k, q, HIGH - 14); text(t, q + 21, HIGH - 14, 11); q += long[i] + 22; });
    },
  };
  return page;
}
