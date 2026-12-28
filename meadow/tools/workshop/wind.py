import helper as h,shutil,os,sys
h.ME='meadow-final'; R=h.H+'/repo'; W=h.H+'/wind-out'; shutil.rmtree(W,ignore_errors=True); h.cpu(['node','tools/build.js','01','--copy','--out',W+'/build'],90,R); h.take()
try:
    for n,b,w in (('today',h.OLD,1),('now',W+'/build/01',1),('today-still',h.OLD,0),('now-still',W+'/build/01',0)): print(n,h.run(['node',h.H+'/wind.js',b,f'{W}/{n}',str(w)],110,h.H).strip()[-200:],flush=True)
finally: h.give()
for a,b in (('today','now'),('today-still','now-still')): print(a,b); print(h.cpu([h.PY,R+'/meadow/tools/pictures.py','flicker',f'{W}/{a}',f'{W}/{b}'],100,R))
shutil.rmtree(W+'/build')
