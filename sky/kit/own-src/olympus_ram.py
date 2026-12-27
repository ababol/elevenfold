from bl import *
from math import sin,cos
reset()
brass=mat('hammered bronze','#a4673c',.48,.65)
gold=mat('gold edge','#e5ad5d',.3,.61)
green=mat('bronze patina','#365256',.44,.52)
dark=mat('storm wool','#302637',.94,.04)
hornmat=mat('weathered horn','#d4b28f',.63)
fleece=mat('wool','#483847',.92)
black=mat('nose','#1d1621')
random.seed(517)
eye=mat('glow eye','#ffde78',glow='#ff6906',power=5)
def b(p,s,m):
 return ball('plate',1,p,s,m,2)
def pipe(pts,r,m):return tube('rib',pts,r,m,8,res=3)
b((.1,0,.92),(.96,.43,.48),dark)
b((-.54,0,1.05),(.58,.52,.62),dark)
for j in range(32):
 a=j*2.39
 b((-.47+.17*sin(a*7),.447*sin(a),1.08+.484*cos(a)),(.25,.136,.171),fleece if j%3 else dark)
b((-1.03,0,1.12),(.504,.363,.466),dark)
o=b((-1.353,0,.955),(.51,.28,.293),fleece);o.rotation_euler.y=-.84
b((-1.589,0,.69),(.225,.247,.171),black)
b((-1.453,0,.578),(.241,.218,.106),fleece)
pipe([(-1.5,0,.61),(-1.306,0,.44),(-1.08,0,.27)],[.086,.12,.008],dark)
# Saddle of overlapping hammered plates. Cut the hem to follow the flank.
for j in range(3):
 x=-.22+j*.348
 v=[];f=[];rim=[]
 for k in range(17):
  a=(k-8)*.21
  for l in range(6):
   q=l/5
   r=.548-.039*j-.103*q+.062*sin(q*3.14)
   pt=(x+.49*q+.119*cos(a)+.11*sin(a)**6,r*sin(a),.998+r*cos(a)-.06*q)
   v.append(pt)
   if l==0:rim.append(pt)
   n=len(v)-1
   if k*l:f.append((n-7,n-6,n,n-1))
 o=new('lamella',v,f,brass if j!=1 else green,True)
 rough(o,.019,19);thick(o,.039);soften(o,.012,1)
 tube('worn hem',rim,.023,gold,6,res=1)
 for u in [-1,1]:
  b((x+.227,u*(.55-.039*j),1.144),(.042,.032,.042),gold)
pipe([(.82,0,1.22),(1.091,0,1.06),(1.09,0,.761)],[.13,.14,.011],dark)
for i in [-1,1]:
 pipe([(-1.61,i*.14,.96),(-1.394,i*.306,1.23),(-1.16,i*.34,1.4),(-.94,i*.223,1.54)],[.021,.096,.115,.016],brass)
 pipe([(-1.61,i*.15,.96),(-1.39,i*.365,1.21),(-1.13,i*.39,1.39)],[.012,.025,.009],gold)
 b((-1.41,i*.268,1.067),(.149,.079,.102),black)
 b((-1.43,i*.328,1.068),(.098,.034,.057),eye)
 b((-1.452,i*.358,1.06),(.053,.01,.015),black)
 b((-1.715,i*.151,.714),(.058,.045,.054),dark)
 pipe([(-1.67,i*.11,.591),(-1.53,i*.217,.603),(-1.28,i*.202,.685)],[.01,.024,0],black)
 pipe([(-.98,i*.291,1.378),(-.58,i*.52,1.34),(-.29,i*.53,1.07)],[.057,.128,0],fleece)
 def horn(a):
  r=.564-.058*a
  return (-.786-r*cos(a),i*(.43+.036*a),1.152+r*sin(a))
 pts=[horn(j*.396) for j in range(17)]
 pipe(pts,[.178-j*.01 for j in range(17)],hornmat)
 for j in range(0,15):
  pipe([horn(j*.396),horn(j*.396+.081)],.187-j*.01,brass if j%4 else gold)
 for u in [-1,1]:
  before=set(bpy.context.scene.objects)
  x=.566*u+.078
  b((x,i*.381,.8),(.298,.187,.351),brass)
  b((x,i*.536,.8),(.17,.064,.17),green)
  b((x,i*.586,.8),(.066,.029,.066),gold)
  v=x+i*.16
  pipe([(x,i*.38,.72),(v+.13,i*.37,.401),(v-.028,i*.391,.182)],[.18,.117,.086],dark)
  cyl('hoof',.15,.202,(v-.08,i*.39,.117),(0,.31,0),green,8,.117,.028)
  cyl('hoof',.148,.049,(v-.103,i*.39,.053),(0,.27,0),gold,8,.15,.009)
  leg=join(list(set(bpy.context.scene.objects)-before),'leg'+('A' if i>0 else 'B')+('F' if u<0 else 'H'))
  pivot=Vector((x,i*.38,.8));painted(leg);leg.data.transform(Matrix.Translation(-pivot));leg.location=pivot

o=join([q for q in bpy.context.scene.objects if not q.name.startswith("leg")],'ram')
painted(o,.29,13);shadows(o,.8,10,.5)
export('own/olympus-ram.glb')
