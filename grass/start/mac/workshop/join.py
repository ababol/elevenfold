"""join.py [--shared=base] a=PART b=PART .. [FILES..] : into repo/ : the shared code (levels/01/view, meadow/*.md, meadow/make) of one workshop and, for each look, its picture, its script, its notes and its entry between the marker lines in LOOKS from its own workshop."""
import sys,re,shutil,glob,os
H=os.path.dirname(os.path.abspath(__file__)); D=H+'/repo'; sh=next((x[9:] for x in sys.argv if x.startswith('--shared=')),'base'); B=f'{H}/ws/{sh}/repo'
E=lambda t,k: re.search(rf'[^\n]*// LOOK {k}: begin.*?// LOOK {k}: end[^\n]*\n',t,re.S)
for f in ('meadow.js','world.js','level.js','areas.js','foes.js'): shutil.copy(f'{B}/levels/01/view/{f}',f'{D}/levels/01/view/{f}')
for f in glob.glob(B+'/meadow/*.md')+[B+'/meadow/make/standin.py']: os.makedirs(D+'/meadow/make',exist_ok=True); shutil.copy(f,f.replace(B,D))
p=D+'/levels/01/view/meadow.js'; t=open(p).read()
for a in sys.argv[1:]:
    m=re.fullmatch('([a-d])=(.+)',a)
    if not m: continue
    k,w=m.groups(); W=f'{H}/ws/{w}/repo'; shutil.copy(f'{W}/levels/01/tex/meadow-{k}.png',f'{D}/levels/01/tex/meadow-{k}.png')
    for f in glob.glob(f'{W}/meadow/make/{k}*.py')+glob.glob(f'{W}/meadow/NOTES-{k}*.md'): shutil.copy(f,f.replace(W,D))
    q=f'{W}/levels/01/view/meadow.js'
    if os.path.exists(q) and w!=sh:
        x,y=E(t,k),E(open(q).read(),k)
        if x and y: t=t.replace(x[0],y[0]); print(k,'entry from',w)
        else: print(k,'NO ENTRY',bool(x),bool(y))
open(p,'w').write(t)
