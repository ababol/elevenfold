// The computer player plays whole games of a level, several at the same time, and says how many it won.   node tests/games.js build/NN [games=12] [at once=4] [option=value ...]
// army=0: it hires no soldiers. eye=0: it never uses the Eye at night. riders=2: it keeps two mounted knights. tune="NIGHT.more=2": tries other numbers. V=1: a line for each day. What it does is in brain.js; it counts a hit on the boss every six seconds, so the boss's own fight needs its own test.
'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path'), {fork} = require('child_process'), [, , DIR, ...rest] = process.argv, O = {games: 12, 'at once': 4, from: 1, army: 1, eye: 1, V: 0, skill: 0.5, minutes: 30, tune: ''};
for (const a of rest) { const e = a.indexOf('='), v = a.slice(e + 1); O[a.slice(0, e)] = v === '' || isNaN(v) ? v : +v; }
if (process.send) {
  const page = fs.readFileSync(path.join(DIR, 'index.html'), 'utf8'), rules = [...page.matchAll(/<script src="(rules\/[\w-]+\.js)"/g)].map(m => fs.readFileSync(path.join(DIR, m[1]), 'utf8')).join('\n');
  for (let i = O.from; i <= O.games; i += O['at once']) {
    let s = i * 7919; const M = {}; for (const k of Object.getOwnPropertyNames(Math)) M[k] = Math[k]; M.random = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const g = {console, Math: M, Date, matchMedia: () => ({matches: true}), setTimeout: () => 0, performance, O, navigator: {}, localStorage: {getItem: () => null, setItem() {}, removeItem() {}}, document: {addEventListener() {}}, addEventListener() {}, panel() {}, won() {}, throughPortal() {}, keyName: k => k}; g.window = g.globalThis = g; vm.createContext(g);
    vm.runInContext(rules + '\n' + fs.readFileSync(path.join(__dirname, 'brain.js'), 'utf8'), g); process.send(`${String(i).padStart(3)} ${g.game()}`);
  }
  process.disconnect();
} else {
  const lines = [], jobs = Array.from({length: Math.min(O.games, O['at once'])}, (_, i) => fork(__filename, [DIR, ...rest, 'from=' + (i + 1)]).on('message', m => { lines.push(m); console.log(m); }));
  Promise.all(jobs.map(j => new Promise(r => j.on('exit', r)))).then(codes => { const won = lines.filter(l => / WON /.test(l)), times = won.map(l => +l.match(/([\d.]+) min/)[1]).sort((a, b) => a - b); console.log(`won ${won.length} of ${O.games}${won.length ? `, ${times[0]} to ${times.at(-1)} min, half of them within ${times[times.length >> 1]}` : ''}`); process.exit(codes.some(c => c) || lines.length < O.games ? 1 : 0); });
}
