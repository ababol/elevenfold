from king_kit import *
def save(name,n):
 o=join(list(bpy.context.scene.objects),name)
 thin(o,n);painted(o,.15,2.4,.11,.21);shadows(o,.72,8)
 export('own/iris-'+name+'.glb')
 for o in list(bpy.context.scene.objects):bpy.data.objects.remove(o,do_unlink=True)
bark=mat('oak grain','a67553',.55)
wood=mat('cherry wood','d79b66',.48)
cream=mat('linen','ffdfb6',.81,double=True)
pink=mat('rose cloth','68bcbc',.57,double=True)
aqua=mat('aqua cloth','8fd5d4',.56,double=True)
leaf=[mat('fern'+str(i),v,.67,double=True) for i,v in enumerate(['529790','7eb9ac','8ac3ba','aad991','c3e6ba','a8e3f0'])]
flower=[mat('petal'+str(i),v,.37,.09,v,.58,alpha=.72,double=True) for i,v in enumerate(['ffb097','ffc288','fc8074','ffeabb'])]
def blade(p,d,w,arch,m):
 x,y,z=p;u,v,h=d
 rows=[]
 for j in range(8):
  t=j/7;a=w*(.04+sin(t*pi)**.65)
  rows.append([(x+t*u+k*a*(h+.17),y+t*v+sin(t*pi)*arch-abs(k)*a*.41,z+t*h-k*a*(u+.04)) for k in [-1,0,1]])
 sheet(m,rows)
def orchid(x,y,z,l):
 line(leaf[2],[.037,.021,.01],(x-.1,0,z),(x+.065,y*.65,z),(x,y,z),k=3)
 for i in range(6):
  a=i*TAU/6
  blade((x,y,z),(l*sin(a),l*cos(a),l*.23),.37,l*.19,flower[i%3])
 egg(lamp,(x,y,z+.04),(.042,.039,.042),1)
def clump(x,y,z,r):
 for j in range(36):
  a=TAU*j/36;d=r*U(.31,.82)
  blade((x,y,z),(d*sin(a),d*U(-.4,.65),d*cos(a)),U(.035,.087),d*U(.24,.69),pick(leaf))
def tail(x,y,z,h):
 p=[]
 for i in range(11):
  t=i*.1;p.append((x+.08*sin(t*7+x),y-h*t,z+.1*cos(t*8)))
  if i:blade(p[-1],(.132*(-1)**i,-.124,.095),.29,.04,pick(leaf))
 line(leaf[0],[.013]*10+[.006],*p,k=1,n=5)
 x,y,z=p[-1]
 loft(glass,[(x,y,z,.04,.04),(x,y-.08,z,.082,.082),(x,y-.22,z,.121,.121)],9)
 band(gold,.125,.012,(x,y-.217,z),n=10,b=0)
 egg(lamp,(x,y-.236,z),(.061,.076,.061))
glass=mat('glass','88edeb',.21,.2,'71d7e4',.36,alpha=.53,double=True)
clump(0,0,0,.71)
for j in range(13):
 a=TAU*j/13;h=U(.56,1.16)
 def pt(t):return (.73*h*t*sin(a),h*(1.71*t-1.44*t*t),.73*h*t*cos(a))
 line(leaf[5],.009,*[pt(k/9) for k in range(10)],k=1,n=4)
 for i in range(1,11):
  t=i/11;l=h*.141*sin(t*pi)**.65
  for s in [-1,1]:
   x,y,z=pt(t)
   sheet(pick(leaf[2:]),[[(x+sin(a)*u*l*.53+s*cos(a)*l*v,y+u*l*.27,z+cos(a)*l*u*.53-s*sin(a)*l*v) for u in [v-w,v+w]] for v,w in [(0,.02),(.55,.32),(1,.008)]])
for j in range(6):orchid(U(-.54,.5),U(.31,.91),U(-.49,.4),U(.13,.21))
save('orchids',4900)
# Wind combed umbrella with dangling chimes
line(bark,[.51,.34,.23,.19,.04],(0,-.6,0),(.06,.68,.11),(-.39,1.86,.24),(.22,2.71,0),(1.72,3.54,.11),n=11)
for j in range(11):
 a=j*2.39;r=U(1.65,2.52)
 x=.46+r*sin(a);z=r*cos(a)*.71;y=U(2.51,3.6)-.48*sin(a)
 line(wood,[.16,.11,.061,.031],(-.28,1.72,.1),(x*.33,2.57,z*.48),(x*.75,y+.05,z*.79),(x,y,z))
 clump(x,y,z,U(.79,1.34))
 for off in [-.24,0,.27]:tail(x+off,y,z+off,U(.68,2.33))
 for i in range(4):blade((x,y+.05,z),(U(-.53,.61),U(.3,.94),U(-.49,.73)),.099,.19,pick(flower))
clump(.26,3.63,0,1.54)
save('bell',18900)
# The bell houses have slatted shutters, cloth roofs, and a mast.
def roof(y,r,h):
 # Shallow cabin dome with a single wind-filled sail above
 loft(aqua,[(0,y,0,r,r),(0,y+.23*h,0,.91*r,.91*r),(0,y+.37*h,0,.47*r,.47*r),(0,y+.38*h,0,.02,.02)],28)
 for t in (0,.23):band(gold,(1.02-.36*t)*r,.065,(0,y+h*t,0))
 band(wood,.074,h*1.35,(0,y+.68*h,0))
 for side in (-1,1):
  def sail(t,k):
   return (side*(.06+r*k*(1.-t)*(.72 if side>0 else .44)),y+h*(.48+.85*t+.17*k*(1.-t)-.08*sin(k*pi)),.34*sin(k*pi)*(1-t))
  sheet(cream if side>0 else aqua,[[sail(i/8,k/10) for k in range(11)] for i in range(9)])
  line(gold,.024,*[sail(0,k/10) for k in range(11)],k=1,n=5)
  line(bark,.021,sail(1,0),(side*r*.53,y+h*.61,0),(side*r,y,0))
 band(gold,.098,h*.49,(0,y+h,0),.052)
 egg(gold,(0,y+h*1.38,0),(.15,.16,.15))
 for j in range(2):
  sheet([pink,gold][j],[[((i/12)*(1.56-.35*k),y+h*1.36+.13*sin(i*.36)-.055*j-k*(.048 if j else .38),.18*sin(i*.61)) for i in range(13)] for k in [0,1]])
def hull(r,h):
 for j in range(20):
  a=j*pi*.1
  o=slab([wood,bark][j%2],(r*.88*sin(a),h*.5-.23,r*.88*cos(a)),(.301*r,h+.21,.16),.023)
  o.rotation_euler.z=a
  if j%5!=0:
   o=slab(lamp,(r*.942*sin(a),h*.59,r*.942*cos(a)),(.18*r,h*.31,.11));o.rotation_euler.z=a
 for t,m in [(.063,green),(.13,gold),(.39,bark),(.752,bark),(.82,green),(.88,gold),(.92,bark)]:
  band(m,r*(1.025 if t>.79 else .961),h*.065,(0,t*h,0),n=24)
 for j in range(8):
  a=j*pi*.25
  x=r*sin(a);z=r*cos(a)
  line(bark,[.14,.087,.15],(x*.88,-.1,z*.88),(x,h*.49,z),(x,h*.92,z))
  for t in [.14,.79]:band(gold,.158,.09,(x,t*h,z),n=10)
hull(1.32,2.34);roof(2.16,1.92,1.54)
save('house',8700)
hull(1.91,3.76)
for i in range(14):
 a=TAU*i/14;x=1.86*sin(a);z=1.86*cos(a)
 for y,m,w,h in [(3.72,aqua,.78,.74),(4.12,gold,.82,.09)]:
  o=slab(m,(x,y,z),(w,h,.25),.031);o.rotation_euler.z=a
 egg(gold,(x*1.08,3.82,z*1.08),(.092,.092,.092))
 if i%2:
  line(gold,.054,*[(2.03*sin(a+t*.89),3.49-.55*sin(t*pi),2.03*cos(a+t*.89)) for t in [0,.25,.5,.75,1]])
for i in [-1,1]:
 band(bark,.094,2.32,(i*1.59,4.52,-.72))
 line(bronze,.086,(i*1.47,1.71,.86),(i*2.01,.71,1.18),(i*2.98,-.19,1.49))
 line(gold,.051,(i*1.6,5.48,-.72),(i*1.94,4.57,-.72),(i*2.01,3.51,-.72))
roof(5.61,2.19,2.12)
save('belfry',13700)
