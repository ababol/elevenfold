// The wind of a grate, made here from noise: a low whoosh that swells and dies away with the blow. No recording needed.
import {sound} from './sound.js';
const HEAR = 520; let noise = null;
export function wind(x, time, gain) {
  const d = x - p.x, far = Math.abs(d) / HEAR, bus = sound.box?.bus; if (!bus || !soundOn || far > 1) return; const ctx = bus.context, t = ctx.currentTime, end = t + time + 0.7;
  if (!noise) { noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate); const n = noise.getChannelData(0); let low = 0; for (let i = 0; i < n.length; i++) { low += (Math.random() * 2 - 1 - low) * 0.35; n[i] = low; } }
  const src = ctx.createBufferSource(), band = ctx.createBiquadFilter(), g = ctx.createGain(), side = ctx.createStereoPanner(), loud = gain * (1 - far) ** 1.4;
  src.buffer = noise; src.loop = true; band.type = 'bandpass'; band.Q.value = 0.8; side.pan.value = Math.max(-0.8, Math.min(0.8, d / 420));
  band.frequency.setValueAtTime(180, t); band.frequency.exponentialRampToValueAtTime(760, t + 0.25); band.frequency.linearRampToValueAtTime(520, t + time); band.frequency.exponentialRampToValueAtTime(140, end);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(loud, t + 0.12); g.gain.linearRampToValueAtTime(loud * 0.6, t + time); g.gain.exponentialRampToValueAtTime(0.0001, end);
  src.connect(band).connect(g).connect(side).connect(bus); src.start(t, Math.random() * 2); src.stop(end); src.onended = () => side.disconnect();
}
