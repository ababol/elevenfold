// Puts the 12 levels together as one program for Steam.
//   node tools/build.js all --copy --site --two --out /tmp/site      in the repository first
//   node pack.js SITE OUT [win|linux|mac] ELECTRON_FOLDER          OUT/ElevenFold is what Steam gets
// Every change to the game's files is a text swap that must be found exactly once; if the game changed, this stops instead of shipping something half done.
const fs = require('fs'), path = require('path'), {createHash} = require('crypto');
const [,, SITE, OUT, system = 'win', ELECTRON] = process.argv, MODS = process.env.MODS || path.join(__dirname, 'node_modules');
const files = d => fs.readdirSync(d, {recursive: true, withFileTypes: true}).filter(f => f.isFile()).map(f => path.relative(d, path.join(f.parentPath, f.name)));
const TITLE = /<title>Eleven[Ff]old, (?:(ground floor)|floor (\d+)): (.*?)<\/title>/, titled = d => TITLE.exec(fs.readFileSync(path.join(SITE, d, 'index.html'), 'utf8')), floorOf = d => { const m = titled(d); if (!m) throw Error(`${d}: no floor in its title`); return m[1] ? 0 : +m[2]; };
const LEVELS = fs.readdirSync(SITE).filter(d => fs.existsSync(path.join(SITE, d, 'index.html'))).sort((a, b) => floorOf(a) - floorOf(b)); // from the ground up, whatever the folders are called (01, 02, sky, 03, 05, ...)
if (LEVELS.length !== 12 || LEVELS.some((d, i) => floorOf(d) !== i)) throw Error(`floors: ${LEVELS.map(d => d + '=' + floorOf(d))}`);
const app = path.join(OUT, 'ElevenFold'), MAC = system === 'mac', res = MAC ? path.join(OUT, 'app') : path.join(app, 'resources', 'app'); // mac: only the game's folder, ../mac/build.sh puts the program around it
fs.rmSync(MAC ? res : app, {recursive: true, force: true}); if (!MAC) { fs.cpSync(ELECTRON, app, {recursive: true}); fs.rmSync(path.join(app, 'resources', 'default_app.asar'), {force: true}); } fs.mkdirSync(path.join(res, 'shared'), {recursive: true});
for (const f of ['main.js', 'preload.js', 'package.json']) fs.copyFileSync(path.join(__dirname, 'app', f), path.join(res, f));

const swap = (text, from, to, where) => { const n = text.split(from).length - 1; if (n !== 1) throw Error(`${where}: found ${n} times, expected once: ${from.slice(0, 80)}`); return text.replace(from, () => to); };
const FONTS = [['Nunito Sans', 'nunito-sans', [400, 700, 800]], ['Cinzel', 'cinzel', [600]]], css = [];
fs.mkdirSync(path.join(res, 'shared/fonts'), {recursive: true});
for (const [name, id, weights] of FONTS) { const from = path.join(MODS, '@fontsource', id); fs.copyFileSync(path.join(from, 'LICENSE'), path.join(res, `shared/fonts/${id}-LICENSE.txt`)); for (const w of weights) { const f = `${id}-latin-${w}-normal.woff2`; fs.copyFileSync(path.join(from, 'files', f), path.join(res, 'shared/fonts', f)); css.push(`@font-face{font-family:"${name}";src:url(${f}) format("woff2");font-weight:${w};font-display:swap}`); } }
css.push('html #menu[data-mode=title] :is(.items button,.start){text-shadow:0 0 14px #041439,0 0 5px #041439,0 2px 6px #041439}'); css.push('@media(min-aspect-ratio:6/5){html[data-title=a1] #menu[data-mode=title]:has([data-do=anew]:not([hidden])){--top:4.6vh;--gap:1.6em;--row:1.4em;font-size:clamp(21px,min(2.1vw,3.3vh),40px)}}'); css.push('.dev-open{display:none!important}#menu[data-two] [data-do=levels]{display:none}'); // two more entries reach further down over bright levels; with a saved game there are six, so the name stands higher, the letters follow the window's height and the lines are a little closer than on the web: that keeps them above the musicians at the fire. Arnaud, 30 December 2026: more room between the entries (it was 1.16em) (the scene leaves the upper 45% free: tests/title-band.js)
fs.writeFileSync(path.join(res, 'shared/fonts/fonts.css'), css.join('\n'));

// Eden New Light (level 1, exploring) and Lux in Tenebris (fight.ogg, most levels) are in as they are (Arnaud, 27 December 2026).
// STANDIN=1 node pack.js ... leaves both out, files too, and plays level 8's exploring song in their place.
const STANDIN = process.env.STANDIN === '1';
const own = n => fs.readFileSync(path.join(SITE, n, 'own.js'), 'utf8'), song = (n, part) => { const m = new RegExp(`${part}: \\{files: \\[.*?\\], volume: [\\d.]+`).exec(own(n)); if (!m) throw Error(`own.js of level ${n} has no ${part}`); return m[0]; };
const OPEN = /music\/(?:fight|explore)\.(?:ogg|mp3)$/, standIn = song('08', 'explore').replace(/^explore: /, '').replaceAll("'music/", "'music/stand-in/");
const CHANGE = {
  'index.html': (t, n) => {
    t = swap(t, '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Nunito+Sans:wght@400;700;800&family=Cinzel:wght@600&display=swap">', '<link rel="stylesheet" href="fonts/fonts.css">', n);
    t = swap(t, '<script src="rec/rec.js"></script>\n', '', n); // the recorder of the last minute is only for us
    return t.replace(/<title>.*?<\/title>/, '<title>ElevenFold</title>').replace(/<meta name="claude:search"[^>]*>\n?/, '').replace(/<link rel="manifest"[^>]*>\n?/, '');
  },
  'main.js': (t, n) => swap(t, 'jumps: JUMPS, helps: HELPS', 'jumps: [], helps: []', n + ' main.js'), // no developer menu
  'menu.js': (t, n) => { const w = n + ' menu.js';
    t = swap(t, "<span>${two.name}</span></button>` : ''}</nav>", "<span>${two.name}</span></button>` : ''}<button data-do=\"levels\">${mark}<span>Floors</span></button><button data-do=\"quit\">${mark}<span>Quit</span></button></nav>", w);
    t = swap(t, '/commands|dev|two|anew|link/', '/commands|dev|two|anew|link|levels|quit/', w);
    t = swap(t, "if (items[i].dataset.do === 'commands') show('commands');", "if (items[i].dataset.do === 'quit') desktop.quit(); else if (items[i].dataset.do === 'levels') levels(); else if (items[i].dataset.do === 'commands') show('commands');", w);
    t = swap(t, "/anew|link/.test(d) ? !items[q].hidden : true", "/anew|link/.test(d) ? !items[q].hidden : d === 'levels' ? !two?.on() : true", w); // in a game for two nobody leaves for another floor alone
    return swap(t, '  function personal() {', `  function levels() { // the floors reached so far. Leaving a level keeps its saved game
    const at = location.pathname.split('/')[1], box = api.card(\`<h2>Floors</h2><div class="row" style="flex-wrap:wrap;max-width:30em">\${desktop.levels.map(l => \`<button data-level="\${l.id}"\${l.id === at ? ' class="go"' : ''}>\${l.floor ? l.floor + '.' : 'Ground floor:'} \${l.name}</button>\`).join('')}</div><div class="row" style="margin-top:14px"><button>Back</button></div>\`, back);
    box.querySelectorAll('button').forEach(b => { b.onclick = () => { const to = b.dataset.level; if (!to || to === at) return back(); blip(900, 220, 0.12); window.save?.keep?.(true); setTimeout(() => { location.href = \`../\${to}/index.html\`; }, 150); }; });
  }
  function personal() {`, w); },
  'own.js': (t, n) => { if (!STANDIN) return t; t = t.replace(/(explore|fight): (\{files: \[\{file: 'music\/(?:fight|explore)\..*?\], volume: [\d.]+)/g, (all, part) => `${part}: ${standIn}`); t = t.replace(/song\('fight', 64, 0\.22\)/g, () => standIn + '}'); if (/music\/(fight|explore)\./.test(t) || /song\('(fight|explore)'/.test(t)) throw Error(`own.js of level ${n} still names an open song`); return t; },
};
const esbuild = require(path.join(MODS, 'esbuild')), bare = (t, f) => esbuild.transformSync(t, {loader: f.endsWith('css') ? 'css' : 'js', minifyWhitespace: true, legalComments: 'inline', charset: 'utf8', target: 'esnext'}).code; // takes out notes and spaces only, every name stays
const seen = new Map(), byHash = new Map(); let kept = 0, bytes = 0;
for (const n of LEVELS) for (const f of files(path.join(SITE, n))) {
  if (STANDIN && OPEN.test(f) || /^(home\/app\.webmanifest|speedtest\.js|rec\/)/.test(f)) continue;
  let data = fs.readFileSync(path.join(SITE, n, f)); if (CHANGE[f]) data = Buffer.from(CHANGE[f](data.toString(), n));
  if (/^rules\/(all-1|fps)\.js$/.test(f) && data.includes('const BY_DEFAULT = true, fps =')) data = Buffer.from(data.toString().replace('const BY_DEFAULT = true, fps =', 'const BY_DEFAULT = false, fps =')); // no pictures per second on the screen
  if (/\.(js|css)$/.test(f) && !/^(vendor\/|coop\/peerjs)/.test(f)) data = Buffer.from(bare(data.toString(), f)); // our notes in the code are not for players
  if (/\.(js|css|html)$/.test(f) && !/^vendor\//.test(f)) data = Buffer.from(data.toString().replaceAll('Elevenfold', 'ElevenFold')); // the name as Arnaud writes it (27 December 2026)
  if (f === 'index.html') data = Buffer.from(data.toString().replace(/(<script>)([\s\S]*?)(<\/script>)/g, (_, a, js, z) => a + bare(js, 'x.js') + z).replace(/<!--[\s\S]*?-->/g, ''));
  const h = createHash('sha1').update(data).digest('hex'); if (!seen.has(f)) { seen.set(f, h); put('shared', f, data); } else if (seen.get(f) !== h) put(n, f, data); // the same in most levels: kept once
}
function put(where, f, data) { const p = path.join(res, where, f); fs.mkdirSync(path.dirname(p), {recursive: true}); fs.writeFileSync(p, data); kept++; bytes += data.length; }
if (STANDIN) for (const e of ['ogg', 'mp3']) { const f = new RegExp(`music/stand-in/([\\w-]+\\.${e})`).exec(standIn)?.[1]; if (f) put('shared', `music/stand-in/${f}`, fs.readFileSync(path.join(SITE, '08/music', f))); }
const names = LEVELS.map(id => ({id, floor: floorOf(id), name: titled(id)[3]}));
fs.writeFileSync(path.join(res, 'levels.json'), JSON.stringify(names)); const icon = path.join(SITE, '01/home/icon-512.png'); fs.copyFileSync(icon, path.join(res, 'icon.png'));
console.log(`${LEVELS.length} levels, ${kept} files, ${Math.round(bytes / 1e6)} MB, ${STANDIN ? 'stand-in song' : 'both original songs'}`);

(async () => {
  if (MAC) return;
  if (system !== 'win') { fs.renameSync(path.join(app, 'electron'), path.join(app, 'elevenfold')); return; }
  const {load} = require(path.join(MODS, 'resedit/cjs.cjs')), R = await load(), toIco = require(path.join(MODS, 'png-to-ico')), from = path.join(app, 'electron.exe');
  const exe = R.NtExecutable.from(fs.readFileSync(from), {ignoreCert: true}), r = R.NtExecutableResource.from(exe), ico = R.Data.IconFile.from(await (toIco.default || toIco)(icon)); const {version} = require('./app/package.json'), v = version.split('.').map(Number);
  const group = R.Resource.IconGroupEntry.fromEntries(r.entries)[0]; R.Resource.IconGroupEntry.replaceIconsForResource(r.entries, group.id, group.lang, ico.icons.map(i => i.data));
  const info = R.Resource.VersionInfo.fromEntries(r.entries)[0]; info.setFileVersion(...v, 0, 1033); info.setProductVersion(...v, 0, 1033); info.setStringValues({lang: 1033, codepage: 1200}, {ProductName: 'ElevenFold', FileDescription: 'ElevenFold', InternalName: 'ElevenFold', OriginalFilename: 'ElevenFold.exe', CompanyName: '', LegalCopyright: ''}); info.outputToResourceEntries(r.entries);
  r.outputResource(exe); fs.writeFileSync(path.join(app, 'ElevenFold.exe'), Buffer.from(exe.generate())); fs.rmSync(from);
})().catch(e => { console.error(e); process.exit(1); });
