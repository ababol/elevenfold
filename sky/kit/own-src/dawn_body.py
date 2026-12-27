from math import exp
# Assembled by dawn_king. Coordinates at eye level.
cloth=mat('indigo linen','#513056',.85)
hem=mat('twilight silk','#9c526d',.62)
sun=mat('glow ambrosia','#ffae26',.36,.1,'#ff9d02',2.4)
core=mat('glow sun','#ffda7c',.28,.2,'#ffe271',5)
if risen:
 # Shoulder shelf, upper breast, ribs, waist and hem. A deeper front
 # at each side of the sternum carries the folds of the tunic.
 v=[];fs=[]
 for z,w,d in [(-15,5.3,2.4),(-12.4,4.32,2.3),(-10,4.45,2.23),(-8.1,5.31,2.4),(-6.48,6.51,2.78),(-5.3,6.96,2.95),(-3.64,6.66,2.47),(-2.39,5.85,1.93),(-1.54,2.82,1.69),(-1.35,1.73,1.3)]:
  for j in range(48):
   a=TAU*j/48; x=w*sin(a);y=cos(a)*d
   y+=.35*max(0,cos(a))*exp(-((abs(x)-2.89)/1.89)**2-((z+5.73)/1.61)**2)
   v.append((x,-y,z));k=len(v)-1;l=k+1 if j<47 else k-47
   if k>=48:fs.append((k-48,l-48,l,k))
 sub(new('tunic',v,fs,cloth,True),1)
 for sign in (-1,1):
  T([(sign*5.87,-1.05,-5.47),(sign*4.86,-2.36,-6.95),(sign*3.13,-2.45,-8.19),(sign*.4,-2.47,-9.17)],[.105,.285,.28,.05],blue)
  T([(sign*5.87,-1.12,-5.32),(sign*4.86,-2.57,-6.9),(sign*3.13,-2.65,-8.15),(sign*.4,-2.73,-9.12)],[.013,.071,.069,.015],gold)
else:B((0,.93,-7.2),(7.7,3.8,6.53),cloth,0,3)
B((0,.59,-2.14),(2.3,1.81,2.4),skin)
for i in [-1,1]:
 for j in range(5):
  d=j*.44
  lift=.39 if risen else 0.
  T([(i*6.6,.6,-2.8-d),(i*5.77,-1.23-lift,-3.3-d*1.1),(i*3.2,-2.59-lift,-4.58-d*1.4),(i*.27,-2.96,-5.24-d*1.6)],[.46,.74,.54,.27],hem if j%2 else cloth,8,3,.67)
  if j==0 or j==3:
   T([(i*6.6,.3,-2.7-d),(i*5.77,-1.8-lift,-3.1-d*1.1),(i*3.2,-3.12-lift,-4.44-d*1.4),(i*.27,-3.39,-5.24-d*1.6)],[.09,.12,.105,.1],gold)
 for j in range(4):
  d=j*.61
  T([(i*5.7,.1,-4-d),(i*5.08,-1.8,-6.8-d),(i*2.7,-2.4,-9.6-d),(0,-2,-10.9-d)],[.6,.59,.56,.45],cloth if j%2 else hem)
finish('torso',ao=True)
for i in [-1,1]:
 for j in range(3):
  T([(i*5.77,-1.23,-3.1-j*.4),(i*4.02,-2.61,-2.97-j*.45),(i*2.35,-3.04,-3.19-j*.49),(0,-3.16,-3.36-j*.58)],[.12,.34,.31,.23],blue if j<2 else bronze)
 finish('cloak'+('L' if i<0 else 'R'),(i*5.77,-1.23,-3.1),True)
for j,(r,y,m) in enumerate([(1.83,3.22,bronze),(1.54,3.48,blue),(1.12,3.74,gold),(.91,3.91,sun),(.555,4.14,core)]):
 B((0,-y,-6.62),(r,.47,r),m,0,3)
for r,y,g,m in [(1.74,3.43,.084,gold),(1.29,3.78,.12,bronze),(1.18,3.86,.047,gold),(.983,4,.075,bronze)]:
 torus('chased',r,g,(0,-y,-6.62),(TAU/4,0,0),m,44,6)
for j in range(24):
 a=j*TAU/24
 T([(sin(a+.065*r)*r,-3.88+(r-1.17)*.68,cos(a+.065*r)*r-6.62) for r in (1.19,1.52,1.82)],[.016,.093,.017],gold if j%2 else bronze,6,2)
 if j%3==0:B((sin(a)*1.32,-3.91,cos(a)*1.32-6.62),(.089,.078,.089),gold,0,1)
finish('heart',(0,-3.63,-6.62))
exec(open('own-src/dawn_arms.py').read())
# The folded bronze pinions of the aegis slide apart at the breast.
for i,side in [(-1,'L'),(1,'R')]:
 for j in range(4):
  x=.052+j*.57
  coords=[(x,-5.1-j*.066),(x+.39,-4.62-j*.14),(x+.67,-5.47-j*.1),(x+.654,-7.41+j*.23),(x+.04,-9.12+j*.53),(x,-7.15)]
  plate('pinion',[(i*u,v) for u,v in coords],.22,(0,-4.74+j*.026,0),m=blue,bevel=.072)
  T([(i*(x+dx),-4.86+j*.026,z) for dx,z in [(.15,-5.14-j*.17),(.21,-6.47),(.21,-7.53+j*.32),(.061,-9.09+j*.53)]],[.014,.074,.046,.006],gold)
 finish('aegis'+side,(i*2.35,-4.71,-5.37),True)
