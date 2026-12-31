// Playing as two: the cards (invite, wait, friend away ...), the connection (line.js) and the clock that keeps both computers in step (sync.js). main.js hands its keys and its frames over while `on`.
// All words go on one page of the menu (menu.card), so keyboard, controller and fingers work there as in the rest of the menu.
import {createLine, invited, inviteLink, placeIn, codeAt} from './line.js';
export {invited};
const WHY = {network: 'Can\'t reach the service that connects players. Check your connection and try again.', browser: 'This browser can\'t connect players. Try Chrome, Edge, Firefox or Safari.', nobody: 'Your friend\'s game isn\'t open right now. Keep this page open: it joins as soon as they are there.', full: 'This game already has two players.', version: 'You two have different versions of the game. Reload the page on both sides and try again.'};
if (window.desktop) { WHY.network = 'Can\'t reach the service that connects players. Check your internet connection and try again.'; WHY.browser = 'This computer can\'t connect players.'; WHY.version = 'You two have different versions of the game. Update it on both computers and try again.'; }
// In the program for Steam and the Mac there is no address to send: the friend types a code instead. desktop.floors: [{id, floor}] of all floors, from the ground up, so that the code can open the right one.
const FLOORS = window.desktop?.floors, spelled = code => code.toUpperCase(), typed = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const TWO = 'elevenfold-two', TYPED = 'elevenfold-typed', FRESH = 15 * 60000; // both on their way to the next floor, which is a page of its own: {code, me, shared, chairs, place, at}, kept in this window only
const SILENT = 2.5, TALK = 1 / 30, LEASH = 620; // seconds without a word until the game waits; how often both speak; how far apart you may be on one screen

/** menu: menu.js. begun(again, live, trail): a game starts; live: out of the one that was being played alone; trail: the journey the friend brought us on. over(): back to the title screen. resume(): the paused game goes on. alone(): the friend is gone and you play on. keep(): save, we stop here. up(): leave for the next floor. paradise(): the last boss is beaten. save: save.js */
export function createCoop({menu, begun, over, alone, resume, keep, up, paradise, save}) {
  let mode = 'off', line = null, sync = null, me = 0, game = null, age = 0, soon = null, mine = false, theirs = false, left = false, going = false, joined = '', shown = '', spoke = 0, owed = 0, late = []; // late: keys let go while the game waited.
  // mode: off, opening, waiting, joining, online, shared (one computer: a controller and the keyboard, or two controllers). game: what this one was started with
  const downs = [new Set(), new Set()], queue = [[], []], fingers = () => document.documentElement.dataset.controls === 'touch';
  const playing = () => mode === 'online' || mode === 'shared', alone_ = () => !playing() && /^(play|paused|ending)$/.test(state); // alone_: somebody plays alone here, and a friend can step in

  /* ---------- cards ---------- */
  const key = code => `<kbd data-key="${code}">${window.keyName(code)}</kbd>`, keys = l => `<span>${l.map(key).join('')}</span>`;
  function card(name, title, text, buttons, more = '', esc = null) {
    shown = name; if (!menu.mode) menu.open('pause');
    const box = menu.card(`<h2>${title}</h2>${text ? `<p>${text}</p>` : ''}${more}<div class="row">${buttons.map(([word], i) => `<button data-n="${i}"${i ? '' : ' class="go"'}>${word}</button>`).join('')}</div>`, esc || (() => {}));
    buttons.forEach(([, act], i) => { box.querySelector(`[data-n="${i}"]`).onclick = e => act(e.currentTarget); }); return box;
  }
  const close = () => { shown = ''; if (menu.mode) menu.close(); };
  const LEAVE = ['Leave the game', () => leave()], BACK = ['Back', () => cancel()], ALONE = ['Start without them', () => { shown = ''; resume(); menu.close(); }];
  const forget = () => { try { sessionStorage.removeItem(TWO); } catch {} };
  function open() { // from the menu's own entry, on the title screen or in a paused game, or by an invited friend's link
    window.fetchSecond?.(); if (mode === 'waiting') return invite(); if (invited() && !alone_()) return card('invited', 'Your friend invited you', 'You play in their garden, each on your own screen.', [['Join the game', () => connect(invited())], ['Play alone', () => { history.replaceState(null, '', location.pathname + location.search); menu.show('main'); }]], '', () => menu.show('main'));
    const list = [['Invite a friend', () => connect('')], ...FLOORS ? [['Join a friend', () => enter()]] : [], ...fingers() ? [] : [['Same screen', () => { chairs = [null, null]; sitDown(); }]], BACK];
    card('start', 'Play as two', `If one of you falls, the other stands beside them and holds ${key('KeyE')}. You lose when both are down, or when the town falls.${alone_() ? ' Your friend steps into the game as it is now.' : save.info ? ' This begins a new game, which isn\'t saved on this floor, because your saved one stays. To play the saved one together, continue it and choose this in the pause menu.' : ''}`, list, '', cancel);
  }
  /* Two at one computer (Arnaud, 2026-12-31: "1 controller / 1 keyboard, 2 controllers"): never both on the keyboard. chairs: what each plays with, 'keys' or a controller {index, id, brand, name, seen}. */
  let chairs = [null, null]; const padAt = c => c && c !== 'keys' && window.controls.pads.find(q => q.index === c.index && q.id === c.id);
  function deal() { // whoever has a controller that is still there keeps it, free ones go to those without, and one of the two may have the keyboard. False: no controller at all
    const all = window.controls.pads, next = chairs.map(c => padAt(c) || null), free = all.filter(q => !next.some(c => c?.index === q.index)); if (!all.length) return false;
    for (const keys of [false, true]) for (const i of [0, 1]) if (!next[i] && (chairs[i] === 'keys') === keys) next[i] = free.shift() || null; chairs = next.map(c => c ? {...c, seen: true} : 'keys'); return true;
  }
  function sitDown(dealt = false) { // the card: who plays with what
    const on_ = mode === 'shared', out = on_ ? LEAVE : BACK, away = on_ ? () => {} : cancel; if (!dealt && !deal()) return card('seats', on_ ? 'The controller is gone' : 'Two on one screen', on_ ? 'The game waits. Plug it in or pair it again, then press any of its buttons.' : 'For this you need a controller. One of you plays with it and the other with the keyboard, or each of you has one. Plug one in or pair it, then press any of its buttons.', [out], '', away);
    const row = (l, does) => `<dt><span>${l.map(s => `<kbd>${s}</kbd>`).join('')}</span></dt><dd>${does}</dd>`, both = !chairs.includes('keys'), again = next => { chairs = next; sitDown(true); };
    const side = (c, i) => { const s = k => window.controls.sign(k, c), pad = c !== 'keys'; return `<div><h3 class="${['one', 'two'][i]}">${['Coral', 'Blue'][i]}: ${pad ? `${c.name} controller${both && c.name === chairs[1 - i].name ? ` ${c.index < chairs[1 - i].index ? 1 : 2}` : ''}` : 'keyboard'}</h3><dl>${pad ? row(['Left stick'], 'Move') : row([s('KeyA'), s('KeyD')], 'Move')}${row([s('KeyW')], 'Jump')}${row([s('KeyS')], 'Catch or parry')}${row([s('Space')], 'Dodge')}${pad ? row(['Right stick'], 'Shoot') : row(['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'].map(s), 'Shoot')}${row([s('KeyE')], 'Buy, or lift your friend')}</dl></div>`; };
    const spare = window.controls.pads.find(q => !chairs.some(c => c.index === q.index)), go = on_ ? ['Play on', () => api.resume()] : ['Start', () => { const live = alone_(); me = 0; mode = 'shared'; begin({came, seed: Math.random() * 2 ** 31 | 0, leash: LEASH, fingers: [false, false]}, null, live); }];
    card('seats', on_ ? 'Who plays with what now?' : 'Two on one screen', '', [go, ['Swap', () => again([chairs[1], chairs[0]])], ...both ? [['Use the keyboard', () => again([chairs[0], 'keys'])]] : spare ? [['Use both controllers', () => again(chairs.map(c => c === 'keys' ? {...spare, seen: true} : c))]] : [], out], `<div class="both">${chairs.map(side).join('')}</div>`, on_ ? go[1] : away);
  }
  /** controls.js: a controller came or went. True while two play at this computer */
  function plugs() {
    if (shown === 'seats') { sitDown(); return mode === 'shared'; } if (mode !== 'shared') return false; if (!/^(play|ending)$/.test(state)) return true; // after a lost game begin() looks again
    const free = window.controls.pads.filter(q => !chairs.some(c => padAt(c)?.index === q.index)); let gone = false;
    chairs = chairs.map(c => c === 'keys' ? c : padAt(c) ? {...c, seen: true} : c.seen ? (gone = true, c) : free.length ? {...free.shift(), seen: true} : c); if (gone) { if (!mine) { api.pause(); keep(); } sitDown(); } return true;
  }
  function enter(wrong = '') { // the friend's code
    const go = () => { const code = typed(box.querySelector('input').value), place = placeIn(code), there = FLOORS[place - 1]; if (!there) return enter('That code isn\'t complete. It has six letters and numbers.'); if (place === placeOf()) return connect(code); keep(); try { sessionStorage.setItem(TYPED, code); } catch {} location.href = `../${there.id}/index.html#join=${code}`; };
    const box = card('enter', 'Join a friend', wrong || 'Type the code your friend sees in their game, under "Play as two", "Invite a friend".', [['Join', go], ['Back', () => { shown = ''; open(); }]], '<input class="link code" aria-label="Your friend\'s code" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="24">', () => { shown = ''; open(); });
    const field = box.querySelector('input'); field.addEventListener('keydown', e => { if (/Enter$/.test(e.code)) { e.preventDefault(); e.stopPropagation(); go(); } }); field.focus();
  }
  function cancel() { clearInterval(soon); if (FLOORS && invited()) history.replaceState(null, '', location.pathname + location.search); forget(); hangUp(); mode = 'off'; shown = ''; if (menu.mode === 'pause' && !alone_()) { menu.open('title'); } else menu.show('main'); }
  /** join: the friend's code, or '' to invite one. trip: both come from the floor below and know the code already */
  async function connect(join, trip = '') {
    if (mode !== 'off') return; mode = 'opening'; beat(); me = join ? 1 : 0; joined = join; const back = join || !trip ? [BACK] : [ALONE, BACK]; card('wait', join ? 'Joining your friend' : trip ? 'Waiting for your friend' : 'Invite your friend', 'Connecting.', [BACK], '', cancel);
    const mineNow = {}, l = await createLine(join, {key: m => { if (mineNow.line === line) sync?.receive(m); }, tell: m => { if (mineNow.line === line) hear(m); }, open: () => { mineNow.line === line && met(); }, shut: () => {}}, trip); mineNow.line = l;
    if (mode !== 'opening') return l.stop?.(); if (l.failed) { mode = 'off'; return card('failed', 'No connection', WHY[l.failed], [['Try again', () => connect(join, trip)], ...back], '', cancel); }
    line = l; mode = join ? 'joining' : 'waiting'; if (join) { if (l.open) met(); searching(l, trip); return; }
    if (trip) card('wait', 'Waiting for your friend', 'You go on together, with your army. It starts by itself when they are here.', back, '', cancel); else invite(); if (l.open) met();
  }
  function searching(l, trip) { let none = 0; const look = setInterval(() => { if (line !== l || mode !== 'joining') return clearInterval(look); none = l.trouble === 'nobody' ? none + 1 : none; if (none === 2 && shown === 'wait') card('wait', 'Joining your friend', trip ? 'They are not here yet. This page keeps looking for them.' : FLOORS ? 'No game answers to this code yet. Check it with your friend. You join as soon as their invitation is open.' : WHY.nobody, [BACK], '', cancel); }, 1500); }
  const playOn = () => { shown = ''; menu.close(); resume(); };
  function inviteCode() { // where there is no address to send
    const live = alone_(), box = card('wait', 'Invite your friend', `They choose "Play as two" and "Join a friend" in their ElevenFold, and type this code. ${live ? 'They can step into your game whenever they like, also while you play on.' : 'The game starts by itself when they join.'}`, [['Copy code', async b => { try { await navigator.clipboard.writeText(spelled(line.code)); } catch { box.querySelector('input').select(); document.execCommand('copy'); } b.textContent = 'Copied'; setTimeout(() => { b.textContent = 'Copy code'; }, 1800); }], ...live ? [['Play on', playOn], ['Close the invitation', () => cancel()]] : [BACK]], '<input class="link code" readonly aria-label="The code for your friend">', live ? () => { shown = ''; menu.show('main'); } : cancel);
    box.querySelector('input').value = spelled(line.code);
  }
  function invite() { if (FLOORS) return inviteCode(); // the line stays open while you play alone, so the friend can come whenever they like (Arnaud, 2026-12-26)
    const live = alone_(), touch = fingers() && navigator.share, box = card('wait', 'Invite your friend', live ? 'Send them this link. They can step into your game whenever they like, also while you play on.' : 'Send them this link. The game starts by itself when they join.', [[touch ? 'Send the link' : 'Copy link', async b => { const u = inviteLink(line.code); if (touch) return void navigator.share({title: 'ElevenFold', url: u}).catch(() => {}); try { await navigator.clipboard.writeText(u); } catch { const i = box.querySelector('input'); i.select(); document.execCommand('copy'); } b.textContent = 'Copied'; setTimeout(() => { b.textContent = 'Copy link'; }, 1800); }], ...live ? [['Play on', playOn], ['Close the invitation', () => cancel()]] : [BACK]], '<input class="link" readonly aria-label="Invite link">', live ? () => { shown = ''; menu.show('main'); } : cancel);
    box.querySelector('input').value = inviteLink(line.code);
  }

  /* ---------- to the next floor, together ---------- */
  /** both leave for the floor above. asked: the friend has said so and waits for our answer */
  function onward(asked = false) {
    if (going) return; going = true; const shared = mode === 'shared'; try { sessionStorage.setItem(TWO, JSON.stringify({code: shared ? '' : codeAt(line?.code || joined, placeOf() + 1), me, shared, chairs: shared ? chairs : null, place: placeOf() + 1, at: Date.now()})); } catch {}
    if (shared) return up(true); if (!line) return up(me === 0); line.tell({up: 1}); setTimeout(() => up(me === 0), asked ? 250 : 3000); // the answer needs a moment to get there; without one we go alone, and they follow or not
  }
  /** at the start of a page: did two come here together? */
  function arrive() {
    let code = ''; try { code = sessionStorage.getItem(TYPED); sessionStorage.removeItem(TYPED); } catch {} if (code && code === invited()) { window.fetchSecond?.(); menu.open('pause'); connect(code); return true; } // typed on another floor a moment ago
    let t = null; try { t = JSON.parse(sessionStorage.getItem(TWO)); } catch {} if (!t || t.place !== placeOf() || Date.now() - t.at > FRESH) { forget(); return false; }
    window.fetchSecond?.(); menu.open('pause'); if (t.shared) { me = 0; mode = 'shared'; chairs = t.chairs.map(c => c === 'keys' ? c : {...c, seen: false}); /* a new page knows a controller only once one of its buttons is pressed */ begin({came, seed: Math.random() * 2 ** 31 | 0, leash: LEASH, fingers: [false, false]}); } else connect(t.me ? t.code : '', t.code); return true;
  }
  /** the last boss is beaten: each goes to the party on their own screen */
  function finish() { if (!playing()) return; const l = line; l?.tell({end: 1}); line = sync = null; setTimeout(() => l?.stop(), 1500); two.part(me); mode = 'off'; mine = theirs = left = false; held.clear(); if (shown) close(); state = 'won'; paradise(); }

  /* ---------- the friend ---------- */
  const met = () => { if (me === 1) line.tell({hello: {build: NAMES.build, fingers: fingers()}}); };
  function hear(m) {
    if (going && !m.up) return; // on the way up: a world sent again now would begin this floor once more, and the note that two are coming would be lost
    if (m.hello && me === 0) {
      if (m.hello.build !== NAMES.build) { line.tell({no: 'version'}); return card('failed', 'Your friend can\'t join', WHY.version, [playing() ? LEAVE : BACK]); }
      theirs = left = false; if (mode === 'waiting') return welcome(m.hello);
      if (mode === 'online') { two.kits[1].p.touch = m.hello.fingers; const w = sync.whole(); age++; sync.begin(w.at, age); line.tell({whole: w, game, age, paused: mine}); if (shown === 'away') close(); } // they had gone, or their page was opened again: they get the world as it is
    } else if (m.up) { if (going) up(me === 0); else if (state === 'won') onward(true); else setTimeout(() => going || onward(true), 2000); /* they were a moment quicker: here it is won in a moment too */ } else if (m.end) { if (/ending|won/.test(state)) finish(); }
    else if (m.no || m.full) { hangUp(); mode = 'off'; card('failed', 'You can\'t join', WHY[m.no || 'full'], [BACK], '', cancel); }
    else if (m.soon && me === 1) card('wait', 'Joining your friend', 'Their game has just ended. You are in as soon as the next one starts.', [BACK], '', cancel);
    else if (m.start && me === 1) { mode = 'online'; theirs = left = false; age = m.age; begin(m.start); }
    else if (m.whole && me === 1) { mode = 'online'; age = m.age; left = false; theirs = m.paused; begin(m.game, m.whole); }
    else if (m.again && me === 0 && /dead|won/.test(state)) start(game);
    else if ('pause' in m) theirs = !!m.pause; else if (m.bye) { left = true; line?.stop(); line = null; }
    else if (m.drift && me === 0 && mode === 'online') repair(m.drift);
  }
  function welcome(hello) {
    clearInterval(soon); const both = [fingers(), hello.fingers]; if (/dead|won/.test(state)) { line.tell({soon: 1}); soon = setInterval(() => { if (mode !== 'waiting') clearInterval(soon); else if (!/dead|won/.test(state)) welcome(hello); }, 300); return; }
    if (!alone_()) { mode = 'online'; return start({fingers: both}); }
    const rests = document.hidden || !!menu.mode && shown !== 'wait'; age++; mode = 'online'; begin({fingers: both, seed: api.seed ?? Math.random() * 2 ** 31 | 0, jump: '', trail: save.trail}, null, true); // in the pause menu, or away from this page: it stays paused until you are back
    if (rests) { mine = true; menu.open('pause'); } two.stow(); line.tell({whole: {at: 0, world: world.pack()}, game, age, paused: mine}); say(p.x, p.y - 58, 'Your friend is here!', '#9fd8ff');
  }
  let mended = -9; function repair(t) { // should never happen: both worlds are no longer the same. The host's counts
    if (going || performance.now() - mended < 3000) return; mended = performance.now(); console.warn('The two worlds differed at', t); window.drifts = (window.drifts || 0) + 1; const w = sync.whole(); age++; sync.begin(w.at, age); line.tell({whole: w, game, age, paused: mine});
  }
  function start(o) { age++; const g = {came, trail: save.trail, fingers: o.fingers, seed: api.seed ?? Math.random() * 2 ** 31 | 0, jump: api.jump || ''}; line.tell({start: g, age}); begin(g); }
  function begin(g, whole, live) { // live: into the game that is being played here
    game = g; mine = false; forget(); for (const d of downs) d.clear(); queue[0] = []; queue[1] = []; late = []; owed = 0; if (live) two.join({seed: g.seed, fingers: g.fingers, leash: g.leash || 0}); else two.start({came: g.came, seed: g.seed, me, jump: g.jump, fingers: g.fingers, leash: g.leash || 0}); if (whole) { world.unpack(whole.world); two.show(); }
    if (mode === 'online') { sync = createSync({me, send: m => line?.key(m), drift: t => me === 0 ? repair(t) : line?.tell({drift: t})}); sync.begin(whole ? whole.at : 0, age); } close(); begun(!!whole || !!live, !!live, me === 1 && g.trail); if (mode === 'shared') plugs();
  }
  function hangUp() { line?.stop(); line = sync = null; }
  function leave() { if (me === 0) keep(); if (line) line.tell({bye: 1}); hangUp(); two.stop(); mode = 'off'; mine = theirs = left = false; shown = ''; over(); }
  function goOn() { // alone, in the world as it is
    hangUp(); two.part(me); mode = 'off'; mine = theirs = left = false; held.clear(); window.dressHero?.(two.kits[me].look); close(); alone();
  }

  /* ---------- keys ---------- */
  const whose = seat => mode === 'shared' ? seat ?? chairs.indexOf('keys') : me; // seat: whose controller it was, undefined for a key of the keyboard, which may be nobody's
  const put = (i, e) => { if (mode === 'online') { if (!waits()) sync.input(e); else if (e[0] === '-') late.push(e); } else queue[i].push(e); };
  const waits = () => mode === 'online' && (mine || theirs || left || !line || line.silent > SILENT);

  /* ---------- running ---------- */
  function sparks(dt) { for (const b of bits) { b.life -= dt; b.x += b.vx * dt; b.y += b.vy * dt; if (!b.text) b.vy += (b.glass ? -30 : 300) * dt; } bits = bits.filter(b => b.life > 0); } // as step() in rules/game.js does it for one player
  function frame(dt) {
    if (mode === 'shared') { if (mine) return; owed = Math.min(owed + dt, 0.1); while (owed >= STEP) { owed -= STEP; for (const t of two.tick(STEP, queue)) t.run(); queue[0] = []; queue[1] = []; } two.show(0); two.stow(); cam = (two.kits[0].cam + two.kits[1].cam) / 2; return sparks(dt); }
    const stop = waits(); sync.frame(dt, stop); if (!sync) return; if (!stop) { sparks(dt); for (const e of late.splice(0)) sync.input(e); } if ((spoke += dt) >= TALK) { spoke %= TALK; sync.talk(); } look();
  }
  function look() { // the right card for what the friend does
    if (mine || going) return; const next = left ? 'left' : line.silent > SILENT ? 'away' : theirs ? 'their' : ''; if (next === shown) return; if (!next) return void (/^(left|away|their)$/.test(shown) && close());
    if (next === 'their') return void card(next, 'Your friend paused', 'The game goes on when they come back.', [LEAVE]);
    for (const d of downs) d.clear(); card(next, next === 'left' ? 'Your friend has left' : 'Your friend is away', next === 'left' ? 'You can play on alone from here.' : !FLOORS ? 'The game waits. It goes on when their page answers again, or when they open your link again.' : me === 0 ? `The game waits. It goes on when their computer answers again, or when they join again with the code ${spelled(line.code)}.` : 'The game waits. It goes on when their computer answers again.', [['Play on alone', goOn], LEAVE]);
  }
  // Browsers stop drawing a page in the background. The friend still needs an answer then, so a small worker keeps the beat.
  let beats = null; function beat() { if (!beats) try { const w = beats = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),33)'], {type: 'text/javascript'}))); let was = 0; w.onmessage = () => { const t = performance.now(); if (document.hidden && mode === 'online' && window.auto) frame(Math.min(0.12, (t - was) / 1000)); was = t; }; } catch (e) { console.warn('No beat in the background', e); } }

  const api = {
    jump: '', seed: null, open, frame, leave, onward, arrive, finish, /** this computer keeps the saved game: the one who invited */ get host() { return playing() && me === 0; }, get on() { return playing(); }, get shared() { return mode === 'shared'; }, get mode() { return mode; }, get sync() { return sync; }, get line() { return line; }, get waits() { return mine || waits(); }, /** at one computer: what each of the two plays with */ get chairs() { return chairs; }, get seating() { return shown === 'seats'; }, plugs,
    /** a key of the game goes down or up. True when it was one of ours */
    press(k, seat) { const i = whose(seat); if (i < 0 || !two.KEYS.includes(k)) return false; if (!downs[i].has(k)) { if (state === 'ending') put(i, '='); downs[i].add(k); put(i, '+' + k); } return true; },
    release(k, seat) { const i = whose(seat); if (downs[i]?.delete(k)) put(i, '-' + k); },
    letGo() { for (const i of [0, 1]) { for (const k of downs[i]) put(i, '-' + k); downs[i].clear(); } },
    more: (e, seat = 0) => put(mode === 'shared' ? seat : me, e), // what a finger does besides keys: controls.js
    pause() { api.letGo(); mine = true; line?.tell({pause: 1}); }, resume() { mine = false; line?.tell({pause: 0}); if (menu.mode) menu.close(); shown = ''; },
    again() { if (mode === 'shared') begin({...game, came, seed: Math.random() * 2 ** 31 | 0}); else if (me === 0) start(game); else line?.tell({again: 1}); },
  };
  window.coopKey = (e, seat) => api.more(e, seat);
  return api;
}
