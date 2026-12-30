// Records the tape: a computer plays Sella with nothing but her keys, in the real rules. node tools/record.js [chapter ...] [V=1]. Writes tools/tape.json (packed later by tools/tape.py)
'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path'), root = path.join(__dirname, '..'), rd = f => fs.readFileSync(path.join(root, f), 'utf8');
const g = {console, Date, matchMedia: () => ({matches: false}), setTimeout: () => 0, performance, navigator: {}, localStorage: {getItem: () => null, setItem() {}, removeItem() {}}, document: {addEventListener() {}, hidden: false}, addEventListener() {}, panel() {}, won() {}, throughPortal() {}, keyName: k => k, requestAnimationFrame() {}};
g.window = g.globalThis = g; vm.createContext(g);
vm.runInContext(['rules/all-1.js', 'coop/names.js', 'coop/two.js', 'coop/state.js', 'tape/run.js', 'tools/director.js'].map(rd).join('\n;\n'), g, {filename: 'rules.js'});
const args = process.argv.slice(2), only = args.filter(a => !a.includes('=')), V = args.includes('V=1');
const out = g.record(only, V); fs.writeFileSync('/tmp/m1b/log.txt', g.logs || ''); const file = path.join(root, 'tools/tape.json');
let all = {}; try { all = JSON.parse(fs.readFileSync(file, 'utf8')); } catch {}
Object.assign(all, out); fs.writeFileSync(file, JSON.stringify(all));
for (const [k, c] of Object.entries(out)) console.log(k, (c.steps / 120).toFixed(1) + ' s', 'keys', c.keys.length, 'key pictures', c.at.length, Math.round(JSON.stringify(c).length / 1024) + ' KB', 'exact', c.exact);
