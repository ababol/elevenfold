from bl import *
from math import sin,cos
reset()
risen=globals().get('risen',False)
skin=mat('Pentelic ivory','#e4986e',.53,.1)
lip=mat('umber','#924d40')
black=mat('depth','#221427')
hair=mat('rain silver','#ddd6ea',.46,.21)
deep=mat('cloud blue','#988fb8',.59,.18)
tip=mat('foam','#fff3df',.41,.2)
gold=mat('gold edge','#ffc450',.29,.68)
bronze=mat('aged bronze','#9c572d',.35,.67)
blue=mat('verdigris bronze','#24505b',.37,.5)
eye=mat('glow lightning','#d5fdff',.22,.25,'#8ef4fc',.77)
laurel=mat('gold laurel','#ffd96c',.32,.42,'#ffb73a',.26)
bud=mat('glow blossom','#fffaa1',.5,.1,'#ffb942',2.4)
def B(p,s,m=skin,r=0,n=2):
 o=ball('form',1,p,s,m,n);o.rotation_euler.y=r;return o
def T(p,r,m,side=9,res=3,flat=1):
 return tube('curl',p,r,m,side,res=res,flat=flat)
def finish(name,loc=(0,0,0),ao=False):
 parts=[o for o in bpy.context.scene.objects if o.type=='MESH' and not o.get('done')]
 o=join(parts,name);painted(o,.12,1.3,.1,.13)
 if ao:shadows(o,.78,12,1.3)
 o.data.transform(Matrix.Translation(-Vector(loc)));o.location=loc;o['done']=1
 return o
def surface(rows,m):
 v=[];f=[];n=len(rows[0][1])
 for j,(z,pts) in enumerate(rows):
  for i,(x,y) in enumerate(pts):
   v.append((x,-y,z));k=len(v)-1
   if i*j:f.append((k-n-1,k-n,k,k-1))
 return sub(new('face',v,f,m),1)
# Section through chin, cheek, eye socket, temple and skull
rows=[]
for z,w,a,b,c,d in [
 (-1.88,.85,1.27,1.23,1,.6),(-1.38,1.45,1.77,1.68,1.43,.93),(-.83,1.7,1.77,1.59,1.4,1.18),(-.47,1.86,1.69,1.53,1.71,1.36),(-.18,1.94,1.61,1.55,1.79,1.43),(.19,1.88,1.64,1.33,1.25,1.23),(.52,1.86,1.82,1.79,1.71,1.38),(.81,1.89,1.88,1.85,1.69,1.29),(1.6,1.87,1.79,1.73,1.65,1.23),(2.28,1.58,1.4,1.25,1.12,.87),(2.72,.5,.5,.47,.42,.3)]:
 pts=[(0,a),(.25*w,b),(.55*w,c),(.84*w,d),(w,.6),(w,-.6),(.6*w,-1.7),(0,-1.86)]
 rows.append((z,[(-x,y) for x,y in pts[:0:-1]]+pts))
surface(rows,skin)
surface([(z,[(-w,1.38),(-w*.8,y-.12),(0,y+.045),(w*.8,y-.12),(w,1.38)]) for z,w,y in [(-.82,.12,1.8),(-.69,.32,2.24),(-.53,.37,2.55),(-.31,.274,2.38),(.4,.22,1.96),(.74,.29,1.84)]],skin)
for i in [-1,1]:
 def line(pts,rad,m,**kw):return T([(x*i,-y,z) for x,y,z in pts],rad,m,**kw)
 B((i*.31,-1.87,-.59),(.239,.26,.177),skin,-i*.23)
 B((i*.28,-2.047,-.674),(.136,.07,.058),black,-i*.2)
 B((1.89*i,-.37,-.07),(.34,.32,.6),skin,.34*i)
 if risen:
  for j in range(2):
   line([(.57,1.793,-.2-.15*j),(1.04,1.825,-.244-.15*j),(1.57,1.54,.064-.14*j)],[0,.04,0],lip)
  line([(1.31,1.59,.12),(1.58,1.52,.27),(1.78,1.24,.39)],[.017,.043,0],lip)
 elif i==1:
  B((.83*i,-1.511,.105),(.617,.256,.31),black,-.04,3)
  B((.82*i,-1.63,.11),(.511,.204,.215),eye,-.04,3)
 else:
  line([(.26,1.66,.14),(.62,1.73,.029),(1.05,1.66,.023),(1.56,1.34,.219)],[0,.076,.087,.01],black)
 line([(.22,1.72,.13),(.65,1.8,-.091),(1.1,1.69,-.04),(1.54,1.39,.21)],[.02,.079,.087,0],skin)
 line([(.28,1.73,-.081),(.8,1.701,-.22),(1.46,1.53,-.075)],[0,.032,0],lip)
 z=.62 if risen else .53+.135*i
 line([(.06,1.8,.67),(.36,1.834,z),(.98,1.668,z+.22),(1.65,1.27,z+.14)],[.09,.255,.32,.08],skin)
 line([(.1,2.01,.55),(.46,2.02,z+.115),(.98,1.956,z+.21),(1.65,1.53,z+.17),(2.09,1.21,.91)],[.02,.2,.26,.15,0],hair)
 line([(.19,2.135,.55),(.53,2.15,z+.2),(1.06,2.075,z+.28),(1.85,1.48,z+.19)],[0,.105,.128,0],tip)
 for j in range(4):
  a=j*.61
  line([(.02+j*.31,1.56,1.68-j*.105),(.49+a*.77,1.79-j*.13,2.24-j*.21),(1.4+a*.45,1.39-j*.2,2.45-j*.46),(2.28+a*.42,.63,2.1-j*.51),(2.8+j*.33,.56,2.34-j*.51)],[.21,.53,.63,.36,0],hair if j%2==0 else deep)
  line([(.06+j*.31,1.82,1.76-j*.13),(.56+a*.77,2.26-j*.13,2.32-j*.21),(1.4+a*.45,1.97-j*.2,2.57-j*.46),(2.6+a*.42,.65,2.28-j*.51)],[0,.095,.13,0],tip)
 for j in range(3):
  z=.29-j*.56
  line([(1.73,.88,z+.64),(2.04,1.03,z),(2.69,.77,z-.24),(3.32,.42,z+.01),(3.08,.46,z+.39)],[.21,.39,.39,.27,0],deep if j else hair)
 for j in range(4):
  z=1.75-.69*j
  x=1.6+.34*sin(j*1.88)
  line([(x,1.13,z+.21),(x+.54,1.28,z-.16),(x+1.39,1.18,z-.26),(x+1.98,.85,z+.012),(x+1.7,.91,z+.54),(x+1.39,1.26,z+.16)],[.21,.46,.54,.42,.29,0],hair if j%2 else deep)
  line([(x,1.39,z+.21),(x+.58,1.68,z-.13),(x+1.39,1.68,z-.22),(x+2.01,1.24,z+.012),(x+1.7,1.16,z+.58)],[0,.102,.107,.079,0],tip,side=6)
 for j in range(4):
  line([(1.5,.5,1.68-j*.55),(2.21,-.57,1.35-j*.67),(2.08,-1.53,.81-j*.72),(1.6,-2.36,1.1-j*.83)],[.62,.81,.72,0],deep if j%2 else hair)
 line([(.047,1.66,1.68),(.47,1.49,2.51),(1,.57,2.67),(1.54,-1,2.2),(1.62,-2.16,1.84)],[.21,.56,.63,.61,0],hair)
 line([(.38,2.1,1.14),(1.4,2.17,1.31),(2.3,1.99,1.62),(3.36,1.52,2.34)],[.015,.094,.092,.012],laurel)
 for j in range(6):
  x=.62+.411*j;y=2.19-.023*j*j;z=1.15+.063*j+.021*j*j
  for sign in [-1,1]:
   line([(x,y,z),(x+.27,y+.04,z+.17+.222*sign),(x+.71,y-.03,z+.39+.353*sign)],[.026,.167,0],laurel if sign>0 else gold,flat=.56)
  if j%2==0:
   for k in range(5):
    u=k*TAU/5
    B((i*(x+.13*cos(u)),-y-.123,z+.13*sin(u)),(.101,.069,.119),laurel,n=1)
   B((i*x,-y-.19,z),(.101,.072,.101),bud)
 for j in range(2):
  line([(1.41,1.49,-.38-j*.43),(2.09,1.68,-1.24-j*.35),(2.75,1.34,-1.56-j*.47),(3.3,1.17,-1.35-j*.44),(3.1,1.21,-.98-j*.48)],[0,.22,.33,.23,0],hair if j==0 else deep)
T([(.87,-1.42,2.14),(.59,-2,2.47),(-.19,-2.14,2.13),(-.26,-2.04,1.66),(.146,-1.88,1.42),(.43,-1.88,1.61),(.27,-1.88,1.76)],[.12,.388,.385,.243,.16,.088,0],hair)
B((0,.65,1.31),(2.4,2.01,1.54),deep,0,3)
T([(-.96,-1.96,-.918),(0,-2.094,-1.242),(.93,-1.96,-.836)],[0,.111,0],lip)
T([(-.99,-1.99,-.881),(0,-2.155,-1.065),(1.05,-1.98,-.747)],[0,.133,0],black)
T([(-.74,-2.017,-1.04),(0,-2.257,-1.037),(.74,-2.017,-.878)],[0,.063,0],tip)
for i in [-1,1]:
 T([(x*i,-y,z) for x,y,z in [(0,2.09,-.81),(.45,2.099,-.873),(1.09,2.01,-.719),(1.47,1.9,-.51),(1.52,1.76,-.22)]],[.184,.244,.308,.182,0],hair)
finish('neck' ,ao=True)
if risen:
 for i,s in [(-1,'L'),(1,'R')]:
  loc=(i*.84,-1.69,.13)
  B((i*.84,-1.54,.13),(.621,.272,.325),black,-i*.082,3)
  B((i*.84,-1.698,.136),(.533,.188,.23),eye,-i*.082,3)
  B((i*.82-.108,-1.881,.105),(.177,.059,.209),blue)
  B((i*.82-.123,-1.919,.108),(.114,.036,.169),black)
  B((i*.82-.054,-1.954,.16),(.05,.024,.054),eye)
  T([(x*i,-d,z) for x,d,z in [(.29,1.77,.16),(.78,1.788,.409),(1.23,1.691,.36),(1.49,1.427,.27)]],[.014,.064,.067,0],skin)
  finish('iris'+s,loc)
for i,s in ([] if risen else [(1,'R')]):
 loc=(i*.71,-1.82,.097)
 B(loc,(.21,.056,.215),blue)
 B((.674,-1.87,.09),(.127,.04,.16),black)
 B((.772,-1.913,.17),(.051,.024,.051),eye)
 finish('iris'+s,loc)
T([(0,-1.91,-1.38),(0,-2.11,-1.71),(0,-2.22,-2.6),(.27,-1.84,-3.3)],[.05,.32,.28,0],hair)
B((0,-1.1,-1.93),(1.62,1.02,1.08),deep,0,3)
for i in [-1,1]:
 for j in range(5):
  x=.22+.344*j
  arc=[(x*i,-1.72+j*.117,-1.39+.184*j),((x+.05)*i,-2.027+j*.126,-2.01+.12*j),((x+.31)*i,-1.87+j*.124,-2.72+.21*j),((x+.13)*i,-2.01+j*.18,-3.39+.32*j),((x+.53)*i,-2.13+j*.24,-3.91+.45*j),((x+.86)*i,-2.07+j*.23,-3.63+.5*j)]
  # Taper the roots into the cheek and carry the ridge into the beard.
  root=((x+.155)*i,-1.47+j*.055,-1.13+.238*j)
  T([root]+arc,[.012,.253,.423,.46,.39,.193,0],hair if j%2 else deep)
  if j>1:
   T([((x+.1)*i,-1.58+.045*j,-1.18+.21*j),((x-.04)*i,-1.85+j*.103,-1.55+.18*j),((x+.17)*i,-2.14+j*.13,-2.17+.12*j),((x+.32)*i,-2.09+j*.12,-2.74+.21*j)],[0,.126,.112,0],hair if j%2==0 else tip,6,3)
  T([(x,y-.35,z) for x,y,z in arc[:-1]],[0,.087,.113,.09,0],tip if j%2 else hair)

finish('jaw',(0,-1.36,-1.15),True)
for i,side in [(-1,'L'),(1,'R')]:
 for j in range(3):
  x=1.17+.28*j
  arc=[(x*i,-1.27,-1.1),((x-.14)*i,-1.49,-1.85),((x+.4)*i,-1.77,-2.36-j*.46),((x+1.47)*i,-1.56,-2.41-j*.44),((x+1.97)*i,-1.5,-1.82-j*.47),((x+1.54)*i,-1.54,-1.59-j*.48),((x+1.49)*i,-1.77,-1.84-j*.41)]
  T(arc,[.11,.36,.45,.44,.28,.16,0],deep if j==1 else hair)
  T([(x,y-.414,z-.015) for x,y,z in arc[:5]],[0,.05,.077,.077,0],tip,6)
 finish('beard'+side,(i*1.17,-1.27,-1.1),True)

# BODY
exec(open('own-src/dawn_body.py').read())
for o in bpy.context.scene.objects:
 if o.type=='MESH':
  pivot=o.location.copy()
  thin(o,{'neck':19300,'torso':4600,'heart':3600,'jaw':7200}.get(o.name,850 if risen and o.name.startswith(('aegis','iris')) else 1700 if o.name.startswith(('beard','aegis')) else 2300))
  o.data.transform(Matrix.Translation(-pivot));o.location=pivot
for mesh in list(bpy.context.scene.objects):
 if mesh.type!='MESH':continue
 name=mesh.name;mesh.name=name+'Surface'
 joint=bpy.data.objects.new(name,None)
 bpy.context.collection.objects.link(joint)
 joint.location=mesh.location.copy();mesh.parent=joint;mesh.location=(0,0,0)
export('own/dawn-risen.glb' if risen else 'own/dawn-zeus.glb')
