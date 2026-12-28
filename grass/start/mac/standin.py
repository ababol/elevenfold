"""Temporary drawings to exercise the shared atlas before handoff."""
from pathlib import Path
import math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

out = Path(__file__).resolve().parents[2]/'levels/01/tex'
for look, leaves, buds in [
    ('a', '567535 849c39 a4ae47 c9b656', 'ba4235 e9dcaa 576bc6 d69353'),
    ('b', '406b43 638552 839950 a29e62', '9977cf 5361bc c57598 7165ba'),
    ('c', '8b5a43 b57753 c98462 c29766', 'd87e7f e7a08c b66366 e5ae89'),
    ('d', '245536 346b45 498258 5b994a', 'd07094 516abf b54473 a284ce')]:
    rand = random.Random(211)
    U = rand.uniform
    def pick(s):
        return '#'+rand.choice(s.split())
    atlas = Image.new('RGBA',(2048,2048))
    for n in range(16):
        im = Image.new('RGBA',(512,512))
        d = ImageDraw.Draw(im)
        def oval(x,y,r,h,c):
            d.ellipse((x-r,y-h,x+r,y+h),fill=c)
        mass = n<3 or 12<=n<=14
        for i in range(46 if mass else 12):
            x = U(45,467)
            w = U(9,24)*(2.2 if look=='d' else 1)
            y = U(20,330) if mass else U(300,450)
            u = (x-256)*U(.3,.82)+256
            d.polygon([(x-w,507),(u-w, y*.4+301),(u,y),(u+w,y*.4+301),(x+w,507)],pick(leaves))
        for i in range((9 if n==3 else 0 if mass else 2) if n!=15 else 0):
            x=U(97,415)
            h=U(46,195) if i else 50
            c='#'+buds.split()[n%4] if n!=3 else pick(leaves)
            d.line([(x,h),(x,505)],pick(leaves),9)
            if look=='c' or n==3:
                for j in range(18):
                    oval(x+j*2,h+17*j, (25 if look=='c' else 12)*math.sin(.15+j*.16),23,c)
            elif look=='a':
                for j in range(6):
                    oval(x+32*math.sin(j),h+26*math.cos(j),20,20,c)
                oval(x,h,17,17,'#976032')
            else:
                for j in range(14):
                    r=14+j*(2 if look=='d' else 1)
                    oval(x+(-1)**j*r*.83,h+j*19,r,r*1.1,c)
        if n==15:
            im = Image.new('RGBA',(512,512))
            d = ImageDraw.Draw(im)
            for x in [128,384]:
                oval(x,128,100,63,pick(buds))
                oval(x,384,42,99,'#d7bd70')
        atlas.paste(im.crop((12,12,500,500)), (512*(n%4)+12,512*(n//4)+12))
    a=np.array(atlas)
    for step in (1,2,4,8):
        for axis in (0,1):
            for sign in (-1,1):
                a=np.where((a[:,:,0]==0)[:,:,None],np.roll(a,step*sign,axis=axis),a)
    img=Image.fromarray(a)
    img.putalpha(atlas.getchannel('A'))
    img.save(out/f'meadow-{look}.png')
