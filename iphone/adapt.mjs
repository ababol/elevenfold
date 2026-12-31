// Makes the game folder of the Mac App Store version (mac-app-store/build/game/pack.js ... mac) fit for the iPhone app.
//   node adapt.mjs GAME_FOLDER OUT "Version 1.0.0, build 1"
// Every change is a text swap that must be found as often as expected; if the game changed, this stops instead of shipping something half done.
import fs from 'node:fs'; import path from 'node:path';
const [from, out, words] = process.argv.slice(2); if (!words) throw Error('GAME_FOLDER OUT VERSION_TEXT'); if (fs.existsSync(out)) throw Error(out + ' is already there');
fs.cpSync(from, out, {recursive: true, filter: f => !/^(main\.js|preload\.js|package\.json|look\.js|tower\.js|\.DS_Store)$/.test(path.relative(from, f))});
const change = (f, swaps) => { const at = path.join(out, f); let t = fs.readFileSync(at, 'utf8'); for (const [a, b, times = 1] of swaps) { const n = t.split(a).length - 1; if (n !== times) throw Error(`${f}: found ${n} times, expected ${times}: ${String(a).slice(0, 80)}`); t = t.replaceAll(a, () => b); } fs.writeFileSync(at, t); };
change('shared/menu.js', [
  ['<button data-do="quit">${mark}<span>Quit</span></button>', ''], // an iPhone app has no Quit
  ['<p class="version">${document.documentElement.dataset.version||""}</p>', '<p class="version">${document.documentElement.dataset.version||""} · <a role="button" tabindex="-1" data-privacy>Privacy</a></p>']]); // Apple's rule 5.1.1; what a tap does: main.swift
change('shared/coop/play.js', [["This computer can't connect players.", "This iPhone can't connect players."], ['autocapitalize="characters" spellcheck="false" maxlength="24"', 'autocapitalize="characters" autocorrect="off" enterkeyhint="go" placeholder="The code your friend sees" spellcheck="false" maxlength="24"'], ['Update it on both computers', 'Update it on both devices'], ['when their computer answers again', 'when their device answers again', 2]]);
change('shared/view/hud.js', [['Math.max(16,q[1]*HIGH)', 'Math.max(37,q[1]*HIGH)']]); // a tall boss's life stays below the pause sign, which is in the middle of the top edge on a phone
// The first time a floor opens, iOS turns about 100 drawing programs into its own form and keeps them; the next time they are there. Played meanwhile, the picture of the upper floors stands still for 1 to 4 s,
// several times in the first half minute (not on the ground floor). So there four more helpers join when the title's own programs are done, and the loading picture stays until all are, 10 s at most. The bar goes on for it and no longer falls back.
change('shared/view/view.js', [['const tell=v=>window.onLoading?.(.4+.6*v),late=', 'const tell=v=>window.onLoading?.(.4+.3*v),late=']]);
change('shared/main.js', [['await helpers.settled(v=>window.onLoading?.(.7+.3*v),1)', 'await helpers.settled(v=>window.onLoading?.(.7+(placeOf()>1?.1:.3)*v),1)'],
  ['const both=coop.arrive();cover=byId("wait");', 'if(helpers&&placeOf()>1&&helpers.left()){helpers.staff=4;helpers.hire();await Promise.race([helpers.settled(v=>window.onLoading?.(.8+.2*v)),new Promise(ok=>setTimeout(ok,1e4))])}const both=coop.arrive();cover=byId("wait");']]);
fs.appendFileSync(path.join(out, 'shared/fonts/fonts.css'), fs.readFileSync(path.join(import.meta.dirname, 'phone.css'), 'utf8'));
let n = 0; for (const d of fs.readdirSync(out)) for (const f of [`${d}/index.html`]) if (fs.existsSync(path.join(out, f))) { const t = fs.readFileSync(path.join(out, f), 'utf8'), m = t.match(/data-version="[^"]*"/g); if (m?.length !== 1) throw Error(`${f}: version ${m}`); fs.writeFileSync(path.join(out, f), t.replace(m[0], `data-version="${words}"`)); n++; }
if (n !== 12) throw Error(`version text in ${n} pages, not 12`); console.log('game folder ready:', words);
