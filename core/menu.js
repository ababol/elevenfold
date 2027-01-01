// The title and pause menu of the garden level, without its old pixel look. Two entries: Play or Resume, and Commands. Each title screen dresses it with its own logo, mark and title.css.
import {createBandstand} from './bandstand/bandstand.js';
import {boardOnline} from './cloud.js';
import {unroll, player} from './tape.js';
const COMMANDS = [
  {keys: ['KeyA', 'KeyD'], does: 'Move left and right'},
  {keys: ['KeyA', 'KeyA'], or: ['KeyD', 'KeyD'], does: 'Tap twice to dodge'},
  {keys: ['KeyW'], does: 'Jump, and again in the air'},
  {keys: ['KeyS'], does: 'Catch or parry'},
  {arrows: true, does: 'Aim and shoot, two at once for diagonals'},
  {keys: ['KeyE'], does: 'Build, recruit, pick up gear'},
  {keys: ['KeyE'], hold: true, does: 'At a building: see your town and what to do next. At the way out: leave the level'},
  {keys: ['KeyC'], does: 'Change the camera'},
  {keys: ['Escape'], does: 'Pause'},
];
// The menu song grows with the band (rules/band.js): once alone, then with every musician who is free. All versions have the same notes at the same places. loop: length in seconds of the 48 bars; joins: seconds in which a new musician fades in
const MENU_MUSIC = {file: n => n ? `music/band-${String(n).padStart(2, '0')}.mp3` : 'music/menu.mp3', loop: 128, volume: 0.55, joins: 2.5}, musicians = title => { const b = window.band, n = b?.joined().length || 0, all = title && b?.atHome?.().length || n; return NAMES.evening?.includes(all) ? all : n; }; // the title of the ground floor has everybody once the castle is won, where the build brings that song along

// In the programs for Mac, Windows and iPhone: all floors, to play any of them again once the game is finished (Arnaud, 2026-12-31: "keep it only once you finish game"). A new game hides them again.
const FLOORS = window.desktop?.floors, finished = () => !!window.band?.finished, above = () => NAMES.ground && placeOf() > 1; // above: "New game" leads down to the ground floor (main.js)

export function createMenu(root, {onPlay, onResume, onMute, onJump, jumps = [], helps = [], logo = 'ElevenFold', mark = '', leave = 0.21, on = () => {}, two = null, saved = null}) { // saved: the saved game (save.js)
  const stop = new AbortController(), opt = {signal: stop.signal};
  const caps = {ArrowUp: '↑', ArrowLeft: '←', ArrowDown: '↓', ArrowRight: '→', Escape: 'Esc'};
  const cap = code => `<kbd data-key="${code}">${caps[code] || code.slice(3)}</kbd>`;
  const row = c => `<dt>${c.arrows ? `<span class="arrows">${['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'].map(cap).join('')}</span>` : (c.hold ? 'Hold ' : '') + c.keys.map(cap).join('') + (c.or ? ' or ' + c.or.map(cap).join('') : '')}</dt><dd>${c.does}</dd>`;
  const jumpRow = (name, list) => `<div class="jumps"><h3>${name}</h3><div>${list.map(j => `<button data-jump="${j.id}">${j.name}</button>`).join('')}</div></div>`; // only in the pause menu, and apart from the two entries of the player
  root.tabIndex = -1;
  root.innerHTML = `<h1 class="logo" aria-label="ElevenFold">${logo}</h1>
    <div class="view" data-view="start"><button class="start">Press any key</button></div>
    <div class="view" data-view="main"><figure class="bandstand" hidden><canvas aria-hidden="true"></canvas><figcaption></figcaption></figure><nav class="items" aria-label="Menu"><button data-do="play">${mark}<span>Play</span></button><button data-do="anew" hidden>${mark}<span>New game</span></button><button data-do="commands">${mark}<span>Commands</span></button>${two ? `<button data-do="two">${mark}<span>${two.name}</span></button>` : ''}${FLOORS ? `<button data-do="levels" hidden>${mark}<span>Floors</span></button>` : ''}</nav><p class="kept" hidden></p><button class="elsewhere" data-do="link" hidden>Continue on another device</button><p class="note" hidden>You need a keyboard to play, so open this on a computer.</p></div>
    <div class="view" data-view="commands"><section class="sheet" aria-label="Commands"><h2>Commands</h2><dl>${COMMANDS.map(row).join('')}</dl><button class="back">Back</button></section></div>
    <div class="view" data-view="dev"><section class="sheet" aria-label="Developer"><h2>Developer</h2>${[...new Set(jumps.map(j => j.group))].map(g => jumpRow(g, jumps.filter(j => j.group === g))).join('')}${jumpRow('Right now', helps)}<button class="back">Back</button></section></div>
    <div class="view" data-view="card"><section class="sheet" aria-live="polite"></section></div>
    <p class="version">${document.documentElement.dataset.version || ''}</p>
    <button class="dev-open" data-do="dev">Developer</button>
    ${boardOnline ? '<button class="board-open" data-do="board">Leaderboard</button>' : ''}
    <button class="mute" aria-label="Mute sound" title="Mute (M)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path fill="currentColor" d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z"/><path class="waves" d="M15.5 9.2a4 4 0 0 1 0 5.6M18 6.8a7.4 7.4 0 0 1 0 10.4"/><path class="cross" d="M16 9.5l5 5M21 9.5l-5 5"/></svg></button>`;
  const $ = s => root.querySelector(s), items = [...root.querySelectorAll('.items button'), $('.elsewhere'), $('.dev-open'), $('.board-open')].filter(Boolean), devSpots = [...root.querySelectorAll('[data-view=dev] button')];
  const bandstand = createBandstand($('.bandstand')); // who of the band is free, beside the entries of the pause menu
  let spots2 = [], leaveCard = null, mode = null, view = '', chosen = 0, busy = false, muted = false, been = false; // been: the game was played on this page
  try { muted = localStorage.getItem('menu-muted') === '1'; } catch {}
  $('.note').hidden = !matchMedia('(hover: none) and (pointer: coarse)').matches;

  /* ---------- music and sounds ---------- */
  let audio, music, playing = null, wanted = false, sleep, since = 0, left = 0; const glass = !!window.controls?.glass; // playing: {n: with how many musicians, source, gain}
  // Where the song is, in beats: 90 a minute, 4 to a bar, 48 bars. null while it can't be heard. Sella plays along with it on the title screen.
  window.menuBeat = () => audio && playing && wanted && !muted && audio.state === 'running' ? Math.max(0, audio.currentTime - (audio.outputLatency || 0) - since) % playing.source.loopEnd * 1.5 : null;
  window.menuSong = n => playing?.n === n ? playing.source.buffer : null; // the band in the music hall plays the same recording (main.js): 45 MB in memory, once is enough
  const load = n => { const f = {n, data: fetch(MENU_MUSIC.file(n)).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })}; f.data.catch(e => console.error('Menu music did not load', e)); return f; };
  let file = load(musicians(true));
  function setUp() {
    if (audio) return;
    audio = new (window.AudioContext || window.webkitAudioContext)();
    music = audio.createGain(); music.gain.value = 0; music.connect(audio.destination); sing();
  }
  // Starts the song, or lets a new musician join: the fuller song goes on at the very place where the other one is, and takes over.
  function sing() {
    const f = file, was = playing; if (!audio || was?.n === f.n || f.busy) return; f.busy = true;
    f.data.then(async data => audio && (glass && await unroll(audio, data, was ? null : left) || audio.decodeAudioData(data.slice(0)))).then(b => { // phones: piece by piece
      f.busy = false; if (!audio || !b || f !== file) return; // the menu was closed for good meanwhile, or somebody else has joined
      const source = player(audio, b), gain = audio.createGain(), now = audio.currentTime, t = now + MENU_MUSIC.joins; source.loop = true; source.loopEnd = Math.min(MENU_MUSIC.loop, b.duration); source.connect(gain).connect(music);
      if (was) { gain.gain.setValueAtTime(0, now); gain.gain.linearRampToValueAtTime(1, t); was.gain.gain.setValueAtTime(1, now); was.gain.gain.linearRampToValueAtTime(0, t); was.source.stop(t); was.source.onended = () => was.gain.disconnect(); } else since = now;
      if (left) { since = now - left; left = 0; } source.start(now, (now - since) % source.loopEnd); playing = {n: f.n, source, gain}; window.band?.tune?.(audio, gain, since); if (!glass) f.data = Promise.resolve(null); mix();
    }).catch(e => console.error('Menu music did not start', e));
  }
  // Fades the music in with the menu and out with the game. It picks up where it left off.
  function mix() {
    if (!audio) return;
    clearTimeout(sleep);
    const on = wanted && !muted && !document.hidden, now = audio.currentTime;
    music.gain.cancelScheduledValues(now); music.gain.setTargetAtTime(on ? MENU_MUSIC.volume : 0, now, on ? 0.35 : 0.15);
    if (on) { audio.resume().catch(() => {}); if (!playing && left) sing(); } else sleep = setTimeout(() => { if (glass) lay(); sleep = setTimeout(() => audio.suspend(), glass ? 200 : 0); }, 900);
  }
  // Phones: the song is put away when the menu closes, and goes on where it was when it opens again.
  function lay() { // before the player sleeps, or it would keep the song
    if (!playing) return; const {source, gain} = playing; left = (audio.currentTime - since) % source.loopEnd || 0.001; playing = null; source.stop(); gain.disconnect(); }
  function blip(from, to, time) {
    if (!audio || muted || audio.state !== 'running') return;
    const o = audio.createOscillator(), a = audio.createGain(), t = audio.currentTime;
    o.type = 'triangle'; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + time);
    a.gain.setValueAtTime(0.12, t); a.gain.exponentialRampToValueAtTime(0.0001, t + time); o.connect(a).connect(audio.destination); o.start(t); o.stop(t + time);
  }
  function mute(next) {
    muted = next; $('.mute').setAttribute('aria-pressed', muted); try { localStorage.setItem('menu-muted', muted ? '1' : '0'); } catch {}
    mix(); onMute?.(muted);
  }

  /* ---------- screens ---------- */
  function show(next) {
    view = next; root.dataset.view = next; for (const v of root.querySelectorAll('.view')) v.hidden = v.dataset.view !== next; bandstand.show(mode === 'pause' && next === 'main');
    if (next === 'main') choose(chosen, true); else if (next === 'commands') $('[data-view=commands] .back').focus({preventScroll: true}); else if (next === 'dev') { $('[data-view=dev] .sheet').scrollTop = 0; devSpots[0].focus({preventScroll: true}); } else if (next === 'card') ($('.link') ? $('.view[data-view=card] .go') : spots2[0])?.focus({preventScroll: true}); else root.focus({preventScroll: true});
  }
  function choose(i, quiet) {
    if (busy) return;
    const n = items.length, can = q => { const d = items[q].dataset.do; return d === 'board' ? mode === 'title' : d === 'dev' ? mode === 'pause' && jumps.length && !two?.on() : /play|anew|link|levels/.test(d) ? !items[q].hidden && !(d === 'levels' && two?.on()) : true; }, way = i < chosen && !quiet ? -1 : 1; i = (i + n) % n; while (!can(i)) i = (i + way + n) % n; if (i !== chosen && !quiet) blip(520, 700, 0.06); if (i !== chosen || quiet) on('choose', i); chosen = i;
    items.forEach((b, n) => { b.classList.toggle('on', n === i); b.classList.remove('shot'); }); items[i].focus({preventScroll: true});
  }
  function begin() { on('begin'); setUp(); wanted = true; mix(); show('main'); if (two?.first()) two.open(); }
  // Choosing an entry shoots its arrow, then acts.
  function fire(i) {
    if (busy) return; if (items[i].dataset.do === 'board') { choose(i, true); on('commands', i); blip(900, 220, 0.12); return setTimeout(() => mode && board(), 120); }
    choose(i, true); busy = true; items[i].classList.add('shot'); blip(900, 220, 0.12); const plays = items[i].dataset.do === 'play' && mode === 'title'; if (plays) return depart(saved?.info ? 'continue' : ''); on(/commands|dev|two|anew|link|levels/.test(items[i].dataset.do) ? 'commands' : 'resume', i);
    setTimeout(() => {
      busy = false; if (!mode) return;
      if (items[i].dataset.do === 'commands') show('commands'); else if (items[i].dataset.do === 'dev') show('dev'); else if (items[i].dataset.do === 'two') two.open(); else if (items[i].dataset.do === 'anew') giveUp(); else if (items[i].dataset.do === 'link') personal(); else if (items[i].dataset.do === 'levels') levels(); else onResume();
    }, 210);
  }
  /** the title screen flies into the garden. how: '' a new game, 'continue' the saved one, 'anew' a new one instead of it */
  function depart(how) { busy = true; root.dataset.leaving = ''; wanted = false; mix(); on('play', chosen); setTimeout(() => { busy = false; if (mode) onPlay(how); }, leave * 1000); }
  function giveUp() {
    const r = saved.info, here = `Your saved game on ${LEVEL.number === 1 ? 'the ' : ''}${floorName()}, day ${r?.day}, will be erased`, text = finished() ? `The whole castle begins again: day 1 on the ground floor, with the band locked up.${FLOORS ? ' "Floors" comes back when you have finished it again.' : ''} Your scores stay on the leaderboard.`
      : above() ? `${r ? `${here}. ` : ''}You begin again on the ground floor, on day 1, without your army and your gear, and the band is locked up again.` : `${here}, and you begin on day 1 without your army and your gear.`;
    const box = api.card(`<h2>Start a new game?</h2><p>${text}</p><div class="row"><button class="go">${r ? 'Keep my game' : 'Back'}</button><button>Start a new game</button></div>`, () => show('main')), [stay, go] = box.querySelectorAll('button');
    stay.onclick = () => { back(); }; go.onclick = () => { if (!busy) { blip(900, 220, 0.12); depart('anew'); } };
  }
  function levels() {
    const at = location.pathname.split('/').at(-2), box = api.card(`<h2>Floors</h2><div class="row floors">${FLOORS.map(l => `<button data-level="${l.id}"${l.id === at ? ' class="go"' : ''}>${l.floor ? l.floor + '.' : 'Ground floor:'} ${l.name}</button>`).join('')}</div><div class="row"><button>Back</button></div>`, back);
    box.querySelectorAll('button').forEach(b => { b.onclick = () => { const to = b.dataset.level; if (busy) return; if (!to) return back(); blip(900, 220, 0.12); if (to === at) return mode === 'title' ? depart('') : back(); busy = true; setTimeout(() => { location.href = `../${to}/index.html`; }, 150); }; });
  }
  /* ---------- the leaderboard, for everybody to look at. Players join it at the end of the castle (levels/12/view/party.js) ---------- */
  function sheet(title, text, choices, esc) { const box = api.card(`<h2>${title}</h2>${text.map(t => `<p>${t}</p>`).join('')}<div class="row">${choices.map(([word], i) => `<button${i ? '' : ' class="go"'}>${word}</button>`).join('')}</div>`, esc); box.querySelectorAll('button').forEach((b, i) => { b.onclick = () => { if (!busy) { blip(900, 220, 0.12); choices[i][1](b); } }; }); return box; }
  const clockOf = s => `${s >= 3600 ? Math.floor(s / 3600) + ':' : ''}${String(Math.floor(s / 60) % 60).padStart(s >= 3600 ? 2 : 1, '0')}:${String(s % 60).padStart(2, '0')}`, many = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
  let runs = null, placeOf = null; // the leaderboard itself, the same as in paradise (board.js), asked for when somebody opens it
  function board(said = '', season) {
    const box = sheet('Leaderboard', [said || 'Fewest deaths first, then the fewest days, then the fastest time. Reach the top of the castle, and you can add your nickname.'], [['Back', back], ...boardOnline.mine ? [['Delete my scores', remove]] : []], back), list = document.createElement('ol'), told = box.querySelector('p'), row = box.querySelector('.row'), erase = row.children[1] || null; list.className = 'runs'; list.textContent = 'Loading'; told.after(list);
    const button = (word, act) => { const b = document.createElement('button'); b.textContent = word; b.onclick = () => { if (!busy) { blip(900, 220, 0.12); act(); } }; row.insertBefore(b, erase); };
    const fill = () => {
      if (!list.isConnected) return; const rows = runs.view().filter(r => !r.test), at = placeOf(runs), all = runs.seasons, next = all[(all.indexOf(runs.season) + 1) % all.length]; if (runs.season) box.querySelector('h2').textContent = `Leaderboard, season ${runs.season}`; if (at && !said) told.textContent = `${at}Fewest deaths first, then the fewest days, then the fastest time.`;
      list.replaceChildren(...rows.map(r => { const li = document.createElement('li'), put = (c, t) => { const e = document.createElement(c === 'rude' ? 'button' : 'span'); e.className = c; e.textContent = t; li.append(e); return e; }; li.className = [r.mine && 'me', r.far && 'far'].filter(Boolean).join(' '); put('n', r.place ?? ''); put('who', r.name); put('how', [many(r.deaths ?? 0, 'death'), many(r.day, 'day'), clockOf(r.time), r.two && 'with a friend'].filter(Boolean).join(', ')); if (runs.report && !r.mine && r.name !== 'Player') { const b = put('rude', 'Report'); b.setAttribute('aria-label', `Report the nickname ${r.name}`); b.onclick = () => { runs.report(r.id); board('Thank you. You won\'t see this nickname again.'); }; } return li; }));
      if (!rows.length) list.textContent = runs.missed ? 'The leaderboard can\'t be reached. Please try again with internet.' : 'Nobody has reached the top of the castle yet.';
      const me = list.querySelector('.me'); if (me && me.getBoundingClientRect().bottom > list.getBoundingClientRect().bottom + 1) button('My place', () => me.scrollIntoView({block: 'center'})); if (all.length > 1) button(`Season ${next}`, () => board('', next)); spots2 = [...box.querySelectorAll('.row button'), ...list.querySelectorAll('button')];
    };
    (async () => { const fresh = !runs; if (fresh) { const b = await import('./board.js'); placeOf = b.placeOf; runs = b.createBoard(); } if (!said || fresh) await runs.load(season); fill(); })().catch(e => console.warn('No leaderboard', e));
  }
  const remove = () => sheet('Delete your scores?', ['The scores you sent from this device leave the leaderboard for good.'], [['Keep them', () => board()], ['Delete them', async b => { b.disabled = true; b.textContent = 'Deleting'; let said = 'Your scores are deleted.'; try { await boardOnline.forget(); runs = null; } catch { said = 'The leaderboard can\'t be reached. Please try again with internet.'; } if (mode) { board(said); } }]], () => board());
  function personal() { // the link holds the key to the saved game (cloud.js)
    const send = matchMedia('(pointer: coarse)').matches && navigator.share, url = saved.link, mail = saved.mail, box = api.card(`<h2>Your personal link</h2><p>Open it on your phone, tablet or computer to continue this game there. Keep it to yourself: whoever has it can play your game.</p><input class="link" readonly aria-label="Your personal link"><div class="row"><button class="go">${send ? 'Send it to myself' : 'Copy link'}</button><button>Back</button></div>${mail ? '<div class="row mail"><input type="email" class="link" placeholder="Your email" aria-label="Your email" autocomplete="email" maxlength="200"><button>Email it to me</button></div><p class="told" role="status"></p>' : ''}`, back), [go, away, post] = box.querySelectorAll('button'), [field, to] = box.querySelectorAll('input'); field.value = url; away.onclick = back;
    go.onclick = async () => { if (send) return void navigator.share({title: 'My ElevenFold game', url}).catch(() => {}); try { await navigator.clipboard.writeText(url); } catch { field.select(); document.execCommand('copy'); } go.textContent = 'Copied'; setTimeout(() => { go.textContent = 'Copy link'; }, 1800); };
    if (mail) post.onclick = async () => { const told = box.querySelector('.told'), say = t => { told.textContent = t; }; if (post.disabled) return; if (!to.value.trim() || !to.checkValidity()) { say('Please type your email address.'); return to.focus(); } post.disabled = true; say('Sending.'); try { await mail(to.value); say('Sent. Look in your inbox, and in spam too.'); } catch (e) { post.disabled = false; say(e.status === 429 ? 'That was enough for today. Please copy the link instead.' : e.status === 400 ? 'This address doesn\'t work. Is it written correctly?' : 'It couldn\'t be sent. Please copy the link instead.'); } };
  }
  /** the entries and the line below them, by what is saved */
  function refresh() {
    if (!mode) return; const r = mode === 'title' && saved?.info; items[0].querySelector('span').textContent = mode === 'pause' ? 'Resume' : !r ? above() ? `Play ${floorName()}` : 'Play' : r.won ? `Continue to ${floorName(nextLevel())}, day ${r.day + 1}` : `Continue, ${floorName()}, day ${r.day}`; items[0].hidden = mode === 'title' && finished() && !above(); $('[data-do=anew]').hidden = mode !== 'title' || !r && !finished() && !above(); if (FLOORS) $('[data-do=levels]').hidden = !finished(); const k = $('.kept'); k.textContent = mode === 'pause' && saved?.note || ''; k.hidden = !k.textContent; $('.elsewhere').hidden = !(mode === 'pause' && saved?.link);
  }
  function back() { on('back'); blip(700, 480, 0.07); show('main'); }

  items.forEach((b, i) => { b.addEventListener('pointerenter', () => choose(i)); b.addEventListener('focus', () => i !== chosen && choose(i)); b.addEventListener('click', () => fire(i)); });
  root.addEventListener('pointerdown', () => mode === 'title' && on('key'), opt);
  $('[data-view=start]').addEventListener('click', begin);
  for (const b of root.querySelectorAll('.back')) b.addEventListener('click', back);
  $('[data-view=dev]').addEventListener('click', e => { const id = e.target.dataset?.jump; if (id && mode) { blip(900, 220, 0.12); onJump(id); } });
  $('.mute').addEventListener('click', () => { if (view === 'start') begin(); mute(!muted); });
  document.addEventListener('visibilitychange', mix, opt);

  /* ---------- keyboard ---------- */
  const relabel = (code, key) => { if (/^Key[WASDEC]$/.test(code) && /^\p{L}$/u.test(key)) root.querySelectorAll(`[data-key=${code}]`).forEach(k => k.textContent = key.toUpperCase()); };
  // Keys go by position, so an AZERTY keyboard shows and plays ZQSD.
  try { navigator.keyboard?.getLayoutMap?.().then(m => m.forEach((key, code) => relabel(code, key)), () => {}); } catch {}
  const light = (code, on) => root.querySelectorAll(`[data-key=${code}]`).forEach(k => k.classList.toggle('on', on));
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    relabel(e.code, e.key);
    if (!mode) return;
    e.stopImmediatePropagation();
    if (e.key === 'Tab') return; const typed = view === 'card' && e.target.matches?.('input:not([readonly])') && e.target; if (typed && !/^(Escape|ArrowUp|ArrowDown)$/.test(e.code)) { if (/Enter$/.test(e.code)) { e.preventDefault(); const n = typed.nextElementSibling; (n?.querySelector('button') || n)?.click(); } return; } // writing an address
    if (/^F\d/.test(e.key)) return;
    e.preventDefault(); if (e.repeat) return; if (mode === 'title') on('key');
    if (view === 'start') { if (!/^(Shift|Control|Alt|Meta|Escape|CapsLock)/.test(e.key)) begin(); return; }
    if (e.key.toLowerCase() === 'm') return mute(!muted);
    const press = e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space';
    if (press && document.activeElement === $('.mute')) return mute(!muted);
    if (view === 'commands') { if (e.code === 'Escape' || press || e.code === 'Backspace') back(); else if (/^(Key|Arrow)/.test(e.code)) light(e.code, true); return; }
    if (view === 'dev' || view === 'card') { const spots = view === 'dev' ? devSpots : spots2; // left and right along the row, up and down to the nearest one in the next row
      if (e.code === 'Escape' || e.code === 'Backspace') return view === 'card' ? leaveCard?.() : back(); const at = Math.max(0, spots.indexOf(document.activeElement));
      if (press || e.code === 'KeyE') return spots[at].click();
      const r = spots.map(b => b.getBoundingClientRect()), mid = q => q.left + q.width / 2, go = {ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1}[e.code], down = {ArrowUp: -1, KeyW: -1, ArrowDown: 1, KeyS: 1}[e.code]; let to = at;
      if (go) to = (at + go + spots.length) % spots.length;
      else if (down) { const rows = r.map((q, i) => [i, (q.top - r[at].top) * down]).filter(q => q[1] > 4), next = Math.min(...rows.map(q => q[1])); if (rows.length) to = rows.filter(q => q[1] < next + 4).sort((a, b) => Math.abs(mid(r[a[0]]) - mid(r[at])) - Math.abs(mid(r[b[0]]) - mid(r[at])))[0][0]; }
      if (to !== at) { blip(520, 700, 0.06); spots[to].focus(); } return;
    }
    if (e.code === 'ArrowUp' || e.code === 'KeyW') choose(chosen - 1);
    else if (e.code === 'ArrowDown' || e.code === 'KeyS') choose(chosen + 1);
    else if (press || e.code === 'KeyE') fire(chosen);
    else if (e.code === 'Escape' && mode === 'pause') fire(0);
  }, {capture: true, ...opt});
  addEventListener('keyup', e => { if (/^(Key|Arrow)/.test(e.code)) light(e.code, false); }, opt);

  mute(muted);
  const api = {
    get mode() { return mode; }, begin, show, choose, fire,
    end() { stop.abort(); clearTimeout(sleep); mode = null; audio?.close(); audio = null; delete root.dataset.leaving; },
    /** back: the player comes out of the game, from another page. Whoever comes back needs no "Press any key" (Arnaud, 2026-12-31: "when back to main screen please dont make me press a touch again so the sound press directly"): the entries are there at once, and the song with them. Where the browser still wants a key or a touch for sound, the first one starts it (controls.js) */
    open(next, back = false) {
      mode = next; root.hidden = false; delete root.dataset.leaving; root.dataset.mode = next; refresh(); if (two) { const b = $('[data-do=two]'); b.querySelector('span').textContent = two.on() ? 'Leave the game' : two.name; } root.toggleAttribute('data-two', !!two?.on()); chosen = 0; busy = false;
      const n = musicians(next === 'title'); if (n !== file.n) { file = load(n); sing(); } if (!audio && (been || back)) { if (next === 'title') return begin(); setUp(); } wanted = !!audio; mix(); show(audio ? 'main' : 'start'); // browsers allow sound only after a first key or click
    },
    /** a page with words and buttons of its own (coop/play.js); esc: what Esc does there */
    card(html, esc) { const box = $('.view[data-view=card] .sheet'); box.innerHTML = html; spots2 = [...box.querySelectorAll('button')]; leaveCard = esc; show('card'); return box; },
    close() { been = true; mode = null; root.hidden = true; bandstand.show(false); wanted = false; mix(); document.activeElement?.blur(); }, refresh,
  };
  return api;
}
