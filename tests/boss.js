// Can a level's boss be beaten?   node tests/boss.js build/NN [slow=0.25] [simple=1] [log=1]
// Runs the test player of tests/bosses/NN.js in the rules, without a picture, against every part of the fight. slow: how late it reacts, in seconds. simple=1: as on a phone, the player only moves and Sella shoots by herself (assist in controls/controls.js).
// A player file sets FIGHTS = [[name, slow => ({t, gate, taken, hurtBy, log})], ...]. It shoots with shootAt(key) and calls byItself() before every step.
'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path'), [, , DIR, ...rest] = process.argv, O = Object.fromEntries(rest.map(a => a.split('='))), read = f => fs.readFileSync(path.join(DIR, f), 'utf8');
const rules = [...read('index.html').matchAll(/<script src="(rules\/[\w-]+\.js)"/g)].map(m => read(m[1])).join('\n'), controls = read('controls/controls.js'), assist = controls.slice(controls.indexOf('const assist = (() => {'), controls.indexOf('/* assist: end */'));
const g = {console, Math, Date, matchMedia: () => ({matches: true}), setTimeout: () => 0, performance, navigator: {}, localStorage: {getItem: () => null, setItem() {}, removeItem() {}}, document: {addEventListener() {}}, addEventListener() {}, panel() {}, won() {}, throughPortal() {}, keyName: k => k}; g.window = g.globalThis = g; vm.createContext(g);
const player = path.join(__dirname, 'bosses', path.basename(path.resolve(DIR)) + '.js');
vm.runInContext(`${rules}\nlet FIGHTS = [];\n${assist}\nconst SIMPLE = ${!!+O.simple}, shootAt = key => SIMPLE || press(key); let steps9 = 0; const byItself = () => { if (!SIMPLE) return; assist.ease(true, true); if (steps9++ % 2 === 0) assist.shoot(); };\nreset(); state = 'play';\n${fs.readFileSync(player, 'utf8')}\nwindow.fights = FIGHTS;`, g);
let bad = 0; for (const [name, play] of g.fights) { const r = play(+(O.slow || 0)); if (!r.gate) bad++; console.log(r.gate ? 'beaten' : 'NOT BEATEN', name, `${r.t} s, hearts lost ${r.taken}`, JSON.stringify(r.hurtBy)); if (O.log) console.log('   ' + r.log.map(e => e.join(':')).join(' ')); }
process.exit(bad ? 1 : 0);
