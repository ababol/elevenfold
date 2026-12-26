// Serves all built levels side by side for timing them in a real browser: node tools/build.js all --site, then node tests/fps/serve.js [port] [folder for the results]
//   http://localhost:8461/03/?fps   plays level 3 by itself (tests/fps/play.js) and writes results/03-NAME.json
// Files come straight from levels/NN and core, so a change shows at the next load without a new build; only index.html and coop/names.js come from build/NN.
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), root = path.join(__dirname, '../..'), port = +(process.argv[2] || 8461), out = path.resolve(process.argv[3] || path.join(root, 'build/fps')); fs.mkdirSync(out, {recursive: true});
const TYPE = {js: 'text/javascript', html: 'text/html; charset=utf-8', css: 'text/css', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', json: 'application/json', woff2: 'font/woff2', mp3: 'audio/mpeg', ogg: 'audio/ogg', mp4: 'video/mp4', webmanifest: 'application/manifest+json'};
const apart = (n, page) => page.replace(/<script src="(rules\/all-\d+\.js)"><\/script>/g, (all, f) => fs.readFileSync(path.join(root, 'build', n, f), 'utf8').match(/^\/\/ rules\/[\w-]+\.js$/gm).map(l => `<script src="${l.slice(3)}"></script>`).join('\n')); // rules that were joined for a private page
http.createServer((q, r) => {
  const u = new URL(q.url, 'http://localhost'), m = /^\/(\d\d)\/(.*)$/.exec(decodeURIComponent(u.pathname)), send = (code, type, body) => { r.writeHead(code, {'content-type': type, 'cache-control': 'no-store', 'document-policy': 'js-profiling' /* FPS.profile */}); r.end(body); };
  if (q.method === 'POST') { const name = path.basename(u.pathname), b = []; if (q.headers.origin !== `http://localhost:${port}` || !/^[\w-]+\.json$/.test(name)) return send(403, 'text/plain', ''); q.on('data', d => b.push(d)).on('end', () => { fs.writeFileSync(path.join(out, name), Buffer.concat(b)); send(200, 'text/plain', 'ok'); }); return; }
  if (u.pathname === '/fps-play.js') return send(200, TYPE.js, fs.readFileSync(path.join(__dirname, 'play.js')));
  if (!m) return send(404, 'text/plain', 'try /01/?fps'); const [, n, file] = m, f = file || 'index.html', from = (f === 'index.html' || f === 'coop/names.js' ? [`build/${n}`] : [`levels/${n}`, 'core', `build/${n}`]).map(d => path.join(root, d, f)).find(p => p.startsWith(root + path.sep) && fs.existsSync(p) && fs.statSync(p).isFile());
  const boss = path.join(root, 'tests/bosses', n + '.js'); if (f === 'test-player.js') return send(200, TYPE.js, fs.existsSync(boss) ? fs.readFileSync(boss) : '');
  if (!from) return send(404, 'text/plain', ''); let b = fs.readFileSync(from); if (f === 'index.html') { b = apart(n, b.toString()); if (u.searchParams.has('fps')) b = b.replace(/<head>/i, '<head><script src="/fps-play.js"></script>'); }
  send(200, TYPE[f.split('.').pop()] || 'application/octet-stream', b);
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}/01/?fps, results in ${out}`));
