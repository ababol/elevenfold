// Only in test versions: one journey through the whole tower in the packed program, from the title on the ground floor to the party after the last boss.
//   LOOK=1 TOWER=1 WINDOWED=1 ElevenFold        on every floor: title or arrival, SECS seconds of play, the boss beaten (the rules' own scene "ending"), the musician freed, the way out taken, "Next floor" pressed. Pictures and tower.json in the app's data folder.
//   OPENING=1 lets the opening play to its end   SECS=8   FROM=03 begins on that floor
const {app} = require('electron'), fs = require('fs'), path = require('path'), LEVELS = require('./levels.json');
const LIB = `var S = (sec, ...keys) => { for (const k of [...held]) if (!keys.includes(k)) held.delete(k); for (const k of keys) if (!held.has(k)) { press(k); held.add(k); } for (let i = 0; i < sec / STEP && state === 'play'; i++) { p.hp = K.maxHp; mobs = []; step(STEP); } };
var goes = () => { const foot = gate.foot - 20; for (let i = 0; i < 200 && Math.abs(p.x - foot) > 6; i++) S(0.05, foot > p.x ? 'KeyD' : 'KeyA');
  for (let i = 0; i < 1200 && !atExit(); i++) { const st = (gate.steps || []).filter(s => s.stair && s.y < p.y - 4).sort((a, b) => b.y - a.y)[0], x = st ? Math.min(Math.max(p.x, st.x + Math.min(20, st.w / 2)), st.x + st.w - Math.min(20, st.w / 2)) : gate.x, up = st && Math.abs(x - p.x) < 70 && (p.ground || p.vy > -30 && p.jumps); if (up) held.delete('KeyW'); S(0.05, ...(Math.abs(x - p.x) > 5 ? [x > p.x ? 'KeyD' : 'KeyA'] : []), ...(up || held.has('KeyW') ? ['KeyW'] : [])); } S(0.6); return atExit(); }; 1`;
module.exports = async win => {
  const c = win.webContents, run = s => c.executeJavaScript(s, true), wait = s => new Promise(r => setTimeout(r, s * 1000)), out = path.join(app.getPath('userData'), 'look'), res = {arch: process.arch, floors: {}}; let errs = [], floor = null;
  if (process.env.SIZE) win.setContentSize(...process.env.SIZE.split('x').map(Number)); fs.mkdirSync(out, {recursive: true}); console.log('OUT', out);
  c.on('console-message', e => { if (e.level === 'error' || /Couldn|fail|can not|could not/i.test(e.message)) errs.push(e.message.slice(0, 260)); }); c.on('render-process-gone', (_, d) => errs.push('CRASH ' + d.reason));
  c.session.webRequest.onCompleted({urls: ['game://*/*']}, d => { if (d.statusCode >= 400) errs.push(d.statusCode + ' ' + d.url); });
  const until = async (what, secs, name) => { for (let t = 0; t < secs * 2; t++) { if (await run(`!!(${what})`).catch(() => 0)) return t / 2; await wait(0.5); } throw Error(`${name || what}: not after ${secs} s; ${await run('JSON.stringify({state, menu: window.menu?.mode, url: location.href})').catch(String)}`); };
  const shot = async n => fs.writeFileSync(path.join(out, n + '.jpg'), (await c.capturePage()).toJPEG(85)), key = k => { c.sendInputEvent({type: 'keyDown', keyCode: k}); c.sendInputEvent({type: 'keyUp', keyCode: k}); };
  let i = Math.max(0, LEVELS.findIndex(l => l.id === process.env.FROM)); if (process.env.FROM) await c.loadURL(`game://elevenfold/${LEVELS[i].id}/index.html`).catch(() => {});
  try { for (; i < LEVELS.length; i++) {
    const l = LEVELS[i], r = res.floors[l.id] = {floor: l.floor, name: l.name}, t0 = Date.now(); errs = [];
    await until(`location.pathname.split('/')[1] === '${l.id}' && window.menu?.mode && !document.getElementById('wait') || location.pathname.split('/')[1] === '${l.id}' && typeof state === 'string' && state === 'play'`, 240, 'the floor opens'); r.opens = (Date.now() - t0) / 1000;
    r.hash = await run('location.hash'); await wait(2); await shot(`t-${l.floor}-title`);
    r.menu = await run(`[...document.querySelectorAll('#menu .items button')].filter(b => !b.hidden && b.offsetParent).map(b => b.textContent.trim())`);
    if (await run(`!!window.menu?.mode`)) { key('X'); await wait(1.5); r.menu = await run(`[...document.querySelectorAll('#menu .items button')].filter(b => !b.hidden && b.offsetParent).map(b => b.textContent.trim())`); await shot(`t-${l.floor}-menu`); await run(`document.querySelector('[data-do=play]').click()`); }
    await until(`state === 'play'`, 60, 'play begins'); if (l.floor === 0) { for (const s of [5, 10, 18]) { await wait(process.env.OPENING ? s === 5 ? 5 : s === 10 ? 5 : 8 : 2); await shot(`t-0-opening-${s}`); if (!process.env.OPENING) break; } if (process.env.OPENING) await wait(14); else { key('X'); await wait(3); } }
    await wait(+(process.env.SECS || 6)); r.day = await run('clock.day'); r.came = await run(`came ? JSON.stringify(came) : ''`); r.state = await run('state'); await shot(`t-${l.floor}-play`);
    if (r.state === 'paused') { r.paused = true; }
    await run(LIB); await run(`auto = false; menu.mode && menu.close(); state = 'play'; devJump('ending'); state = 'play'; for (let i = 0; i < 400 && !(gate && p.ground); i++) S(0.05); for (let i = 0; i < 80 && !gate?.open; i++) S(0.5); 1`); r.gate = await run('!!gate?.open'); await run('auto = true; 1'); await wait(1.5); await shot(`t-${l.floor}-beaten`); await run('auto = false; 1');
    if (await run('!!LEVEL.traitor')) { await run(`S(1, 'KeyD'); S(3, 'KeyD', 'KeyW'); 1`); await run('auto = true; 1'); await wait(3); await shot('t-end-nerys'); await run('auto = false; 1'); await run(`S(1, 'KeyE'); S(0.6); S(0.2, 'KeyE'); S(4); 1`); }
    else await run(`mate.age = 9; for (let i = 0; i < 400 && mate.free === null; i++) S(0.05, p.x > mate.x ? 'KeyA' : 'KeyD'); S(6); 1`);
    r.freed = await run('mate.free !== null'); r.out = await run(`bags = []; goes()`); await run(`S(0.1); bags = []; S(TUNE.leave + 0.2, 'KeyE'); held.clear(); 1`); r.leaves = await run('state'); await run('auto = true; 1'); await wait(2); await shot(`t-${l.floor}-leaves`);
    await run(`auto = false; for (let i = 0; i < 90 / STEP && state === 'ending'; i++) step(STEP); auto = true; 1`); r.end = await run('state'); await wait(2); await shot(`t-${l.floor}-end`); r.band = await run('window.band.joined().join()'); r.saved = await run('Object.keys(localStorage).length');
    if (i < LEVELS.length - 1) { r.says = await run(`document.getElementById('ptext').textContent`); r.next = await run(`!document.getElementById('next').hidden && document.getElementById('next').getAttribute('href')`); if (!r.next) throw Error(`no next floor after ${l.id}: ${JSON.stringify(r)}`); await run(`document.getElementById('next').click()`); await wait(1); }
    else { await wait(4); await shot('t-end-paradise'); r.reached = await run('desktop.levels.map(l => l.floor + " " + l.name)'); }
    r.errors = [...new Set(errs)].slice(0, 8); r.took = (Date.now() - t0) / 1000; console.log('FLOOR', JSON.stringify(r));
  } res.whole = true; } catch (e) { res.stopped = String(e.message || e); res.errors = [...new Set(errs)].slice(0, 10); console.log('STOPPED', res.stopped, JSON.stringify(res.errors)); await shot('t-stopped').catch(() => {}); }
  fs.writeFileSync(path.join(out, 'tower.json'), JSON.stringify(res, null, 1)); console.log(res.whole ? 'WHOLE TOWER' : 'NOT WHOLE'); app.quit();
};
