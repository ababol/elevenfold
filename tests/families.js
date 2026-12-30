// Who sleeps where, and who has children, over whole games of the computer player.   node tests/families.js build/NN [games=8] [at once=4]
// Checks: a child only comes from a woman and a man, both grown, who slept in the same house; the hearts are seen the night before; no sign stands over a house where nobody sleeps.
'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path'), {fork} = require('child_process'), [, , DIR, ...rest] = process.argv, O = {games: 8, 'at once': 4, from: 1, army: 1, eye: 1, V: 0, skill: 0.5, minutes: 30, tune: ''};
for (const a of rest) { const e = a.indexOf('='), v = a.slice(e + 1); O[a.slice(0, e)] = v === '' || isNaN(v) ? v : +v; }
const WATCH = `
var F = {nights: 0, slept: 0, born: 0, hearts: 0, empty: 0, wrong: 0, late: 0, most: 0}, kids = () => folk.filter(f => f.job === 'baby' && f.age === 0), grow0 = growUp, step0 = stepFolk;
const fits = b => b.who.length > 1 && (l => l.length === 2 && l[0].look % 2 !== l[1].look % 2 && l.every(f => f.inside && (f.job === 'farmer' || f.job === 'builder')))(b.who.filter(f => f.love));
let seen = null, any = false, loved = false;
growUp = () => { F.nights++; const before = new Set(kids()), b = typeof beds === 'function' ? beds().find(b => b.love) : null, ok = !b || fits(b); grow0(); const n = kids().filter(f => !before.has(f)); F.born += n.length; if (n.length > 1 || n.length && (!b || !ok || n[0].x !== b.x)) F.wrong++; if (n.length && seen !== n[0].x) F.late++; F.slept += any; F.hearts += loved; any = loved = false; seen = null; F.most = Math.max(F.most, people()); };
stepFolk = dt => { step0(dt); if (typeof beds !== 'function') { any ||= folk.some(f => f.inside); return; } for (const b of beds()) { any = true; if (!b.who.length || b.who.some(f => !f.inside || Math.abs(f.x - b.x) > 12)) F.empty++; if (b.love) { loved = true; seen = b.x; if (!fits(b)) F.wrong++; } } };`;
if (process.send) {
  const page = fs.readFileSync(path.join(DIR, 'index.html'), 'utf8'), rules = [...page.matchAll(/<script src="(rules\/[\w-]+\.js)"/g)].map(m => fs.readFileSync(path.join(DIR, m[1]), 'utf8')).join('\n');
  for (let i = O.from; i <= O.games; i += O['at once']) {
    let s = i * 7919; const M = {}; for (const k of Object.getOwnPropertyNames(Math)) M[k] = Math[k]; M.random = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const g = {console, Math: M, Date, matchMedia: () => ({matches: true}), setTimeout: () => 0, performance, O, navigator: {}, localStorage: {getItem: () => null, setItem() {}, removeItem() {}}, document: {addEventListener() {}}, addEventListener() {}, panel() {}, won() {}, throughPortal() {}, keyName: k => k}; g.window = g.globalThis = g; vm.createContext(g);
    vm.runInContext(rules + '\n' + fs.readFileSync(path.join(__dirname, 'brain.js'), 'utf8') + WATCH, g); const said = g.game(); process.send({said, F: {...g.F}});
  }
  process.disconnect();
} else {
  const all = {}, says = [], jobs = Array.from({length: Math.min(O.games, O['at once'])}, (_, i) => fork(__filename, [DIR, ...rest, 'from=' + (i + 1)]).on('message', ({said, F}) => { says.push(said); for (const k in F) all[k] = k === 'most' ? Math.max(all[k] || 0, F[k]) : (all[k] || 0) + F[k]; }));
  Promise.all(jobs.map(j => new Promise(r => j.on('exit', r)))).then(codes => {
    const bad = codes.some(c => c) || says.length < O.games || all.empty || all.wrong || all.late;
    console.log(`${path.basename(DIR)}: ${says.length} games, ${says.filter(l => / WON /.test(' ' + l + ' ')).length} won, ${all.nights} nights, somebody slept at home in ${all.slept}, hearts in ${all.hearts}, ${all.born} born; signs over empty houses ${all.empty}, wrong parents ${all.wrong}, born without hearts ${all.late}. ${bad ? 'WRONG' : 'All right'}`); process.exit(bad ? 1 : 0);
  });
}
