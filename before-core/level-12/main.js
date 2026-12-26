// Starts everything: panels, keyboard, music, the menu, and the clock that ties the rules (rules/) to the 3D picture (view/).
import {partyReady, endParty, draw3, views, quality, resize, titleReady, titleOn, rest, elf} from './view/view.js';
import {createMenu} from './menu.js';
import {logo, mark, leave as flight} from './title/title.js'; // the picture behind the menu
import {drawHud, drawElf} from './view/hud.js';
import {startSounds, hear, sing} from './sound.js';
import {createBoard, nameOf} from './board.js';
import {clockOf} from './view/paradise.js';
const byId = id => document.getElementById(id), LEVEL_MUSIC = { // one song for exploring, one for night attacks, one for the boss. Quiet, behind the sounds of the game; the menu's music is louder (Arnaud). To swap a song, change its line. files: the first one the browser can read is used
  explore: {files: [{file: 'music/explore-12.ogg', from: 0, loop: 44.994208}, {file: 'music/explore-12.mp3', from: 0.15, loop: 44.994208}], volume: 0.2}, // level 12, C (Arnaud, 2026-12-24)
  boss: {files: [{file: 'music/boss-12.ogg', from: 0, loop: 47.990167}, {file: 'music/boss-12.mp3', from: 0.15, loop: 47.990167}], volume: 0.22}, // The Long Comet, E (Arnaud, 2026-12-24)
  fight: {files: [{file: 'music/fight.ogg', from: 0, loop: 64}, {file: 'music/fight.mp3', from: 0.15, loop: 64}], volume: 0.22}, // Lux in Tenebris (Arnaud, 2026-12-23)
}, letters = {};
window.keyName = code => letters[code] || code.slice(3);
window.panel = (title, body, button) => { byId('panel').hidden = false; byId('ptitle').textContent = title; byId('ptext').textContent = body; byId('go').textContent = button; byId('panel').dataset.state = state; };
// After the last boss: paradise. The board with your name opens over the party; nothing there is a game any more (view/paradise.js).
const board = createBoard(), run3 = {}; let party = null, mine = null, lastName = '';
async function won() {
  Object.assign(run3, {day: clock.day, time: stats.time, kills: stats.kills, test: !!window.tested}); await enterParadise(); setTimeout(() => state === 'paradise' && askName(), window.KEEP ? 0 : 2600); party.busy = true;
}
window.won = won;
async function enterParadise() {
  board.load(); party = await partyReady({sound: sing, stats: run3}); party.held = held; party.onBoard = () => showBoard(); party.onExit = () => ask('Leave the party?', 'You start a new game at day 1. Your name stays on the board.', 'Play again', () => play()); board.onChange = rows => party?.writeBoard(rows, mine); party.writeBoard(board.rows, mine); document.fonts?.ready.then(() => party?.writeBoard(board.rows, mine));
  party.begin(); window.partyOn = true; held.clear(); state = 'paradise'; startSong(); sing('party-cheer', 0.8);
}
window.paradise = async () => { Object.assign(run3, {day: clock.day, time: stats.time, kills: stats.kills, test: !!window.tested}); await enterParadise(); };
const sheet = byId('board'), listOf = () => { const real = board.rows.filter(r => !r.test), top = board.rows.slice(0, 10), i = board.rows.findIndex(r => r.id === mine); byId('blist').replaceChildren(...(i > 9 ? [...top.slice(0, 9), board.rows[i]] : top).map(r => { const li = document.createElement('li'), put = (c, t) => { const e = document.createElement('span'); e.className = c; e.textContent = t; li.append(e); }; put('n', r.test ? '' : real.indexOf(r) + 1); put('who', r.name); put('day', r.test ? `test, day ${r.day}` : `day ${r.day}`); put('time', clockOf(r.time)); if (r.id === mine) li.className = 'me'; return li; })); };
function openSheet(mode, title, text) { sheet.dataset.mode = mode; byId('btitle').textContent = title; byId('btext').textContent = text; sheet.hidden = false; if (party) party.busy = true; held.clear(); }
function closeSheet() { sheet.hidden = true; if (party) party.busy = false; document.activeElement?.blur(); }
function askName() { if (!party) return; openSheet('name', 'You reached paradise', `Day ${run3.day}, ${clockOf(run3.time)}, ${run3.kills} monsters beaten.${run3.test ? ' You used the developer menu, so this counts as a test run.' : ''}`); byId('bname').value = lastName; byId('bname').focus({preventScroll: true}); }
function showBoard(text) { listOf(); openSheet('list', 'They made it', text || (board.rows.length ? 'Fewest days first, then the fastest time.' : 'Nobody is on the board yet.')); byId('bjoin').textContent = 'Join the party'; byId('bjoin').onclick = closeSheet; byId('bstay').hidden = true; byId('bjoin').focus({preventScroll: true}); }
function ask(title, text, yes, act) { openSheet('ask', title, text); byId('bjoin').textContent = yes; byId('bjoin').onclick = () => { closeSheet(); act(); }; byId('bstay').hidden = false; byId('bstay').focus({preventScroll: true}); }
byId('bstay').onclick = closeSheet; byId('bskip').onclick = () => showBoard();
sheet.addEventListener('submit', async e => { e.preventDefault(); if (sheet.dataset.mode !== 'name') return; const name = nameOf(byId('bname').value); if (!name) { byId('bname').focus(); return; } lastName = name; byId('bsave').disabled = true; const done = board.add({...run3, name}); mine = board.rows.at(-1)?.id; const {id, saved} = await done; mine = id; byId('bsave').disabled = false; party?.writeBoard(board.rows, mine); sing('party-cheer'); party?.fire(party.me.x + 1, 1.5, -1, 1.2); showBoard(saved ? '' : 'Your name could not be saved. It stands here until you close the page.'); });
function play() { startMusic(); if (state !== 'paused') { endParty(); party = null; window.partyOn = false; stopSong(); reset(); views.snap = true; window.tested = false; } held.clear(); state = party ? 'paradise' : 'play'; byId('panel').hidden = true; byId('go').blur(); }
function pause() { held.clear(); if (state === 'play' || state === 'paradise') state = 'paused'; }

/* ---------- music: one song by day, another for night attacks and the boss ---------- */
let songs;
async function loadSong({files}, to) {
  for (const {file, from, loop} of files) try {
    const b = await audio.decodeAudioData(await (await fetch(file)).arrayBuffer()), s = audio.createBufferSource();
    s.buffer = b; s.loop = true; s.loopStart = from; s.loopEnd = Math.min(from + loop, b.duration); s.connect(to); s.start(0, from); return;
  } catch (e) { console.warn('This browser could not play', file, e); }
}
function startMusic() {
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); startSounds(audio).catch(e => console.error('No sounds', e)); if (songs) return; songs = {};
    for (const [name, song] of Object.entries(LEVEL_MUSIC)) {
      const gain = audio.createGain(); gain.gain.value = 0; gain.connect(audio.destination); songs[name] = gain; loadSong(song, gain);
    }
  } catch (e) { console.error('No sound', e); }
}
function mixMusic() {
  if (!songs) return; const on = soundOn && !menu.mode && /play|ending|won/.test(state), playing = party ? '' : awake() ? 'boss' : clock.part === 'night' ? 'fight' : 'explore';
  for (const [name, gain] of Object.entries(songs)) gain.gain.setTargetAtTime(on && name === playing ? LEVEL_MUSIC[name].volume : 0, audio.currentTime, on ? 0.9 : 0.4);
}

// The song of the party starts when you arrive, so that everyone can dance to it: the beat is counted from the song's own clock.
const PARTY_SONG = {files: ['music/party.ogg', 'music/party.mp3'], first: 0.05, from: 36.05, to: 100.05, volume: 0.36}; let song = null;
async function startSong() {
  if (!audio || song) return; const mine = song = {gain: audio.createGain()}; mine.gain.gain.value = 0; mine.gain.connect(audio.destination);
  for (const file of PARTY_SONG.files) try { const b = PARTY_SONG.buffer ||= await audio.decodeAudioData(await (await fetch(file)).arrayBuffer()); if (song !== mine) return; const s = mine.source = audio.createBufferSource(); Object.assign(s, {buffer: b, loop: true, loopStart: PARTY_SONG.from, loopEnd: PARTY_SONG.to}); s.connect(mine.gain); mine.at = audio.currentTime + 0.05; s.start(mine.at); return; } catch (e) { console.warn('This browser could not play', file, e); }
}
// The credits on the TV have their own song (Arnaud, 2026-12-24: the menu song, made anew; they picked the faster version). It starts when she sits down; the party's song goes on, unheard, for the dancers. To swap it: music/credits.ogg and .mp3.
const CREDITS = {files: ['music/credits.ogg', 'music/credits.mp3'], from: {ogg: 0, mp3: 0.15}, long: 102.857146, volume: 0.34}; let tvSong = null;
async function creditsSong(on) {
  if (!on) { const s = tvSong; tvSong = null; if (s) { s.gain.gain.setTargetAtTime(0, audio.currentTime, 0.25); setTimeout(() => { try { s.source?.stop(); } catch {} s.gain.disconnect(); }, 1500); } return; }
  if (!audio || tvSong) return; const mine = tvSong = {gain: audio.createGain()}; mine.gain.gain.value = 0; mine.gain.connect(audio.destination);
  for (const file of CREDITS.files) try { const b = CREDITS.buffer ||= await audio.decodeAudioData(await (await fetch(file)).arrayBuffer()); if (tvSong !== mine) return; const s = mine.source = audio.createBufferSource(); const from = CREDITS.at ??= CREDITS.from[file.slice(-3)]; Object.assign(s, {buffer: b, loop: true, loopStart: from, loopEnd: from + CREDITS.long}); s.connect(mine.gain); s.start(audio.currentTime + 0.05, from); return; } catch (e) { console.warn('This browser could not play', file, e); }
}
function stopSong() { creditsSong(false); const s = song; song = null; if (!s) return; s.gain.gain.setTargetAtTime(0, audio.currentTime, 0.3); setTimeout(() => { try { s.source?.stop(); } catch {} s.gain.disconnect(); }, 1500); }
// Every picture: tells the dancers where the song is, and makes it a little louder near the stage and softer by the TV.
function follow3() { if (!party) return; if (!!party.watching !== !!tvSong) creditsSong(!!party.watching); tvSong?.gain.gain.setTargetAtTime(soundOn && state === 'paradise' ? CREDITS.volume : 0, audio.currentTime, 0.25); if (song?.source) { const t = audio.currentTime - song.at - (audio.outputLatency || 0) - PARTY_SONG.first; party.heard = t > 0 ? t : null; song.gain.gain.setTargetAtTime(soundOn && state === 'paradise' ? PARTY_SONG.volume * (party.watching ? tvSong?.source ? 0 : 0.5 : 1 - 0.3 * Math.min(1, Math.abs(party.me.x - 33) / 26)) : 0, audio.currentTime, 0.3); } else party.heard = null; }

/* ---------- menu and keyboard. Keys go by position, so AZERTY plays on ZQSD ---------- */
const menu = createMenu(byId('menu'), {logo, mark, leave: flight, on: titleOn, onPlay() { state = 'ready'; play(); menu.close(); }, onResume() { play(); menu.close(); }, onMute(muted) { soundOn = !muted; }, jumps: JUMPS, helps: HELPS, onJump(id) { // the developer menu, rules/dev.js
  startMusic(); held.clear(); state = 'play'; const h = HELPS.find(o => o.id === id); if (h) h.act(); else if (id === 'paradise') { if (!party) { window.tested = true; menu.close(); won(); return; } } else { endParty(); party = null; window.partyOn = false; stopSong(); devJump(id); views.snap = true; } window.tested = true; if (party) state = 'paradise'; menu.close();
}});
byId('go').addEventListener('click', play);
const USED = /^(Key[WASDEC]|Space|Arrow(Left|Right|Up|Down))$/;
try { navigator.keyboard?.getLayoutMap?.().then(m => m.forEach((key, code) => { if (/^Key/.test(code)) letters[code] = key.toUpperCase(); }), () => {}); } catch {}
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || menu.mode) return;
  if (/^Key/.test(e.code) && /^\p{L}$/u.test(e.key)) letters[e.code] = e.key.toUpperCase();
  if (e.code === 'Escape') { if (!sheet.hidden) { if (sheet.dataset.mode === 'name') showBoard(); else closeSheet(); } else if (party?.watching && state === 'paradise') party.press('KeyE'); else if (state === 'play' || state === 'paradise') { pause(); menu.open('pause'); } else if (/dead|won/.test(state)) { byId('panel').hidden = true; state = 'ready'; reset(); menu.open('title'); } return; }
  if (!sheet.hidden) return; // the board has the keys
  if (/dead/.test(state)) { if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat && document.activeElement !== byId('go')) { e.preventDefault(); play(); } return; }
  if (state !== 'play' && state !== 'paradise' || !USED.test(e.code)) return;
  e.preventDefault(); if (e.repeat) return; if (e.code === 'KeyC') { if (!party) views.behind = !views.behind; return; }
  if (party) party.press(e.code); else press(e.code); held.add(e.code);
});
addEventListener('keyup', e => held.delete(e.code));
addEventListener('wheel', e => { if (party?.watching && state === 'paradise' && !menu.mode && sheet.hidden) party.credits.roll(e.deltaY * [1, 24, 400][e.deltaMode]); }, {passive: true}); // the credits on the TV
const leave = () => { if (state === 'play' || state === 'paradise' && document.hidden) { pause(); menu.open('pause'); } held.clear(); };
addEventListener('blur', leave); document.addEventListener('visibilitychange', () => document.hidden && leave());

/* ---------- running, and a simpler picture on slower computers ---------- */
let last = 0, owed = 0, ticks = 0; window.auto = !window.KEEP;
// The picture gets simpler when it runs slowly, and finer again when there is time to spare. Judged by the middle one of the last 1.5 s of pictures, so a short hitch or a file that loads changes nothing.
const SLOW = 0.0235, GOOD = 0.019, pace = {ready: false, list: [], sum: 0, skip: 1, from: null, was: 0, good: 0, need: 8, rest: 0};
rest.catch(() => {}).then(() => { pace.ready = true; pace.skip = 2; });
function follow(dt) {
  if (!pace.ready || document.hidden || dt > 1.5) return; if (pace.skip > 0) { pace.skip -= dt; return; } pace.rest = Math.max(0, pace.rest - dt);
  pace.list.push(dt); pace.sum += dt; if (pace.sum < 1.5) return; const m = pace.list.sort((a, b) => a - b)[pace.list.length >> 1], span = pace.sum, to = n => { quality.set(n); pace.skip = 0.5; pace.good = 0; }; pace.list = []; pace.sum = 0;
  if (m > SLOW) {
    if (pace.raised) { pace.need = Math.min(240, pace.need * 2); pace.raised = false; } pace.good = 0; if (pace.rest > 0) return;
    if (pace.from === null) { pace.from = quality.level; pace.was = m; }
    if (quality.level < 3) return to(quality.level + 1); if (m > pace.was * 0.85 && pace.from < 3) { to(pace.from); pace.rest = 120; } pace.from = null; // simpler didn't help, so the picture isn't what is slow (a computer that saves power shows 30 a second, whatever we draw): back to the fine one
  } else { pace.from = null; pace.good = m < GOOD ? pace.good + span : 0; if (pace.good > 6) pace.raised = false; if (pace.good >= pace.need && quality.level > 0) { to(quality.level - 1); pace.raised = true; } }
}
function frame(t) {
  requestAnimationFrame(frame); if (!window.auto) { last = t; return; }
  const dt = (t - last) / 1000; last = t; owed = Math.min(owed + dt, 0.1);
  if (menu.mode !== 'title' && state !== 'paused') while (owed >= STEP) { step(STEP); owed -= STEP; } else owed = 0;
  hear(dt); follow3();
  draw3(dt, menu.mode === 'title'); drawHud(menu.mode !== 'title'); if (menu.mode !== 'title') drawElf(elf()); byId('hud').style.opacity = 1 - (views.white || 0);
  if (++ticks % 15 === 0) mixMusic();
  follow(dt);
}
reset(); state = 'ready'; draw3(0.016, false); // once behind the loading bar, so that pressing Play doesn't have to wait for it
await titleReady(); draw3(0.016, true); menu.open('title'); byId('wait').remove(); Object.assign(window, {menu, play, views, draw3, drawHud, quality, resize});
requestAnimationFrame(t => { last = t; frame(t); });
