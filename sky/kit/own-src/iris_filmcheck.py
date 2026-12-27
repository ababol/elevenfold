"""Read the encoded film at thumbnail size to locate any abrupt cuts or frame-wide flashes."""
from subprocess import check_output
import sys
for shot in sys.argv[1:]:
 path="pitches/iris/"+shot+".mp4"
 print(shot,check_output(["ffprobe","-loglevel","error","-select_streams","v:0","-show_entries","stream=width,height,r_frame_rate,nb_frames,duration","-of","csv=p=0",path]).decode().strip())
 a=check_output(["ffmpeg","-v","error","-i",path,"-vf","scale=160:90,format=gray","-f","rawvideo","-"])
 block=160*90
 frames=[a[i:i+block] for i in range(0,len(a),block)]
 luma=[sum(f)/block for f in frames]
 delta=[sum(abs(x-y) for x,y in zip(f,g))/block for f,g in zip(frames,frames[1:])]
 print('Luma range',round(min(luma),1),round(max(luma),1),'brightest frame',luma.index(max(luma)))
 print('Largest mean absolute changes with frame numbers',sorted([(round(d,2),i+1) for i,d in enumerate(delta)],reverse=True)[:6])
