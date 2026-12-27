"""Pack a completed local mix build into a NEW 512-file trial folder.

python3 aaa/tools/pack-mix.py ../now/01 ../out/private16/01
No network or publishing. The normal build stays untouched.
"""
import base64
from pathlib import Path
import shutil
import sys

source, dest = (Path(arg).resolve() for arg in sys.argv[1:])
if dest.exists() or source in dest.parents:
    raise SystemExit('Choose a new folder outside the source build')
files = {p.relative_to(source).as_posix() for p in source.rglob('*') if p.is_file()}
# The loader uses neither of these optional views on level one. The gate
# and eye variants, by contrast, are imported at runtime and must all stay.
unused = {'view/temporal.js', 'view/nearest.js'}
inline = {'view/level.js': ['mate.js'], 'view/view.js': ['friend.js'],
          'view/siege.js': ['siege/stone-shot.js', 'siege/fire-shot.js']}
scripts = {f: (source / f).read_text() for f in files if f.endswith('.js') and not f.startswith('vendor/')}
for f in unused:
    assert all(Path(f).name not in text for text in scripts.values()), f
skip = set(unused)
for parent, paths in inline.items():
    text = scripts[parent]
    for path in paths:
        f = 'view/' + path
        code = (source / f).read_bytes()
        assert b'import' not in code and b"from '" not in code and b'from "' not in code, f
        name = "'./" + path + "'"
        assert text.count(name) == 1 and sum(line.count(name) for t in scripts.values() for line in t.splitlines() if not line.lstrip().startswith("//")) == 1, f
        # These tiny, independent modules have no relative URLs. Leave all
        # exports and bindings to the browser's ES module loader.
        url = "'data:text/javascript;base64," + base64.b64encode(code).decode() + "'"
        text = text.replace(name, url)
        skip.add(f)
    scripts[parent] = text
assert skip <= files and len(files - skip) <= 512
dest.mkdir(parents=True)
for f in files - skip:
    target = dest / f
    target.parent.mkdir(exist_ok=True, parents=True)
    if f in inline:
        target.write_text(scripts[f])
    else:
        shutil.copyfile(source / f, target)
print(len(files - skip), 'local files in', dest)
