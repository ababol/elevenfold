// Phones: a song is unpacked piece by piece while it plays. Whole, one minute of it takes 23 MB, and at the end of the ground floor four songs lay unpacked side by side, just when iOS closed the page for taking more than its 2,048 MB (Arnaud's iPhone, 1 January 2027).
//   const b = await unroll(audio, bytes, from)      bytes: an mp3 file. from: seconds; what is heard first is unpacked already (left out: not). null: no mp3, unpack it whole
//   const s = player(audio, b)                      b: such a roll, or an ordinary AudioBuffer. s is used like an AudioBufferSourceNode: loop, loopStart, loopEnd, connect(), start(when, offset), stop(when), onended
// start(0, offset) begins as soon as the first piece is there. start(when, offset) keeps to the clock: a piece that comes late is entered where the song would be by then.
// s.heard = () => false: nobody hears it now, so nothing is unpacked, and the song goes on in silence.
const PIECE = 8, AHEAD = 5, JOIN = 0.004, SEAM = 0.001, LOOK = 250; // seconds of a piece, and how early the next one is laid out; how long one piece melts into the next, and the end of a loop into its beginning; ms between two looks
// An mp3 file consists of frames of 1152 points, and a decoder needs the few before a place to get that place right. START: what comes before the first point of the song (encoder 576, decoder 529). LEAD: points the browser's decoder adds (+) or takes away (-) in front of a piece. tests/tape.js measures both against the whole file.
const FRAME = 1152, BEFORE = 4, START = 1105, APPLE = typeof navigator !== 'undefined' && /AppleWebKit/.test(navigator.userAgent) && !/Chrome|Android/.test(navigator.userAgent), LEAD = APPLE ? -529 : 0; // Apple's takes the decoder's own 529 away (measured in iOS 26.2)
const KBIT = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], HZ = [44100, 48000, 32000];
/** where each frame begins, and how many points a second has */
export function frames(bytes) {
  const d = new DataView(bytes), at = []; let i = 0, rate = 0, first = 0; if (bytes.byteLength < 200) return null;
  if (d.getUint32(0) >>> 8 === 0x494433) i = 10 + (d.getUint8(6) << 21 | d.getUint8(7) << 14 | d.getUint8(8) << 7 | d.getUint8(9)); // names and pictures in front (ID3)
  while (i + 4 <= bytes.byteLength) {
    const h = d.getUint32(i), kbit = KBIT[h >>> 12 & 15], hz = HZ[h >>> 10 & 3]; if (h >>> 17 !== 0x7FFD || !kbit || !hz) break; /* MPEG 1, layer 3 */
    if (!at.length) { rate = hz; for (let k = i + 4; k < i + 40; k++) { const w = d.getUint32(k); if (w === 0x58696E67 || w === 0x496E666F) { first = k; break; } } } // "Xing" or "Info": this frame only says how long the song is
    at.push(i); i += Math.floor(144000 * kbit / hz) + (h >>> 9 & 1);
  }
  if (at.length < 20 || !first) return null; const n = d.getUint32(first + 4), lame = first + 8 + (n & 1 ? 4 : 0) + (n & 2 ? 4 : 0) + (n & 4 ? 100 : 0) + (n & 8 ? 4 : 0) + 21, gap = lame + 3 < bytes.byteLength ? d.getUint16(lame + 1) & 4095 : 0; at.shift(); at.push(Math.min(i, bytes.byteLength));
  return {at, rate, length: ((at.length - 1) * FRAME - 576 - gap) / rate};
}
const readers = new Map(), reader = rate => { if (!readers.has(rate)) readers.set(rate, new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 1, rate)); return readers.get(rate); };
/** from a to b, in seconds: {buffer, from: where a is in it} */
export async function piece(bytes, {at, rate}, a, b) {
  const first = Math.round(a * rate) + START, f = Math.max(0, Math.floor(first / FRAME) - BEFORE), z = Math.min(at.length - 1, Math.ceil((b * rate + START) / FRAME) + 1);
  return {buffer: await reader(rate).decodeAudioData(bytes.slice(at[f], at[z])), from: (first - f * FRAME + LEAD) / rate};
}
export async function unroll(audio, bytes, from = null) {
  const map = frames(bytes); if (!map) return null; const roll = {roll: true, duration: map.length, bytes, map, ready: null}; if (from !== null) await prime(roll, from).catch(() => {}); return roll;
}
const prime = async (roll, from) => { roll.ready = {a: from, b: Math.min(from + PIECE, roll.duration), ...await piece(roll.bytes, roll.map, from, Math.min(from + PIECE, roll.duration) + JOIN)}; };
export function player(audio, b) {
  if (!b.roll) return Object.assign(audio.createBufferSource(), {buffer: b}); const live = new Set(), out = audio.createGain(); let timer = 0, on = false, over = false, busy = false, pos = 0, time = 0, strict = true, seam = true, missed = 0; // pos: what comes next in the song, in seconds; time: when, on the player's clock
  const end = () => s.loop ? Math.min(s.loopEnd || b.duration, b.duration) : b.duration;
  function lay(q) { // puts a piece on the clock. false: it came too late to be heard at all
    const now = audio.currentTime + 0.005, late = strict ? Math.max(0, now - time) : 0; if (!strict) time = Math.max(now, time); if (q.a + late >= q.b - 0.05) return false;
    const src = audio.createBufferSource(), g = audio.createGain(), t = time + late, stop = time + q.b - q.a, fade = late || seam ? SEAM : JOIN, out_ = q.b >= end() - 1e-6 ? SEAM : JOIN; src.buffer = q.buffer; src.connect(g).connect(out);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + fade); if (q.b < b.duration - 1e-6) { g.gain.setValueAtTime(1, stop); g.gain.linearRampToValueAtTime(0, stop + out_); } src.start(t, q.from + late, stop - t + out_);
    live.add(src); src.onended = () => { live.delete(src); g.disconnect(); src.buffer = null; if (over && !live.size) s.onended?.(); }; strict = true; return true;
  }
  const next = q => { time += q.b - q.a; pos = q.b; seam = false; if (pos >= end() - 1e-6) { if (s.loop) { pos = s.loopStart; seam = true; } else finish(); } };
  const finish = () => { over = true; clearInterval(timer); if (!live.size) setTimeout(() => s.onended?.()); };
  async function look() {
    if (busy || over) return; busy = true;
    try {
      while (!over && time < audio.currentTime + AHEAD) {
        for (let n = 0; strict && time + Math.min(PIECE, end() - pos) < audio.currentTime && !over; n++) { if (n > 9999) return finish(); next({a: pos, b: Math.min(pos + PIECE, end())}); } if (over || strict && s.heard?.() === false) break; // what nobody heard is passed over
        const a = pos, z = Math.min(a + PIECE, end()), q = {a, b: z, ...await piece(b.bytes, b.map, a, z + JOIN)}; if (over) break; lay(q); next(q); missed = 0;
      }
    } catch (e) { if (++missed > 8) { console.warn('A song stopped', e); finish(); } } finally { busy = false; }
  }
  const s = {
    buffer: b, loop: false, loopStart: 0, loopEnd: 0, onended: null, heard: null, get on() { return live.size; }, // on: for tests
    connect: to => out.connect(to), disconnect: () => out.disconnect(),
    start(when = 0, offset = 0) { if (on) return; on = true; pos = offset; strict = when > 0; time = Math.max(when, audio.currentTime); timer = setInterval(look, LOOK);
      const q = b.ready; b.ready = null; if (q && Math.abs(q.a - pos) < 1e-4 && q.b <= end() + 1e-6) { lay(q); next(q); } look(); }, // the first piece is there: it begins in this very moment
    stop(when = 0) { if (over && !live.size) return; over = true; clearInterval(timer); for (const o of live) try { o.stop(Math.max(when, audio.currentTime)); } catch {} if (!live.size) setTimeout(() => s.onended?.()); },
  }; return s;
}
