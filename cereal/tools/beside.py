"""beside.py PICTURES FROM REF OUT : 3 seconds of a film of 60 pictures a second, 6 a second, in the same crop as the strips cut from the video, ours left, video right.
Two sheets, one against each strip of the video, then the film itself (OUT.mp4). Row by row: the first three columns are ours, the last three the video."""
import sys,glob,subprocess,os
from PIL import Image
d,at,ref,out=sys.argv[1],float(sys.argv[2]),sys.argv[3],sys.argv[4]; F=sorted(glob.glob(d+'/*.jpg')); W,H=Image.open(F[0]).size
cw=round(W*732/1280); ch=min(H,round(cw*426/732)); x=(W-cw)//2; tw,th=640,round(640*ch/cw)
def sheet(video):
    v=Image.open(video); vh=v.height//6; h=max(th,vh); o=Image.new('RGB',(1920+16+1920,6*h),'black')
    for i in range(18):
        k=min(len(F)-1,round((at+i/6)*60)); o.paste(Image.open(F[k]).crop((x,H-ch,x+cw,H)).resize((tw,th),3),(i%3*640,i//3*h))
        o.paste(v.crop((i%3*640,i//3*vh,i%3*640+640,i//3*vh+vh)),(1936+i%3*640,i//3*h))
    return o
for a in ('away','side'):
    for f in glob.glob(f'{ref}/walk-{a}-*.jpg'):
        n=f'{out}-from{at:g}-{a}.jpg'; sheet(f).save(n,quality=88); print('out/'+n.split('/out/')[1])
f='/opt/homebrew/bin/ffmpeg'
if os.path.exists(f): subprocess.run([f,'-v','error','-y','-framerate','60','-i',d+'/%04d.jpg','-c:v','libx264','-crf','19','-pix_fmt','yuv420p','-movflags','+faststart',out+'.mp4'],check=True)
print(len(F),'pictures, 60 a second, in out/'+d.split('/out/')[1])
