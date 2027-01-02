#!/usr/bin/env node
// Puts one level together: core/ first, then levels/NN/ on top, into build/NN. That folder is the whole game of that level and can be served as it is.
//   node tools/build.js 01 [02 ...] | all  [--out DIR] [--copy]     --copy: real copies instead of links, which publishing asks for. --two: the title screen offers "Play as two"; without it player two's files stay out
//   "Next floor" after a won game leads to the page of the level above ("page" in its level.json). --site: to ../NN/ instead, for all levels side by side on one site. --alone: no such button
//   --online: for our own site on Vercel, with server/saves/ beside the game: saved games reach other devices by a personal link, and there is one leaderboard for everybody
//   Every level knows the musicians who are free when you come to it (those of the floors below), for the music hall. With --band, or "band": true in level.json, it knows all of the Twelve. people/band.glb and view/mates.js, made from levels/*/people/mate.glb and levels/*/view/mate.js (loadBand() in core/view/people.js)
//   --scores https://...: for the Mac and iPhone apps. Nothing but the leaderboard is online, at the service with this address
//   version.json: the version of the game, a number we choose. The level with the leaderboard also knows it, and which commit it was built from ("+": with changes that were not committed), so that every score says what it was played on
//   A build with --two, --site or --alone also has the icon for a phone's home screen (core/home/)
// The order of the floors is TOWER in core/rules/data.js. The next page, the musicians and the songs a build brings along follow from it, and {floor} or {Floor} in the "title" and "search" of level.json becomes the floor's name. "all" builds the levels of the tower; one that was taken out can still be built by its name.
//   level.json, where a level needs it: "number" when its folder isn't called by it (levels/sky), "mate": the folder whose musician waits here
// A level never replaces a file of the core: if both have the same path, the build stops. "without" in level.json: files of the core this level never loads, such as ["models/hall-*"].
'use strict';
const {execFileSync} = require('child_process'), {createHash} = require('crypto'), fs = require('fs'), path = require('path'), names = require('./names.js'), root = path.join(__dirname, '..');
const args = process.argv.slice(2).filter(a => !['--copy', '--two', '--site', '--alone', '--online', '--band'].includes(a)), COPY = process.argv.includes('--copy'), TWO = process.argv.includes('--two'), SITE = process.argv.includes('--site'), ONLINE = process.argv.includes('--online'), ALONE = process.argv.includes('--alone'), BAND = process.argv.includes('--band'), SCORES = (i => i < 0 ? '' : args.splice(i, 2)[1])(args.indexOf('--scores')), o = args.indexOf('--out'), out = o < 0 ? path.join(root, 'build') : path.resolve(args.splice(o, 2)[1]);
const files = dir => fs.readdirSync(dir, {recursive: true, withFileTypes: true}).filter(f => f.isFile() && f.name !== '.DS_Store').map(f => path.relative(dir, path.join(f.parentPath ?? f.path, f.name)));
const NOT = new Set(['level.json', 'README.md']), ONLY_TWO = ['people/aviator.glb', 'people/aviator/*'], MOST = 512, // files only a game for two asks for; the most files a private page on claude.ai holds
  WEB = TWO || SITE || ALONE || ONLINE, ONLY_WEB = ['home/*', 'speedtest.js'], // the speed test (?speed); the icon on a phone's home screen: only where the game has its own address, because a private page has no room for it
  HOME = WEB ? ['<link rel="icon" type="image/png" sizes="32x32" href="home/icon-32.png">', '<link rel="icon" type="image/png" sizes="192x192" href="home/icon-192.png">', '<link rel="apple-touch-icon" sizes="180x180" href="home/icon-180.png">', '<link rel="manifest" href="home/app.webmanifest">'] : ['<link rel="icon" href="icons/fire.png">'],
  core = path.join(root, 'core'), coreFiles = files(core);

if (SCORES && !/^https:\/\/[\w.-]+\/[\w/-]+$/.test(SCORES)) throw Error(`--scores: "${SCORES}" is not an https address`);
const VERSION = JSON.parse(fs.readFileSync(path.join(root, 'version.json'), 'utf8')).version; if (!/^\d+(\.\d+)*$/.test(VERSION)) throw Error(`version.json: "${VERSION}" is not a version such as 0.1`);
const git = (...ask) => execFileSync('git', ask, {cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore']}).trim(); let MADE = null; try { MADE = git('log', '-1', '--format=%cs %h', '--abbrev=7') + (git('status', '--porcelain') ? '+' : ''); } catch {} // null: this folder is no git repository
const SAYS = `Version ${VERSION}${process.env.BUILD ? `, build ${process.env.BUILD}` : MADE ? `, ${MADE.split(' ')[1]}` : ''}`; // at the bottom of the title screen. BUILD=12: the number of a program for Mac or Windows; without it the commit

// Too many files for a private page: the scripts of the rules that follow each other in index.html become one file, and those of coop/ and elf/ a second one. They share their names anyway, so nothing changes for them.
function join(to, page, text) {
  let saved = 0, n = 0; const joined = page.replace(/(?:<script src="rules\/[\w-]+\.js"><\/script>\n){2,}|(?:<script src="(?:coop|elf)\/[\w-]+\.js"><\/script>\n){2,}/g, run => {
    const list = [...run.matchAll(/src="([^"]+)"/g)].map(m => m[1]), one = `rules/all-${++n}.js`; fs.writeFileSync(path.join(to, one), list.map(f => `// ${f}\n${text(f)}`).join('\n')); for (const f of list) fs.rmSync(path.join(to, f)); saved += list.length - 1; return `<script src="${one}"></script>\n`; });
  fs.writeFileSync(path.join(to, 'index.html'), joined); return saved;
}
// Still too many: the licence texts of the programs and the font we use become one file, LICENSES.txt.
function licences(to) {
  const list = files(to).filter(f => /LICENSE\.txt$/.test(f)).sort(); if (list.length < 2) return 0;
  fs.writeFileSync(path.join(to, 'LICENSES.txt'), list.map(f => `${f}\n\n${fs.readFileSync(path.join(to, f), 'utf8')}`).join('\n\n')); for (const f of list) fs.rmSync(path.join(to, f)); return list.length - 1;
}
// Still too many: the drawing engine for WebGPU moves into view/screen.js, which every level loads anyway.
function engine(to) {
  const at = f => path.join(to, f), bare = f => fs.readFileSync(at(f), 'utf8').replace(/^import .*\n/gm, '').replace(/^export (?=async function|function|const|let|class)/gm, ''), code = ['gpu/glsl.js', 'gpu/gpu.js'].map(bare); if (code.some(t => /^(import|export)\b/m.test(t))) throw Error('gpu/: something of it can\'t move into view/screen.js');
  fs.appendFileSync(at('view/screen.js'), `\n// gpu/glsl.js and gpu/gpu.js, put here by tools/build.js\nexport const openGpu = (() => {\nconst translate = (() => {\n${code[0]}\nreturn translate;\n})();\n${code[1]}\nreturn openGpu;\n})();\n`);
  const view = fs.readFileSync(at('view/view.js'), 'utf8'), now = view.replace("from '../gpu/gpu.js'", "from './screen.js'"); if (now === view) throw Error('view/view.js no longer loads gpu/gpu.js'); fs.rmSync(at('view/view.js')); fs.writeFileSync(at('view/view.js'), now); fs.rmSync(at('gpu'), {recursive: true}); return 2;
}
// The order of the floors, as the rules have it, and the folder of each level.
const {TOWER, placeOf, mateOf, floorName} = new Function(`${fs.readFileSync(path.join(core, 'rules/data.js'), 'utf8')}\n${/^const floorName = .*$/m.exec(fs.readFileSync(path.join(core, 'rules/march.js'), 'utf8'))[0]}\nreturn {TOWER, placeOf, mateOf, floorName};`)();
const infoOf = dir => JSON.parse(fs.readFileSync(path.join(root, 'levels', dir, 'level.json'), 'utf8')), FOLDER = {}; for (const d of fs.readdirSync(path.join(root, 'levels'))) if (fs.existsSync(path.join(root, 'levels', d, 'level.json'))) FOLDER[infoOf(d).number || +d] = d;
// These musicians (whose numbers `wanted` says yes to), in one file each for their models and their playing. They are too many files otherwise.
function band(to, wanted) {
  const at = {}, models = [], code = []; let size = 0;
  for (const n of fs.readdirSync(path.join(root, 'levels')).filter(d => /^\d\d$/.test(d) && wanted(+d)).sort()) {
    const [glb, js] = ['people/mate.glb', 'view/mate.js'].map(f => path.join(root, 'levels', n, f)); if (!fs.existsSync(glb) || !fs.existsSync(js)) continue;
    const model = fs.readFileSync(glb), text = fs.readFileSync(js, 'utf8'); if (/^\s*import\b/m.test(text)) throw Error(`levels/${n}/view/mate.js imports something: the band can't take it along`);
    at[+n] = [size, model.length]; models.push(model); size += model.length; const all = [...text.matchAll(/^export (?:function|const|let) (\w+)/gm)].map(m => m[1]); code.push(`${+n}: (() => {\n${text.replace(/^export /gm, '')}\nreturn {${all.join(', ')}};\n})()`);
  }
  fs.writeFileSync(path.join(to, 'people/band.glb'), Buffer.concat(models)); fs.writeFileSync(path.join(to, 'view/mates.js'), `// Made by tools/build.js from levels/*/view/mate.js. AT: where each model lies in people/band.glb, [from, how long]\nexport const AT = ${JSON.stringify(at)};\nexport const MATES = {\n${code.join(',\n')}\n};\n`);
}
// "guest": "12" in level.json: the dragon of that level flies through this one's opening shot. How it is loaded, bent and moved goes along in view/mates.js, because a page is short of files. Its model: levels/01/opening/dragon.glb (tools/pack-dragon.js)
function guest(to, from) {
  const text = f => fs.readFileSync(path.join(root, 'levels', from, 'view', f), 'utf8').replace(/^import .*\n/gm, '').replace(/^export (?=async function|function|const|let)/gm, ''), at = path.join(to, 'view/mates.js');
  const bare = fs.readFileSync(at, 'utf8'); for (const f of ['glb.js', 'art.js', 'dragon-tells.js', 'dragon.js']) if (/^(import|export)\b/m.test(text(f))) throw Error(`levels/${from}/view/${f}: the opening of level 1 can't take it along`);
  fs.writeFileSync(at, `import * as T from 'three';\nimport {GLTFLoader} from '../vendor/GLTFLoader.js';\nimport {MeshoptDecoder} from '../vendor/meshopt_decoder.module.js';\nimport {M, lighten, figure} from './models.js';\nimport {KINDS} from './mat.js';\nimport {ownLamp} from './own-lamps.js';\nimport {flat} from './flat.js';\nimport {X, Y, S} from './kit.js';\n${bare}// The dragon of level ${from}, made from its view/glb.js, art.js, dragon-tells.js and dragon.js\nexport const DRAGON = (() => {\nconst loadGlb = (() => {\n${text('glb.js')}\nreturn loadGlb;\n})();\nconst makeWake = () => ({spine() {}, fold() {}, leg() {}, details() {}}); // it doesn't sleep here\nconst FILES = (() => {\n${text('art.js')}\nreturn FILES;\n})();\nconst {createTells, createSpine} = (() => {\n${text('dragon-tells.js')}\nreturn {createTells, createSpine};\n})();\n${text('dragon.js')}\nreturn {loadGlb, dragon, poseDragon, dusk};\n})();\n`);
}
// The scripts of the rules share their names. A level that declares a function of the core once more replaces it everywhere, without a word: on 28 December 2026 the new boss of level 9 had its own strike(), and no monster there could hurt anybody any more. Only the boss (rules/boss.js) is meant to be replaced; whoever means to wrap one writes `const was = name; name = ...`.
const SHARED = new Map(coreFiles.filter(f => /^rules\/[\w-]+\.js$/.test(f) && f !== 'rules/boss.js').flatMap(f => [...fs.readFileSync(path.join(core, f), 'utf8').matchAll(/^(?:async )?function\*? (\w+)/gm)].map(m => [m[1], path.basename(f)])));
function build(n) {
  const info = infoOf(n), N = info.number || +n, place = placeOf(N), ALL = BAND || !!info.band, after = FOLDER[TOWER[place]], last = !after, first = FOLDER[TOWER[0]], way = !last ? '' : ALONE ? '' : SITE ? `../${first}/` : infoOf(first).page || '' /* the way home from paradise */, next = last || ALONE ? '' : SITE ? `../${after}/` : infoOf(after).page || '', own = path.join(root, 'levels', n), ownFiles = files(own).filter(f => !NOT.has(f)), to = path.join(out, n);
  const floor = TOWER.includes(N) ? floorName(N) : '', named = t => t.replace(/\{(f|F)loor\}/g, (all, f) => { if (!floor) throw Error(`level ${n} is not in the tower: its level.json can't name a floor`); return f === 'F' ? floor[0].toUpperCase() + floor.slice(1) : floor; }), met = new Set(floor ? TOWER.slice(0, place - 1).map(mateOf) : Array.from({length: place - 1}, (_, i) => i + 1)); // met: the musicians of the floors below
  const both = ownFiles.filter(f => coreFiles.includes(f)); if (both.length) throw Error(`level ${n} has files that belong to the core: ${both.join(', ')}`);
  for (const f of [...info.rules, ...info.late]) for (const [, name] of fs.readFileSync(path.join(own, f), 'utf8').matchAll(/^ {0,2}(?:async )?function\*? (\w+)/gm)) if (SHARED.has(name)) throw Error(`level ${n}: ${f} has its own function ${name}(), which would take the place of the one in core/rules/${SHARED.get(name)}. Give it another name`);
  for (const f of [...info.styles, ...info.rules, ...info.late]) if (!ownFiles.includes(f)) throw Error(`level ${n}: level.json names ${f}, which is not there`);
  const lines = (list, tag) => list.map(f => tag(f) + '\n').join(''), script = f => `<script src="${f}"></script>`;
  const fill = {version: SAYS, title: named(info.title), search: named(info.search), loading: info.loading, next, home: HOME.join('\n') + '\n', styles: lines(info.styles, f => `<link rel="stylesheet" href="${f}">`), rules: lines(info.rules, script), late: lines(info.late, script)};
  const page = fs.readFileSync(path.join(core, 'index.html'), 'utf8').replace(/\{\{(\w+)\}\}/g, (all, k) => { if (fill[k] === undefined) throw Error(`level ${n}: level.json has no "${k}"`); return fill[k]; });
  fs.rmSync(to, {recursive: true, force: true});
  const put = (from, f) => { const p = path.join(to, f); fs.mkdirSync(path.dirname(p), {recursive: true}); try { if (COPY) throw 0; fs.linkSync(path.join(from, f), p); } catch { fs.copyFileSync(path.join(from, f), p); } }; // a link where the disk allows it: 100 MB of models are not copied for every level
  const evening = SITE && place === 1 ? [11, 12] : []; // the whole band at the fire once the castle is won (band.atHome() in rules/band.js). A private page has no room for its songs
  const two = i => String(i).padStart(2, '0'), songs = [place === 1 ? 'menu' : `band-${two(place - 1)}`, `band-${two(place)}`, `freed-${two(place)}`, ...evening.map(i => `band-${i}`)]; // the menu song with the band as it is on this level, before and after its musician is free (rules/band.js)
  const left = new Set([...coreFiles.filter(f => /^music\/(menu|band-\d\d|freed-\d\d)\.mp3$/.test(f) && !songs.includes(f.slice(6, -4))), ...info.without || [], ...TWO ? [] : ONLY_TWO, ...WEB ? [] : ONLY_WEB, ...ONLINE || SCORES || last ? [] : ['board.js'] /* the leaderboard: on the title screen only where it is everybody's */].flatMap(w => { const hit = coreFiles.filter(f => w.endsWith('*') ? f.startsWith(w.slice(0, -1)) : f === w); if (!hit.length) throw Error(`level ${n}: "without" names ${w}, which is not in the core`); return hit; })), shared = coreFiles.filter(f => !left.has(f));
  for (const f of shared) if (f !== 'index.html') put(core, f); for (const f of ownFiles) put(own, f); if (info.mate) for (const f of ['people/mate.glb', 'view/mate.js']) put(path.join(root, 'levels', info.mate), f);
  fs.writeFileSync(path.join(to, 'index.html'), page);
  const text = f => fs.readFileSync(path.join(to, f), 'utf8'), rules = [...page.matchAll(/<script src="(rules\/[\w-]+\.js)"/g)].map(m => text(m[1])), version = createHash('sha256').update([n, ...rules, ...['two', 'state', 'sync', 'play', 'line'].map(f => text(`coop/${f}.js`)), text('controls/controls.js')].join('\n')).digest('hex').slice(0, 12); // two players must have the very same rules
  fs.writeFileSync(path.join(to, 'coop/names.js'), `// Made by tools/build.js: what the rules of this level hold\nconst NAMES = ${JSON.stringify({...names(rules), build: version, offered: TWO, online: ONLINE, ...SCORES && !ONLINE ? {scores: SCORES} : {}, band: ALL || place > 1, ...evening.length ? {evening} : {}, ...SITE ? {ground: `../${first}/`} : {}, ...last ? {version: VERSION, made: MADE, home: way} : {}})};\n`);
  if (ALL || place > 1) band(to, m => ALL || met.has(m)); if (info.guest) guest(to, info.guest);
  if (ONLINE) { const service = path.join(root, 'server/saves'); for (const f of files(service)) if (f !== 'README.md') put(service, f); }
  let all = files(to).length; if (all > MOST) all -= join(to, page, text); if (all > MOST) all -= licences(to); if (all > MOST && COPY) all -= engine(to); console.log(`level ${n}: ${shared.length} shared files, ${ownFiles.length} of its own, in ${path.relative(process.cwd(), to)}${all > MOST ? `\n  TOO MANY for a private page: ${all} files, it holds ${MOST}` : ''}`);
}
const list = args[0] === 'all' ? TOWER.map(n => FOLDER[n]) : args;
if (!list.length) { console.error('which level? node tools/build.js 01, or all'); process.exit(1); }
list.forEach(build);
