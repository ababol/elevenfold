// Two homes without a direct way: the game goes over the backup route alone, with keys from an address like server/relay/. Both must play, and a new key must be fetched before the old one ends.   node tests/relay-two.js build/01     (a build with --two)
// Needs `peer` (tests/duo.js) and `node-turn` (TURN=folder of it), a TURN server on this computer. RELAY=https://... tries a real address instead.
'use strict';
const http = require('http'), {duo, sleep} = require('./duo.js'), DIR = process.argv[2]; let bad = 0, asked = 0; const ok = (name, yes, more = '') => { if (!yes) bad++; console.log(yes ? 'ok    ' : 'FAILED', name, yes ? '' : JSON.stringify(more)); };
(async () => {
  let relay = process.env.RELAY; if (!relay) {
    const Turn = require(process.env.TURN || 'node-turn'), port = 34780 + Math.random() * 900 | 0; new Turn({authMech: 'long-term', credentials: {two: 'secret'}, realm: 'elevenfold', listeningIps: ['127.0.0.1'], relayIps: ['127.0.0.1'], listeningPort: port, debugLevel: 'OFF'}).start();
    const s = http.createServer((q, r) => { asked++; r.writeHead(200, {'content-type': 'application/json', 'access-control-allow-origin': '*'}); r.end(JSON.stringify({iceServers: [{urls: [`turn:127.0.0.1:${port}?transport=udp`], username: 'two', credential: 'secret'}], lasts: 10})); }).listen(0, '127.0.0.1'); await new Promise(d => s.once('listening', d)); relay = `http://127.0.0.1:${s.address().port}/ice`;
  }
  const {A, B, bad: errors, invite, join, close} = await duo(DIR, {servers: {relay, only: 'relay'}}); await invite(); await join().catch(e => console.log(String(e).slice(0, 300))); await sleep(4);
  const both = c => Promise.all([A.evaluate(c), B.evaluate(c)]), road = await both('coop.line?.road()'); ok('both are in the same game', (await both('coop.mode')).every(m => m === 'online'), await both('[coop.mode, document.querySelector("#menu .view[data-view=card]")?.textContent.slice(0, 200)]')); ok('over the backup route', road.every(r => r?.relayed), road); console.log('       the way there and back:', road.map(r => r && r.ms + ' ms').join(', '));
  const t = await both('coop.sync?.tick'); await B.evaluate(() => { coop.press('KeyD'); }); await sleep(2); await B.evaluate(() => { coop.release('KeyD'); }); await sleep(1); const u = await both('coop.sync?.tick'), x = await both('two.kits[1].p.x'); ok('the game runs', u.every((v, i) => v - t[i] > 200), [t, u]); ok('a step of one is seen by the other', Math.abs(x[0] - x[1]) < 12 && Math.abs(x[0]) > 20, x);
  if (!process.env.RELAY) { const n = asked; await sleep(9); ok('new keys come before the old ones end', asked > n || n > 2, [n, asked]); }
  ok('the two worlds never differed', (await both('window.drifts || 0')).every(d => !d)); ok('no errors', !errors.length, errors); await close(); console.log(bad ? `${bad} FAILED` : 'THE BACKUP ROUTE WORKS'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e.stack.slice(0, 600)); process.exit(1); });
