"""pairs.py BEFOREDIR NOWDIR OUTDIR : for every picture in NOWDIR the before above, the now below; and one sheet of all at phone size (sheet.jpg)."""
import sys,glob,os
from PIL import Image
B,N,O=sys.argv[1:4]; os.makedirs(O,exist_ok=True); all=[]
for f in sorted(glob.glob(N+'/*.png')):
    n=os.path.basename(f); 
    if not os.path.exists(f'{B}/{n}'): continue
    a,b=Image.open(f'{B}/{n}').convert('RGB'),Image.open(f).convert('RGB'); o=Image.new('RGB',(a.width,a.height*2+6),'white'); o.paste(a,(0,0)); o.paste(b,(0,a.height+6)); o.save(f'{O}/{n[2:-4]}.jpg',quality=90); all.append((a,b))
if all:
    w=560; h=round(w*all[0][0].height/all[0][0].width); s=Image.new('RGB',(w*2+6,(h+6)*len(all)),'white')
    for i,(a,b) in enumerate(all): s.paste(a.resize((w,h),Image.LANCZOS),(0,i*(h+6))); s.paste(b.resize((w,h),Image.LANCZOS),(w+6,i*(h+6)))
    s.save(O+'/sheet.jpg',quality=88)
