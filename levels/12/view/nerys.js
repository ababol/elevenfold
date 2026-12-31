// Nerys, the last musician, found inside the last boss (rules/nerys.js): how that is shown. The camera, her words on the screen and in the air, how she looks up and speaks, the question at the way out, and the flame that flies down to her.
//   const nerys = createNerys({halo, flame, scene, still});   nerys.view(at): the place of the camera   nerys.draw(): once a picture   nerys.hud(pen, tools): true while nothing else may stand on the screen
import {X, Y, lerp} from './kit.js';
import {look} from './mate.js';
const FILE = 'voice/nerys.mp3', LOUD = 0.8; // her voice: ElevenLabs v4, picked by Arnaud on 28 December 2026; words of 29 December, one take
// from, to: seconds of the voice. said: how long the words take, their letters come with them.
const LINES = [[0, 2.24, 1.37, 'There were twelve of us.'], [2.27, 3.99, 1.0, 'I was the voice.'], [4.02, 6.73, 1.9, 'I wanted people to hear only me.'], [6.76, 8.44, 1.46, 'The dragon promised me that,'], [8.47, 10.24, 0.9, 'if I woke it up.'], [10.27, 12.23, 0.8, 'So I did.'], [12.26, 14.09, 1.46, 'It locked up all the others,'], [14.12, 15.37, 1.0, 'and kept me inside,'], [15.4, 17.5, 1.12, 'to sing for it alone.'], [17.53, 19.93, 1.44, 'That song you heard in the fight…'], [19.96, 21.67, 0.66, 'That was me.'], [21.7, 23.41, 1.02, 'The stairs are open.'], [23.44, 25.88, 1.18, 'You don’t have to forgive me.']];
// How far her mouth is open, 24 times a second, 0 to 9: the loudness of the file. So she speaks with the sound turned off as well.
const MOUTH = '00134211102411124421112111211122221000000010000000000024542223302200122211122211000000000000000001662596347101444015403431226451035456566544444321000000000000000001832699829980233199895421554225431121110001311344145202222321001100000000000000000013441335420344320211000000000000000000000000000004917999611599100099779549699814642243210000000561336104297208885442423211010364555979411544222644554322100000000000000000000000274166799999899359973886511155542022100000000000000000000134111542544442100000000000000000000000000014574299976675774102432100000000000000000137305975342541042114024311233210000';
// The camera while she speaks. from: second of the voice; right, up: metres from her knees; far: metres away, and by how many it comes closer.
const SHOTS = [[0, 1, 1.23, 6.2, 0.5], [4, 0.05, 0.88, 3.4, 0.8], [12.24, 0.8, 1.58, 7.2, 0.4], [14.1, 0.1, 0.93, 2.6, 0.25], [17.5, 0.05, 0.9, 3.2, 0.5], [21.7, 3.2, 2.48, 11.5, 0.8], [26.7, 0, 0, 0, 0]];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), soft = v => { v = clamp(v); return v * v * (3 - 2 * v); };

export function createNerys({halo, flame, scene, still}) {
  const fire = flame(), glow = halo('#ffc06a', 2.4); fire.visible = glow.visible = false; scene.add(fire, glow);
  const here = () => !!mate && mate.free === null && state !== 'ready' && state !== 'loading', speaks = () => here() && !mate.told && mate.tale !== undefined;
  let film = 0, last = null, asks = 0; const mix = (a, b, k) => ({cx: lerp(a.cx, b.cx, k), cy: lerp(a.cy, b.cy, k), high: lerp(a.high, b.high, k), dist: lerp(a.dist, b.dist, k)});

  /* ---------- the camera: to the heart as it sinks, then close to her, then back to whoever plays. At the question it holds both, the top of the stairs and her ---------- */
  function shot() {
    const x = X(mate.x), y = Y(standAt(mate.x)), t = mate.age;
    if (mate.tale === undefined) return {k: soft((t - 1.6) / 2.4), cx: x - 0.3 * (1 - soft((t - 5) / 1)) + 0.7 * soft((t - 5) / 1), cy: y + 1.75 - 0.4 * soft((t - 5) / 1), high: 0.5, dist: lerp(15, 9, soft((t - 3) / 3))};
    const i = SHOTS.findIndex(s => s[0] > mate.tale) - 1, [from, right, up, far, near] = SHOTS[i < 0 ? SHOTS.length - 2 : i], q = clamp((mate.tale - from) / ((SHOTS[i + 1]?.[0] ?? 26.7) - from)); return {k: 1, cx: x + right, cy: y + up, high: 0.12, dist: far - near * (still ? 0.5 : q)};
  }
  function view(at, dt, snap) {
    const asked = here() && (mate.ask || mate.gift); if (here() && !mate.told) { last = shot(); film = last.k; return mix(at, last, film); }
    film = snap || !mate ? 0 : Math.max(0, film - dt / 1.1); asks = clamp(asks + (asked ? dt / 0.7 : -dt / 0.9)); if (snap && !asked) asks = 0;
    if (film > 0 && last) at = mix(at, last, soft(film)); if (!asks || !gate) return at;
    const foot = X(gate.foot), y = Y(standAt(gate.foot - 5)); return mix(at, {cx: foot - 4.2 + 3.9, cy: y + 3.2, high: 0.3, dist: 13 - Math.min(1, (mate?.ask?.t || 0) / 6)}, soft(asks));
  }

  /* ---------- her voice. It follows the rules, not the other way round: after a pause, a hitch or a saved game it goes on at the right word ---------- */
  let file = null, sound = null; const quiet = () => { if (!sound) return; const {s, g} = sound; sound = null; try { g.gain.setTargetAtTime(0, audio.currentTime, 0.05); s.stop(audio.currentTime + 0.3); } catch {} };
  function hear() {
    if (typeof audio === 'undefined' || !audio) return; if (gate && !mate?.told || awake() && boss.phase === 3) file ||= fetch(FILE).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(b => audio.decodeAudioData(b)).then(b => { file.is = b; }).catch(e => { console.warn('Her voice can not be heard', e); });
    const on = speaks() && state === 'play' && soundOn && !window.menu?.mode && audio.state === 'running', b = file?.is; if (!on || !b || mate.tale >= b.duration) return quiet();
    if (sound && Math.abs(audio.currentTime - sound.at - mate.tale) < 0.5) return; quiet();
    const s = audio.createBufferSource(), g = audio.createGain(); s.buffer = b; g.gain.value = LOUD; s.connect(g).connect(audio.destination); s.start(0, mate.tale); sound = {s, g, at: audio.currentTime - mate.tale}; if (window.KEEP) (window.heard ||= {})[FILE] = 1;
  }

  /* ---------- the question ---------- */
  document.getElementById('game').insertAdjacentHTML('beforeend', '<div id="nerys" hidden role="dialog" aria-labelledby="nerysq"><h2 id="nerysq">Leave Nerys behind?</h2><div><button type="button" tabindex="-1">Yes, she deserves it</button><button type="button" tabindex="-1">Let’s forgive her</button></div><p></p></div>');
  const panel = document.getElementById('nerys'), buttons = [...panel.querySelectorAll('button')], hint = panel.querySelector('p'), tap = code => { for (const type of ['keydown', 'keyup']) dispatchEvent(new KeyboardEvent(type, {code, bubbles: true, cancelable: true})); };
  buttons.forEach((b, i) => b.addEventListener('click', e => { e.preventDefault(); b.blur(); tap(i ? 'KeyD' : 'KeyA'); tap('KeyE'); })); // the same keys as everybody: with a friend, they travel to both computers
  let shown = '';
  function ask() {
    const a = state === 'play' && !window.menu?.mode && mate?.ask, mine = a && (!two.on || two.duo.leash || a.who === two.local), touch = document.documentElement.dataset.controls === 'touch', key = c => window.keyName(c, a?.who), now = !a ? '' : [a.pick, mine, touch, key('KeyA'), key('KeyD'), key('KeyE')].join(); if (now === shown) return; shown = now; panel.hidden = !a; panel.parentNode.classList.toggle('asks', !!a); if (!a) return;
    buttons.forEach((b, i) => { b.classList.toggle('on', a.pick === i); b.disabled = !mine; });
    hint.replaceChildren(); if (!mine) hint.textContent = 'Your friend decides'; else if (!touch) { const word = (...l) => l.forEach(w => { if (w.key) { const k = document.createElement('kbd'); k.textContent = w.key; hint.append(k); } else hint.append(w); }); word({key: key('KeyA')}, {key: key('KeyD')}, a.pick < 0 ? 'to choose' : 'to choose, ', ...(a.pick < 0 ? [] : [{key: key('KeyE')}, 'to confirm'])); }
  }

  function draw() {
    const t = here() ? mate.told ? NERYS.talks : mate.tale ?? 0 : 0; look.here = !here() || mate.age > 4.75; look.lift = here() ? 0.75 * soft((t - 10.2) / 3) + 0.25 * soft(t - 21) : 1; look.mouth = speaks() ? lerp(+MOUTH[Math.floor(t * 24)] || 0, +MOUTH[Math.floor(t * 24) + 1] || 0, t * 24 % 1) / 9 : 0;
    const g = mate?.gift; fire.visible = glow.visible = !!g; if (g) { const k = soft(g.t / NERYS.flies), w = performance.now() / 1000; fire.position.set(lerp(X(g.x), X(mate.x) + 0.15, k), lerp(Y(g.y), Y(standAt(mate.x)) + 0.55, k) + Math.sin(k * Math.PI) * 1.3, lerp(0.4, (mate.z ?? 0) + 0.35, k)); fire.scale.setScalar(0.62); glow.position.copy(fire.position); glow.scale.setScalar(1.9 + 0.2 * Math.sin(w * 31)); glow.material.opacity = 0.8; }
    hear(); ask();
  }

  /* ---------- her words, in the letters of the opening (levels/01/opening/words.js), and the sign that says how to go on ---------- */
  function hud({g, W, HIGH}, {clamp: _, text, FONT}) {
    if (!here() || mate.told && !mate.ask && !mate.gift || mate.age < 1.6 || !/^(play|paused)$/.test(state)) return false; if (mate.told || mate.tale === undefined) return true;
    const t = mate.tale, line = LINES.find(l => t >= l[0] && t < l[1]);
    if (line) {
      const [from, to, said, say] = line, z = 19 * Math.min(1, W / 560), y = HIGH * 0.88, out = soft((to - t) / 0.35), shade = g.createLinearGradient(0, HIGH * 0.66, 0, HIGH); shade.addColorStop(0, 'rgba(12,24,34,0)'); shade.addColorStop(1, `rgba(12,24,34,${0.62 * soft((t - from) / 0.4) * out})`); g.fillStyle = shade; g.fillRect(0, HIGH * 0.66, W, HIGH * 0.34);
      g.save(); g.font = `600 ${z}px Cinzel, Georgia, serif`; g.textAlign = 'left'; g.lineJoin = 'round'; const wide = g.measureText(say).width, left = (W - wide) / 2;
      for (let i = 0; i < say.length; i++) { const a = soft((t - from - said * 0.86 * i / say.length) / 0.4) * out; if (a <= 0 || say[i] === ' ') continue; const x = left + g.measureText(say.slice(0, i + 1)).width - g.measureText(say[i]).width; g.globalAlpha = a; g.lineWidth = z * 0.15; g.strokeStyle = 'rgba(12,24,34,.55)'; g.strokeText(say[i], x, y); g.fillStyle = '#fff6dc'; g.fillText(say[i], x, y); }
      g.restore();
    }
    if (t > 1.2 && document.documentElement.dataset.controls !== 'touch' || mate.skip > 0) { const s = `Hold ${window.keyName('KeyE')} to skip`, x = W - 16, y = 24, k = clamp((mate.skip || 0) / NERYS.skip); g.globalAlpha = 0.75; text(s, x, y, 11, 'right', '#fff8e0'); if (k > 0) { g.font = `800 11px ${FONT}`; const w = g.measureText(s).width; g.globalAlpha = 1; g.fillStyle = '#ffca73'; g.fillRect(x - w, y + 5, w * k, 2.5); } g.globalAlpha = 1; }
    return true;
  }
  return {view, draw, hud, get film() { return here() && !mate.told && mate.age > 1.6; }};
}
