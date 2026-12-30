// Paradise: after the last boss a party instead of a score (Arnaud, 2026-12-24), with the board of names, the credits on the TV and their songs. The place itself is in paradise.js; nothing there is a game any more.
// The rules say so with state 'paradise' (LEVEL.ending in rules/turn.js calls window.paradise). This file opens it, listens to the keys there, and closes it when a new run starts.
//   const party = makeParty({...what createLevel gets}, lightAt);   party.paint(dt): true if it has drawn the picture   party.hud(pen, tools)
import {createBoard, nameOf, playedOn, versionsOf} from '../board.js';
import {openParadise, clockOf} from './paradise.js';
import {sing} from '../orbit-sounds.js';
import {views, rest, calmly} from './view.js';
import {createWarm} from './warm.js';
import {createPage, tune} from './page.js';
const el = id => document.getElementById(id), SHEET = `<form id="board" hidden autocomplete="off"><h2 id="btitle"></h2><p id="btext"></p>
  <div class="ask"><label for="bname">Your name</label><input id="bname" maxlength="16" spellcheck="false"><button id="bsave">Put it on the board</button><button id="bskip" type="button">Skip</button><small id="bseen"></small></div>
  <label id="bver">Version <select></select></label><ol id="blist"></ol>
  <div class="go"><a id="bgo" hidden></a><button id="bjoin" type="button">Join the party</button><button id="bstay" type="button">Stay</button></div></form>`;
export function makeParty({scene, camera, renderer, screen, sky3, lights, still}, lightAt) {
  el('game').insertAdjacentHTML('beforeend', SHEET); const sheet = el('board'), board = createBoard(), run3 = {}; let party = null, world = null, mine = null, lastName = '', opening = false, n = 0;
  /* ---------- in and out. A run in which the developer menu was used counts as a test run ---------- */
  let tested = false; { const jump = window.devJump; window.devJump = id => { const done = jump(id); tested = run3.test = true; return done; }; for (const h of HELPS) { const act = h.act; h.act = () => { tested = true; act(); }; } const fresh = LEVEL.reset; LEVEL.reset = () => { tested = false; fresh(); }; }
  // Building the party takes a few seconds. It begins with the last film, out of sight and in pieces, so that nothing stands still when the party opens. next: {from: the run it belongs to, made: the party}
  const whole = () => mate ? mate.free !== null : window.band.own; // did the voice come along (rules/band.js)
  let next = null; const build = () => { const calm = calmly(); let since = 0; const pause = async () => { if (!opening) return calm(); if (performance.now() - since > 12) { await new Promise(ok => requestAnimationFrame(() => setTimeout(ok))); since = performance.now(); } } /* the film is over and somebody waits: as much as goes into a picture */, from = other, made = (async () => { await rest.catch(() => {}); return openParadise({all: whole(), scene, camera, renderer, screen, sky: sky3, lamps: lights, still, sound: sing, pause, lit: x => lightAt(x, {sun: 0.80, wide: 0.42}, n++ % 6 === 0),
    warm: root => createWarm({renderer, scene, root, target: () => screen.main, lights: scene.children.filter(o => o.isPointLight || o.isLight && o.visible), drawn: () => { screen.fresh = true; }}).run(pause, undefined, true)}); })(); made.catch(() => {}); return next = {from, made}; };
  const drop = () => { if (next && next.from !== other) { next.made.then(p3 => p3.end(), () => {}); next = null; } };
  window.paradise = async ({band = false} = {}) => { // band: straight to the stage, to look at the Twelve (developer menu)
    if (party || opening) return; opening = true; { const t = window.save.finish(); Object.assign(run3, {journey: t.id, deaths: t.deaths, day: Math.max(1, t.days), time: t.time, kills: stats.kills, test: tested, from: t.from}); } window.band.won(whole() ? 12 : 11, tested); board.load(); const from = other; try { drop();
      const {made} = next || build(); next = null; const p3 = await made; if (other !== from) return p3.end(); // a new run began meanwhile
      party = p3; world = from; Object.assign(party, {held, busy: true, onBoard: () => showBoard(), onHome: goHome, onExit: () => ask('Leave the party?', 'You start a new game at day 1. Your name stays on the board.', 'Play again', () => window.play())});
      board.onChange = rows => party?.writeBoard(rows, mine); party.writeBoard(board.rows, mine); document.fonts?.ready.then(() => party?.writeBoard(board.rows, mine)); party.page = party.all ? createPage({onKeep() { party.danced++; party.fire(party.me.x - 1.4, 1.2, -1, 1.2); party.fire(party.me.x + 1.4, 1.2, -1, 1.2); sing('party-cheer'); sing('confetti-pop'); }}) : null; if (party.all && tune()) party.page.whole(); party.begin(); views.behind = false; held.clear(); state = 'paradise'; startSong(); sing('party-cheer', 0.8); if (band) { party.busy = false; party.stand(); } else setTimeout(() => state === 'paradise' && askName(), window.KEEP ? 0 : 2600);
    } finally { opening = false; }
  };
  window.paradise.near = () => here() && sheet.hidden && !party.page?.on && !!party.near; // for the big button of a phone (controls.js)
  function leave() { if (!party) return; goes = false; party.end(); party = world = null; stopSong(); closeSheet(); views.snap = views.fresh = true; }
  /* ---------- the sheet: your name, the board, a question ---------- */
  const pick = el('bver').querySelector('select'); pick.onchange = () => listOf();
  const versions = () => { const all = versionsOf(board.rows), was = pick.value; pick.replaceChildren(new Option('All', ''), ...all.map(v => new Option(v, v))); pick.value = all.includes(was) ? was : ''; el('bver').hidden = !(all.length > 1 || all.length && board.rows.some(r => !r.version)); }; // a choice only once there is one
  const listOf = () => { versions(); const rows = pick.value ? board.rows.filter(r => r.version === pick.value) : board.rows, real = rows.filter(r => !r.test), top = rows.slice(0, 10), i = rows.findIndex(r => r.id === mine); el('blist').replaceChildren(...(i > 9 ? [...top.slice(0, 9), rows[i]] : top).map(r => { const li = document.createElement('li'), put = (c, t) => { const e = document.createElement('span'); e.className = c; e.textContent = t; li.append(e); }; put('n', r.test ? '' : real.indexOf(r) + 1); put('who', r.name); put('deaths', r.test ? 'test' : r.deaths === null ? '' : r.deaths === 1 ? '1 death' : `${r.deaths} deaths`); put('day', r.day === 1 ? '1 day' : `${r.day} days`); put('time', clockOf(r.time)); if (r.device || r.version) put('on', [r.device, r.version && `version ${r.version}`].filter(Boolean).join(', ')); if (r.id === mine) li.className = 'me'; return li; })); };
  function openSheet(mode, title, text) { el('bgo').hidden = true; el('bjoin').hidden = false; sheet.dataset.mode = mode; el('btitle').textContent = title; el('btext').textContent = text; sheet.hidden = false; if (party) party.busy = true; held.clear(); }
  function closeSheet() { sheet.hidden = true; if (party) party.busy = false; if (sheet.contains(document.activeElement)) document.activeElement.blur(); }
  function askName() { if (!party) return; openSheet('name', 'You reached paradise', `${run3.deaths === 1 ? '1 death' : run3.deaths ? `${run3.deaths} deaths` : 'You never died'}, ${run3.day} day${run3.day === 1 ? '' : 's'}, ${clockOf(run3.time)}, ${run3.kills} monsters beaten.${run3.test ? ' You used the developer menu, so this counts as a test run.' : ''}`); el('bseen').textContent = board.shared ? 'Everyone who can open this game sees the board.' : 'The board stays on this device.'; el('bname').value = lastName; el('bname').focus({preventScroll: true}); }
  function showBoard(text) { listOf(); openSheet('list', 'They made it', text || (board.rows.length ? 'Fewest deaths first, then the fewest days, then the fastest time.' : 'Nobody is on the board yet.')); el('bjoin').textContent = 'Join the party'; el('bjoin').onclick = closeSheet; el('bstay').hidden = true; el('bjoin').focus({preventScroll: true}); }
  function ask(title, text, yes, act) { openSheet('ask', title, text); el('bjoin').textContent = yes; el('bjoin').onclick = () => { closeSheet(); act(); }; el('bstay').hidden = false; el('bstay').focus({preventScroll: true}); }
  /* ---------- the way home (Arnaud, 2026-12-30: "add a portal to go back to main screen (where all musicians are there)"): to the title screen of the ground floor, where whoever came along sits at the fire (band.atHome() in rules/band.js). The journey is over and written down before the party begins, so nothing is lost ---------- */
  let named = null, goes = false; const HOME = NAMES.home, BESIDE = /^\.\.\//.test(HOME), wait = s => new Promise(ok => setTimeout(ok, s * 1000)), there = () => `${HOME}#home-${party?.all ? 12 : 11}${run3.test ? 't' : ''}`; // named: the name that is on its way to the board. HOME: '' in a build of this floor alone, then it is this page's own title
  function goHome() {
    if (HOME && !BESIDE) { ask('Back to the main screen?', 'The band sits at the fire there.', '', null); const a = el('bgo'); a.href = there(); a.textContent = 'Go to the main screen'; a.hidden = false; el('bjoin').hidden = true; a.focus({preventScroll: true}); return; } // a private page opens another one only when a real link is pressed
    party.home(); goes = true; window.throughPortal(); const p3 = party; p3.onGone = async () => { await Promise.race([Promise.all([named, window.save.sent()]), wait(4)]).catch(() => {}); if (party !== p3) return; if (BESIDE) location.href = there(); else location.reload(); };
  }
  addEventListener('pageshow', e => { if (!e.persisted || !goes) return; goes = false; party?.back(); }); // the browser's own way back
  el('bstay').onclick = closeSheet; el('bskip').onclick = () => showBoard();
  sheet.addEventListener('submit', async e => {
    e.preventDefault(); if (sheet.dataset.mode !== 'name') return; const name = nameOf(el('bname').value); if (!name) { el('bname').focus(); return; } lastName = name; el('bsave').disabled = true; const done = named = board.add({...run3, name, ...playedOn()}); mine = board.rows.find(r => r.name === name && r.time === Math.round(run3.time))?.id; const {id, saved} = await done;
    mine = id; el('bsave').disabled = false; party?.writeBoard(board.rows, mine); sing('party-cheer'); party?.fire(party.me.x + 1, 1.5, -1, 1.2); if (party) showBoard(saved ? '' : 'Your name could not be saved. It stands here until you close the page.');
  });
  /* ---------- keys. The shared main.js leaves them alone while the state is 'paradise' ---------- */
  const here = () => party && state === 'paradise' && !window.menu?.mode;
  addEventListener('keydown', e => {
    if (!here() || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code === 'Escape') { if (!sheet.hidden) { if (sheet.dataset.mode === 'name') showBoard(); else closeSheet(); } else if (party.watching) party.press('KeyE'); else if (party.page?.on) party.page.close(); else { state = 'paused'; held.clear(); window.menu.open('pause'); } return; }
    if (!sheet.hidden || !/^(Key[WASDE]|Space|Arrow(Left|Right|Up|Down))$/.test(e.code)) return; e.preventDefault(); if (e.repeat) return; party.press(e.code); held.add(e.code); // while the sheet is open it has the keys
  });
  addEventListener('wheel', e => { if (here() && party.watching && sheet.hidden) party.credits.roll(e.deltaY * [1, 24, 400][e.deltaMode]); }, {passive: true}); // Arnaud, 2026-12-24: "we should be able to scroll down credits quick"
  document.addEventListener('visibilitychange', () => { if (document.hidden && here()) { state = 'paused'; held.clear(); window.menu.open('pause'); } });
  /* ---------- songs. The party's starts when you arrive, so that everyone can dance to it: the beat is counted from the song's own clock. The credits have their own (the menu song made anew, faster) ---------- */
  const PARTY = {files: ['music/party.ogg', 'music/party.mp3'], first: 0.05, from: () => 0, loop: [36.05, 100.05], volume: 0.36}, CREDITS = {files: ['music/credits.ogg', 'music/credits.mp3'], from: file => file.endsWith('ogg') ? 0 : 0.15, long: 102.857146, volume: 0.34}, TOGETHER = {files: [], from: () => 0, loop: [0, 128], volume: 0.5}; let song = null, tvSong = null, bandSong = null; // TOGETHER: the menu song with everybody who is on the stage, for as long as Sella plays with them
  const begin = async (S, me, still) => { me.gain.gain.value = 0; me.gain.connect(audio.destination); for (const file of S.files) try { const b = S.buffer ||= await audio.decodeAudioData(await (await fetch(file)).arrayBuffer()); if (!still()) return; const s = me.source = audio.createBufferSource(), from = S.at ??= S.from(file), [a, z] = S.loop || [from, from + S.long]; Object.assign(s, {buffer: b, loop: true, loopStart: a, loopEnd: z}); s.connect(me.gain); me.at = audio.currentTime + 0.05; s.start(me.at, from); return; } catch (e) { console.warn('This browser could not play', file, e); } };
  const stop = (s, soft) => { if (!s) return; s.gain.gain.setTargetAtTime(0, audio.currentTime, soft); setTimeout(() => { try { s.source?.stop(); } catch {} s.gain.disconnect(); }, 1500); };
  function startSong() { if (!audio || song) return; const me = song = {gain: audio.createGain()}; begin(PARTY, me, () => song === me); }
  function credits(on) { if (!on) { stop(tvSong, 0.25); tvSong = null; return; } if (!audio || tvSong) return; const me = tvSong = {gain: audio.createGain()}; begin(CREDITS, me, () => tvSong === me); }
  function together(on) { if (!on) { stop(bandSong, 0.3); bandSong = null; return; } if (!audio || bandSong) return; const me = bandSong = {gain: audio.createGain()}; TOGETHER.files = [`music/band-${party.all ? 12 : 11}.mp3`]; begin(TOGETHER, me, () => bandSong === me); }
  function stopSong() { credits(false); together(false); TOGETHER.buffer = null; stop(song, 0.3); song = null; }
  // Every picture: tells the dancers where the song is, and makes it a little louder near the stage and softer by the TV.
  function listen(dt) {
    const on = soundOn && state === 'paradise' && !goes, page = party.page; page?.tick(dt, on && !party.watching ? 1 : 0); const own = page && (page.on || page.kept), stage = !own && !!party.me.stage; if (stage !== !!bandSong) together(stage); const live = !!bandSong?.source; bandSong?.gain.gain.setTargetAtTime(on ? TOGETHER.volume : 0, audio.currentTime, 0.3); party.pace = own || live ? 1.5 : 2; if (!!party.watching !== !!tvSong) credits(!!party.watching); tvSong?.gain.gain.setTargetAtTime(on ? CREDITS.volume : 0, audio.currentTime, 0.25); if (!song?.source) { party.heard = null; return; }
    const t = audio.currentTime - song.at - (audio.outputLatency || 0) - PARTY.first; party.heard = own ? page.kept ? page.heard : page.place < 0 ? null : page.place / 3 : live ? Math.max(0, audio.currentTime - bandSong.at - (audio.outputLatency || 0)) : t > 0 ? t : null; song.gain.gain.setTargetAtTime(on && !own && !live ? PARTY.volume * (party.watching ? tvSong?.source ? 0 : 0.5 : 1 - 0.3 * Math.min(1, Math.abs(party.me.x - 33) / 26)) : 0, audio.currentTime, 0.3);
  }
  return {
    get now() { return party; }, board,
    paint(dt) { if (!party) { drop(); if (state === 'ending' && !next && !opening && !team) build(); return false; } if (other !== world) { leave(); return false; } if (state === 'play') state = 'paradise'; /* back from the pause menu */ listen(dt); party.draw(state === 'paused' ? 0 : dt); return true; },
    // The keys while you have not danced yet, then only the key beside a thing you can use.
    hud({g, W, HIGH}, {round, text, UI, FONT, clamp}) {
      if (!party) return false; const q = party; if (state !== 'paradise' || q.busy) return true; if (q.page?.on) { q.page.draw({g, W, HIGH}, {round, text, clamp}); return true; } const t = q.time.value - (q.since ??= q.time.value), show = q.danced > 2 ? 0 : clamp(t - 0.6, 0, 1), y0 = HIGH - 20, near = q.near, cap = (word, x, y) => { round(x, y - 11.5, 15, 15, 3, UI.ivory); text(word, x + 7.5, y, 11, 'center', '#14363a', false); }; g.font = `800 11px ${FONT}`;
      if (near) { const s = views.project(near.x, near.y, near.z), w = 21 + g.measureText(near.word).width, x = clamp(s[0] * W, w / 2 + 10, W - w / 2 - 10) - w / 2, y = q.me.sits ? HIGH - 22 : clamp(s[1] * HIGH, 40, HIGH - 60); cap(keyName('KeyE'), x, y); text(near.word, x + 21, y, 11); if (near.also) { g.font = `800 11px ${FONT}`; const a = x - g.measureText(near.also).width - 52; cap(keyName('KeyW'), a, y); cap(keyName('KeyS'), a + 17, y); text(near.also, a + 38, y, 11); } }
      if (show > 0 && !q.me.sits) { g.globalAlpha = show; let x = 18; for (const [keys, word] of [[[keyName('KeyA'), keyName('KeyD')], 'walk'], [[keyName('KeyW')], 'jump'], [['←', '↑', '→', '↓'], 'dance, press again for another'], [[keyName('KeyS')], 'backflip']]) { for (const c of keys) { cap(c, x, y0); x += 17; } g.font = `800 11px ${FONT}`; const w = g.measureText(word).width; text(word, x + 4, y0, 11); x += w + 20; } g.globalAlpha = 1; }
      return true;
    },
  };
}
