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
def T(p,r,m,side=8,res=2,flat=1):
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
 B((.83*i,-1.511,.105),(.588,.26,.216),black,.104*i,3)
 B((.82*i,-1.63,.105),(.49,.206,.16),eye,.081*i,3)
 line([(1.31,1.59,.12),(1.58,1.52,.27),(1.78,1.24,.39)],[.017,.043,0],lip)
 line([(.22,1.72,.13),(.65,1.8,-.091),(1.1,1.69,-.04),(1.54,1.39,.21)],[.02,.079,.087,0],skin)
 line([(.28,1.73,-.081),(.8,1.701,-.22),(1.46,1.53,-.075)],[0,.032,0],lip)
 z=.757+.065*i
 line([(.06,1.8,.67),(.36,1.834,z),(.98,1.668,z+.22),(1.65,1.27,z+.14)],[.09,.255,.32,.08],skin)
 line([(.1,2.01,.914),(.46,2.02,z+.115),(.98,1.956,z+.21),(1.65,1.53,z-.145),(2.09,1.21,.51)],[.02,.2,.26,.15,0],hair)
 line([(.19,2.135,1.041),(.53,2.15,z+.2),(1.06,2.075,z+.28),(1.85,1.48,z-.137)],[0,.105,.128,0],tip)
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
  line([(x,1.13,z+.21),(x+.54,1.28,z-.16),(x+1.39,1.18,z-.26),(x+2.29,.85,z+.15),(x+1.7,.91,z+.54),(x+1.39,1.26,z+.16)],[.21,.46,.54,.42,.29,0],hair if j%2 else deep)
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
B((0,-2.047,-1.322),(1.003,.268,.587),black,0,3)
T([(-1.06,-2.119,-.822),(0,-2.274,-1.15),(1.061,-2.119,-.779)],[0,.16,0],tip)
T([(-1.027,-2.05,-.917),(0,-2.246,-1.811),(1.023,-2.05,-.857)],[0,.099,0],lip)
B((.028,-2.267,-1.624),(.53,.049,.153),lip)
for i in [-1,1]:
 T([(x*i,-y,z) for x,y,z in [(0,2.24,-.765),(.45,2.293,-.831),(1.09,2.01,-.719),(1.47,1.9,-.51),(1.62,1.76,-.22)]],[.157,.217,.253,.163,0],hair)
finish('neck',ao=True)
for i,s in [(-1,'L'),(1,'R')]:
 loc=(i*.788-.052,-1.828,.114)
 B(loc,(.174,.065,.132),blue)
 B((loc[0]-.028,-1.889,.096),(.098,.033,.1),black)
 B((loc[0]+.042,-1.932,.161),(.039,.023,.039),tip)
 finish('iris'+s,loc)
T([(0,-1.91,-1.63),(0,-2.11,-1.86),(0,-2.22,-2.6),(.27,-1.84,-3.3)],[.05,.32,.28,0],hair)
B((0,-1.1,-2.18),(1.62,1.02,1.08),deep,0,3)
for i in [-1,1]:
 for j in range(5):
  x=.22+.344*j
  arc=[(x*i,-1.72+j*.117,-1.896+.26*j),((x+.05)*i,-2.027+j*.126,-2.01+.12*j),((x+.31)*i,-1.87+j*.124,-2.72+.21*j),((x+.13)*i,-2.01+j*.18,-3.39+.32*j),((x+.53)*i,-2.13+j*.24,-3.91+.45*j),((x+.86)*i,-2.07+j*.23,-3.63+.5*j)]
  # Taper the roots into the cheek and carry the ridge into the beard.
  root=((x+.155)*i,-1.47+j*.055,-1.49+.264*j)
  T([root]+arc,[.012,.253,.423,.46,.39,.193,0],hair if j%2 else deep)
  if j>1:
   T([((x+.1)*i,-1.58+.045*j,-1.18+.21*j),((x-.04)*i,-1.85+j*.103,-1.55+.18*j),((x+.17)*i,-2.14+j*.13,-2.17+.12*j),((x+.32)*i,-2.09+j*.12,-2.74+.21*j)],[0,.126,.112,0],hair if j%2==0 else tip,6,3)
  T([(x,y-.35,z) for x,y,z in arc[:-1]],[0,.087,.113,.09,0],tip if j%2 else hair)
 T([(x*i,-y,z) for x,y,z in [(0,2.09,-.81),(.45,2.25,-.779),(1.09,2.085,-.758),(1.59,1.88,-.618),(1.94,1.53,-.26)]],[.14,.193,.264,.182,0],hair)
finish('jaw',ao=True)
# BODY
# Driver in metres. The pivot of each mesh is the joint itself.
def parent(o,p):
 bpy.context.view_layer.update()
 m=o.matrix_world.copy();o.parent=p;o.matrix_world=m
def part(n,p,k,par=None):
 o=finish(n,p,True)
 loc=o.location.copy()
 o.location=(0,0,0);thin(o,k);o.location=loc
 if par:parent(o,par)
 return o
def joint(n,p,par=None):
 o=bpy.data.objects.new(n,None);bpy.context.scene.collection.objects.link(o);o.location=p
 if par:parent(o,par)
 return o
head=joint('head',(0,0,0))
for o in list(bpy.context.scene.objects):
 if o.type=='MESH':
  if o.name in ['neck','jaw']:
   thin(o,6480 if o.name=='neck' else 2980)
  parent(o,head)
# Preserve the baked beard shading when grouping the locks for wind.
jaw=bpy.data.objects['jaw']
bm=bmesh.new();bm.from_mesh(jaw.data);bm.verts.ensure_lookup_table()
groups={}
for v in bm.verts:
 if v in groups:continue
 island={v};queue=[v]
 while queue:
  a=queue.pop()
  for e in a.link_edges:
   b=e.other_vert(a)
   if b not in island:island.add(b);queue.append(b)
 mean=sum((u.co for u in island),Vector((0,0,0)))/len(island)
 side=0 if mean.z> -1.42 or abs(mean.x)<.21 else (1 if mean.x>0 else -1)
 for u in island:groups[u]=side
for side,name in [(-1,'beardL'),(1,'beardR'),(0,'jaw')]:
 o=jaw if side==0 else copy(jaw)
 o.name=name
 geo=bm.copy();geo.verts.ensure_lookup_table()
 bmesh.ops.delete(geo,geom=[geo.verts[u.index] for u,i in groups.items() if i!=side],context='VERTS')
 geo.to_mesh(o.data);geo.free()
 pivot=Vector((.79*side,-1.62,-1.33)) if side else Vector((0,-.8,-.52))
 o.data.transform(Matrix.Translation(-pivot));o.location=pivot
bm.free()
for name in ['beardL','beardR']:parent(bpy.data.objects[name],jaw)
head.scale=(.512,)*3;head.location=(-.09,-.54,7.59);head.rotation_euler=(-.069,.043,-.454)
robe=mat('linen cloth','#fff2d6',.81)
sash=mat('honey cloth','#eda950',.62)
rose=mat('rose cloth','#c84960',.71)
ruby=mat('mulberry silk','#902f54',.55)
wood=mat('red cedar wood','#8d3931',.59)
brass=mat('sun gold','#f8a933',.25,.84)
amb=mat('glow amber','#ff9024',.24,.32,'#ff7606',1.8)
hot=mat('glow heart','#fff6ae',.22,.13,'#ffdf67',4.2)
B((0,.18,4.59),(2.47,1.23,1.719),skin,0,3)
B((0,.17,6.12),(1.06,1,1.26),skin)
B((-.801,-.28,5.154),(1.52,.823,.72),skin,-.18,3)
# A broad himation wound from the hip to a shoulder pin.
def drape(t,a,skirt=False):
 x=sin(a);y=-cos(a)
 if skirt:
  r=1.48+.38*(1-t)+(.067+.097*(1-t))*cos(17*a+2*t)
  return (x*r-.26*(1-t),y*r*.747,1.07+1.92*t+.143*x+.097*cos(5*a))
 top=5.39+1.18*x+.14*x*x
 z=2.63+t*(top-2.63)+.136*sin(2*a+.5)*t
 pleat=.094*sin(37*t+2*x)+.076*sin(20*t-2*x)+.058*cos(10*a+4*t)
 r=1.52+1.27*sin(t*1.72)+pleat-.147*t**4
 return x*r+.18*t,y*(1.235+.34*sin(t*2.7)+pleat)-.01,z
for skirt in [True,False]:
 n=12 if skirt else 32
 vertices=[drape(j/n,k*TAU/40,skirt) for j in range(n+1) for k in range(41)]
 faces=[(j,j+1,j+42,j+41) for j in range(len(vertices)-41) if j%41!=40]
 cloth=new('drapery',vertices,faces,robe);shade(cloth)
 for t,w,m in [(1,.093,gold),(.93,.086,sash),(.84,.032,brass)]:
  T([drape(t,k*TAU/22,skirt) for k in range(23)],w,m,6,2)
for j in range(4):
 z=2.65+j*.151
 T([(1.79*sin(a),-1.42*cos(a),z+.145*sin(a+.33)) for a in [k*TAU/16 for k in range(17)]],.127,gold if j in [0,3] else ruby)
for i in [-1,1]:
 T([(i*.75,0,2.36),(i*.993,-.154,1.46),(i*1.36,-.22,.31)],[.676,.625,.43],skin)
torso=part('torso',(0,0,3.3),4820)
parent(head,torso)
# The wind carries the trailing hem to the right.
for j in range(3):
 y=.69+j*.31
 for i in range(3):
  z=5.58-j*.72-i*.23
  T([(1.31,y,z),(3.48,y+.34,z-.23),(5.16+j*.44,y+.61,z-.85),(6.53+j*.31,y,z-.82+i*.22),(8.44-j*.74,y+.27,z+.38+i*.39)],[.35,.49,.5,.34,0],rose if j!=1 else ruby)
  if i==0:T([(1.65,y,z+.38),(3.48,y,z+.15),(5.16+j*.44,y+.37,z-.47),(6.53+j*.31,y,z-.48),(8.44-j*.74,y+.27,z+.38)],[.042,.057,.043,.045,0],gold)
 part('cloak'+str(j),(1.31,y,5.58-j*.72),600,torso)
for side,S,E,W in [('L',(-2.46,0,5.58),(-3.78,-.53,4.47),(-4.41,-1.81,4.87)),('R',(2.42,0,5.49),(3.88,-.32,5.03),(4.34,-.53,6.71))]:
 i=1 if side=='R' else -1
 S,E,W=map(Vector,(S,E,W))
 T([S,S.lerp(E,.51),E],[.75,.72,.47],skin,12)
 B(S,(1.075,.928,.901),skin,0,3)
 if i>0:
  B((2.44,-.29,5.62),(1.06,1.01,1.017),rose)
  z=5.89
  def scallop(d,m,r):T([(1.7*i,-.41,z+.2+d),(2.46*i,-1.078,z-.1+d),(3.35*i,-.84,z+.213+d),(3.99*i,-.44,z+.74+d)],[.07,r,r,0],m)
  scallop(0,robe,.312);scallop(.215,gold,.063)
  B((2.44*i,-1.24,5.68),(.29,.146,.31),gold)
  B((2.44*i,-1.34,5.68),(.211,.124,.23),ruby)
 a=part('shoulder'+side,S,915,torso)
 B(E,(.535,.519,.506))
 T([E,E.lerp(W,.32),E.lerp(W,.72),W],[.49,.62,.48,.386],skin,12)
 for d,r,m in [(.65,.541,blue),(.49,.607,gold),(.82,.48,brass),(.95,.429,gold)]:
  q=cyl('cuff',r,.49 if m==blue else .121,E.lerp(W,d),m=m,bevel=.043,seg=13)
  q.rotation_euler=(W-E).to_track_quat('Z','Y').to_euler()
 a=part('elbow'+side,E,872,a)
 C=W+Vector((i*.203,-.31,.25))
 B(C,(.557,.42,.504),skin,.24*i,3)
 T([C+Vector((-i*.381,-.045,.04)),C+Vector((-i*.44,-.272,.402)),C+Vector((-i*.097,-.439,.396)),C+Vector((i*.057,-.501,.274))],[.213,.207,.178,.124],skin)
 B(C+Vector((i*.02,-.622,.313)),(.109,.033,.091),tip)
 a=part('wrist'+side,W,720,a)
 for j in range(4):
  z=.228-j*.195
  T([C+Vector((i*.323,.12,z)),C+Vector((i*(.5-j*.031),-.188,z+.06)),C+Vector((i*.31,-.444,z)),C+Vector((-i*(.18-j*.057),-.461,z-.043))],[.147,.155,.133,.107],skin,9)
  B(C+Vector((-i*(.18-j*.057),-.461,z-.043)),(.11,.105,.102))
 part('fingers'+side,C,930,a)
# Flared chariot, ribbed hull and bronze sun wheel
for j in range(5):
 z=1.04+j*.394;r=2.38+j*.215
 T([(-r,.43,z+.6),(-r*.76,-1.37,z+.21),(-.25,-1.85,z-.211),(r*.72,-1.51,z-.04),(r,.31,z+.66)],[.17,.411,.391,.38,.16],wood if j<3 else blue)
 T([(-r,.37,z+.81),(-r*.78,-1.69,z+.365),(-.25,-2.14,z+.006),(r*.72,-1.81,z+.135),(r,.31,z+.91)],.098,brass)
for i in [-1,1]:
 for j in range(6):
  x=1.05+j*.18
  T([(x*i,-2.05,1.62),((x+.86)*i,-2.03,2.88-j*.19),((x+1.62)*i,-1.66,2.81-j*.151),((x+2.02)*i,-1.01,3.37-j*.173)],[.2,.26,.18,0],brass if j%2==0 else bronze)
part('chariot',(0,0,1.5),2250)
for r,y,g,m in [(1.89,2.23,.266,wood),(2.087,2.38,.086,brass),(1.681,2.38,.084,gold),(1.951,2.48,.073,gold),(.89,2.48,.147,blue),(.797,2.63,.081,gold)]:
 torus('wheel',r,g,(0,-y,2.04),(TAU/4,0,0),m,48,7)
for j in range(14):
 a=TAU*j/14
 T([(sin(a+.19*r)*r,-2.33,2.04+cos(a+.19*r)*r) for r in (.64,1.24,1.77)],[.071,.153,.078],gold,6,2)
 B((sin(a)*1.823,-2.511,2.04+cos(a)*1.823),(.067,.07,.07),gold,0,1)
for r,y,m in [(1,2.29,bronze),(.776,2.57,amb),(.595,2.743,hot)]:B((0,-y,2.04),(r,.286,r),m,0,3)
part('wheel',(0,-2.34,2.04),4900)
for v in torso.data.vertices:
 v.co.x*=.91+.09*min(1,max(0,(v.co.z+.64)/2.3))
for v in jaw.data.vertices:
 v.co.x+=max(0,-v.co.z-.75)**1.25*.57
for n in ['beardL','beardR']:
 for v in bpy.data.objects[n].data.vertices:v.co.x+=max(0,-v.co.z-.24)**1.25*.65
export('own/horses-driver.glb')
