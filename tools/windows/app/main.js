// The program around the game: one window, the game's own files under game://, and nothing from the internet but the way to a friend's computer (Play as two).
const {app, BrowserWindow, protocol, ipcMain, Menu, screen} = require('electron'), path = require('path'), fs = require('fs');
const MAC = process.platform === 'darwin', HERE = __dirname, LEVELS = JSON.parse(fs.readFileSync(path.join(HERE, 'levels.json'), 'utf8')), START = LEVELS[0].id;
protocol.registerSchemesAsPrivileged([{scheme: 'game', privileges: {standard: true, secure: true, supportFetchAPI: true, stream: true}}]);
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required'); app.commandLine.appendSwitch('disable-features', 'WebRtcHideLocalIpsWithMdns'); /* two computers in one home find each other directly */ app.commandLine.appendSwitch('force_high_performance_gpu'); // laptops with two graphics cards use the strong one
app.commandLine.appendSwitch('disable-gpu-watchdog'); app.disableDomainBlockingFor3DAPIs(); // a slow computer may need more than ten seconds for the drawing programs of a floor: Chromium would end its graphics part then, and after two times refuse to draw at all
if (!app.requestSingleInstanceLock()) app.quit();

/* ---------- what is remembered between two evenings ---------- */
const NOTE = path.join(app.getPath('userData'), 'elevenfold.json'), note = {at: START, reached: [START], full: true};
try { const r = JSON.parse(fs.readFileSync(NOTE, 'utf8')), real = id => LEVELS.some(l => l.id === id); if (real(r.at)) note.at = r.at; note.reached = [...new Set([START, ...(Array.isArray(r.reached) ? r.reached.filter(real) : [])])]; note.full = r.full !== false; } catch {}
const keep = () => { try { fs.writeFileSync(NOTE + '.new', JSON.stringify(note)); fs.renameSync(NOTE + '.new', NOTE); } catch (e) { console.error('not remembered', e); } };

/* ---------- the files: a level's own first, then the shared ones ---------- */
const TYPE = {html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', svg: 'image/svg+xml', glb: 'model/gltf-binary', bin: 'application/octet-stream', mp3: 'audio/mpeg', ogg: 'audio/ogg', wav: 'audio/wav', mp4: 'video/mp4', webm: 'video/webm', woff2: 'font/woff2', hdr: 'application/octet-stream', wasm: 'application/wasm', txt: 'text/plain'};
async function file(request) {
  const [, level, ...rest] = decodeURIComponent(new URL(request.url).pathname).split('/'), f = rest.join('/') || 'index.html'; if (!LEVELS.some(l => l.id === level)) return new Response('', {status: 404});
  for (const where of [level, 'shared']) {
    const root = path.join(HERE, where), p = path.join(root, f); if (!p.startsWith(root + path.sep)) return new Response('', {status: 403});
    let data; try { data = await fs.promises.readFile(p); } catch { continue; } const headers = {'content-type': TYPE[path.extname(p).slice(1)] || 'application/octet-stream', 'accept-ranges': 'bytes'};
    const m = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('range') || ''); if (m && (m[1] || m[2])) { const from = m[1] ? +m[1] : Math.max(0, data.length - +m[2]), to = m[1] && m[2] ? Math.min(+m[2], data.length - 1) : data.length - 1; if (from > to) return new Response('', {status: 416}); return new Response(data.subarray(from, to + 1), {status: 206, headers: {...headers, 'content-range': `bytes ${from}-${to}/${data.length}`}}); }
    return new Response(data, {headers});
  }
  return new Response('', {status: 404});
}

const MEETING = ['0.peerjs.com', 'elevenfold-relay.elevenfoldgame.workers.dev' /* core/coop/line.js: SERVERS */, 'scores.elevenfoldgame.com' /* the leaderboard, for who joins it: tools/build.js --scores */];
let win = null;
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
ipcMain.on('quit', () => app.quit()); ipcMain.on('levels', e => { e.returnValue = {reached: LEVELS.filter(l => note.reached.includes(l.id)), all: LEVELS}; });
app.on('window-all-closed', () => app.quit());
app.whenReady().then(() => {
  if (!MAC) require('electron').session.defaultSession.setSpellCheckerLanguages([]); // else Electron fetches a spelling dictionary from Google at the first start
  protocol.handle('game', file); Menu.setApplicationMenu(MAC ? Menu.buildFromTemplate([{role: 'appMenu'}, {role: 'editMenu'}, {label: 'View', submenu: [{role: 'togglefullscreen'}]}, {role: 'windowMenu'}]) : null); // a Mac needs the menu for Cmd+Q, Ctrl+Cmd+F, and Cmd+V for a friend's code
  const {width, height} = screen.getPrimaryDisplay().workAreaSize, w = Math.min(1600, Math.round(width * 0.85)), h = Math.round(Math.min(w * 9 / 16, height * 0.9));
  win = new BrowserWindow({width: w, height: h, minWidth: 960, minHeight: 540, useContentSize: true, fullscreen: note.full && !process.env.WINDOWED, backgroundColor: '#0b1a33', title: 'ElevenFold', icon: path.join(HERE, 'icon.png'), show: false, webPreferences: {preload: path.join(HERE, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false, devTools: !!process.env.LOOK, backgroundThrottling: false, spellcheck: false}});
  win.once('ready-to-show', () => win.show()); win.on('page-title-updated', e => e.preventDefault());
  const c = win.webContents; c.session.webRequest.onBeforeRequest({urls: ['http://*/*', 'https://*/*', 'ws://*/*', 'wss://*/*']}, (d, answer) => { let ok = false; try { const u = new URL(d.url); ok = MEETING.includes(u.host) && /^(https|wss):$/.test(u.protocol); } catch {} answer({cancel: !ok}); }); // only the service that introduces two players and the leaderboard, each only once somebody chooses it; the game itself goes straight between the two
  c.session.setPermissionRequestHandler((_, what, answer) => answer(['fullscreen', 'pointerLock', 'keyboardLock'].includes(what))); c.setWindowOpenHandler(() => ({action: 'deny'})); c.on('will-navigate', e => { if (!e.url.startsWith('game://elevenfold/')) e.preventDefault(); });
  c.on('did-navigate', (_, url) => { const at = new URL(url), id = at.pathname.split('/')[1]; if (!LEVELS.some(l => l.id === id) || at.hash.startsWith('#join=')) return; /* visiting a friend's floor is not reaching it */ if (at.hash !== '#two') note.at = id; /* they went up in the friend's journey; their own waits where it was */ if (!note.reached.includes(id)) note.reached = [...note.reached, id]; keep(); });
  c.on('before-input-event', (e, k) => { if (k.type === 'keyDown' && !k.isAutoRepeat && (k.key === 'F11' || k.key === 'Enter' && k.alt)) { e.preventDefault(); note.full = !win.isFullScreen(); win.setFullScreen(note.full); keep(); } });
  if (MAC) for (const [e, full] of [['enter-full-screen', true], ['leave-full-screen', false]]) win.on(e, () => { note.full = full; keep(); }); // the green button and the menu too
  c.on('render-process-gone', (_, d) => { if (d.reason !== 'clean-exit') c.reload(); }); // a crash of the picture: back to the last save
  win.loadURL(`game://elevenfold/${note.at}/index.html`);
  if (process.env.LOOK) require(process.env.LOOK)(win); // only for our own tests
});
