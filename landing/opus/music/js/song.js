// The band's song, after kit/audio/song.js: one clock, eleven instruments apart, always in time. Added: a start on the beat, a jump to a bar, a muffled door, a mixer, and notes for the letters.
const NAMES = ['guitar', 'accordion', 'percussion', 'flute', 'handpan', 'trumpet', 'koto', 'double-bass', 'french-horn', 'cello', 'celesta'];
const LOOP = 128 / 3, EDGE = .15, SCALE = [277.18, 311.13, 349.23, 415.3, 466.16, 554.37, 622.25, 698.46]; // D flat, five notes: they fit every bar of the song
export function createSong(base) {
  let c = null, out, band, door, meter, t0 = 0, data, wind; const parts = {}, fx = {}, soft = {};
  const file = n => `${base}stem-${String(n).padStart(2, '0')}-${NAMES[n]}.mp3`;
  const get = u => fetch(u).then(r => { if (!r.ok) throw Error(u + ' ' + r.status); return r.arrayBuffer(); }).then(b => c.decodeAudioData(b));
  const play = p => { const s = c.createBufferSource(), at = c.currentTime + .06; s.buffer = p.data; s.loop = true; s.loopStart = EDGE; s.loopEnd = EDGE + LOOP; s.connect(p.gain); s.start(at, EDGE + ((at - t0) % LOOP + LOOP) % LOOP); p.source = s; };
  const S = {
    get running() { return !!c && c.state === 'running'; }, context: () => c, parts,
    async start(beat = 0) {
      if (!c) {
        c = new (window.AudioContext || window.webkitAudioContext)(); out = c.createGain(); band = c.createGain(); door = c.createBiquadFilter(); door.type = 'lowpass'; door.frequency.value = 20000; door.Q.value = .4;
        const lim = c.createDynamicsCompressor(); lim.threshold.value = -6; lim.ratio.value = 12; meter = c.createAnalyser(); meter.fftSize = 512; data = new Uint8Array(256);
        out.gain.value = .62; band.connect(door).connect(out); out.connect(lim).connect(meter).connect(c.destination); t0 = c.currentTime + .05 - beat / 1.5;
      }
      await c.resume(); return S;
    },
    load(n) { const p = parts[n] ||= {}; return p.ready ||= get(file(n)).then(b => { p.data = b; p.gain = c.createGain(); p.gain.gain.value = 0; p.gain.connect(band); play(p); return p; }).catch(e => { p.ready = null; throw e; }); },
    /** instrument n to this gain, at a moment of the clock (seconds), over some seconds */
    async set(n, gain, at = 0, fade = .08) { if (!c) return; const p = parts[n] ||= {}; const turn = p.turn = (p.turn || 0) + 1; await S.load(n); if (turn !== p.turn) return; const g = p.gain.gain, t = Math.max(at, c.currentTime); g.cancelScheduledValues(t); g.setValueAtTime(p.now || 0, t); g.linearRampToValueAtTime(gain, t + fade); p.now = gain; },
    now: () => c.currentTime, beat: () => c ? Math.max(0, (c.currentTime - t0) * 1.5) : 0,
    /** seconds until the next whole beat */
    next: () => { const b = (c.currentTime - t0) * 1.5; return (Math.ceil(b + .12) - b) / 1.5; },
    /** the whole band stops for a breath and comes in again at this beat of the song */
    jump(beat, breath = .67) { const at = c.currentTime + breath, g = band.gain; g.cancelScheduledValues(c.currentTime); g.setTargetAtTime(0, c.currentTime, .03); g.setValueAtTime(0, at - .02); g.linearRampToValueAtTime(1, at + .02);
      setTimeout(() => { t0 = at - beat / 1.5; for (const p of Object.values(parts)) if (p.source) { p.source.stop(); play(p); } }, breath * 500); return breath; },
    muffle(k) { if (c) door.frequency.setTargetAtTime(20000 * Math.pow(.016, k), c.currentTime, .12); },
    level() { if (!meter) return 0; meter.getByteTimeDomainData(data); let m = 0; for (const x of data) m = Math.max(m, Math.abs(x - 128)); return Math.min(1, m / 90); },
    sleep(k) { if (c) k ? c.suspend() : c.resume(); },
    async sfx(name, gain = .6, rate = 1) { if (!S.running) return; try { const b = await (fx[name] ||= get(`${base}sfx/${name}.mp3`)), s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = gain; s.connect(g).connect(out); s.start(); return s; } catch { delete fx[name]; } },
    async air(gain) { if (!S.running) return; if (!wind) { wind = c.createGain(); wind.gain.value = 0; wind.connect(out); try { const b = await get(base + 'sfx/ship-wind-loop.mp3'), s = c.createBufferSource(); s.buffer = b; s.loop = true; s.connect(wind); s.start(); } catch {} } wind.gain.setTargetAtTime(gain, c.currentTime, .6); },
    /** one note of a letter: string, bell, skin or breath */
    note(i, kind = 'string', gain = .22) {
      if (!S.running) return; const f = SCALE[i % SCALE.length], t = c.currentTime, key = kind + i;
      if (kind === 'string') { let b = soft[key]; if (!b) { const n = Math.round(c.sampleRate * 1.6), N = Math.round(c.sampleRate / f), r = new Float32Array(N).map(() => Math.random() * 2 - 1); b = soft[key] = c.createBuffer(1, n, c.sampleRate); const d = b.getChannelData(0); for (let k = 0; k < n; k++) { const j = k % N; d[k] = r[j]; r[j] = (r[j] + r[(j + 1) % N]) * .4985; } for (let k = 0; k < 2400; k++) d[n - 1 - k] *= k / 2400; } const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; g.gain.value = gain; s.connect(g).connect(out); s.start(); return; }
      for (const [m, a, l] of kind === 'bell' ? [[2, 1, 1.4], [4, .35, .7], [6.02, .16, .4]] : kind === 'skin' ? [[.42, 2.6, .28]] : [[1, .8, .6], [2, .22, .5]]) { const o = c.createOscillator(), g = c.createGain(); o.type = kind === 'breath' ? 'triangle' : 'sine'; o.frequency.setValueAtTime(f * m * (kind === 'skin' ? 1.6 : 1), t); if (kind === 'skin') o.frequency.exponentialRampToValueAtTime(f * m, t + .06); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain * a, t + (kind === 'breath' ? .06 : .004)); g.gain.exponentialRampToValueAtTime(.0004, t + l); o.connect(g).connect(out); o.start(t); o.stop(t + l + .05); }
    },
  };
  return S;
}
