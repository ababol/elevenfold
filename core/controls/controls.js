// Keyboard layouts, game controllers and touch for every level (asked by Arnaud, 24 December 2026).
// The levels only know one keyboard: WASD, the arrows, E, Space, C, Escape, by position. This file sits in front of them. It turns
// everything else (other keys, a controller, fingers) into those same keys, so no rule of any level has to change.
// It must load before main.js, as a plain script. How to put it into a level, and how to test it: levels-shared/controls/README.md.
(() => { // a function, not a bare { } block: in a plain script the functions of a block become global and replace a level's own ones of the same name
const HERE = new URL('.', document.currentScript.src).href, el = id => document.getElementById(id), root = document.documentElement;
{ const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = HERE + 'controls.css'; l.onload = () => { if (way) turnSheets(); }; document.head.append(l); }
const keep = {get(k, or) { try { return JSON.parse(localStorage.getItem('controls-' + k)) ?? or; } catch { return or; } }, set(k, v) { try { localStorage.setItem('controls-' + k, JSON.stringify(v)); } catch {} }};

/* ---------- where the game is: menu, sheet (the board with the names), panel (dead, won), play, or nothing yet ---------- */
const rule = () => { try { return state; } catch { return ''; } }, her = () => { try { return shared() ? two.kits[seat].p : p; } catch { return null; } };
function place() {
  const m = el('menu'), b = el('board'); if (m && !m.hidden && m.dataset.mode) return 'menu'; if (b && !b.hidden) return 'sheet';
  if (el('panel') && !el('panel').hidden) return 'panel'; return /^(play|ending|paradise)$/.test(rule()) ? 'play' : '';
}
const view = () => el('menu')?.dataset.view;

/* ---------- sending keys to the game ---------- */
const NAMES = {Space: ' ', Enter: 'Enter', Escape: 'Escape', ArrowUp: 'ArrowUp', ArrowDown: 'ArrowDown', ArrowLeft: 'ArrowLeft', ArrowRight: 'ArrowRight'};
// Two at one computer (coop/play.js, Arnaud, 31 December 2026): one has a controller and the other the keyboard, or both have a controller. coop.chairs says who has what: 'keys' or {index, id, brand}.
// Each has keys held down and a stick of their own. sit(i, ...) does something for player i: the made up key then carries `seat`, and main.js hands it to the right one. Everywhere else, seat 0 is the only one.
const SEATS = [0, 1].map(() => ({downs: new Map(), stick: {dir: 0, aim: false, at: 0}})), shared = () => !!window.coop?.shared; let seat = 0, {downs, stick} = SEATS[0]; // downs: key -> who holds it down (a button, a stick, a finger)
function sit(i, fn) { const was = seat; ({downs, stick} = SEATS[seat = i]); try { return fn(); } finally { ({downs, stick} = SEATS[seat = was]); } }
const keySeat = () => shared() ? window.coop.chairs.indexOf('keys') : 0; // who plays with the keyboard, -1: nobody
const send = (type, code) => { const e = new KeyboardEvent(type, {code, key: NAMES[code] || '', bubbles: true, cancelable: true}); e.seat = seat; dispatchEvent(e); };
const tap = code => { send('keydown', code); send('keyup', code); };
function down(code, who) { const s = downs.get(code) || new Set(), first = !s.size; s.add(who); downs.set(code, s); if (first) send('keydown', code); }
function up(code, who) { const s = downs.get(code); if (!s?.delete(who) || s.size) return; downs.delete(code); send('keyup', code); }
function drop(who) { for (const code of [...downs.keys()]) up(code, who); }
function dropAll() { for (const i of [0, 1]) sit(i, () => { for (const code of [...downs.keys()]) { downs.delete(code); send('keyup', code); } }); }
// Two players (coop/): what a finger or a stick does to her besides keys travels to the friend as well, so it goes through coopKey.
const both = () => typeof two === 'object' && two.on, calm = () => { if (both()) return window.coopKey('t', seat); const q = her(); if (q && 'tapKey' in q) q.tapKey = ''; }; // the last key no longer counts as the first of a double tap
const walk = (dir, who) => { for (const [code, d] of [['KeyA', -1], ['KeyD', 1]]) if (dir === d) { if (!downs.get(code)?.has(who)) { down(code, who); calm(); } } else up(code, who); }; // a thumb that trembles is no double tap: dodging has its own button
// Aiming and shooting are one thing in this game: the arrow keys. Eight directions, 0 = right, 2 = down, 4 = left, 6 = up.
const octant = (x, y) => (Math.round(Math.atan2(y, x) / (Math.PI / 4)) + 8) % 8;
const ARROWS = [['ArrowRight'], ['ArrowRight', 'ArrowDown'], ['ArrowDown'], ['ArrowDown', 'ArrowLeft'], ['ArrowLeft'], ['ArrowLeft', 'ArrowUp'], ['ArrowUp'], ['ArrowUp', 'ArrowRight']];
const shoot = (oct, who) => { drop(who); for (const code of ARROWS[oct]) down(code, who); };
const facing = () => { try { if (rule() === 'paradise') return 0; } catch {} return (her()?.face ?? 1) < 0 ? 4 : 0; };
function dropDown() { const q = her(); if (rule() !== 'play' || !q?.ground || !q.on || q.on.solid) return false; if (both()) window.coopKey('d', seat); else q.drop = 0.18; return true; } // down through a ledge
const usable = () => { if (rule() !== 'play') return true; try { return !!spot() || wayFree() || barred(); } catch { return true; } };

/* ---------- a phone is always played sideways (Arnaud, 25 and 26 December 2026) ---------- */
// Held upright, the page is drawn turned a quarter at once, its top at the right edge of the phone, with a small picture on top that asks to turn the phone (Arnaud: "Can we not still display the game behind but force it
// in horizontal"). Turning the phone then changes nothing on the glass: an iPhone turns the page by itself, no page can stop that, so the quarter is taken away in the same moment, with no pause ("when i rotate or zoom nothing
// happen"). Everything inside keeps its own sizes (#game measures itself); only fingers (spotOf, boxOf) and the sheets' screen sizes need turning.
// GLASS: 'phone', 'tablet', or '' for a computer. A tablet is played exactly like a phone (Arnaud, 26 December 2026). Not asked by (hover: none): Samsung's touch screens, and Android with a mouse, say they can hover (ctrl.blog/entry/css-media-hover-samsung).
// An iPad calls itself a Mac, but no Mac has a touch screen; an iPad or Android tablet stays one with a trackpad or a pen beside it. A laptop with a touch screen is a computer until a finger touches it (using, below).
const IPHONE = /iPhone|iPod/.test(navigator.userAgent), IPAD = /iPad/.test(navigator.userAgent) || /Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1;
const GLASS = matchMedia('(pointer: coarse)').matches || IPHONE || IPAD || /Android/.test(navigator.userAgent) && navigator.maxTouchPoints > 0 ? Math.min(screen.width, screen.height) < 600 ? 'phone' : 'tablet' : '';
const SIDE = {top: 'right', right: 'bottom', bottom: 'left', left: 'top'}; let way = ''; // '' as it is, 'turned' drawn sideways
// A tablet can show the browser in a high narrow window while it lies sideways itself: that is no reason to turn the page, so there the glass is asked too.
const standing = () => { const t = screen.orientation?.type; return t ? t.startsWith('portrait') : Math.abs(window.orientation || 0) !== 90; }, upright = () => !!GLASS && innerWidth < innerHeight && (GLASS === 'phone' || standing());
const spotOf = e => way === 'turned' ? {x: e.clientY, y: innerWidth - e.clientX} : {x: e.clientX, y: e.clientY};
function boxOf(q) { const r = q.getBoundingClientRect(); return way === 'turned' ? {left: r.top, top: innerWidth - r.right, width: r.height, height: r.width} : r; }
const sheets = new Map(); // a style sheet -> the same one for a turned page: wide is high there, and the notch is on the left
const turnText = (text, from) => text.replace(/(\d)([dsl]?)v([wh])\b/g, (_, n, d, x) => `${n}${d}v${x === 'w' ? 'h' : 'w'}`).replace(/safe-area-inset-(top|right|bottom|left)/g, (_, x) => `safe-area-inset-${SIDE[x]}`)
  .replace(/@media[^{]+/g, m => m.replace(/(min|max)-aspect-ratio\s*:\s*([\d.]+)\s*(?:\/\s*([\d.]+))?/g, (_, x, a, b = 1) => `${x === 'min' ? 'max' : 'min'}-aspect-ratio:${b}/${a}`).replace(/\b(width|height)\b/g, x => x === 'width' ? 'height' : 'width').replace(/\b(portrait|landscape)\b/g, x => x === 'portrait' ? 'landscape' : 'portrait'))
  .replace(/url\(\s*(['"]?)(?!data:|https?:|#)([^'")]+)\1\s*\)/g, (_, q, u) => `url("${new URL(u, from).href}")`);
async function turnSheets() {
  await Promise.all([...document.querySelectorAll('link[rel=stylesheet], style')].map(async o => {
    if ('turned' in o.dataset || sheets.has(o) || o.href && new URL(o.href).host !== location.host) return; sheets.set(o, null);
    try { const text = o.href ? await (await fetch(o.href)).text() : o.textContent, next = turnText(text, o.href || document.baseURI); if (next === text) return; const s = document.createElement('style'); s.dataset.turned = ''; s.media = 'not all'; s.textContent = next; (o.parentNode === document.head ? o : document.head.lastElementChild).after(s); /* never into a box of the game: rules/fps.js counts its children */ sheets.set(o, s); } catch { sheets.delete(o); }
  }));
  for (const [o, s] of sheets) if (s) { const on = way === 'turned'; s.media = on ? 'all' : 'not all'; const own = o.dataset.media ??= o.getAttribute('media') || 'all'; o.media = on ? 'not all' : own; } // by media, which also holds for a sheet that is still loading
}
function setWay(next) {
  if (next === way) return; way = next; if (typeof pad === 'object' && pad) lift(); dropAll();
  root.classList.toggle('turned', way === 'turned'); measure(); turnSheets(); dispatchEvent(new Event('resize'));
}
const told = {}; let edge = [0, 0]; // edge: how much of the left and right end of the game lies under the camera or the round corners (Home Screen only)
function measure() {
  root.style.setProperty('--long', `${innerHeight}px`); root.style.setProperty('--short', `${innerWidth}px`); told.w = innerWidth; told.h = innerHeight; if (!covers) return;
  if (!covers.isConnected) root.append(covers); const c = getComputedStyle(covers), n = k => parseFloat(c[k]) || 0; edge = way === 'turned' ? [n('paddingTop'), n('paddingBottom')] : [n('paddingLeft'), n('paddingRight')];
}
function whichWay() {
  if (/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName || '')) return; // the keyboard on the screen makes it low, that is no turn
  measure(); setWay(upright() ? 'turned' : '');
}
// An iPhone may tell its new size late, after a turn and after a start from the Home Screen: look again for a while.
const again = () => { for (const ms of [0, 60, 150, 300, 600, 1000, 1600]) setTimeout(() => { if (innerWidth !== told.w || innerHeight !== told.h || upright() !== (way === 'turned')) dispatchEvent(new Event('resize')); else measure(); }, ms); };
if (GLASS) { addEventListener('orientationchange', again); screen.orientation?.addEventListener?.('change', again); addEventListener('pageshow', again); again(); }
// Opened from the Home Screen: the picture may go under the camera, the signs and buttons keep clear of it. Not in a browser or on claude.ai, where the bars take that place.
let covers = null; if (GLASS && navigator.standalone === true && top === self) { covers = document.createElement('i'); covers.id = 'edges'; root.dataset.covers = ''; const m = document.querySelector('meta[name=viewport]'); if (m && !/viewport-fit/.test(m.content)) m.content += ',viewport-fit=cover'; }
// The small picture that asks to turn the phone: upright on the glass, over the title and the menu, never while playing, and no finger ever hits it.
let hint = null;
let draws = false;
function hintLook() {
  if (!draws && GLASS && window.menu && window.draw3) { draws = true; addEventListener('resize', drawNow); } // now, so that it comes after the game's own listeners
  const on = way === 'turned' && place() !== 'play'; if (!hint) { if (!on) return; hint = document.createElement('div'); hint.id = 'sideways'; hint.setAttribute('role', 'status'); hint.innerHTML = `<svg viewBox="-110 -110 220 220" aria-hidden="true"><path class="arc" d="M52 -84A98 98 0 0 0 -84 -52M-84 -52l-3 -20M-84 -52l19 -7"/><g class="phone"><rect x="${GLASS === 'tablet' ? -57 : -41}" y="-78" width="${GLASS === 'tablet' ? 114 : 82}" height="156" rx="14"/><g class="scene" transform="rotate(90)${GLASS === 'tablet' ? ' scale(1 1.5)' : ''}"><rect x="-68" y="-32" width="136" height="64" rx="5"/><circle cx="38" cy="-12" r="8"/><path class="far" d="M-68 18L-42 -8L-22 10L4 -14L34 14L52 2L68 14V27a5 5 0 0 1 -5 5H-63a5 5 0 0 1 -5 -5z"/><path class="near" d="M-68 20H68V27a5 5 0 0 1 -5 5H-63a5 5 0 0 1 -5 -5z"/><path class="her" d="M-22 20v-9M-22 2.5a3.6 3.6 0 1 1 -.1 0M-14 3c5 5 5 11 0 16M-22 11h11"/></g></g></svg><span>Turn your ${GLASS}</span>`; root.append(hint); }
  if (hint.hidden === on) hint.hidden = !on;
}
addEventListener('resize', whichWay); // before the game's own listeners, so that they measure the page as it is now
// Arnaud's iPhone (recording of 26 December 2026): after a turn the window tells its new size at once, but the page is laid out later, with no further resize event. The game then measured the old upright shape and stretched it
// over the screen for four seconds. So on a phone the page takes its size from the window itself (controls.css, --long and --short), the game's box is watched as well, and every real change is drawn in the same moment.
let boxed = '', drawing = false; const boxNow = () => { const g = el('game'); return g ? [g.clientWidth, g.clientHeight, devicePixelRatio, way].join() : ''; };
const drawNow = () => { if (drawing) return; drawing = true; try { if (window.menu?.mode === 'title') window.draw3?.(0, true); else if (rule() !== 'loading') { window.draw3?.(0, false); window.drawHud?.(true); } } catch {} drawing = false; }; // a canvas that changes its size is empty until it is drawn
if (GLASS) {
  addEventListener('resize', e => { const now = boxNow(); if (now && now === boxed) e.stopImmediatePropagation(); else boxed = now; }); // told twice: measuring again would only empty the picture
  const watch = () => { const g = el('game'); if (g && window.ResizeObserver) new ResizeObserver(() => { if (boxNow() !== boxed) dispatchEvent(new Event('resize')); }).observe(g); }; watch();
}
 // before the game's own listeners, so that they measure the turned page

/* ---------- which one is being used: it decides the signs on the screen ---------- */
let device = GLASS ? 'touch' : 'keys', brand = 'xbox', shown = null;
function using(d, b) { if (shared() && place() === 'play') { const c = window.coop.chairs[0]; d = c === 'keys' ? c : 'pad'; b = c.brand; } /* two at one computer: the picture speaks to the first one, and doesn't change with every key of the other */ if (d === device && (!b || b === brand)) return; device = d; if (b) brand = b; if (d !== 'touch') lift(); root.dataset.controls = d; words(); if (place() === 'menu' && view() === 'commands' && !shown) paint(); }
const PADS = {
  xbox: {a: 'A', b: 'B', x: 'X', y: 'Y', l1: 'LB', r1: 'RB', l2: 'LT', r2: 'RT', view: 'View', menu: 'Menu', name: 'Xbox'},
  ps: {a: '✕', b: '○', x: '□', y: '△', l1: 'L1', r1: 'R1', l2: 'L2', r2: 'R2', view: 'Create', menu: 'Options', name: 'PlayStation'},
  switch: {a: 'B', b: 'A', x: 'Y', y: 'X', l1: 'L', r1: 'R', l2: 'ZL', r2: 'ZR', view: '−', menu: '+', name: 'Switch'},
};
const ON_PAD = {KeyE: 'y', KeyW: 'a', KeyS: 'l1', KeyA: '←', KeyD: '→', KeyC: 'view', Space: 'r1'}, ON_TOUCH = {KeyE: '◆', KeyW: '▲', KeyS: '▼', KeyA: '←', KeyD: '→'};
// The signs in the game (hud.js) ask keyName('KeyE'). main.js brings its own answer; this one knows about the rest.
Object.defineProperty(window, 'keyName', {configurable: true, set() {}, get: () => (code, who) => shared() ? sign(code, window.coop.chairs[who ?? her()?.who ?? 0]) : device === 'pad' ? PADS[brand][ON_PAD[code]] || ON_PAD[code] || '' : device === 'touch' ? ON_TOUCH[code] || '' : label(binds[code] || code, true)});
/** what a key of the game is called for somebody who has the keyboard ('keys') or this controller. who, in keyName: which of the two at one computer, else whoever's turn it is */
const sign = (code, chair) => chair === 'keys' ? label(binds[code] || code, true) : PADS[chair.brand][ON_PAD[code]] || ON_PAD[code] || '';
function words() { const b = document.querySelector('#menu .start'); if (b) b.textContent = device === 'touch' ? 'Tap to start' : device === 'pad' ? 'Press any button' : 'Press any key'; }

/* ---------- keyboard: letters of your layout, and keys you choose ---------- */
const PLACES = [...'QWERTYUIOPASDFGHJKLZXCVBNM'], LAYOUTS = {QWERTY: 'QWERTYUIOPASDFGHJKLZXCVBNM', AZERTY: 'AZERTYUIOPQSDFGHJKLWXCVBN,', QWERTZ: 'QWERTZUIOPASDFGHJKLYXCVBNM', 'BÉPO': 'BÉPOÈ^VDLJAUIE,CTSRÀYX.K\'Q', Dvorak: '\',.PYFGCRLAOEUIDHTN;QJKXBM', Colemak: 'QWFPGJLUY;ARSTDHNEIZXCVBKM', 'ЙЦУКЕН': 'ЙЦУКЕНГШЩЗФЫВАПРОЛДЯЧСМИТЬ'};
let seen = keep.get('letters', {}), chosen = keep.get('layout', null); if (chosen && !LAYOUTS[chosen]) chosen = null;
const letterIn = (name, code) => { const i = PLACES.indexOf(code.slice(3)); return /^Key[A-Z]$/.test(code) && i >= 0 ? LAYOUTS[name][i] : null; };
const fits = name => Object.entries(seen).every(([code, c]) => letterIn(name, code) === c);
function layout() { // the one you chose, else the one your keys so far belong to, else the usual one for your language
  if (chosen) return chosen; const lang = (navigator.languages?.[0] || navigator.language || '').toLowerCase(), usual = /^fr(-fr|-be)?$/.test(lang) ? 'AZERTY' : /^(de|cs|hu|sk|sl|hr)\b/.test(lang) ? 'QWERTZ' : 'QWERTY';
  return [usual, ...Object.keys(LAYOUTS)].find(fits) || usual;
}
function learn(code, key) {
  const c = key?.length === 1 ? key.toUpperCase() : ''; if (!/^Key[A-Z]$/.test(code) || !/^\p{L}$/u.test(c) || seen[code] === c) return;
  if (seen[code] || !Object.keys(LAYOUTS).some(n => fits(n) && letterIn(n, code) === c)) seen = {}; seen[code] = c; keep.set('letters', seen); // another keyboard than before
}
try { navigator.keyboard?.getLayoutMap?.().then(m => m.forEach((key, code) => learn(code, key)), () => {}); } catch {} // most browsers don't tell; then the first keys you press do
const LONG = {ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Space: 'Space', ShiftLeft: 'Shift', ShiftRight: 'Right Shift', Enter: 'Enter', Backspace: 'Back', Semicolon: ';', Comma: ',', Period: '.', Slash: '/', Quote: '\'', BracketLeft: '[', BracketRight: ']', Backslash: '\\', Minus: '-', Equal: '=', Backquote: '`', IntlBackslash: '<'}, SHORT = {Space: '␣', ShiftLeft: '⇧', ShiftRight: '⇧', Enter: '⏎', Backspace: '⌫'};
const marks = keep.get('marks', {}); // what the keys that aren't letters write on your keyboard, once you have chosen them
function label(code, short) { return (short && SHORT[code]) || (/^Key/.test(code) ? !chosen && seen[code] || letterIn(layout(), code) || code.slice(3) : marks[code] || LONG[code] || code.replace(/^(Digit|Numpad)/, '')); }

const ACTIONS = [['KeyA', 'Move left'], ['KeyD', 'Move right'], ['KeyW', 'Jump, and again in the air'], ['KeyS', 'Catch or parry'], ['Space', 'Dodge (or tap a direction twice)'], ['KeyE', 'Build, hire, pick up. Hold it at a building to see your town, at the way out to leave'], ['ArrowUp', 'Aim and shoot up'], ['ArrowLeft', 'Aim and shoot left'], ['ArrowDown', 'Aim and shoot down'], ['ArrowRight', 'Aim and shoot right'], ['KeyC', 'Change the camera']];
const SAME = Object.fromEntries(ACTIONS.map(([c]) => [c, c]));
const PRESETS = [
  {name: 'Left hand moves', binds: {}},
  {name: 'Arrows move', binds: {KeyA: 'ArrowLeft', KeyD: 'ArrowRight', KeyW: 'ArrowUp', KeyS: 'ArrowDown', ArrowUp: 'KeyW', ArrowLeft: 'KeyA', ArrowDown: 'KeyS', ArrowRight: 'KeyD'}},
  {name: 'Right hand shoots on letters', binds: {ArrowUp: 'KeyI', ArrowLeft: 'KeyJ', ArrowDown: 'KeyK', ArrowRight: 'KeyL'}},
];
let binds, back = {};
function bind(next) { const all = {...SAME, ...next}, ok = Object.keys(all).length === ACTIONS.length && new Set(Object.values(all)).size === ACTIONS.length; binds = ok ? all : {...SAME}; back = Object.fromEntries(Object.entries(binds).map(([game, key]) => [key, game])); }
bind(keep.get('keys', {}));
const same = preset => ACTIONS.every(([c]) => (preset.binds[c] || c) === binds[c]);
function choose(next) { dropAll(); bind(next); keep.set('keys', binds); paint(); }

let asking = null; // the action that waits for its new key
const writing = e => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '');
const eat = e => { e.preventDefault(); e.stopImmediatePropagation(); };
addEventListener('keydown', e => {
  if (!e.isTrusted) return; if (!e.shiftKey && !e.altKey) learn(e.code, e.key); if (!/^(Meta|Control|Alt)/.test(e.key)) using('keys');
  if (asking) { eat(e); if (!e.repeat) answer(e); return; }
  if (e.metaKey || e.ctrlKey || e.altKey || writing(e)) return; const at = place();
  if (at === 'menu') { if (view() === 'commands' && /^(Escape|Backspace)$/.test(e.code) && out()) return eat(e); if (view() === 'commands' && !/^(Escape|Backspace|Tab|F\d+)$/.test(e.code) && e.code !== 'KeyM') { eat(e); inCommands(e.code, e.repeat); } return; }
  if (at !== 'play') return; const game = back[e.code], mine = keySeat(); if (mine < 0 && game !== 'KeyC') { if (game || SAME[e.code]) eat(e); return; } // two controllers: the keyboard only pauses and turns the camera
  if (game === e.code) return; if (game) { eat(e); if (!e.repeat) sit(Math.max(0, mine), () => down(game, 'key ' + e.code)); } else if (SAME[e.code]) eat(e);
}, {capture: true});
addEventListener('keyup', e => {
  if (!e.isTrusted) return; lit(e.code, false); const game = back[e.code]; if (!game || game === e.code) return; e.stopImmediatePropagation(); sit(Math.max(0, keySeat()), () => up(game, 'key ' + e.code));
}, {capture: true});
function answer(e) {
  const code = e.code, game = asking; if (code === 'Escape') { asking = null; return paint(game); }
  if (!code || /^(Meta|Control|Alt|Tab|CapsLock|F\d|Context|Dead|Unidentified)/.test(code)) return note('That key belongs to your browser. Press another one, or Esc to keep the old key.');
  if (!/^Key/.test(code) && /^[^\s\p{L}]$/u.test(e.key)) { marks[code] = e.key; keep.set('marks', marks); }
  const next = {...binds}, other = back[code]; if (other && other !== game) next[other] = next[game]; next[game] = code; asking = null; choose(next); el('menu').querySelector(`[data-bind=${game}]`)?.focus({preventScroll: true});
}

/* ---------- game controllers: PlayStation, Xbox, Switch and what looks like them ---------- */
let refused = false, connected = '', before = {}, rest = 0, nav = {dir: '', at: 0};
function brandOf(id) { return /054c|dualsense|dualshock|playstation|^wireless controller/i.test(id) ? 'ps' : /057e|nintendo|joy-?con|pro controller/i.test(id) ? 'switch' : 'xbox'; }
function read(pad) { // buttons by place: 0 lower, 1 right, 2 left, 3 upper, 4-5 shoulders, 6-7 triggers, 8 view, 9 menu, 10-11 sticks, 12-15 cross, 17 touchpad
  let b = pad.buttons.map(q => q.pressed || q.value > 0.4), a = [...pad.axes];
  if (pad.mapping !== 'standard' && brandOf(pad.id) === 'ps' && a.length >= 6) { // some Firefox versions hand over a PlayStation controller as it is wired
    const [sq, x, o, t, ...more] = b, hat = a.length > 6 ? a[a.length - 1] : 9, h = hat >= -1 && hat <= 1.01 ? Math.round((hat + 1) * 3.5) : -1; b = [x, o, sq, t, ...more]; b[17] = more[9];
    b[12] = [7, 0, 1].includes(h); b[15] = [1, 2, 3].includes(h); b[13] = [3, 4, 5].includes(h); b[14] = [5, 6, 7].includes(h); a = [a[0], a[1], a[2], a[5]];
  }
  return {b, a: [0, 1, 2, 3].map(i => a[i] || 0)};
}
// A browser run by a test sees the controller of whoever plays on that computer: their buttons reached the hidden pages, and those shook it (27 December 2026). So a test only gets a made up controller, put in place of navigator.getGamepads.
const tested = () => navigator.webdriver && !Object.hasOwn(navigator, 'getGamepads');
function pads() { if (refused || tested()) return []; try { return [...(navigator.getGamepads?.() || [])].filter(q => q?.connected); } catch { refused = true; return []; } }
// Vibration (Arnaud, 25 December 2026). The rules say when: window.feel?.('hurt'). How it feels is only here: [heavy motor, light motor, milliseconds], both 0 to 1, one after the other; 0, 0 is a pause.
// rank: a stronger moment takes over from a weaker one, never the other way round. No vibration for shots, jumps or coins.
const FEEL = {
  clash: {rank: 1, beats: [[0, 0.55, 45]]}, parry: {rank: 2, beats: [[0.15, 0.7, 70]]}, core: {rank: 3, beats: [[0.3, 0.8, 90]]}, hurt: {rank: 5, beats: [[0.9, 0.6, 170]]}, wall: {rank: 4, beats: [[0.7, 0.3, 110], [0, 0, 90], [0.7, 0.3, 110]]},
  charge: {rank: 2, beats: [[0.12, 0, 400], [0.22, 0.04, 400], [0.34, 0.1, 400]]}, beam: {rank: 4, beats: [[0.9, 0.5, 160], [0.25, 0.1, 350]]},
  enter: {rank: 6, menu: true, beats: [[0.06, 0, 300], [0.12, 0.02, 400], [0.22, 0.08, 300], [0.4, 0.2, 200], [0.6, 0.3, 400], [0.9, 0.5, 250], [0.4, 0.15, 350], [0.2, 0.05, 400]]}, // pressing Play: it grows with the portal's sound, and is strongest when the garden appears (1.6 s). menu: it begins while the menu is still there
  slam: {rank: 4, beats: [[0.85, 0.2, 260]]}, knock: {rank: 5, beats: [[0.6, 0.25, 140]]}, wake: {rank: 6, beats: [[0.4, 0.1, 500], [0.9, 0.3, 700]]}, free: {rank: 6, beats: [[0.5, 0.4, 160], [0.15, 0.1, 500]]}, fall: {rank: 7, beats: [[1, 0.6, 400], [0.7, 0.3, 500], [0.35, 0.1, 600]]},
};
let shakes = keep.get('vibration', true), shaken = false; const shaking = new Map(); // shaking: which controller -> {rank, until, timer}
const motorOf = q => { const m = q?.vibrationActuator; return m?.playEffect && (!m.effects || [...m.effects].includes('dual-rumble')) ? m : q?.hapticActuators?.[0]?.pulse ? q.hapticActuators[0] : null; }, motor = at => { const list = pads(); return motorOf(at < 0 ? list.find(q => q.index === poll.pad) || list[0] : list.find(q => q.index === at)); }; // at: a controller, -1 the one in use
// A controller keeps shaking until it is told to stop: a Mac starts every effect without an end, and only the page ends it. So hush() is sent after the last beat and whenever the game is left, to every controller, because a cable plugged in can turn one into another.
const rest_ = m => { try { (m?.reset ? m.reset() : m?.pulse(0, 0))?.catch?.(() => {}); } catch {} };
function hush() { if (!shaken) return; shaken = false; for (const q of pads()) rest_(motorOf(q)); }
function still() { for (const s of shaking.values()) clearTimeout(s.timer); shaking.clear(); hush(); }
/** who: only for this one of two at one computer; without it for both */
function feel(name, test, who) {
  const f = FEEL[name]; if (!f || !shakes || document.hidden || !test && !f.menu && place() !== 'play') return false;
  if (shared()) return window.coop.chairs.filter((c, i) => c !== 'keys' && (who ?? i) === i && shake(f, c.index)).length > 0; return device === 'pad' && shake(f, -1);
}
function shake(f, at) {
  const t = performance.now(), now = shaking.get(at); if (now && t < now.until && f.rank < now.rank || !motor(at)) return false;
  clearTimeout(now?.timer); const mine = {rank: f.rank, until: t + f.beats.reduce((n, b) => n + b[2], 0), timer: 0}; shaking.set(at, mine); const quiet = () => shaking.size > 1 ? rest_(motor(at)) : hush(); // the other one's may go on
  const beat = i => {
    if (shaking.get(at) !== mine) return; if (!f.beats[i]) { quiet(); return void shaking.delete(at); } const [strong, weak, ms] = f.beats[i], next = f.beats[i + 1], long = next && (next[0] || next[1]) ? ms + 80 : ms; // a beat lasts into the next one, so the motors change their strength and don't stop and start in between
    if (!strong && !weak) quiet(); else try { const m = motor(at); shaken = true; (m?.playEffect ? m.playEffect('dual-rumble', {startDelay: 0, duration: long, strongMagnitude: strong, weakMagnitude: weak}) : m?.pulse(Math.max(strong, weak), ms))?.catch?.(() => {}); } catch {}
    mine.timer = setTimeout(beat, ms, i + 1);
  };
  beat(0); return true;
}
window.feel = feel;
function poll(t) {
  const list = pads(), was = connected; connected = list.map(q => q.id).join(', '); let fresh = []; if (was !== connected) { fresh = list.filter(q => !before[q.index]); for (const i in before) if (!list.some(q => q.index === +i)) delete before[i]; if (!window.coop?.plugs?.() && was && !connected && device === 'pad' && rule() === 'play' && place() === 'play') { dropAll(); tap('Escape'); } if (view() === 'commands') paint(); }
  const at = place() + rule() + view(); if (at !== poll.at) { poll.at = at; if (poll.was !== place()) { rest = t + (place() === 'panel' || place() === 'sheet' ? 700 : 120); if (poll.was === 'play') still(); poll.was = place(); dropAll(); for (const s of SEATS) { s.stick.dir = 0; s.stick.aim = true; } if (shared()) using(device); lift(); } } // a new screen: nothing you still hold down counts there, but a stick held aside goes on walking
  for (const pad of list) {
    const {b, a} = read(pad), old = before[pad.index] || [], hit = i => b[i] && !old[i], left = i => !b[i] && old[i]; before[pad.index] = b;
    const any = b.findIndex((q, i) => q && !old[i]), far = Math.max(Math.hypot(a[0], a[1]), Math.hypot(a[2], a[3])) > 0.5;
    if (any >= 0 || far) { poll.pad = pad.index; using('pad', brandOf(pad.id)); }
    if (fresh.includes(pad) && window.coop?.seating) continue; // the press that made a new controller known only puts it on the card
    const where = place(); if (shared() && where === 'play') { const i = window.coop.chairs.findIndex(c => c.index === pad.index); if (i >= 0) sit(i, () => inPlay(b, a, hit, left, t)); else if (hit(9)) tap('Escape'); continue; }
    if (poll.pad !== pad.index) continue; if (where === 'play') inPlay(b, a, hit, left, t); else if (t > rest || where === 'menu') inMenu(where, b, a, hit, any, t);
  }
}
// The game dodges where you walk. To dodge the other way while walking on, it sees that direction for a moment, in the same instant.
function dodgeTo(dir) {
  const to = dir < 0 ? 'KeyA' : 'KeyD', other = dir < 0 ? 'KeyD' : 'KeyA', walks = downs.has(to), back = downs.has(other);
  calm(); if (back) send('keyup', other); if (!walks) { send('keydown', to); calm(); } tap('Space'); if (!walks) send('keyup', to); if (back) { send('keydown', other); calm(); }
}
function inPlay(b, a, hit, left, t) {
  const cross = (b[15] ? 1 : 0) - (b[14] ? 1 : 0), x = a[0], edge = stick.dir && Math.sign(x) === stick.dir ? 0.25 : 0.4; stick.dir = Math.abs(x) > edge ? Math.sign(x) : 0;
  walk(cross || stick.dir, 'pad');
  const low = b[13] || a[1] > 0.6 && Math.abs(x) < 0.5;
  // Arnaud's layout, 25 December 2026: jump also on the cross, and only the right stick shoots. R1 dodges where the left stick or the cross points, or the way she faces. L1 catches, and so does pressing the right stick in. The left button (square), the right one (circle) and both triggers stay free on purpose.
  for (const [i, code] of [[0, 'KeyW'], [12, 'KeyW'], [4, 'KeyS'], [11, 'KeyS'], [3, 'KeyE']]) { if (hit(i) && !(code === 'KeyW' && low && dropDown())) down(code, 'b' + i); if (left(i)) up(code, 'b' + i); }
  if (hit(5)) tap('Space');
  const far = Math.hypot(a[2], a[3]); // the right stick aims and shoots at once: push it, let it come back, push it again
  if (b[11] && !stick.aim) stick.aim = true; // pressing it in tilts it a little: that shoots nothing, also not while it springs back
  if (!stick.aim && far > 0.6) { stick.aim = true; stick.at = t; shoot(octant(a[2], a[3]), 'aim'); } else if (stick.aim && far > 0.6 && t - stick.at < 45 && t > stick.at) { for (const code of ARROWS[octant(a[2], a[3])]) if (!downs.get(code)?.has('aim')) down(code, 'aim'); } else if (stick.aim && far < 0.35) { stick.aim = false; drop('aim'); }
  if (hit(8) || hit(17)) tap('KeyC'); if (hit(9)) tap('Escape');
}
function inMenu(where, b, a, hit, any, t) {
  const x = (b[15] ? 1 : 0) - (b[14] ? 1 : 0) || (Math.abs(a[0]) > 0.55 ? Math.sign(a[0]) : 0), y = (b[13] ? 1 : 0) - (b[12] ? 1 : 0) || (Math.abs(a[1]) > 0.55 ? Math.sign(a[1]) : 0), dir = y ? y > 0 ? 'ArrowDown' : 'ArrowUp' : x ? x > 0 ? 'ArrowRight' : 'ArrowLeft' : '';
  let go = ''; if (dir !== nav.dir) { nav = {dir, at: t + 420}; go = dir; } else if (dir && t > nav.at) { nav.at = t + 130; go = dir; }
  if (where === 'menu') {
    if (asking) { if (hit(1)) { const g = asking; asking = null; paint(g); } return; }
    if (view() === 'start') { if (any >= 0) tap('Enter'); return; }
    if (view() === 'commands') { if (go) inCommands(go); if (hit(0)) inCommands('Enter'); if (hit(4) || hit(5)) turn(hit(5) ? 1 : -1); if ((hit(1) || hit(9)) && !out()) tap('Escape'); return; }
    if (go) tap(go); if (hit(0)) tap('Enter'); if (hit(1)) tap('Escape'); if (hit(9)) tap(el('menu').dataset.mode === 'pause' ? 'Escape' : 'Enter');
  } else if (where === 'panel') { if (hit(0) || hit(9)) el(el('next')?.hidden === false ? 'next' : 'go').click(); else if (hit(1)) tap('Escape'); }
  else if (where === 'sheet') onBoard(go, hit);
}
// The board of level 12: a name written with the cross, letter by letter, or a button pressed.
const ABC = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-. '];
function onBoard(go, hit) {
  const box = el('bname'), now = document.activeElement, write = el('board').dataset.mode === 'name' && box;
  if (write) {
    let s = box.value.toUpperCase(); if (go === 'ArrowUp' || go === 'ArrowDown') { const i = ABC.indexOf(s.at(-1)); s = s.slice(0, -1) + ABC[(i < 0 ? 0 : i + (go === 'ArrowUp' ? 1 : -1) + ABC.length) % ABC.length]; } else if (go === 'ArrowRight' && s && s.length < (box.maxLength > 0 ? box.maxLength : 16)) s += 'A'; else if (go === 'ArrowLeft') s = s.slice(0, -1);
    if (go) box.value = s; if (!el('padhelp')) { const h = document.createElement('small'); h.id = 'padhelp'; box.after(h); } el('padhelp').textContent = `Up and down change the letter, right adds one, left takes one away. ${PADS[brand].a} saves.`;
    if (hit(0) || hit(9)) el('bsave').click(); else if (hit(1)) el('bskip')?.click(); return;
  }
  const list = [...el('board').querySelectorAll('button')].filter(q => q.offsetParent); if (go && list.length) list[(Math.max(0, list.indexOf(now)) + (/Right|Down/.test(go) ? 1 : -1) + list.length) % list.length].focus(); if (hit(0)) (list.includes(now) ? now : list[0])?.click(); else if (hit(1)) tap('Escape');
}

/* ---------- sound: browsers keep it off until a key, a click or a finger. A controller often doesn't count ---------- */
const sounds = new Set(), Native = window.AudioContext || window.webkitAudioContext;
if (Native) { const Heard = class extends Native { constructor(...a) { super(...a); this.wanted = true; sounds.add(this); } resume() { this.wanted = true; return super.resume(); } suspend() { this.wanted = false; return super.suspend(); } close() { sounds.delete(this); return super.close(); } }; window.AudioContext = Heard; }
const silent = () => [...sounds].filter(s => s.wanted && s.state !== 'running' && s.state !== 'closed'), wake = () => { for (const s of silent()) s.resume().catch(() => {}); };
for (const e of ['pointerup', 'touchend', 'keydown', 'click']) addEventListener(e, q => q.isTrusted && wake(), {capture: true, passive: true});
let quiet = 0; setInterval(() => { quiet = device === 'pad' && silent().length ? quiet + 1 : 0; const tip = el('soundtip'); if (quiet > 2 && !tip) { const s = document.createElement('p'); s.id = 'soundtip'; s.textContent = 'Click once, or press any key, to hear the game'; document.body.append(s); } else if (!quiet && tip) tip.remove(); }, 500);

/* ---------- touch: the left thumb walks. For the right one there are two ways, chosen in the Commands page (root.dataset.touch) ----------
   simple (as it starts; Arnaud, 25 December 2026): one big button that jumps, or pays next to something to buy; a swipe dodges; she shoots by herself (assist, below).
   buttons: shoot, jump, dodge, and use where there is something to use. */
// Made simpler on 24 December 2026, after Arnaud's first game on an iPhone ("Not convinced by control on mobile. Can we simplify them a bit"): the ring sent most arrows over the enemies' heads, and catch, dodge and use were never found.
const ICONS = {Arrow: '<path d="M5 19L19 5M10 5h9v9"/>', KeyW: '<path d="M5 13l7-7 7 7M5 19l7-7 7 7"/>', Space: '<path d="M4 6l6 6-6 6M12 6l6 6-6 6"/>', KeyE: '<path fill="currentColor" d="M12 4l8 8-8 8-8-8z"/>', Escape: '<path d="M8 5v14M16 5v14"/>'}, TITLES = {Arrow: 'Shoot', KeyW: 'Jump', Space: 'Dodge', KeyE: 'Use', Escape: 'Pause'};
let pad = null, thumb = null, aim = null, simple = keep.get('touch', 'simple') !== 'buttons'; const known = keep.get('thumbs', {}), knows = c => known[c] > 3;
function used(c) { if (knows(c)) return; known[c] = (known[c] || 0) + 1; if (knows(c)) { keep.set('thumbs', known); pad.querySelector(`[data-code=${c}] small`)?.remove(); } }
// Where a tap on Shoot goes: the nearest enemy, those that stand in one of the eight directions first; then the boss; else the way she looks.
function target() {
  const q = her(); if (rule() !== 'play' || !q) return facing(); const y0 = q.y - 20, score = (x, y) => { const d = Math.hypot(x - q.x, y - y0), a = Math.atan2(y - y0, x - q.x) / (Math.PI / 4); return d * (1 + 2.5 * Math.abs(a - Math.round(a))); }; let best = null, least = 1e9;
  try { for (const m of mobs) { if (m.dead || Math.abs(m.x - q.x) > 400) continue; const y = m.y - (MOBS[m.kind]?.h || 36) / 2, s = score(m.x, y); if (s < least) { least = s; best = octant(m.x - q.x, y - y0); } } } catch {}
  if (best === null) try { if (awake() && boss.mode !== 'fallen' && Math.abs(boss.x - q.x) < 460) best = octant(boss.x - q.x, Math.min(0, boss.y - 60 - y0)); } catch {}
  return best ?? facing();
}
// Dodge also catches: when a shot is just about to hit her, it is caught, and gives an arrow.
function guard() {
  const q = her(); if (rule() !== 'play' || !q || q.catching > 0 || q.missed > 0) return 'Space'; let all = []; try { all = [...shots.filter(s => !s.ally), ...embers]; } catch {}
  return all.some(s => { const dx = s.x - q.x, dy = s.y - (q.y - 19), d = Math.hypot(dx, dy) || 1, near = -(dx * (s.vx || 0) + dy * (s.vy || 0)) / d; return d < 30 || near > 0 && (d - 30) / near < 0.18 && Math.abs(dx * (s.vy || 0) - dy * (s.vx || 0)) / Math.hypot(s.vx || 0, s.vy || 0) < 34; }) ? 'KeyS' : 'Space';
}
function build() {
  if (pad) return; pad = document.createElement('div'); pad.id = 'touch'; pad.hidden = true;
  pad.innerHTML = `<div class="swipe" data-code="swipe">${knows('swipe') ? '' : '<small>Swipe to dodge</small>'}</div><button type="button" tabindex="-1" class="big" data-code="big" data-does="jump" aria-label="Jump or pay"><svg class="jump" viewBox="0 0 24 24" aria-hidden="true">${ICONS.KeyW}</svg><svg class="use" viewBox="0 0 24 24" aria-hidden="true">${ICONS.KeyE}</svg><small></small></button><div class="walk" data-code="walk"><i class="base"><b></b>${knows('walk') ? '' : '<small>Walk</small>'}</i></div>`
    + Object.keys(ICONS).map(c => `<button type="button" tabindex="-1" data-code="${c}" aria-label="${TITLES[c]}">${c === 'Arrow' ? `<i class="wheel">${[0, 45, 90, 135, 180, 225, 270, 315].map(d => `<s style="transform:rotate(${d}deg)"></s>`).join('')}</i>` : ''}<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[c]}</svg>${knows(c) || c === 'Escape' ? '' : `<small>${TITLES[c]}</small>`}</button>`).join('');
  el('game').insertBefore(pad, el('panel')); const on = (q, name, f) => q.addEventListener(name, f), left = pad.querySelector('.walk'), bow = pad.querySelector('[data-code=Arrow]');
  bigButton(pad.querySelector('.big'), pad.querySelector('.swipe'), on);
  for (const b of pad.querySelectorAll('button')) {
    if (b === bow || b.dataset.code === 'big') continue; const code = b.dataset.code; on(b, 'pointerdown', e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch {} b.classList.add('on'); if (code === 'Escape') return tap(code); used(code); down(code === 'Space' ? guard() : code, 'finger ' + code); });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) on(b, n, () => { b.classList.remove('on'); drop('finger ' + code); });
  }
  // Walking: the middle is wherever the thumb lands, and follows it. A quick flick down drops through a ledge.
  on(left, 'pointerdown', e => { e.preventDefault(); if (thumb) return; try { left.setPointerCapture(e.pointerId); } catch {} const at = spotOf(e); thumb = {id: e.pointerId, x: at.x, y: at.y, dir: 0, path: []}; const base = left.firstChild, r = boxOf(left); base.style.left = `${at.x - r.left}px`; base.style.top = `${at.y - r.top}px`; base.firstChild.style.transform = ''; left.classList.add('on'); });
  on(left, 'pointermove', e => {
    if (e.pointerId !== thumb?.id) return; const at = spotOf(e), t = performance.now(), far = 46; let dx = at.x - thumb.x; if (Math.abs(dx) > far) { thumb.x = at.x - Math.sign(dx) * far; dx = Math.sign(dx) * far; const r = boxOf(left); left.firstChild.style.left = `${thumb.x - r.left}px`; }
    const was = thumb.dir; thumb.dir = Math.abs(dx) > (Math.sign(dx) === thumb.dir ? 7 : 12) ? Math.sign(dx) : 0; if (thumb.dir && !was) used('walk'); walk(stands ? 0 : thumb.dir, 'thumb');
    thumb.path = thumb.path.filter(q => t - q.t < 170); const high = Math.min(at.y, ...thumb.path.map(q => q.y)), side = Math.abs(at.x - (thumb.path[0]?.x ?? at.x)); thumb.path.push({t, x: at.x, y: at.y});
    if (at.y - high > 34 && at.y - high > side) { thumb.path = []; dropDown(); }
    left.firstChild.firstChild.style.transform = `translate(${dx}px, ${Math.max(-far, Math.min(far, at.y - thumb.y))}px)`;
  });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) on(left, n, e => { if (e.pointerId === thumb?.id) endWalk(); });
  // Shooting, like drawing a bow: the arrow leaves when the finger does. A tap aims by itself; a drag aims where you drag; back to the middle keeps the arrow.
  on(bow, 'pointerdown', e => { e.preventDefault(); if (aim) return; try { bow.setPointerCapture(e.pointerId); } catch {} aim = {id: e.pointerId, ...spotOf(e), oct: -1, dragged: false}; bow.classList.add('on'); });
  on(bow, 'pointermove', e => {
    if (e.pointerId !== aim?.id) return; const at = spotOf(e), x = at.x - aim.x, y = at.y - aim.y, far = Math.hypot(x, y);
    if (far > 20) { aim.dragged = true; aim.oct = octant(x, y); bow.style.setProperty('--turn', `${aim.oct * 45}deg`); } else if (far < 13) aim.oct = -1; bow.classList.toggle('drag', aim.oct >= 0);
  });
  on(bow, 'pointerup', e => { if (e.pointerId !== aim?.id) return; const {oct, dragged} = aim; endAim(); if (oct < 0 && dragged) return; used('Arrow'); clearTimeout(loose.timer); shoot(oct >= 0 ? oct : target(), 'bow'); loose.timer = setTimeout(() => drop('bow'), 60); });
  for (const n of ['pointercancel', 'lostpointercapture']) on(bow, n, e => { if (e.pointerId === aim?.id) endAim(); });
}
const loose = {timer: 0};
// Simple: what the big button does now. pay: hold it and one coin after the other goes in. take: once. use: the same, in paradise. show: something is missing here; hold it and see where to get it. leave: the way out; hold it to leave the level. A monster close by: always jump.
let big = null, wipe = null, does = 'jump', changed = -999, saidBefore = 'jump';
// Buying forgives a finger that comes early or late (Arnaud, 26 December 2026, from an iPhone: "sometimes i want to buy stuff on iphone but i jump mistakely"). Running, she is past a building in 0.3 seconds. So by touch:
// the place where you can buy is wider (WIDE), and a little wider still once you are in it (KEPT); the button stays on paying for a moment after you left it; she stands still while you pay; and one tap too many after buying does nothing.
const WIDE = 30, KEPT = 55, LATE = 300, SPENT = 600; let leaving = 0, coinAt = -9999, spentAt = -9999, paid = 0, stands = false; // milliseconds: LATE after leaving, SPENT after buying
try {
  const own = spots; spots = () => {
    const list = own(); if (both() && two.playing ? !her().touch : device !== 'touch') return list; const x = her().x, now = pay ? pay.x : chosen;
    for (const s of list) if (s.act && s.cost) { const was = s.reach || 28; s.reach = was + (s.label === 'Travel portal' || s.tree ? 0 : s.x === now ? KEPT : WIDE); if (Math.abs(s.x - x) > was && s.x !== now) s.last = (s.last || 0) + 30; } // what she really stands at goes first
    return list;
  };
} catch {} // a level whose rules look different keeps its own places
// A monster close by: the button only jumps, and nothing shows what she could use here (Arnaud, 26 December 2026: "in this case just dont display the action button"). Close is next to her at about her height: a chest's guards stand
// under its ledge, and they kept the chest shut. A little further and half a second later it is over (FREE), so that nothing flickers.
const LOW = typeof LEVEL === 'object' && LEVEL.close || 80, /* a level with lower ledges says less */ CLOSE = [80, LOW], AWAY = [115, LOW * 1.25], FREE = 500; let foe = false, foeAt = -9999;
const between = (q, m) => town.walls.some(w => w.hp > 0 && (w.x - q.x) * (w.x - m.x) < 0), over = m => MOBS[m.kind]?.flies ? 45 : 0; // over: one in the air dives at her
const danger = (q, [w, h]) => mobs.some(m => !m.dead && m.mode !== 'flee' && Math.abs(m.x - q.x) < w && Math.abs(m.y - q.y) < h + over(m) && !between(q, m));
// Outside the walls a fight is wider: she runs, jumps and turns round, and the camp or a place to build lies in the middle of it (Arnaud, 28 December 2026: "When I am fighting outside the base on mobile you should not show action / recruit villager to
// avoid blocking me from jumping"; the recording of that game: she pressed for a jump and paid, with a charging beast 200 to 300 away). So there every monster on her part of the screen that has noticed her counts, and it is over a second after the last one. One that lives there and has not seen her is no fight: she can still invite and open.
// Her height above the ground still counts, or the guards under a chest's ledge would keep it shut. FAR: comes in, is away again. YARDS: this close to the outer wall is still the base (the Eye, raising it).
const FAR = [340, 420], AFTER = 1000, YARDS = 60, above = o => (typeof floorAt === 'function' ? floorAt(o.x) : GROUND_Y) - o.y; let far = false, farAt = -9999;
const around = (q, w) => !inTown(q.x, YARDS) && mobs.some(m => !m.dead && m.mode !== 'flee' && !(m.home && !m.awake) && Math.abs(m.x - q.x) < w && Math.abs(above(m) - above(q)) < LOW + over(m) && !between(q, m));
const fighting = () => {
  try { const t = performance.now(), q = her(); if (danger(q, foe ? AWAY : CLOSE)) { foe = true; foeAt = t; } else if (t - foeAt > FREE) foe = false; if (around(q, FAR[far ? 1 : 0])) { far = true; farAt = t; } else if (t - farAt > AFTER || inTown(q.x, YARDS)) far = false; } catch { foe = far = false; }
  return foe || far;
};
try { const own = spot; spot = () => device === 'touch' && simple && !(both() && two.playing) && fighting() ? null : own(); } catch {}
function offer() {
  if (rule() === 'paradise') return window.paradise?.near?.() ? 'use' : 'jump'; // the party of the last level has its own places
  const q = her(); if (rule() !== 'play' || !q?.ground) return 'jump';
  try {
    if (fighting()) return 'jump'; if (pay) return 'pay';
    const s = spot(); if (!s?.act && wayFree()) return 'leave'; if (!s?.act && barred()) return 'show'; if (!s) return 'jump'; if (s.act) return s.cost ? 'pay' : 'take'; return atBuilding(s) && !thumb?.dir && !mobs.some(m => Math.abs(m.x - q.x) < 300) ? 'show' : 'jump';
  } catch { return 'jump'; }
}
const WORDS = {jump: 'Jump', pay: 'Hold to pay', take: 'Take', use: 'Use', show: 'Hold to see', leave: 'Hold to leave'};
function offers(t) {
  let now = 0; try { now = pay ? pay.coins.length >= pay.cost ? 2 : 1 : 0; } catch {} if (paid === 2 && !now) spentAt = t; paid = now; // 1 some coins are in, 2 all of them
  if (big) { if (big.what === 'jump' || big.done || !fighting()) return; big.done = true; drop('finger big'); } const next = offer(); if (next === does) { leaving = 0; return; } // a monster comes while a finger pays: no more coins, and the button jumps again
  if (next === 'jump' && her()?.ground && !fighting()) { leaving ||= t; if (t - leaving < LATE || t - changed < 350 || t - spentAt < SPENT) return; } leaving = 0; saidBefore = does; changed = t; does = next; const b = pad.querySelector('.big'); b.dataset.does = does; b.querySelector('small').textContent = does === 'jump' && knows('KeyW') ? '' : WORDS[does];
}
function bigButton(b, zone, on) {
  b.querySelector('small').textContent = knows('KeyW') ? '' : WORDS.jump;
  on(b, 'pointerdown', e => {
    e.preventDefault(); if (big) return; try { b.setPointerCapture(e.pointerId); } catch {} const t = performance.now(), early = t - changed < 180 && !fighting(), what = does === 'jump' ? early && saidBefore === 'pay' ? 'pay' : 'jump' : t - spentAt < SPENT && !paid ? 'none' : early && /show|leave/.test(does) ? 'jump' : does; // it changed just under the finger: paying wins. none: one tap too many after buying
    big = {id: e.pointerId, what, at: t, next: t + 260, ...spotOf(e)}; b.classList.add('on'); if (what === 'jump') { used('KeyW'); leap('finger big'); } else if (/show|leave/.test(what)) down('KeyE', 'finger big'); else if (what !== 'none') coinIn(); standStill(t);
  });
  on(b, 'pointermove', e => { if (e.pointerId === big?.id && !big.swiped && performance.now() - big.at < 260) { const at = spotOf(e), x = at.x - big.x, y = at.y - big.y; if (Math.abs(x) > 44 && Math.abs(x) > 1.3 * Math.abs(y)) { big.swiped = big.done = true; standStill(performance.now()); swipe(x); } else if (big.what !== 'jump' && y < -44) { big.swiped = big.done = true; standStill(performance.now()); drop('finger big'); leap('finger big'); } } }); // a quick swipe on it still dodges, and up it still jumps
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) on(b, n, e => { if (e.pointerId === big?.id) endBig(); });
  // Anywhere else on the right: a swipe to the side dodges, up jumps, down drops from a ledge.
  on(zone, 'pointerdown', e => { e.preventDefault(); if (wipe) return; try { zone.setPointerCapture(e.pointerId); } catch {} wipe = {id: e.pointerId, path: [{t: performance.now(), ...spotOf(e)}], done: false}; });
  on(zone, 'pointermove', e => {
    if (e.pointerId !== wipe?.id || wipe.done) return; const at = spotOf(e), t = performance.now(); wipe.path = wipe.path.filter(q => t - q.t < 220); wipe.path.push({t, ...at}); const x = at.x - wipe.path[0].x, y = at.y - wipe.path[0].y; if (Math.hypot(x, y) < 26) return; wipe.done = true;
    if (Math.abs(x) >= Math.abs(y)) swipe(x); else if (y < 0) leap('wipe'); else dropDown();
  });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) on(zone, n, e => { if (e.pointerId === wipe?.id) endWipe(); });
}
function swipe(x) { used('swipe'); if (guard() === 'KeyS') tap('KeyS'); else dodgeTo(Math.sign(x)); } // in the last moment before a shot hits her she catches it instead
// One coin: one short press of E. It stops when the thing is bought, so that a held finger never buys the next one too.
function coinIn() { coinAt = performance.now(); tap('KeyE'); if (big.what === 'take' || big.what === 'use') big.done = true; }
function payOn(t) { if (!big || big.what !== 'pay' || big.done || t < big.next) return; big.next = t + 130; try { if (!pay) big.done = true; else if (pay.coins.length < pay.cost && run.coins) coinIn(); } catch { big.done = true; } } // pay is empty again: bought, or no coin to begin with
// She stands still while a finger pays, and half a second after each coin, so that tapping coin by coin works while the other thumb still walks.
function standStill(t) {
  let on = false; try { on = !!big && /pay|leave/.test(big.what) && !big.done || !!pay && pay.coins.length < pay.cost && t - coinAt < 500 && !big?.swiped; } catch {} if (on && (fighting() || !her()?.ground)) on = false;
  if (on !== stands) { stands = on; walk(on ? 0 : thumb?.dir || 0, 'thumb'); }
}
function endBig() { big = null; land('finger big'); pad?.querySelector('.big').classList.remove('on'); }
function endWipe() { wipe = null; land('wipe'); }
// How long a jump is held says how high it goes. A finger only taps, about a tenth of a second, and that is too low for a boss's weak spot (level 4, parts 2 and 3: a player who taps never got there). So in a boss fight a tap jumps as high as a held button.
const HIGH = 200; let leapt = {at: 0, who: '', timer: 0}; // milliseconds
function leap(who) { if (leapt.timer) { clearTimeout(leapt.timer); drop(leapt.who); } leapt = {at: performance.now(), who, timer: 0}; down('KeyW', who); }
function land(who) {
  const left = HIGH - (performance.now() - leapt.at); let boss = false; try { boss = awake(); } catch {} // a level whose rules look different
  if (!boss || leapt.who !== who || left <= 0 || !downs.get('KeyW')?.has(who)) return drop(who); if (!leapt.timer) leapt.timer = setTimeout(() => { leapt.timer = 0; drop(who); }, left);
}
function endWalk() { thumb = null; walk(0, 'thumb'); pad?.querySelector('.walk').classList.remove('on'); }
function endAim() { aim = null; pad?.querySelector('[data-code=Arrow]').classList.remove('on', 'drag'); }
function lift() { if (thumb) endWalk(); if (aim) endAim(); if (big) endBig(); if (wipe) endWipe(); drop('bow'); for (const c in ICONS) drop('finger ' + c); }
addEventListener('pointerdown', e => { if (e.pointerType !== 'touch' && !(GLASS && e.pointerType === 'pen')) return; build(); using('touch'); }, {capture: true});
/* ---------- a phone: no zoom, and full screen from the first touch on the title (Arnaud, 26 December 2026) ---------- */
// No zoom: html[data-phone] in controls.css (iPhones ignore the viewport line below, but follow touch-action), and Safari's own pinch events are refused.
if (GLASS) {
  root.dataset.phone = GLASS; const m = document.querySelector('meta[name=viewport]'); if (m && !/user-scalable/.test(m.content)) m.content += ',minimum-scale=1,maximum-scale=1,user-scalable=no';
  for (const n of ['gesturestart', 'gesturechange', 'gestureend', 'dblclick']) document.addEventListener(n, e => e.preventDefault(), {passive: false});
  // Two fingers never zoom or move the page, and in play not even one does. The game's own buttons don't notice: they listen to pointers.
  const fixed = e => { if (e.cancelable && (e.touches.length > 1 || e.type === 'touchmove' && place() === 'play')) e.preventDefault(); }; for (const n of ['touchstart', 'touchmove']) document.addEventListener(n, fixed, {passive: false});
}
// Full screen: browsers allow it only from a finished tap (click). No iPhone allows it for a page (WebKit bug 206854, still open in December 2026): only a game opened from an icon on the
// Home Screen has no bars there, so the button explains that. An iPad allows it, but any swipe down leaves it again, so there it comes from the button only.
const filled = () => !!(document.fullscreenElement || document.webkitFullscreenElement), canFill = () => !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
const installed = () => navigator.standalone === true || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
let filling = null, filledOnce = false; // filling: a promise while the browser is still answering
function fill() {
  if (filling || filled() || !canFill()) return; const ask = root.requestFullscreen || root.webkitRequestFullscreen; if (!ask) return;
  try { filling = Promise.resolve(ask.call(root, {navigationUI: 'hide'})).then(() => { filledOnce = true; return screen.orientation?.lock?.('landscape'); }).catch(() => {}).then(() => { filling = null; }); } catch { filling = null; }
}
addEventListener('click', e => { if (GLASS && device === 'touch' && !IPAD && !filledOnce && !installed() && place() !== 'play' && !e.target.closest?.('[data-fill]')) fill(); }, {capture: true});
// The button: beside the sound in the menu, and beside pause while playing if full screen was left. It is only there while it can do something.
const FILL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg>', homely = () => IPHONE && !canFill() && top === self;
function fillButton(parent) { const b = document.createElement('button'); b.type = 'button'; b.tabIndex = -1; b.dataset.fill = ''; b.setAttribute('aria-label', 'Full screen'); b.innerHTML = FILL; b.addEventListener('click', e => { e.stopPropagation(); if (canFill()) fill(); else homeCard(); }); parent.append(b); return b; }
let fills = null;
function fillLook() {
  if (!GLASS || !el('menu')?.firstChild) return; fills ??= [fillButton(el('menu')), fillButton(pad)];
  const may = !filled() && !installed(), now = [may && (canFill() || homely()), may && canFill()]; fills.forEach((b, i) => { if (b.hidden === now[i]) b.hidden = !now[i]; });
}
function homeCard() {
  if (el('homecard')) return; const c = document.createElement('div'); c.id = 'homecard'; c.setAttribute('role', 'dialog'); c.setAttribute('aria-label', 'Full screen on iPhone');
  c.innerHTML = '<h2>Full screen on iPhone</h2><p>An iPhone doesn\'t let a web page hide the browser\'s bars. Opened from your Home Screen, the game has none.</p><ol><li>Tap Share. If you don\'t see it, tap ⋯ first.</li><li>Choose “Add to Home Screen”.</li><li>Open ElevenFold from its new icon.</li></ol><button type="button">Close</button>';
  c.querySelector('button').addEventListener('click', () => c.remove()); document.body.append(c);
}

addEventListener('contextmenu', e => { if (device === 'touch' && place() === 'play') e.preventDefault(); });
let looked = 0, there = 0;
function touchLook(t) {
  if (device === 'touch' && !pad && el('game')) build(); if (!pad) return; if (root.dataset.touch !== (simple ? 'simple' : 'buttons')) root.dataset.touch = simple ? 'simple' : 'buttons'; const on = device === 'touch' && place() === 'play'; if (pad.hidden === on) { pad.hidden = !on; if (!on) lift(); }
  fillLook(); if (!both()) assist.ease(on, on && simple); if (!on) return; if (simple) { offers(t); payOn(t); standStill(t); try { if (rule() === 'play') assist.shoot(); } catch (e) { if (!touchLook.told) console.warn('She can\'t shoot by herself here', touchLook.told = e); } return; } if (t - looked < 100) return; looked = t; if (usable()) there = t; pad.querySelector('[data-code=KeyE]').hidden = t - there > 500; // it stays a moment, so that it doesn't blink between two coins
  pad.querySelector('[data-code=Arrow]').classList.toggle('empty', rule() === 'play' && her()?.arrows === 0);
}

/* ---------- simple play on a phone: she shoots by herself, and enemies are a little slower (Arnaud, 25 December 2026: "much more simple, maybe with less control and more assist") ---------- */
// Only the rules are used here (rules/game.js of a level), never the page: tools/simple-bot.js runs this part without a browser.
const assist = (() => {
  const PACE = 0.6, CORE = 0.5, FAR = 290, HUNT = 210, HOME = 1.5; // seconds between two arrows (by hand 0.1 is possible), and at a boss's weak spot; how far she shoots at enemies and at animals; seconds a missed arrow lies there in a boss fight
  let last = -9, eased = false, was = [];
  const slower = 1.25, softer = 0.85, WARNS = ['slamWarn', 'wallWarn', 'callWarn', 'rockWarn', 'fireWarn'];
  // Longer warnings before a blow, slower shots and waves. Put back as soon as somebody plays with keys or a controller.
  // own: she chooses the shots herself (the simple controls, one player).
  function ease(on, own = false) {
    try {
      if (on !== eased) {
        eased = on; if (!on) { for (const [o, k, v] of was) o[k] = v; was = []; }
        else { const set = (o, k, by) => { if (typeof o?.[k] === 'number') { was.push([o, k, o[k]]); o[k] *= by; } else if (Array.isArray(o?.[k])) { was.push([o, k, o[k]]); o[k] = o[k].map(v => v * by); } }; for (const m of Object.values(MOBS)) set(m, 'warn', slower); for (const k of LEVEL.warns || WARNS) set(TUNE.boss, k, slower); set(TUNE.boss, 'waveSpeed', softer); }
      }
      if (on) for (const s of shots) if (!s.ally && !s.eased) { s.eased = true; if (!s.g) { s.vx *= softer; s.vy *= softer; } }
      if (own && awake()) for (const a of arrows) if (a.mode === 'stuck' && !a.ghost && a.age > HOME && !LEVEL.keeps?.(a)) comeBack(a); // she chose the shot, not the player: in a boss fight one that missed flies back by itself, so she isn't out of arrows when the boss opens. The steps in a boss are planted, not stuck: they stay
    } catch {}
  }
  const fast = () => TUNE.arrowSpeed * (K.speed || 1), late = () => 0.25 + (K.flat || 0); // an arrow flies straight for so long, then it falls
  // Where an arrow shot at this angle goes, until stop(x, y, vx, vy, age) says so.
  function fly(a, stop, most = 1) { const v = fast(), d = 1 / 120; let x = p.x + Math.cos(a) * 8, y = p.y - 20 + Math.sin(a) * 8, vx = Math.cos(a) * v, vy = Math.sin(a) * v; for (let t = d; t < most; t += d) { if (t > late()) vy += 500 * d; x += vx * d; y += vy * d; const s = stop(x, y, vx, vy, t); if (s) return s; } return null; }
  function angleTo(o, h) { // meets it where it will be
    let t = 0, x = o.x, y = o.y - h / 2; for (let i = 0; i < 3; i++) { x = o.x + (o.vx || 0) * t; y = o.y - h / 2 - 250 * Math.max(0, t - late()) ** 2; t = Math.hypot(x - p.x, y - p.y + 20) / fast(); } return Math.atan2(y - p.y + 20, x - p.x);
  }
  const free = (a, o) => { const far = Math.abs(o.x - p.x); return fly(a, (x, y) => Math.abs(x - p.x) >= far - 8 ? 'there' : inside(x, y) ? 'stone' : null) !== 'stone'; };
  function atEnemies(far) {
    const list = []; for (const m of mobs) { const T = MOBS[m.kind], d = Math.hypot(m.x - p.x, m.y - p.y); if (m.dead || m.mode === 'flee' || d > far) continue; list.push([d - (m.mode === 'warn' ? 60 : 0), m, T.h]); }
    for (const [, m, h] of list.sort((a, b) => a[0] - b[0])) { const a = angleTo(m, h); if (typeof shielded === 'function' && shielded(m, Math.cos(a), Math.sin(a))) continue; if (free(a, m)) return a; }
    return null;
  }
  function atAnimals() { if (p.arrows < 3 || typeof beasts === 'undefined') return null; for (const a of beasts) if (!a.dead && !a.away && Math.abs(a.x - p.x) < HUNT) { const g = angleTo(a, BEASTS[a.kind].h); if (free(g, a)) return g; } return null; }
  // A level says itself where she should aim at its boss: LEVEL.aim({fly, angleTo, free}) gives an angle, or null when nothing is worth an arrow now. LEVEL.warns: which times in TUNE.boss are warnings. LEVEL.pace: seconds between two arrows at it (CORE).
  // The boss of level 1: its core opens only from above. Below, she shoots the next step to climb into its stone; above, the core.
  function atCore() {
    if (boss.shut > 0 || p.y - 20 > boss.y - GOLEM.top - 2) return null; const cx = boss.x + GOLEM.coreX, y0 = p.y - 20;
    for (const dx of [0, -8, 8, -15, 15]) for (const up of [4, 14, -4]) { const a = Math.atan2(boss.y - GOLEM.top - up - y0, cx + dx - p.x); if (fly(a, (x, y, vx, vy, t) => meets(x, y, vx, vy, t), 0.8) === 'core') return a; }
    return null;
  }
  function meets(x, y, vx, vy, t) { // what arrowMeetsBoss (rules/game.js) would do with it
    const dx = x - boss.x, up = boss.y - y; if (Math.abs(dx - GOLEM.coreX) < 20 && up < GOLEM.top + 24 && up > GOLEM.top - 8) return vy > Math.abs(vx) * 0.45 ? 'core' : 'shut';
    if (t >= 0.03 && (fistAt(dx, up - boss.dip) || GOLEM.stone.some(([l, r, top, low], i) => (i < 3 || boss.arm) && dx > l && dx < r && up < top && up > low + (i > 1 ? Math.max(0, boss.fists[i === 2 ? 'L' : 'R'].up) : 0)))) return {up: GROUND_Y - y, x}; return y > GROUND_Y ? 'ground' : null;
  }
  const STEPS = [92, 178]; // how high above the ground: each one is an easy double jump from the one before, the roof (220) from the last
  function atStone() {
    const dx = Math.abs(p.x - boss.x); if (p.on?.boss && !p.on.arrow || dx > 330 || dx < 120 || p.arrows < 2) return null; const side = Math.sign(p.x - boss.x), at = arrows.filter(a => a.mode === 'planted' && (a.x - boss.x) * side > 40 && a.hold - a.age > 1.2), here = GROUND_Y - p.y;
    for (const up of STEPS) {
      if (up < here - 10 || at.some(a => Math.abs(GROUND_Y - a.y - up) < 24)) continue; if (up > here + 130) return null;
      let best = null, off = 15; for (let i = 0; i < 34; i++) { const e = i * 0.045, a = side < 0 ? -e : Math.PI + e, s = fly(a, meets, 0.9); if (s?.up !== undefined && Math.abs(s.up - up) < off) { off = Math.abs(s.up - up); best = a; } } if (best !== null) return best;
    }
    return null;
  }
  const calm = () => { try { return !!(trip || guide) || !!gate; } catch { return false; } };
  // Called again and again while playing: one arrow when it is time and there is something worth it.
  function shoot() {
    if (now < last) last = -9; if (!p.arrows || p.cooldown > 0 || p.catching > 0 || p.dodge > 0 || p.thrown > 0 || p.aim || now - last < (LEVEL.pace || CORE) || calm()) return false; let a = null;
    const big = typeof awake === 'function' && awake() && boss.mode !== 'turn' && (LEVEL.aim || typeof GOLEM === 'object' && typeof fistAt === 'function'); if (big) a = LEVEL.aim ? LEVEL.aim({fly, angleTo, free}) : atCore();
    if (a === null) { if (now - last < PACE) return false; a = atEnemies(big ? 130 : FAR); if (a === null && big) a = (LEVEL.aim ? null : atStone()) ?? atEnemies(FAR); if (a === null && !big) a = atAnimals(); }
    if (a === null) return false; last = now; const x = Math.cos(a), y = Math.sin(a), look = Math.abs(x) > 0.05 ? Math.sign(x) : p.face; if (typeof two === 'object' && two.on) globalThis.coopKey(`s ${x} ${y} ${look}`); else { globalThis.shoot({x, y}); p.face = look; } return true;
  }
  globalThis.easeFoes = ease; // for two players the rules call it themselves, when one of them plays with fingers (coop/two.js)
  return {shoot, ease};
})();
/* assist: end */

/* ---------- the Commands page of the menu. It opens with the few things to know for what you play with, in short lines; one button leads to everything that can be changed (deep), with a part for each way to play ----------
   Arnaud, 30 December 2026: the page was "a bit" too complex */
const TABS = [['keys', 'Keyboard'], ['pad', 'Controller'], ['touch', 'Touch']].filter(([id]) => id !== 'touch' || GLASS || navigator.maxTouchPoints > 0), MORE = {keys: 'Change keys', pad: 'Controller options', touch: 'Touch options'};
let deep = false;
const sheetOf = () => el('menu')?.querySelector('[data-view=commands] .sheet'), kbd = s => `<kbd>${s}</kbd>`, esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const rows = list => `<dl>${list.map(([k, does]) => `<dt>${k}</dt><dd>${does}</dd>`).join('')}</dl>`;
function brief() { // what each thing does, for the way of playing in use: [sign, words], and the two that are rarely needed in one quiet line
  const key = c => `<kbd class="key" data-key="${c}">${esc(label(binds[c]))}</kbd>`, use = 'Build, hire, pick up', twice = 'Jump, twice to go higher';
  if (device === 'keys') return [[[key('KeyA') + key('KeyD'), 'Move'], [key('KeyW'), twice], [key('KeyS'), 'Catch or parry'], [key('Space'), 'Dodge'], [`<span class="arrows">${['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'].map(key).join('')}</span>`, 'Aim and shoot'], [key('KeyE'), use]], [[key('KeyC'), 'Camera'], [kbd('Esc'), 'Pause']]];
  if (device === 'pad') { const n = PADS[brand]; return [[['Left stick', 'Move'], [kbd(n.a), twice], [kbd(n.l1), 'Catch or parry'], [kbd(n.r1), 'Dodge'], ['Right stick', 'Aim and shoot'], [kbd(n.y), use]], [[kbd(n.view), 'Camera'], [kbd(n.menu), 'Pause']]]; }
  return [simple ? [['Left thumb', 'Walk'], [icon('KeyW'), twice], [icon('KeyE'), 'Hold: build, hire, pick up'], ['Swipe right side', 'Dodge or catch'], ['Shooting', 'Sella does it by herself']] : [['Left thumb', 'Walk'], [icon('Arrow'), 'Shoot, drag to aim'], [icon('KeyW'), twice], [icon('Space'), 'Dodge or catch'], [icon('KeyE'), use]], []];
}
function paint(focus) {
  const sheet = sheetOf(); if (!sheet) return; let box = sheet.querySelector('.ways'); if (!box) { sheet.querySelector('dl')?.remove(); box = document.createElement('div'); box.className = 'ways'; sheet.querySelector('h2').after(box); box.addEventListener('click', clicked); sheet.querySelector('.back').addEventListener('click', e => { if (out()) e.stopImmediatePropagation(); }, {capture: true}); }
  const had = box.contains(document.activeElement) ? document.activeElement.dataset.is : null, title = sheet.querySelector('h2'); let body = ''; box.classList.toggle('brief', !deep);
  if (!deep) {
    const [main, rare] = brief(); title.textContent = 'Commands';
    box.innerHTML = rows(main) + (rare.length ? `<p class="rare">${rare.map(([k, does]) => `<span>${k} ${does}</span>`).join('')}</p>` : '') + `<p class="row"><button class="pick" data-is="deep" data-deep>${MORE[device]}</button></p>`;
    if (focus || had) box.querySelector('[data-deep]').focus({preventScroll: true}); return;
  }
  const tab = shown || device; title.textContent = MORE[tab];
  if (tab === 'keys') {
    const key = c => `<button class="key" data-is="${c}" data-bind="${c}" aria-label="Change this key, now ${esc(label(binds[c]))}">${asking === c ? '…' : esc(label(binds[c]))}</button>`, does = Object.fromEntries(ACTIONS);
    body = `<p class="row"><span>Hands</span>${PRESETS.map((q, i) => `<button class="pick${same(q) ? ' on' : ''}" data-is="set${i}" data-set="${i}">${q.name}</button>`).join('')}</p><p class="row"><span>Letters</span><button class="pick on" data-is="letters" data-letters>${layout()}${chosen ? '' : ', found by itself'}</button></p><p class="tell" role="status">${asking ? 'Press the new key now. Esc keeps the old one.' : 'Choose any key below to change it.'}</p>`
      + rows([[key('KeyA') + key('KeyD'), 'Move left and right'], [key('KeyW'), does.KeyW], [key('KeyS'), does.KeyS], [key('Space'), does.Space], [`<span class="arrows">${['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'].map(key).join('')}</span>`, 'Aim and shoot, two at once for diagonals'], [key('KeyE'), does.KeyE], [key('KeyC'), does.KeyC], [kbd('Esc'), 'Pause']]);
  } else if (tab === 'pad') {
    const n = PADS[brand]; body = `<p class="tell" role="status">${refused ? 'This page is not allowed to read controllers.' : connected ? `Connected: ${esc(PADS[brandOf(connected)].name)} controller` : 'Plug in or pair a controller, then press any of its buttons.'}</p>`
      + rows([['Left stick', 'Move'], [kbd(n.a) + kbd('D-pad ↑'), 'Jump, and again in the air. With the stick down: drop from a ledge'], ['Right stick', 'Push to aim and shoot at once'], [kbd(n.r1), 'Dodge the way you point the left stick. Not pointing: the way she faces'], [kbd(n.l1) + kbd('Right stick press'), 'Catch or parry'], [kbd(n.y), does_use()], [kbd(n.view), 'Change the camera'], [kbd(n.menu), 'Pause']])
      + `<p class="row"><span>Vibration</span>${[[true, 'On'], [false, 'Off']].map(([on, name]) => `<button class="pick${on === shakes ? ' on' : ''}" aria-pressed="${on === shakes}" data-is="shake${name}" data-shake="${on}">${name}</button>`).join('')}${connected && !motor() ? '<span class="cannot">Not possible with this browser and controller</span>' : ''}</p>`;
  } else {
    const way2 = (on, name, id) => `<button class="pick${on ? ' on' : ''}" aria-pressed="${on}" data-is="touch${id}" data-touch="${id}">${name}</button>`;
    body = `<p class="row"><span>Buttons</span>${way2(simple, 'Simple', 'simple')}${way2(!simple, 'All buttons', 'buttons')}</p>` + (simple
      ? rows([['Left thumb', 'Slide to walk. Flick down to drop from a ledge'], [icon('KeyW'), 'The big button: jump, and again in the air'], [icon('KeyE'), 'Next to something to build or buy, it pays. Hold it to put in all the coins. At the way out, hold it to leave'], ['Swipe right side', 'Dodge left or right. Just before a shot hits you: catch it'], ['Shooting', `Sella shoots by herself. ${LEVEL.aims || 'At a boss she shoots steps to climb, then its weak spot'}`]])
      : rows([['Left thumb', 'Slide to walk. Flick down to drop from a ledge'], [icon('Arrow'), 'Tap: shoots the nearest enemy. To aim yourself, drag and let go'], [icon('KeyW'), 'Jump, and again in the air'], [icon('Space'), 'Dodge. Catches a shot that is about to hit you'], [icon('KeyE'), 'Shows up where you can build, hire or pick up']]));
  }
  box.innerHTML = `<p class="row tabs">${TABS.map(([id, name]) => `<button class="pick${id === tab ? ' on' : ''}" aria-pressed="${id === tab}" data-is="tab${id}" data-tab="${id}">${name}</button>`).join('')}</p>${body}`;
  const to = focus || had; if (to) box.querySelector(`[data-is="${to}"]`)?.focus({preventScroll: true});
}
const does_use = () => 'Build, hire, pick up. Hold it at a building to see your town, at the way out to leave', icon = c => `<kbd class="icon"><svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[c]}</svg></kbd>`;
function out() { if (!deep) return false; deep = false; asking = null; shown = null; paint('deep'); return true; } // Back and Esc: from the options to the short page first
const note = text => { const n = sheetOf()?.querySelector('.tell'); if (n) n.textContent = text; };
function clicked(e) {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if ('deep' in d) { deep = true; shown = null; paint('tab' + device); sheetOf().scrollTop = 0; } else if (d.tab) { asking = null; shown = d.tab; paint(d.is); } else if (d.set) { asking = null; choose({...SAME, ...PRESETS[d.set].binds}); } else if (d.bind) { asking = d.bind; paint(d.is); } else if (d.shake) { still(); shakes = d.shake === 'true'; keep.set('vibration', shakes); paint(d.is); if (shakes) feel('hurt', true); } else if (d.touch) { lift(); simple = d.touch === 'simple'; keep.set('touch', d.touch); paint(d.is); }
  else if ('letters' in d) { const all = [null, ...Object.keys(LAYOUTS)]; chosen = all[(all.indexOf(chosen) + 1) % all.length]; keep.set('layout', chosen); paint(d.is); }
}
function turn(by) { if (!deep) return; const i = TABS.findIndex(([id]) => id === (shown || device)); asking = null; shown = TABS[(i + by + TABS.length) % TABS.length][0]; paint('tab' + shown); }
const lit = (code, on) => { const b = el('menu')?.querySelector(`:is([data-bind="${back[code]}"],[data-key="${back[code]}"])`); b?.classList.toggle('lit', on); };
function inCommands(code, again) { // arrows go from button to button, Enter presses
  const list = [...sheetOf().querySelectorAll('button')].filter(b => b.offsetParent), now = list.includes(document.activeElement) ? document.activeElement : list.at(-1); lit(code, true);
  if (/^(Enter|NumpadEnter|Space)$/.test(code)) { if (!again) now.click(); return; } if (!/^Arrow/.test(code)) return;
  const at = boxOf(now), mx = r => r.left + r.width / 2, my = r => r.top + r.height / 2, flat = /Left|Right/.test(code), sign = /Right|Down/.test(code) ? 1 : -1; let best = null, score = 1e9;
  for (const b of list) { const r = boxOf(b), dx = mx(r) - mx(at), dy = my(r) - my(at), ahead = (flat ? dx : dy) * sign, off = Math.abs(flat ? dy : dx); if (b === now || ahead < 6 || flat && off > 22) continue; const s = ahead + off * (flat ? 2 : 0.3); if (s < score) { score = s; best = b; } }
  if (best) { best.focus({preventScroll: true}); best.scrollIntoView({block: 'nearest'}); }
}
new MutationObserver(() => { const m = el('menu'); if (!m?.dataset.mode) return; words(); if (m.hidden || m.dataset.view !== 'commands') { asking = null; shown = null; deep = false; poll.sheet = false; } else if (!poll.sheet) { poll.sheet = true; paint(); } }).observe(root, {subtree: true, attributes: true, attributeFilter: ['data-view', 'data-mode', 'hidden']});

addEventListener('blur', () => { still(); dropAll(); lift(); asking = null; }); addEventListener('pagehide', still); document.addEventListener('visibilitychange', () => { if (document.hidden) still(); });
root.dataset.controls = device; whichWay(); const loop = t => { requestAnimationFrame(loop); poll(t); touchLook(t); hintLook(); }; requestAnimationFrame(loop);
const about = q => ({index: q.index, id: q.id, brand: brandOf(q.id), name: PADS[brandOf(q.id)].name});
window.controls = {sign, /** the controllers that are there, the one in use first */ get pads() { return pads().map(about).sort((a, b) => (b.index === poll.pad) - (a.index === poll.pad) || a.index - b.index); }, get simple() { return simple; }, get device() { return device; }, get binds() { return {...binds}; }, get layout() { return layout(); }, get downs() { return [...downs.keys()]; }, get refused() { return refused; }, get place() { return place(); }, get way() { return way; }, get edge() { return edge; }, glass: GLASS};
})();
