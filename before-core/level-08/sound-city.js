// The sounds of the Eye and of the travel portals, the same in every level (levels-shared/tower-defence). sound.js calls startCity once and hearCity every frame; the sounds are in sounds/city/.
import {createSounds} from './sounds/sounds.js';
let box = null, was = null, voice = null; const HEAR = 520;
export async function startCity(audio) { box ||= await createSounds(audio, {gain: 0.5, base: new URL('./sounds/city/', import.meta.url).href}).catch(e => { console.warn('No sounds for the Eye', e); return null; }); }
const at = (name, x) => { const d = x - p.x, far = Math.abs(d) / HEAR; if (!name || !box || !soundOn || far > 1) return null; if (window.KEEP) (window.heard ||= {})[name] = (window.heard[name] || 0) + 1; return box.play(name, {pan: Math.max(-0.8, Math.min(0.8, d / 420)), gain: (1 - far) ** 1.4}); };
export function hearCity() {
  if (!box) return; const now = {orb: orb.mode, trip: trip && (trip.mode === 'go' && trip.t > 0.62 ? 'in' : trip.mode)}, o = was; was = now;
  if (!o || !soundOn || window.hush || state === 'ready' || state === 'paused') { voice?.stop(0.2); voice = null; if (state === 'ready') was = null; return; }
  if (now.trip !== o.trip && now.trip) at({go: 'gate-open', in: 'gate-enter', back: 'gate-arrive'}[now.trip], p.x); // the door opens, you step through while the light grows, it shuts behind you at the other end
  if (now.orb !== o.orb) { voice?.stop(0.25); voice = null; const v = at({wake: 'eye-wake', charge: 'eye-charge', fire: 'eye-beam', spent: 'eye-spent', dark: 'eye-dark', idle: o.orb === 'spent' && 'eye-ready'}[now.orb], orb.x + Math.max(-300, Math.min(300, p.x - orb.x))); if (now.orb === 'fire') voice = v; }
  if (now.orb === 'spent' && orb.t > 0.5 && !voice) voice = at('eye-refill', orb.x) || (Math.abs(orb.x - p.x) > HEAR ? null : {stop() {}});
}
