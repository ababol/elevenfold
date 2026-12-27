# Cross sections run from the elbow along the back of the hand to the pads.
nail=mat('shell ivory','#ebbd9b',.48)
vein=mat('patina','#b38b72',.57)
crease=mat('fold','#995c48')
for i,side in [(-1,'L'),(1,'R')]:
 def p(x,y,z):return Vector((x*i,-y,z))
 def arm(points,rad,m=skin,**kw):return T([p(*a) for a in points],rad,m,**kw)
 def loft(rows,n=12):
  vs=[];fs=[]
  for j,(x,y,z,w,h,a) in enumerate(rows):
   for k in range(n):
    b=TAU*k/n;dy=h*sin(b)
    # The nail bed is a shallow chord across the last phalanx.
    if z<-9.2:dy=min(dy,h*.835)
    vs.append(p(x+w*cos(b),y+sin(a)*dy,z+cos(a)*dy))
    u=n*j+k;v=n*j+(k+1)%n
    if j:fs.append((u-n,u,v,v-n))
  fs.extend([tuple(range(n)),tuple(range(len(vs)-1,len(vs)-n-1,-1))])
  return new('carved',vs,[f if i==-1 else f[::-1] for f in fs],skin,True)
 def nailplate(centre,width,height,sweep=0,tilt=0):
  # A thin, gently arched plate with rounded cuticle and a straight free edge.
  v=[];f=[]
  for row,(t,w) in enumerate([(-1,.74),(-.89,.94),(-.63,1),(.48,1),(.82,.88),(.98,.54),(1,.16)]):
   for j in range(7):
    u=(j-3)*w/3
    a=width*u-sweep*t
    b=.009+.022*(1-u*u)-.015*t*t
    z=t*height
    v.append(centre+p(a*cos(tilt)+z*sin(tilt),b,z*cos(tilt)-a*sin(tilt)))
    k=len(v)-1
    if row*j:f.append((k-8,k-7,k,k-1))
  obj=new('nail',v,[q if i>0 else q[::-1] for q in f],nail,True)
  thick(obj,.044)
 shoulder=p(6.15,0,-3.46);elbow=p(9.08,1.7,-6.86);wrist=p(7.99,6.49,-8.51)
 arm([(6.21,.17,-3.56),(7.16,.83,-4.75),(8.3,1.64,-5.81),(9.08,1.7,-6.86)],[1.87,1.99,1.77,1.35],side=18)
 arm([(6.82,1.42,-4.22),(7.64,2.09,-5.01),(8.41,2.45,-5.91),(9.03,2.29,-6.79)],[.41,1.02,.91,.33],side=14)
 finish("upper"+side,shoulder,True)
 B(shoulder,(2.79,2.64,2.48),blue,0,3)
 for j in range(3):
  z=-2.3-j*.68
  arm([(4.62,1.99,z+.46),(6.06,2.45,z),(7.97,1.8,z+.09),(9.16-j*.09,.28,z+1)],[.17,.54,.57,.04],blue if j%2 else bronze)
  arm([(4.62,2.19,z+.66),(6.06,2.91,z+.16),(7.97,2.29,z+.19),(9.16-j*.09,.28,z+1)],[.06,.104,.09,.028],gold,side=6)
 for j in range(6):
  x=5.76+.423*j
  y=2.997-.18*(x-6.15)**2
  B(p(x,y,-3.125),(.068,.057,.068),gold,0,1)
 finish('shoulder'+side,shoulder,True)
 B(elbow,(1.39,1.38,1.41),skin)
 loft([(9.08,1.54,-6.8,1.26,1.24,.36),(9.1,2.3,-7,1.55,1.45,.36),(8.86,3.04,-7.26,1.63,1.5,.36),(8.51,4.2,-7.71,1.37,1.25,.36),(8.06,5.9,-8.31,1,.93,.35),(7.99,6.64,-8.51,.94,.84,.2)],16)
 arm([(8,2.54,-6.16),(7.85,3.62,-6.74),(7.69,4.65,-7.45),(7.43,5.83,-7.94)],[.12,.53,.34,.12])
 arm([(9.79,1.94,-5.99),(9.71,3.02,-6.3),(9.12,4.11,-6.86),(8.53,5.59,-7.73)],[.13,.49,.33,.06])
 arm([(8.58,2.36,-5.75),(8.49,3.31,-5.96),(8.67,3.83,-6.23),(8.33,4.32,-6.46),(8.06,5.54,-7.29)],[0,.071,.064,.056,0],vein,side=6)
 arm([(8.64,3.87,-6.25),(9.01,4.18,-6.53),(8.98,4.83,-6.99)],[.05,.038,0],vein,side=5)
 arm([(8.86,2.31,-5.56),(8.87,3.2,-5.73),(8.43,3.83,-6.12),(8.54,4.52,-6.59),(8.26,5.17,-6.98)],[0,.047,.061,.045,0],vein,side=6)
 arm([(8.46,3.92,-6.16),(8.05,4.08,-6.36),(7.94,4.71,-6.76)],[.035,.04,0],vein,side=5)
 q=(wrist-elbow).normalized()
 for u,r,h,m in [(.94,1.22,1.46,blue),(.25,1.24,.29,bronze),(.41,1.24,.085,gold),(1.6,1.41,.29,bronze),(1.74,1.44,.084,gold),(1.19,1.32,.08,gold)]:
  o=cyl('cuff',r,h,wrist-u*q,m=m,r2=r-.113*h,seg=22,bevel=.031)
  o.rotation_euler=q.to_track_quat('Z','Y').to_euler()
 finish('elbow'+side,elbow,True)
 loft([(8,6.29,-8.51,.91,.85,.25),(7.86,6.94,-8.38,1.13,.81,.14),(7.56,7.53,-8.26,1.52,.88,.03),(7.46,8.16,-8.16,1.65,.83,-.08),(7.4,8.63,-8.18,1.53,.61,.07),(7.43,8.84,-8.24,1.19,.28,.24)],16)
 # Saddle joint, web, interphalangeal bend, thumbnail
 finish("palm"+side,wrist,True)
 arm([(7.19,6.91,-8.39),(6.59,7.32,-8.62),(6.06,7.51,-9.07),(5.24,7.74,-9.45),(4.92,8.14,-9.65),(4.86,8.45,-9.72)],[.52,.74,.56,.47,.36,.19],side=12)
 B(p(5.14,7.84,-9.46),(.46,.43,.45))
 nailplate(p(4.85,8.445,-9.638),.158,.187,0,.57)
 finish("thumb"+side,p(7.19,6.91,-8.39),True)
 arm([(7.66,6.73,-7.76),(7.26,7.08,-7.71),(6.73,7.52,-7.53),(6.08,7.82,-8.5)],[0,.073,.06,0],vein,side=6)
 digits=[(6.28,8.49,9.43,-.5,.392),(7.09,8.61,9.83,-.13,.418),(7.92,8.47,9.57,.29,.39),(8.65,8.17,8.96,.68,.327)]
 for j,(x,y,d,dx,r) in enumerate(digits):
  z=-7.99-.09*abs(j-1)
  B(p(x,y,z),(.46,.46,.575))
  arm([(7.79+(j-1)*.23,6.61,-7.8),(7.66+(j-1)*.51,7.61,-7.47),(x,y,z+.45),(x+dx*.3,y+.21,z+.22)],[.027,.078,.092,0],side=7)
 finish('wrist'+side,wrist,True)
 for j,(x,y,d,dx,r) in enumerate(digits):
  z=-7.99-.09*abs(j-1)
  loft([(x+dx*k,b,c,r*w,r*h,a) for k,b,c,w,h,a in [
   (0,y-.31,z-.09,.94,1.09,-.23),(0,y,z,1.06,1.18,0),(.3,(d+y)/2,z-.08,.91,.93,.36),(.53,d-.15,-8.33,.96,1,.65),(.61,d,-8.49,1.05,1.05,.94),(.71,d+.13,-8.72,.91,.94,1.11),(.81,d+.23,-9.03,.82,.86,1.29),(.88,d+.27,-9.22,.91,.95,1.42),(.98,d+.31,-9.61,.845,.87,1.56),(1,d+.29,-9.88,.857,.87,1.68),(1,d+.26,-10,.729,.77,1.78)]])
  for b,c in [(d+.27,-8.22),(d+.61,-9.17)]:
   u=x+dx*(.62 if c>-9 else .88)
   arm([(u-.23,b-.04,c),(u,b,c+.035),(u+.23,b-.04,c)],[0,.015,0],crease,side=5,res=2)
  nailplate(p(x+dx*.961,d+.307+r*.742,-9.58),.534*r,.55*r,dx*.057)
  if j==2:torus('seal',.371,.072,p(x+dx*.39,d-.35,-8.28),(1,0,0),gold,18,6)
  finish("digit"+side+str(j),p(x,y,z),True)
