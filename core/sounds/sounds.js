// Plays the sounds listed in sounds.json. No dependency, works with any Web Audio setup.
//
//   import { createSounds } from '../assets/sounds/sounds.js';
//   const sfx = await createSounds(audioContext, { gain: 0.5 });   // next to music at gain 0.4
//   sfx.play('bow-shot');
//   sfx.play('enemy-death', { pan: -0.4, gain: 0.7 });             // to the left, further away
//   const wings = sfx.play('enemy-wings-loop');  wings.stop();     // loops run until stop()
export async function createSounds(ctx, { gain = 0.5, output = ctx.destination, base = new URL('./', import.meta.url).href, voices = 28, spare = false } = {}) { // spare: for phones. Unpacked, all sounds together are 116 MB, so only the short ones (31 MB) are ready from the start; a longer one is unpacked when it is played and forgotten after a minute without it
  const {sounds: list, pack} = await (await fetch(base + 'sounds.json')).json(), all = pack && fetch(base + 'all.mp3').then(r => r.arrayBuffer()); // pack: every sound in one file, {name: [start, length]} (tools/pack_sounds.py)
  const bus = ctx.createGain();
  bus.gain.value = gain;
  bus.connect(output);
  const buffers = {}, last = {}, live = new Set();

  // Every file loads by itself, so a missing one never stops the others. play() is silent until its file is there.
  const asked = new Map(), waits = new Map(), load = (name, i) => { const key = name + i; if (!asked.has(key)) asked.set(key, unpack(name, i, list[name].files[i]).then(() => { asked.delete(key); return buffers[name][i]; })); return asked.get(key); };
  const forget = (name, i) => { const key = name + i; clearTimeout(waits.get(key)); waits.set(key, setTimeout(() => { buffers[name][i] = undefined; }, 60000)); }; // who still plays it keeps it
  async function unpack(name, i, file) {
      try { buffers[name][i] = await ctx.decodeAudioData(pack?.[file] ? (await all).slice(pack[file][0], pack[file][0] + pack[file][1]) : await (await fetch(base + file)).arrayBuffer()); }
      catch (e) { console.warn('sound not loaded:', file, e); }
  }
  const long = file => spare && pack?.[file]?.[1] > 15000; // bytes: a second and a half
  const ready = Promise.all(Object.entries(list).map(([name, s]) => { buffers[name] = []; return Promise.all(s.files.map((file, i) => long(file) || load(name, i))); }));

  function play(name, { gain = 1, pan = 0, rate = 1, fade = 0 } = {}) {
    const s = list[name], none = { stop() {}, rate() {}, gain() {} };
    if (!s) { if (name !== 'silence') console.warn('unknown sound:', name); return none; } // silence: a level that wants none
    const now = ctx.currentTime, l = last[name] || (last[name] = { t: -9, i: -1 });
    if (s.gap && (now - l.t) * 1000 < s.gap) return none;
    let set = s.files.map((_, i) => i).filter(i => buffers[name][i] || long(s.files[i]));
    if (!set.length || gain <= 0.001) return none;
    if (set.length > 1) set = set.filter(i => i !== l.i);                 // never the same take twice in a row
    const i = set[Math.random() * set.length | 0];
    if (!s.loop && live.size >= voices) live.values().next().value.stop(); // the oldest one makes room
    l.t = now; l.i = i;

    const src = ctx.createBufferSource(), g = ctx.createGain();
    src.playbackRate.value = rate * (1 + (Math.random() * 2 - 1) * (s.vary || 0));
    g.gain.setValueAtTime(fade ? 0 : gain, now);
    if (fade) g.gain.linearRampToValueAtTime(gain, now + fade);
    let end = g;
    if (pan) { end = ctx.createStereoPanner(); end.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(end); }
    src.connect(g); end.connect(bus);
    let on = false, off = false; const begin = b => {
      if (off || !b || !s.loop && ctx.currentTime - now > 0.4) return void live.delete(voice); src.buffer = b; on = true; // a sound that comes too late says something wrong
      if (s.loop) { src.loop = true; src.loopStart = s.loopStart; src.loopEnd = s.loopEnd; src.start(now, s.loopStart); } else src.start(now);
    };

    const voice = {
      stop(out = 0.04) {
        const t = ctx.currentTime;
        live.delete(voice); off = true; if (!on) return;
        g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, out / 3); src.stop(t + out * 2);
      },
      rate(v) { src.playbackRate.setTargetAtTime(v, ctx.currentTime, 0.05); },
      gain(v) { g.gain.setTargetAtTime(v, ctx.currentTime, 0.05); },
    };
    if (!s.loop) live.add(voice);
    src.onended = () => { live.delete(voice); end.disconnect(); };
    const b = buffers[name][i]; if (b) begin(b); else load(name, i).then(begin); if (long(s.files[i])) forget(name, i);
    return voice;
  }

  return { play, ready, list, bus, volume(v) { bus.gain.setTargetAtTime(v, ctx.currentTime, 0.03); } };
}
