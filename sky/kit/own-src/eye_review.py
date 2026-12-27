"""Check the pitch and compare the luma of consecutive film frames. Run with python3."""
from pathlib import Path
import subprocess as sp,json
here=Path(__file__).resolve().parents[1]/'pitches'/'eye'
data=json.loads((here/'pitch.json').read_text())
assert len(data['boss']['weak'].split())<=8
assert len(data['boss']['phases'])==len(data['monsters'])==3
assert len(data['light']) in [4,5]
assert set(data['captions'])=={'boss','arrive','wrath','play'}
def sky(f,shot):
 # Sky-only sample windows, normalized by size. Leave the sun and lightning in.
 windows={'wrath':[(.2,.0,.407,.4),(.85,.0,1,.426)],'boss':[(.18,0,.4,.6),(.85,.02,.878,.4)],'arrive':[(.222,0,.849,.336),(.678,.32,.827,.59)],'play':[(.243,.0,.92,.35)]}
 pixels=sp.check_output(['ffmpeg','-loglevel','error','-i',f,'-vf','scale=800:450,format=rgb24','-f','rawvideo','-'])
 sat=[]
 for x,y,u,v in windows[shot]:
  for j in range(int(y*450),int(v*450)):
   for i in range(int(x*800),int(u*800)):
    a=(j*800+i)*3
    c=pixels[a:a+3]
    sat.append(255*(max(c)-min(c))/max(1,max(c)))
 sat.sort()
 print('  sky saturation /255 median %.1f, 95th %.1f, 99th %.1f, over 140 %.2f%%'%(sat[len(sat)//2],sat[int(len(sat)*.95)],sat[int(len(sat)*.99)],100*sum(i>140 for i in sat)/len(sat)))
for shot in data['captions']:
 for suffix in ['jpg']+(['mp4'] if shot in ['play','wrath'] else []):
  f=here/(shot+'.'+suffix)
  info=json.loads(sp.check_output(['ffprobe','-loglevel','error','-show_streams','-of','json',f]))['streams'][0]
  size=(info['width'],info['height'])
  print(f.name,size,end=' ')
  if suffix=='jpg':
   assert size==(1600,900)
   print()
   sky(f,shot)
   continue
  frames=int(info['nb_frames'])
  assert frames==({'play':168,'wrath':300}[shot])
  assert info['r_frame_rate']=='30/1'
  buf=sp.check_output(['ffmpeg','-loglevel','error','-i',f,'-vf','scale=160:90,format=gray','-f','rawvideo','-'])
  luma=[buf[i:i+14400] for i in range(0,len(buf),14400)]
  assert len(luma)==frames
  mean=[sum(a)/14400 for a in luma]
  large=[sum(abs(x-y)>65 for x,y in zip(a,b))/144 for a,b in zip(luma,luma[1:])]
  print(frames,'frames, mean grey %.1f to %.1f, largest area changing over 65 grey levels %.2f%% at frame %d'%(min(mean),max(mean),max(large),1+large.index(max(large))))
