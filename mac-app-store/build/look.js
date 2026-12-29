// Only in test versions: opens levels in the sandboxed app, saves, starts again, and writes what it finds into the app's own folder.
//   LOOK=1 WINDOWED=1 LEVELS=01,02 ElevenFold.app/Contents/MacOS/ElevenFold        pictures and result.json in the app's data folder, printed at the start
//   SIZE=1440x900 SHOTS=6,14,24  window content of that size, and store pictures (shot-LEVEL-SECONDS.jpg) that many seconds after the start of play
//   MENU=1  opens Help > Privacy Policy, notes what it says, and ends with the menu's own Quit
//   PART=saved  only reads back what the run before has saved (a second start of the program)
const {app} = require('electron'), fs = require('fs'), path = require('path');
module.exports = async win => {
  const c = win.webContents, run = s => c.executeJavaScript(s, true), wait = s => new Promise(r => setTimeout(r, s * 1000)), out = path.join(app.getPath('userData'), 'look'), res = {sandboxed: process.mas === true, home: app.getPath('home'), userData: app.getPath('userData'), arch: process.arch, translated: app.runningUnderARM64Translation, levels: {}}, errs = [];
  if (process.env.SIZE) win.setContentSize(...process.env.SIZE.split('x').map(Number));
  fs.mkdirSync(out, {recursive: true}); console.log('OUT', out); c.on('console-message', e => { if (e.level === 'error' || /Couldn|fail/i.test(e.message)) errs.push(e.message.slice(0, 200)); });
  try { fs.readdirSync('/Users/' + require('os').userInfo().username + '/Documents'); res.locked = false; } catch (e) { res.locked = e.code; } // the sandbox must refuse this
  for (const n of (process.env.LEVELS || '01').split(',')) {
    errs.length = 0; await c.loadURL(`game://elevenfold/${n}/index.html`).catch(() => {});
    for (let i = 0; i < 40; i++) { await wait(1); if (await run(`window.menu?.mode==='title'&&!document.getElementById('wait')`).catch(() => 0)) break; }
    await wait(1); const title = await run(`JSON.stringify({mode:window.menu?.mode,buttons:[...document.querySelectorAll('#menu button')].map(b=>b.textContent.trim()).filter(Boolean).slice(0,8),saved:Object.fromEntries(Object.keys(localStorage).map(k=>[k,localStorage[k].length])),gpu:(()=>{const g=document.createElement('canvas').getContext('webgl2'),x=g?.getExtension('WEBGL_debug_renderer_info');return x&&g.getParameter(x.UNMASKED_RENDERER_WEBGL)})()})`).catch(String);
    const r = {title: (() => { try { return JSON.parse(title); } catch { return title; } })()}; fs.writeFileSync(path.join(out, `title-${n}.png`), (await c.capturePage()).toPNG());
    if (process.env.PART !== 'saved') { c.sendInputEvent({type: 'keyDown', keyCode: 'X'}); c.sendInputEvent({type: 'keyUp', keyCode: 'X'}); await wait(1); await run(`document.querySelector('[data-do=play]')?.click()`).catch(() => 0); let at = 0; for (const s of (process.env.SHOTS || '').split(',').filter(Boolean).map(Number)) { await wait(s - at); at = s; fs.writeFileSync(path.join(out, `shot-${n}-${s}.jpg`), (await c.capturePage()).toJPEG(90)); } await wait(Math.max(0, 12 - at));
      r.play = JSON.parse(await run(`JSON.stringify({mode:menu.mode,saved:Object.fromEntries(Object.keys(localStorage).map(k=>[k,localStorage[k].length])),pads:[...navigator.getGamepads()].filter(Boolean).map(p=>({id:p.id,mapping:p.mapping}))})`).catch(e => JSON.stringify(String(e)))); fs.writeFileSync(path.join(out, `play-${n}.png`), (await c.capturePage()).toPNG()); }
    r.errors = [...new Set(errs)].slice(0, 4); res.levels[n] = r; console.log('LEVEL', n, JSON.stringify(r));
  }
  if (process.env.PAD) { console.log('PAD: press buttons on the controller now'); for (let i = 0; i < +process.env.PAD; i++) { await wait(1); const p = await run(`JSON.stringify([...navigator.getGamepads()].filter(Boolean).map(p=>[p.id,p.mapping,p.buttons.map((b,i)=>b.pressed?i:-1).filter(i=>i>=0)]))`); if (p !== '[]') { console.log(p); res.pad = JSON.parse(p); } } }
  let quit = null;
  if (process.env.MENU) { const {Menu, dialog} = require('electron'), items = Menu.getApplicationMenu().items.flatMap(m => (m.submenu?.items || []).map(i => ({menu: m.label, i}))), real = dialog.showMessageBox; let said, answer = 'still open';
    app.on('before-quit', () => console.log('MENU quit asked')); dialog.showMessageBox = (w, o) => { said = o; console.log('MENU box opened'); const p = real.call(dialog, w, o); p.then(a => { answer = a; console.log('MENU box closed', JSON.stringify(a)); }, e => { answer = String(e); console.log('MENU box failed', e); }); return p; };
    items.find(x => x.i.label === 'Privacy Policy').i.click(); await wait(4); quit = items.find(x => x.i.role === 'quit').i;
    res.menu = {items: items.filter(x => x.i.label).map(x => `${x.menu} > ${x.i.label} ${x.i.accelerator || ''}`.trim()), said, answer, full: win.isFullScreen()}; console.log('MENU', JSON.stringify(res.menu)); }
  fs.writeFileSync(path.join(out, 'result.json'), JSON.stringify(res, null, 1)); console.log('DONE', JSON.stringify({...res, levels: undefined})); if (quit) quit.click(); else app.quit();
};
