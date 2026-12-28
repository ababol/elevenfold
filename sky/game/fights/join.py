#!/usr/bin/env python3
"""Puts the fights against Zeus into ONE playable page with a switch on its start screen, so that Arnaud can try them.
join.py BASE OUT A=BUILD [B=BUILD C=BUILD]    BASE: the build of the level, OUT: the page, X=BUILD: a build with fight X in it.
Only what differs goes into fights/x/. Each fight keeps its own saved game. A trial only: the picked fight goes into the level itself."""
import sys, os, shutil, filecmp, json
base, out, builds = sys.argv[1], sys.argv[2], dict(a.split('=') for a in sys.argv[3:])
NAMES = {'A': 'The beard', 'B': 'Steal his thunder', 'C': 'Climb the king'}
files = lambda d: sorted(os.path.relpath(os.path.join(r, f), d) for r, _, fs in os.walk(d) for f in fs)
shutil.copytree(base, out, dirs_exist_ok=True)
page = open(f'{base}/index.html').read(); old, maps = files(base), {}
for x, build in builds.items():
    own = [f for f in files(build) if f not in old or not filecmp.cmp(f'{build}/{f}', f'{base}/{f}', False)]
    bad = [f for f in own if not f.endswith('.js')]; assert not bad, bad
    for f in own: os.makedirs(os.path.dirname(f'{out}/fights/{x}/{f}'), exist_ok=True); shutil.copy(f'{build}/{f}', f'{out}/fights/{x}/{f}')
    m = {f'./{f}': f'./fights/{x}/{f}' for f in own}
    folders = {os.path.dirname(f) for f in own}
    m.update({f'./fights/{x}/{f}': f'./{f}' for f in old if f.endswith('.js') and os.path.dirname(f) in folders | {'vendor'} and f not in own})  # what a changed file asks for next to itself
    maps[x] = {'swap': own, 'map': m}; print(x, own)
head = '''<script>
// Which fight against Zeus? A trial for Arnaud's pick.
const FIGHTS = %s, fightNames = %s;
let fight = ''; try { fight = localStorage.getItem('sky-fight') || ''; } catch {} if (!FIGHTS[fight]) fight = '';
const mapped = FIGHTS[fight]?.map || {}, file = f => mapped['./' + f] || f;
document.write('<script type="importmap">' + JSON.stringify({imports: {three: './vendor/three.module.min.js', ...mapped}}) + '<\\/script>');
</script>''' % (json.dumps(maps), json.dumps({'': "Today's fight", **{x: NAMES[x] for x in builds}}))
old_map = '<script type="importmap">{"imports": {"three": "./vendor/three.module.min.js"}}</script>'
assert page.count(old_map) == 1; page = page.replace(old_map, head)
swapped = {f for m in maps.values() for f in m['swap']}
for f in swapped:
    tag = f'<script src="{f}"></script>'
    if tag in page: page = page.replace(tag, f'<script>document.write(\'<script src="\' + file(\'{f}\') + \'"><\\/script>\')</script>')
page = page.replace('</body>', '''<style>#fights { position: fixed; z-index: 60; right: max(16px, env(safe-area-inset-right)); top: max(16px, env(safe-area-inset-top)); display: grid; gap: 6px; padding: 12px; border-radius: 14px; background: #10243acc; color: #fff; font: 700 14px/1.25 'Nunito Sans', system-ui, sans-serif; }
#fights b { font-size: 13px; opacity: .85; } #fights button { font: inherit; min-height: 38px; padding: 6px 14px; border: 0; border-radius: 10px; background: #ffffff22; color: #fff; text-align: left; cursor: pointer; } #fights button[aria-pressed=true] { background: #ffd98a; color: #2a1c08; } #fights button:focus-visible { outline: 3px solid #fff; }
@media (max-height: 480px) { #fights { gap: 4px; padding: 8px; font-size: 12px; } #fights button { min-height: 30px; padding: 3px 10px; } }</style>
<script>{
  const box = document.createElement('div'); box.id = 'fights'; box.innerHTML = '<b>Go straight to Zeus</b>'; let go = false; try { go = sessionStorage.getItem('sky-go') === '1'; } catch {}
  const stop = e => e.stopPropagation(); for (const k of ['pointerdown', 'mousedown', 'touchstart', 'keydown', 'click']) box.addEventListener(k, stop);
  for (const x in fightNames) { const b = document.createElement('button'); b.type = 'button'; b.textContent = fightNames[x]; b.setAttribute('aria-pressed', String(go && x === fight));
    b.addEventListener('click', () => { try { localStorage.setItem('sky-fight', x); sessionStorage.setItem('sky-go', '1'); } catch {} location.reload(); }); box.append(b); }
  document.body.append(box); let was = '';
  setInterval(() => { if (typeof state === 'undefined') return; box.hidden = state === 'play' || state === 'ending'; box.style.display = box.hidden ? 'none' : '';
    if (go && was !== 'play' && state === 'play') { go = false; try { sessionStorage.removeItem('sky-go'); } catch {} boss.lit = 1; wakeBoss(); } was = state; }, 60);
  const begin = setInterval(() => { if (!go) return clearInterval(begin); if (window.startAt && window.prepared !== false && !document.getElementById('wait')?.offsetParent) { clearInterval(begin); startAt('boss1'); } }, 200);
}</script>
</body>''')
open(f'{out}/index.html', 'w').write(page)
s = open(f'{out}/save.js').read(); key = "`elevenfold-save-${LEVEL.key"; assert key in s
open(f'{out}/save.js', 'w').write(s.replace(key, "`elevenfold-save-${globalThis.fightKey?.() || ''}${LEVEL.key"))
c = open(f'{out}/cloud.js').read(); d = "db.doc(`data/users/${id}/save`)"; assert c.count(d) == 1; open(f'{out}/cloud.js', 'w').write(c.replace(d, "db.doc(`data/users/${id}/save${(globalThis.fightKey?.() || '').replace(/-$/, '')}`)"))
m = open(f'{out}/main.js').read(); at = 'const menu = createMenu('; assert m.count(at) == 1
open(f'{out}/main.js', 'w').write(m + "\nglobalThis.startAt = id => { startMusic(); held.clear(); state = 'play'; save.leave(); devJump(id); views.snap = true; menu.close(); };\n")
page = open(f'{out}/index.html').read().replace("if (!FIGHTS[fight]) fight = '';", "if (!FIGHTS[fight]) fight = ''; globalThis.fightKey = () => fight ? 'zeus-' + fight + '-' : '';"); open(f'{out}/index.html', 'w').write(page)
print(len(files(out)), 'files')
