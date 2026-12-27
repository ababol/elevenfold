// Playing as two: the cards (invite, wait, friend away ...), the connection (line.js) and the clock that keeps both computers in step (sync.js). main.js hands its keys and its frames over while `on`.
// All words go on one page of the menu (menu.card), so keyboard, controller and fingers work there as in the rest of the menu.
import {createLine, invited, inviteLink} from './line.js';
export {invited};
const WHY = {network: 'Can\'t reach the service that connects players. Check your connection and try again.', browser: 'This browser can\'t connect players. Try Chrome, Edge, Firefox or Safari.', nobody: 'Your friend\'s game isn\'t open right now. Keep this page open: it joins as soon as they are there.', full: 'This game already has two players.', version: 'You two have different versions of the game. Reload the page on both sides and try again.'};
const FIRST = {KeyT: 'ArrowUp', KeyF: 'ArrowLeft', KeyG: 'ArrowDown', KeyH: 'ArrowRight'}, SECOND = {KeyJ: 'KeyA', KeyL: 'KeyD', KeyI: 'KeyW', KeyK: 'KeyS', KeyO: 'KeyE'}; // two on one keyboard: the first keeps WASD and E and shoots on TFGH, the second has JLIK, O and the arrows
const SILENT = 2.5, TALK = 1 / 30, LEASH = 620; // seconds without a word until the game waits; how often both speak; how far apart you may be on one screen

/** menu: menu.js. begun(again, live): a game starts; live: out of the one that was being played alone. over(): back to the title screen. resume(): the paused game goes on. alone(): the friend is gone and you play on */
export function createCoop({menu, begun, over, alone, resume}) {
  let mode = 'off', line = null, sync = null, me = 0, game = null, age = 0, soon = null, mine = false, theirs = false, left = false, shown = '', spoke = 0, owed = 0, late = []; // late: keys let go while the game waited.
  // mode: off, opening, waiting, joining, online, shared (one keyboard). game: what this one was started with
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
  const LEAVE = ['Leave the game', () => leave()], BACK = ['Back', () => cancel()];
  function open() { // from the menu's own entry, on the title screen or in a paused game, or by an invited friend's link
    window.fetchSecond?.(); if (mode === 'waiting') return invite(); if (invited() && !alone_()) return card('invited', 'Your friend invited you', 'You play in their garden, each on your own screen.', [['Join the game', () => connect(invited())], ['Play alone', () => { history.replaceState(null, '', location.pathname + location.search); menu.show('main'); }]], '', () => menu.show('main'));
    const list = [['Invite a friend', () => connect('')], BACK]; if (!fingers()) list.splice(1, 0, ['Same keyboard', () => oneKeyboard()]);
    card('start', 'Play as two', `If one of you falls, the other stands beside them and holds ${key('KeyE')}. You lose when both are down, or when the town falls.${alone_() ? ' Your friend steps into the game as it is now.' : ''}`, list, '', cancel);
  }
  function oneKeyboard() {
    const row = (l, does) => `<dt>${keys(l)}</dt><dd>${does}</dd>`;
    card('keys', 'Two on one keyboard', '', [['Start', () => { const live = alone_(); me = 0; mode = 'shared'; begin({came, seed: Math.random() * 2 ** 31 | 0, leash: LEASH, fingers: [false, false]}, null, live); }], BACK], `<div class="both"><div><h3 class="one">Coral</h3><dl>${row(['KeyA', 'KeyD'], 'Move, twice to dodge')}${row(['KeyW'], 'Jump')}${row(['KeyS'], 'Catch or parry')}${row(['KeyT', 'KeyF', 'KeyG', 'KeyH'], 'Shoot')}${row(['KeyE'], 'Buy, or lift your friend')}</dl></div><div><h3 class="two">Blue</h3><dl>${row(['KeyJ', 'KeyL'], 'Move, twice to dodge')}${row(['KeyI'], 'Jump')}${row(['KeyK'], 'Catch or parry')}<dt><span><kbd>↑</kbd><kbd>←</kbd><kbd>↓</kbd><kbd>→</kbd></span></dt><dd>Shoot</dd>${row(['KeyO'], 'Buy, or lift your friend')}</dl></div></div>`, cancel);
  }
  function cancel() { clearInterval(soon); hangUp(); mode = 'off'; shown = ''; menu.show('main'); }
  async function connect(join) {
    if (mode !== 'off') return; mode = 'opening'; beat(); me = join ? 1 : 0; card('wait', join ? 'Joining your friend' : 'Invite your friend', 'Connecting.', [BACK], '', cancel);
    const mineNow = {}, l = await createLine(join, {key: m => { if (mineNow.line === line) sync?.receive(m); }, tell: m => { if (mineNow.line === line) hear(m); }, open: () => { mineNow.line === line && met(); }, shut: () => {}}); mineNow.line = l;
    if (mode !== 'opening') return l.stop?.(); if (l.failed) { mode = 'off'; return card('failed', 'No connection', WHY[l.failed], [['Try again', () => connect(join)], BACK], '', cancel); }
    line = l; mode = join ? 'joining' : 'waiting'; if (join) { if (l.open) met(); return; }
    invite(); if (l.open) met();
  }
  const playOn = () => { shown = ''; menu.close(); resume(); };
  function invite() { // the line stays open while you play alone, so the friend can come whenever they like (Arnaud, 2026-12-26)
    const live = alone_(), touch = fingers() && navigator.share, box = card('wait', 'Invite your friend', live ? 'Send them this link. They can step into your game whenever they like, also while you play on.' : 'Send them this link. The game starts by itself when they join.', [[touch ? 'Send the link' : 'Copy link', async b => { const u = inviteLink(line.code); if (touch) return void navigator.share({title: 'ElevenFold', url: u}).catch(() => {}); try { await navigator.clipboard.writeText(u); } catch { const i = box.querySelector('input'); i.select(); document.execCommand('copy'); } b.textContent = 'Copied'; setTimeout(() => { b.textContent = 'Copy link'; }, 1800); }], ...live ? [['Play on', playOn], ['Close the invitation', () => cancel()]] : [BACK]], '<input class="link" readonly aria-label="Invite link">', live ? () => { shown = ''; menu.show('main'); } : cancel);
    box.querySelector('input').value = inviteLink(line.code);
  }

  /* ---------- the friend ---------- */
  const met = () => { if (me === 1) line.tell({hello: {build: NAMES.build, fingers: fingers()}}); };
  function hear(m) {
    if (m.hello && me === 0) {
      if (m.hello.build !== NAMES.build) { line.tell({no: 'version'}); return card('failed', 'Your friend can\'t join', WHY.version, [playing() ? LEAVE : BACK]); }
      theirs = left = false; if (mode === 'waiting') return welcome(m.hello);
      if (mode === 'online') { two.kits[1].p.touch = m.hello.fingers; const w = sync.whole(); age++; sync.begin(w.at, age); line.tell({whole: w, game, age, paused: mine}); if (shown === 'away') close(); } // they had gone, or their page was opened again: they get the world as it is
    } else if (m.no || m.full) { hangUp(); mode = 'off'; card('failed', 'You can\'t join', WHY[m.no || 'full'], [BACK], '', cancel); }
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
    const rests = document.hidden || !!menu.mode && shown !== 'wait'; age++; mode = 'online'; begin({fingers: both, seed: api.seed ?? Math.random() * 2 ** 31 | 0, jump: ''}, null, true); // in the pause menu, or away from this page: it stays paused until you are back
    if (rests) { mine = true; menu.open('pause'); } two.stow(); line.tell({whole: {at: 0, world: world.pack()}, game, age, paused: mine}); say(p.x, p.y - 58, 'Your friend is here!', '#9fd8ff');
  }
  let mended = -9; function repair(t) { // should never happen: both worlds are no longer the same. The host's counts
    if (performance.now() - mended < 3000) return; mended = performance.now(); console.warn('The two worlds differed at', t); window.drifts = (window.drifts || 0) + 1; const w = sync.whole(); age++; sync.begin(w.at, age); line.tell({whole: w, game, age, paused: mine});
  }
  function start(o) { age++; const g = {came, fingers: o.fingers, seed: api.seed ?? Math.random() * 2 ** 31 | 0, jump: api.jump || ''}; line.tell({start: g, age}); begin(g); }
  function begin(g, whole, live) { // live: into the game that is being played here
    game = g; mine = false; for (const d of downs) d.clear(); queue[0] = []; queue[1] = []; late = []; owed = 0; if (live) two.join({seed: g.seed, fingers: g.fingers, leash: g.leash || 0}); else two.start({came: g.came, seed: g.seed, me, jump: g.jump, fingers: g.fingers, leash: g.leash || 0}); if (whole) { world.unpack(whole.world); two.show(); }
    if (mode === 'online') { sync = createSync({me, send: m => line?.key(m), drift: t => me === 0 ? repair(t) : line?.tell({drift: t})}); sync.begin(whole ? whole.at : 0, age); } close(); begun(!!whole || !!live, !!live);
  }
  function hangUp() { line?.stop(); line = sync = null; }
  function leave() { if (line) line.tell({bye: 1}); hangUp(); two.stop(); mode = 'off'; mine = theirs = left = false; shown = ''; over(); }
  function goOn() { // alone, in the world as it is
    hangUp(); two.part(me); mode = 'off'; mine = theirs = left = false; held.clear(); window.dressHero?.(two.kits[me].look); close(); alone();
  }

  /* ---------- keys ---------- */
  function whose(code) { if (mode !== 'shared') return [me, code]; if (FIRST[code]) return [0, FIRST[code]]; if (SECOND[code]) return [1, SECOND[code]]; return [/^Arrow/.test(code) ? 1 : 0, code]; }
  const put = (i, e) => { if (mode === 'online') { if (!waits()) sync.input(e); else if (e[0] === '-') late.push(e); } else queue[i].push(e); };
  const waits = () => mode === 'online' && (mine || theirs || left || !line || line.silent > SILENT);

  /* ---------- running ---------- */
  function sparks(dt) { for (const b of bits) { b.life -= dt; b.x += b.vx * dt; b.y += b.vy * dt; if (!b.text) b.vy += (b.glass ? -30 : 300) * dt; } bits = bits.filter(b => b.life > 0); } // as step() in rules/game.js does it for one player
  function frame(dt) {
    if (mode === 'shared') { if (mine) return; owed = Math.min(owed + dt, 0.1); while (owed >= STEP) { owed -= STEP; for (const t of two.tick(STEP, queue)) t.run(); queue[0] = []; queue[1] = []; } two.show(0); two.stow(); cam = (two.kits[0].cam + two.kits[1].cam) / 2; return sparks(dt); }
    const stop = waits(); sync.frame(dt, stop); if (!sync) return; if (!stop) { sparks(dt); for (const e of late.splice(0)) sync.input(e); } if ((spoke += dt) >= TALK) { spoke %= TALK; sync.talk(); } look();
  }
  function look() { // the right card for what the friend does
    if (mine) return; const next = left ? 'left' : line.silent > SILENT ? 'away' : theirs ? 'their' : ''; if (next === shown) return; if (!next) return void (/^(left|away|their)$/.test(shown) && close());
    if (next === 'their') return void card(next, 'Your friend paused', 'The game goes on when they come back.', [LEAVE]);
    for (const d of downs) d.clear(); card(next, next === 'left' ? 'Your friend has left' : 'Your friend is away', next === 'left' ? 'You can play on alone from here.' : 'The game waits. It goes on when their page answers again, or when they open your link again.', [['Play on alone', goOn], LEAVE]);
  }
  // Browsers stop drawing a page in the background. The friend still needs an answer then, so a small worker keeps the beat.
  let beats = null; function beat() { if (!beats) try { const w = beats = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),33)'], {type: 'text/javascript'}))); let was = 0; w.onmessage = () => { const t = performance.now(); if (document.hidden && mode === 'online' && window.auto) frame(Math.min(0.12, (t - was) / 1000)); was = t; }; } catch (e) { console.warn('No beat in the background', e); } }

  const api = {
    jump: '', seed: null, open, frame, leave, get on() { return playing(); }, get shared() { return mode === 'shared'; }, get mode() { return mode; }, get sync() { return sync; }, get line() { return line; }, get waits() { return waits(); },
    /** a key of the game goes down or up. True when it was one of ours */
    press(code) { const [i, k] = whose(code); if (!two.KEYS.includes(k)) return false; if (!downs[i].has(k)) { if (state === 'ending') put(i, '='); downs[i].add(k); put(i, '+' + k); } return true; },
    release(code) { const [i, k] = whose(code); if (downs[i].delete(k)) put(i, '-' + k); },
    letGo() { for (const i of [0, 1]) { for (const k of downs[i]) put(i, '-' + k); downs[i].clear(); } },
    more: e => put(me, e), // what a finger does besides keys: controls.js
    pause() { api.letGo(); mine = true; line?.tell({pause: 1}); }, resume() { mine = false; line?.tell({pause: 0}); if (menu.mode) menu.close(); shown = ''; },
    again() { if (mode === 'shared') begin({...game, came, seed: Math.random() * 2 ** 31 | 0}); else if (me === 0) start(game); else line?.tell({again: 1}); },
  };
  window.coopKey = e => api.more(e);
  return api;
}
