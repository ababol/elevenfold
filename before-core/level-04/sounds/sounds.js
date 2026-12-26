// Plays the sounds listed in sounds.json. No dependency, works with any Web Audio setup.
//
//   import { createSounds } from '../assets/sounds/sounds.js';
//   const sfx = await createSounds(audioContext, { gain: 0.5 });   // next to music at gain 0.4
//   sfx.play('bow-shot');
//   sfx.play('enemy-death', { pan: -0.4, gain: 0.7 });             // to the left, further away
//   const wings = sfx.play('enemy-wings-loop');  wings.stop();     // loops run until stop()
export async function createSounds(ctx, { gain = 0.5, output = ctx.destination, base = new URL('./', import.meta.url).href, voices = 28 } = {}) {
  const {sounds: list, pack} = await (await fetch(base + 'sounds.json')).json(), all = pack && fetch(base + 'all.mp3').then(r => r.arrayBuffer()); // pack: every sound in one file, {name: [start, length]} (tools/pack_sounds.py)
  const skip = pack ? (await all).byteLength - Math.max(...Object.values(pack).map(([at, long]) => at + long)) : 0; // saving all.mp3 can put a block about its origin in front of the sounds, which moves them all
  const bus = ctx.createGain();
  bus.gain.value = gain;
  bus.connect(output);
  const buffers = {}, last = {}, live = new Set();

  // Every file loads by itself, so a missing one never stops the others. play() is silent until its file is there.
  const ready = Promise.all(Object.entries(list).map(([name, s]) => {
    buffers[name] = [];
    return Promise.all(s.files.map(async (file, i) => {
      try { buffers[name][i] = await ctx.decodeAudioData(pack?.[file] ? (await all).slice(skip + pack[file][0], skip + pack[file][0] + pack[file][1]) : await (await fetch(base + file)).arrayBuffer()); }
      catch (e) { console.warn('sound not loaded:', file, e); }
    }));
  }));

  function play(name, { gain = 1, pan = 0, rate = 1, fade = 0 } = {}) {
    const s = list[name], none = { stop() {}, rate() {}, gain() {} };
    if (!s) { console.warn('unknown sound:', name); return none; }
    const now = ctx.currentTime, l = last[name] || (last[name] = { t: -9, i: -1 });
    if (s.gap && (now - l.t) * 1000 < s.gap) return none;
    let set = s.files.map((_, i) => i).filter(i => buffers[name][i]);
    if (!set.length || gain <= 0.001) return none;
    if (set.length > 1) set = set.filter(i => i !== l.i);                 // never the same take twice in a row
    const i = set[Math.random() * set.length | 0];
    if (!s.loop && live.size >= voices) live.values().next().value.stop(); // the oldest one makes room
    l.t = now; l.i = i;

    const src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = buffers[name][i];
    src.playbackRate.value = rate * (1 + (Math.random() * 2 - 1) * (s.vary || 0));
    g.gain.setValueAtTime(fade ? 0 : gain, now);
    if (fade) g.gain.linearRampToValueAtTime(gain, now + fade);
    let end = g;
    if (pan) { end = ctx.createStereoPanner(); end.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(end); }
    src.connect(g); end.connect(bus);
    if (s.loop) { src.loop = true; src.loopStart = s.loopStart; src.loopEnd = s.loopEnd; src.start(now, s.loopStart); }
    else src.start(now);

    const voice = {
      stop(out = 0.04) {
        const t = ctx.currentTime;
        live.delete(voice);
        g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, out / 3); src.stop(t + out * 2);
      },
      rate(v) { src.playbackRate.setTargetAtTime(v, ctx.currentTime, 0.05); },
      gain(v) { g.gain.setTargetAtTime(v, ctx.currentTime, 0.05); },
    };
    if (!s.loop) live.add(voice);
    src.onended = () => { live.delete(voice); end.disconnect(); };
    return voice;
  }

  return { play, ready, list, bus, volume(v) { bus.gain.setTargetAtTime(v, ctx.currentTime, 0.03); } };
}
