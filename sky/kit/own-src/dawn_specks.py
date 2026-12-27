import subprocess as sp,sys
for s in sys.argv[1:]:
 f='pitches/dawn/'+s+'.jpg'
 b=sp.check_output(['ffmpeg','-loglevel','error','-i',f,'-vf','scale=1600:900','-pix_fmt','gray','-f','rawvideo','-'])
 spots=[]
 for i,p in enumerate(b):
  if i<8300 or p>78 or i>=len(b)-8300:continue
  if min(b[i+5],b[i-5],b[i+8000],b[i-8000])>p+95:
   spots.append((p,i%1600,i//1600))
 print(s,len(spots),sorted(spots)[:22])
