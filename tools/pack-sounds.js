#!/usr/bin/env node
// Puts single sound files into the all.mp3 beside them and writes down in sounds.json ("pack") where each one begins and how long it is. The single files are removed.
// A private page on claude.ai holds 512 files at most, so sounds don't come one by one.
//   node tools/pack-sounds.js core/sounds elite-roar-1.mp3 [...]     no names: every single file that sounds.json lists
'use strict';
const fs = require('fs'), path = require('path');
const [dir, ...names] = process.argv.slice(2); if (!dir) { console.error('which folder? node tools/pack-sounds.js core/sounds'); process.exit(1); }
const at = f => path.join(dir, f), text = fs.readFileSync(at('sounds.json'), 'utf8'), {sounds, pack} = JSON.parse(text);
const listed = [...new Set(Object.values(sounds).flatMap(s => s.files))], add = names.length ? names : listed.filter(f => !pack[f]);
for (const f of add) { if (pack[f]) throw Error(`${f} is in all.mp3 already`); if (!listed.includes(f)) throw Error(`sounds.json has no sound with the file ${f}`); }
let end = fs.statSync(at('all.mp3')).size; const parts = add.map(f => { const data = fs.readFileSync(at(f)); pack[f] = [end, data.length]; end += data.length; return data; });
const line = /^( *"pack": )\{[^\n]*\}(,?)$/m; if (!line.test(text)) throw Error('sounds.json: "pack" has to be on one line');
const packed = text.replace(line, (all, before, after) => before + '{' + Object.entries(pack).map(([f, where]) => `${JSON.stringify(f)}: [${where.join(', ')}]`).join(', ') + '}' + after);
JSON.parse(packed); fs.writeFileSync(at('all.new'), Buffer.concat([fs.readFileSync(at('all.mp3')), ...parts])); fs.renameSync(at('all.new'), at('all.mp3')); // a new file: builds may hold a link to the old one
fs.writeFileSync(at('sounds.json'), packed); add.forEach(f => fs.unlinkSync(at(f)));
console.log(`${add.length} sounds put into ${at('all.mp3')}, which now has ${Object.keys(pack).length}`);
