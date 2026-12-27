import subprocess as sp,sys
for s in sys.argv[1:]:
 f='pitches/dawn/'+s+'.jpg'
 def run(*a):return sp.check_output(['ffmpeg','-loglevel','error','-y','-i',f,*a])
 run('-vf','scale=400:-1','look/dawn-'+s+'.jpg')
 run('-vf','scale=600:-1,hue=s=0','look/dawn-'+s+'-grey.jpg')
 b=run('-pix_fmt','rgb24','-f','rawvideo','-')
 n=len(b)//3
 sat=[(max(c)-min(c))/max(1,max(c)) for c in zip(b[0::3],b[1::3],b[2::3])]
 print(s,n,round(sum(b)/len(b),2),round(sum(sum(b[i::3])*k for i,k in enumerate([.299,.587,.114]))/n,2),round(sum(sat)/n,3),round(sum(x>.45 for x in sat)/n,3))
