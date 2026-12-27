import subprocess,sys
for s in sys.argv[1:]:
 a=subprocess.check_output(['ffmpeg','-loglevel','error','-i','pitches/iris/'+s+'.jpg','-f','rawvideo','-pix_fmt','rgb24','-'])
 n=len(a)//3
 y=[.299*r+.587*g+.114*b for r,g,b in zip(a[::3],a[1::3],a[2::3])]
 sat=[1-min(p)/max(1,max(p)) for p in zip(a[::3],a[1::3],a[2::3])]
 print(s,n,*(round(i,2) for i in [sum(a)/len(a),sum(y)/n,sum(sat)/n,sum(i>.45 for i in sat)/n]))
