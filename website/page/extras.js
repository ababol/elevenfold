// The three buttons, and all that sounds.
import {createSong} from './song.js';
// WHERE THE GAME CAN BE HAD. An empty address = not open yet: that button says "Coming soon". Open one by filling in its address, nothing else
const APP = 'https://apps.apple.com/app/id6854465236'; // one entry for Mac and iPhone; it opens for visitors when Arnaud presses Release, each of the two for itself
const OPEN = {iphone: '', mac: '', dmg: 'https://github.com/ababol/elevenfold/releases/latest/download/ElevenFold-mac.dmg', windows: 'https://github.com/ababol/elevenfold/releases/latest/download/ElevenFold-windows.exe', steam: '', browser: 'https://ababol.itch.io/elevenfold'};
// Each visitor sees what fits the device (Arnaud, 31 December 2026: "3 is max", "base on the device"). Android, Linux and iPads have no version of their own: they can play in the browser (1 January 2027, "yes")
const ua = navigator.userAgent, DEVICE = /iPhone|iPod/.test(ua) ? 'iphone' : /iPad/.test(ua) || /Macintosh/.test(ua) && navigator.maxTouchPoints > 1 ? 'other' : /Macintosh/.test(ua) ? 'mac' : /Windows/.test(ua) ? 'windows' : 'other';
// [picture, small line, large line, address, what is said on a click]
const NOTYET = 'Coming soon', STEAM = ['steam', OPEN.steam ? 'Play it' : NOTYET, 'on Steam', OPEN.steam, OPEN.steam ? '' : 'Not yet: the band is still tuning up. The page on Steam opens soon.'];
const WINDOWS = ['windows11', OPEN.windows ? 'Download' : NOTYET, 'for Windows', OPEN.windows, OPEN.windows ? 'Your download starts. If Windows doesn\'t know the publisher yet: "More info", then "Run anyway".' : 'Not yet: Sella is still packing the arrows. The download comes here.'];
const BROWSER = ['play', 'Play now', 'in browser', OPEN.browser, ''];
const apple = (small, large, to, says = '') => ['apple', to ? small : NOTYET, large, to, to ? says : 'Not yet: the airship has no landing place there so far. It is on its way.'];
const BOTH = OPEN.mac && OPEN.iphone ? 'Mac and iPhone' : OPEN.mac ? 'For Mac' : 'For iPhone';
const LIST = {iphone: [apple('Get it on the', 'App Store', OPEN.iphone)], mac: [OPEN.mac || !OPEN.dmg ? apple('Get it on the', 'Mac App Store', OPEN.mac) : apple('Download', 'for Mac', OPEN.dmg, 'Your download starts. It needs macOS 14 or newer.'), STEAM], windows: [WINDOWS, STEAM], other: [BROWSER, apple(BOTH, 'App Store', OPEN.mac || OPEN.iphone), WINDOWS]}[DEVICE];
// under the last picture: where else it can be had, only what is open
const ALSO = DEVICE === 'other' ? '' : [['Mac', OPEN.mac || OPEN.dmg, 'mac'], ['iPhone', OPEN.iphone, 'iphone'], ['Windows', OPEN.windows, 'windows']].filter(o => o[1] && o[2] !== DEVICE).map(o => o[0]).join(' and ');
let timer; const tell = t => { const e = document.querySelector('#tell'); e.textContent = t; e.classList.add('on'); clearTimeout(timer); timer = setTimeout(() => e.classList.remove('on'), Math.max(4200, t.length * 85)); };
export function buttons() {
  for (const box of document.querySelectorAll('.get')) box.replaceChildren(...LIST.map(([id, a, b, to, says], i) => {
    const e = document.createElement(to ? 'a' : 'button'); if (to) { e.href = to; e.rel = 'noopener'; if (!/\.(zip|exe|dmg|msi)$/.test(to)) e.target = '_blank'; } else e.type = 'button';
    e.className = !to && (i || LIST.some(l => l[3])) ? 'soon' : ''; e.innerHTML = `<img src="kit/brand/${id}.svg" alt=""><span><small>${a}</small>${box.dataset.place === 'after' ? b.replace(/^(on|for) /, '') : b}</span>`;
    e.onclick = () => { if (says) tell(says); dispatchEvent(new CustomEvent('asked', {detail: id})); }; return e;
  }));
  const free = document.querySelector('#end .free'); if (ALSO && !free.dataset.also) { free.dataset.also = 1; free.insertAdjacentHTML('beforeend', ` <span>Also for ${ALSO}.</span>`); }
}
buttons.tell = tell;
// What the rules of the game would play, with the sounds of the kit: [file or files, loudness, least seconds between two]
const pickOf = l => Array.isArray(l) ? l[Math.random() * l.length | 0] : l;
const MAP = {shoot: [['bow-shot-1', 'bow-shot-2', 'bow-shot-3'], .5, .05], jump: [['jump-1', 'jump-2'], .35, .1], dodge: ['dodge-1', .4, .1], caught: ['catch-chime-1', .5, .1], kill: [['enemy-death-1', 'enemy-death-2'], .4, .09], hurt: ['hurt-1', .5, .2], pick: [['arrow-pickup-1', 'arrow-pickup-2'], .35, .06], coin: [['coin-pay-a-1', 'coin-pay-a-2', 'coin-pay-b-1', 'coin-pay-b-2'], .5, .05], block: [['arrow-blocked-1', 'arrow-blocked-2'], .35, .08], troop: [['bow-shot-1', 'bow-shot-2'], .14, .12], slash: ['enemy-swing-1', .22, .12], wall: [['wall-hit-1', 'wall-hit-2'], .4, .15], hammer: [['hammer-1', 'hammer-2', 'hammer-3'], .45, .11], horn: ['raid-horn', .5, 3], dawn: ['dawn', .5, 3], build: ['build-done', .6, .3], loot: ['loot', .5, .3], knock: ['arrow-hit-1', .3, .1],
  'f:core': ['boss-heart-hit-1', .8, .2], 'f:fall': ['wall-break', .9, 1], 'f:slam': ['boss-step-1', .8, .3], 'f:wake': ['boss-wake', .9, 2], 'f:charge': ['eye-charge', .6, .6], 'f:beam': ['eye-beam', .7, 1], 'f:free': ['gate-open', .8, 2], 'f:knock': ['boss-shrug', .7, .3], 'f:clash': ['wall-hit-2', .5, .2], 'f:wall': ['wall-break', .6, .5]};
export function createSound() {
  const song = createSong('kit/audio/'), b = document.querySelector('#sound'); let on = false, live = false, soft = 1; const last = {}, was = {};
  const show = () => { b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', on ? 'Sound is on' : 'Sound is off'); };
  const hear = k => { const m = MAP[k], t = performance.now() / 1000; if (!on || !live || !m || t - (last[k] ?? -9) < m[2]) return; last[k] = t; song.sfx(pickOf(m[0]), m[1] * soft, .96 + Math.random() * .08); };
  const S = {
    get on() { return on; }, song,
    async turn(want = !on, from = 20.5) { on = want; show(); dispatchEvent(new CustomEvent('sounded', {detail: on})); if (on) { await song.start(from); song.volume(1); song.on('bed', .72, .05); } else { song.volume(0); setTimeout(() => { if (!on) song.stop(); }, 400); } },
    play(name, gain = .5, rate = 1) { if (on) song.sfx(name, gain, rate); },
    /** the rules play their sounds here from now on */
    wire() { for (const k in sfx) { const real = sfx[k]; sfx[k] = (...a) => { real(...a); hear(k); }; } window.feel = k => hear('f:' + k); },
    /** before the rules run: may they be heard? Not backwards, not in a hurry */
    let(steps, dt) { live = steps > 0 && steps / 120 < Math.max(.12, dt * 6); soft = steps / 120 > dt * 2.5 ? .5 : 1; },
    after() { if (clock.part !== was.part) { if (was.part && clock.part === 'dusk') hear2('night-falls', .5); was.part = clock.part; } if (!rifts[0].open && was.rift) hear2('rift-close', .7); was.rift = rifts[0].open; const roars = boss?.mode === 'charge' || boss?.mode === 'roar' && boss.woke > 1.05; if (roars && !was.roars) hear2('boss-roar-1', boss.woke < 3 ? .9 : .5); was.roars = roars; const plays = !!mate && mate.free > 1; if (plays !== was.plays) { was.plays = plays; if (on) song.on(1, plays ? .8 : 0, .6); } },
    /** the ship: how strong its engine is heard */
    ship(v) { v = on ? v : 0; if (Math.abs(v - (was.ship || 0)) < .03) return; was.ship = v; if (v && !was.engine) { was.engine = {}; song.loop('ship-engine-loop').then(g => { was.engine = {g}; }); } if (was.engine?.g) was.engine.g.gain.setTargetAtTime(v, song.context().currentTime, .3); },
  }, hear2 = (n, g) => { if (live) S.play(n, g); };
  b.onclick = () => S.turn(); show(); return S;
}
// Notes that fly up from somebody who plays
const NOTE = ['M9 3v11.2A3.6 3.6 0 1 0 11 17.500V7.500l7-1.800V12.200A3.600 3.600 0 1 0 20 15.500V1z', 'M10 2v12.300A3.700 3.700 0 1 0 12 17.500V7c3 .3 4.500 2 4.500 5C19.500 8 16 5 12 2z'];
export function notes(x, y, n = 9) { for (let i = 0; i < n; i++) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.classList.add('note'); s.innerHTML = `<path d="${NOTE[i % 2]}"/>`; const a = (Math.random() - .5) * 2.2; s.style.cssText = `left:${x}px;top:${y}px;color:${['#ffdf98', '#f7ad4e', '#ffedcc'][i % 3]}`; document.body.append(s); s.animate([{transform: 'translate(-50%,-50%) scale(.4)', opacity: 1}, {transform: `translate(calc(-50% + ${Math.sin(a) * 150}px),${-90 - Math.random() * 170}px) rotate(${a * 24}deg) scale(1.25)`, opacity: 0}], {duration: 1100 + Math.random() * 700, delay: i * 45, easing: 'cubic-bezier(.15,.7,.4,1)', fill: 'both'}).onfinish = () => s.remove(); } }
