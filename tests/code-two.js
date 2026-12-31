// The code for a friend, as in the program for Steam and the Mac, where there is no address to send: six letters and numbers, another one when it is in use, and typing it opens the right floor.   node tests/code-two.js SITE     SITE: tools/build.js 02 sky --site --two --out SITE. Needs `peer` (tests/duo.js)
'use strict';
const {duo, sleep} = require('./duo.js'), SITE = process.argv[2]; let bad = 0; const ok = (name, yes, more = '') => { if (!yes) bad++; console.log(yes ? 'ok    ' : 'FAILED', name, yes ? '' : JSON.stringify(more)); };
const FLOORS = [...Array(12)].map((_, i) => ({id: {1: '02', 2: 'sky'}[i] || 'none', floor: i})); // only these two are built
(async () => {
  const D = await duo(SITE, {at: '02/'}), {A, B} = D, press = (p, w) => p.evaluate(w => { const b = [...document.querySelectorAll('#menu button')].find(b => !b.hidden && b.offsetParent && b.textContent.trim().startsWith(w)); if (!b) throw Error('no button ' + w); b.click(); }, w), wait = (p, c, s = 60) => p.waitForFunction(c, null, {timeout: s * 1000, polling: 100});
  const open = async (p, floor) => { await p.addInitScript(f => { window.desktop = {quit() {}, levels: [], floors: f}; }, FLOORS); await p.load(D.url.replace('02/', floor + '/')); await p.keyboard.press('KeyG'); await sleep(0.4); await press(p, 'Play as two'); await sleep(0.3); }, code = async p => { await press(p, 'Invite a friend'); await p.waitForSelector('#menu .link'); return p.inputValue('#menu .link'); };
  try {
    await open(A, '02'); const one = await code(A); ok('six letters and numbers', /^[A-Z2-9]{6}$/.test(one), one);
    await open(B, '02'); await B.evaluate(c => { const L = 'abcdefghjkmnpqrstuvwxyz23456789', real = crypto.getRandomValues.bind(crypto); let n = 0; crypto.getRandomValues = a => { if (a.length === 5 && !n++) { a.set([...c.toLowerCase().slice(1)].map(x => L.indexOf(x))); return a; } return real(a); }; }, one); // the first draw is the code A has already
    const two_ = await code(B); ok('a code in use is drawn again', /^[A-Z2-9]{6}$/.test(two_) && two_ !== one, [one, two_]);
    await open(B, 'sky'); await press(B, 'Join a friend'); await B.fill('#menu .code', one.slice(0, 5)); await press(B, 'Join'); ok('too short: it says so', /six letters and numbers/.test(await B.textContent('#menu .view[data-view=card]')));
    await B.fill('#menu .code', one.toLowerCase()); await press(B, 'Join'); await wait(B, `location.pathname.includes('/02/') && window.coop?.on && !menu.mode`, 120); await wait(A, 'coop.on && !menu.mode'); ok('typed on another floor, small letters: they are together', await A.evaluate('coop.mode') === 'online' && await B.evaluate('coop.mode') === 'online');
  } catch (e) { ok('the whole way', false, e.stack.slice(0, 600)); for (const p of [A, B]) console.log(await p.evaluate(`[location.pathname, menu.mode, coop.mode, document.querySelector('#menu .view[data-view=card]').textContent].join(' | ')`).catch(e => e.message)); }
  ok('no errors', !D.bad.length, D.bad.slice(0, 3)); console.log(bad ? `${bad} FAILED` : 'SIX IS ENOUGH'); await D.close(); process.exit(bad ? 1 : 0);
})();
