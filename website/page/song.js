// The band's song, one instrument per floor, always in time with each other. Start it only from a click or a key.
//   const song = createSong('audio/');            path of this folder seen from the PAGE
//   await song.start();                            the clock starts (inside a click); nothing is heard yet
//   song.on(0); song.on(3, .8, 1.5);  song.off(0);  instrument 0..10 (= floor), gain, seconds of fade. Loads the file the first time (344 KB each)
//   song.on('bed', .65)                            the quiet song underneath (menu song);  song.on('full') = all eleven in ONE file (688 KB), if you don't need them apart
//   song.beat()                                    beats since the start, 1.5 a second (90 per minute), 4 to a bar; the loop is 64 beats. Feed it to musician.play(beats)
//   song.volume(0..1), song.stop(), song.level()   level: loudness now, 0..1, to move things
//   song.sfx('bow-shot-1', gain, rate)             a short sound from sfx/
export const NAMES = ['guitar', 'accordion', 'percussion', 'flute', 'handpan', 'trumpet', 'koto', 'double-bass', 'french-horn', 'cello', 'celesta'];
const LOOP = 128 / 3, EDGE = .15; // the files carry .15 s more on both sides, so the loop has no gap in any browser
export function createSong(base = 'audio/') {
  let c = null, out, meter, t0 = 0, data; const parts = {}, fx = {};
  const url = n => base + (n === 'bed' ? 'bed-menu-song' : n === 'full' ? 'full-band' : `stem-${String(n).padStart(2, '0')}-${NAMES[n]}`) + '.mp3';
  const get = u => fetch(u).then(r => { if (!r.ok) throw Error(u + ' ' + r.status); return r.arrayBuffer(); }).then(b => c.decodeAudioData(b));
  const S = {
    get running() { return !!c && c.state === 'running'; }, context: () => c,
    async start(from = 0) { if (!c) { c = new (window.AudioContext || window.webkitAudioContext)(); out = c.createGain(); const lim = c.createDynamicsCompressor(); lim.threshold.value = -6; lim.ratio.value = 12; meter = c.createAnalyser(); meter.fftSize = 512; data = new Uint8Array(256); out.gain.value = .5; out.connect(lim).connect(meter).connect(c.destination); t0 = c.currentTime + .05 - from; } await c.resume(); return S; },
    async load(n) { const p = parts[n] ||= {gain: null, want: 0}; if (!p.buffer) p.buffer = get(url(n)); const b = await p.buffer; if (!p.gain) { p.gain = c.createGain(); p.gain.gain.value = 0; p.gain.connect(out); const s = c.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = EDGE; s.loopEnd = EDGE + LOOP; s.connect(p.gain); const at = c.currentTime + .06; s.start(at, EDGE + ((at - t0) % LOOP + LOOP) % LOOP); p.source = s; } return p; },
    async on(n, gain = 1, fade = 1) { if (!c) return; (parts[n] ||= {gain: null}).want = gain; const p = await S.load(n), g = p.gain.gain, t = c.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(p.want, t + Math.max(.03, fade)); },
    off(n, fade = 1) { return S.on(n, 0, fade); },
    beat: () => c ? Math.max(0, (c.currentTime - t0) * 1.5) : 0,
    volume(v, fade = .3) { if (c) { const t = c.currentTime; out.gain.cancelScheduledValues(t); out.gain.setTargetAtTime(v * .5, t, fade / 3); } },
    level() { if (!meter) return 0; meter.getByteTimeDomainData(data); let m = 0; for (const x of data) m = Math.max(m, Math.abs(x - 128)); return Math.min(1, m / 90); },
    stop() { c?.suspend(); },
    async loop(name) { const b = await (fx[name] ||= get(`${base}sfx/${name}.mp3`)), s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0; s.connect(g).connect(out); s.start(); return g; },
    async sfx(name, gain = .7, rate = 1) { if (!c || c.state !== 'running') return; try { const b = await (fx[name] ||= get(`${base}sfx/${name}.mp3`)), s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = gain; s.connect(g).connect(out); s.start(); return s; } catch (e) { delete fx[name]; } },
  };
  return S;
}
