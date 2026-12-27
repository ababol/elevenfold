import sys, subprocess as sp
for s in sys.argv[2:]:
 f='pitches/dawn/'+s+'.jpg'
 out='look/dawn-'+sys.argv[1]+'-'+s+'.jpg'
 sp.run(['ffmpeg','-loglevel','error','-y','-i',f,'-vf','scale=400:-1','-q:v','2',out],check=True)
 b=sp.check_output(['ffmpeg','-loglevel','error','-i',out,'-pix_fmt','rgb24','-f','rawvideo','-'])
 sat=[255*(max(c)-min(c))/max(1,max(c)) for c in zip(b[0::3],b[1::3],b[2::3])]
 print(s,round(sum(b)/len(b),2),'upper saturation at half, 75%, 80%',*[round(sum(sat[:i])/i,2) for i in [45200,67600,72000]])
