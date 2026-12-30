// Takes the tape again from the evening on, with a night one can see: node tools/night.js [seeds], then python3 -I tools/tape.py. Everything before second FROM stays key for key. Needs a tape in tools/tape.json (record.js makes the whole one).
'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path'), root = path.join(__dirname, '..'), rd = f => fs.readFileSync(path.join(root, f), 'utf8');
const g = {console, Date, matchMedia: () => ({matches: false}), setTimeout: () => 0, performance, navigator: {}, localStorage: {getItem: () => null, setItem() {}, removeItem() {}}, document: {addEventListener() {}, hidden: false}, addEventListener() {}, panel() {}, won() {}, throughPortal() {}, keyName: k => k, requestAnimationFrame() {}};
g.window = g.globalThis = g; g.TALK = process.env.TALK; vm.createContext(g);
vm.runInContext(['rules/all-1.js', 'coop/names.js', 'coop/two.js', 'coop/state.js', 'tape/run.js', 'tools/director.js'].map(rd).join('\n;\n') + '\n;soundOn = false; TAPE.run(() => reset()); state = "ready";', g, {filename: 'rules.js'});
const file = path.join(root, 'tools/tape.json'), from = process.env.FROM_TAPE || file, all = JSON.parse(fs.readFileSync(from, 'utf8'));
const seeds = (process.argv[2] || '1,2,3,4,5,6').split(',').map(Number); let best = null;
for (const seed of seeds) { const r = g.nightAgain(all.day, seed); console.log('seed', seed, r.good, r.note); if (r.good && (!best || r.score > best.score)) best = r; }
if (!best) { console.log('none was good'); process.exit(1); }
const {steps, keys, at, marks} = best; console.log('taken: seed', best.seed, (steps / 120).toFixed(1) + ' s, exact', best.exact, marks.map(([s, n]) => n + ' ' + (s / 120).toFixed(2)).join(', ')); all.day = {...all.day, steps, keys, at, marks}; fs.writeFileSync(process.env.OUT || file, JSON.stringify(all));
